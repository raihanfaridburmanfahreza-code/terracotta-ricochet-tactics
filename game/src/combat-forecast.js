/**
 * Pure read-only combat forecasting: live damage math, hit-chance modifier breakdowns,
 * Crossfire assist detection, shove/chain previews, and explicit miss-reason explanations.
 */

import {
  evaluateElevationAndCover,
  findRicochetBankShots,
  getTile,
  getUnitAt,
  isTileWalkable,
  manhattan,
  traceLineOfSight,
} from './grid-rules.js';

export function previewAttackForecast(map, units, attacker, targetPos, ability, fromPos = null) {
  const origin = fromPos || { x: attacker.x, y: attacker.y };
  const originTile = getTile(map, origin.x, origin.y);
  const elevBonus = ability.kind === 'ranged' && (originTile?.elev ?? 0) >= 1 ? 1 : 0;
  const maxR = ability.maxRange + elevBonus;
  const dist = manhattan(origin.x, origin.y, targetPos.x, targetPos.y);
  if (dist < ability.minRange || dist > maxR) return null;

  if (ability.targetMode === 'ground_aoe') {
    const affected = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const u = getUnitAt(units, targetPos.x + dx, targetPos.y + dy);
        if (u && u.team !== attacker.team) affected.push(u);
      }
    }
    return {
      valid: true,
      mode: 'ground_aoe',
      ability,
      origin,
      targetTile: targetPos,
      hitChance: 100,
      modifiers: [{ label: 'Lobbed Splash', delta: 100, kind: 'base' }],
      dmgFormula: `${ability.damage} Splash + SOAK`,
      totalDamage: ability.damage,
      affectedUnits: affected,
      isLethal: affected.some((u) => u.hp <= ability.damage),
    };
  }

  if (ability.targetMode === 'overwatch') {
    return {
      valid: true,
      mode: 'overwatch',
      ability,
      origin,
      targetTile: targetPos,
      hitChance: ability.baseHit,
      modifiers: [{ label: 'Overwatch Ambush', delta: ability.baseHit, kind: 'base' }],
      dmgFormula: `${ability.damage} Auto-Fire`,
      totalDamage: ability.damage,
    };
  }

  const targetTile = getTile(map, targetPos.x, targetPos.y);
  if (targetTile?.type === 'amphora' && ability.targetMode === 'enemy_or_amphora') {
    const directLos = traceLineOfSight(map, origin.x, origin.y, targetPos.x, targetPos.y);
    const bankShot = ability.supportsRicochet ? findRicochetBankShots(map, units, origin, targetPos, maxR) : null;
    if (!directLos.clear && !bankShot) return null;
    const blastUnits = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const u = getUnitAt(units, targetPos.x + dx, targetPos.y + dy);
        if (u) blastUnits.push(u);
      }
    }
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
      affectedUnits: blastUnits,
      isBankShot: Boolean(bankShot && !directLos.clear),
      bankShot: !directLos.clear ? bankShot : null,
      isLethal: blastUnits.some((u) => u.team === 'enemy' && u.hp <= 4),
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
  if (useBankShot) {
    const bDmg = ability.ricochetBonusDmg ?? 3;
    baseDamage += bDmg;
    formulaParts.push(`+${bDmg} Bank`);
  } else if (evalInfo.flanked && ability.flankBonusDmg) {
    baseDamage += ability.flankBonusDmg;
    formulaParts.push(`+${ability.flankBonusDmg} Flank`);
  } else if (evalInfo.flanked && ability.kind === 'ranged') {
    baseDamage += 1;
    formulaParts.push('+1 Flank');
  }

  if (target.statuses.marked > 0) {
    baseDamage += 2;
    formulaParts.push('+2 Mark');
  }

  const crossfireAllies = detectCrossfireAllies(map, units, attacker, target);
  const crossfireDamage = crossfireAllies.length * 2;
  if (crossfireDamage > 0) formulaParts.push(`+${crossfireDamage} Crossfire`);

  const shoveInfo = ability.shoveDist > 0 ? previewShieldShove(map, units, origin, target) : null;
  const shoveDamage = shoveInfo?.bonusDmg ?? 0;
  if (shoveDamage > 0) formulaParts.push(`+${shoveDamage} ${shoveInfo.shortTag}`);

  const chainTargets = ability.chainsSoaked ? findCobaltChainTargets(map, units, target) : [];
  if (chainTargets.length > 0) formulaParts.push(`+${ability.chainDamage}x${chainTargets.length} Arc`);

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
    bankShot: useBankShot ? bankCandidate : null,
    directBlockedAt: useBankShot ? (directLos.blockedBy || directEval.coverSource || null) : null,
    crossfireAllies,
    crossfireDamage,
    shoveInfo,
    chainTargets,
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
    modifiers.push({
      label: evalInfo.coverSource?.label || 'Cover',
      delta: evalInfo.coverPenalty,
      kind: 'neg',
      cause: evalInfo.coverType,
    });
  }
  if (evalInfo.concealed) modifiers.push({ label: 'Olive Concealment', delta: -25, kind: 'neg', cause: 'olive' });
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
    const shortCause =
      main.cause === 'pillar'
        ? 'COVER -40%'
        : main.cause === 'parapet'
          ? 'COVER -20%'
          : main.cause === 'olive'
            ? 'CONCEALED -25%'
            : main.cause === 'uphill'
              ? 'UPHILL -15%'
              : `${main.label.toUpperCase()} ${main.delta}%`;
    return {
      headline: `MISS! ${shortCause}`,
      detail: `Roll ${roll} > ${hitChance}% · ${main.label} (${main.delta}%)`,
      causeType: main.cause || 'cover',
    };
  }
  return {
    headline: 'MISS! EVADED',
    detail: `Roll ${roll} > ${hitChance}% · Glancing deflection`,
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

export function previewShieldShove(map, units, attackerPos, target) {
  const dx = Math.sign(target.x - attackerPos.x);
  const dy = Math.sign(target.y - attackerPos.y);
  if (dx === 0 && dy === 0) return null;

  const destX = target.x + dx;
  const destY = target.y + dy;
  const srcTile = getTile(map, target.x, target.y);
  const dstTile = getTile(map, destX, destY);

  if (!dstTile || dstTile.type === 'void') {
    return { moved: false, toX: target.x, toY: target.y, slamType: 'wall', bonusDmg: 3, stun: true, shortTag: 'Slam', label: 'WALL SLAM +3' };
  }
  if (dstTile.type === 'amphora') {
    return { moved: true, toX: destX, toY: destY, slamType: 'amphora', bonusDmg: 4, stun: false, shortTag: 'Oil Blast', label: 'SHOVE -> BLAST +4' };
  }
  if (!isTileWalkable(dstTile) || dstTile.elev > (srcTile?.elev ?? 0)) {
    return { moved: false, toX: target.x, toY: target.y, slamType: 'wall', bonusDmg: 3, stun: true, shortTag: 'Wall Slam', label: 'WALL SLAM +3' };
  }
  const blocker = getUnitAt(units, destX, destY, target.id);
  if (blocker) {
    return { moved: false, toX: target.x, toY: target.y, slamType: 'unit', collideUnit: blocker, bonusDmg: 2, stun: false, shortTag: 'Collide', label: 'COLLIDE +2' };
  }
  if (dstTile.type === 'canal') {
    const dmg = (srcTile?.elev ?? 0) > dstTile.elev ? 3 : 2;
    return { moved: true, toX: destX, toY: destY, slamType: 'canal', bonusDmg: dmg, soaks: true, stun: false, shortTag: 'Canal', label: `CANAL DUNK +${dmg}` };
  }
  if ((srcTile?.elev ?? 0) > dstTile.elev) {
    return { moved: true, toX: destX, toY: destY, slamType: 'fall', bonusDmg: 3, stun: false, shortTag: 'Drop', label: 'TERRACE DROP +3' };
  }
  return { moved: true, toX: destX, toY: destY, slamType: 'push', bonusDmg: 0, stun: false, shortTag: 'Shove', label: 'SHOVE 1 TILE' };
}

export function findCobaltChainTargets(map, units, primaryTarget) {
  if (!primaryTarget || primaryTarget.hp <= 0) return [];
  const pTile = getTile(map, primaryTarget.x, primaryTarget.y);
  if (!(primaryTarget.statuses.soaked > 0 || pTile?.type === 'canal' || pTile?.wet)) return [];

  const chained = [];
  const visited = new Set([primaryTarget.id]);
  const frontier = [primaryTarget];

  while (frontier.length > 0) {
    const cur = frontier.shift();
    for (const u of units) {
      if (u.hp <= 0 || u.team !== primaryTarget.team || visited.has(u.id)) continue;
      const ut = getTile(map, u.x, u.y);
      if (!(u.statuses.soaked > 0 || ut?.type === 'canal' || ut?.wet)) continue;
      if (manhattan(cur.x, cur.y, u.x, u.y) <= 3) {
        visited.add(u.id);
        chained.push({ from: cur, to: u });
        frontier.push(u);
      }
    }
  }
  return chained;
}
