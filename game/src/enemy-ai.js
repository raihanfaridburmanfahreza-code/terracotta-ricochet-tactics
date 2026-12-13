/**
 * Enemy tactical AI: evaluates cover, elevation, telegraphed hazards, and expected damage
 * to select moves, attacks, and mortar telegraphs cleanly each enemy turn.
 */

import { computeReachableTiles, evaluateElevationAndCover, getTile, manhattan } from './grid-rules.js';
import { previewAttackForecast } from './combat-forecast.js';
import { resolveCombatAction, triggerOverwatchIfEntered } from './combat-resolver.js';

export function chooseEnemyTacticalAction(state, enemy) {
  const ability = enemy.abilities[0];
  const reachable = computeReachableTiles(state.map, state.units, enemy);
  const candidates = [{ x: enemy.x, y: enemy.y, cost: 0, path: [{ x: enemy.x, y: enemy.y }] }];
  for (const item of reachable.values()) candidates.push(item);

  const players = state.units.filter((u) => u.hp > 0 && u.team === 'player');
  let bestPlan = null;

  for (const dest of candidates) {
    const posScore = scoreEnemyTilePosition(state.map, state.units, enemy, dest, state.telegraphs);

    if (ability.telegraphMortar) {
      const mortar = planEnemyTelegraph(state.map, state.units, enemy, dest);
      const totalScore = posScore + (mortar ? mortar.score : -20);
      if (!bestPlan || totalScore > bestPlan.score) {
        bestPlan = { moveTo: dest, attackTarget: mortar ? { x: mortar.x, y: mortar.y } : null, ability, score: totalScore };
      }
      continue;
    }

    let bestAttackScore = -10;
    let bestTarget = null;
    for (const p of players) {
      const fc = previewAttackForecast(state.map, state.units, enemy, { x: p.x, y: p.y }, ability, dest);
      if (!fc || !fc.valid) continue;
      const expectedDmg = (fc.hitChance / 100) * fc.totalDamage;
      const atkScore = expectedDmg * 14 + (fc.isLethal ? 45 : 0) + (fc.evalInfo?.flanked ? 10 : 0);
      if (atkScore > bestAttackScore) {
        bestAttackScore = atkScore;
        bestTarget = { x: p.x, y: p.y };
      }
    }

    const totalScore = posScore + bestAttackScore;
    if (!bestPlan || totalScore > bestPlan.score) {
      bestPlan = { moveTo: dest, attackTarget: bestTarget, ability, score: totalScore };
    }
  }
  return bestPlan;
}

export function scoreEnemyTilePosition(map, units, enemy, pos, telegraphs) {
  const tile = getTile(map, pos.x, pos.y);
  if (!tile) return -999;

  let score = tile.elev * 14;
  if (tile.type === 'canal') score -= 18;
  if (tile.type === 'olive') score += 8;

  for (const t of telegraphs) {
    if (Math.abs(pos.x - t.cx) <= t.radius && Math.abs(pos.y - t.cy) <= t.radius) score -= 32;
  }
  for (const u of units) {
    if (u.hp > 0 && u.team === 'player' && u.overwatch) {
      const ow = u.overwatch;
      if (Math.abs(pos.x - ow.cx) <= ow.radius && Math.abs(pos.y - ow.cy) <= ow.radius) score -= 22;
    }
  }

  const players = units.filter((u) => u.hp > 0 && u.team === 'player');
  if (players.length === 0) return score;

  let nearest = players[0];
  let bestDist = manhattan(pos.x, pos.y, nearest.x, nearest.y);
  for (const p of players) {
    const d = manhattan(pos.x, pos.y, p.x, p.y);
    if (d < bestDist) {
      bestDist = d;
      nearest = p;
    }
  }

  const evalCover = evaluateElevationAndCover(map, units, { x: nearest.x, y: nearest.y }, pos, 'ranged');
  if (evalCover.coverType === 'pillar') score += 16;
  else if (evalCover.coverType === 'parapet') score += 10;

  const ability = enemy.abilities[0];
  if (ability.kind === 'melee') score -= bestDist * 7;
  else score -= Math.abs(bestDist - Math.max(ability.minRange + 1, ability.maxRange - 1)) * 5;
  return score;
}

export function planEnemyTelegraph(map, units, enemy, fromPos) {
  const ability = enemy.abilities[0];
  if (!ability || !ability.telegraphMortar) return null;

  const players = units.filter((u) => u.hp > 0 && u.team === 'player');
  let bestTarget = null;
  let bestScore = -1;

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const dist = manhattan(fromPos.x, fromPos.y, x, y);
      if (dist < ability.minRange || dist > ability.maxRange) continue;
      const tile = getTile(map, x, y);
      if (!tile || tile.type === 'void' || tile.type === 'pillar') continue;

      let hits = 0;
      let friendlyHits = 0;
      for (const p of players) {
        if (Math.abs(p.x - x) <= 1 && Math.abs(p.y - y) <= 1) hits += p.x === x && p.y === y ? 2.2 : 1.4;
      }
      for (const u of units) {
        if (u.hp > 0 && u.team === 'enemy' && Math.abs(u.x - x) <= 1 && Math.abs(u.y - y) <= 1) friendlyHits += 1;
      }
      const total = hits * 20 - friendlyHits * 10;
      if (hits > 0 && total > bestScore) {
        bestScore = total;
        bestTarget = { x, y, score: total };
      }
    }
  }
  return bestTarget;
}

export function executeEnemyTurn(state, enemy, rng, callbacks = {}) {
  if (!enemy || enemy.hp <= 0 || enemy.statuses.stunned > 0) return { acted: false };
  const plan = chooseEnemyTacticalAction(state, enemy);
  if (!plan) return { acted: false };

  const pushLog = callbacks.pushLog || (() => {});
  const pushCallout = callbacks.pushCallout || (() => {});
  const onSound = callbacks.onSound || (() => {});

  if (plan.moveTo && (plan.moveTo.x !== enemy.x || plan.moveTo.y !== enemy.y)) {
    enemy.facing = plan.moveTo.x >= enemy.x ? 1 : -1;
    enemy.x = plan.moveTo.x;
    enemy.y = plan.moveTo.y;
    enemy.ap = Math.max(0, enemy.ap - 1);
    const tile = getTile(state.map, enemy.x, enemy.y);
    if (tile?.type === 'canal' || tile?.wet) enemy.statuses.soaked = Math.max(enemy.statuses.soaked, 2);
    onSound('step');
    triggerOverwatchIfEntered(state, enemy, pushLog, pushCallout, onSound);
  }

  if (enemy.hp > 0 && plan.attackTarget && enemy.ap > 0) {
    resolveCombatAction(state, enemy, plan.attackTarget, plan.ability, rng, callbacks);
  }
  enemy.ap = 0;
  return { acted: true, plan };
}
