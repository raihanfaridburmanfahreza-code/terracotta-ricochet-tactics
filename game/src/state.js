/**
 * Central game state orchestration: movement, abilities, enemy intent projection,
 * threat-zone toggle, trauma screenshake & hitstop game feel, and campaign progression.
 */

import {
  advanceTurnOrder,
  beginUnitTurn,
  buildTurnOrder,
  getActiveUnit,
  recordMoveSnapshot,
  spendActionPoints,
  undoLastMove,
} from './turn-order.js';
import { computeAttackRange, computeReachableTiles, getTile, getUnitAt } from './grid-rules.js';
import { computeEnemyThreatTiles, planAllEnemyIntents } from './enemy-intent.js';
import { previewAttackForecast } from './combat-forecast.js';
import { resolveCombatAction, triggerOverwatchIfEntered } from './combat-resolver.js';
import { evaluateMissionObjective } from './mission-objectives.js';
import { buildSquadBattleReport, createCampaignProgress, getDraftOptionsForChapter, recordChapterVictory } from './campaign.js';
import { createBattleMap } from './maps.js';
import { executeEnemyTurn } from './enemy-ai.js';

export function createGameState(mapIndex = 0, seed = 1, existingCampaign = null) {
  const campaign = existingCampaign || createCampaignProgress();
  const { meta, map, units, initialTelegraphs } = createBattleMap(mapIndex, campaign.activePromotions, campaign);
  const rng = createSeededRng(seed + mapIndex * 97);

  const state = {
    seed,
    rng,
    campaign,
    mapIndex,
    mapMeta: meta,
    map,
    units,
    round: 1,
    turnOrder: buildTurnOrder(units),
    turnIndex: 0,
    activeAbilityIndex: 0,
    hoveredTile: null,
    moveRange: new Map(),
    attackRange: new Map(),
    enemyIntents: [],
    threatTiles: new Map(),
    showThreatZone: false,
    forecast: null,
    moveHistory: [],
    telegraphs: initialTelegraphs,
    vfx: [],
    callouts: [],
    combatLog: [],
    banner: { text: `CH.${meta.chapter} · ${meta.name.toUpperCase()}`, sub: meta.hint, timer: 2.2 },
    outcome: null,
    battleReport: null,
    draftOptions: [],
    showHelp: false,
    showChapterMenu: false,
    enemyTurnTimer: 0,
    camera: { x: 0, y: 0, zoom: 1, shakeX: 0, shakeY: 0 },
    trauma: 0,
    hitstopRemaining: 0,
    time: 0,
    lastLabelRects: [],
    stats: {
      damageDealt: 0,
      bankShots: 0,
      crossfires: 0,
      shoveSlams: 0,
      combosTriggered: 0,
      missesForced: 0,
    },
  };

  const first = getActiveUnit(state);
  if (first) beginUnitTurn(state, first);
  pushCombatLog(state, `${meta.act} Ch.${meta.chapter} ${meta.name}: ${meta.objective}`, 'info');
  planAllEnemyIntents(state);
  state.threatTiles = computeEnemyThreatTiles(state);
  recomputeActiveOverlays(state);
  return state;
}

export function moveSelectedUnit(state, destX, destY, onSound = null) {
  const active = getActiveUnit(state);
  if (!active || active.team !== 'player' || state.outcome) return false;
  const moveEntry = state.moveRange.get(`${destX},${destY}`);
  if (!moveEntry) return false;

  recordMoveSnapshot(state, active);
  active.facing = destX >= active.x ? 1 : -1;
  active.x = destX;
  active.y = destY;
  active.hasMoved = true;
  spendActionPoints(active, 1);

  const destTile = getTile(state.map, destX, destY);
  if (destTile?.type === 'canal' || destTile?.wet) {
    active.statuses.soaked = Math.max(active.statuses.soaked, 2);
    pushWorldCallout(state, destX, destY, 'SOAKED', '#4EE2FF', 1.2);
  }
  if (onSound) onSound('step', state.rng);

  triggerOverwatchIfEntered(
    state,
    active,
    (t, tone) => pushCombatLog(state, t, tone),
    (x, y, t, c, d, big) => pushWorldCallout(state, x, y, t, c, d, big),
    onSound,
  );

  planAllEnemyIntents(state);
  state.threatTiles = computeEnemyThreatTiles(state);
  checkAndHandleEnd(state, onSound);
  if (!state.outcome) {
    if (active.ap <= 0) endCurrentUnitTurn(state, onSound);
    else {
      state.hoveredTile = null;
      recomputeActiveOverlays(state);
    }
  }
  return true;
}

export function commitUnitAbility(state, targetX, targetY, onSound = null) {
  const active = getActiveUnit(state);
  if (!active || active.team !== 'player' || state.outcome) return false;
  const ability = active.abilities[state.activeAbilityIndex] || active.abilities[0];
  if (!ability || active.ap <= 0) return false;

  const result = resolveCombatAction(state, active, { x: targetX, y: targetY }, ability, state.rng, {
    pushLog: (t, tone) => pushCombatLog(state, t, tone),
    pushCallout: (x, y, t, c, d, big) => pushWorldCallout(state, x, y, t, c, d, big),
    onSound: (kind) => onSound && onSound(kind, state.rng),
    addTrauma: (amt) => addCameraTrauma(state, amt),
  });

  if (!result.ok) return false;
  state.forecast = null;
  planAllEnemyIntents(state);
  state.threatTiles = computeEnemyThreatTiles(state);
  checkAndHandleEnd(state, onSound);
  if (!state.outcome) {
    if (active.ap <= 0 || ability.kind !== 'utility') endCurrentUnitTurn(state, onSound);
    else recomputeActiveOverlays(state);
  }
  return true;
}

export function endCurrentUnitTurn(state, onSound = null) {
  if (state.outcome) return;
  const { nextUnit, newRound } = advanceTurnOrder(state);
  if (newRound) {
    resolvePendingTelegraphs(state, onSound);
    checkAndHandleEnd(state, onSound);
    if (state.outcome) return;
  }
  if (!nextUnit) return;

  const turnStatus = beginUnitTurn(state, nextUnit);
  if (turnStatus.skipped) {
    pushWorldCallout(state, nextUnit.x, nextUnit.y, 'STUNNED — TURN LOST', '#FFD95C', 1.4);
    pushCombatLog(state, `${nextUnit.name} is STUNNED and loses their turn!`, 'combo');
    endCurrentUnitTurn(state, onSound);
    return;
  }

  state.activeAbilityIndex = 0;
  state.hoveredTile = null;
  state.forecast = null;
  planAllEnemyIntents(state);
  state.threatTiles = computeEnemyThreatTiles(state);

  if (nextUnit.team === 'enemy') {
    state.enemyTurnTimer = 0.42;
    state.banner = { text: `CRIMSON TURN · ${nextUnit.name.toUpperCase()}`, sub: nextUnit.role, timer: 1.0 };
    state.moveRange = new Map();
    state.attackRange = new Map();
  } else {
    state.enemyTurnTimer = 0;
    const hasMiss = state.callouts.some((c) => c.text.startsWith('MISS'));
    state.banner = hasMiss
      ? null
      : { text: `${nextUnit.name.toUpperCase()} · ${nextUnit.role.toUpperCase()}`, sub: '[1-3] Skills · [T] Threat · [Z] Undo · [Space] End', timer: 1.2 };
    recomputeActiveOverlays(state);
  }
}

export function stepGameSimulation(state, dt, onSound = null) {
  if (state.hitstopRemaining > 0) {
    state.hitstopRemaining = Math.max(0, state.hitstopRemaining - dt);
  }
  const simDt = state.hitstopRemaining > 0 ? dt * 0.08 : dt;
  state.time += simDt;

  // Deterministic trauma^2 camera shake decay
  if (state.trauma > 0) {
    state.trauma = Math.max(0, state.trauma - 1.6 * dt);
    const s = state.trauma * state.trauma * 7;
    state.camera.shakeX = Math.sin(state.time * 48) * s;
    state.camera.shakeY = Math.cos(state.time * 57) * s * 0.6;
  } else {
    state.camera.shakeX = 0;
    state.camera.shakeY = 0;
  }

  if (state.banner && state.banner.timer > 0) state.banner.timer = Math.max(0, state.banner.timer - dt);

  for (const u of state.units) {
    const dx = u.x - u.anim.renderX;
    const dy = u.y - u.anim.renderY;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01) {
      const rate = Math.min(1, simDt * 14);
      u.anim.renderX += dx * rate;
      u.anim.renderY += dy * rate;
      u.anim.hop = Math.sin(Math.min(1, dist) * Math.PI) * 10;
    } else {
      u.anim.renderX = u.x;
      u.anim.renderY = u.y;
      u.anim.hop = 0;
    }
    if (u.anim.flash > 0) u.anim.flash = Math.max(0, u.anim.flash - dt * 3.4);
    if (u.anim.squashY < 1) u.anim.squashY = Math.min(1, u.anim.squashY + dt * 1.4);
  }

  for (let i = state.vfx.length - 1; i >= 0; i--) {
    state.vfx[i].age += dt;
    if (state.vfx[i].age >= state.vfx[i].duration) state.vfx.splice(i, 1);
  }
  for (let i = state.callouts.length - 1; i >= 0; i--) {
    const c = state.callouts[i];
    c.age += dt;
    c.dy -= dt * (c.big ? 6 : 18);
    if (c.age >= c.duration) state.callouts.splice(i, 1);
  }

  const active = getActiveUnit(state);
  if (!state.outcome && active && active.team === 'enemy') {
    state.enemyTurnTimer -= simDt;
    if (state.enemyTurnTimer <= 0) {
      executeEnemyTurn(state, active, state.rng, {
        pushLog: (t, tone) => pushCombatLog(state, t, tone),
        pushCallout: (x, y, t, c, d, big) => pushWorldCallout(state, x, y, t, c, d, big),
        onSound: (kind) => onSound && onSound(kind, state.rng),
        addTrauma: (amt) => addCameraTrauma(state, amt),
      });
      planAllEnemyIntents(state);
      state.threatTiles = computeEnemyThreatTiles(state);
      checkAndHandleEnd(state, onSound);
      if (!state.outcome) endCurrentUnitTurn(state, onSound);
    }
  }
}

export function recomputeActiveOverlays(state) {
  const active = getActiveUnit(state);
  state.moveRange = new Map();
  state.attackRange = new Map();
  if (!active || active.team !== 'player' || state.outcome) {
    state.forecast = null;
    return;
  }
  if (active.ap > 0 && !active.hasAttacked) {
    state.moveRange = computeReachableTiles(state.map, state.units, active);
  }
  const ability = active.abilities[state.activeAbilityIndex] || active.abilities[0];
  if (active.ap > 0 && ability) {
    state.attackRange = computeAttackRange(state.map, state.units, active, ability);
  }
  if (!state.hoveredTile) autoPreviewBestTarget(state);
  else updateHoverForecast(state);
}

export function autoPreviewBestTarget(state) {
  const active = getActiveUnit(state);
  if (!active || active.team !== 'player' || active.ap <= 0 || state.outcome) {
    state.forecast = null;
    return;
  }
  const ability = active.abilities[state.activeAbilityIndex] || active.abilities[0];
  if (!ability) return;

  let bestFc = null;
  let bestScore = -1;
  for (const u of state.units) {
    if (u.hp <= 0 || u.team === active.team) continue;
    const fc = previewAttackForecast(state, active, { x: u.x, y: u.y }, ability);
    if (!fc || !fc.valid) continue;
    const score =
      fc.totalDamage * 10 +
      (fc.isLethal ? 80 : 0) +
      (fc.isBankShot ? 60 : 0) +
      (fc.shoveInfo?.slamType === 'friendly_fire' ? 90 : 0) +
      (fc.shoveInfo?.bonusDmg ? 50 : 0) +
      (fc.chainTargets?.length ? 55 : 0) +
      (fc.crossfireAllies?.length ? 20 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestFc = fc;
    }
  }
  if (bestFc) {
    state.hoveredTile = { x: bestFc.targetTile.x, y: bestFc.targetTile.y };
    state.forecast = bestFc;
  } else {
    state.forecast = null;
  }
}

export function updateHoverForecast(state) {
  const active = getActiveUnit(state);
  if (!active || active.team !== 'player' || state.outcome) {
    state.forecast = null;
    return;
  }
  if (!state.hoveredTile) return;
  const ability = active.abilities[state.activeAbilityIndex] || active.abilities[0];
  if (!ability || active.ap <= 0) {
    state.forecast = null;
    return;
  }
  const fc = previewAttackForecast(state, active, state.hoveredTile, ability);
  state.forecast = fc && fc.valid ? fc : null;
}

export function selectAbility(state, index) {
  const active = getActiveUnit(state);
  if (!active || active.team !== 'player' || state.outcome) return;
  if (index >= 0 && index < active.abilities.length) {
    state.activeAbilityIndex = index;
    state.hoveredTile = null;
    recomputeActiveOverlays(state);
  }
}

export function toggleThreatZone(state) {
  state.showThreatZone = !state.showThreatZone;
  return state.showThreatZone;
}

export function triggerUndoMove(state, onSound = null) {
  if (state.campaign?.mode === 'ironman') return false;
  if (undoLastMove(state)) {
    if (onSound) onSound('ui', state.rng);
    planAllEnemyIntents(state);
    recomputeActiveOverlays(state);
    return true;
  }
  return false;
}

export function pushCombatLog(state, text, tone = 'info') {
  state.combatLog.unshift({ text, tone, round: state.round });
  if (state.combatLog.length > 6) state.combatLog.length = 6;
}

export function pushWorldCallout(state, x, y, text, color = '#FFFFFF', duration = 1.5, big = false) {
  state.callouts.push({ x, y, text, color, age: 0, duration, dy: 0, big });
}

export function addCameraTrauma(state, amount) {
  state.trauma = Math.min(1, state.trauma + amount);
  if (amount >= 0.45) state.hitstopRemaining = Math.max(state.hitstopRemaining, 0.065);
}

export function resolvePendingTelegraphs(state, onSound = null) {
  if (state.telegraphs.length === 0) return;
  const pending = state.telegraphs.splice(0, state.telegraphs.length);
  for (const t of pending) {
    state.vfx.push({ kind: 'explosion', x: t.cx, y: t.cy, age: 0, duration: 0.72 });
    addCameraTrauma(state, 0.55);
    if (onSound) onSound('shove', state.rng);
    for (let dy = -t.radius; dy <= t.radius; dy++) {
      for (let dx = -t.radius; dx <= t.radius; dx++) {
        const u = getUnitAt(state.units, t.cx + dx, t.cy + dy);
        if (!u) continue;
        u.hp = Math.max(0, u.hp - t.damage);
        u.anim.flash = 1;
        pushWorldCallout(state, u.x, u.y, u.hp <= 0 ? `MORTAR -${t.damage} KO!` : `MORTAR -${t.damage}!`, '#FF6B4A', 1.5);
        pushCombatLog(state, `Mortar shell strikes ${u.name} for ${t.damage} DMG!`, u.team === 'enemy' ? 'combo' : 'enemy');
      }
    }
  }
}

export function checkAndHandleEnd(state, onSound = null) {
  const verdict = evaluateMissionObjective(state);
  if (verdict.ended && !state.outcome) {
    state.outcome = verdict;
    state.moveRange = new Map();
    state.attackRange = new Map();
    state.forecast = null;
    state.battleReport = buildSquadBattleReport(state, verdict);
    if (verdict.outcome === 'victory') {
      recordChapterVictory(state.campaign, state.mapIndex, verdict.stars);
      state.draftOptions = getDraftOptionsForChapter(state.campaign, state.mapIndex);
    }
    if (onSound) onSound(verdict.outcome === 'victory' ? 'victory' : 'miss', state.rng);
  }
}

function createSeededRng(seed = 1) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
