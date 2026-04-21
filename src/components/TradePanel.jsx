import React, { useState } from 'react';
import { useGameStore } from '../store/gameStore.js';

const ALL_RESOURCES = ['wood', 'wool', 'grain', 'brick', 'ore'];
const ALL_COMMODITIES = ['cloth', 'coin', 'paper'];
const ALL_TRADEABLE = [...ALL_RESOURCES, ...ALL_COMMODITIES];

const ICONS = {
  wood: '🪵', wool: '🐑', grain: '🌾', brick: '🧱', ore: '⛏️',
  cloth: '🧶', coin: '🪙', paper: '📜',
};

export default function TradePanel() {
  const players = useGameStore(s => s.players);
  const currentPlayerIdx = useGameStore(s => s.currentPlayerIdx);
  const turnPhase = useGameStore(s => s.turnPhase);
  const tradeOffer = useGameStore(s => s.tradeOffer);

  const bankTrade = useGameStore(s => s.bankTrade);
  const proposePlayerTrade = useGameStore(s => s.proposePlayerTrade);
  const acceptTrade = useGameStore(s => s.acceptTrade);
  const cancelTrade = useGameStore(s => s.cancelTrade);

  const [giveRes, setGiveRes] = useState('wood');
  const [receiveRes, setReceiveRes] = useState('ore');
  const [offer, setOffer] = useState({});
  const [request, setRequest] = useState({});
  const [tradeTab, setTradeTab] = useState('bank');

  const player = players[currentPlayerIdx];
  if (!player || turnPhase !== 'postRoll') return null;

  function getBestRatio(res) {
    // Check port at player's settlements/cities
    return 4; // simplified — actual port check would query board vertices
  }

  function doBankTrade() {
    const ratio = getBestRatio(giveRes);
    const have = giveRes in player.resources ? player.resources[giveRes] : player.commodities[giveRes] || 0;
    if (have < ratio) return;
    bankTrade(giveRes, ratio, receiveRes, 1);
  }

  function doProposeTrade() {
    const cleanOffer = Object.fromEntries(Object.entries(offer).filter(([, v]) => v > 0));
    const cleanRequest = Object.fromEntries(Object.entries(request).filter(([, v]) => v > 0));
    if (!Object.keys(cleanOffer).length || !Object.keys(cleanRequest).length) return;
    proposePlayerTrade(cleanOffer, cleanRequest);
  }

  return (
    <div className="bg-stone-800 rounded-lg border border-stone-600 p-3 text-sm">
      <div className="text-stone-300 font-semibold text-xs uppercase tracking-wide mb-2">Trade</div>

      <div className="flex gap-1 mb-3">
        {['bank', 'players'].map(t => (
          <button key={t} onClick={() => setTradeTab(t)}
            className={`px-3 py-1 rounded text-xs capitalize transition ${
              tradeTab === t ? 'bg-stone-600 text-white' : 'text-stone-400 hover:text-stone-300'
            }`}>
            {t}
          </button>
        ))}
      </div>

      {tradeTab === 'bank' && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-stone-400 text-xs w-8">Give</span>
            <ResourceSelect value={giveRes} onChange={setGiveRes} />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-stone-400 text-xs w-8">Get</span>
            <ResourceSelect value={receiveRes} onChange={setReceiveRes} />
          </div>
          <button onClick={doBankTrade}
            className="w-full py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded text-xs transition">
            Trade with Bank ({getBestRatio(giveRes)}:1)
          </button>
        </div>
      )}

      {tradeTab === 'players' && !tradeOffer && (
        <div className="space-y-2">
          <div className="text-stone-400 text-xs mb-1">Offering:</div>
          <div className="grid grid-cols-4 gap-1">
            {ALL_TRADEABLE.map(res => (
              <AmountInput key={res} res={res} value={offer[res] || 0}
                onChange={v => setOffer(o => ({ ...o, [res]: v }))} />
            ))}
          </div>
          <div className="text-stone-400 text-xs mb-1">Requesting:</div>
          <div className="grid grid-cols-4 gap-1">
            {ALL_TRADEABLE.map(res => (
              <AmountInput key={res} res={res} value={request[res] || 0}
                onChange={v => setRequest(o => ({ ...o, [res]: v }))} />
            ))}
          </div>
          <button onClick={doProposeTrade}
            className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded text-xs transition">
            Propose Trade
          </button>
        </div>
      )}

      {tradeOffer && (
        <div className="space-y-2">
          <div className="text-stone-300 text-xs font-semibold">Active Trade Offer</div>
          <div className="text-xs text-stone-400">
            From: <span className="text-white">{players[tradeOffer.from]?.name}</span>
          </div>
          <div className="text-xs">
            <span className="text-green-400">Offering: </span>
            {Object.entries(tradeOffer.offer).filter(([,v]) => v > 0).map(([r, v]) => `${v}× ${ICONS[r]}`).join(', ')}
          </div>
          <div className="text-xs">
            <span className="text-red-400">Requesting: </span>
            {Object.entries(tradeOffer.request).filter(([,v]) => v > 0).map(([r, v]) => `${v}× ${ICONS[r]}`).join(', ')}
          </div>
          {currentPlayerIdx !== tradeOffer.from && (
            <div className="flex gap-2">
              <button onClick={() => acceptTrade(currentPlayerIdx)}
                className="flex-1 py-1.5 bg-green-700 hover:bg-green-600 text-white rounded text-xs font-semibold transition">
                Accept
              </button>
              <button onClick={cancelTrade}
                className="flex-1 py-1.5 bg-stone-600 hover:bg-stone-500 text-white rounded text-xs font-semibold transition">
                Decline
              </button>
            </div>
          )}
          {currentPlayerIdx === tradeOffer.from && (
            <button onClick={cancelTrade}
              className="w-full py-1.5 bg-stone-600 hover:bg-stone-500 text-white rounded text-xs font-semibold transition">
              Cancel Offer
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ResourceSelect({ value, onChange }) {
  const ALL = [...ALL_RESOURCES, ...ALL_COMMODITIES];
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="bg-stone-700 text-white rounded px-2 py-1 text-xs border border-stone-600 flex-1">
      {ALL.map(r => <option key={r} value={r}>{ICONS[r]} {r}</option>)}
    </select>
  );
}

function AmountInput({ res, value, onChange }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="text-base">{ICONS[res]}</span>
      <input type="number" min={0} max={9} value={value}
        onChange={e => onChange(parseInt(e.target.value) || 0)}
        className="w-full bg-stone-700 text-white text-center rounded text-xs border border-stone-600 py-0.5" />
    </div>
  );
}
