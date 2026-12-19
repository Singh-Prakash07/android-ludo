import React from 'react';
import { useGame } from '../context/GameContext.jsx';
import { COLOR_THEME } from '../engine/constants.js';
import AnimatedDice from './AnimatedDice.jsx';
import LudoBoard from './LudoBoard.jsx';
import WinCelebrationOverlay from './WinCelebrationOverlay.jsx';

export default function GameScreen() {
  const {
    mode,
    room,
    clientId,
    gameState,
    error,
    isAnimating,
    setIsAnimating,
    isHost,
    isLocalTurn,
    rollDice,
    moveToken,
    restartGame,
    exitSession,
  } = useGame();

  if (!gameState) return null;

  const connectedPlayersCount = gameState.players.filter((p) => !p.disconnected).length;
  const canHostRestart = isHost && (mode === 'computer' || connectedPlayersCount >= 2);

  const currentPlayer = gameState.players[gameState.currentTurnIndex];
  const currentTheme = COLOR_THEME[currentPlayer?.color] || COLOR_THEME.red;
  const canRoll = isLocalTurn && !isAnimating && gameState.phase === 'ROLL';

  let helperPrompt = 'Waiting...';
  if (gameState.phase === 'GAME_OVER') helperPrompt = 'Match Complete!';
  else if (isAnimating) helperPrompt = 'Moving token...';
  else if (isLocalTurn) {
    helperPrompt =
      gameState.phase === 'ROLL' ? 'Click the dice to roll!' : 'Click a glowing token to move!';
  } else {
    helperPrompt = `Waiting for ${currentPlayer?.name}...`;
  }

  return (
    <div className="game-container">
      <div className="top-bar">
        <button type="button" className="btn-subtle" onClick={exitSession}>
          Exit
        </button>
        <span className="room-pill">
          {mode === 'friends' && room
            ? `ROOM ${room.code}${isHost ? ' • HOST' : ''}`
            : `${gameState.players.length}P COMPUTER MATCH`}
        </span>
        <span style={{ width: 52 }} />
      </div>

      <div className="hud-grid">
        {gameState.players.map((p, idx) => {
          const theme = COLOR_THEME[p.color];
          const isTurn = idx === gameState.currentTurnIndex && gameState.phase !== 'GAME_OVER';
          const isYou =
            (mode === 'computer' && !p.isAI) || (mode === 'friends' && p.id === clientId);

          return (
            <div
              key={p.id}
              className="hud-card"
              style={{
                borderColor: isTurn ? theme.primary : '#E5E7EB',
                backgroundColor: isTurn ? theme.light : '#FFFFFF',
                opacity: p.disconnected ? 0.5 : 1,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="dot" style={{ backgroundColor: theme.primary }} />
                <strong style={{ fontSize: 12 }}>
                  {p.name}
                  {isYou ? '*' : ''}
                </strong>
              </div>
              <div style={{ fontSize: 11, color: '#4B5563', fontWeight: 600, marginTop: 2 }}>
                {p.disconnected ? 'Offline' : `${p.finishedCount}/4 Home`}
              </div>
            </div>
          );
        })}
      </div>

      <div className="status-banner" style={{ borderLeftColor: currentTheme.primary }}>
        {gameState.statusMessage}
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      <LudoBoard
        gameState={gameState}
        isLocalTurn={isLocalTurn}
        onTokenPress={moveToken}
        setIsAnimating={setIsAnimating}
      />

      <div className="bottom-dock">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span
            style={{
              alignSelf: 'flex-start',
              padding: '4px 12px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 800,
              backgroundColor: currentTheme.primary,
              color: currentTheme.text,
            }}
          >
            {currentPlayer?.name}
          </span>
          <span style={{ fontSize: 14, fontWeight: 700, color: '#374151' }}>{helperPrompt}</span>
        </div>

        <AnimatedDice
          value={gameState.diceValue}
          activeColor={currentPlayer?.color}
          canRoll={canRoll}
          turnId={gameState.turnId}
          lastEvent={gameState.lastEvent}
          onRoll={rollDice}
        />
      </div>

      {gameState.phase === 'GAME_OVER' ? (
        <WinCelebrationOverlay
          winnerColor={gameState.winnerColor}
          rankings={gameState.rankings}
          isHost={isHost}
          canRestart={canHostRestart}
          mode={mode}
          roomCode={room?.code}
          onRestart={restartGame}
          onExit={exitSession}
        />
      ) : null}
    </div>
  );
}
