import React from 'react';
import GameScreen from './components/GameScreen.jsx';
import HomeScreen from './components/HomeScreen.jsx';
import LobbyScreen from './components/LobbyScreen.jsx';
import { GameProvider, useGame } from './context/GameContext.jsx';

function AppRouter() {
  const { screen } = useGame();

  return (
    <main className="app-shell">
      {screen === 'home' ? <HomeScreen /> : null}
      {screen === 'lobby' ? <LobbyScreen /> : null}
      {screen === 'game' ? <GameScreen /> : null}
    </main>
  );
}

export default function App() {
  return (
    <GameProvider>
      <AppRouter />
    </GameProvider>
  );
}
