import { memo } from 'react';
import {
  HOME_STRETCH_CELLS,
  OUTER_TRACK_CELLS,
  STAR_TRACK_INDICES,
  START_TRACK_INDICES,
  YARD_BASE_COORDS,
} from '../../engine/boardCoords.js';
import { COLOR_THEME, PLAYER_COLORS } from '../../engine/constants.js';

const corners = [
  { color: 'red', x: 0, y: 0, arrow: 'M.25 7.2 L.8 7.5 .25 7.8Z', goal: 'M6 6V9L7.5 7.5Z' },
  { color: 'green', x: 9, y: 0, arrow: 'M7.2 .25 L7.5 .8 7.8 .25Z', goal: 'M6 6H9L7.5 7.5Z' },
  { color: 'yellow', x: 9, y: 9, arrow: 'M14.75 7.2 L14.2 7.5 14.75 7.8Z', goal: 'M9 6V9L7.5 7.5Z' },
  { color: 'blue', x: 0, y: 9, arrow: 'M7.2 14.75 L7.5 14.2 7.8 14.75Z', goal: 'M6 9H9L7.5 7.5Z' },
];

const starts = new Map(PLAYER_COLORS.map((color) => [START_TRACK_INDICES[color], color]));

function Star({ x, y, white }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d="M0 -.36 .11 -.12 .37 -.10 .17 .07 .22 .33 0 .19 -.22 .33 -.17 .07 -.37 -.1 -.11 -.12Z"
      fill={white ? '#fff' : '#ffcf23'}
      stroke={white ? '#0002' : '#c97c0d'}
      strokeWidth=".04"
      strokeLinejoin="round"
    />
  );
}

function Yard({ x, y, color, active, turn }) {
  const theme = COLOR_THEME[color];
  return (
    <g opacity={active ? 1 : 0.45}>
      <defs>
        <linearGradient id={color} x2="0" y2="100%">
          <stop stopColor={theme.light} />
          <stop offset="35%" stopColor={theme.primary} />
          <stop offset="100%" stopColor={theme.dark} />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width="6" height="6" fill={`url(#${color})`} />
      {turn && (
        <rect x={x + .17} y={y + .17} rx=".28" width="5.66" height="5.66"
          fill="none" stroke="#fff7b3" strokeWidth=".12" />
      )}
      <rect x={x + .83} y={y + .91} width="4.34" height="4.34" rx=".6" fill={theme.dark} />
      <rect x={x + .83} y={y + .78} width="4.34" height="4.34" rx=".6" fill="#fffdf6"
        stroke={theme.dark} strokeWidth=".05" />
      {YARD_BASE_COORDS[color].map(({ x, y }, index) => (
        <circle key={index} cx={x} cy={y} r=".69" fill={theme.primary} fillOpacity=".22"
          stroke={theme.primary} strokeWidth=".08" />
      ))}
    </g>
  );
}

function BoardTiles({ activeColors, turnColor }) {
  return (
    <svg viewBox="0 0 15 15" aria-hidden="true">
      {OUTER_TRACK_CELLS.map(([row, col], index) => {
        const color = starts.get(index);
        return (
          <g key={index}>
            <rect x={col} y={row} width="1" height="1" stroke="#8994b8" strokeWidth=".035"
              fill={color ? COLOR_THEME[color].primary : '#fffdf6'} />
            {(color || STAR_TRACK_INDICES.has(index)) && <Star x={col + .5} y={row + .5} white={color} />}
          </g>
        );
      })}

      {corners.map(({ color, x, y, arrow, goal }) => (
        <g key={color}>
          <path d={arrow} fill={COLOR_THEME[color].primary} />
          {HOME_STRETCH_CELLS[color].map(([row, col]) => (
            <rect key={`${row}-${col}`} x={col} y={row} width="1" height="1"
              fill={COLOR_THEME[color].primary} stroke="#fff" strokeWidth=".045" />
          ))}
          <path d={goal} fill={COLOR_THEME[color].primary} stroke="#fff" strokeWidth=".05" />
          <Yard x={x} y={y} color={color} active={activeColors.includes(color)} turn={turnColor === color} />
        </g>
      ))}
      <circle cx="7.5" cy="7.5" r=".45" fill="#fff" />
      <Star x={7.5} y={7.5} />
    </svg>
  );
}

export default memo(BoardTiles);
