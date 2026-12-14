/**
 * Line-of-sight raycasting, 1-bounce Bank-Shot Ricochet solver, elevation & cover math,
 * and XCOM-style directional cover shield queries for hovered/occupied tiles.
 */

import { CARDINAL_DIRS, getTile, getUnitAt, isReflectiveAnchor, manhattan, tileKey } from './grid-rules.js';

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
        if (!bt || bt.type === 'pillar' || bt.type === 'mirror' || bt.type === 'void') continue;

        const cross = Math.abs((x - attackerPos.x) * (targetPos.y - y) - (y - attackerPos.y) * (targetPos.x - x));
        if (cross < 1) continue;

        const anchorKey = tileKey(x, y);
        const leg1 = traceLineOfSight(map, attackerPos.x, attackerPos.y, bx, by, anchorKey);
        const leg2 = traceLineOfSight(map, bx, by, targetPos.x, targetPos.y, anchorKey);
        if (!leg1.clear || !leg2.clear) continue;

        const bankEval = evaluateElevationAndCover(map, units, attackerPos, targetPos, 'ranged', { x: bx, y: by });
        const bypassesBlock = !directLos.clear;
        const bypassesCover = directEval.coverPenalty < bankEval.coverPenalty;
        if (!bypassesBlock && !bypassesCover && anchor.type !== 'pillar' && anchor.type !== 'mirror' && anchor.type !== 'pylon') continue;

        const score =
          (bypassesBlock ? 60 : 0) +
          (bypassesCover ? 45 : 0) +
          (bankEval.coverType === 'none' ? 30 : 0) +
          (anchor.type === 'mirror' ? 44 : anchor.type === 'pillar' || anchor.type === 'pylon' ? 36 : 8) -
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
      if (adj.type === 'pillar' || adj.type === 'mirror') {
        coverType = 'pillar';
        coverPenalty = -40;
        coverSource = { x: adj.x, y: adj.y, label: adj.type === 'mirror' ? 'Mirror Cover' : 'Pillar Cover' };
        break;
      }
      if (adj.type === 'parapet' && coverPenalty > -20) {
        coverType = 'parapet';
        coverPenalty = -20;
        coverSource = { x: adj.x, y: adj.y, label: 'Parapet Cover' };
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
            coverSource = { x: ally.x, y: ally.y, label: 'Phalanx Cover' };
            break;
          }
        }
      }
    }
  }

  const shields = getDirectionalCoverShields(map, units, targetPos.x, targetPos.y);
  const flanked = coverType === 'none' && (shields.length > 0 || approachOverride !== null);

  return {
    elevDiff,
    coverType,
    coverPenalty,
    coverSource,
    concealed: attackKind === 'ranged' && dstTile?.type === 'olive',
    flanked,
    highGround: elevDiff >= 1,
    uphill: elevDiff <= -1,
  };
}

export function getDirectionalCoverShields(map, units, tx, ty) {
  const shields = [];
  const tile = getTile(map, tx, ty);
  if (!tile || tile.type === 'void' || tile.type === 'pillar' || tile.type === 'mirror' || tile.type === 'parapet') return shields;

  for (const d of CARDINAL_DIRS) {
    const adj = getTile(map, tx + d.dx, ty + d.dy);
    if (!adj) continue;
    if (adj.type === 'pillar' || adj.type === 'mirror') {
      shields.push({ dx: d.dx, dy: d.dy, level: 'full', penalty: -40, label: 'Full Cover -40%' });
    } else if (adj.type === 'parapet') {
      shields.push({ dx: d.dx, dy: d.dy, level: 'half', penalty: -20, label: 'Half Cover -20%' });
    } else {
      const ally = getUnitAt(units, tx + d.dx, ty + d.dy);
      if (ally && ally.team === 'player' && (ally.unitClass === 'vanguard' || ally.guarding)) {
        shields.push({ dx: d.dx, dy: d.dy, level: 'half', penalty: -20, label: 'Phalanx Cover -20%' });
      }
    }
  }
  return shields;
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
    if (tile.type === 'pillar' || tile.type === 'mirror') return { clear: false, blockedBy: { x: sx, y: sy, type: tile.type }, reason: tile.type };
    if (tile.elev > maxEndElev + 1) return { clear: false, blockedBy: { x: sx, y: sy, type: 'cliff' }, reason: 'cliff' };
  }
  return { clear: true, blockedBy: null, reason: null };
}
