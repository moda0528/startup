// Authenticated, session-scoped StudyMatch WebSocket communication.
// MongoDB remains the source of truth for messages.
const crypto = require('node:crypto');
const { WebSocket, WebSocketServer } = require('ws');
const userStore = require('./userStore');
const sessionStore = require('./sessionStore');
const messageStore = require('./messageStore');

async function authenticateToken(token) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  return userStore.findByTokenHash(tokenHash);
}

function getLoginToken(cookieHeader = '') {
  const match = cookieHeader.match(/(?:^|;\s*)studymatchToken=([a-f0-9]{64})(?:;|$)/);
  return match ? match[1] : null;
}

function rejectUpgrade(socket, status, reason) {
  if (socket.destroyed) return;
  socket.end(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

// Injectable functions keep room authorization and delivery testable without Atlas.
function attachWebSocket(httpServer, {
  authenticate = authenticateToken,
  getSession = sessionStore.getSession,
  saveMessage = messageStore.addMessage,
} = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });

  httpServer.on('upgrade', async (request, socket, head) => {
    if (request.url?.split('?')[0] !== '/ws/chat') {
      rejectUpgrade(socket, 404, 'Not Found');
      return;
    }
    // Check browser Origin so other sites cannot use a student's login cookie.
    if (request.headers.origin) {
      let originHost;
      try { originHost = new URL(request.headers.origin).host; }
      catch { rejectUpgrade(socket, 403, 'Forbidden'); return; }
      if (originHost !== request.headers.host) {
        rejectUpgrade(socket, 403, 'Forbidden');
        return;
      }
    }
    const token = getLoginToken(request.headers.cookie);
    if (!token) { rejectUpgrade(socket, 401, 'Unauthorized'); return; }
    try {
      const user = await authenticate(token);
      if (!user) { rejectUpgrade(socket, 401, 'Unauthorized'); return; }
      if (socket.destroyed) return;
      wss.handleUpgrade(request, socket, head, (ws) => {
        ws.user = { name: user.name, email: user.email };
        ws.loginToken = token;
        ws.sessionId = null;
        wss.emit('connection', ws, request);
      });
    } catch (_error) {
      console.error('WebSocket handshake failed.');
      rejectUpgrade(socket, 503, 'Service Unavailable');
    }
  });

  function send(ws, data) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
  }

  // Used by both direct WebSocket messages and legacy HTTP POST messages.
  function broadcastChat(sessionId, message, members) {
    const event = JSON.stringify({ type: 'chat', sessionId, message });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN &&
          client.sessionId === sessionId && members.includes(client.user.email)) {
        client.send(event);
      }
    }
  }
  wss.broadcastChat = broadcastChat;

  wss.on('connection', (ws) => {
    send(ws, { type: 'connected', email: ws.user.email });

    ws.on('message', async (data, isBinary) => {
      if (isBinary) { ws.close(1003, 'Text only'); return; }
      let event;
      try { event = JSON.parse(data.toString()); }
      catch { send(ws, { type: 'error', message: 'Invalid JSON' }); return; }
      if (event?.type === 'ping') { send(ws, { type: 'pong' }); return; }
      if (!['subscribe', 'chat'].includes(event?.type)) {
        send(ws, { type: 'error', message: 'Unsupported message type' });
        return;
      }

      try {
        // A connection can be logged out while it remains open; recheck before use.
        const user = await authenticate(ws.loginToken);
        if (!user) { ws.close(1008, 'Please log in again'); return; }

        if (event.type === 'subscribe') {
          const sessionId = event.sessionId;
          if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 100) {
            send(ws, { type: 'error', message: 'Invalid session' }); return;
          }
          const session = await getSession(sessionId);
          if (!session || !session.members.includes(ws.user.email)) {
            ws.sessionId = null;
            send(ws, { type: 'error', message: 'Join the session to chat' }); return;
          }
          ws.sessionId = sessionId;
          send(ws, { type: 'subscribed', sessionId });
          return;
        }

        // Sending requires an active room subscription and current membership.
        if (!ws.sessionId || event.sessionId !== ws.sessionId) {
          send(ws, { type: 'error', message: 'Subscribe to this study session first' }); return;
        }
        const session = await getSession(ws.sessionId);
        if (!session || !session.members.includes(ws.user.email)) {
          ws.sessionId = null;
          send(ws, { type: 'error', message: 'You are no longer in this session' }); return;
        }
        const content = event.text;
        if (typeof content !== 'string' || !content.trim() || content.trim().length > 500) {
          send(ws, { type: 'error', message: 'Message must be between 1 and 500 characters' }); return;
        }
        const message = {
          id: crypto.randomUUID(), from: ws.user.email,
          text: content.trim(), time: new Date().toISOString(),
        };
        // Save before broadcasting; all clients receive the same database-backed event.
        await saveMessage(session.id, message);
        broadcastChat(session.id, message, session.members);
      } catch (_error) {
        console.error('WebSocket message processing failed.');
        send(ws, { type: 'error', message: 'Could not process message. Please try again.' });
      }
    });
    ws.on('error', (error) => console.error('WebSocket client error:', error.message));
  });

  return wss;
}

module.exports = { attachWebSocket, getLoginToken };
