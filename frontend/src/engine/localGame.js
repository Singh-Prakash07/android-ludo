import { createInitialGameState } from './gameLogic.js';

export function createLocalGame(mode, playerCount, playerName) {
  const players = Array.from({ length: playerCount }, (_, index) => {
    const isAI = mode === 'computer' && index > 0;
    const defaultName = isAI ? `Bot ${index}` : `Player ${index + 1}`;
    return {
      id: `local-${index}`,
      name: index === 0 && playerName ? playerName : defaultName,
      isHost: index === 0,
      isAI,
    };
  });
  return createInitialGameState(players);
}
