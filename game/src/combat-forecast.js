/**
 * Pure read-only combat forecasting: itemized hit-chance & damage math,
 * Friendly-Fire Shove redirection previews, Cobalt Chain-Arc detection,
 * and explicit miss-roll audit strings ("MISS! Rolled 76 > 60% · Pillar Cover -40%").
 */

import { getTile, getUnitAt, isTileWalkable, manhattan } from './grid-rules.js';
import { evaluateElevationAndCover, findRicochetBankShots, traceLineOfSight } from './cover-los.js';
import { findFriendlyFireRedirect } from './enemy-intent.js';

export function previewAttackForecast(state, attacker, targetPos, ability, fromPos = null) {
  const { map, units } = state;
  const origin = fromPos || { x: attacker.x, y: attacker.y };
  const originTile = getTile(map, origin.x, origin.y);
  const elevBonus = ability.kind === 'ranged' && (originTile?.elev ?? 0) >= 1 ? 1 : 0;
  const maxR = ability.maxRange + elevBonus + (attacker.bonusRange || 0);
  const dist = manhattan(origin.x, origin.y, targetPos.x, targetPos.y);
  if (dist < ability.minRange || dist > maxR) return null;

  if (ability.targetMode === 'self_aura') {
    return {
      valid: true,
      mode: 'self_aura',
      ability,
      origin,
      targetTile: origin,
      hitChance: 100,
      modifiers: [{ label: 'Phalanx Brace', delta: 100, kind: 'base' }],
      dmgFormula: `+${ability.healAmount} HP · Guard Aura`,
      totalDamage: 0,
    };
  }

  if (ability.targetMode === 'empty_tile') {
    const t = getTile(map, targetPos.x, targetPos.y);
    if (!isTileWalkable(t) || getUnitAt(units, targetPos.x, targetPos.y)) return null;
    const lbl = ability.placesMirror ? 'Deploy Mirror Pillar' : ability.placesAmphora ? 'Lob Oil Amphora' : ability.placesPylon ? 'Deploy Pylon' : 'Vault Leap';
    const desc = ability.placesMirror ? 'Custom Bank-Shot + Full Cover' : ability.placesAmphora ? '3x3 Explosive Oil Trap' : ability.placesPylon ? 'Ricochet + Arc Relay' : 'Evade -25% + Crossfire';
    return {
      valid: true,
      mode: 'empty_tile',
      ability,
      origin,
      targetTile: targetPos,
      hitChance: 100,
      modifiers: [{ label: lbl, delta: 100, kind: 'base' }],
      dmgFormula: desc,
      totalDamage: 0,
    };
  }

  if (ability.targetMode === 'ground_aoe' || ability.targetMode === 'overwatch') {
    return {
      valid: true,
      mode: ability.targetMode,
      ability,
      origin,
      targetTile: targetPos,
      hitChance: ability.baseHit,
      modifiers: [{ label: ability.targetMode === 'overwatch' ? 'Overwatch Ambush' : 'Lobbed 3x3 Splash', delta: ability.baseHit, kind: 'base' }],
      dmgFormula: ability.targetMode === 'overwatch' ? `${ability.damage} Auto-Fire` : `${ability.damage} Splash + SOAK`,
      totalDamage: ability.damage,
    };
  }

  const targetTile = getTile(map, targetPos.x, targetPos.y);
  if (targetTile?.type === 'amphora' && ability.targetMode === 'enemy_or_amphora') {
    const directLos = traceLineOfSight(map, origin.x, origin.y, targetPos.x, targetPos.y);
    const bankShot = ability.supportsRicochet ? findRicochetBankShots(map, units, origin, targetPos, maxR) : null;
    if (!directLos.clear && !bankShot) return null;
    return {
      valid: true,
      mode: 'amphora',
      ability,
      origin,
      targetTile: targetPos,
      hitChance: 100,
      modifiers: [{ label: 'Oil Amphora Detonation', delta: 100, kind: 'combo' }],
      dmgFormula: '4 Oil Blast (3x3 AoE)',
      totalDamage: 4,
      isBankShot: Boolean(bankShot && !directLos.clear),
      bankShot: !directLos.clear ? bankShot : null,
      isLethal: false,
    };
  }

  const target = getUnitAt(units, targetPos.x, targetPos.y);
  if (!target || target.team === attacker.team) return null;

  const directLos = traceLineOfSight(map, origin.x, origin.y, target.x, target.y);
  const directEval = evaluateElevationAndCover(map, units, origin, targetPos, ability.kind);
  const bankCandidate = ability.supportsRicochet
    ? findRicochetBankShots(map, units, origin, targetPos, maxR)
    : null;

  const useBankShot = Boolean(
    bankCandidate && (!directLos.clear || bankCandidate.bypassesCover || directEval.coverPenalty < 0),
  );
  if (!directLos.clear && !useBankShot) return null;

  const { hitChance, modifiers, evalInfo } = computeHitChanceBreakdown(
    map,
    units,
    attacker,
    target,
    ability,
    { fromPos: origin, bankShot: useBankShot ? bankCandidate : null },
  );

  let baseDamage = ability.damage;
  const formulaParts = [`${ability.damage} Base`];

  if (evalInfo.highGround) {
    baseDamage += 2;
    formulaParts.push('+2 High');
  }
  let bankBonusDmg = 0;
  if (useBankShot) {
    const mirrorExtra = bankCandidate?.anchorTile?.type === 'mirror' ? 1 : 0;
    bankBonusDmg = (ability.ricochetBonusDmg ?? 3) + (attacker.bonusBankDmg || 0) + mirrorExtra;
    baseDamage += bankBonusDmg;
    formulaParts.push(`+${bankBonusDmg} Bank`);
  } else if (evalInfo.flanked && ability.flankBonusDmg) {
    baseDamage += ability.flankBonusDmg;
    formulaParts.push(`+${ability.flankBonusDmg} Flank`);
  } else if (evalInfo.flanked && ability.kind === 'ranged') {
    baseDamage += 1;
    formulaParts.push('+1 Flank');
  }
  if (target.isBoss && attacker.bonusBossDmg) {
    baseDamage += attacker.bonusBossDmg;
    formulaParts.push(`+${attacker.bonusBossDmg} Boss`);
  }
  if (target.statuses.marked > 0) {
    baseDamage += 2;
    formulaParts.push('+2 Mark');
  }

  const crossfireAllies = detectCrossfireAllies(map, units, attacker, target);
  const cfPerAlly = 2 + (attacker.bonusCrossfireDmg || 0);
  const crossfireDamage = crossfireAllies.length * cfPerAlly;
  if (crossfireDamage > 0) formulaParts.push(`+${crossfireDamage} Crossfire`);

  const shoveInfo = ability.shoveDist > 0 ? previewShieldShove(state, attacker, origin, target) : null;
  const shoveDamage = shoveInfo?.bonusDmg ?? 0;
  if (shoveDamage > 0) formulaParts.push(`+${shoveDamage} ${shoveInfo.shortTag}`);

  const chainTargets = ability.chainsSoaked ? findCobaltChainTargets(map, units, target) : [];
  const chainDmg = (ability.chainDamage || 4) + (attacker.bonusChainDmg || 0);
  if (chainTargets.length > 0) formulaParts.push(`· +${chainDmg} Chain`);

  const totalDamage = baseDamage + crossfireDamage + shoveDamage;
  return {
    valid: true,
    mode: 'unit',
    ability,
    origin,
    target,
    targetTile: targetPos,
    hitChance,
    modifiers,
    evalInfo,
    isBankShot: useBankShot,
    bankBonusDmg,
    bankShot: useBankShot ? bankCandidate : null,
    directBlockedAt: useBankShot ? (directLos.blockedBy || directEval.coverSource || null) : null,
    crossfireAllies,
    crossfireDamage,
    cfPerAlly,
    shoveInfo,
    chainTargets,
    chainDmg,
    baseDamage,
    totalDamage,
    dmgFormula: formulaParts.join(' '),
    isLethal: target.hp <= totalDamage,
  };
}

export function computeHitChanceBreakdown(map, units, attacker, target, ability, opts = {}) {
  const attackerPos = opts.fromPos || { x: attacker.x, y: attacker.y };
  const targetPos = { x: target.x, y: target.y };
  const useBank = opts.bankShot || null;

  const evalInfo = evaluateElevationAndCover(
    map,
    units,
    attackerPos,
    targetPos,
    ability.kind,
    useBank ? useBank.approachTile : null,
  );

  const modifiers = [{ label: 'Base Aim', delta: ability.baseHit, kind: 'base' }];
  if (evalInfo.highGround) modifiers.push({ label: 'High Ground', delta: 15, kind: 'pos' });
  else if (evalInfo.uphill) modifiers.push({ label: 'Uphill Shot', delta: -15, kind: 'neg', cause: 'uphill' });

  if (useBank) modifiers.push({ label: 'Bank Ricochet', delta: ability.ricochetBonusHit ?? 25, kind: 'combo' });
  else if (evalInfo.flanked) modifiers.push({ label: 'Flank Exposed', delta: 20, kind: 'pos' });

  if (evalInfo.coverPenalty < 0) {
    const extraEvade = target.bonusCoverEvade ? -target.bonusCoverEvade : 0;
    modifiers.push({
      label: evalInfo.coverSource?.label || 'Cover',
      delta: evalInfo.coverPenalty + extraEvade,
      kind: 'neg',
      cause: evalInfo.coverType,
    });
  }
  if (evalInfo.concealed) modifiers.push({ label: 'Olive Concealment', delta: -25, kind: 'neg', cause: 'olive' });
  if (target.statuses.evasive > 0) modifiers.push({ label: 'Vault Evade', delta: -25, kind: 'neg', cause: 'evade' });
  if (target.guarding && evalInfo.coverType === 'none') {
    modifiers.push({ label: 'Phalanx Guard', delta: -20, kind: 'neg', cause: 'guard' });
  }
  if (target.statuses.marked > 0) modifiers.push({ label: 'Bulwark Mark', delta: 20, kind: 'combo' });
  if (target.statuses.soaked > 0 && ability.kind === 'ranged') modifiers.push({ label: 'Soaked Footing', delta: 10, kind: 'pos' });
  if (target.statuses.stunned > 0) modifiers.push({ label: 'Stunned Target', delta: 25, kind: 'pos' });

  const raw = modifiers.reduce((sum, m) => sum + m.delta, 0);
  return { hitChance: Math.max(15, Math.min(100, raw)), modifiers, evalInfo };
}

export function explainMissOrGrazeReason(roll, hitChance, modifiers) {
  const penalties = modifiers.filter((m) => m.delta < 0).sort((a, b) => a.delta - b.delta);
  if (penalties.length > 0) {
    const main = penalties[0];
    const reasonTag = `${main.label} ${main.delta}%`;
    return {
      headline: `MISS! Rolled ${roll} > ${hitChance}% · ${reasonTag}`,
      detail: `MISS! Rolled ${roll} > ${hitChance}% · ${main.label} (${main.delta}%)`,
      causeType: main.cause || 'cover',
    };
  }
  return {
    headline: `MISS! Rolled ${roll} > ${hitChance}% · Evaded`,
    detail: `MISS! Rolled ${roll} > ${hitChance}% · Target evaded shot`,
    causeType: 'evade',
  };
}

export function detectCrossfireAllies(map, units, attacker, target) {
  if (!attacker || !target || attacker.team !== 'player' || target.team !== 'enemy') return [];
  const assists = [];
  for (const ally of units) {
    if (ally.hp <= 0 || ally.team !== attacker.team || ally.id === attacker.id) continue;
    if (!ally.crossfireReady || ally.statuses.stunned > 0) continue;
    const dist = manhattan(ally.x, ally.y, target.x, target.y);
    if (dist < 1 || dist > ally.crossfireRange) continue;
    if (!traceLineOfSight(map, ally.x, ally.y, target.x, target.y).clear) continue;
    assists.push(ally);
    if (assists.length >= 2) break;
  }
  return assists;
}

export function previewShieldShove(state, attacker, attackerPos, target) {
  const { map, units } = state;
  const dx = Math.sign(target.x - attackerPos.x);
  const dy = Math.sign(target.y - attackerPos.y);
  if (dx === 0 && dy === 0) return null;

  const bonus = attacker.bonusShoveDmg || 0;
  const destX = target.x + dx;
  const destY = target.y + dy;
  const srcTile = getTile(map, target.x, target.y);
  const dstTile = getTile(map, destX, destY);

  if (!dstTile || dstTile.type === 'void') {
    return { moved: false, toX: target.x, toY: target.y, slamType: 'wall', bonusDmg: 3 + bonus, stun: true, shortTag: 'Slam', label: `WALL SLAM +${3 + bonus}` };
  }
  if (dstTile.type === 'amphora') {
    return { moved: true, toX: destX, toY: destY, slamType: 'amphora', bonusDmg: 4 + bonus, stun: false, shortTag: 'Blast', label: `SHOVE -> BLAST +${4 + bonus}` };
  }
  if (!isTileWalkable(dstTile) || dstTile.elev > (srcTile?.elev ?? 0)) {
    return { moved: false, toX: target.x, toY: target.y, slamType: 'wall', bonusDmg: 3 + bonus, stun: true, shortTag: 'Wall Slam', label: `WALL SLAM +${3 + bonus}` };
  }
  const blocker = getUnitAt(units, destX, destY, target.id);
  if (blocker) {
    return { moved: false, toX: target.x, toY: target.y, slamType: 'unit', collideUnit: blocker, bonusDmg: 2 + bonus, stun: false, shortTag: 'Collide', label: `COLLIDE +${2 + bonus}` };
  }

  // FRIENDLY-FIRE SHOVE CHECK: pushing enemy into another enemy's active Sniper or Mortar Intent!
  const ff = findFriendlyFireRedirect(state, target, destX, destY);
  if (ff) {
    const ffDmg = ff.damage + bonus;
    return {
      moved: true,
      toX: destX,
      toY: destY,
      slamType: 'friendly_fire',
      friendlyFire: ff,
      bonusDmg: ffDmg,
      soaks: dstTile.type === 'canal',
      stun: false,
      shortTag: 'Friendly Fire',
      label: `REDIRECTED! FRIENDLY FIRE +${ffDmg}`,
    };
  }

  if (dstTile.type === 'canal') {
    const dmg = ((srcTile?.elev ?? 0) > dstTile.elev ? 3 : 2) + bonus;
    return { moved: true, toX: destX, toY: destY, slamType: 'canal', bonusDmg: dmg, soaks: true, stun: false, shortTag: 'Canal', label: `CANAL DUNK +${dmg}` };
  }
  if ((srcTile?.elev ?? 0) > dstTile.elev) {
    return { moved: true, toX: destX, toY: destY, slamType: 'fall', bonusDmg: 3 + bonus, stun: false, shortTag: 'Drop', label: `TERRACE DROP +${3 + bonus}` };
  }
  return { moved: true, toX: destX, toY: destY, slamType: 'push', bonusDmg: 0, stun: false, shortTag: 'Shove', label: 'SHOVE 1 TILE' };
}

export function findCobaltChainTargets(map, units, primaryTarget) {
  if (!primaryTarget || primaryTarget.hp <= 0) return [];
  const pTile = getTile(map, primaryTarget.x, primaryTarget.y);
  const nearPylon = hasAdjacentPylon(map, primaryTarget.x, primaryTarget.y);
  if (!(primaryTarget.statuses.soaked > 0 || pTile?.type === 'canal' || pTile?.wet || nearPylon)) return [];

  const chained = [];
  const visited = new Set([primaryTarget.id]);
  const frontier = [primaryTarget];

  while (frontier.length > 0) {
    const cur = frontier.shift();
    for (const u of units) {
      if (u.hp <= 0 || u.team !== primaryTarget.team || visited.has(u.id)) continue;
      const ut = getTile(map, u.x, u.y);
      const isWet = u.statuses.soaked > 0 || ut?.type === 'canal' || ut?.wet || hasAdjacentPylon(map, u.x, u.y);
      if (!isWet) continue;
      if (manhattan(cur.x, cur.y, u.x, u.y) <= 3) {
        visited.add(u.id);
        chained.push({ from: cur, to: u });
        frontier.push(u);
      }
    }
  }
  return chained;
}

function hasAdjacentPylon(map, x, y) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (getTile(map, x + dx, y + dy)?.type === 'pylon') return true;
    }
  }
  return false;
}
