import React, { useState } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { COLOR_THEME, getActiveCornerColors } from '../engine/constants.js';

export default function LobbyScreen() {
  const { room, clientId, isHost, error, startFriendGame, exitSession } = useGame();
  const [copied, setCopied] = useState(false);

  if (!room) return null;

  const playerCount = room.players.length;
  const canStart = isHost && playerCount > 1;
  const previewColors = playerCount >= 2 ? getActiveCornerColors(playerCount) : ['red'];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked on insecure origin
    }
  };

  return (
    <div className="page-container">
      <div className="top-bar">
        <button type="button" className="btn-subtle" onClick={exitSession}>
          Leave
        </button>
        <strong style={{ fontSize: '1.1rem' }}>Friend Lobby</strong>
        <span style={{ width: 64 }} />
      </div>

      <div className="room-code-hero">
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.5, color: '#9CA3AF' }}>
          ROOM CODE
        </div>
        <div className="room-code-value">{room.code}</div>
        <div style={{ fontSize: 13, color: '#D1D5DB' }}>
          Share this code with friends to join immediately
        </div>
        <button type="button" className="copy-btn" onClick={handleCopy}>
          {copied ? 'Copied!' : 'Copy Room Code'}
        </button>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      <div className="card">
        <div className="card-header" style={{ marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
            Players in Room ({playerCount}/{room.maxPlayers})
          </h3>
          {playerCount === 2 ? (
            <span className="pill-badge">Opposite Diagonal Corners</span>
          ) : null}
        </div>

        {room.players.map((player, idx) => {
          const assignedColor = previewColors[idx] || 'blue';
          const theme = COLOR_THEME[assignedColor];
          const isYou = player.id === clientId;

          return (
            <div key={player.id} className="player-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span
                  className="dot"
                  style={{ width: 22, height: 22, backgroundColor: theme.primary }}
                />
                <div>
                  <div style={{ fontWeight: 800 }}>
                    {player.name}
                    {isYou ? ' (You)' : ''}
                  </div>
                  <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 600 }}>
                    Corner: {theme.name}
                  </div>
                </div>
              </div>
              {player.isHost ? <span className="host-tag">HOST</span> : null}
            </div>
          );
        })}
      </div>

      {isHost ? (
        <div>
          <button
            type="button"
            className="btn-primary green"
            disabled={!canStart}
            onClick={startFriendGame}
          >
            {canStart ? `Start Game (${playerCount} Players)` : 'Waiting for 1+ more player...'}
          </button>
          <p style={{ textAlign: 'center', fontSize: 12, color: '#6B7280', marginTop: 8 }}>
            Host controls start. Board dynamically scales to {Math.max(2, playerCount)} players.
          </p>
        </div>
      ) : (
        <div className="waiting-box">Waiting for the Host to start the match...</div>
      )}
    </div>
  );
}
