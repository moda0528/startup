// WebSocket entry point for real-time StudyMatch updates.
// HTTP routes and MongoDB storage continue to work as before.
const crypto = require('node:crypto');
const { WebSocketServer } = require('ws');
const userStore = require('./userStore');

const TOKEN_COOKIE = 'studymatchToken';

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

// The optional authenticate override lets the handshake be tested without
// connecting to the real MongoDB database.
function attachWebSocket(httpServer, { authenticate = authenticateToken } = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });

  httpServer.on('upgrade', async (request, socket, head) => {
    const pathname = request.url?.split('?')[0];
    if (pathname !== '/ws/chat') {
      rejectUpgrade(socket, 404, 'Not Found');
      return;
    }

    // Browsers send Origin. Allow requests from the same host only to prevent
    // another website from using a user's login cookie for a WebSocket.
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
    if (!token) {
      rejectUpgrade(socket, 401, 'Unauthorized');
      return;
    }

    try {
      const user = await authenticate(token);
      if (!user) {
        rejectUpgrade(socket, 401, 'Unauthorized');
        return;
      }
      if (socket.destroyed) return;
      wss.handleUpgrade(request, socket, head, (ws) => {
        ws.user = { name: user.name, email: user.email };
        wss.emit('connection', ws, request);
      });
    } catch (_error) {
      // Do not send internal errors or connection strings to clients or logs.
      console.error('WebSocket handshake failed.');
      rejectUpgrade(socket, 503, 'Service Unavailable');
    }
  });

  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({ type: 'connected', email: ws.user.email }));

    // Day 1: verify an authenticated, bidirectional socket. Chat delivery and
    // membership-checked room subscriptions will be added in the next commit.
    ws.on('message', (data, isBinary) => {
      if (isBinary) {
        ws.close(1003, 'Text messages only');
        return;
      }
      let message;
      try { message = JSON.parse(data.toString()); }
      catch { ws.send(JSON.stringify({ type: 'error', message: 'Invalid JSON' })); return; }

      if (message?.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }));
      } else {
        ws.send(JSON.stringify({ type: 'error', message: 'Unsupported message type' }));
      }
    });
    ws.on('error', (error) => console.error('WebSocket client error:', error.message));
  });

  return wss;
}

module.exports = { attachWebSocket, getLoginToken };
