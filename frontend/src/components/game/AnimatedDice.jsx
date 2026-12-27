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

function Die({ value, rolling, maxRoll = 6 }) {
  const face = faces[value - 1];
  return (
    <span className="die" aria-hidden="true">
      <span className={`cube ${rolling ? 'rolling' : ''}`} style={{
        '--land-x': `${-face.x}deg`, '--land-y': `${-face.y}deg`, '--roll-time': `${ROLL_MS}ms`,
      }}>
        {faces.map(({ x, y, pips }, index) => (
          <span key={index} className="die-face"
            style={{ transform: `rotateX(${x}deg) rotateY(${y}deg) translateZ(calc(var(--die) / 2))` }}>
            {/* Repeat the one on the back so the spin never flashes a forbidden six. */}
            {(index < maxRoll ? pips : faces[0].pips).map((pip) => (
              <i key={pip} style={{ gridRow: Math.ceil(pip / 3), gridColumn: ((pip - 1) % 3) + 1 }} />
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}

export default function AnimatedDice({ player }) {
  const { isLocalTurn, isAnimating, loading, gameState, rollDice } = useGame();
  const { turnId, lastEvent, phase } = gameState;
  const ready = isLocalTurn && phase === 'ROLL' && !isAnimating && !loading;
  const result = lastEvent.color === player.color && lastEvent.diceValue;
  const rolling = isAnimating && rollEvents.includes(lastEvent.type);

  return (
    <button
      className="dice-btn"
      onClick={rollDice}
      data-silent
      aria-label={ready ? 'Roll dice' : `${player.name}’s die${result ? ` — ${result}` : ''}`}
      disabled={!ready}
    >
      <Die key={turnId} value={result || 1} rolling={rolling} maxRoll={rolling ? lastEvent.maxRoll : 6} />
      {ready && (
        <svg className="roll-arrow" viewBox="0 0 50 60" aria-hidden="true">
          <defs>
            <linearGradient id="arrow-fill" x2="1" y2="0">
              <stop stopColor="#f6440b" /><stop offset=".55" stopColor="#ffaf00" />
              <stop offset="1" stopColor="#ffec00" />
            </linearGradient>
          </defs>
          <path d="M1 30 36 1v9h12v40H36v9Z" strokeLinejoin="round" stroke="#271424" strokeWidth="2" fill="url(#arrow-fill)" />
        </svg>
      )}
    </button>
  );
}
