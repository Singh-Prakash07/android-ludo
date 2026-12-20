import { position } from './tokenLayout.js';

const STEP_MS = 120;
const CAPTURE_MS = 380;
export const ROLL_MS = 360;
export const rollEvents = ['ROLL', 'NO_MOVES', 'THREE_SIXES'];

export function animationDuration(event) {
  if (rollEvents.includes(event.type)) return ROLL_MS;
  if (!event.path) return 0;
  return (event.path.length - 1) * STEP_MS + (event.capturedTokens?.length ? CAPTURE_MS : 0);
}

export function animateToken(node, { color, tokenIndex, target }, event, gridSize) {
  const delay = (event.path.length - 1) * STEP_MS;
  const matches = (piece) => piece.color === color && piece.tokenIndex === tokenIndex;

  if (matches(event)) {
    const frames = event.path.map((point) => position(point, gridSize));
    frames[frames.length - 1] = target;
    return node.animate(frames, { duration: delay, easing: 'linear' });
  }

  const captured = event.capturedTokens?.find(matches);
  if (captured) {
    return node.animate(
      [position(captured.origin, gridSize), target],
      { delay, duration: CAPTURE_MS, easing: 'ease-out', fill: 'backwards' },
    );
  }
}
