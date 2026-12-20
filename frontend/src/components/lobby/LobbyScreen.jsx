import { useState } from 'react';
import { ArrowLeft, Crown, Share2, UserRoundPlus } from 'lucide-react';
import { useGame } from '../../context/GameContext.jsx';
import { COLOR_THEME, getActiveCornerColors } from '../../engine/constants.js';
import './LobbyScreen.css';

function RoomInvite({ code }) {
  const [status, setStatus] = useState('');
  const invite = new URL(window.location.href);
  invite.searchParams.set('room', code);

  async function shareInvite() {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Join my Ludo Arena room', url: invite.href });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(invite.href);
        setStatus('copied');
      } else {
        setStatus('manual');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setStatus('manual');
    }
  }

  return (
    <section className="invite">
      <h2>Room Code</h2>
      <strong className="room-code">{code}</strong>
      <button className="action" onClick={shareInvite}>
        <Share2 size={20} /> {status === 'copied' ? 'Invite link copied!' : 'Share Invite Link'}
      </button>
      {status === 'manual' && (
        <input aria-label="Copy invite link" className="copy-field" readOnly value={invite.href} onFocus={(e) => e.target.select()} />
      )}
    </section>
  );
}

export default function LobbyScreen() {
  const { room, clientId, isHost, error, loading, startFriendGame, exitSession } = useGame();
  const count = room.players.length;
  const colors = getActiveCornerColors(Math.max(2, count));

  return (
    <div className="panel lobby-page">
      <button className="icon-btn lobby-back" aria-label="Leave room" onClick={exitSession}>
        <ArrowLeft />
      </button>
      <h1>Play with Friends</h1>
      <RoomInvite code={room.code} />
      <section>
        <h2>Players ({count}/{room.maxPlayers})</h2>
        <ul className="roster">
          {room.players.map((player, index) => (
            <li key={player.id}>
              <span className="seat-dot" style={{ backgroundColor: COLOR_THEME[colors[index]].primary }} />
              <b>{player.name}{player.id === clientId && ' (You)'}</b>
              {player.isHost && <span className="host"><Crown size={17} /> Host</span>}
            </li>
          ))}
          {count < room.maxPlayers && (
            <li className="open-seat"><UserRoundPlus size={20} /> Waiting for friends…</li>
          )}
        </ul>
      </section>
      {error && <p role="alert" className="error-banner">{error}</p>}
      {isHost ? (
        <button className="action primary" disabled={loading || count < 2} onClick={startFriendGame}>
          {count > 1 ? 'Start Game' : 'Need one more player'}
        </button>
      ) : (
        <p>Waiting for the host to start the game…</p>
      )}
    </div>
  );
}
