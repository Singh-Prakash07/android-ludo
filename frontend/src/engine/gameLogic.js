import { getTrackIndex, SAFE_TRACK_INDICES } from './boardCoords.js';
import {
  FINISH_PROGRESS,
  getActiveCornerColors,
  LAST_MAIN_TRACK_PROGRESS,
  TOKENS_PER_PLAYER,
  YARD_PROGRESS,
} from './constants.js';

function clonePlayers(players) {
  return players.map((p) => ({ ...p, tokens: [...p.tokens] }));
}

function createFreshTokens() {
  return Array.from({ length: TOKENS_PER_PLAYER }, () => YARD_PROGRESS);
}

export function createInitialGameState(playersInput) {
  const activeColors = getActiveCornerColors(playersInput.length);
  const players = playersInput.map((p, index) => ({
    id: p.id,
    name: p.name,
    isAI: Boolean(p.isAI),
    isHost: Boolean(p.isHost),
    disconnected: Boolean(p.disconnected),
    color: activeColors[index],
    tokens: createFreshTokens(),
    finishedCount: 0,
  }));

  return {
    activeColors,
    players,
    currentTurnIndex: 0,
    phase: 'ROLL',
    diceValue: null,
    validMoves: [],
    consecutiveSixes: 0,
    winnerColor: null,
    rankings: [],
    turnId: 1,
    statusMessage: `${players[0].name}'s turn to roll`,
    lastEvent: { type: 'START', color: players[0].color },
  };
}

export function restartGameState(prevState) {
  const freshPlayers = prevState.players.map((p) => ({
    ...p,
    tokens: createFreshTokens(),
    finishedCount: 0,
  }));

  return {
    ...prevState,
    players: freshPlayers,
    currentTurnIndex: 0,
    phase: 'ROLL',
    diceValue: null,
    validMoves: [],
    consecutiveSixes: 0,
    winnerColor: null,
    rankings: [],
    turnId: (prevState.turnId || 0) + 1,
    statusMessage: `Game restarted! ${freshPlayers[0].name}'s turn`,
    lastEvent: { type: 'RESTART', color: freshPlayers[0].color },
  };
}

export function getNextConnectedTurnIndex(players, fromIndex) {
  const total = players.length;
  for (let offset = 1; offset <= total; offset += 1) {
    const candidate = (fromIndex + offset) % total;
    if (!players[candidate].disconnected) return candidate;
  }
  return fromIndex;
}

export function getValidTokenIndices(player, diceValue) {
  if (!player || diceValue == null) return [];
  const valid = [];
  for (let i = 0; i < player.tokens.length; i += 1) {
    const progress = player.tokens[i];
    if (progress === YARD_PROGRESS) {
      if (diceValue === 6) valid.push(i);
    } else if (progress < FINISH_PROGRESS && progress + diceValue <= FINISH_PROGRESS) {
      valid.push(i);
    }
  }
  return valid;
}

export function computeRankings(players, winnerColor) {
  return [...players]
    .sort((a, b) => {
      if (a.color === winnerColor) return -1;
      if (b.color === winnerColor) return 1;
      if (b.finishedCount !== a.finishedCount) return b.finishedCount - a.finishedCount;
      const sumA = a.tokens.reduce((acc, t) => acc + (t === YARD_PROGRESS ? -1 : t), 0);
      const sumB = b.tokens.reduce((acc, t) => acc + (t === YARD_PROGRESS ? -1 : t), 0);
      return sumB - sumA;
    })
    .map((p, idx) => ({
      rank: idx + 1,
      id: p.id,
      name: p.name,
      color: p.color,
      isAI: p.isAI,
      finishedCount: p.finishedCount,
      disconnected: p.disconnected,
    }));
}

export function rollDice(state, forcedRoll = null) {
  if (state.phase !== 'ROLL') return state;
  const players = clonePlayers(state.players);
  const currentPlayer = players[state.currentTurnIndex];
  const diceValue = forcedRoll !== null ? forcedRoll : Math.floor(Math.random() * 6) + 1;

  if (diceValue === 6 && state.consecutiveSixes >= 2) {
    const nextIndex = getNextConnectedTurnIndex(players, state.currentTurnIndex);
    return {
      ...state,
      players,
      diceValue,
      validMoves: [],
      consecutiveSixes: 0,
      currentTurnIndex: nextIndex,
      phase: 'ROLL',
      turnId: state.turnId + 1,
      statusMessage: `${currentPlayer.name} rolled three 6s! Turn passed to ${players[nextIndex].name}`,
      lastEvent: { type: 'THREE_SIXES', color: currentPlayer.color, diceValue },
    };
  }

  const validMoves = getValidTokenIndices(currentPlayer, diceValue);
  if (validMoves.length === 0) {
    const nextIndex = getNextConnectedTurnIndex(players, state.currentTurnIndex);
    return {
      ...state,
      players,
      diceValue,
      validMoves: [],
      consecutiveSixes: 0,
      currentTurnIndex: nextIndex,
      phase: 'ROLL',
      turnId: state.turnId + 1,
      statusMessage: `${currentPlayer.name} rolled ${diceValue} (no valid moves). ${players[nextIndex].name}'s turn`,
      lastEvent: { type: 'NO_MOVES', color: currentPlayer.color, diceValue },
    };
  }

  return {
    ...state,
    players,
    diceValue,
    validMoves,
    phase: 'MOVE',
    turnId: state.turnId + 1,
    statusMessage: `${currentPlayer.name} rolled ${diceValue}! Pick a glowing token`,
    lastEvent: { type: 'ROLL', color: currentPlayer.color, diceValue, validMoves },
  };
}

export function moveToken(state, tokenIndex) {
  if (state.phase !== 'MOVE' || !state.validMoves.includes(tokenIndex)) return state;

  const players = clonePlayers(state.players);
  const currentPlayer = players[state.currentTurnIndex];
  const diceValue = state.diceValue;
  const fromProgress = currentPlayer.tokens[tokenIndex];
  const toProgress = fromProgress === YARD_PROGRESS ? 0 : fromProgress + diceValue;

  currentPlayer.tokens[tokenIndex] = toProgress;
  if (toProgress === FINISH_PROGRESS) {
    currentPlayer.finishedCount = currentPlayer.tokens.filter((t) => t === FINISH_PROGRESS).length;
  }

  const capturedTokens = [];
  if (toProgress >= 0 && toProgress <= LAST_MAIN_TRACK_PROGRESS) {
    const landedTrackIndex = getTrackIndex(currentPlayer.color, toProgress);
    if (!SAFE_TRACK_INDICES.has(landedTrackIndex)) {
      for (let pIdx = 0; pIdx < players.length; pIdx += 1) {
        if (pIdx === state.currentTurnIndex) continue;
        const opponent = players[pIdx];
        for (let tIdx = 0; tIdx < opponent.tokens.length; tIdx += 1) {
          const oppProgress = opponent.tokens[tIdx];
          if (oppProgress >= 0 && oppProgress <= LAST_MAIN_TRACK_PROGRESS) {
            if (getTrackIndex(opponent.color, oppProgress) === landedTrackIndex) {
              capturedTokens.push({
                color: opponent.color,
                playerId: opponent.id,
                tokenIndex: tIdx,
                fromProgress: oppProgress,
                trackIndex: landedTrackIndex,
              });
              opponent.tokens[tIdx] = YARD_PROGRESS;
            }
          }
        }
      }
    }
  }

  if (currentPlayer.finishedCount === TOKENS_PER_PLAYER) {
    const rankings = computeRankings(players, currentPlayer.color);
    return {
      ...state,
      players,
      phase: 'GAME_OVER',
      validMoves: [],
      consecutiveSixes: 0,
      winnerColor: currentPlayer.color,
      rankings,
      turnId: state.turnId + 1,
      statusMessage: `${currentPlayer.name} wins the game!`,
      lastEvent: {
        type: 'WIN',
        color: currentPlayer.color,
        tokenIndex,
        fromProgress,
        toProgress,
        diceValue,
        capturedTokens,
      },
    };
  }

  const enteredGoal = toProgress === FINISH_PROGRESS;
  const bonusTurn = diceValue === 6 || capturedTokens.length > 0 || enteredGoal;

  let nextTurnIndex = state.currentTurnIndex;
  let nextConsecutiveSixes = 0;
  let statusMessage = '';

  if (bonusTurn) {
    nextConsecutiveSixes = diceValue === 6 ? state.consecutiveSixes + 1 : 0;
    const reason =
      capturedTokens.length > 0 ? 'Capture bonus!' : enteredGoal ? 'Home goal bonus!' : 'Rolled a 6!';
    statusMessage = `${reason} ${currentPlayer.name} rolls again`;
  } else {
    nextTurnIndex = getNextConnectedTurnIndex(players, state.currentTurnIndex);
    statusMessage = `${players[nextTurnIndex].name}'s turn to roll`;
  }

  return {
    ...state,
    players,
    currentTurnIndex: nextTurnIndex,
    phase: 'ROLL',
    validMoves: [],
    consecutiveSixes: nextConsecutiveSixes,
    turnId: state.turnId + 1,
    statusMessage,
    lastEvent: {
      type: capturedTokens.length > 0 ? 'CAPTURE' : 'MOVE',
      color: currentPlayer.color,
      tokenIndex,
      fromProgress,
      toProgress,
      diceValue,
      capturedTokens,
      bonusTurn,
    },
  };
}
