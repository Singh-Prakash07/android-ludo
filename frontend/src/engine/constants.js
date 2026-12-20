export const PLAYER_COLORS = ['red', 'green', 'yellow', 'blue'];

export const TOKENS_PER_PLAYER = 4;
export const YARD_PROGRESS = -1;
export const FINISH_PROGRESS = 56;
export const MAIN_TRACK_LENGTH = 52;
export const LAST_MAIN_TRACK_PROGRESS = 50;

export const COLOR_THEME = {
  red:    { name: 'Red',    primary: '#f63343', dark: '#ad082b', light: '#ff9b90' },
  green:  { name: 'Green',  primary: '#1cc955', dark: '#007532', light: '#85f476' },
  yellow: { name: 'Yellow', primary: '#ffcb19', dark: '#db7900', light: '#fff383' },
  blue:   { name: 'Blue',   primary: '#218bff', dark: '#0d41bc', light: '#77dbff' },
};

export function getActiveCornerColors(playerCount) {
  if (playerCount === 2) return ['red', 'yellow'];
  if (playerCount === 3) return ['red', 'green', 'yellow'];
  if (playerCount === 4) return PLAYER_COLORS.slice();
  throw new Error(`Unsupported player count: ${playerCount}`);
}
