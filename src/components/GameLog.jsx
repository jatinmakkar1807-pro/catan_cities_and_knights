import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore.js';

export default function GameLog() {
  const log = useGameStore(s => s.log);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [log]);

  return (
    <div className="bg-stone-900 rounded-lg border border-stone-700 flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2 border-b border-stone-700 text-xs text-stone-400 uppercase tracking-wide font-semibold">
        Game Log
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5 font-mono">
        {log.map((entry, i) => (
          <div key={i} className={`text-xs px-2 py-0.5 rounded ${
            entry.startsWith('---') ? 'text-yellow-400 font-bold' :
            entry.includes('🏆') ? 'text-green-400 font-bold' :
            entry.includes('barbarian') || entry.includes('Barbarian') ? 'text-red-400' :
            'text-stone-300'
          }`}>
            {entry}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
