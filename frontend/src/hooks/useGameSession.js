import { useEffect, useRef, useState } from 'react';
import { fetchBoard, wsClient } from '../services/wsClient.js';

export function useGameSession(backendUrl, playerName) {
  const [room, setRoom] = useState(null);
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const inviteAttempted = useRef(false);

  // Preload layout and seat colors for setup. Retry on play if the server was offline.
  useEffect(() => {
    const controller = new AbortController();
    setBoard(null);
    fetchBoard(backendUrl, controller.signal).then(setBoard).catch(() => {});
    return () => controller.abort();
  }, [backendUrl]);

  function leaveRoom() {
    wsClient.disconnect();
    setRoom(null);
    setError('');
  }

  async function request(action, payload = {}) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError('');
    const entering = ['create_room', 'join_room', 'start_local_game'].includes(action);
    try {
      if (entering) {
        if (!board) setBoard(await fetchBoard(backendUrl));
        await wsClient.connect(backendUrl, setRoom, () => {
          setRoom(null);
          setError('Lost connection to the game server.');
        });
      }
      const result = await wsClient.sendAction(action, payload);
      // Other actions are applied just once, from the broadcast.
      if (entering) setRoom(result.room);
    } catch (err) {
      if (entering) wsClient.disconnect();
      setError(err.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  function joinFriendRoom(code) {
    return request('join_room', { code, name: playerName });
  }

  useEffect(() => {
    const url = new URL(window.location.href);
    const code = url.searchParams.get('room');
    if (!code || inviteAttempted.current) return;
    inviteAttempted.current = true;
    url.searchParams.delete('room');
    window.history.replaceState(null, '', url);
    joinFriendRoom(code);
  }, []);

  return {
    board,
    room,
    clientId: wsClient.clientId,
    loading,
    error,
    clearError: () => setError(''),
    createFriendRoom: () => request('create_room', { name: playerName }),
    joinFriendRoom,
    startFriendGame: () => request('start_game'),
    startLocalGame: (mode, playerCount) => request('start_local_game', { mode, playerCount, name: playerName }),
    rollDice: () => request('roll_dice'),
    moveToken: (tokenIndex) => request('move_token', { tokenIndex }),
    restartGame: () => request('restart_game'),
    leaveRoom,
  };
}
