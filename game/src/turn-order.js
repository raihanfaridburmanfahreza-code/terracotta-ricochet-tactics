/**
 * Interleaved initiative turn order, action-point economy, move-undo stack,
 * and clean round transitions with status & Crossfire refresh.
 */

import { tickUnitStatuses } from './status-effects.js';

export function buildTurnOrder(units) {
  return units
    .filter((u) => u.hp > 0)
    .slice()
    .sort((a, b) => {
      if (b.speed !== a.speed) return b.speed - a.speed;
      if (a.team !== b.team) return a.team === 'player' ? -1 : 1;
      return a.id.localeCompare(b.id);
    })
    .map((u) => u.id);
}

export function getActiveUnit(state) {
  const id = state.turnOrder[state.turnIndex];
  return id ? state.units.find((u) => u.id === id && u.hp > 0) || null : null;
}

export function beginUnitTurn(state, unit) {
  if (!unit || unit.hp <= 0) return { skipped: true, reason: 'defeated' };
  unit.ap = unit.maxAp;
  unit.hasAttacked = false;
  unit.hasMoved = false;
  unit.overwatch = null;
  unit.guarding = false;
  state.moveHistory = [];

  const tile = state.map.tiles[unit.y]?.[unit.x];
  const tick = tickUnitStatuses(unit, tile);
  if (tick.stunned) {
    unit.ap = 0;
    return { skipped: true, reason: 'stunned' };
  }
  return { skipped: false, reason: null };
}

export function spendActionPoints(unit, cost) {
  unit.ap = Math.max(0, unit.ap - cost);
  return unit.ap;
}

export function recordMoveSnapshot(state, unit) {
  state.moveHistory.push({
    unitId: unit.id,
    x: unit.x,
    y: unit.y,
    facing: unit.facing,
    ap: unit.ap,
    hasMoved: unit.hasMoved,
    soaked: unit.statuses.soaked,
  });
}

export function undoLastMove(state) {
  const active = getActiveUnit(state);
  if (!active || active.team !== 'player' || active.hasAttacked) return false;
  const snap = state.moveHistory.pop();
  if (!snap || snap.unitId !== active.id) return false;
  active.x = snap.x;
  active.y = snap.y;
  active.facing = snap.facing;
  active.ap = snap.ap;
  active.hasMoved = snap.hasMoved;
  active.statuses.soaked = snap.soaked;
  state.activeAbilityIndex = 0;
  state.hoveredTile = null;
  state.forecast = null;
  return true;
}

export function advanceTurnOrder(state) {
  const living = new Set(state.units.filter((u) => u.hp > 0).map((u) => u.id));
  if (living.size === 0) return { nextUnit: null, newRound: false };

  let nextIdx = state.turnIndex + 1;
  let newRound = false;
  while (nextIdx < state.turnOrder.length && !living.has(state.turnOrder[nextIdx])) {
    nextIdx++;
  }

  if (nextIdx >= state.turnOrder.length) {
    newRound = true;
    state.round += 1;
    for (const u of state.units) {
      if (u.hp > 0) u.crossfireReady = true;
    }
    state.turnOrder = buildTurnOrder(state.units);
    nextIdx = 0;
  }

  state.turnIndex = nextIdx;
  return { nextUnit: getActiveUnit(state), newRound };
}
