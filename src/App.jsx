import React from 'react';
import { useGameStore } from './store/gameStore.js';
import Lobby from './components/Lobby.jsx';
import GameLayout from './components/GameLayout.jsx';

export default function App() {
  const phase = useGameStore(s => s.phase);
  return phase === 'lobby' ? <Lobby /> : <GameLayout />;
}
