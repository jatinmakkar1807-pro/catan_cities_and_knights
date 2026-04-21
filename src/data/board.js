// Standard Catan board layout using axial coordinates
// Cities & Knights uses the same base board as standard Catan

export const TERRAIN_TYPES = {
  FOREST: 'forest',
  PASTURE: 'pasture',
  FIELDS: 'fields',
  HILLS: 'hills',
  MOUNTAINS: 'mountains',
  DESERT: 'desert',
  SEA: 'sea',
  GOLD: 'gold',
};

export const RESOURCE_TYPES = {
  WOOD: 'wood',
  WOOL: 'wool',
  GRAIN: 'grain',
  BRICK: 'brick',
  ORE: 'ore',
};

export const COMMODITY_TYPES = {
  CLOTH: 'cloth',
  COIN: 'coin',
  PAPER: 'paper',
};

// terrain -> resource/commodity
export const TERRAIN_RESOURCE = {
  forest: 'wood',
  pasture: 'wool',
  fields: 'grain',
  hills: 'brick',
  mountains: 'ore',
};

export const TERRAIN_COMMODITY = {
  pasture: 'cloth',
  fields: 'grain', // grain is both resource and commodity
  mountains: 'coin',
  forest: 'paper',
};

// Standard Catan hex grid - axial coordinates [q, r]
// 19 land hexes total
export const STANDARD_LAND_HEXES = [
  // Ring 0 (center)
  { q: 0, r: 0 },
  // Ring 1
  { q: 1, r: -1 }, { q: 1, r: 0 }, { q: 0, r: 1 },
  { q: -1, r: 1 }, { q: -1, r: 0 }, { q: 0, r: -1 },
  // Ring 2
  { q: 2, r: -2 }, { q: 2, r: -1 }, { q: 2, r: 0 },
  { q: 1, r: 1 }, { q: 0, r: 2 }, { q: -1, r: 2 },
  { q: -2, r: 2 }, { q: -2, r: 1 }, { q: -2, r: 0 },
  { q: -1, r: -1 }, { q: 0, r: -2 }, { q: 1, r: -2 },
];

// Standard terrain distribution
export const STANDARD_TERRAIN_DISTRIBUTION = [
  'forest', 'forest', 'forest', 'forest',
  'pasture', 'pasture', 'pasture', 'pasture',
  'fields', 'fields', 'fields', 'fields',
  'hills', 'hills', 'hills',
  'mountains', 'mountains', 'mountains',
  'desert',
];

// Standard number tokens (2-12, excluding 7), distributed spiral from outside
export const STANDARD_NUMBER_TOKENS = [
  5, 2, 6, 3, 8, 10, 9, 12, 11, 4, 8, 10, 9, 4, 5, 6, 3, 11,
];

// Port definitions: position on board edge, ratio, resource (null = 3:1)
export const PORT_DEFINITIONS = [
  { type: 'wood', ratio: 2 },
  { type: 'wool', ratio: 2 },
  { type: 'grain', ratio: 2 },
  { type: 'brick', ratio: 2 },
  { type: 'ore', ratio: 2 },
  { type: null, ratio: 3 },
  { type: null, ratio: 3 },
  { type: null, ratio: 3 },
  { type: null, ratio: 3 },
];

// Sea hexes surrounding the board
export const SEA_HEX_POSITIONS = [
  // Ring 3 (sea border)
  { q: 3, r: -3 }, { q: 3, r: -2 }, { q: 3, r: -1 }, { q: 3, r: 0 },
  { q: 2, r: 1 }, { q: 1, r: 2 }, { q: 0, r: 3 },
  { q: -1, r: 3 }, { q: -2, r: 3 }, { q: -3, r: 3 },
  { q: -3, r: 2 }, { q: -3, r: 1 }, { q: -3, r: 0 },
  { q: -2, r: -1 }, { q: -1, r: -2 }, { q: 0, r: -3 },
  { q: 1, r: -3 }, { q: 2, r: -3 },
];

// Port placements on sea hexes: [seaHexIndex, edge direction toward land]
// edge directions: 0=NE, 1=E, 2=SE, 3=SW, 4=W, 5=NW
export const PORT_PLACEMENTS = [
  { seaQ: 3, seaR: -3, edge: 3, type: null, ratio: 3 },       // 3:1
  { seaQ: 3, seaR: -1, edge: 4, type: 'ore', ratio: 2 },      // ore
  { seaQ: 3, seaR: 0, edge: 4, type: null, ratio: 3 },        // 3:1 (was wool)
  { seaQ: 1, seaR: 2, edge: 5, type: 'brick', ratio: 2 },     // brick
  { seaQ: -1, seaR: 3, edge: 5, type: null, ratio: 3 },       // 3:1
  { seaQ: -3, seaR: 3, edge: 0, type: 'wool', ratio: 2 },     // wool
  { seaQ: -3, seaR: 1, edge: 1, type: null, ratio: 3 },       // 3:1
  { seaQ: -2, seaR: -1, edge: 1, type: 'grain', ratio: 2 },   // grain
  { seaQ: 1, seaR: -3, edge: 2, type: 'wood', ratio: 2 },     // wood
];

// C&K: City Walls, Knights use city/intersection positions
export const BUILDING_COSTS = {
  road: { wood: 1, brick: 1 },
  settlement: { wood: 1, wool: 1, grain: 1, brick: 1 },
  city: { grain: 2, ore: 3 },
  cityWall: { brick: 2 },
  basicKnight: { wool: 1, ore: 1 },
  activateKnight: { grain: 1 },
  promoteKnight: { wool: 1, ore: 1 },
  shipRoute: { wood: 1, wool: 1 },
};

export const PROGRESS_CARD_COLORS = {
  yellow: 'trade',
  green: 'science',
  blue: 'politics',
};

export const PROGRESS_CARDS = {
  trade: [
    { name: 'Commercial Harbor', count: 2, description: 'Trade any resource or commodity at 2:1 with the bank once this turn.' },
    { name: 'Master Merchant', count: 2, description: 'Take 2 cards from any player who has fewer victory points than you.' },
    { name: 'Merchant', count: 6, description: 'Place the merchant figure on one of your cities or settlements to earn 1 VP and 1 resource of the hex type per turn.' },
    { name: 'Merchant Fleet', count: 2, description: 'Trade a specific resource at 2:1 for 1 full round.' },
    { name: 'Trade Monopoly', count: 2, description: 'Take 2 of a specific commodity from all other players.' },
    { name: 'Resource Monopoly', count: 2, description: 'Take 2 of a specific resource from all other players.' },
  ],
  science: [
    { name: 'Alchemist', count: 2, description: 'Choose the numbers rolled this turn (before placing dice).' },
    { name: 'Crane', count: 2, description: 'Buy one city improvement for 1 commodity less.' },
    { name: 'Engineer', count: 2, description: 'Build one city wall for free.' },
    { name: 'Inventor', count: 2, description: 'Swap two number tokens on the board.' },
    { name: 'Irrigation', count: 2, description: 'Receive 2 grain for every fields hex adjacent to your settlements or cities.' },
    { name: 'Medicine', count: 2, description: 'Upgrade a settlement to a city for 1 grain and 2 ore (instead of 2 grain and 3 ore).' },
    { name: 'Mining', count: 2, description: 'Receive 2 ore for every mountains hex adjacent to your settlements or cities.' },
    { name: 'Printer', count: 1, description: 'Receive 1 VP.' },
    { name: 'Road Building', count: 2, description: 'Build 2 roads for free.' },
    { name: 'Smith', count: 2, description: 'Promote up to 2 knights for free.' },
  ],
  politics: [
    { name: 'Bishop', count: 2, description: 'Move the robber; take a card from the owner of each settlement/city adjacent to the new hex.' },
    { name: 'Constitution', count: 1, description: 'Receive 1 VP.' },
    { name: 'Deserter', count: 2, description: 'Take an opponent\'s knight and replace it with one of your own.' },
    { name: 'Diplomat', count: 2, description: 'Remove any road from the board, or replace an opponent\'s road with your own.' },
    { name: 'Intrigue', count: 2, description: 'Displace an opponent\'s knight by placing yours on their spot.' },
    { name: 'Saboteur', count: 2, description: 'All players with more VP than you discard half their cards.' },
    { name: 'Spy', count: 3, description: 'Steal a progress card from an opponent.' },
    { name: 'Warlord', count: 2, description: 'Activate all your knights for free.' },
    { name: 'Wedding', count: 2, description: 'All players with more VP must give you 2 cards each.' },
  ],
};

export const CITY_IMPROVEMENTS = {
  trade: {
    name: 'Trade',
    commodity: 'cloth',
    levels: [
      { cost: 1, benefit: 'Trade tokens — upgrade to level 1 Trade metropolis candidate' },
      { cost: 2, benefit: 'Receive 1 Trade progress card when rolling yellow on event die' },
      { cost: 3, benefit: 'Receive 2 Trade progress cards when rolling yellow on event die' },
      { cost: 4, benefit: 'Win Trade Metropolis (2 VP)' },
    ],
  },
  science: {
    name: 'Science',
    commodity: 'paper',
    levels: [
      { cost: 1, benefit: 'Science tokens — upgrade to level 1 Science metropolis candidate' },
      { cost: 2, benefit: 'Receive 1 Science progress card when rolling green on event die' },
      { cost: 3, benefit: 'Receive 2 Science progress cards when rolling green on event die' },
      { cost: 4, benefit: 'Win Science Metropolis (2 VP)' },
    ],
  },
  politics: {
    name: 'Politics',
    commodity: 'coin',
    levels: [
      { cost: 1, benefit: 'Politics tokens — upgrade to level 1 Politics metropolis candidate' },
      { cost: 2, benefit: 'Receive 1 Politics progress card when rolling blue on event die' },
      { cost: 3, benefit: 'Receive 2 Politics progress cards when rolling blue on event die' },
      { cost: 4, benefit: 'Win Politics Metropolis (2 VP)' },
    ],
  },
};

export const EVENT_DIE_FACES = [
  'yellow', 'yellow', 'green', 'green', 'blue', 'barbarian',
];
