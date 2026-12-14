/**
 * Tactical status effect definitions, duration ticking, and clean badge formatting.
 */

export const STATUS_DEFS = {
  soaked: { id: 'soaked', short: 'SOAK', color: '#4EE2FF', desc: 'Conducts Cobalt Arc (+4 Chain DMG) & +10% Ranged Hit' },
  marked: { id: 'marked', short: 'MARK', color: '#FFD859', desc: '+20% Hit & +2 DMG from all incoming attacks' },
  pinned: { id: 'pinned', short: 'PIN', color: '#FFA04D', desc: 'Cannot move next turn' },
  stunned: { id: 'stunned', short: 'STUN', color: '#FFE970', desc: 'Loses next turn' },
  evasive: { id: 'evasive', short: 'EVADE', color: '#70F5AE', desc: '-25% Enemy Hit Chance until next turn' },
  guard: { id: 'guard', short: 'GUARD', color: '#80D8FF', desc: 'Phalanx Guard: -20% enemy hit & shields adjacent allies' },
};

export function applyStatusEffect(unit, statusId, turns = 2) {
  if (!unit || !unit.statuses) return;
  unit.statuses[statusId] = Math.max(unit.statuses[statusId] || 0, turns);
}

export function tickUnitStatuses(unit, tile) {
  if (unit.statuses.pinned > 0) unit.statuses.pinned -= 1;
  if (unit.statuses.marked > 0) unit.statuses.marked -= 1;
  if (unit.statuses.evasive > 0) unit.statuses.evasive -= 1;
  if (unit.statuses.soaked > 0 && tile && tile.type !== 'canal') {
    unit.statuses.soaked -= 1;
  }
  if (unit.statuses.stunned > 0) {
    unit.statuses.stunned = 0;
    return { stunned: true };
  }
  return { stunned: false };
}

export function hasStatus(unit, statusId) {
  return Boolean(unit?.statuses?.[statusId] > 0);
}

export function getUnitStatusBadges(unit) {
  const out = [];
  if (unit.statuses.soaked > 0) out.push(STATUS_DEFS.soaked);
  if (unit.statuses.marked > 0) out.push(STATUS_DEFS.marked);
  if (unit.statuses.pinned > 0) out.push(STATUS_DEFS.pinned);
  if (unit.statuses.stunned > 0) out.push(STATUS_DEFS.stunned);
  if (unit.statuses.evasive > 0) out.push(STATUS_DEFS.evasive);
  else if (unit.guarding) out.push(STATUS_DEFS.guard);
  return out.slice(0, 2);
}
