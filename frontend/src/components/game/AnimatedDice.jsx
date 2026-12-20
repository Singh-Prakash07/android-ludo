import { useGame } from '../../context/GameContext.jsx';
import { ROLL_MS, rollEvents } from '../board/turnAnimation.js';
import './AnimatedDice.css';

const pips = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
};

export default function AnimatedDice() {
  const { isLocalTurn, isAnimating, loading, gameState, rollDice } = useGame();
  const { turnId, lastEvent, diceValue, phase } = gameState;
  const ready = isLocalTurn && phase === 'ROLL' && !isAnimating && !loading;
  const rolling = rollEvents.includes(lastEvent.type);

  return (
    <button
      className="dice-btn"
      onClick={rollDice}
      data-silent
      aria-label={ready ? 'Roll dice' : `Dice ${diceValue || ''}`}
      disabled={!ready}
    >
      {ready && 'Roll'}
      <span
        key={turnId}
        className={`dice-face ${rolling ? 'rolling' : ''}`}
        style={{ '--roll-time': `${ROLL_MS}ms` }}
      >
        {pips[diceValue ?? 5].map((pip) => (
          <span key={pip} style={{ gridRow: Math.ceil(pip / 3), gridColumn: ((pip - 1) % 3) + 1 }} />
        ))}
      </span>
    </button>
  );
}
