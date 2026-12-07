const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const WebSocket = require('ws');
const { attachWebSocket, getLoginToken } = require('../websocket');

const TOKEN = 'a'.repeat(64);

test('WebSocket cookie parser accepts only a complete login token', () => {
  assert.equal(getLoginToken(`foo=bar; studymatchToken=${TOKEN}; theme=light`), TOKEN);
  assert.equal(getLoginToken('studymatchToken=invalid'), null);
  assert.equal(getLoginToken(`notstudymatchToken=${TOKEN}`), null);
});

test('WebSocket upgrades only authenticated same-origin connections and exchanges messages', async () => {
  const server = http.createServer((_req, res) => res.end('ok'));
  const wss = attachWebSocket(server, {
    authenticate: async (token) => token === TOKEN ? { email: 'student@example.com', name: 'Student' } : null,
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const host = `127.0.0.1:${server.address().port}`;
  const endpoint = `ws://${host}/ws/chat`;

  // Capture the HTTP status of an upgrade rejected before the WebSocket opens.
  function rejectedStatus(url, headers = {}) {
    return new Promise((resolve, reject) => {
      const client = new WebSocket(url, { headers });
      client.on('unexpected-response', (_request, response) => {
        response.resume();
        resolve(response.statusCode);
      });
      client.on('error', reject);
      client.on('open', () => reject(new Error('Expected the connection to be rejected')));
    });
  }

  let client;
  try {
    assert.equal(await rejectedStatus(endpoint), 401);
    assert.equal(await rejectedStatus(endpoint, { Cookie: 'studymatchToken=' + 'b'.repeat(64) }), 401);
    assert.equal(await rejectedStatus(endpoint, {
      Cookie: `studymatchToken=${TOKEN}`,
      Origin: 'https://untrusted.example',
    }), 403);

    client = new WebSocket(endpoint, {
      headers: { Cookie: `studymatchToken=${TOKEN}`, Origin: `http://${host}` },
    });
    const welcome = await new Promise((resolve, reject) => {
      client.once('message', (data) => resolve(JSON.parse(data.toString())));
      client.once('error', reject);
    });
    assert.deepEqual(welcome, { type: 'connected', email: 'student@example.com' });

    const reply = new Promise((resolve, reject) => {
      client.once('message', (data) => resolve(JSON.parse(data.toString())));
      client.once('error', reject);
    });
    client.send(JSON.stringify({ type: 'ping' }));
    assert.deepEqual(await reply, { type: 'pong' });
  } finally {
    if (client && client.readyState === WebSocket.OPEN) {
      await new Promise((resolve) => { client.once('close', resolve); client.close(); });
    }
    await new Promise((resolve) => wss.close(resolve));
    await new Promise((resolve) => server.close(resolve));
  }
});

// Room-level integration test: only members receive messages, and saving
// finishes before broadcasting. Uses a mock store, not real Atlas data.
test('WebSocket chat uses MongoDB adapter and broadcasts only to subscribed members', async () => {
  const sessions = new Map([['room-1', { id: 'room-1', members: ['a@example.com', 'b@example.com'] }]]);
  const saved = [];
  const people = new Map([
    ['a'.repeat(64), { email: 'a@example.com', name: 'A' }],
    ['b'.repeat(64), { email: 'b@example.com', name: 'B' }],
    ['c'.repeat(64), { email: 'c@example.com', name: 'C' }],
  ]);
  const server = http.createServer((_req, res) => res.end('ok'));
  const wss = attachWebSocket(server, {
    authenticate: async (token) => people.get(token),
    getSession: async (id) => sessions.get(id),
    saveMessage: async (id, message) => { saved.push({ id, message }); },
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = `ws://127.0.0.1:${server.address().port}/ws/chat`;
  const clients = [];
  const next = (ws) => new Promise((resolve, reject) => {
    const onMessage = (data) => { ws.off('error', onError); resolve(JSON.parse(data.toString())); };
    const onError = (error) => { ws.off('message', onMessage); reject(error); };
    ws.once('message', onMessage);
    ws.once('error', onError);
  });
  async function connect(token) {
    const ws = new WebSocket(address, { headers: { Cookie: `studymatchToken=${token}` } });
    clients.push(ws);
    assert.equal((await next(ws)).type, 'connected');
    return ws;
  }
  async function send(ws, event) {
    const response = next(ws);
    ws.send(JSON.stringify(event));
    return response;
  }
  try {
    const a = await connect('a'.repeat(64));
    const b = await connect('b'.repeat(64));
    const c = await connect('c'.repeat(64));
    assert.equal((await send(a, { type: 'subscribe', sessionId: 'room-1' })).type, 'subscribed');
    assert.equal((await send(b, { type: 'subscribe', sessionId: 'room-1' })).type, 'subscribed');
    assert.match((await send(c, { type: 'subscribe', sessionId: 'room-1' })).message, /Join/);
    assert.match((await send(c, { type: 'chat', sessionId: 'room-1', text: 'No access' })).message, /Subscribe/);
    assert.match((await send(a, { type: 'chat', sessionId: 'room-1', text: '   ' })).message, /Message/);

    const receiveA = next(a);
    const receiveB = next(b);
    a.send(JSON.stringify({ type: 'chat', sessionId: 'room-1', text: 'Hello from A' }));
    const [messageA, messageB] = await Promise.all([receiveA, receiveB]);
    assert.equal(messageA.type, 'chat');
    assert.equal(messageB.type, 'chat');
    assert.deepEqual(messageA, messageB);
    assert.equal(messageA.sessionId, 'room-1');
    assert.equal(messageA.message.text, 'Hello from A');
    assert.equal(saved.length, 1);
    assert.equal(saved[0].message.id, messageA.message.id);

    // Membership can change after a WebSocket was subscribed.
    sessions.set('room-1', { id: 'room-1', members: ['a@example.com'] });
    assert.match((await send(b, { type: 'chat', sessionId: 'room-1', text: 'Not a member' })).message, /no longer/);
    assert.equal(saved.length, 1);
  } finally {
    for (const ws of clients) {
      if (ws.readyState === WebSocket.OPEN) ws.close();
    }
    await Promise.all(clients.map((ws) => ws.readyState === WebSocket.CLOSED
      ? Promise.resolve()
      : new Promise((resolve) => ws.once('close', resolve))));
    await new Promise((resolve) => wss.close(resolve));
    await new Promise((resolve) => server.close(resolve));
  }
});
