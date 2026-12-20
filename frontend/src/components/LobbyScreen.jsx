import React, { useState } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { COLOR_THEME, getActiveCornerColors } from '../engine/constants.js';

export default function LobbyScreen() {
  const { room, clientId, isHost, error, startFriendGame, exitSession } = useGame();
  const [inviteStatus, setInviteStatus] = useState('');

  if (!room) return null;

  const playerCount = room.players.length;
  const canStart = isHost && playerCount > 1;
  const previewColors = playerCount >= 2 ? getActiveCornerColors(playerCount) : ['red'];

  const getInviteUrl = () => {
    const invite = new URL(window.location.href);
    invite.searchParams.set('room', room.code);
    return invite.toString();
  };

  const handleInvite = async () => {
    const inviteUrl = getInviteUrl();
    const shareData = {
      title: 'Join my Ludo Arena room',
      text: 'Tap this link to join my Ludo Arena game.',
      url: inviteUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setInviteStatus('Invite shared!');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
        setInviteStatus('Invite link copied!');
      } else {
        setInviteStatus('Copy this link: ' + inviteUrl);
      }
    } catch {
      // Sharing can be cancelled by the user. Fall back to copying when possible.
      try {
        await navigator.clipboard?.writeText(inviteUrl);
        setInviteStatus('Invite link copied!');
      } catch {
        setInviteStatus('Unable to share the invite link.');
      }
    }

    window.setTimeout(() => setInviteStatus(''), 2800);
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
          PRIVATE ROOM
        </div>
        <div className="room-code-value">Ready to invite</div>
        <div style={{ fontSize: 13, color: '#D1D5DB' }}>
          Friends join immediately from your link. No code or password required.
        </div>
        <button type="button" className="copy-btn" onClick={handleInvite}>
          Share Invite Link
        </button>
        {inviteStatus ? <div style={{ fontSize: 12, color: '#D1D5DB', marginTop: 8 }}>{inviteStatus}</div> : null}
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
