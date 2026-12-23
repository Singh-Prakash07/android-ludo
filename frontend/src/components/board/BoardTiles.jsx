import { memo } from 'react';
import { COLOR_THEME } from '../shared/colors.js';

const corners = [
  { color: 'red', x: 0, y: 0, angle: 0 },
  { color: 'green', x: 9, y: 0, angle: 90 },
  { color: 'yellow', x: 9, y: 9, angle: 180 },
  { color: 'blue', x: 0, y: 9, angle: 270 },
];

const line = '#273351';

function Star({ x, y, start, rotation }) {
  return (
    <path
      transform={`translate(${x} ${y}) rotate(${-rotation})`}
      d="M0 -.385 .112 -.132 .382 -.119 .177 .066 .235 .338 0 .196 -.235 .338 -.177 .066 -.382 -.119 -.112 -.132Z"
      fill={start ? '#fff' : '#e0e5ef'}
      stroke={start ? '#18224555' : '#6c7892'}
      strokeWidth=".045" strokeLinejoin="round"
    />
  );
}

function Yard({ x, y, color, yard, turn }) {
  const theme = COLOR_THEME[color];
  return (
    <g>
      <defs>
        <linearGradient id={`yard-${color}`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={theme.light} />
          <stop offset=".24" stopColor={theme.primary} />
          <stop offset=".8" stopColor={theme.primary} />
          <stop offset="1" stopColor={theme.dark} />
        </linearGradient>
        <radialGradient id={`well-${color}`}>
          <stop stopColor={theme.light} />
          <stop offset=".78" stopColor={theme.primary} />
          <stop offset="1" stopColor={theme.dark} />
        </radialGradient>
      </defs>
      <g transform={`translate(${x} ${y})`}>
        <rect width="6" height="6" fill={`url(#yard-${color})`} stroke={line} strokeWidth=".055" />
        <path d="M0 0H6L5 1H1V5L0 6Z" fill="#fff" opacity=".12" />
        <path d="M6 0V6H0L1 5H5V1Z" fill={theme.dark} opacity=".23" />
        <rect x=".96" y=".96" width="4.08" height="4.08" rx=".13"
          stroke={line} strokeWidth=".055" fill="#fff" />
        {turn && <rect className="yard-turn" x=".13" y=".13" width="5.74" height="5.74"
          rx=".09" stroke="#fffacc" fill="none" strokeWidth=".09" />}
      </g>
      {yard.map(([cx, cy], index) => (
        <g key={index}>
          <circle cx={cx} cy={cy} r=".685" fill={`url(#well-${color})`} stroke={line} strokeWidth=".036" />
          <circle cx={cx} cy={cy} r=".55" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth=".03" />
        </g>
      ))}
    </g>
  );
}

function BoardTiles({ board, turnColor, rotation }) {
  return (
    <svg className="board-tiles" viewBox={`0 0 ${board.gridSize} ${board.gridSize}`} aria-hidden="true">
      <defs>
        <linearGradient id="gold-star" x2="0" y2="1">
          <stop stopColor="#fffcba" /><stop offset=".45" stopColor="#ffdf4d" /><stop offset="1" stopColor="#ff8b09" />
        </linearGradient>
      </defs>
      <rect width={board.gridSize} height={board.gridSize} fill="#fff" />
      {board.track.map(([row, col], index) => {
        const color = board.starts[index];
        return (
          <g key={index}>
            <rect x={col} y={row} width="1" height="1" stroke={line} strokeWidth=".035"
              fill={color ? COLOR_THEME[color].primary : '#fff'} />
            {(color || board.stars.includes(index)) &&
              <Star x={col + .5} y={row + .5} start={color} rotation={rotation} />}
          </g>
        );
      })}

      {corners.map(({ color, x, y, angle }) => {
        const theme = COLOR_THEME[color];
        return (
          <g key={color}>
            <Yard yard={board.yards[color]} x={x} y={y} color={color} turn={turnColor === color} />
            {board.homeStretch[color].map(([row, col]) => (
              <rect key={`${row}-${col}`} x={col} y={row} width="1" height="1"
                fill={theme.primary} stroke={line} strokeWidth=".035" />
            ))}
            <g transform={`rotate(${angle} 7.5 7.5)`}>
              <path d="M.15 7.38H.48V7.17L.86 7.5 .48 7.83V7.62H.15Z"
                fill={theme.primary} stroke={theme.dark} strokeWidth=".04" strokeLinejoin="round" />
              <path d="M6 6V9L7.5 7.5Z" fill={theme.primary} stroke={line} strokeWidth=".04" />
              <path d="M6.04 6.1L7.46 7.5H6.04Z" fill="#fff" opacity=".14" />
            </g>
          </g>
        );
      })}
      <g transform={`rotate(${-rotation} 7.5 7.5)`}>
        <circle cx="7.5" cy="7.5" r=".47" fill="#16265e" stroke="#fff" strokeWidth=".052" />
        <path transform="translate(7.5 7.5)" fill="url(#gold-star)" stroke="#e88604" strokeWidth=".025"
          d="M0 -.4 .11 -.13 .39 -.12 .18 .07 .24 .34 0 .2 -.24 .34 -.18 .07 -.39 -.12 -.11 -.13Z" />
      </g>
    </svg>
  );
}

export default memo(BoardTiles);
