/**
 * Initiative turn order, action-point economy, move-undo stack, and round transitions.
 */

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
  if (!id) return null;
  return state.units.find((u) => u.id === id && u.hp > 0) || null;
}

export function beginUnitTurn(state, unit) {
  if (!unit || unit.hp <= 0) return { skipped: true, reason: 'defeated' };
  unit.ap = unit.maxAp;
  unit.hasAttacked = false;
  unit.hasMoved = false;
  unit.overwatch = null;
  unit.guarding = false;
  state.moveHistory = [];

  if (unit.statuses.pinned > 0) unit.statuses.pinned -= 1;
  if (unit.statuses.marked > 0) unit.statuses.marked -= 1;
  if (unit.statuses.stunned > 0) {
    unit.statuses.stunned = 0;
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
      if (u.hp > 0) {
        u.crossfireReady = true;
        if (u.statuses.soaked > 0) {
          const tile = state.map.tiles[u.y]?.[u.x];
          if (tile && tile.type !== 'canal') u.statuses.soaked -= 1;
        }
      }
    }
    state.turnOrder = buildTurnOrder(state.units);
    nextIdx = 0;
  }

  state.turnIndex = nextIdx;
  return { nextUnit: getActiveUnit(state), newRound };
}
