import React, { useEffect, useRef, useState } from 'react';
import { COLOR_THEME } from '../engine/constants.js';

const PIP_POSITIONS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

const ROLL_EVENT_TYPES = new Set(['ROLL', 'NO_MOVES', 'THREE_SIXES']);

export default function AnimatedDice({ value, activeColor, canRoll, turnId, lastEvent, onRoll }) {
  const [rolling, setRolling] = useState(false);
  const prevTurnIdRef = useRef(turnId);
  const theme = COLOR_THEME[activeColor] || COLOR_THEME.red;

  useEffect(() => {
    const isNewTurn = prevTurnIdRef.current !== turnId;
    prevTurnIdRef.current = turnId;

    if (isNewTurn && value !== null && ROLL_EVENT_TYPES.has(lastEvent?.type)) {
      setRolling(true);
      const timer = setTimeout(() => setRolling(false), 390);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [turnId, value, lastEvent?.type]);

  const pips = PIP_POSITIONS[value] || PIP_POSITIONS[1];

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={!canRoll}
      aria-label={canRoll ? 'Roll dice' : 'Dice'}
      className={`dice-btn ${canRoll ? 'ready' : ''}`}
      style={{
        borderColor: canRoll ? theme.primary : '#D4CFC3',
        backgroundColor: canRoll ? theme.light : '#F4F1EA',
      }}
    >
      <div
        className={`dice-face ${rolling ? 'rolling' : ''}`}
        style={{
          width: 60,
          height: 60,
          borderColor: canRoll ? theme.primary : '#C4BEB0',
        }}
      >
        <svg width="60" height="60" viewBox="0 0 100 100">
          {value === null ? (
            <circle cx={50} cy={50} r={10} fill={theme.primary} opacity={0.45} />
          ) : (
            pips.map(([cx, cy], idx) => (
              <circle
                key={`${cx}-${cy}-${idx}`}
                cx={cx}
                cy={cy}
                r={9.5}
                fill={value === 6 ? theme.primary : '#1F2430'}
              />
            ))
          )}
        </svg>
      </div>
    </button>
  );
}
