/**
 * Enemy intent telegraphs projected onto the battlefield grid, [T] Threat Zone mapping,
 * and Friendly-Fire Shove redirection detection (shoving foes into enemy attack lanes!).
 */

import { getTile, manhattan, tileKey } from './grid-rules.js';
import { traceLineOfSight } from './cover-los.js';

export function planAllEnemyIntents(state) {
  const intents = [];
  const players = state.units.filter((u) => u.hp > 0 && u.team === 'player');
  if (players.length === 0) {
    state.enemyIntents = [];
    return [];
  }

  for (const enemy of state.units) {
    if (enemy.hp <= 0 || enemy.team !== 'enemy' || enemy.statuses.stunned > 0) continue;
    const ability = enemy.abilities[0];
    if (!ability) continue;

    const eTile = getTile(state.map, enemy.x, enemy.y);
    const elevBonus = ability.kind === 'ranged' && (eTile?.elev ?? 0) >= 1 ? 1 : 0;
    const reach = ability.maxRange + elevBonus;

    let bestTarget = null;
    let bestScore = -Infinity;
    for (const p of players) {
      const dist = manhattan(enemy.x, enemy.y, p.x, p.y);
      if (dist < ability.minRange || dist > reach) continue;
      if (!ability.lobbed && !traceLineOfSight(state.map, enemy.x, enemy.y, p.x, p.y).clear) continue;
      const score = 40 - dist * 4 + (p.hp <= ability.damage + 2 ? 25 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestTarget = p;
      }
    }

    if (bestTarget) {
      const lineTiles = computeLineTiles(enemy.x, enemy.y, bestTarget.x, bestTarget.y);
      intents.push({
        enemyId: enemy.id,
        enemyName: enemy.name,
        kind: ability.telegraphMortar ? 'mortar' : ability.kind,
        from: { x: enemy.x, y: enemy.y },
        target: { x: bestTarget.x, y: bestTarget.y },
        targetUnitId: bestTarget.id,
        damage: ability.damage + ((eTile?.elev ?? 0) > (getTile(state.map, bestTarget.x, bestTarget.y)?.elev ?? 0) ? 2 : 0),
        lineTiles,
      });
    }
  }

  state.enemyIntents = intents;
  return intents;
}

export function computeEnemyThreatTiles(state) {
  const threat = new Map();
  for (const enemy of state.units) {
    if (enemy.hp <= 0 || enemy.team !== 'enemy' || enemy.statuses.stunned > 0) continue;
    const ability = enemy.abilities[0];
    if (!ability) continue;
    const maxR = ability.maxRange + (enemy.moveRange > 0 && ability.kind === 'melee' ? enemy.moveRange : 1);
    for (let y = 0; y < state.map.height; y++) {
      for (let x = 0; x < state.map.width; x++) {
        const tile = state.map.tiles[y][x];
        if (!tile || tile.type === 'void' || tile.type === 'pillar') continue;
        const d = manhattan(enemy.x, enemy.y, x, y);
        if (d >= ability.minRange && d <= maxR) {
          const k = tileKey(x, y);
          threat.set(k, (threat.get(k) || 0) + 1);
        }
      }
    }
  }
  return threat;
}

/**
 * Checks whether shoving a target enemy onto (destX, destY) drops them directly into
 * another enemy's active attack lane or mortar telegraph -> FRIENDLY FIRE REDIRECT!
 */
export function findFriendlyFireRedirect(state, shovedUnit, destX, destY) {
  for (const t of state.telegraphs || []) {
    if (Math.abs(destX - t.cx) <= t.radius && Math.abs(destY - t.cy) <= t.radius) {
      return {
        sourceName: 'Enemy Mortar',
        damage: t.damage,
        kind: 'mortar_redirect',
        label: `REDIRECTED! FRIENDLY FIRE +${t.damage}`,
      };
    }
  }

  for (const intent of state.enemyIntents || []) {
    if (intent.enemyId === shovedUnit.id) continue;
    const onLane = intent.lineTiles.some((pt) => pt.x === destX && pt.y === destY);
    if (onLane) {
      return {
        sourceName: intent.enemyName,
        sourceId: intent.enemyId,
        damage: Math.max(5, intent.damage),
        kind: 'intent_redirect',
        label: `REDIRECTED! FRIENDLY FIRE +${Math.max(5, intent.damage)}`,
      };
    }
  }
  return null;
}

export function getIntentForEnemy(state, enemyId) {
  return (state.enemyIntents || []).find((i) => i.enemyId === enemyId) || null;
}

function computeLineTiles(ax, ay, bx, by) {
  const out = [];
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 3;
  const seen = new Set();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(ax + (bx - ax) * t);
    const y = Math.round(ay + (by - ay) * t);
    const k = `${x},${y}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push({ x, y });
    }
  }
  return out;
}
