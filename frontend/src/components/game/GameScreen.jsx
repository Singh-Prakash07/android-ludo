import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import robot from '../../assets/robot.webp';
import titleArt from '../../assets/title.webp';
import { useGame } from '../../context/GameContext.jsx';
import { COLOR_THEME } from '../shared/colors.js';
import LudoBoard from '../board/LudoBoard.jsx';
import { rollEvents } from '../board/turnAnimation.js';
import Controls from '../shared/Controls.jsx';
import Modal from '../shared/Modal.jsx';
import AnimatedDice from './AnimatedDice.jsx';
import WinCelebrationOverlay from './WinCelebrationOverlay.jsx';
import { activeSeat, tableLayout } from './tableLayout.js';
import './GameScreen.css';

function PlayerSeat({ player, corner, active }) {
  const { mode, clientId } = useGame();
  const { color, isAI, disconnected, finishedCount, tokens } = player;
  const you = mode !== 'local' && player.id === clientId;
  const theme = COLOR_THEME[color];
  return (
    <div
      className={`player-seat ${corner} ${corner.endsWith('e') ? 'east' : 'west'} ${active ? 'active' : ''}`}
      style={{ gridArea: corner, '--color': theme.primary, '--light': theme.light, '--dark': theme.dark }}
      aria-current={active ? 'step' : undefined}
      role="group"
      aria-label={`${player.name}, ${color}, ${finishedCount} of ${tokens.length} home`}
    >
      <div className="seat-profile">
        <div className={`portrait ${isAI ? 'bot' : 'human'} ${color}`}>
          {isAI && <img src={robot} alt="" />}
        </div>
        <span className="seat-name" title={player.name}>{you ? 'You' : player.name}</span>
      </div>
      <div className="seat-dice">
        <AnimatedDice player={player} active={active} />
        {disconnected ? <small>Offline</small> : (
          <div className="home-count" title={`${finishedCount} of ${tokens.length} home`} aria-hidden="true">
            {tokens.map((_, index) => <i className={index < finishedCount ? 'filled' : ''} key={index} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function turnHint(game, isLocalTurn) {
  const { lastEvent, phase, players } = game;
  const actor = players.find((player) => player.color === lastEvent.color);
  if (phase === 'MOVE') return isLocalTurn ? 'Tap a glowing piece' : 'Choosing a piece…';
  if (lastEvent.type === 'NO_MOVES') return `${actor.name} rolled ${lastEvent.diceValue} • No move`;
  if (lastEvent.type === 'THREE_SIXES') return 'Three sixes! Turn passed';
  if (lastEvent.type === 'CAPTURE') return 'Capture! Roll again';
  if (lastEvent.bonusTurn) return 'Bonus roll!';
  if (!isLocalTurn) return 'Waiting for a roll…';
  if (game.needsSix) return 'Roll a 6 to start';
  return 'Tap your die to roll';
}

export default function GameScreen() {
  const { room, board, mode, clientId, current, isLocalTurn, isAnimating, gameState, error, exitSession } = useGame();
  const [leaving, setLeaving] = useState(false);
  const { players, lastEvent, phase } = gameState;
  const byColor = Object.fromEntries(players.map((player) => [player.color, player]));
  const viewer = players.find((player) => player.id === clientId) ?? players[0];
  const { rotation, corners } = tableLayout(board.colorsByCount[4], viewer.color);
  const active = activeSeat(current, lastEvent, isAnimating);
  const gameOver = phase === 'GAME_OVER';
  const yourTurn = mode !== 'local' && byColor[active].id === clientId;
  const title = mode === 'friends' ? `Room ${room.code}` : mode === 'computer' ? 'vs Computer' : 'Pass & Play';

  return (
    <div className="game-page">
      <header className="game-header">
        <button aria-label="Leave game" className="icon-btn" onClick={() => setLeaving(true)}>
          <ArrowLeft />
        </button>
        <h1>{title}</h1>
        <img className="game-brand" src={titleArt} alt="Ludo Arena" />
        <Controls />
      </header>

      <section className="match" aria-label="Ludo game">
        {Object.entries(corners).map(([corner, color]) => byColor[color] && (
          <PlayerSeat key={color} corner={corner} player={byColor[color]} active={active === color} />
        ))}
        <LudoBoard rotation={rotation} turnColor={active} />
      </section>

      <div className="turn-panel" aria-live="polite" aria-atomic="true">
        <span className="turn-color" style={{ backgroundColor: COLOR_THEME[active].primary }} />
        <h2>{yourTurn ? 'Your turn' : `${byColor[active].name}’s turn`}</h2>
        <p>{isAnimating
          ? rollEvents.includes(lastEvent.type) ? 'Rolling…' : 'Moving…'
          : turnHint(gameState, isLocalTurn)}</p>
      </div>
      {error && !gameOver && <p className="error-banner" role="alert">{error}</p>}
      {leaving && !gameOver && (
        <Modal title="Leave game?" onClose={() => setLeaving(false)}>
          <p>{mode === 'friends' ? 'You won’t be able to rejoin this match.' : 'Your progress in this match will be lost.'}</p>
          <button className="action primary" onClick={() => setLeaving(false)}>Keep Playing</button>
          <button className="action" onClick={exitSession}>Leave Game</button>
        </Modal>
      )}
      {gameOver && !isAnimating && <WinCelebrationOverlay />}
    </div>
  );
}
