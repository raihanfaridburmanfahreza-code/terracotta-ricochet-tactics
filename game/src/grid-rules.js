/**
 * Tactical grid movement pathfinding (elevation steps, canals, cutouts),
 * attack range generation, and tile occupancy lookups.
 */

import { findRicochetBankShots, traceLineOfSight } from './cover-los.js';

export function computeReachableTiles(map, units, unit) {
  const result = new Map();
  if (!unit || unit.hp <= 0 || unit.ap <= 0) return result;
  if (unit.statuses.pinned > 0 || unit.statuses.stunned > 0) return result;

  const maxMove = unit.moveRange;
  const maxStepUp = unit.canVault ? 2 : 1;
  const startKey = tileKey(unit.x, unit.y);
  const dist = new Map([[startKey, 0]]);
  const parent = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    const curKey = tileKey(cur.x, cur.y);
    if (cur.cost > (dist.get(curKey) ?? Infinity)) continue;
    const curTile = getTile(map, cur.x, cur.y);

    for (const dir of CARDINAL_DIRS) {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      const nextTile = getTile(map, nx, ny);
      if (!isTileWalkable(nextTile)) continue;

      const elevDelta = Math.abs(nextTile.elev - curTile.elev);
      const viaStairs = curTile.type === 'stairs' || nextTile.type === 'stairs';
      if (elevDelta > (viaStairs ? Math.max(1, maxStepUp) : maxStepUp)) continue;

      const occupant = getUnitAt(units, nx, ny, unit.id);
      if (occupant && occupant.team !== unit.team) continue;

      const stepCost = nextTile.type === 'canal' && !unit.canVault ? 2 : 1;
      const nextCost = cur.cost + stepCost;
      if (nextCost > maxMove) continue;

      const nKey = tileKey(nx, ny);
      if (nextCost < (dist.get(nKey) ?? Infinity)) {
        dist.set(nKey, nextCost);
        parent.set(nKey, curKey);
        queue.push({ x: nx, y: ny, cost: nextCost });
      }
    }
  }

  for (const [k, cost] of dist.entries()) {
    if (k === startKey) continue;
    const [x, y] = k.split(',').map(Number);
    if (getUnitAt(units, x, y, unit.id)) continue;
    const path = [];
    let walk = k;
    while (walk) {
      const [px, py] = walk.split(',').map(Number);
      path.unshift({ x: px, y: py });
      walk = parent.get(walk);
    }
    result.set(k, { x, y, cost, path });
  }
  return result;
}

export function computeAttackRange(map, units, unit, ability, fromPos = null) {
  const origin = fromPos || { x: unit.x, y: unit.y };
  const originTile = getTile(map, origin.x, origin.y);
  const elevBonus = ability.kind === 'ranged' && (originTile?.elev ?? 0) >= 1 ? 1 : 0;
  const maxR = ability.maxRange + elevBonus + (unit.bonusRange || 0);
  const tiles = new Map();

  if (ability.targetMode === 'self_aura') {
    tiles.set(tileKey(origin.x, origin.y), { x: origin.x, y: origin.y, direct: true, bankShot: null });
    return tiles;
  }

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const dist = manhattan(origin.x, origin.y, x, y);
      if (dist < ability.minRange || dist > maxR) continue;
      const tile = map.tiles[y][x];
      if (!tile || tile.type === 'void') continue;

      if (ability.targetMode === 'ground_aoe' || ability.targetMode === 'overwatch') {
        if (tile.type !== 'pillar' && tile.type !== 'mirror') tiles.set(tileKey(x, y), { x, y, direct: true, bankShot: null });
        continue;
      }
      if (ability.targetMode === 'empty_tile') {
        if (isTileWalkable(tile) && !getUnitAt(units, x, y)) {
          tiles.set(tileKey(x, y), { x, y, direct: true, bankShot: null });
        }
        continue;
      }

      const los = ability.lobbed ? { clear: true, blockedBy: null } : traceLineOfSight(map, origin.x, origin.y, x, y);
      const bankShot = ability.supportsRicochet
        ? findRicochetBankShots(map, units, origin, { x, y }, maxR)
        : null;

      if (los.clear || bankShot) {
        tiles.set(tileKey(x, y), { x, y, direct: los.clear, bankShot });
      }
    }
  }
  return tiles;
}

export const CARDINAL_DIRS = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

export function tileKey(x, y) {
  return `${x},${y}`;
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function getTile(map, x, y) {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return null;
  return map.tiles[y][x];
}

export function getUnitAt(units, x, y, ignoreId = null) {
  return units.find((u) => u.hp > 0 && u.id !== ignoreId && u.x === x && u.y === y) || null;
}

export function isTileWalkable(tile) {
  if (!tile) return false;
  return (
    tile.type !== 'pillar' &&
    tile.type !== 'mirror' &&
    tile.type !== 'parapet' &&
    tile.type !== 'amphora' &&
    tile.type !== 'pylon' &&
    tile.type !== 'void'
  );
}

export function isReflectiveAnchor(tile) {
  return Boolean(tile && (tile.type === 'pillar' || tile.type === 'mirror' || tile.type === 'parapet' || tile.type === 'pylon'));
}
