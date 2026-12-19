import { getTrackIndex, SAFE_TRACK_INDICES } from './boardCoords.js';
import {
  FINISH_PROGRESS,
  LAST_MAIN_TRACK_PROGRESS,
  MAIN_TRACK_LENGTH,
  YARD_PROGRESS,
} from './constants.js';

function isDangerNearby(state, myIndex, trackIndex) {
  if (trackIndex === null || SAFE_TRACK_INDICES.has(trackIndex)) return false;
  for (let i = 0; i < state.players.length; i += 1) {
    if (i === myIndex) continue;
    for (const oppProg of state.players[i].tokens) {
      if (oppProg >= 0 && oppProg <= LAST_MAIN_TRACK_PROGRESS) {
        const oppTrack = getTrackIndex(state.players[i].color, oppProg);
        const dist = (trackIndex - oppTrack + MAIN_TRACK_LENGTH) % MAIN_TRACK_LENGTH;
        if (dist >= 1 && dist <= 6) return true;
      }
    }
  }
  return false;
}

export function chooseAIMove(state) {
  const { validMoves, diceValue, currentTurnIndex, players } = state;
  if (!validMoves || validMoves.length === 0) return null;
  if (validMoves.length === 1) return validMoves[0];

  const aiPlayer = players[currentTurnIndex];
  let bestMove = validMoves[0];
  let bestScore = -Infinity;

  for (const tokenIdx of validMoves) {
    const fromProgress = aiPlayer.tokens[tokenIdx];
    const toProgress = fromProgress === YARD_PROGRESS ? 0 : fromProgress + diceValue;
    let score = 0;

    if (toProgress === FINISH_PROGRESS) score += 110;
    if (fromProgress === YARD_PROGRESS && toProgress === 0) score += 75;
    if (fromProgress <= LAST_MAIN_TRACK_PROGRESS && toProgress > LAST_MAIN_TRACK_PROGRESS && toProgress < FINISH_PROGRESS) {
      score += 40;
    }

    if (toProgress >= 0 && toProgress <= LAST_MAIN_TRACK_PROGRESS) {
      const targetTrack = getTrackIndex(aiPlayer.color, toProgress);
      if (SAFE_TRACK_INDICES.has(targetTrack)) {
        score += 45;
      } else {
        let captures = 0;
        for (let i = 0; i < players.length; i += 1) {
          if (i === currentTurnIndex) continue;
          for (const oppProg of players[i].tokens) {
            if (oppProg >= 0 && oppProg <= LAST_MAIN_TRACK_PROGRESS) {
              if (getTrackIndex(players[i].color, oppProg) === targetTrack) captures += 1;
            }
          }
        }
        if (captures > 0) score += 130 * captures;
      }
      if (isDangerNearby(state, currentTurnIndex, targetTrack)) score -= 20;
    }

    if (fromProgress >= 0 && fromProgress <= LAST_MAIN_TRACK_PROGRESS) {
      const currentTrack = getTrackIndex(aiPlayer.color, fromProgress);
      if (SAFE_TRACK_INDICES.has(currentTrack)) score -= 10;
      else if (isDangerNearby(state, currentTurnIndex, currentTrack)) score += 35;
    }

    score += toProgress * 0.4;

    if (score > bestScore) {
      bestScore = score;
      bestMove = tokenIdx;
    }
  }

  return bestMove;
}
