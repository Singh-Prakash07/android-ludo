import GameScreen from './components/game/GameScreen.jsx';
import HomeScreen from './components/home/HomeScreen.jsx';
import LobbyScreen from './components/lobby/LobbyScreen.jsx';
import { GameProvider, useGame } from './context/GameContext.jsx';
import { playSound } from './services/sounds.js';
import './App.css';

const screens = { home: HomeScreen, lobby: LobbyScreen, game: GameScreen };

function AppRouter() {
  const { screen, preferences } = useGame();
  const Screen = screens[screen];

  function handleClick(event) {
    if (preferences.sound && event.target.closest('button:not([data-silent])')) {
      playSound('tap');
    }
  }

  return (
    <main className={`app-shell ${screen}-shell`} onClickCapture={handleClick}>
      <Screen />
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
