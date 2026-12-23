import { memo, useId } from 'react';
import { COLOR_THEME } from '../shared/colors.js';

const shape = 'M32 3C15 3 3 15.6 3 32c0 18 18 31 26 47q3 6 6 0C43 63 61 50 61 32 61 15.6 49 3 32 3Z';

function TokenPin({ color }) {
  const id = useId();
  const { primary, light, dark } = COLOR_THEME[color];
  return (
    <svg className="token-pin" viewBox="0 0 64 86" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-body`} cx=".33" cy=".17" r=".83">
          <stop stopColor="#fff" />
          <stop offset=".2" stopColor={light} />
          <stop offset=".46" stopColor={primary} />
          <stop offset=".89" stopColor={dark} />
          <stop offset="1" stopColor={primary} />
        </radialGradient>
        <radialGradient id={`${id}-face`} cx=".4" cy=".2" r=".83">
          <stop stopColor={light} />
          <stop offset=".54" stopColor={primary} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <path d={shape} fill={dark} stroke="#18203f" strokeWidth="4.3" />
      <path d={shape} fill={`url(#${id}-body)`} stroke="#fff" strokeWidth="2.65" />
      <path d="M10 32Q9 16 27 10M12 44Q17 53 26 63" stroke="#fff" strokeLinecap="round"
        strokeWidth="2.4" opacity=".62" fill="none" />
      <circle cx="32" cy="33" r="20" fill={dark} />
      <circle cx="32" cy="31" r="17.8" fill={`url(#${id}-face)`} stroke="#fff" strokeWidth="4.3" />
      <ellipse cx="27" cy="23" rx="8.5" ry="4.25" fill="#fff" opacity=".7" transform="rotate(-25 27 23)" />
    </svg>
  );
}

export default memo(TokenPin);
