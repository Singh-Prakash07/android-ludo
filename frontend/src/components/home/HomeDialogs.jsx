import { useState } from 'react';
import { useGame } from '../../context/GameContext.jsx';
import { COLOR_THEME } from '../shared/colors.js';
import Modal from '../shared/Modal.jsx';
import './HomeDialogs.css';

function LocalSetup({ mode }) {
  const [count, setCount] = useState(4);
  const { startLocalGame, board, loading, error } = useGame();
  return (
    <>
      <p>{mode === 'computer' ? 'Choose the total number of players.' : 'Take turns on this device.'}</p>
      <div className="player-count" role="group" aria-label="Number of players">
        {[2, 3, 4].map((size) => (
          <button key={size} disabled={loading} onClick={() => setCount(size)} aria-pressed={count === size}>
            <b>{size}</b> Players
            <span className="corner-colors">
              {board?.colorsByCount[size].map((color) => (
                <span key={color} style={{ backgroundColor: COLOR_THEME[color].primary }} />
              ))}
            </span>
          </button>
        ))}
      </div>
      {mode === 'computer' && <p>You vs {count - 1} {count === 2 ? 'bot' : 'bots'}</p>}
      {error && <p className="error-banner" role="alert">{error}</p>}
      <button className="action primary" disabled={loading} onClick={() => startLocalGame(mode, count)}>
        {loading ? 'Connecting…' : 'Start Game'}
      </button>
    </>
  );
}

function JoinRoom() {
  const { joinFriendRoom, error, loading } = useGame();
  const [code, setCode] = useState('');

  return (
    <form onSubmit={(event) => { event.preventDefault(); joinFriendRoom(code); }}>
      <label className="field">
        Room code
        <input
          className="code-input"
          value={code}
          placeholder="ABC123"
          onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
          autoComplete="off"
          spellCheck="false"
        />
      </label>
      {error && <p className="error-banner" role="alert">{error}</p>}
      <button className="action primary" disabled={loading || code.length !== 6}>
        {loading ? 'Connecting…' : 'Join Room'}
      </button>
    </form>
  );
}

function EditProfile({ onClose }) {
  const { playerName, updateSettings } = useGame().preferences;
  const [name, setName] = useState(playerName);
  function save(event) {
    event.preventDefault();
    updateSettings({ playerName: name.trim().replace(/\s+/g, ' ') });
    onClose();
  }

  return (
    <form onSubmit={save}>
      <label className="field">
        Player name
        <input maxLength={16} value={name} placeholder="Player 1" onChange={(event) => setName(event.target.value)} />
      </label>
      <button className="action primary">Save</button>
    </form>
  );
}

const titles = { computer: 'vs Computer', local: 'Pass & Play', join: 'Join with Code', profile: 'Your Profile' };

export default function HomeDialogs({ dialog, onClose }) {
  const { loading } = useGame();
  if (!dialog) return null;
  return (
    <Modal title={titles[dialog]} onClose={loading ? undefined : onClose}>
      {dialog === 'join' && <JoinRoom />}
      {dialog === 'profile' && <EditProfile onClose={onClose} />}
      {(dialog === 'computer' || dialog === 'local') && <LocalSetup mode={dialog} />}
    </Modal>
  );
}
