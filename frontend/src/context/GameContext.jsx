import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { chooseAIMove } from '../engine/aiLogic.js';
import {
  createInitialGameState,
  moveToken as applyMoveToken,
  restartGameState,
  rollDice as applyRollDice,
} from '../engine/gameLogic.js';
import { getDefaultBackendUrl, wsClient } from '../services/wsClient.js';

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [screen, setScreen] = useState('home'); // 'home' | 'lobby' | 'game'
  const [mode, setMode] = useState(null); // 'computer' | 'friends'
  const [backendUrl, setBackendUrl] = useState(getDefaultBackendUrl());
  const [clientId, setClientId] = useState(wsClient.clientId);
  const [room, setRoom] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const aiTimerRef = useRef(null);
  const pendingActionRef = useRef(false);
  const inviteAttemptedRef = useRef(false);

  const clearAiTimer = useCallback(() => {
    if (aiTimerRef.current) {
      clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    if (mode !== 'friends') return undefined;

    const unsubRoom = wsClient.on('room_updated', (updatedRoom) => {
      setRoom(updatedRoom);
      if (updatedRoom?.gameState) {
        setGameState(updatedRoom.gameState);
      }
    });

    const unsubStart = wsClient.on('game_started', (updatedRoom) => {
      setRoom(updatedRoom);
      setGameState(updatedRoom.gameState);
      setScreen('game');
    });

    const unsubState = wsClient.on('game_state', (updatedRoom) => {
      setRoom(updatedRoom);
      setGameState(updatedRoom.gameState);
    });

    const unsubRestart = wsClient.on('game_restarted', (updatedRoom) => {
      setRoom(updatedRoom);
      setGameState(updatedRoom.gameState);
      setIsAnimating(false);
    });

    const unsubDisconnect = wsClient.on('disconnect', () => {
      setError('Disconnected from FastAPI multiplayer server.');
    });

    return () => {
      unsubRoom();
      unsubStart();
      unsubState();
      unsubRestart();
      unsubDisconnect();
    };
  }, [mode]);

  useEffect(() => {
    clearAiTimer();
    if (mode !== 'computer' || !gameState || gameState.phase === 'GAME_OVER' || isAnimating) {
      return undefined;
    }
    const currentPlayer = gameState.players[gameState.currentTurnIndex];
    if (!currentPlayer?.isAI) return undefined;

    if (gameState.phase === 'ROLL') {
      aiTimerRef.current = setTimeout(() => {
        setGameState((prev) => (prev && prev.phase === 'ROLL' ? applyRollDice(prev) : prev));
      }, 550);
    } else if (gameState.phase === 'MOVE') {
      aiTimerRef.current = setTimeout(() => {
        setGameState((prev) => {
          if (!prev || prev.phase !== 'MOVE') return prev;
          const chosen = chooseAIMove(prev);
          return chosen === null ? prev : applyMoveToken(prev, chosen);
        });
      }, 450);
    }

    return clearAiTimer;
  }, [mode, gameState, isAnimating, clearAiTimer]);

  const startComputerGame = useCallback((playerCount) => {
    clearAiTimer();
    wsClient.disconnect();
    setError(null);
    setRoom(null);

    const players = [{ id: 'human-1', name: 'Player 1', isAI: false, isHost: true }];
    for (let i = 1; i < playerCount; i += 1) {
      players.push({ id: `bot-${i}`, name: `Bot ${i}`, isAI: true, isHost: false });
    }

    setMode('computer');
    setIsAnimating(false);
    setGameState(createInitialGameState(players));
    setScreen('game');
  }, [clearAiTimer]);

  const createFriendRoom = useCallback(async (maxPlayers = 4) => {
    clearAiTimer();
    setLoading(true);
    setError(null);
    try {
      const id = await wsClient.connect(backendUrl);
      setClientId(id);
      const res = await wsClient.createRoom(maxPlayers);
      setMode('friends');
      setRoom(res.room);
      setGameState(null);
      setIsAnimating(false);
      setScreen('lobby');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [backendUrl, clearAiTimer]);

  const joinFriendRoom = useCallback(async (rawCode) => {
    const code = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
    if (!code || code.length < 4) {
      setError('Please enter a valid room code.');
      return;
    }

    clearAiTimer();
    setLoading(true);
    setError(null);
    try {
      const id = await wsClient.connect(backendUrl);
      setClientId(id);
      const res = await wsClient.joinRoom(code);
      setMode('friends');
      setRoom(res.room);
      setGameState(res.room.gameState || null);
      setIsAnimating(false);
      setScreen(res.room.gameState ? 'game' : 'lobby');
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [backendUrl, clearAiTimer]);

  useEffect(() => {
    if (inviteAttemptedRef.current) return;
    const url = new URL(window.location.href);
    const code = url.searchParams.get('room');
    if (!code) return;
    inviteAttemptedRef.current = true;
    joinFriendRoom(code).then((joined) => {
      if (!joined) return;
      url.searchParams.delete('room');
      window.history.replaceState(null, '', url.toString());
    });
  }, [joinFriendRoom]);

  const startFriendGame = useCallback(async () => {
    if (pendingActionRef.current) return;
    pendingActionRef.current = true;
    setError(null);
    try {
      const res = await wsClient.startGame();
      setRoom(res.room);
      setGameState(res.room.gameState);
      setScreen('game');
    } catch (err) {
      setError(err.message);
    } finally {
      pendingActionRef.current = false;
    }
  }, []);

  const rollDice = useCallback(async () => {
    if (isAnimating || pendingActionRef.current || !gameState || gameState.phase !== 'ROLL') return;
    const currentPlayer = gameState.players[gameState.currentTurnIndex];

    if (mode === 'computer') {
      if (currentPlayer.isAI) return;
      setGameState((prev) => applyRollDice(prev));
      return;
    }

    if (mode === 'friends' && currentPlayer.id === clientId) {
      pendingActionRef.current = true;
      setError(null);
      try {
        await wsClient.rollDice();
      } catch (err) {
        setError(err.message);
      } finally {
        pendingActionRef.current = false;
      }
    }
  }, [isAnimating, gameState, mode, clientId]);

  const moveToken = useCallback(async (tokenIndex) => {
    if (isAnimating || pendingActionRef.current || !gameState || gameState.phase !== 'MOVE') return;
    if (!gameState.validMoves.includes(tokenIndex)) return;
    const currentPlayer = gameState.players[gameState.currentTurnIndex];

    if (mode === 'computer') {
      if (currentPlayer.isAI) return;
      setGameState((prev) => applyMoveToken(prev, tokenIndex));
      return;
    }

    if (mode === 'friends' && currentPlayer.id === clientId) {
      pendingActionRef.current = true;
      setError(null);
      try {
        await wsClient.moveToken(tokenIndex);
      } catch (err) {
        setError(err.message);
      } finally {
        pendingActionRef.current = false;
      }
    }
  }, [isAnimating, gameState, mode, clientId]);

  const restartGame = useCallback(async () => {
    if (!gameState) return;
    setError(null);

    if (mode === 'computer') {
      clearAiTimer();
      setIsAnimating(false);
      setGameState((prev) => restartGameState(prev));
      return;
    }

    if (mode === 'friends') {
      if (room?.hostId !== clientId) {
        setError('Only the host can restart the game.');
        return;
      }
      if (pendingActionRef.current) return;
      pendingActionRef.current = true;
      try {
        const res = await wsClient.restartGame();
        setRoom(res.room);
        setGameState(res.room.gameState);
        setIsAnimating(false);
      } catch (err) {
        setError(err.message);
      } finally {
        pendingActionRef.current = false;
      }
    }
  }, [gameState, mode, room?.hostId, clientId, clearAiTimer]);

  const exitSession = useCallback(() => {
    clearAiTimer();
    if (mode === 'friends') {
      wsClient.leaveRoom();
      wsClient.disconnect();
    }
    setMode(null);
    setRoom(null);
    setGameState(null);
    setIsAnimating(false);
    setError(null);
    setScreen('home');
  }, [mode, clearAiTimer]);

  const isHost = useMemo(() => {
    if (mode === 'computer') return true;
    if (mode === 'friends') return Boolean(room && room.hostId === clientId);
    return false;
  }, [mode, room, clientId]);

  const isLocalTurn = useMemo(() => {
    if (!gameState || gameState.phase === 'GAME_OVER') return false;
    const current = gameState.players[gameState.currentTurnIndex];
    if (!current) return false;
    if (mode === 'computer') return !current.isAI;
    if (mode === 'friends') return current.id === clientId;
    return false;
  }, [gameState, mode, clientId]);

  const value = useMemo(
    () => ({
      screen,
      mode,
      backendUrl,
      setBackendUrl,
      clientId,
      room,
      gameState,
      isAnimating,
      setIsAnimating,
      loading,
      error,
      clearError,
      isHost,
      isLocalTurn,
      startComputerGame,
      createFriendRoom,
      joinFriendRoom,
      startFriendGame,
      rollDice,
      moveToken,
      restartGame,
      exitSession,
    }),
    [
      screen,
      mode,
      backendUrl,
      clientId,
      room,
      gameState,
      isAnimating,
      loading,
      error,
      clearError,
      isHost,
      isLocalTurn,
      startComputerGame,
      createFriendRoom,
      joinFriendRoom,
      startFriendGame,
      rollDice,
      moveToken,
      restartGame,
      exitSession,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
