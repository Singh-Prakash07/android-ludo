export function position({ x, y }, gridSize) {
  return { left: `${x * 100 / gridSize}%`, top: `${y * 100 / gridSize}%` };
}

// Spread pieces sharing a square without changing their server positions.
export function layoutTokens(players, { gridSize, finishProgress, yardProgress }, rotation = 0) {
  const squares = new Map();
  for (const { tokens, tokenCoords, color } of players) {
    tokenCoords.forEach((point, tokenIndex) => {
      const key = `${point.x},${point.y}`;
      if (!squares.has(key)) squares.set(key, []);
      squares.get(key).push({ color, tokenIndex, progress: tokens[tokenIndex], point });
    });
  }

  return Array.from(squares.values()).flatMap((group) => group.map((token, index) => {
    const count = group.length;
    // Keep pairs side by side even when the viewer sits on a rotated board.
    const angle = 2 * Math.PI * index / count - rotation * Math.PI / 180;
    const radius = count === 1 ? 0 : count === 2 ? .24 : .32;
    const { progress, point } = token;
    let size = 1.04;
    if (progress === finishProgress) size = .42;
    if (progress === yardProgress) size = 1.23;
    if (count > 1) size = count === 2 ? .74 : .56;

    return {
      ...token,
      width: `${size * 100 / gridSize}%`,
      target: position({ x: point.x + radius * Math.cos(angle), y: point.y + radius * Math.sin(angle) }, gridSize),
    };
  }));
}
