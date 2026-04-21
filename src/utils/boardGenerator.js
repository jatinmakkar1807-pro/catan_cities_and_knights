import { STANDARD_LAND_HEXES, STANDARD_TERRAIN_DISTRIBUTION, STANDARD_NUMBER_TOKENS, SEA_HEX_POSITIONS, PORT_PLACEMENTS } from '../data/board.js';
import { vertexKey, edgeKey, hexNeighbor, getVertexHexes } from './hexMath.js';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function generateBoard() {
  const terrains = shuffle(STANDARD_TERRAIN_DISTRIBUTION);
  const tokens = [...STANDARD_NUMBER_TOKENS];

  // Assign terrains and tokens to land hexes
  let tokenIdx = 0;
  const hexes = {};

  STANDARD_LAND_HEXES.forEach((pos, i) => {
    const terrain = terrains[i];
    const key = `${pos.q},${pos.r}`;
    hexes[key] = {
      q: pos.q,
      r: pos.r,
      terrain,
      token: terrain === 'desert' ? null : tokens[tokenIdx++],
      hasRobber: terrain === 'desert',
    };
  });

  SEA_HEX_POSITIONS.forEach(pos => {
    const key = `${pos.q},${pos.r}`;
    hexes[key] = { q: pos.q, r: pos.r, terrain: 'sea', token: null, hasRobber: false };
  });

  // Assign ports to sea hexes
  PORT_PLACEMENTS.forEach(p => {
    const key = `${p.seaQ},${p.seaR}`;
    if (hexes[key]) {
      hexes[key].port = { type: p.type, ratio: p.ratio, edge: p.edge };
    }
  });

  // Build vertex map: vertexKey -> { q, r, corner, x, y }
  const vertices = {};
  const edges = {};

  STANDARD_LAND_HEXES.forEach(({ q, r }) => {
    for (let corner = 0; corner < 6; corner++) {
      const vk = vertexKey(q, r, corner);
      if (!vertices[vk]) {
        vertices[vk] = { key: vk, q, r, corner, building: null, playerId: null, port: null };
      }
    }
    for (let dir = 0; dir < 6; dir++) {
      const ek = edgeKey(q, r, dir);
      if (!edges[ek]) {
        edges[ek] = { key: ek, q, r, dir, road: null, playerId: null };
      }
    }
  });

  // Tag port vertices
  PORT_PLACEMENTS.forEach(p => {
    // The port edge connects the sea hex to the land hex; vertices are the two corners of that edge
    const landQ = p.seaQ + hexNeighbor(0, 0, p.edge).q;
    const landR = p.seaR + hexNeighbor(0, 0, p.edge).r;
    // Corners adjacent to edge `p.edge` are corners p.edge and (p.edge+1)%6
    [p.edge, (p.edge + 1) % 6].forEach(corner => {
      const vk = vertexKey(landQ, landR, corner);
      if (vertices[vk]) {
        vertices[vk].port = { type: p.type, ratio: p.ratio };
      }
    });
  });

  // Adjacency: vertex -> adjacent vertices and edges
  // Build vertex adjacency from edges
  const vertexEdges = {};
  Object.values(edges).forEach(edge => {
    const { q, r, dir } = edge;
    // Edge dir connects corner dir and corner (dir+1)%6 of hex (q,r)
    const c1 = dir;
    const c2 = (dir + 1) % 6;
    const vk1 = vertexKey(q, r, c1);
    const vk2 = vertexKey(q, r, c2);
    if (!vertexEdges[vk1]) vertexEdges[vk1] = [];
    if (!vertexEdges[vk2]) vertexEdges[vk2] = [];
    if (!vertexEdges[vk1].includes(edge.key)) vertexEdges[vk1].push(edge.key);
    if (!vertexEdges[vk2].includes(edge.key)) vertexEdges[vk2].push(edge.key);
  });

  // For each vertex, find adjacent vertices through edges
  const vertexAdjacency = {};
  Object.keys(vertexEdges).forEach(vk => {
    vertexAdjacency[vk] = [];
    vertexEdges[vk].forEach(ek => {
      const edge = edges[ek];
      if (!edge) return;
      const c1 = vertexKey(edge.q, edge.r, edge.dir);
      const c2 = vertexKey(edge.q, edge.r, (edge.dir + 1) % 6);
      const other = c1 === vk ? c2 : c1;
      if (other && other !== vk && !vertexAdjacency[vk].includes(other)) {
        vertexAdjacency[vk].push(other);
      }
    });
  });

  // Vertex -> hexes it touches
  const vertexHexes = {};
  Object.values(vertices).forEach(v => {
    const hexList = getVertexHexes(v.q, v.r, v.corner)
      .filter(h => hexes[`${h.q},${h.r}`] && hexes[`${h.q},${h.r}`].terrain !== 'sea')
      .map(h => `${h.q},${h.r}`);
    vertexHexes[v.key] = hexList;
  });

  return { hexes, vertices, edges, vertexEdges, vertexAdjacency, vertexHexes };
}
