import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getStepPathCoords,
  getTokenCoord,
  HOME_STRETCH_CELLS,
  OUTER_TRACK_CELLS,
  STAR_TRACK_INDICES,
  START_TRACK_INDICES,
  YARD_BASE_COORDS,
} from '../engine/boardCoords.js';
import { COLOR_THEME, FINISH_PROGRESS, PLAYER_COLORS, YARD_PROGRESS } from '../engine/constants.js';

function createStarPoints(cx, cy, outerR, innerR) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(3)},${(cy + r * Math.sin(angle)).toFixed(3)}`);
  }
  return pts.join(' ');
}

function getStackOffset(slotIdx, totalInStack) {
  if (totalInStack <= 1) return { dx: 0, dy: 0, scale: 1 };
  const angle = (2 * Math.PI * slotIdx) / totalInStack;
  const radius = totalInStack === 2 ? 0.16 : 0.2;
  return {
    dx: Math.cos(angle) * radius,
    dy: Math.sin(angle) * radius,
    scale: totalInStack >= 3 ? 0.78 : 0.86,
  };
}

const ENTRY_ARROWS = [
  { color: 'red', points: '0.28,7.25 0.75,7.5 0.28,7.75' },
  { color: 'green', points: '7.25,0.28 7.5,0.75 7.75,0.28' },
  { color: 'yellow', points: '14.72,7.25 14.25,7.5 14.72,7.75' },
  { color: 'blue', points: '7.25,14.72 7.5,14.25 7.75,14.72' },
];

const YARD_LAYOUT = [
  { color: 'red', x: 0, y: 0 },
  { color: 'green', x: 9, y: 0 },
  { color: 'yellow', x: 9, y: 9 },
  { color: 'blue', x: 0, y: 9 },
];

const START_CELL_BY_TRACK = Object.entries(START_TRACK_INDICES).reduce((acc, [col, idx]) => {
  acc.set(idx, col);
  return acc;
}, new Map());

/**
 * Memoized static 15x15 SVG board so token hops never re-render static tiles.
 */
const StaticBoardSvg = React.memo(function StaticBoardSvg({ activeColors, currentTurnColor, isGameOver }) {
  const activeColorSet = useMemo(() => new Set(activeColors || PLAYER_COLORS), [activeColors]);

  return (
    <svg width="100%" height="100%" viewBox="0 0 15 15" aria-hidden="true">
      <rect x={0} y={0} width={15} height={15} fill="#FAF7F0" stroke="#2D3142" strokeWidth={0.12} />

      {OUTER_TRACK_CELLS.map(([row, col], idx) => {
        const startColor = START_CELL_BY_TRACK.get(idx);
        const isStar = STAR_TRACK_INDICES.has(idx);
        const fill = startColor ? COLOR_THEME[startColor].primary : '#FFFFFF';
        return (
          <g key={`track-${idx}`}>
            <rect
              x={col}
              y={row}
              width={1}
              height={1}
              fill={fill}
              stroke="#C9C3B4"
              strokeWidth={0.05}
            />
            {isStar ? (
              <polygon
                points={createStarPoints(col + 0.5, row + 0.5, 0.34, 0.14)}
                fill="#D4A017"
                stroke="#9B7200"
                strokeWidth={0.03}
              />
            ) : null}
            {startColor ? (
              <polygon
                points={createStarPoints(col + 0.5, row + 0.5, 0.32, 0.14)}
                fill="#FFFFFF"
                opacity={0.92}
              />
            ) : null}
          </g>
        );
      })}

      {/* Home stretch entry chevrons */}
      {ENTRY_ARROWS.map(({ color, points }) => (
        <polygon
          key={`arrow-${color}`}
          points={points}
          fill={COLOR_THEME[color].primary}
          opacity={activeColorSet.has(color) ? 0.9 : 0.35}
        />
      ))}

      {PLAYER_COLORS.map((color) =>
        HOME_STRETCH_CELLS[color].map(([row, col], sIdx) => (
          <rect
            key={`stretch-${color}-${sIdx}`}
            x={col}
            y={row}
            width={1}
            height={1}
            fill={COLOR_THEME[color].primary}
            opacity={activeColorSet.has(color) ? 0.92 : 0.35}
            stroke="#FFFFFF"
            strokeWidth={0.05}
          />
        ))
      )}

      {YARD_LAYOUT.map(({ color, x, y }) => {
        const isActive = activeColorSet.has(color);
        const isTurn = currentTurnColor === color && !isGameOver;
        const theme = COLOR_THEME[color];
        return (
          <g key={`yard-${color}`}>
            <rect
              x={x}
              y={y}
              width={6}
              height={6}
              fill={theme.primary}
              opacity={isActive ? 1 : 0.32}
              stroke={isTurn ? '#1F2430' : '#2D3142'}
              strokeWidth={isTurn ? 0.16 : 0.06}
            />
            <rect
              x={x + 1}
              y={y + 1}
              width={4}
              height={4}
              rx={0.45}
              fill="#FFFFFF"
              opacity={isActive ? 1 : 0.6}
              stroke={theme.dark}
              strokeWidth={0.06}
            />
            {YARD_BASE_COORDS[color].map((pt, bIdx) => (
              <circle
                key={`base-${color}-${bIdx}`}
                cx={pt.x}
                cy={pt.y}
                r={0.52}
                fill={theme.light}
                opacity={isActive ? 1 : 0.45}
                stroke={theme.primary}
                strokeWidth={0.08}
              />
            ))}
          </g>
        );
      })}

      <polygon
        points="6,6 6,9 7.5,7.5"
        fill={COLOR_THEME.red.primary}
        opacity={activeColorSet.has('red') ? 1 : 0.35}
        stroke="#FFFFFF"
        strokeWidth={0.05}
      />
      <polygon
        points="6,6 9,6 7.5,7.5"
        fill={COLOR_THEME.green.primary}
        opacity={activeColorSet.has('green') ? 1 : 0.35}
        stroke="#FFFFFF"
        strokeWidth={0.05}
      />
      <polygon
        points="9,6 9,9 7.5,7.5"
        fill={COLOR_THEME.yellow.primary}
        opacity={activeColorSet.has('yellow') ? 1 : 0.35}
        stroke="#FFFFFF"
        strokeWidth={0.05}
      />
      <polygon
        points="6,9 9,9 7.5,7.5"
        fill={COLOR_THEME.blue.primary}
        opacity={activeColorSet.has('blue') ? 1 : 0.35}
        stroke="#FFFFFF"
        strokeWidth={0.05}
      />
      <circle cx={7.5} cy={7.5} r={0.36} fill="#FFFFFF" stroke="#2D3142" strokeWidth={0.06} />
      <polygon points={createStarPoints(7.5, 7.5, 0.25, 0.11)} fill="#F4B400" />
    </svg>
  );
});

function AnimatedToken({
  color,
  tokenIndex,
  progress,
  stackSlot,
  stackTotal,
  isMovable,
  lastEvent,
  turnId,
  onPress,
  onAnimationStart,
  onAnimationEnd,
}) {
  const theme = COLOR_THEME[color];
  const baseCoord = getTokenCoord(color, tokenIndex, progress);
  const offset = getStackOffset(stackSlot, stackTotal);
  const targetX = baseCoord.x + offset.dx;
  const targetY = baseCoord.y + offset.dy;

  const [renderCoord, setRenderCoord] = useState({ x: targetX, y: targetY });
  const [animClass, setAnimClass] = useState('');
  const prevTurnIdRef = useRef(turnId);

  useEffect(() => {
    const isNewTurn = prevTurnIdRef.current !== turnId;
    prevTurnIdRef.current = turnId;

    if (!isNewTurn || !lastEvent) {
      setRenderCoord({ x: targetX, y: targetY });
      setAnimClass('');
      return undefined;
    }

    const didMove =
      (lastEvent.type === 'MOVE' || lastEvent.type === 'CAPTURE' || lastEvent.type === 'WIN') &&
      lastEvent.color === color &&
      lastEvent.tokenIndex === tokenIndex;

    const capturedEntry = lastEvent.capturedTokens?.find(
      (c) => c.color === color && c.tokenIndex === tokenIndex
    );

    if (didMove) {
      const steps = getStepPathCoords(color, tokenIndex, lastEvent.fromProgress, lastEvent.toProgress);
      if (steps.length > 0) {
        const timers = [];
        let completed = false;
        onAnimationStart();
        setAnimClass('hopping');

        steps.forEach((pt, idx) => {
          const isLast = idx === steps.length - 1;
          timers.push(
            setTimeout(() => {
              setRenderCoord({
                x: pt.x + (isLast ? offset.dx : 0),
                y: pt.y + (isLast ? offset.dy : 0),
              });
            }, idx * 120)
          );
        });

        const totalMs =
          steps.length * 120 + (lastEvent.capturedTokens?.length > 0 ? 400 : 40);
        timers.push(
          setTimeout(() => {
            completed = true;
            setAnimClass('');
            onAnimationEnd();
          }, totalMs)
        );

        return () => {
          timers.forEach(clearTimeout);
          if (!completed) {
            onAnimationEnd();
          }
        };
      }
    }

    if (capturedEntry) {
      const attackerSteps = Math.max(1, (lastEvent.toProgress - lastEvent.fromProgress) || 1);
      const impactDelay = attackerSteps * 120;
      const t1 = setTimeout(() => {
        setAnimClass('knockback');
        setRenderCoord({ x: targetX, y: targetY });
      }, impactDelay);
      const t2 = setTimeout(() => setAnimClass(''), impactDelay + 400);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }

    setRenderCoord({ x: targetX, y: targetY });
    setAnimClass('');
    return undefined;
  }, [
    turnId,
    targetX,
    targetY,
    offset.dx,
    offset.dy,
    lastEvent,
    color,
    tokenIndex,
    onAnimationStart,
    onAnimationEnd,
  ]);

  const sizePct = (0.74 * offset.scale * 100) / 15;

  return (
    <div
      className={`token-node ${animClass}`}
      style={{
        left: `${(renderCoord.x / 15) * 100}%`,
        top: `${(renderCoord.y / 15) * 100}%`,
        width: `${sizePct}%`,
        height: `${sizePct}%`,
        zIndex: isMovable ? 30 : progress === FINISH_PROGRESS ? 5 : 15,
      }}
    >
      <button
        type="button"
        onClick={onPress}
        disabled={!isMovable}
        aria-label={`${color} token ${tokenIndex + 1}`}
        className={`token-btn ${isMovable ? 'movable' : ''}`}
        style={{ backgroundColor: theme.primary }}
      >
        {isMovable ? <span className="token-halo" style={{ color: theme.primary }} /> : null}
        <span className="token-inner" style={{ backgroundColor: theme.dark }} />
      </button>
    </div>
  );
}

export default function LudoBoard({ gameState, isLocalTurn, onTokenPress, setIsAnimating }) {
  const currentPlayer = gameState?.players?.[gameState.currentTurnIndex];
  const validMovesSet = useMemo(() => new Set(gameState?.validMoves || []), [gameState?.validMoves]);

  const animCountRef = useRef(0);
  const handleAnimStart = useCallback(() => {
    animCountRef.current += 1;
    setIsAnimating(true);
  }, [setIsAnimating]);

  const handleAnimEnd = useCallback(() => {
    animCountRef.current = Math.max(0, animCountRef.current - 1);
    if (animCountRef.current === 0) {
      setIsAnimating(false);
    }
  }, [setIsAnimating]);

  // Reset animation lock cleanly if game restarts
  useEffect(() => {
    if (gameState?.lastEvent?.type === 'RESTART' || gameState?.lastEvent?.type === 'START') {
      animCountRef.current = 0;
      setIsAnimating(false);
    }
  }, [gameState?.lastEvent?.type, setIsAnimating]);

  const tokenStacks = useMemo(() => {
    if (!gameState?.players) return [];
    const coordMap = new Map();
    const list = [];

    for (const player of gameState.players) {
      for (let tIdx = 0; tIdx < player.tokens.length; tIdx += 1) {
        const progress = player.tokens[tIdx];
        const coord = getTokenCoord(player.color, tIdx, progress);
        const key =
          progress === YARD_PROGRESS || progress === FINISH_PROGRESS
            ? `${player.color}-${tIdx}-${progress}`
            : `${coord.x.toFixed(2)}-${coord.y.toFixed(2)}`;

        if (!coordMap.has(key)) coordMap.set(key, []);
        const entry = { color: player.color, tokenIndex: tIdx, progress, playerId: player.id };
        coordMap.get(key).push(entry);
        list.push({ entry, key });
      }
    }

    return list.map(({ entry, key }) => {
      const group = coordMap.get(key);
      return {
        ...entry,
        stackSlot: group.indexOf(entry),
        stackTotal: group.length,
      };
    });
  }, [gameState]);

  return (
    <div className="board-wrap">
      <StaticBoardSvg
        activeColors={gameState?.activeColors}
        currentTurnColor={currentPlayer?.color}
        isGameOver={gameState?.phase === 'GAME_OVER'}
      />

      <div className="token-layer">
        {tokenStacks.map((t) => {
          const isMovable =
            Boolean(isLocalTurn) &&
            gameState?.phase === 'MOVE' &&
            currentPlayer?.color === t.color &&
            validMovesSet.has(t.tokenIndex);

          return (
            <AnimatedToken
              key={`${t.color}-${t.tokenIndex}`}
              color={t.color}
              tokenIndex={t.tokenIndex}
              progress={t.progress}
              stackSlot={t.stackSlot}
              stackTotal={t.stackTotal}
              isMovable={isMovable}
              lastEvent={gameState?.lastEvent}
              turnId={gameState?.turnId}
              onPress={() => onTokenPress(t.tokenIndex)}
              onAnimationStart={handleAnimStart}
              onAnimationEnd={handleAnimEnd}
            />
          );
        })}
      </div>
    </div>
  );
}
