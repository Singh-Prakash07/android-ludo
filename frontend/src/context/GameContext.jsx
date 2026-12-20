import { createContext, useContext, useState } from 'react';
import { moveToken, restartGameState, rollDice } from '../engine/gameLogic.js';
import { createLocalGame } from '../engine/localGame.js';
import { useBotTurn } from '../hooks/useBotTurn.js';
import { useMultiplayer } from '../hooks/useMultiplayer.js';
import { usePreferences } from '../hooks/usePreferences.js';

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const preferences = usePreferences();
  const online = useMultiplayer(preferences.backendUrl, preferences.playerName);
  const [localGame, setLocalGame] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  useBotTurn(localGame, setLocalGame, isAnimating);

  // An online room owns its game snapshot. Only device games use the local engine.
  const { room, clientId } = online;
  const gameState = room?.gameState ?? localGame;
  const screen = gameState ? 'game' : room ? 'lobby' : 'home';
  const mode = room ? 'friends' : localGame?.players.some((p) => p.isAI) ? 'computer' : 'local';
  const current = gameState?.players[gameState.currentTurnIndex];
  const isHost = room ? room.hostId === clientId : true;
  const isLocalTurn = current && gameState.phase !== 'GAME_OVER' &&
    (room ? current.id === clientId : !current.isAI);
  const canAct = isLocalTurn && !isAnimating && !online.loading;

  function startLocalGame(localMode, count) {
    online.clearError();
    setIsAnimating(false);
    setLocalGame(createLocalGame(localMode, count, preferences.playerName));
  }

  function exitSession() {
    if (room) online.leaveRoom();
    setIsAnimating(false);
    setLocalGame(null);
  }

  const value = {
    ...online,
    preferences,
    screen,
    mode,
    gameState,
    current,
    isHost,
    isLocalTurn,
    isAnimating,
    setIsAnimating,
    startLocalGame,
    exitSession,
    rollDice() {
      if (!canAct || gameState.phase !== 'ROLL') return;
      if (room) online.rollDice();
      else setLocalGame(rollDice(localGame));
    },
    moveToken(index) {
      if (!canAct || gameState.phase !== 'MOVE' || !gameState.validMoves.includes(index)) return;
      if (room) online.moveToken(index);
      else setLocalGame(moveToken(localGame, index));
    },
    restartGame() {
      if (!isHost || !gameState) return;
      setIsAnimating(false);
      if (room) online.restartGame();
      else setLocalGame(restartGameState(localGame));
    },
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame requires GameProvider');
  return value;
}
