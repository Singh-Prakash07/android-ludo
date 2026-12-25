import { memo, useId } from 'react';
import { COLOR_THEME } from '../shared/colors.js';

function TokenPin({ color }) {
  const id = useId();
  const { primary, pin } = COLOR_THEME[color];
  return (
    <svg className="token-pin" viewBox="0 0 48 62" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-shell`} x1="0" y1=".55" x2=".9" y2=".37">
          <stop stopColor="#aeb4bf" />
          <stop offset=".2" stopColor="#c6cbd5" />
          <stop offset=".48" stopColor="#e3e4eb" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id={`${id}-core`} x1="0" y1=".6" x2="1" y2=".4">
          <stop stopColor={pin} />
          <stop offset=".85" stopColor={primary} />
          <stop offset="1" stopColor={primary} />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2=".95" y2=".6">
          <stop stopColor="#f7f8ff" />
          <stop offset=".4" stopColor="#8c8f99" />
          <stop offset="1" stopColor="#222226" />
        </linearGradient>
      </defs>
      <path d="M24 60C19 55 3.5 36 3.5 23A20.5 20.5 0 0 1 44.5 23C44.5 36 29 55 24 60Z"
        fill={`url(#${id}-shell)`} stroke={`url(#${id}-rim)`} strokeWidth="1.25" strokeLinejoin="round" />
      <path d="M7 18C11 1 35 0 41 18C34 5 16 5 7 18" fill="white" opacity=".8" />
      <circle cx="24" cy="23" r="14" fill={`url(#${id}-core)`} stroke="#000a" strokeWidth="1.6" />
    </svg>
  );
}

export default memo(TokenPin);
