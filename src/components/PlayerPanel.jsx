import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore.js';

const RES_ICONS = {
  wood: '🪵', wool: '🐑', grain: '🌾', brick: '🧱', ore: '⛏️',
};
const COMM_ICONS = {
  cloth: '🧶', coin: '🪙', paper: '📜',
};

export default function PlayerPanel() {
  const players = useGameStore(s => s.players);
  const currentPlayerIdx = useGameStore(s => s.currentPlayerIdx);
  const phase = useGameStore(s => s.phase);
  const turnPhase = useGameStore(s => s.turnPhase);
  const dice = useGameStore(s => s.dice);
  const barbarianTrack = useGameStore(s => s.barbarianTrack);
  const buildMode = useGameStore(s => s.buildMode);

  const rollDice = useGameStore(s => s.rollDice);
  const endTurn = useGameStore(s => s.endTurn);
  const setBuildMode = useGameStore(s => s.setBuildMode);
  const buyCityImprovement = useGameStore(s => s.buyCityImprovement);

  const [activeTab, setActiveTab] = useState('hand');
  const [expandedPlayer, setExpandedPlayer] = useState(currentPlayerIdx);

  const currentPlayer = players[currentPlayerIdx];

  if (!currentPlayer) return null;

  function totalCards(p) {
    return Object.values(p.resources).reduce((a, b) => a + b, 0)
      + Object.values(p.commodities).reduce((a, b) => a + b, 0);
  }

  const EVENT_COLORS = { yellow: '#f4d35e', green: '#52b788', blue: '#4895ef', barbarian: '#e63946' };
  const EVENT_ICONS = { yellow: '📦', green: '🔬', blue: '⚖️', barbarian: '⚔️' };

  return (
    <div className="flex flex-col h-full gap-2 text-sm">
      {/* Barbarian Track */}
      <div className="bg-stone-800 rounded-lg p-3 border border-stone-600">
        <div className="flex items-center justify-between mb-2">
          <span className="text-stone-300 font-semibold text-xs uppercase tracking-wide">Barbarian Track</span>
          <span className="text-red-400 font-bold">⚔️ {barbarianTrack} away</span>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className={`flex-1 h-3 rounded ${i >= barbarianTrack ? 'bg-red-600' : 'bg-stone-600'}`} />
          ))}
        </div>
      </div>

      {/* Dice */}
      <div className="bg-stone-800 rounded-lg p-3 border border-stone-600">
        <div className="flex items-center gap-3 justify-between">
          <div className="flex gap-2 items-center">
            {dice.rolled ? (
              <>
                <DieDisplay value={dice.die1} />
                <DieDisplay value={dice.die2} />
                <div className="w-9 h-9 rounded flex items-center justify-center text-lg font-bold border-2"
                  style={{ background: EVENT_COLORS[dice.event] || '#555', borderColor: EVENT_COLORS[dice.event] || '#555' }}>
                  {EVENT_ICONS[dice.event] || '?'}
                </div>
                <span className="text-white font-bold text-lg">{dice.die1 + dice.die2}</span>
              </>
            ) : (
              <span className="text-stone-400 text-xs">No roll yet</span>
            )}
          </div>
          <div className="flex gap-2">
            {turnPhase === 'preRoll' && (
              <button onClick={rollDice}
                className="px-3 py-1.5 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded transition text-xs">
                Roll Dice
              </button>
            )}
            {(turnPhase === 'postRoll') && (
              <button onClick={endTurn}
                className="px-3 py-1.5 bg-stone-600 hover:bg-stone-500 text-white font-bold rounded transition text-xs">
                End Turn
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Build Actions */}
      {(turnPhase === 'postRoll' || phase === 'setup') && (
        <div className="bg-stone-800 rounded-lg p-3 border border-stone-600">
          <div className="text-stone-300 font-semibold text-xs uppercase tracking-wide mb-2">Build</div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { mode: 'road', label: '🛤️ Road', cost: 'W+B' },
              { mode: 'settlement', label: '🏘️ Settlement', cost: 'W+S+G+B' },
              { mode: 'city', label: '🏰 City', cost: '2G+3O' },
              { mode: 'cityWall', label: '🧱 City Wall', cost: '2Bk' },
              { mode: 'knight', label: '⚔️ Knight', cost: 'S+O' },
              { mode: 'activateKnight', label: '🔥 Activate', cost: '1G' },
            ].map(({ mode, label, cost }) => (
              <button key={mode}
                onClick={() => setBuildMode(buildMode === mode ? null : mode)}
                className={`px-2 py-1.5 rounded text-xs font-medium transition border ${
                  buildMode === mode
                    ? 'bg-yellow-500 text-black border-yellow-400'
                    : 'bg-stone-700 text-stone-300 border-stone-600 hover:bg-stone-600'
                }`}>
                <div>{label}</div>
                <div className="text-xs opacity-60">{cost}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Player tabs */}
      <div className="flex gap-1 flex-wrap">
        {players.map((p, i) => (
          <button key={p.id}
            onClick={() => setExpandedPlayer(expandedPlayer === i ? -1 : i)}
            className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-semibold border transition ${
              i === currentPlayerIdx ? 'ring-2 ring-yellow-400' : ''
            }`}
            style={{
              background: expandedPlayer === i ? p.color + '33' : '#1e1e2e',
              borderColor: p.color,
              color: p.color,
            }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, display: 'inline-block' }} />
            {p.name}
            <span className="text-stone-400">({p.victoryPoints}VP)</span>
          </button>
        ))}
      </div>

      {/* Expanded player detail */}
      {expandedPlayer >= 0 && players[expandedPlayer] && (
        <PlayerDetail player={players[expandedPlayer]} isCurrent={expandedPlayer === currentPlayerIdx}
          onBuyImprovement={buyCityImprovement} turnPhase={turnPhase} />
      )}
    </div>
  );
}

function DieDisplay({ value }) {
  const dots = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  return (
    <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center text-2xl shadow">
      {dots[value] || '?'}
    </div>
  );
}

function PlayerDetail({ player, isCurrent, onBuyImprovement, turnPhase }) {
  const [tab, setTab] = useState('resources');
  const IMPROVEMENT_COLORS = { trade: '#f4d35e', science: '#52b788', politics: '#4895ef' };
  const IMPROVEMENT_COMMODITY = { trade: 'cloth', science: 'paper', politics: 'coin' };

  return (
    <div className="bg-stone-800 rounded-lg border flex-1 overflow-hidden flex flex-col" style={{ borderColor: player.color + '66' }}>
      <div className="flex gap-0 border-b border-stone-700">
        {['resources', 'improvements', 'cards'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-1.5 text-xs capitalize transition ${tab === t ? 'bg-stone-700 text-white' : 'text-stone-400 hover:text-stone-300'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="p-3 overflow-y-auto flex-1">
        {tab === 'resources' && (
          <div className="space-y-2">
            <div>
              <div className="text-stone-400 text-xs mb-1">Resources</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(player.resources).map(([res, amt]) => (
                  <ResourceChip key={res} icon={RES_ICONS[res]} label={res} amount={amt} />
                ))}
              </div>
            </div>
            <div>
              <div className="text-stone-400 text-xs mb-1">Commodities</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(player.commodities).map(([comm, amt]) => (
                  <ResourceChip key={comm} icon={COMM_ICONS[comm]} label={comm} amount={amt} accent />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-stone-300 mt-2">
              <div>🏘️ Settlements: {player.buildings.settlements}</div>
              <div>🏰 Cities: {player.buildings.cities}</div>
              <div>🛤️ Roads: {player.buildings.roads}</div>
              <div>🧱 Walls: {player.buildings.cityWalls}</div>
            </div>
          </div>
        )}

        {tab === 'improvements' && (
          <div className="space-y-2">
            {['trade', 'science', 'politics'].map(type => {
              const level = player.cityImprovements[type];
              const comm = IMPROVEMENT_COMMODITY[type];
              const cost = level + 1;
              return (
                <div key={type} className="rounded p-2 border" style={{ borderColor: IMPROVEMENT_COLORS[type] + '44' }}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold capitalize" style={{ color: IMPROVEMENT_COLORS[type] }}>{type}</span>
                    <span className="text-stone-400 text-xs">Level {level}/5</span>
                  </div>
                  <div className="flex gap-1 mb-2">
                    {Array.from({ length: 5 }, (_, i) => (
                      <div key={i} className={`h-2 flex-1 rounded ${i < level ? '' : 'bg-stone-600'}`}
                        style={{ background: i < level ? IMPROVEMENT_COLORS[type] : undefined }} />
                    ))}
                  </div>
                  {player.metropolis[type] && (
                    <div className="text-xs text-yellow-400">⭐ Metropolis holder (+2 VP)</div>
                  )}
                  {isCurrent && level < 5 && turnPhase === 'postRoll' && (
                    <button onClick={() => onBuyImprovement(type)}
                      className="mt-1 w-full py-1 rounded text-xs font-medium transition hover:opacity-80"
                      style={{ background: IMPROVEMENT_COLORS[type] + '33', color: IMPROVEMENT_COLORS[type], border: `1px solid ${IMPROVEMENT_COLORS[type]}44` }}>
                      Upgrade ({cost} {COMM_ICONS[comm]} {comm})
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'cards' && (
          <div className="space-y-1">
            {player.progressCards.length === 0
              ? <div className="text-stone-500 text-xs">No progress cards</div>
              : player.progressCards.map((card, i) => (
                  <ProgressCardItem key={i} card={card} idx={i} isCurrent={isCurrent} />
                ))
            }
          </div>
        )}
      </div>
    </div>
  );
}

function ResourceChip({ icon, label, amount, accent }) {
  return (
    <div className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${accent ? 'bg-indigo-900 text-indigo-200' : 'bg-stone-700 text-stone-200'}`}>
      <span>{icon}</span>
      <span>{label.slice(0, 2)}</span>
      <span className={`font-bold ${amount === 0 ? 'text-stone-500' : accent ? 'text-indigo-300' : 'text-yellow-300'}`}>{amount}</span>
    </div>
  );
}

function ProgressCardItem({ card, idx, isCurrent }) {
  const playProgressCard = useGameStore(s => s.playProgressCard);
  const turnPhase = useGameStore(s => s.turnPhase);
  const COLOR_MAP = { trade: '#f4d35e', science: '#52b788', politics: '#4895ef' };
  const color = COLOR_MAP[card.color] || '#888';

  return (
    <div className="rounded p-2 border text-xs" style={{ borderColor: color + '55', background: color + '11' }}>
      <div className="flex items-center justify-between">
        <span className="font-semibold" style={{ color }}>{card.name}</span>
        {isCurrent && turnPhase === 'postRoll' && (
          <button onClick={() => playProgressCard(idx)}
            className="px-2 py-0.5 rounded text-xs transition hover:opacity-80"
            style={{ background: color + '33', color }}>
            Play
          </button>
        )}
      </div>
      <div className="text-stone-400 mt-0.5">{card.description}</div>
    </div>
  );
}
