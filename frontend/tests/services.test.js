import assert from 'node:assert/strict';
import test from 'node:test';
import { createSoundPlayer, unlockAudio } from '../src/services/sounds.js';
import { wsClient } from '../src/services/wsClient.js';

test('audio clips use the game server, retry on failure, and reuse decoded audio', async (t) => {
  const played = [];
  const urls = [];
  let resumed = false;
  class AudioContext {
    state = 'suspended';
    async resume() { resumed = true; }
    destination = {};
    async decodeAudioData(bytes) { return bytes; }
    createBufferSource() {
      return { connect() {}, start() { played.push(this.buffer); } };
    }
  }

  globalThis.window = { AudioContext };
  t.after(() => {
    delete globalThis.window;
  });
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(url.href);
    return { ok: urls.length > 1, arrayBuffer: async () => new ArrayBuffer(8) };
  });
  const play = createSoundPlayer('wss://example.org/game');
  await play('roll');
  assert.equal(urls.length, 0);
  unlockAudio();
  assert.ok(resumed);
  await play('move');
  assert.equal(played.length, 0);
  await play('move');
  await play('move');
  assert.equal(played.length, 2);
  assert.equal(played[0], played[1]);
  assert.deepEqual(urls, Array(2).fill('https://example.org/game/api/sounds/move.wav'));
});

test('the socket waits for its server-assigned identity and clears it on exit', async (t) => {
  const original = globalThis.WebSocket;
  class Socket {
    static OPEN = 1;
    readyState = 1;
    constructor(url) { this.url = url; }
    send(data) { this.sent = JSON.parse(data); }
    close() {}
    receive(data) { this.onmessage({ data: JSON.stringify(data) }); }
  }
  globalThis.WebSocket = Socket;
  t.after(() => {
    wsClient.disconnect();
    globalThis.WebSocket = original;
  });
  const updates = [];
  const connection = wsClient.connect('localhost:8000', (room) => updates.push(room), () => {});
  const ws = wsClient.ws;
  assert.equal(ws.url, 'ws://localhost:8000/ws');
  assert.equal(wsClient.clientId, null);
  ws.receive({ type: 'connected', clientId: 'assigned-by-python' });
  await connection;
  assert.equal(wsClient.clientId, 'assigned-by-python');
  const request = wsClient.sendAction('roll_dice');
  ws.receive({ type: 'ack', requestId: ws.sent.requestId, ok: true });
  assert.ok((await request).ok);
  ws.receive({ type: 'game_state', room: { code: 'ABC123' } });
  assert.deepEqual(updates, [{ code: 'ABC123' }]);
  wsClient.disconnect();
  assert.equal(wsClient.clientId, null);
});
