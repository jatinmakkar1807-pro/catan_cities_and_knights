// Axial coordinate hex math utilities

export const HEX_SIZE = 54; // pixel radius of each hex

// Axial to pixel (pointy-top hexagons)
export function hexToPixel(q, r, size = HEX_SIZE) {
  const x = size * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const y = size * ((3 / 2) * r);
  return { x, y };
}

// Pixel to axial
export function pixelToHex(px, py, size = HEX_SIZE) {
  const q = ((Math.sqrt(3) / 3) * px - (1 / 3) * py) / size;
  const r = ((2 / 3) * py) / size;
  return hexRound(q, r);
}

export function hexRound(q, r) {
  const s = -q - r;
  let rq = Math.round(q);
  let rr = Math.round(r);
  let rs = Math.round(s);
  const qDiff = Math.abs(rq - q);
  const rDiff = Math.abs(rr - r);
  const sDiff = Math.abs(rs - s);
  if (qDiff > rDiff && qDiff > sDiff) rq = -rr - rs;
  else if (rDiff > sDiff) rr = -rq - rs;
  return { q: rq, r: rr };
}

// 6 axial directions (pointy-top): E, NE, NW, W, SW, SE
export const HEX_DIRECTIONS = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

export function hexNeighbor(q, r, dir) {
  return { q: q + HEX_DIRECTIONS[dir].q, r: r + HEX_DIRECTIONS[dir].r };
}

// Get the 6 corner pixel positions of a hex
export function hexCorners(cx, cy, size = HEX_SIZE) {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30); // pointy-top: start at 30°
    return {
      x: cx + size * Math.cos(angle),
      y: cy + size * Math.sin(angle),
    };
  });
}

// Vertex key for deduplication: canonical representation
// Each vertex is shared by up to 3 hexes; we represent it by the 3 hexes it touches
export function vertexKey(q, r, corner) {
  // corner index 0-5 in pointy-top: NE=0, E=1, SE=2, SW=3, W=4, NW=5
  // Each vertex touches 3 hexes
  const adj = getVertexHexes(q, r, corner);
  const sorted = adj.map(h => `${h.q},${h.r}`).sort();
  return sorted.join('|');
}

// Returns the 3 hexes that share a given vertex
export function getVertexHexes(q, r, corner) {
  // For pointy-top hexagons, corners and adjacent hexes:
  // corner 0 (N): (q, r), (q, r-1), (q+1, r-1)  - but depends on orientation
  // Using standard: corner i is between direction i-1 and i
  const d1 = HEX_DIRECTIONS[(corner + 5) % 6];
  const d2 = HEX_DIRECTIONS[corner];
  return [
    { q, r },
    { q: q + d1.q, r: r + d1.r },
    { q: q + d2.q, r: r + d2.r },
  ];
}

// Edge key for deduplication
export function edgeKey(q, r, dir) {
  const nb = hexNeighbor(q, r, dir);
  const a = `${q},${r}`;
  const b = `${nb.q},${nb.r}`;
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

// Get corner pixel positions given axial coord
export function getCornerPositions(q, r, size = HEX_SIZE) {
  const { x, y } = hexToPixel(q, r, size);
  return hexCorners(x, y, size);
}

// Returns pixel position of a vertex
export function vertexPixel(q, r, corner, size = HEX_SIZE) {
  const { x, y } = hexToPixel(q, r, size);
  const angle = (Math.PI / 180) * (60 * corner - 30);
  return {
    x: x + size * Math.cos(angle),
    y: y + size * Math.sin(angle),
  };
}

// Returns midpoint pixel of an edge
export function edgePixel(q, r, dir, size = HEX_SIZE) {
  const nb = hexNeighbor(q, r, dir);
  const p1 = hexToPixel(q, r, size);
  const p2 = hexToPixel(nb.q, nb.r, size);
  return { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
}

// Distance between two hexes
export function hexDistance(q1, r1, q2, r2) {
  return (Math.abs(q1 - q2) + Math.abs(q1 + r1 - q2 - r2) + Math.abs(r1 - r2)) / 2;
}

// All hexes within distance n
export function hexesInRange(q, r, n) {
  const results = [];
  for (let dq = -n; dq <= n; dq++) {
    for (let dr = Math.max(-n, -dq - n); dr <= Math.min(n, -dq + n); dr++) {
      results.push({ q: q + dq, r: r + dr });
    }
  }
  return results;
}
