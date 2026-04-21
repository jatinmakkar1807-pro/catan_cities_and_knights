import React from 'react';
import { useGameStore } from '../store/gameStore.js';
import HexBoard from './HexBoard.jsx';
import PlayerPanel from './PlayerPanel.jsx';
import GameLog from './GameLog.jsx';
import TradePanel from './TradePanel.jsx';

export default function GameLayout() {
  const players = useGameStore(s => s.players);
  const currentPlayerIdx = useGameStore(s => s.currentPlayerIdx);
  const phase = useGameStore(s => s.phase);
  const setupPhase = useGameStore(s => s.setupPhase);
  const turnPhase = useGameStore(s => s.turnPhase);
  const winner = useGameStore(s => s.winner);
  const buildMode = useGameStore(s => s.buildMode);
  const setBuildMode = useGameStore(s => s.setBuildMode);

  const currentPlayer = players[currentPlayerIdx];

  function phaseLabel() {
    if (phase === 'setup') {
      return `Setup — ${setupPhase === 'placement1' ? 'Round 1' : 'Round 2'}: Place settlement & road`;
    }
    if (turnPhase === 'preRoll') return 'Roll the dice to begin your turn';
    if (turnPhase === 'robber') return 'Move the robber to a hex';
    if (turnPhase === 'postRoll') return 'Build, trade, or end your turn';
    return '';
  }

  return (
    <div className="min-h-screen bg-stone-950 text-white flex flex-col overflow-hidden" style={{ height: '100vh' }}>
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2 bg-stone-900 border-b border-stone-700 flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="font-black text-lg text-white tracking-tight">CATAN</span>
          <span className="text-amber-400 font-semibold text-sm">Cities &amp; Knights</span>
        </div>

        {/* Current player indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-stone-800 border border-stone-600">
          <div className="w-3 h-3 rounded-full" style={{ background: currentPlayer?.color }} />
          <span className="text-sm font-semibold text-white">{currentPlayer?.name}</span>
          <span className="text-stone-400 text-xs">{phaseLabel()}</span>
        </div>

        {/* VP scoreboard */}
        <div className="flex items-center gap-2">
          {players.map((p, i) => (
            <div key={p.id} className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs border ${
              i === currentPlayerIdx ? 'ring-1 ring-yellow-400' : ''
            }`} style={{ borderColor: p.color + '55', background: p.color + '15' }}>
              <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
              <span className="font-semibold" style={{ color: p.color }}>{p.name.split(' ')[0]}</span>
              <span className="text-white font-bold">{p.victoryPoints}</span>
            </div>
          ))}
          <div className="text-stone-500 text-xs ml-1">/ 13 VP</div>
        </div>
      </header>

      {/* Build mode banner */}
      {buildMode && buildMode !== 'setupRoad' && (
        <div className="bg-amber-900/50 border-b border-amber-700 px-4 py-1.5 flex items-center justify-between flex-shrink-0">
          <span className="text-amber-300 text-sm font-semibold">
            {buildModeLabel(buildMode)} — click a valid location on the board
          </span>
          <button onClick={() => setBuildMode(null)} className="text-amber-400 hover:text-amber-200 text-xs">
            Cancel
          </button>
        </div>
      )}

      {/* Winner banner */}
      {winner !== null && (
        <div className="bg-yellow-500 text-black font-black text-center py-2 flex-shrink-0">
          🏆 {players[winner]?.name} wins the game with {players[winner]?.victoryPoints} victory points!
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Board — takes all available space */}
        <div className="flex-1 flex items-center justify-center p-2 overflow-hidden bg-stone-950">
          <HexBoard />
        </div>

        {/* Right sidebar */}
        <div className="w-80 flex-shrink-0 flex flex-col gap-2 p-2 bg-stone-900 border-l border-stone-700 overflow-y-auto">
          <PlayerPanel />
          <TradePanel />
          <div className="flex-1" style={{ minHeight: 180 }}>
            <GameLog />
          </div>
        </div>
      </div>
    </div>
  );
}

function buildModeLabel(mode) {
  const labels = {
    road: 'Build Road',
    settlement: 'Build Settlement',
    city: 'Build City',
    cityWall: 'Build City Wall',
    knight: 'Place Knight',
    activateKnight: 'Activate Knight',
    promoteKnight: 'Promote Knight',
    moveKnight: 'Move Knight',
  };
  return labels[mode] || mode;
}
