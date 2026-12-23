import { useGame } from '../../context/GameContext.jsx';
import { ROLL_MS, rollEvents } from '../board/turnAnimation.js';
import './AnimatedDice.css';

// Opposite faces sum to seven. The final rotation always shows the server roll.
const faces = [
  { x: 0, y: 0, pips: [5] },
  { x: 90, y: 0, pips: [1, 9] },
  { x: 0, y: 90, pips: [1, 5, 9] },
  { x: 0, y: -90, pips: [1, 3, 7, 9] },
  { x: -90, y: 0, pips: [1, 3, 5, 7, 9] },
  { x: 0, y: 180, pips: [1, 3, 4, 6, 7, 9] },
];

function Die({ value, rolling }) {
  const face = faces[value - 1];
  return (
    <span className="die" aria-hidden="true">
      <span className={`cube ${rolling ? 'rolling' : ''}`} style={{
        '--land-x': `${-face.x}deg`, '--land-y': `${-face.y}deg`, '--roll-time': `${ROLL_MS}ms`,
      }}>
        {faces.map(({ x, y, pips }) => (
          <span key={pips.length} className="die-face"
            style={{ transform: `rotateX(${x}deg) rotateY(${y}deg) translateZ(calc(var(--die) / 2))` }}>
            {pips.map((pip) => (
              <i key={pip} style={{ gridRow: Math.ceil(pip / 3), gridColumn: ((pip - 1) % 3) + 1 }} />
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}

export default function AnimatedDice({ player, active }) {
  const { isLocalTurn, isAnimating, loading, gameState, rollDice } = useGame();
  const { turnId, lastEvent, phase } = gameState;
  const ready = active && isLocalTurn && phase === 'ROLL' && !isAnimating && !loading;
  const result = lastEvent.color === player.color && lastEvent.diceValue;
  const rolling = active && isAnimating && rollEvents.includes(lastEvent.type);

  return (
    <button
      className={`dice-btn ${result ? 'has-result' : ''}`}
      onClick={rollDice}
      data-silent
      aria-label={ready ? 'Roll dice' : `${player.name}’s die${result ? ` — ${result}` : ''}`}
      disabled={!ready}
    >
      <Die key={turnId} value={result || 5} rolling={rolling} />
      {ready && (
        <svg className="roll-arrow" viewBox="0 0 54 44" aria-hidden="true">
          <defs>
            <linearGradient id="arrow-fill" x2="0" y2="1">
              <stop stopColor="#fff" /><stop offset=".38" stopColor="#ffff69" />
              <stop offset=".62" stopColor="#ffd319" /><stop offset="1" stopColor="#ff8d0b" />
            </linearGradient>
          </defs>
          <path d="M3 22 27 3v9h23v20H27v9Z" strokeLinejoin="round" stroke="#733207" strokeWidth="5" />
          <path d="M3 22 27 3v9h23v20H27v9Z" strokeLinejoin="round" stroke="#fff8a5" strokeWidth="2.6"
            fill="url(#arrow-fill)" />
        </svg>
      )}
    </button>
  );
}
