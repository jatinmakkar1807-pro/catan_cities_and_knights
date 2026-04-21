import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore.js';

const MIN_PLAYERS = 3;
const MAX_PLAYERS = 6;
const DEFAULT_NAMES = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank'];
const PLAYER_COLORS = ['#e63946', '#457b9d', '#2a9d8f', '#e9c46a', '#9b5de5', '#f77f00'];

export default function Lobby() {
  const startGame = useGameStore(s => s.startGame);
  const [count, setCount] = useState(4);
  const [names, setNames] = useState(DEFAULT_NAMES.slice(0, 4));

  function setPlayerCount(n) {
    setCount(n);
    setNames(prev => {
      const updated = [...prev];
      while (updated.length < n) updated.push(DEFAULT_NAMES[updated.length] || `Player ${updated.length + 1}`);
      return updated.slice(0, n);
    });
  }

  function setName(i, val) {
    setNames(prev => { const n = [...prev]; n[i] = val; return n; });
  }

  return (
    <div className="min-h-screen bg-stone-950 flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        {/* Title */}
        <div className="text-center mb-10">
          <h1 className="text-5xl font-black text-white tracking-tight mb-2">
            CATAN
          </h1>
          <h2 className="text-xl font-semibold text-amber-400 tracking-widest uppercase">
            Cities &amp; Knights
          </h2>
          <p className="text-stone-400 text-sm mt-3">3–6 Players · Digital Edition</p>
        </div>

        {/* Player count selector */}
        <div className="bg-stone-900 rounded-2xl p-6 border border-stone-700 mb-4">
          <div className="text-stone-400 text-xs uppercase tracking-wider font-semibold mb-3">Number of Players</div>
          <div className="flex gap-2 mb-6">
            {Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS).map(n => (
              <button key={n}
                onClick={() => setPlayerCount(n)}
                className={`flex-1 py-2 rounded-lg font-bold text-sm transition ${
                  count === n
                    ? 'bg-amber-500 text-black'
                    : 'bg-stone-800 text-stone-400 hover:bg-stone-700 hover:text-white'
                }`}>
                {n}
              </button>
            ))}
          </div>

          <div className="text-stone-400 text-xs uppercase tracking-wider font-semibold mb-3">Players</div>
          <div className="space-y-2">
            {names.map((name, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full flex-shrink-0" style={{ background: PLAYER_COLORS[i] }} />
                <input
                  value={name}
                  onChange={e => setName(i, e.target.value)}
                  placeholder={`Player ${i + 1}`}
                  className="flex-1 bg-stone-800 text-white rounded-lg px-3 py-2 text-sm border border-stone-700 focus:outline-none focus:border-amber-500 transition"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Rules summary */}
        <div className="bg-stone-900 rounded-2xl p-5 border border-stone-700 mb-6 text-xs text-stone-400 space-y-1.5">
          <div className="text-stone-300 font-semibold mb-2">Cities &amp; Knights Rules</div>
          <div>⚔️ Knights defend against barbarian invasions</div>
          <div>🏙️ Upgrade cities with cloth, coin &amp; paper</div>
          <div>📜 Progress cards replace development cards</div>
          <div>⭐ Claim metropolises for bonus victory points</div>
          <div>🏆 First to 13 victory points wins</div>
        </div>

        <button
          onClick={() => startGame(names)}
          className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-black font-black text-lg rounded-2xl transition shadow-lg shadow-amber-900/30">
          Start Game
        </button>
      </div>
    </div>
  );
}
