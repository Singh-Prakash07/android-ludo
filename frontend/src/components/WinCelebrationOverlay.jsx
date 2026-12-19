import React, { useMemo } from 'react';
import { COLOR_THEME } from '../engine/constants.js';

const CONFETTI_COLORS = ['#E63946', '#2A9D5C', '#F4B400', '#2B7DE9', '#FF6B9D', '#9B5DE5'];

export default function WinCelebrationOverlay({
  winnerColor,
  rankings,
  isHost,
  canRestart = true,
  mode,
  roomCode,
  onRestart,
  onExit,
}) {
  const winner = rankings?.[0];
  const theme = COLOR_THEME[winnerColor] || COLOR_THEME.yellow;

  const confetti = useMemo(
    () =>
      Array.from({ length: 32 }, (_, idx) => ({
        id: idx,
        left: `${(idx * 31) % 98}%`,
        width: 8 + (idx % 4) * 3,
        height: idx % 2 === 0 ? 7 : 11,
        color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
        duration: `${2.2 + (idx % 5) * 0.45}s`,
        delay: `${(idx % 7) * 0.22}s`,
      })),
    []
  );

  return (
    <div className="celebration-backdrop" role="dialog" aria-modal="true">
      {confetti.map((piece) => (
        <div
          key={piece.id}
          className="confetti-piece"
          style={{
            left: piece.left,
            width: piece.width,
            height: piece.height,
            backgroundColor: piece.color,
            borderRadius: piece.id % 3 === 0 ? '50%' : '2px',
            animationDuration: piece.duration,
            animationDelay: piece.delay,
          }}
        />
      ))}

      <div className="celebration-card">
        <div
          style={{
            width: 74,
            height: 74,
            borderRadius: '50%',
            backgroundColor: theme.light,
            border: `3px solid ${theme.primary}`,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 10,
          }}
        >
          <svg width="42" height="42" viewBox="0 0 24 24">
            <path
              d="M7 4h10v4a5 5 0 0 1-4 4.9V16h3v2H8v-2h3v-3.1A5 5 0 0 1 7 8V4Zm-2 2H3v2a3 3 0 0 0 3 3V9a1 1 0 0 1-1-1V6Zm14 0h2v2a3 3 0 0 1-3 3V9a1 1 0 0 0 1-1V6Z"
              fill={theme.primary}
            />
          </svg>
        </div>

        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: '#6B7280' }}>
          VICTORY!
        </div>
        <h2 style={{ margin: '4px 0 6px', fontSize: '1.75rem', fontWeight: 900, color: theme.dark }}>
          {winner ? `${winner.name} Wins!` : 'Game Over'}
        </h2>

        {mode === 'friends' && roomCode ? (
          <span
            style={{
              display: 'inline-block',
              fontSize: 12,
              fontWeight: 700,
              color: '#4B5563',
              background: '#F3F4F6',
              padding: '4px 12px',
              borderRadius: 999,
            }}
          >
            Same Room Session: {roomCode}
          </span>
        ) : null}

        <div className="rankings-box">
          <div style={{ fontSize: 12, fontWeight: 800, color: '#374151', marginBottom: 6 }}>
            FINAL RANKINGS
          </div>
          {(rankings || []).map((entry) => {
            const pTheme = COLOR_THEME[entry.color] || COLOR_THEME.red;
            return (
              <div key={entry.id} className="rank-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong style={{ width: 24 }}>#{entry.rank}</strong>
                  <span className="dot" style={{ backgroundColor: pTheme.primary }} />
                  <span style={{ fontWeight: 700 }}>
                    {entry.name}
                    {entry.disconnected ? ' (Offline)' : ''}
                  </span>
                </div>
                <span style={{ fontWeight: 700, color: '#4B5563' }}>
                  {entry.finishedCount}/4 Home
                </span>
              </div>
            );
          })}
        </div>

        {isHost ? (
          canRestart ? (
            <button
              type="button"
              onClick={onRestart}
              className="btn-primary"
              style={{ backgroundColor: theme.primary, color: theme.text }}
            >
              Restart Game
            </button>
          ) : (
            <div className="waiting-box">
              At least 2 connected players are required to restart this room.
            </div>
          )
        ) : (
          <div className="waiting-box">
            Waiting for the Host to click Restart Game...
          </div>
        )}

        <button
          type="button"
          onClick={onExit}
          style={{
            marginTop: 12,
            background: 'none',
            border: 'none',
            color: '#4B5563',
            fontWeight: 700,
            fontSize: '0.88rem',
          }}
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}
