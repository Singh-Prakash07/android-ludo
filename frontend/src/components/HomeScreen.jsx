import React, { useState } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { COLOR_THEME, getActiveCornerColors } from '../engine/constants.js';

export default function HomeScreen() {
  const {
    backendUrl,
    setBackendUrl,
    loading,
    error,
    clearError,
    startComputerGame,
    createFriendRoom,
    joinFriendRoom,
  } = useGame();

  const [computerPlayers, setComputerPlayers] = useState(4);
  const [joinCode, setJoinCode] = useState('');
  const [showServerConfig, setShowServerConfig] = useState(false);

  const activeCorners = getActiveCornerColors(computerPlayers);

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    clearError();
    joinFriendRoom(joinCode);
  };

  return (
    <div className="page-container">
      <header className="home-header">
        <svg width="58" height="58" viewBox="0 0 60 60">
          <rect x={2} y={2} width={26} height={26} rx={6} fill={COLOR_THEME.red.primary} />
          <rect x={32} y={2} width={26} height={26} rx={6} fill={COLOR_THEME.green.primary} />
          <rect x={32} y={32} width={26} height={26} rx={6} fill={COLOR_THEME.yellow.primary} />
          <rect x={2} y={32} width={26} height={26} rx={6} fill={COLOR_THEME.blue.primary} />
          <polygon points="30,16 44,30 30,44 16,30" fill="#FFFFFF" stroke="#1F2430" strokeWidth={2} />
          <circle cx={30} cy={30} r={5} fill="#1F2430" />
        </svg>
        <h1 className="home-title">LUDO ARENA</h1>
        <p className="home-subtitle">React.js 2D Board • FastAPI WebSocket Multiplayer</p>
      </header>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Play with Computer</h2>
          <span className="pill-badge">LOCAL AI</span>
        </div>
        <p className="card-desc">
          Auto-named Player 1 vs smart Bots. Select 2, 3, or 4 players on the unified 2D board.
        </p>

        <span className="field-label">Select Players</span>
        <div className="count-row">
          {[2, 3, 4].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => setComputerPlayers(count)}
              className={`count-pill ${computerPlayers === count ? 'selected' : ''}`}
            >
              {count} Players
            </button>
          ))}
        </div>

        <div className="corner-preview">
          <span className="field-label" style={{ marginBottom: 4 }}>
            Active Corners {computerPlayers === 2 ? '(Opposite Diagonal)' : ''}
          </span>
          <div className="corner-chips">
            {activeCorners.map((color) => (
              <span key={color} className="corner-chip">
                <span className="dot" style={{ backgroundColor: COLOR_THEME[color].primary }} />
                {COLOR_THEME[color].name}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => startComputerGame(computerPlayers)}
        >
          Start Computer Match
        </button>
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Play with Friends</h2>
          <span className="pill-badge live">FASTAPI LIVE</span>
        </div>
        <p className="card-desc">
          Create a friend room or join with a code. Host starts whenever 2–4 players are ready.
        </p>

        <button
          type="button"
          className="btn-primary blue"
          disabled={loading}
          onClick={() => createFriendRoom(4)}
        >
          {loading ? 'Connecting...' : 'Create Friend Room'}
        </button>

        <div className="divider-row">OR JOIN WITH CODE</div>

        <form onSubmit={handleJoinSubmit} className="join-row">
          <input
            type="text"
            value={joinCode}
            onChange={(e) => {
              clearError();
              setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
            }}
            placeholder="ROOM CODE"
            maxLength={8}
            className="code-input"
            aria-label="Room Code"
          />
          <button type="submit" disabled={loading} className="btn-submit">
            Submit
          </button>
        </form>
      </section>

      <button
        type="button"
        className="server-toggle"
        onClick={() => setShowServerConfig((prev) => !prev)}
      >
        {showServerConfig ? 'Hide FastAPI Backend URL' : 'FastAPI Backend Settings'}
      </button>

      {showServerConfig ? (
        <div className="card" style={{ padding: 14 }}>
          <label className="field-label" htmlFor="backend-url">
            FastAPI Server URL
          </label>
          <input
            id="backend-url"
            type="text"
            value={backendUrl}
            onChange={(e) => setBackendUrl(e.target.value)}
            className="server-input"
          />
        </div>
      ) : null}
    </div>
  );
}
