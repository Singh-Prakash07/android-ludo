import { useLayoutEffect, useState } from 'react';
import { ArrowLeft, Bot, UserRound } from 'lucide-react';
import { useGame } from '../../context/GameContext.jsx';
import { COLOR_THEME } from '../../engine/constants.js';
import { playSound } from '../../services/sounds.js';
import LudoBoard from '../board/LudoBoard.jsx';
import { animationDuration, rollEvents } from '../board/turnAnimation.js';
import Controls from '../shared/Controls.jsx';
import Modal from '../shared/Modal.jsx';
import AnimatedDice from './AnimatedDice.jsx';
import WinCelebrationOverlay from './WinCelebrationOverlay.jsx';
import './GameScreen.css';

function PlayerSeat({ player }) {
  const { current, mode, clientId } = useGame();
  if (!player) return <span />;

  const active = current.id === player.id;
  const you = mode === 'friends' ? clientId === player.id : mode === 'computer' && !player.isAI;
  const Icon = player.isAI ? Bot : UserRound;
  return (
    <div
      className={`player-seat ${active ? 'active' : ''}`}
      style={{ '--color': COLOR_THEME[player.color].primary }}
      aria-current={active ? 'step' : undefined}
    >
      <Icon aria-label={player.color} />
      <span>{you ? 'You' : player.name}</span>
      <small>{player.disconnected ? 'Offline' : `${player.finishedCount}/4`}</small>
    </div>
  );
}

function turnHint(game, isLocalTurn) {
  const { lastEvent, phase, currentTurnIndex, players } = game;
  const actor = players.find((player) => player.color === lastEvent.color);
  if (phase === 'MOVE') return isLocalTurn ? 'Tap a glowing piece' : 'Choosing a piece…';
  if (lastEvent.type === 'NO_MOVES') return `${actor.name} rolled ${lastEvent.diceValue} • No move`;
  if (lastEvent.type === 'THREE_SIXES') return 'Three sixes! Turn passed';
  if (lastEvent.type === 'CAPTURE') return 'Capture! Roll again';
  if (lastEvent.bonusTurn) return 'Bonus roll!';
  if (!isLocalTurn) return 'Waiting for a roll…';
  if (players[currentTurnIndex].tokens.every((token) => token === -1)) return 'Roll a 6 to start';
  return 'Roll the dice';
}

function useTurnAnimation() {
  const { gameState, setIsAnimating, preferences } = useGame();
  const { lastEvent, turnId } = gameState;
  useLayoutEffect(() => {
    const duration = animationDuration(lastEvent);
    if (preferences.sound && duration) {
      if (rollEvents.includes(lastEvent.type)) playSound('roll');
      else if (lastEvent.type === 'CAPTURE') playSound('capture');
      else playSound(lastEvent.type === 'WIN' ? 'win' : 'move');
    }
    if (!duration || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsAnimating(false);
      return;
    }
    setIsAnimating(true);
    const timer = setTimeout(() => setIsAnimating(false), duration);
    return () => clearTimeout(timer);
    // A player disconnect can update the room without starting another turn.
  }, [turnId, setIsAnimating]);
}

export default function GameScreen() {
  const { room, mode, current, isLocalTurn, isAnimating, gameState, error, exitSession } = useGame();
  const [leaving, setLeaving] = useState(false);
  const { players, lastEvent, phase } = gameState;
  const byColor = Object.fromEntries(players.map((player) => [player.color, player]));
  const gameOver = phase === 'GAME_OVER';
  const yourTurn = isLocalTurn && mode !== 'local';
  const title = room ? `Room ${room.code}` : mode === 'computer' ? 'vs Computer' : 'Pass & Play';
  useTurnAnimation();

  return (
    <div className="game-page">
      <header className="game-header">
        <button aria-label="Leave game" className="icon-btn" onClick={() => setLeaving(true)}>
          <ArrowLeft />
        </button>
        <h1>{title}</h1>
        <Controls />
      </header>

      <section className="match" aria-label="Ludo game">
        <div className="seats">
          <PlayerSeat player={byColor.red} />
          <PlayerSeat player={byColor.green} />
        </div>
        <LudoBoard />
        <div className="seats">
          <PlayerSeat player={byColor.blue} />
          <PlayerSeat player={byColor.yellow} />
        </div>
      </section>

      <div className="turn-panel">
        <div aria-live="polite">
          <h2>{yourTurn ? 'Your turn' : `${current.name}’s turn`}</h2>
          <p>{isAnimating && rollEvents.includes(lastEvent.type) ? 'Rolling…' : turnHint(gameState, isLocalTurn)}</p>
        </div>
        <AnimatedDice />
      </div>
      {error && !gameOver && <p className="error-banner" role="alert">{error}</p>}
      {leaving && !gameOver && (
        <Modal title="Leave game?" onClose={() => setLeaving(false)}>
          <p>{room ? 'You won’t be able to rejoin this match.' : 'Your progress in this match will be lost.'}</p>
          <button className="action primary" onClick={() => setLeaving(false)}>Keep Playing</button>
          <button className="action" onClick={exitSession}>Leave Game</button>
        </Modal>
      )}
      {gameOver && !isAnimating && <WinCelebrationOverlay />}
    </div>
  );
}
