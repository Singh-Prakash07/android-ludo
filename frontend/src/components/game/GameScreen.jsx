import { useState } from 'react';
import { List } from 'lucide-react';
import { useGame } from '../../context/GameContext.jsx';
import { COLOR_THEME } from '../shared/colors.js';
import LudoBoard from '../board/LudoBoard.jsx';
import TokenPin from '../board/TokenPin.jsx';
import { rollEvents } from '../board/turnAnimation.js';
import Controls from '../shared/Controls.jsx';
import Modal from '../shared/Modal.jsx';
import AnimatedDice from './AnimatedDice.jsx';
import WinCelebrationOverlay from './WinCelebrationOverlay.jsx';
import { activeSeat, placeNames, tableLayout } from './tableLayout.js';
import './GameScreen.css';

function PlayerSeat({ player, corner, active }) {
  const { color, name, disconnected, finishedCount, tokens, rank } = player;
  const progress = rank ? `${placeNames[rank - 1]} place` : `${finishedCount} of ${tokens.length} home`;
  return (
    <div
      className={`player-seat ${corner} ${corner.endsWith('e') ? 'east' : 'west'}`}
      style={{ gridArea: corner }}
      aria-current={active ? 'step' : undefined}
      role="group"
      aria-label={`${name}, ${COLOR_THEME[color].name}, ${progress}`}
      title={`${name} · ${progress}`}
    >
      <div className="seat-marker"><TokenPin color={color} /></div>
      <div className="seat-dice">
        {disconnected ? <small>Offline</small> : active && <AnimatedDice player={player} />}
      </div>
    </div>
  );
}

function turnHint(game, isLocalTurn) {
  const { lastEvent, phase, players } = game;
  const actor = players.find((player) => player.color === lastEvent.color);
  if (phase === 'MOVE') return isLocalTurn ? 'Tap a glowing piece' : 'Choosing a piece…';
  if (lastEvent.type === 'FINISH') return `${actor.name} finished ${placeNames[actor.rank - 1].toLowerCase()}!`;
  if (lastEvent.type === 'NO_MOVES') return `${actor.name} rolled ${lastEvent.diceValue} • No move`;
  if (game.consecutiveSixes >= 2) return 'Two sixes! Next roll is 1–5';
  if (lastEvent.type === 'CAPTURE') return 'Capture! Bonus roll';
  if (lastEvent.bonusTurn) return 'Bonus roll!';
  if (!isLocalTurn) return 'Waiting for a roll…';
  if (game.needsSix) return 'Roll a 6 to start';
  return 'Tap your die to roll';
}

export default function GameScreen() {
  const { room, board, mode, clientId, current, isLocalTurn, isAnimating, gameState, error, exitSession } = useGame();
  const [menu, setMenu] = useState(false);
  const { players, lastEvent, phase } = gameState;
  const byColor = Object.fromEntries(players.map((player) => [player.color, player]));
  const viewer = players.find((player) => player.id === clientId) ?? players[0];
  const { rotation, corners } = tableLayout(board.colorsByCount[4], viewer.color);
  const active = activeSeat(current, lastEvent, isAnimating);
  const gameOver = phase === 'GAME_OVER';
  const opening = lastEvent.type === 'START' || lastEvent.type === 'RESTART';
  const yourTurn = mode !== 'local' && byColor[active].id === clientId;
  const title = mode === 'friends' ? `Room ${room.code}` : mode === 'computer' ? 'vs Computer' : 'Pass & Play';

  return (
    <div className="game-page">
      <section className="match" aria-label="Ludo game">
        {Object.entries(corners).map(([corner, color]) => byColor[color] && (
          <PlayerSeat key={color} corner={corner} player={byColor[color]} active={active === color} />
        ))}
        <LudoBoard rotation={rotation} turnColor={active} />
      </section>

      <footer className="game-footer">
        <button className="icon-btn game-menu" aria-label="Game menu" onClick={() => setMenu(true)}>
          <List />
        </button>
        <div className={`turn-panel ${opening && isLocalTurn ? 'opening' : ''}`} aria-live="polite" aria-atomic="true">
          <strong>{yourTurn ? 'Your turn' : `${byColor[active].name}’s turn`}</strong>
          <span>{isAnimating
            ? rollEvents.includes(lastEvent.type) ? 'Rolling…' : 'Moving…'
            : turnHint(gameState, isLocalTurn)}</span>
        </div>
      </footer>
      {error && !gameOver && <p className="error-banner" role="alert">{error}</p>}
      {menu && !gameOver && (
        <Modal title={title} onClose={() => setMenu(false)}>
          <Controls />
          <button className="action primary" onClick={() => setMenu(false)}>Keep Playing</button>
          <p>{mode === 'friends' ? 'If you leave, you won’t be able to rejoin.' : 'Leaving ends this match.'}</p>
          <button className="action" onClick={exitSession}>Leave Game</button>
        </Modal>
      )}
      {gameOver && !isAnimating && <WinCelebrationOverlay />}
    </div>
  );
}
