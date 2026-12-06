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
