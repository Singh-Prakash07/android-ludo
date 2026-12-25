import assert from 'node:assert/strict';
import test from 'node:test';
import { layoutTokens, position } from '../src/components/board/tokenLayout.js';
import { animateToken, animationDuration, ROLL_MS } from '../src/components/board/turnAnimation.js';
import { activeSeat, tableLayout } from '../src/components/game/tableLayout.js';
import { COLOR_THEME } from '../src/components/shared/colors.js';
import { fetchBoard, socketUrl } from '../src/services/wsClient.js';

test('the board and socket use the configured server and its path prefix', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => ({
    ok: true,
    json: () => ({ url: url.href }),
  }));
  const server = 'wss://example.org/ludo/';
  assert.equal((await fetchBoard(server)).url, 'https://example.org/ludo/api/board');
  assert.equal(socketUrl('https://example.org/ludo'), 'wss://example.org/ludo/ws');
  assert.equal((await fetchBoard('localhost:8000')).url, 'http://localhost:8000/api/board');
});

test('the first player sees blue at bottom left, with red, green and yellow clockwise', () => {
  const colors = ['red', 'green', 'yellow', 'blue'];
  const { corners } = tableLayout(colors, colors[0]);
  const displayed = ['sw', 'nw', 'ne', 'se'].map((corner) => COLOR_THEME[corners[corner]].name);
  assert.deepEqual(displayed, ['blue', 'red', 'green', 'yellow']);
});

test('each player sees their yard at bottom left with all four seats matching the board', () => {
  const colors = ['red', 'green', 'yellow', 'blue'];
  for (const color of colors) {
    const { rotation, corners } = tableLayout(colors, color);
    assert.equal(corners.sw, color);
    const positions = [corners.nw, corners.ne, corners.se, corners.sw];
    colors.forEach((seat, index) => {
      assert.equal(positions[(index + rotation / 90) % 4], seat);
    });
  }
});

test('a turn change waits for the roll or move animation to finish', () => {
  const current = { color: 'yellow' };
  for (const type of ['NO_MOVES', 'THREE_SIXES', 'MOVE']) {
    const event = { type, color: 'red' };
    assert.equal(activeSeat(current, event, true), 'red');
    assert.equal(activeSeat(current, event, false), 'yellow');
  }
});

test('tokens use server coordinates and separate visually when stacked', () => {
  const board = { gridSize: 15, finishProgress: 56, yardProgress: -1 };
  const square = { x: 7.5, y: 1.5 };
  const players = [
    { color: 'red', tokens: [10, -1], tokenCoords: [square, { x: 3, y: 6 }] },
    { color: 'yellow', tokens: [36], tokenCoords: [square] },
  ];
  const [first, second, yard] = layoutTokens(players, board);
  assert.equal(first.target.top, '10%');
  assert.notEqual(first.target.left, second.target.left);
  assert.deepEqual(yard.target, { left: '20%', top: '40%' });
  const [rotatedFirst, rotatedSecond] = layoutTokens(players, board, 270);
  assert.equal(rotatedFirst.target.left, rotatedSecond.target.left);
  assert.notEqual(rotatedFirst.target.top, rotatedSecond.target.top);
  assert.deepEqual(square, { x: 7.5, y: 1.5 });
});

test('animations follow the server path and send captured pieces back after landing', () => {
  const node = { animate: (frames, options) => ({ frames, options }) };
  const piece = { color: 'red', tokenIndex: 0, target: { left: '20%', top: '30%' } };
  const captured = { color: 'yellow', tokenIndex: 2, target: { left: '70%', top: '70%' } };
  const path = [{ x: 1.5, y: 4.5 }, { x: 2.5, y: 4.5 }, { x: 3.5, y: 4.5 }];
  const event = { type: 'CAPTURE', ...piece, path, capturedTokens: [{ ...captured, origin: path[2] }] };
  const move = animateToken(node, piece, event, 15);
  const retreat = animateToken(node, captured, event, 15);
  assert.deepEqual(move.frames, [position(path[0], 15), position(path[1], 15), piece.target]);
  assert.deepEqual(retreat.frames, [position(path[2], 15), captured.target]);
  assert.equal(retreat.options.delay, move.options.duration);
  assert.equal(animationDuration(event), move.options.duration + retreat.options.duration);
  assert.equal(animationDuration({ type: 'ROLL' }), ROLL_MS);
  assert.equal(animationDuration({ type: 'RESTART' }), 0);
});
