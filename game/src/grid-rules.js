/**
 * Tactical grid rules: movement pathfinding, attack ranges, elevation & directional cover,
 * line-of-sight tracing, and 1-bounce Bank-Shot Ricochet geometry off stone pillars/parapets.
 */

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
  const maxR = ability.maxRange + elevBonus;
  const tiles = new Map();

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const dist = manhattan(origin.x, origin.y, x, y);
      if (dist < ability.minRange || dist > maxR) continue;
      const tile = map.tiles[y][x];
      if (!tile || tile.type === 'void') continue;
      if (ability.targetMode === 'ground_aoe' || ability.targetMode === 'overwatch') {
        if (tile.type !== 'pillar') tiles.set(tileKey(x, y), { x, y, direct: true, bankShot: null });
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

export function findRicochetBankShots(map, units, attackerPos, targetPos, maxRange) {
  const directLos = traceLineOfSight(map, attackerPos.x, attackerPos.y, targetPos.x, targetPos.y);
  const directEval = evaluateElevationAndCover(map, units, attackerPos, targetPos, 'ranged');
  const candidates = [];

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const anchor = map.tiles[y][x];
      if (!isReflectiveAnchor(anchor)) continue;
      if ((x === attackerPos.x && y === attackerPos.y) || (x === targetPos.x && y === targetPos.y)) continue;

      const d1 = manhattan(attackerPos.x, attackerPos.y, x, y);
      const d2 = manhattan(x, y, targetPos.x, targetPos.y);
      if (d1 < 1 || d2 < 1 || d1 + d2 > maxRange + 2) continue;

      const faceCandidates = [];
      for (const dir of CARDINAL_DIRS) {
        const bx = x + dir.dx;
        const by = y + dir.dy;
        const bt = getTile(map, bx, by);
        if (!bt || bt.type === 'pillar' || bt.type === 'void') continue;

        const cross = Math.abs((x - attackerPos.x) * (targetPos.y - y) - (y - attackerPos.y) * (targetPos.x - x));
        if (cross < 1) continue;

        const anchorKey = tileKey(x, y);
        const leg1 = traceLineOfSight(map, attackerPos.x, attackerPos.y, bx, by, anchorKey);
        const leg2 = traceLineOfSight(map, bx, by, targetPos.x, targetPos.y, anchorKey);
        if (!leg1.clear || !leg2.clear) continue;

        const bankEval = evaluateElevationAndCover(map, units, attackerPos, targetPos, 'ranged', { x: bx, y: by });
        const bypassesBlock = !directLos.clear;
        const bypassesCover = directEval.coverPenalty < bankEval.coverPenalty;
        if (!bypassesBlock && !bypassesCover && anchor.type !== 'pillar') continue;

        const score =
          (bypassesBlock ? 60 : 0) +
          (bypassesCover ? 45 : 0) +
          (bankEval.coverType === 'none' ? 30 : 0) +
          (anchor.type === 'pillar' ? 34 : 8) -
          (d1 + d2) * 3;

        faceCandidates.push({
          anchorTile: { x, y, type: anchor.type },
          bouncePos: { x: x + dir.dx * 0.42, y: y + dir.dy * 0.42 },
          approachTile: { x: bx, y: by },
          directBlockedAt: directLos.blockedBy || directEval.coverSource || null,
          totalDist: d1 + d2,
          bypassesBlock,
          bypassesCover,
          bankEval,
          score,
        });
      }
      if (faceCandidates.length > 0) {
        faceCandidates.sort((a, b) => b.score - a.score);
        candidates.push(faceCandidates[0]);
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0];
}

export function evaluateElevationAndCover(map, units, attackerPos, targetPos, attackKind, approachOverride = null) {
  const srcTile = getTile(map, attackerPos.x, attackerPos.y);
  const dstTile = getTile(map, targetPos.x, targetPos.y);
  const elevDiff = (srcTile?.elev ?? 0) - (dstTile?.elev ?? 0);

  const fromX = approachOverride ? approachOverride.x : attackerPos.x;
  const fromY = approachOverride ? approachOverride.y : attackerPos.y;
  const vx = fromX - targetPos.x;
  const vy = fromY - targetPos.y;

  const checkDirs = [];
  if (approachOverride && Math.abs(vx) > 0 && Math.abs(vy) > 0) {
    if (Math.abs(vy) >= Math.abs(vx)) checkDirs.push({ dx: 0, dy: Math.sign(vy) });
    else checkDirs.push({ dx: Math.sign(vx), dy: 0 });
  } else {
    if (Math.abs(vx) > 0) checkDirs.push({ dx: Math.sign(vx), dy: 0 });
    if (Math.abs(vy) > 0) checkDirs.push({ dx: 0, dy: Math.sign(vy) });
  }

  let coverType = 'none';
  let coverPenalty = 0;
  let coverSource = null;

  if (attackKind === 'ranged') {
    for (const d of checkDirs) {
      const adj = getTile(map, targetPos.x + d.dx, targetPos.y + d.dy);
      if (!adj) continue;
      if (adj.type === 'pillar') {
        coverType = 'pillar';
        coverPenalty = -40;
        coverSource = { x: adj.x, y: adj.y, label: 'High Pillar Cover' };
        break;
      }
      if (adj.type === 'parapet' && coverPenalty > -20) {
        coverType = 'parapet';
        coverPenalty = -20;
        coverSource = { x: adj.x, y: adj.y, label: 'Parapet Half Cover' };
      }
    }

    if (coverType === 'none') {
      const targetUnit = getUnitAt(units, targetPos.x, targetPos.y);
      if (targetUnit) {
        for (const d of checkDirs) {
          const ally = getUnitAt(units, targetPos.x + d.dx, targetPos.y + d.dy, targetUnit.id);
          if (ally && ally.team === targetUnit.team && (ally.unitClass === 'vanguard' || ally.guarding)) {
            coverType = 'shield';
            coverPenalty = -20;
            coverSource = { x: ally.x, y: ally.y, label: 'Bulwark Shield Cover' };
            break;
          }
        }
      }
    }
  }

  let hasAnyCover = false;
  for (const d of CARDINAL_DIRS) {
    const adj = getTile(map, targetPos.x + d.dx, targetPos.y + d.dy);
    if (adj && (adj.type === 'pillar' || adj.type === 'parapet')) {
      hasAnyCover = true;
      break;
    }
  }

  return {
    elevDiff,
    coverType,
    coverPenalty,
    coverSource,
    concealed: attackKind === 'ranged' && dstTile?.type === 'olive',
    flanked: coverType === 'none' && (hasAnyCover || approachOverride !== null),
    highGround: elevDiff >= 1,
    uphill: elevDiff <= -1,
  };
}

export function traceLineOfSight(map, ax, ay, bx, by, ignoreKey = null) {
  const srcTile = getTile(map, ax, ay);
  const dstTile = getTile(map, bx, by);
  if (!srcTile || !dstTile) return { clear: false, blockedBy: null, reason: 'out_of_bounds' };

  const dx = bx - ax;
  const dy = by - ay;
  const steps = Math.max(Math.abs(dx), Math.abs(dy)) * 4;
  if (steps === 0) return { clear: true, blockedBy: null, reason: null };

  const maxEndElev = Math.max(srcTile.elev, dstTile.elev);
  const visited = new Set([tileKey(ax, ay), tileKey(bx, by)]);
  if (ignoreKey) visited.add(ignoreKey);

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = Math.round(ax + dx * t);
    const sy = Math.round(ay + dy * t);
    const key = tileKey(sx, sy);
    if (visited.has(key)) continue;
    visited.add(key);

    const tile = getTile(map, sx, sy);
    if (!tile) return { clear: false, blockedBy: { x: sx, y: sy, type: 'void' }, reason: 'void' };
    if (tile.type === 'pillar') return { clear: false, blockedBy: { x: sx, y: sy, type: 'pillar' }, reason: 'pillar' };
    if (tile.elev > maxEndElev + 1) return { clear: false, blockedBy: { x: sx, y: sy, type: 'cliff' }, reason: 'cliff' };
  }
  return { clear: true, blockedBy: null, reason: null };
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
  return tile.type !== 'pillar' && tile.type !== 'parapet' && tile.type !== 'amphora' && tile.type !== 'void';
}

export function isReflectiveAnchor(tile) {
  return Boolean(tile && (tile.type === 'pillar' || tile.type === 'parapet'));
}
