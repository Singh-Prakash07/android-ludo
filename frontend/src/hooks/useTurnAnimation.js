import { useLayoutEffect, useState } from 'react';
import { animationDuration } from '../components/board/turnAnimation.js';

export function useTurnAnimation(snapshot, playSound) {
  const [previous, setPrevious] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // An automatic move combines two events in one snapshot. Show the roll on
  // the previous board first, then animate the path supplied by the server.
  const showRoll = !reducedMotion && snapshot?.lastEvent.rollEvent &&
    previous && previous.turnId < snapshot.turnId;
  const gameState = showRoll ? {
    ...previous,
    turnId: snapshot.turnId - 1,
    diceValue: snapshot.diceValue,
    lastEvent: snapshot.lastEvent.rollEvent,
  } : snapshot;

  useLayoutEffect(() => {
    const event = gameState?.lastEvent;
    const duration = event ? animationDuration(event) : 0;
    if (!showRoll) setPrevious(snapshot);
    if (event?.sound) playSound?.(event.sound);
    if (!duration || reducedMotion) {
      setIsAnimating(false);
      return;
    }
    setIsAnimating(true);
    const timer = setTimeout(() => {
      if (showRoll) setPrevious(snapshot);
      else setIsAnimating(false);
    }, duration);
    return () => clearTimeout(timer);
    // Room updates such as a disconnect can keep the same turn.
  }, [gameState?.turnId]);

  return { gameState, isAnimating };
}
