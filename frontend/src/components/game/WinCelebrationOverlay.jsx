import { Trophy } from 'lucide-react';
import { useGame } from '../../context/GameContext.jsx';
import { COLOR_THEME, PLAYER_COLORS } from '../shared/colors.js';
import Modal from '../shared/Modal.jsx';
import './WinCelebrationOverlay.css';

const confetti = Array.from({ length: 40 }, (_, index) => ({
  left: `${(index * 31) % 98}%`,
  backgroundColor: COLOR_THEME[PLAYER_COLORS[index % 4]].primary,
  animationDuration: `${2 + (index % 5) * .4}s`,
  animationDelay: `${(index % 7) * .21}s`,
}));

export default function WinCelebrationOverlay() {
  const { gameState, room, mode, isHost, restartGame, exitSession, error, loading } = useGame();
  const { rankings, players, lastEvent } = gameState;

  return (
    <Modal title={`${rankings[0].name} wins!`}>
      {confetti.map((style, index) => <i key={index} className="confetti" style={style} />)}
      <Trophy className="trophy" size={54} />
      {lastEvent.type === 'WIN_BY_DISCONNECT' && <p>The match ended after a player left.</p>}
      {mode === 'friends' && <p>Room {room.code}</p>}
      <ol className="rankings">
        {rankings.map((player) => (
          <li key={player.id}>
            <b style={{ backgroundColor: COLOR_THEME[player.color].primary }}>{player.rank}</b>
            <span>{player.name}</span>
            <small>{player.disconnected ? 'Offline' : `${player.finishedCount}/${players[0].tokens.length} home`}</small>
          </li>
        ))}
      </ol>
      {error && <p role="alert" className="error-banner">{error}</p>}
      {isHost && room.canRestart && (
        <button className="action primary" disabled={loading} onClick={restartGame}>Restart Game</button>
      )}
      {!isHost && <p>Waiting for the host to restart…</p>}
      <button className="action" onClick={exitSession}>Back to Home</button>
    </Modal>
  );
}
