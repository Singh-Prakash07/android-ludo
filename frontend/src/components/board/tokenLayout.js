import { getTokenCoord, GRID_SIZE } from '../../engine/boardCoords.js';
import { FINISH_PROGRESS, YARD_PROGRESS } from '../../engine/constants.js';

export function position({ x, y }) {
  return { left: `${x * 100 / GRID_SIZE}%`, top: `${y * 100 / GRID_SIZE}%` };
}

// Group by board square, since each color counts progress from a different start.
export function layoutTokens(players) {
  const squares = new Map();
  for (const { tokens, color } of players) {
    tokens.forEach((progress, tokenIndex) => {
      const point = getTokenCoord(color, tokenIndex, progress);
      const key = `${point.x},${point.y}`;
      if (!squares.has(key)) squares.set(key, []);
      squares.get(key).push({ color, tokenIndex, progress, point });
    });
  }

  return Array.from(squares.values()).flatMap((group) => group.map((token, index) => {
    const count = group.length;
    const angle = 2 * Math.PI * index / count;
    const radius = count === 1 ? 0 : count === 2 ? .2 : .27;
    const { progress, point } = token;
    let size = 0.96;
    if (progress === FINISH_PROGRESS) size = .44;
    if (progress === YARD_PROGRESS) size = 1.25;
    if (count > 1) size = count === 2 ? .76 : .56;

    return {
      ...token,
      width: `${size * 100 / GRID_SIZE}%`,
      target: position({ x: point.x + radius * Math.cos(angle), y: point.y + radius * Math.sin(angle) }),
    };
  }));
}
