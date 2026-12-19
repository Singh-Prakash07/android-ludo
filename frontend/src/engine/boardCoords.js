import {
  FINISH_PROGRESS,
  LAST_MAIN_TRACK_PROGRESS,
  MAIN_TRACK_LENGTH,
  YARD_PROGRESS,
} from './constants.js';

export const GRID_SIZE = 15;

export const OUTER_TRACK_CELLS = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

export const START_TRACK_INDICES = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const STAR_TRACK_INDICES = new Set([8, 21, 34, 47]);
export const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export const HOME_STRETCH_CELLS = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
};

export const YARD_BASE_COORDS = {
  red: [{ x: 2, y: 2 }, { x: 4, y: 2 }, { x: 2, y: 4 }, { x: 4, y: 4 }],
  green: [{ x: 11, y: 2 }, { x: 13, y: 2 }, { x: 11, y: 4 }, { x: 13, y: 4 }],
  yellow: [{ x: 11, y: 11 }, { x: 13, y: 11 }, { x: 11, y: 13 }, { x: 13, y: 13 }],
  blue: [{ x: 2, y: 11 }, { x: 4, y: 11 }, { x: 2, y: 13 }, { x: 4, y: 13 }],
};

export const GOAL_TOKEN_COORDS = {
  red: [{ x: 6.38, y: 7.05 }, { x: 6.38, y: 7.95 }, { x: 6.82, y: 7.3 }, { x: 6.82, y: 7.7 }],
  green: [{ x: 7.05, y: 6.38 }, { x: 7.95, y: 6.38 }, { x: 7.3, y: 6.82 }, { x: 7.7, y: 6.82 }],
  yellow: [{ x: 8.62, y: 7.05 }, { x: 8.62, y: 7.95 }, { x: 8.18, y: 7.3 }, { x: 8.18, y: 7.7 }],
  blue: [{ x: 7.05, y: 8.62 }, { x: 7.95, y: 8.62 }, { x: 7.3, y: 8.18 }, { x: 7.7, y: 8.18 }],
};

export function cellToCenterCoord([row, col]) {
  return { x: col + 0.5, y: row + 0.5 };
}

export function getTrackIndex(color, progress) {
  if (progress < 0 || progress > LAST_MAIN_TRACK_PROGRESS) return null;
  return (START_TRACK_INDICES[color] + progress) % MAIN_TRACK_LENGTH;
}

export function getTokenCoord(color, tokenIndex, progress) {
  if (progress === YARD_PROGRESS) return YARD_BASE_COORDS[color][tokenIndex];
  if (progress === FINISH_PROGRESS) return GOAL_TOKEN_COORDS[color][tokenIndex];
  if (progress > LAST_MAIN_TRACK_PROGRESS && progress < FINISH_PROGRESS) {
    const stretchIdx = progress - (LAST_MAIN_TRACK_PROGRESS + 1);
    return cellToCenterCoord(HOME_STRETCH_CELLS[color][stretchIdx]);
  }
  return cellToCenterCoord(OUTER_TRACK_CELLS[getTrackIndex(color, progress)]);
}

export function getStepPathCoords(color, tokenIndex, fromProgress, toProgress) {
  if (fromProgress === YARD_PROGRESS && toProgress === 0) {
    return [getTokenCoord(color, tokenIndex, 0)];
  }
  const path = [];
  for (let step = fromProgress + 1; step <= toProgress; step += 1) {
    path.push(getTokenCoord(color, tokenIndex, step));
  }
  return path;
}
