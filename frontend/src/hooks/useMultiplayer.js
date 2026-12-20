import { useEffect, useRef, useState } from 'react';
import { wsClient } from '../services/wsClient.js';

export function useMultiplayer(backendUrl, playerName) {
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const inviteAttempted = useRef(false);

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
    const entering = action === 'create_room' || action === 'join_room';
    try {
      if (entering) {
        await wsClient.connect(backendUrl, setRoom, () => {
          setRoom(null);
          setError('Lost connection to the room.');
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

  function joinFriendRoom(rawCode) {
    const code = rawCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setError('Enter the six characters from your invite.');
      return;
    }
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
    room,
    clientId: wsClient.clientId,
    loading,
    error,
    clearError: () => setError(''),
    createFriendRoom: () => request('create_room', { maxPlayers: 4, name: playerName }),
    joinFriendRoom,
    startFriendGame: () => request('start_game'),
    rollDice: () => request('roll_dice'),
    moveToken: (tokenIndex) => request('move_token', { tokenIndex }),
    restartGame: () => request('restart_game'),
    leaveRoom,
  };
}
