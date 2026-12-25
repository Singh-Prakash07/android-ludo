import { memo } from 'react';
import { COLOR_THEME } from '../shared/colors.js';

const line = '#474747';
const labelAngles = [-90, 180, -90, 0];

function Yard({ color, opposite, angle, rotation, player, active, showBadge }) {
  const theme = COLOR_THEME[color];
  const corner = ((rotation + angle) / 90) % 4;
  const labelAngle = labelAngles[corner] - angle - rotation;
  const badge = angle % 180 === 0 ? 'A' : 'B';

  return (
    <g transform={`rotate(${angle} 7.5 7.5)`}>
      <rect width="6" height="6" fill={active ? theme.shade : theme.primary} />
      <rect x="1" y="1" width="4" height="4" fill="white" />
      {player && (
        <text className="yard-name" transform={`translate(.5 3) rotate(${labelAngle})`}
          textLength={Math.min(player.name.length * .318, 5.48)} lengthAdjust="spacingAndGlyphs" y=".25">
          {player.name}
        </text>
      )}
      {showBadge && (
        <g className="yard-badge" transform="translate(5.36 5.36) rotate(135)">
          <circle r=".535" fill="white" />
          <circle r=".435" fill={COLOR_THEME[opposite].primary} />
          <text y=".235">{badge}</text>
        </g>
      )}
      <path d="M.22 7.5H.75M.56 7.32 .75 7.5 .56 7.68"
        fill="none" stroke={theme.primary} strokeWidth=".04" />
      <path d="M6 6V9L7.5 7.5Z" fill={theme.primary} />
    </g>
  );
}

function BoardTiles({ board, players, turnColor, rotation }) {
  const colors = board.colorsByCount[4];
  const byColor = Object.fromEntries(players.map((player) => [player.color, player]));
  return (
    <svg className="board-tiles" viewBox={`0 0 ${board.gridSize} ${board.gridSize}`}
      stroke={line} strokeWidth=".022" strokeLinejoin="round" aria-hidden="true">
      <rect width={board.gridSize} height={board.gridSize} fill="white" />
      {board.track.map(([row, col], index) => (
        <rect key={index} x={col} y={row} width="1" height="1"
          fill={COLOR_THEME[board.starts[index]]?.primary ?? 'white'} />
      ))}
      {board.stars.map((index) => {
        const [row, col] = board.track[index];
        return (
          <path key={index} transform={`translate(${col + .5} ${row + .5}) rotate(${-rotation})`}
            d="M0-.47 .14-.17 .46-.12 .23.1 .28.42 0 .27 -.28.42 -.23.1 -.46-.12 -.14-.17Z"
            fill="white" strokeWidth=".028" />
        );
      })}
      {colors.map((color, i) => (
        <g key={color}>
          <Yard color={color} angle={i * 90} rotation={rotation} active={turnColor === color}
            player={byColor[color]}
            opposite={colors[(i + 2) % 4]} showBadge={players.length === 4} />
          {board.yards[color].map(([cx, cy], index) => byColor[color]?.tokens[index] !== board.yardProgress && (
            <circle key={index} cx={cx} cy={cy} r=".525" stroke="none" fill={COLOR_THEME[color].primary} />
          ))}
          {board.homeStretch[color].map(([row, col]) => (
            <rect key={`${row}-${col}`} x={col} y={row} width="1" height="1" fill={COLOR_THEME[color].primary} />
          ))}
        </g>
      ))}
    </svg>
  );
}

export default memo(BoardTiles);
