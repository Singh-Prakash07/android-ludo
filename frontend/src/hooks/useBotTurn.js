import { useEffect } from 'react';
import { chooseAIMove } from '../engine/aiLogic.js';
import { moveToken, rollDice } from '../engine/gameLogic.js';

export function useBotTurn(game, setGame, isAnimating) {
  useEffect(() => {
    if (isAnimating || !game || game.phase === 'GAME_OVER') return;
    if (!game.players[game.currentTurnIndex].isAI) return;

    const rolling = game.phase === 'ROLL';
    const timer = setTimeout(() => {
      const next = rolling ? rollDice(game) : moveToken(game, chooseAIMove(game));
      setGame(next);
    }, rolling ? 850 : 650);
    return () => clearTimeout(timer);
  }, [game, setGame, isAnimating]);
}
