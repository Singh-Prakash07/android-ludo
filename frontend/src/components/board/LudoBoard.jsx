import { useLayoutEffect, useMemo, useRef } from 'react';
import { useGame } from '../../context/GameContext.jsx';
import { COLOR_THEME } from '../shared/colors.js';
import BoardTiles from './BoardTiles.jsx';
import TokenPin from './TokenPin.jsx';
import { layoutTokens } from './tokenLayout.js';
import { animateToken } from './turnAnimation.js';
import './LudoBoard.css';

function Token({ token, event, gridSize, turnId, movable, onMove }) {
  const node = useRef(null);
  const previousTurn = useRef(turnId);
  const { color, tokenIndex, width, target } = token;
  const theme = COLOR_THEME[color];
  const hopping = event.color === color && event.tokenIndex === tokenIndex;

  useLayoutEffect(() => {
    if (previousTurn.current === turnId) return;
    previousTurn.current = turnId;
    if (!event.path || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = animateToken(node.current, token, event, gridSize);
    return () => animation?.cancel();
  }, [turnId, token, event, gridSize]);

  return (
    <div
      className={`token-node ${hopping ? 'hopping' : ''}`}
      ref={node}
      style={{
        ...target, width,
        '--steps': hopping ? event.path.length - 1 : 0,
      }}
    >
      <button
        className="token-btn"
        aria-label={`${theme.name} token ${tokenIndex + 1}`}
        data-silent
        disabled={!movable}
        onClick={() => onMove(tokenIndex)}
      >
        <TokenPin color={color} />
      </button>
    </div>
  );
}

export default function LudoBoard({ rotation, turnColor }) {
  const { board, gameState, current, isLocalTurn, isAnimating, loading, moveToken } = useGame();
  const { players, validMoves, phase, lastEvent, turnId } = gameState;
  const tokens = useMemo(() => layoutTokens(players, board, rotation), [players, board, rotation]);
  const canMove = isLocalTurn && !isAnimating && !loading && phase === 'MOVE';

  return (
    <div className="board-frame">
      <div className="board-wrap" style={{ '--rotation': `${rotation}deg` }}>
        <BoardTiles board={board} players={players} turnColor={turnColor} rotation={rotation} />
        {tokens.map((token) => (
          <Token
            key={`${token.color}-${token.tokenIndex}`}
            token={token}
            gridSize={board.gridSize}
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
