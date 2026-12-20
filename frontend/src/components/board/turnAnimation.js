import { getStepPathCoords, getTokenCoord } from '../../engine/boardCoords.js';
import { position } from './tokenLayout.js';

const STEP_MS = 120;
const CAPTURE_MS = 380;
export const ROLL_MS = 360;
export const rollEvents = ['ROLL', 'NO_MOVES', 'THREE_SIXES'];

export function animationDuration(event) {
  if (rollEvents.includes(event.type)) return ROLL_MS;
  if (event.tokenIndex == null) return 0;
  const hops = event.toProgress - event.fromProgress;
  return hops * STEP_MS + (event.capturedTokens?.length ? CAPTURE_MS : 0);
}

export function animateToken(node, { color, tokenIndex, target }, event) {
  const delay = (event.toProgress - event.fromProgress) * STEP_MS;
  const matches = (piece) => piece.color === color && piece.tokenIndex === tokenIndex;
  const start = (progress) => position(getTokenCoord(color, tokenIndex, progress));

  if (matches(event)) {
    const steps = getStepPathCoords(color, tokenIndex, event.fromProgress, event.toProgress);
    const frames = [start(event.fromProgress), ...steps.map(position)];
    frames[frames.length - 1] = target;
    return node.animate(frames, { duration: delay, easing: 'linear' });
  }

  const captured = event.capturedTokens?.find(matches);
  if (captured) {
    return node.animate(
      [start(captured.fromProgress), target],
      { delay, duration: CAPTURE_MS, easing: 'ease-out', fill: 'backwards' },
    );
  }
}
