import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { generateBoard } from '../utils/boardGenerator.js';
import { PROGRESS_CARDS, EVENT_DIE_FACES, CITY_IMPROVEMENTS } from '../data/board.js';
import { vertexKey as calcVertexKey } from '../utils/hexMath.js';

const PLAYER_COLORS = ['#e63946', '#457b9d', '#2a9d8f', '#e9c46a', '#9b5de5', '#f77f00'];
const PLAYER_COLOR_NAMES = ['Red', 'Blue', 'Teal', 'Yellow', 'Purple', 'Orange'];

function buildProgressDeck() {
  const deck = { trade: [], science: [], politics: [] };
  Object.entries(PROGRESS_CARDS).forEach(([color, cards]) => {
    cards.forEach(card => {
      for (let i = 0; i < card.count; i++) {
        deck[color].push({ name: card.name, description: card.description, color });
      }
    });
    deck[color] = shuffleArr(deck[color]);
  });
  return deck;
}

function shuffleArr(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createPlayer(id, name, color, colorName) {
  return {
    id,
    name,
    color,
    colorName,
    resources: { wood: 0, wool: 0, grain: 0, brick: 0, ore: 0 },
    commodities: { cloth: 0, coin: 0, paper: 0 },
    progressCards: [],
    cityImprovements: { trade: 0, science: 0, politics: 0 },
    knights: [], // { vertexKey, level: 1|2|3, active: bool }
    buildings: { settlements: 0, cities: 0, roads: 0, cityWalls: 0 },
    // C&K special
    hasLongestRoad: false,
    longestRoadLength: 0,
    hasMerchant: false,
    metropolis: { trade: false, science: false, politics: false },
    victoryPoints: 0,
    isOnline: true,
  };
}

const initialState = {
  phase: 'lobby', // lobby | setup | playing | ended
  setupPhase: 'placement1', // placement1 | placement2
  setupTurn: 0,
  players: [],
  currentPlayerIdx: 0,
  board: null,
  dice: { die1: null, die2: null, event: null, rolled: false },
  barbarianTrack: 7, // starts at 7, decreases toward 0
  barbarianAttacks: 0,
  turnPhase: 'preRoll', // preRoll | postRoll | trading | building | robber | displacement | ended
  robberHex: null,
  pirateHex: null,
  progressDeck: null,
  tradeOffer: null,
  pendingActions: [], // stack of things that need resolving
  log: [],
  winner: null,
  merchantOwner: null, // playerId who has merchant figure
  merchantVertex: null,
  largestArmyOwner: null,
  longestRoadOwner: null,
  selectedVertex: null,
  selectedEdge: null,
  buildMode: null, // 'road' | 'settlement' | 'city' | 'cityWall' | 'knight' | 'activateKnight' | 'promoteKnight' | 'moveKnight'
};

export const useGameStore = create(immer((set, get) => ({
  ...initialState,

  // ── LOBBY ────────────────────────────────────────────────
  startGame(playerNames) {
    const players = playerNames.map((name, i) =>
      createPlayer(i, name, PLAYER_COLORS[i], PLAYER_COLOR_NAMES[i])
    );
    const board = generateBoard();
    // Find desert for initial robber
    const desertHex = Object.values(board.hexes).find(h => h.terrain === 'desert');
    const progressDeck = buildProgressDeck();

    set(state => {
      Object.assign(state, {
        ...initialState,
        phase: 'setup',
        setupPhase: 'placement1',
        setupTurn: 0,
        players,
        board,
        progressDeck,
        robberHex: desertHex ? `${desertHex.q},${desertHex.r}` : null,
        log: ['Game started! Players place settlements and roads.'],
      });
    });
  },

  // ── SETUP ────────────────────────────────────────────────
  placeSetupSettlement(vertexKey) {
    const state = get();
    if (state.phase !== 'setup') return;
    const player = state.players[state.currentPlayerIdx];
    const board = state.board;

    if (!isValidSettlementPlacement(board, vertexKey, null)) return;

    set(s => {
      s.board.vertices[vertexKey].building = 'settlement';
      s.board.vertices[vertexKey].playerId = player.id;
      s.players[s.currentPlayerIdx].buildings.settlements += 1;
      s.log.push(`${player.name} placed a settlement.`);

      // If placement2, grant resources for adjacent hexes
      if (s.setupPhase === 'placement2') {
        const adjHexKeys = s.board.vertexHexes[vertexKey] || [];
        adjHexKeys.forEach(hk => {
          const hex = s.board.hexes[hk];
          if (!hex || !hex.terrain || hex.terrain === 'desert' || hex.terrain === 'sea') return;
          const res = terrainToResource(hex.terrain);
          const comm = terrainToCommodity(hex.terrain);
          if (res) s.players[s.currentPlayerIdx].resources[res] += 1;
          if (comm && comm !== res) s.players[s.currentPlayerIdx].commodities[comm] += 1;
        });
      }
      s.buildMode = 'setupRoad';
      s.selectedVertex = vertexKey;
    });
  },

  placeSetupRoad(edgeKey) {
    const state = get();
    if (state.buildMode !== 'setupRoad') return;
    const player = state.players[state.currentPlayerIdx];
    const selectedVertex = state.selectedVertex;
    if (!isEdgeAdjacentToVertex(state.board, edgeKey, selectedVertex)) return;
    if (state.board.edges[edgeKey]?.road !== null) return;

    set(s => {
      s.board.edges[edgeKey].road = 'road';
      s.board.edges[edgeKey].playerId = player.id;
      s.players[s.currentPlayerIdx].buildings.roads += 1;
      s.buildMode = null;
      s.selectedVertex = null;
      s.log.push(`${player.name} placed a road.`);
      advanceSetup(s);
    });
  },

  // ── DICE ────────────────────────────────────────────────
  rollDice() {
    const die1 = Math.floor(Math.random() * 6) + 1;
    const die2 = Math.floor(Math.random() * 6) + 1;
    const eventFace = EVENT_DIE_FACES[Math.floor(Math.random() * 6)];
    const total = die1 + die2;

    set(s => {
      s.dice = { die1, die2, event: eventFace, rolled: true };
      s.turnPhase = 'postRoll';
      const player = s.players[s.currentPlayerIdx];
      s.log.push(`${player.name} rolled ${total} + [${eventFace}]`);

      if (eventFace === 'barbarian') {
        s.barbarianTrack = Math.max(0, s.barbarianTrack - 1);
        if (s.barbarianTrack === 0) {
          resolveBarbarians(s);
          s.barbarianTrack = 7;
        }
      } else {
        // Grant progress cards based on city improvement level
        distributeProgressCards(s, eventFace);
      }

      if (total === 7) {
        // Robber
        s.turnPhase = 'robber';
        discardExcessCards(s);
      } else {
        distributeResources(s, total);
      }
    });
  },

  // ── BUILDING ────────────────────────────────────────────
  setBuildMode(mode) {
    set(s => { s.buildMode = mode; });
  },

  buildRoad(edgeKey) {
    const state = get();
    const player = state.players[state.currentPlayerIdx];
    if (!canAfford(player, { wood: 1, brick: 1 })) return;
    if (!isValidRoadPlacement(state.board, edgeKey, player.id)) return;

    set(s => {
      deductResources(s.players[s.currentPlayerIdx], { wood: 1, brick: 1 });
      s.board.edges[edgeKey].road = 'road';
      s.board.edges[edgeKey].playerId = player.id;
      s.players[s.currentPlayerIdx].buildings.roads += 1;
      s.buildMode = null;
      checkLongestRoad(s);
      s.log.push(`${player.name} built a road.`);
    });
  },

  buildSettlement(vertexKey) {
    const state = get();
    const player = state.players[state.currentPlayerIdx];
    if (!canAfford(player, { wood: 1, wool: 1, grain: 1, brick: 1 })) return;
    if (!isValidSettlementPlacement(state.board, vertexKey, player.id)) return;

    set(s => {
      deductResources(s.players[s.currentPlayerIdx], { wood: 1, wool: 1, grain: 1, brick: 1 });
      s.board.vertices[vertexKey].building = 'settlement';
      s.board.vertices[vertexKey].playerId = player.id;
      s.players[s.currentPlayerIdx].buildings.settlements += 1;
      s.buildMode = null;
      checkVictoryPoints(s);
      s.log.push(`${player.name} built a settlement.`);
    });
  },

  buildCity(vertexKey) {
    const state = get();
    const player = state.players[state.currentPlayerIdx];
    if (!canAfford(player, { grain: 2, ore: 3 })) return;
    const vertex = state.board.vertices[vertexKey];
    if (!vertex || vertex.building !== 'settlement' || vertex.playerId !== player.id) return;

    set(s => {
      deductResources(s.players[s.currentPlayerIdx], { grain: 2, ore: 3 });
      s.board.vertices[vertexKey].building = 'city';
      s.players[s.currentPlayerIdx].buildings.settlements -= 1;
      s.players[s.currentPlayerIdx].buildings.cities += 1;
      s.buildMode = null;
      checkVictoryPoints(s);
      s.log.push(`${player.name} built a city.`);
    });
  },

  buildCityWall(vertexKey) {
    const state = get();
    const player = state.players[state.currentPlayerIdx];
    if (!canAfford(player, {})) return; // city walls cost brick x2
    const vertex = state.board.vertices[vertexKey];
    if (!vertex || vertex.building !== 'city' || vertex.playerId !== player.id) return;
    if (vertex.cityWall) return;

    set(s => {
      deductCommodities(s.players[s.currentPlayerIdx], { brick: 2 });
      s.board.vertices[vertexKey].cityWall = true;
      s.players[s.currentPlayerIdx].buildings.cityWalls += 1;
      s.buildMode = null;
      s.log.push(`${player.name} built a city wall.`);
    });
  },

  // ── KNIGHTS ─────────────────────────────────────────────
  buildKnight(vertexKey) {
    const state = get();
    const player = state.players[state.currentPlayerIdx];
    if (!canAfford(player, { wool: 1, ore: 1 })) return;
    if (!isValidKnightPlacement(state.board, vertexKey, player.id)) return;

    set(s => {
      deductResources(s.players[s.currentPlayerIdx], { wool: 1, ore: 1 });
      s.board.vertices[vertexKey].knight = { level: 1, active: false, playerId: player.id };
      s.players[s.currentPlayerIdx].knights.push({ vertexKey, level: 1, active: false });
      s.buildMode = null;
      s.log.push(`${player.name} placed a basic knight.`);
    });
  },

  activateKnight(vertexKey) {
    const state = get();
    const player = state.players[state.currentPlayerIdx];
    if (!canAfford(player, { grain: 1 })) return;
    const knight = state.board.vertices[vertexKey]?.knight;
    if (!knight || knight.playerId !== player.id || knight.active) return;

    set(s => {
      deductResources(s.players[s.currentPlayerIdx], { grain: 1 });
      s.board.vertices[vertexKey].knight.active = true;
      s.buildMode = null;
      s.log.push(`${player.name} activated a knight.`);
    });
  },

  promoteKnight(vertexKey) {
    const state = get();
    const player = state.players[state.currentPlayerIdx];
    const knight = state.board.vertices[vertexKey]?.knight;
    if (!knight || knight.playerId !== player.id || knight.level >= 3) return;
    if (!canAfford(player, { wool: 1, ore: 1 })) return;
    // Must have city improvement >= level
    if (player.cityImprovements.politics < knight.level) return;

    set(s => {
      deductResources(s.players[s.currentPlayerIdx], { wool: 1, ore: 1 });
      s.board.vertices[vertexKey].knight.level += 1;
      s.buildMode = null;
      s.log.push(`${player.name} promoted a knight to level ${knight.level + 1}.`);
    });
  },

  moveKnight(fromKey, toKey) {
    const state = get();
    const player = state.players[state.currentPlayerIdx];
    const knight = state.board.vertices[fromKey]?.knight;
    if (!knight || knight.playerId !== player.id || !knight.active) return;
    if (!isValidKnightMove(state.board, fromKey, toKey, player.id)) return;

    set(s => {
      s.board.vertices[toKey].knight = { ...s.board.vertices[fromKey].knight, active: false };
      s.board.vertices[fromKey].knight = null;
      s.log.push(`${player.name} moved a knight.`);
    });
  },

  // ── CITY IMPROVEMENTS ───────────────────────────────────
  buyCityImprovement(type) {
    const state = get();
    const player = state.players[state.currentPlayerIdx];
    const currentLevel = player.cityImprovements[type];
    if (currentLevel >= 5) return;
    const cost = currentLevel + 1;
    const commodity = CITY_IMPROVEMENTS[type]?.commodity;
    if (!commodity) return;
    if ((player.commodities[commodity] || 0) < cost) return;

    set(s => {
      s.players[s.currentPlayerIdx].commodities[commodity] -= cost;
      s.players[s.currentPlayerIdx].cityImprovements[type] += 1;
      if (s.players[s.currentPlayerIdx].cityImprovements[type] >= 4) {
        checkMetropolis(s, type, s.currentPlayerIdx);
      }
      s.log.push(`${player.name} improved ${type} to level ${currentLevel + 1}.`);
    });
  },

  // ── ROBBER ──────────────────────────────────────────────
  moveRobber(hexKey) {
    const state = get();
    if (state.turnPhase !== 'robber') return;
    if (hexKey === state.robberHex) return;
    const hex = state.board.hexes[hexKey];
    if (!hex || hex.terrain === 'sea') return;

    set(s => {
      if (s.robberHex) s.board.hexes[s.robberHex].hasRobber = false;
      s.robberHex = hexKey;
      s.board.hexes[hexKey].hasRobber = true;
      s.turnPhase = 'postRoll';
      s.log.push(`${s.players[s.currentPlayerIdx].name} moved the robber.`);
    });
  },

  // ── TRADING ─────────────────────────────────────────────
  bankTrade(give, giveAmt, receive, receiveAmt) {
    set(s => {
      const p = s.players[s.currentPlayerIdx];
      if (give in p.resources) p.resources[give] -= giveAmt;
      else p.commodities[give] -= giveAmt;
      if (receive in p.resources) p.resources[receive] += receiveAmt;
      else p.commodities[receive] += receiveAmt;
      s.log.push(`${p.name} traded ${giveAmt} ${give} for ${receiveAmt} ${receive}.`);
    });
  },

  proposePlayerTrade(offer, request) {
    set(s => {
      s.tradeOffer = { from: s.currentPlayerIdx, offer, request, responses: {} };
      s.log.push(`${s.players[s.currentPlayerIdx].name} proposed a trade.`);
    });
  },

  respondTrade(playerIdx, accept) {
    set(s => {
      if (!s.tradeOffer) return;
      s.tradeOffer.responses[playerIdx] = accept;
    });
  },

  acceptTrade(withPlayerIdx) {
    set(s => {
      const offer = s.tradeOffer;
      if (!offer) return;
      const from = s.players[offer.from];
      const to = s.players[withPlayerIdx];
      // Transfer resources
      Object.entries(offer.offer).forEach(([res, amt]) => {
        if (amt <= 0) return;
        if (res in from.resources) { from.resources[res] -= amt; to.resources[res] += amt; }
        else { from.commodities[res] -= amt; to.commodities[res] += amt; }
      });
      Object.entries(offer.request).forEach(([res, amt]) => {
        if (amt <= 0) return;
        if (res in to.resources) { to.resources[res] -= amt; from.resources[res] += amt; }
        else { to.commodities[res] -= amt; from.commodities[res] += amt; }
      });
      s.tradeOffer = null;
      s.log.push(`${from.name} traded with ${to.name}.`);
    });
  },

  cancelTrade() {
    set(s => { s.tradeOffer = null; });
  },

  // ── PROGRESS CARDS ──────────────────────────────────────
  playProgressCard(cardIdx) {
    set(s => {
      const player = s.players[s.currentPlayerIdx];
      const card = player.progressCards[cardIdx];
      if (!card) return;
      player.progressCards.splice(cardIdx, 1);
      applyProgressCard(s, card);
      s.log.push(`${player.name} played ${card.name}.`);
    });
  },

  // ── TURN END ────────────────────────────────────────────
  endTurn() {
    set(s => {
      // Deactivate all knights of current player at end of turn
      Object.values(s.board.vertices).forEach(v => {
        if (v.knight && v.knight.playerId === s.players[s.currentPlayerIdx].id) {
          v.knight.active = false;
        }
      });
      s.dice = { die1: null, die2: null, event: null, rolled: false };
      s.turnPhase = 'preRoll';
      s.buildMode = null;
      s.tradeOffer = null;
      s.currentPlayerIdx = (s.currentPlayerIdx + 1) % s.players.length;
      s.log.push(`--- ${s.players[s.currentPlayerIdx].name}'s turn ---`);
    });
  },

  // ── UI ───────────────────────────────────────────────────
  setSelectedVertex(key) { set(s => { s.selectedVertex = key; }); },
  setSelectedEdge(key) { set(s => { s.selectedEdge = key; }); },
  addLogMessage(msg) { set(s => { s.log.push(msg); }); },
})));

// ── Helpers ──────────────────────────────────────────────────────────────────

function terrainToResource(terrain) {
  const map = { forest: 'wood', pasture: 'wool', fields: 'grain', hills: 'brick', mountains: 'ore' };
  return map[terrain] || null;
}

function terrainToCommodity(terrain) {
  const map = { pasture: 'cloth', mountains: 'coin', forest: 'paper' };
  return map[terrain] || null;
}

function canAfford(player, cost) {
  return Object.entries(cost).every(([res, amt]) => {
    if (res in player.resources) return player.resources[res] >= amt;
    if (res in player.commodities) return player.commodities[res] >= amt;
    return false;
  });
}

function deductResources(player, cost) {
  Object.entries(cost).forEach(([res, amt]) => {
    if (res in player.resources) player.resources[res] -= amt;
  });
}

function deductCommodities(player, cost) {
  Object.entries(cost).forEach(([res, amt]) => {
    if (res in player.commodities) player.commodities[res] -= amt;
  });
}

function distributeResources(state, total) {
  Object.values(state.board.hexes).forEach(hex => {
    if (hex.token !== total || hex.hasRobber) return;
    const resource = terrainToResource(hex.terrain);
    const commodity = terrainToCommodity(hex.terrain);
    const hexKey = `${hex.q},${hex.r}`;

    Object.values(state.board.vertices).forEach(v => {
      if (!v.building || !v.playerId) return;
      const adjHexes = state.board.vertexHexes[v.key] || [];
      if (!adjHexes.includes(hexKey)) return;
      const pidx = state.players.findIndex(p => p.id === v.playerId);
      if (pidx === -1) return;

      const multiplier = v.building === 'city' ? 2 : 1;
      if (resource) state.players[pidx].resources[resource] += multiplier;
      // Cities also produce commodities
      if (v.building === 'city' && commodity) {
        state.players[pidx].commodities[commodity] += 1;
      }
    });
  });
}

function distributeProgressCards(state, eventColor) {
  if (eventColor === 'barbarian') return;
  state.players.forEach((player, pidx) => {
    const level = player.cityImprovements[eventColor] || 0;
    if (level < 2) return;
    const cards = level >= 3 ? 2 : 1;
    const deck = state.progressDeck[eventColor];
    for (let i = 0; i < cards && deck.length > 0; i++) {
      player.progressCards.push(deck.pop());
    }
  });
}

function resolveBarbarians(state) {
  state.barbarianAttacks += 1;
  // Count total active knights vs cities
  let totalKnights = 0;
  let totalCities = 0;
  state.players.forEach(p => {
    totalCities += p.buildings.cities;
    Object.values(state.board.vertices).forEach(v => {
      if (v.knight && v.knight.playerId === p.id && v.knight.active) totalKnights++;
    });
  });

  state.log.push(`Barbarians attack! ${totalKnights} knights vs ${totalCities} cities.`);

  if (totalKnights >= totalCities) {
    // Defenders win — player with most active knights gets a progress card
    let maxKnights = 0;
    let heroes = [];
    state.players.forEach((p, i) => {
      let k = 0;
      Object.values(state.board.vertices).forEach(v => {
        if (v.knight && v.knight.playerId === p.id && v.knight.active) k++;
      });
      if (k > maxKnights) { maxKnights = k; heroes = [i]; }
      else if (k === maxKnights && k > 0) heroes.push(i);
    });
    heroes.forEach(pidx => {
      const colors = ['trade', 'science', 'politics'];
      const color = colors[Math.floor(Math.random() * 3)];
      if (state.progressDeck[color].length > 0) {
        state.players[pidx].progressCards.push(state.progressDeck[color].pop());
      }
    });
    state.log.push('Barbarians repelled! Heroes receive progress cards.');
  } else {
    // Attackers win — each player loses a city
    state.players.forEach((p, pidx) => {
      const knightCount = Object.values(state.board.vertices).filter(
        v => v.knight && v.knight.playerId === p.id && v.knight.active
      ).length;
      const citiesLost = Math.max(0, p.buildings.cities - knightCount);
      if (citiesLost > 0 && p.buildings.cities > 0) {
        // Downgrade one city to settlement
        const cityVertex = Object.values(state.board.vertices).find(
          v => v.building === 'city' && v.playerId === p.id
        );
        if (cityVertex) {
          cityVertex.building = 'settlement';
          cityVertex.cityWall = false;
          state.players[pidx].buildings.cities -= 1;
          state.players[pidx].buildings.settlements += 1;
          state.log.push(`${p.name} lost a city to the barbarians!`);
        }
      }
    });
    checkVictoryPoints(state);
    state.log.push('Barbarians pillaged!');
  }
}

function discardExcessCards(state) {
  state.players.forEach(p => {
    const total = Object.values(p.resources).reduce((a, b) => a + b, 0)
                + Object.values(p.commodities).reduce((a, b) => a + b, 0);
    if (total > 7) {
      // Auto-discard randomly for now (UI should handle this interactively)
      const discard = Math.floor(total / 2);
      let remaining = discard;
      Object.keys(p.resources).forEach(res => {
        if (remaining <= 0) return;
        const drop = Math.min(p.resources[res], remaining);
        p.resources[res] -= drop;
        remaining -= drop;
      });
    }
  });
}

function checkLongestRoad(state) {
  // Simplified longest road check
  state.players.forEach((p, pidx) => {
    const roads = Object.values(state.board.edges).filter(e => e.playerId === p.id);
    state.players[pidx].longestRoadLength = roads.length; // simplified
  });
  const max = Math.max(...state.players.map(p => p.longestRoadLength));
  if (max >= 5) {
    const candidates = state.players.filter(p => p.longestRoadLength === max);
    if (candidates.length === 1) {
      const pidx = state.players.findIndex(p => p.longestRoadLength === max);
      if (state.longestRoadOwner !== pidx) {
        if (state.longestRoadOwner !== null) {
          state.players[state.longestRoadOwner].hasLongestRoad = false;
        }
        state.longestRoadOwner = pidx;
        state.players[pidx].hasLongestRoad = true;
      }
    }
  }
  checkVictoryPoints(state);
}

function checkMetropolis(state, type, pidx) {
  const level = state.players[pidx].cityImprovements[type];
  const currentOwner = state.players.findIndex(p => p.metropolis[type]);
  if (currentOwner === -1 || level > state.players[currentOwner].cityImprovements[type]) {
    if (currentOwner !== -1) state.players[currentOwner].metropolis[type] = false;
    state.players[pidx].metropolis[type] = true;
    state.log.push(`${state.players[pidx].name} claims the ${type} metropolis!`);
  }
  checkVictoryPoints(state);
}

function checkVictoryPoints(state) {
  state.players.forEach((p, i) => {
    let vp = 0;
    // Settlements and cities
    Object.values(state.board.vertices).forEach(v => {
      if (v.playerId !== p.id) return;
      if (v.building === 'settlement') vp += 1;
      if (v.building === 'city') vp += 2;
    });
    // Longest road
    if (p.hasLongestRoad) vp += 2;
    // Metropolis (each = 2 VP)
    if (p.metropolis.trade) vp += 2;
    if (p.metropolis.science) vp += 2;
    if (p.metropolis.politics) vp += 2;
    // Merchant
    if (p.hasMerchant) vp += 1;
    // Special progress cards (Printer, Constitution)
    p.progressCards.forEach(card => {
      if (card.name === 'Printer' || card.name === 'Constitution') vp += 1;
    });
    state.players[i].victoryPoints = vp;
    if (vp >= 13 && !state.winner) {
      state.winner = i;
      state.phase = 'ended';
      state.log.push(`🏆 ${p.name} wins with ${vp} victory points!`);
    }
  });
}

function applyProgressCard(state, card) {
  // Basic effects - many need UI interaction; stub key ones
  switch (card.name) {
    case 'Road Building':
      state.pendingActions.push({ type: 'freeRoad', count: 2 });
      break;
    case 'Irrigation': {
      const pidx = state.currentPlayerIdx;
      const player = state.players[pidx];
      Object.values(state.board.vertices).forEach(v => {
        if (v.playerId !== player.id) return;
        const adjHexes = state.board.vertexHexes[v.key] || [];
        adjHexes.forEach(hk => {
          const hex = state.board.hexes[hk];
          if (hex?.terrain === 'fields') player.resources.grain += 2;
        });
      });
      break;
    }
    case 'Mining': {
      const player = state.players[state.currentPlayerIdx];
      Object.values(state.board.vertices).forEach(v => {
        if (v.playerId !== player.id) return;
        const adjHexes = state.board.vertexHexes[v.key] || [];
        adjHexes.forEach(hk => {
          const hex = state.board.hexes[hk];
          if (hex?.terrain === 'mountains') player.resources.ore += 2;
        });
      });
      break;
    }
    case 'Smith': {
      const player = state.players[state.currentPlayerIdx];
      Object.values(state.board.vertices).forEach(v => {
        if (v.knight && v.knight.playerId === player.id && v.knight.level < 3) {
          v.knight.level += 1;
        }
      });
      break;
    }
    case 'Warlord': {
      const player = state.players[state.currentPlayerIdx];
      Object.values(state.board.vertices).forEach(v => {
        if (v.knight && v.knight.playerId === player.id) v.knight.active = true;
      });
      break;
    }
    default:
      break;
  }
}

function advanceSetup(state) {
  const n = state.players.length;
  state.setupTurn += 1;
  const t = state.setupTurn;

  if (t < n) {
    state.setupPhase = 'placement1';
    state.currentPlayerIdx = t;
  } else if (t < 2 * n) {
    state.setupPhase = 'placement2';
    state.currentPlayerIdx = 2 * n - 1 - t;
  } else {
    state.phase = 'playing';
    state.currentPlayerIdx = 0;
    state.turnPhase = 'preRoll';
    state.log.push('--- Setup complete. Game begins! ---');
    state.log.push(`--- ${state.players[0].name}'s turn ---`);
  }
}

function isValidSettlementPlacement(board, vk, playerId) {
  const vertex = board.vertices[vk];
  if (!vertex) return false;
  if (vertex.building) return false;

  // Check distance rule: no adjacent vertex has a building
  const adj = board.vertexAdjacency[vk] || [];
  for (const adjKey of adj) {
    if (board.vertices[adjKey]?.building) return false;
  }

  // If playerId given, must be connected by road
  if (playerId !== null) {
    const adjEdges = board.vertexEdges?.[vk] || [];
    const connected = adjEdges.some(ek => board.edges[ek]?.playerId === playerId);
    if (!connected) return false;
  }

  // Must be on a land hex
  const adjHexes = board.vertexHexes?.[vk] || [];
  return adjHexes.length > 0;
}

function isValidRoadPlacement(board, ek, playerId) {
  const edge = board.edges[ek];
  if (!edge || edge.road) return false;
  // Must connect to an existing road, settlement, or city of this player
  const c1 = vertexKeyFromEdge(board, ek, 'c1');
  const c2 = vertexKeyFromEdge(board, ek, 'c2');
  for (const vk of [c1, c2]) {
    if (!vk) continue;
    const v = board.vertices[vk];
    if (v?.playerId === playerId) return true;
    const adjEdges = board.vertexEdges?.[vk] || [];
    if (adjEdges.some(e2 => e2 !== ek && board.edges[e2]?.playerId === playerId)) return true;
  }
  return false;
}

function vertexKeyFromEdge(board, ek, which) {
  const edge = board.edges[ek];
  if (!edge) return null;
  const c1 = calcVertexKey(edge.q, edge.r, edge.dir);
  const c2 = calcVertexKey(edge.q, edge.r, (edge.dir + 1) % 6);
  return which === 'c1' ? c1 : c2;
}

function isEdgeAdjacentToVertex(board, ek, vk) {
  const adjEdges = board.vertexEdges?.[vk] || [];
  return adjEdges.includes(ek);
}

function isValidKnightPlacement(board, vk, playerId) {
  const vertex = board.vertices[vk];
  if (!vertex || vertex.building || vertex.knight) return false;
  // Must be on own road intersection
  const adjEdges = board.vertexEdges?.[vk] || [];
  return adjEdges.some(ek => board.edges[ek]?.playerId === playerId);
}

function isValidKnightMove(board, fromKey, toKey, playerId) {
  if (board.vertices[toKey]?.building || board.vertices[toKey]?.knight) return false;
  // Must travel along roads
  const adjVertices = board.vertexAdjacency[fromKey] || [];
  return adjVertices.includes(toKey);
}
