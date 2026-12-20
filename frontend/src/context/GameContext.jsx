import { createContext, useContext, useMemo } from 'react';
import { useGameSession } from '../hooks/useGameSession.js';
import { usePreferences } from '../hooks/usePreferences.js';
import { useTurnAnimation } from '../hooks/useTurnAnimation.js';
import { createSoundPlayer } from '../services/sounds.js';

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const preferences = usePreferences();
  const session = useGameSession(preferences.backendUrl, preferences.playerName);
  const { room, clientId } = session;
  const playSound = useMemo(() => createSoundPlayer(preferences.backendUrl), [preferences.backendUrl]);
  const { gameState, isAnimating } = useTurnAnimation(room?.gameState, preferences.sound ? playSound : null);
  const mode = room?.mode;
  const current = gameState?.players[gameState.currentTurnIndex];

  const value = {
    ...session,
    preferences,
    playSound,
    screen: gameState ? 'game' : room ? 'lobby' : 'home',
    mode,
    gameState,
    current,
    isHost: room?.hostId === clientId,
    isLocalTurn: gameState?.turnClientId === clientId,
    isAnimating,
    exitSession: session.leaveRoom,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame requires GameProvider');
  return value;
}
