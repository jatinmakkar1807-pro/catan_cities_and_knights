import React, { useMemo, useRef, useState } from 'react';
import { useGameStore } from '../store/gameStore.js';
import { hexToPixel, hexCorners, vertexPixel, edgePixel, vertexKey, edgeKey } from '../utils/hexMath.js';

const HEX_SIZE = 54;
const BOARD_PADDING = 80;

const TERRAIN_COLORS = {
  forest:    '#2d6a4f',
  pasture:   '#74c69d',
  fields:    '#e9c46a',
  hills:     '#bc6c25',
  mountains: '#6c757d',
  desert:    '#d4a84b',
  sea:       '#48cae4',
  gold:      '#ffd700',
};

const TERRAIN_ICONS = {
  forest:    '🌲',
  pasture:   '🐑',
  fields:    '🌾',
  hills:     '🧱',
  mountains: '⛰️',
  desert:    '🏜️',
};

const NUMBER_COLORS = {
  6: '#e63946', 8: '#e63946',
};

export default function HexBoard() {
  const board = useGameStore(s => s.board);
  const players = useGameStore(s => s.players);
  const currentPlayerIdx = useGameStore(s => s.currentPlayerIdx);
  const turnPhase = useGameStore(s => s.turnPhase);
  const buildMode = useGameStore(s => s.buildMode);
  const robberHex = useGameStore(s => s.robberHex);
  const selectedVertex = useGameStore(s => s.selectedVertex);
  const phase = useGameStore(s => s.phase);

  const buildRoad = useGameStore(s => s.buildRoad);
  const buildSettlement = useGameStore(s => s.buildSettlement);
  const buildCity = useGameStore(s => s.buildCity);
  const buildCityWall = useGameStore(s => s.buildCityWall);
  const buildKnight = useGameStore(s => s.buildKnight);
  const activateKnight = useGameStore(s => s.activateKnight);
  const promoteKnight = useGameStore(s => s.promoteKnight);
  const placeSetupSettlement = useGameStore(s => s.placeSetupSettlement);
  const placeSetupRoad = useGameStore(s => s.placeSetupRoad);
  const moveRobber = useGameStore(s => s.moveRobber);
  const setSelectedVertex = useGameStore(s => s.setSelectedVertex);
  const moveKnight = useGameStore(s => s.moveKnight);

  const svgRef = useRef(null);
  const [hoveredVertex, setHoveredVertex] = useState(null);
  const [hoveredEdge, setHoveredEdge] = useState(null);
  const [knightMoveFrom, setKnightMoveFrom] = useState(null);

  const { hexList, vertexList, edgeList, bounds } = useMemo(() => {
    if (!board) return { hexList: [], vertexList: [], edgeList: [], bounds: { minX: 0, minY: 0, width: 500, height: 500 } };

    const hexList = Object.values(board.hexes);
    const vertexList = Object.values(board.vertices);
    const edgeList = Object.values(board.edges);

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    hexList.forEach(({ q, r }) => {
      const { x, y } = hexToPixel(q, r, HEX_SIZE);
      const corners = hexCorners(x, y, HEX_SIZE);
      corners.forEach(c => {
        minX = Math.min(minX, c.x); minY = Math.min(minY, c.y);
        maxX = Math.max(maxX, c.x); maxY = Math.max(maxY, c.y);
      });
    });

    return {
      hexList, vertexList, edgeList,
      bounds: {
        minX: minX - BOARD_PADDING,
        minY: minY - BOARD_PADDING,
        width: maxX - minX + BOARD_PADDING * 2,
        height: maxY - minY + BOARD_PADDING * 2,
      },
    };
  }, [board]);

  if (!board) return null;

  const currentPlayer = players[currentPlayerIdx];
  const offsetX = -bounds.minX;
  const offsetY = -bounds.minY;

  function handleVertexClick(vk) {
    if (phase === 'setup') {
      if (buildMode === 'setupRoad') return;
      placeSetupSettlement(vk);
      return;
    }
    if (turnPhase !== 'postRoll' && turnPhase !== 'preRoll') return;
    if (buildMode === 'settlement') buildSettlement(vk);
    else if (buildMode === 'city') buildCity(vk);
    else if (buildMode === 'cityWall') buildCityWall(vk);
    else if (buildMode === 'knight') buildKnight(vk);
    else if (buildMode === 'activateKnight') { activateKnight(vk); }
    else if (buildMode === 'promoteKnight') { promoteKnight(vk); }
    else if (buildMode === 'moveKnight') {
      if (!knightMoveFrom) {
        const v = board.vertices[vk];
        if (v?.knight?.playerId === currentPlayer.id) setKnightMoveFrom(vk);
      } else {
        moveKnight(knightMoveFrom, vk);
        setKnightMoveFrom(null);
      }
    }
    setSelectedVertex(vk);
  }

  function handleEdgeClick(ek) {
    if (phase === 'setup' && buildMode === 'setupRoad') {
      placeSetupRoad(ek);
      return;
    }
    if (buildMode === 'road') buildRoad(ek);
  }

  function handleHexClick(hk) {
    if (turnPhase === 'robber') moveRobber(hk);
  }

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${bounds.width} ${bounds.height}`}
      className="w-full h-full select-none"
      style={{ maxHeight: '100%', maxWidth: '100%' }}
    >
      {/* Hex tiles */}
      {hexList.map(hex => {
        const { x, y } = hexToPixel(hex.q, hex.r, HEX_SIZE);
        const cx = x + offsetX;
        const cy = y + offsetY;
        const corners = hexCorners(cx, cy, HEX_SIZE);
        const pts = corners.map(c => `${c.x},${c.y}`).join(' ');
        const hk = `${hex.q},${hex.r}`;
        const isRobber = robberHex === hk;
        const isSea = hex.terrain === 'sea';
        const isClickable = turnPhase === 'robber' && !isSea && hk !== robberHex;

        return (
          <g key={hk} onClick={() => handleHexClick(hk)} style={{ cursor: isClickable ? 'pointer' : 'default' }}>
            <polygon
              points={pts}
              fill={TERRAIN_COLORS[hex.terrain] || '#ccc'}
              stroke={isSea ? '#48cae4' : '#1a1a2e'}
              strokeWidth={isSea ? 0.5 : 1.5}
              opacity={isSea ? 0.6 : 1}
            />
            {!isSea && hex.terrain && (
              <text x={cx} y={cy - 10} textAnchor="middle" fontSize="22" style={{ userSelect: 'none', pointerEvents: 'none' }}>
                {TERRAIN_ICONS[hex.terrain]}
              </text>
            )}
            {hex.token && (
              <>
                <circle cx={cx} cy={cy + 10} r={16} fill="ivory" stroke="#333" strokeWidth={1} />
                <text
                  x={cx} y={cy + 15}
                  textAnchor="middle" fontSize="14" fontWeight="bold"
                  fill={NUMBER_COLORS[hex.token] || '#1a1a2e'}
                  style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                  {hex.token}
                </text>
                {(hex.token === 6 || hex.token === 8) && (
                  <text x={cx} y={cy + 24} textAnchor="middle" fontSize="7" fill="#e63946" style={{ pointerEvents: 'none' }}>
                    ● ● ● ● ●
                  </text>
                )}
              </>
            )}
            {isRobber && (
              <text x={cx} y={cy + 12} textAnchor="middle" fontSize="22" style={{ pointerEvents: 'none' }}>🦹</text>
            )}
            {hex.port && (
              <text x={cx} y={cy + HEX_SIZE * 0.55} textAnchor="middle" fontSize="11" fill="#fff" fontWeight="bold" style={{ pointerEvents: 'none' }}>
                {hex.port.type ? `${hex.port.ratio}:1 ${hex.port.type.slice(0, 2).toUpperCase()}` : '3:1'}
              </text>
            )}
          </g>
        );
      })}

      {/* Edges / Roads */}
      {edgeList.map(edge => {
        const nb = { q: edge.q + [1, 1, 0, -1, -1, 0][edge.dir], r: edge.r + [0, -1, -1, 0, 1, 1][edge.dir] };
        const p1 = hexToPixel(edge.q, edge.r, HEX_SIZE);
        const p2 = hexToPixel(nb.q, nb.r, HEX_SIZE);
        const mx = (p1.x + p2.x) / 2 + offsetX;
        const my = (p1.y + p2.y) / 2 + offsetY;

        // Edge endpoints: corners edge.dir and (edge.dir+1)%6 of hex
        const corners1 = hexCorners(p1.x + offsetX, p1.y + offsetY, HEX_SIZE);
        const ca = corners1[edge.dir];
        const cb = corners1[(edge.dir + 1) % 6];

        const isOwned = edge.road !== null;
        const ownerColor = isOwned ? players.find(p => p.id === edge.playerId)?.color : null;
        const ek = edge.key;
        const isHovered = hoveredEdge === ek;
        const isClickable = buildMode === 'road' || (phase === 'setup' && buildMode === 'setupRoad');

        return (
          <g key={ek}>
            {/* Invisible hit area */}
            <line
              x1={ca.x} y1={ca.y} x2={cb.x} y2={cb.y}
              stroke="transparent" strokeWidth={14}
              style={{ cursor: isClickable ? 'pointer' : 'default' }}
              onClick={() => handleEdgeClick(ek)}
              onMouseEnter={() => setHoveredEdge(ek)}
              onMouseLeave={() => setHoveredEdge(null)}
            />
            {isOwned && (
              <line
                x1={ca.x} y1={ca.y} x2={cb.x} y2={cb.y}
                stroke={ownerColor} strokeWidth={6} strokeLinecap="round"
                style={{ pointerEvents: 'none' }}
              />
            )}
            {!isOwned && isHovered && isClickable && (
              <line
                x1={ca.x} y1={ca.y} x2={cb.x} y2={cb.y}
                stroke={currentPlayer?.color || '#fff'} strokeWidth={4}
                strokeLinecap="round" opacity={0.5}
                style={{ pointerEvents: 'none' }}
              />
            )}
          </g>
        );
      })}

      {/* Vertices / Settlements / Cities / Knights */}
      {Object.values(board.vertices).map(vertex => {
        const vp = vertexPixel(vertex.q, vertex.r, vertex.corner, HEX_SIZE);
        const vx = vp.x + offsetX;
        const vy = vp.y + offsetY;
        const vk = vertex.key;

        const isOwned = vertex.building || vertex.knight;
        const ownerColor = isOwned ? players.find(p => p.id === vertex.playerId)?.color : null;
        const knightColor = vertex.knight ? players.find(p => p.id === vertex.knight.playerId)?.color : null;
        const isHovered = hoveredVertex === vk;
        const isClickable = ['settlement', 'city', 'cityWall', 'knight', 'activateKnight', 'moveKnight'].includes(buildMode)
          || (phase === 'setup' && buildMode !== 'setupRoad');

        return (
          <g key={vk}
            onClick={() => handleVertexClick(vk)}
            onMouseEnter={() => setHoveredVertex(vk)}
            onMouseLeave={() => setHoveredVertex(null)}
            style={{ cursor: isClickable ? 'pointer' : 'default' }}
          >
            {/* Hit area */}
            <circle cx={vx} cy={vy} r={12} fill="transparent" />

            {vertex.building === 'settlement' && (
              <g>
                <polygon
                  points={`${vx},${vy - 13} ${vx + 11},${vy + 6} ${vx - 11},${vy + 6}`}
                  fill={ownerColor} stroke="#fff" strokeWidth={1.5}
                />
              </g>
            )}
            {vertex.building === 'city' && (
              <g>
                <rect x={vx - 11} y={vy - 11} width={22} height={22} rx={3}
                  fill={ownerColor} stroke="#fff" strokeWidth={1.5} />
                {vertex.cityWall && (
                  <rect x={vx - 13} y={vy - 13} width={26} height={26} rx={4}
                    fill="none" stroke="#f4d35e" strokeWidth={2.5} strokeDasharray="3,2" />
                )}
                {vertex.building === 'city' && ['trade', 'science', 'politics'].some(t =>
                  players.find(p => p.id === vertex.playerId)?.metropolis[t]
                ) && (
                  <text x={vx} y={vy + 5} textAnchor="middle" fontSize="11" style={{ pointerEvents: 'none' }}>⭐</text>
                )}
              </g>
            )}

            {vertex.knight && (
              <g>
                <circle cx={vx} cy={vy} r={9 + vertex.knight.level * 2}
                  fill={knightColor}
                  stroke={vertex.knight.active ? '#fff' : '#888'}
                  strokeWidth={vertex.knight.active ? 2.5 : 1.5}
                  opacity={vertex.knight.active ? 1 : 0.6}
                />
                <text x={vx} y={vy + 5} textAnchor="middle" fontSize="10" fontWeight="bold"
                  fill="#fff" style={{ pointerEvents: 'none' }}>
                  {['', 'I', 'II', 'III'][vertex.knight.level]}
                </text>
              </g>
            )}

            {!isOwned && isHovered && isClickable && (
              <circle cx={vx} cy={vy} r={8}
                fill={currentPlayer?.color || '#fff'} opacity={0.5}
                stroke="#fff" strokeWidth={1} />
            )}

            {!isOwned && !isHovered && vertex.port && (
              <circle cx={vx} cy={vy} r={4} fill="#fff" opacity={0.4} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
