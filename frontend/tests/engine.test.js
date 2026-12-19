import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseAIMove } from '../src/engine/aiLogic.js';
import { getStepPathCoords, OUTER_TRACK_CELLS, SAFE_TRACK_INDICES } from '../src/engine/boardCoords.js';
import { FINISH_PROGRESS, getActiveCornerColors, YARD_PROGRESS } from '../src/engine/constants.js';
import { createInitialGameState, moveToken, restartGameState, rollDice } from '../src/engine/gameLogic.js';

test('frontend engine: board track, 2P opposite corners, step path, capture, AI, and restart', () => {
  assert.equal(OUTER_TRACK_CELLS.length, 52);
  assert.deepEqual(getActiveCornerColors(2), ['red', 'yellow']);
  assert.deepEqual(getStepPathCoords('red', 0, 0, 3), [
    { x: 2.5, y: 6.5 },
    { x: 3.5, y: 6.5 },
    { x: 4.5, y: 6.5 },
  ]);

  let state = createInitialGameState([
    { id: 'human', name: 'Player 1', isAI: false, isHost: true },
    { id: 'bot', name: 'Bot 1', isAI: true, isHost: false },
  ]);
  state.currentTurnIndex = 1;
  state.players[0].tokens = [28, -1, -1, -1];
  state.players[1].tokens = [0, 10, -1, -1];
  assert.ok(!SAFE_TRACK_INDICES.has(28));

  state = rollDice(state, 2);
  assert.equal(chooseAIMove(state), 0);
  state = moveToken(state, 0);
  assert.equal(state.players[0].tokens[0], YARD_PROGRESS);
  assert.equal(state.lastEvent.type, 'CAPTURE');

  state.players[0].tokens = [FINISH_PROGRESS, FINISH_PROGRESS, FINISH_PROGRESS, FINISH_PROGRESS];
  const restarted = restartGameState(state);
  assert.equal(restarted.phase, 'ROLL');
  assert.deepEqual(restarted.players[0].tokens, [-1, -1, -1, -1]);
});
