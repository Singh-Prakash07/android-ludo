export const PLAYER_COLORS = ['red', 'green', 'yellow', 'blue'];

export const TOKENS_PER_PLAYER = 4;
export const YARD_PROGRESS = -1;
export const FINISH_PROGRESS = 56;
export const MAIN_TRACK_LENGTH = 52;
export const LAST_MAIN_TRACK_PROGRESS = 50;

export const COLOR_THEME = {
  red: {
    name: 'Red',
    primary: '#E63946',
    dark: '#B51D29',
    light: '#FDE8EA',
    ring: '#FF8A93',
    text: '#FFFFFF',
  },
  green: {
    name: 'Green',
    primary: '#2A9D5C',
    dark: '#1C7442',
    light: '#E6F7ED',
    ring: '#6EE09B',
    text: '#FFFFFF',
  },
  yellow: {
    name: 'Yellow',
    primary: '#F4B400',
    dark: '#C58F00',
    light: '#FFF8DF',
    ring: '#FFE066',
    text: '#2B2100',
  },
  blue: {
    name: 'Blue',
    primary: '#2B7DE9',
    dark: '#1A56B0',
    light: '#E6F0FD',
    ring: '#7BB5FF',
    text: '#FFFFFF',
  },
};

export function getActiveCornerColors(playerCount) {
  if (playerCount === 2) return ['red', 'yellow'];
  if (playerCount === 3) return ['red', 'green', 'yellow'];
  if (playerCount === 4) return ['red', 'green', 'yellow', 'blue'];
  throw new Error(`Unsupported player count: ${playerCount}`);
}
