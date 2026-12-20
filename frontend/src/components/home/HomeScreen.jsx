import { useState } from 'react';
import { ChevronRight, Pencil, Ticket } from 'lucide-react';
import avatar from '../../assets/avatar.webp';
import friends from '../../assets/friends.webp';
import pawns from '../../assets/pawns.webp';
import robot from '../../assets/robot.webp';
import title from '../../assets/title.webp';
import { useGame } from '../../context/GameContext.jsx';
import Controls from '../shared/Controls.jsx';
import HomeDialogs from './HomeDialogs.jsx';
import './HomeScreen.css';

const modes = [
  { id: 'friends', label: 'Play with Friends', image: friends },
  { id: 'computer', label: 'vs Computer', image: robot },
  { id: 'local', label: 'Pass & Play', image: pawns },
];

export default function HomeScreen() {
  const { preferences, createFriendRoom, loading, error, clearError } = useGame();
  const [dialog, setDialog] = useState(null);

  function selectMode(id) {
    clearError();
    if (id === 'friends') createFriendRoom();
    else setDialog(id);
  }

  return (
    <div className="home-page">
      <header className="home-header">
        <button className="profile" aria-label="Edit player name" onClick={() => setDialog('profile')}>
          <span className="avatar"><img src={avatar} alt="" /></span>
          <b>{preferences.playerName || 'Player 1'}</b>
          <Pencil size={17} strokeWidth={3} />
        </button>
        <Controls showSettings />
      </header>

      <h1 className="game-logo"><img src={title} alt="Ludo Arena" /></h1>
      <div className="mode-list" role="group" aria-label="Choose a game mode">
        {modes.map(({ id, label, image }) => (
          <button
            key={id}
            className={`mode mode-${id}`}
            onClick={() => selectMode(id)}
            disabled={loading}
          >
            <span className="mode-art"><img src={image} alt="" /></span>
            <span className="mode-label">{label}</span>
            <ChevronRight className="mode-arrow" strokeWidth={4} />
          </button>
        ))}
      </div>

      <button className="action join-btn" disabled={loading} onClick={() => selectMode('join')}>
        <Ticket size={28} strokeWidth={2.6} />
        {loading ? 'Connecting…' : 'Join with Code'}
      </button>

      <HomeDialogs dialog={dialog} onClose={() => { setDialog(null); clearError(); }} />
      {!dialog && error && (
        <button className="error-banner home-error" onClick={clearError}>
          <span role="alert">{error}</span> ×
        </button>
      )}
    </div>
  );
}
