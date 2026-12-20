import { useLayoutEffect, useMemo, useRef } from 'react';
import { COLOR_THEME } from '../../engine/constants.js';
import { useGame } from '../../context/GameContext.jsx';
import BoardTiles from './BoardTiles.jsx';
import { layoutTokens } from './tokenLayout.js';
import { animateToken } from './turnAnimation.js';
import './LudoBoard.css';

function Token({ token, event, turnId, movable, onMove }) {
  const node = useRef(null);
  const previousTurn = useRef(turnId);
  const { color, tokenIndex, width, target } = token;
  const theme = COLOR_THEME[color];
  const hopping = event.color === color && event.tokenIndex === tokenIndex;

  useLayoutEffect(() => {
    if (previousTurn.current === turnId) return;
    previousTurn.current = turnId;
    if (event.tokenIndex == null || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = animateToken(node.current, token, event);
    return () => animation?.cancel();
  }, [turnId, token, event]);

  return (
    <div
      className={`token-node ${hopping ? 'hopping' : ''}`}
      ref={node}
      style={{
        ...target, width,
        '--color': theme.primary, '--light': theme.light, '--dark': theme.dark,
        '--steps': hopping ? event.toProgress - event.fromProgress : 0,
      }}
    >
      <button
        className="token-btn"
        aria-label={`${color} token ${tokenIndex + 1}`}
        data-silent
        disabled={!movable}
        onClick={() => onMove(tokenIndex)}
      >
        <span className="pawn" />
      </button>
    </div>
  );
}

export default function LudoBoard() {
  const { gameState, current, isLocalTurn, isAnimating, loading, moveToken } = useGame();
  const { activeColors, players, validMoves, phase, lastEvent, turnId } = gameState;
  const tokens = useMemo(() => layoutTokens(players), [players]);
  const canMove = isLocalTurn && !isAnimating && !loading && phase === 'MOVE';

  return (
    <div className="board-frame">
      <div className="board-wrap">
        <BoardTiles activeColors={activeColors} turnColor={current.color} />
        {tokens.map((token) => (
          <Token
            key={`${token.color}-${token.tokenIndex}`}
            token={token}
            event={lastEvent}
            turnId={turnId}
            movable={canMove && current.color === token.color && validMoves.includes(token.tokenIndex)}
            onMove={moveToken}
          />
        ))}
      </div>
    </div>
  );
}
