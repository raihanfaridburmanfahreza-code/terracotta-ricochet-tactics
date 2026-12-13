/**
 * State-mutating combat resolution: executes Bank Shots, Shield Shoves, Oil Amphora blasts,
 * Cobalt Chain-Arcs, Crossfire follow-ups, Overwatch ambushes, and miss-reason feedback.
 */

import { getTile, getUnitAt } from './grid-rules.js';
import { explainMissOrGrazeReason, previewAttackForecast } from './combat-forecast.js';

export function resolveCombatAction(state, attacker, targetPos, ability, rng, callbacks = {}) {
  const forecast = previewAttackForecast(state.map, state.units, attacker, targetPos, ability);
  if (!forecast || !forecast.valid) return { ok: false };

  const pushLog = callbacks.pushLog || (() => {});
  const pushCallout = callbacks.pushCallout || (() => {});
  const onSound = callbacks.onSound || (() => {});

  attacker.facing = targetPos.x >= attacker.x ? 1 : -1;
  attacker.hasAttacked = true;
  attacker.ap = Math.max(0, attacker.ap - ability.apCost);
  state.moveHistory = [];

  if (forecast.mode === 'overwatch') {
    attacker.overwatch = { cx: targetPos.x, cy: targetPos.y, radius: 1, ability };
    attacker.ap = 0;
    pushCallout(attacker.x, attacker.y, 'OVERWATCH SET', '#FFD757', 1.3);
    pushLog(`${attacker.name} watches (${targetPos.x},${targetPos.y}) — auto-fires on move or shove.`, 'info');
    onSound('ui');
    return { ok: true, forecast, hit: true };
  }

  if (forecast.mode === 'ground_aoe') {
    if (ability.telegraphMortar) {
      state.telegraphs.push({ ownerId: attacker.id, cx: targetPos.x, cy: targetPos.y, radius: 1, damage: ability.damage });
      pushCallout(targetPos.x, targetPos.y, 'MORTAR LOCKED!', '#FF6464', 1.3);
      pushLog(`${attacker.name} telegraphs 3x3 Mortar at (${targetPos.x},${targetPos.y}) — detonates at round end!`, 'enemy');
      onSound('telegraph');
      return { ok: true, forecast, hit: true };
    }
    const soaked = executeTidalAmphora(state, targetPos.x, targetPos.y, ability);
    state.vfx.push({ kind: 'splash', from: { x: attacker.x, y: attacker.y }, to: targetPos, age: 0, duration: 0.65 });
    pushCallout(targetPos.x, targetPos.y, 'SPLASH! SOAKED', '#4CD8FF', 1.4);
    pushLog(`${attacker.name} lobs Tidal Amphora — ${soaked.length} foe(s) SOAKED for Cobalt Arc!`, 'combo');
    onSound('splash');
    return { ok: true, forecast, hit: true };
  }

  if (forecast.mode === 'amphora') {
    state.vfx.push({
      kind: forecast.isBankShot ? 'bank_shot' : 'shot',
      from: { x: attacker.x, y: attacker.y },
      bounce: forecast.bankShot?.bouncePos || null,
      to: targetPos,
      color: '#FFD757',
      age: 0,
      duration: 0.6,
    });
    onSound(forecast.isBankShot ? 'ricochet' : 'hit');
    detonateAmphoraAt(state, targetPos.x, targetPos.y, pushLog, pushCallout);
    return { ok: true, forecast, hit: true };
  }

  const target = forecast.target;
  const roll = Math.floor(rng() * 100) + 1;
  const hit = roll <= forecast.hitChance;

  if (!hit) {
    const missInfo = explainMissOrGrazeReason(roll, forecast.hitChance, forecast.modifiers);
    const sparkPos = forecast.evalInfo.coverSource || { x: target.x, y: target.y };
    state.vfx.push({ kind: 'miss_spark', from: { x: attacker.x, y: attacker.y }, to: sparkPos, age: 0, duration: 2.6 });
    pushCallout(target.x, target.y, missInfo.headline, '#FFD26A', 5.5, true);
    pushLog(`${attacker.name} -> ${target.name}: ${missInfo.detail}`, 'miss');
    if (target.team === 'player') state.stats.missesForced += 1;
    onSound('miss');
    return { ok: true, forecast, hit: false, missInfo };
  }

  if (forecast.isBankShot && forecast.bankShot) {
    executeBankShot(state, attacker, target, forecast.bankShot);
    state.vfx.push({
      kind: 'bank_shot',
      from: { x: attacker.x, y: attacker.y },
      bounce: forecast.bankShot.bouncePos,
      to: { x: target.x, y: target.y },
      color: '#FFD757',
      age: 0,
      duration: 0.78,
    });
    onSound('ricochet');
  } else {
    state.vfx.push({
      kind: ability.chainsSoaked ? 'lightning' : 'shot',
      from: { x: attacker.x, y: attacker.y },
      to: { x: target.x, y: target.y },
      color: ability.chainsSoaked ? '#52ECFF' : attacker.team === 'player' ? '#70C8FF' : '#FF6464',
      age: 0,
      duration: 0.6,
    });
    onSound(ability.chainsSoaked ? 'arc' : ability.shoveDist ? 'shove' : 'hit');
  }

  target.hp = Math.max(0, target.hp - forecast.baseDamage);
  target.anim.flash = 1;
  if (attacker.team === 'player') state.stats.damageDealt += forecast.baseDamage;

  if (ability.appliesPin) target.statuses.pinned = 2;
  if (ability.appliesMark) target.statuses.marked = 2;
  if (ability.grantsGuard) attacker.guarding = true;

  const hitTag = forecast.isBankShot ? `BANK -${forecast.baseDamage}!` : `-${forecast.baseDamage}`;
  pushCallout(target.x, target.y, target.hp <= 0 ? `${hitTag} KO!` : hitTag, forecast.isBankShot ? '#FFE066' : '#FFFFFF', 1.45);
  pushLog(
    `${attacker.name} ${forecast.isBankShot ? 'banks off stone into' : 'hits'} ${target.name} for ${forecast.baseDamage} DMG (${forecast.hitChance}% hit).`,
    forecast.isBankShot ? 'combo' : 'hit',
  );

  if (ability.swapsPosition && target.hp > 0) {
    executeGrappleSwap(state, attacker, target);
    pushCallout(target.x, target.y, 'PULLED & MARKED!', '#63F2A6', 1.35);
    pushLog(`${attacker.name} swaps with ${target.name}, exposing them to Crossfire!`, 'combo');
  }

  if (forecast.shoveInfo && target.hp > 0) {
    const shoveEvents = executeShieldShove(state, target, forecast.shoveInfo);
    if (forecast.shoveInfo.bonusDmg > 0) state.stats.shoveSlams += 1;
    for (const ev of shoveEvents) {
      if (ev.type === 'shove_bonus') {
        pushCallout(target.x, target.y, ev.label, '#FFB047', 1.6);
        pushLog(`${target.name} suffers ${ev.label}!`, 'combo');
      } else if (ev.type === 'collision') {
        pushCallout(ev.target.x, ev.target.y, ev.label, '#FFB047', 1.35);
      } else if (ev.type === 'detonate_amphora') {
        detonateAmphoraAt(state, ev.x, ev.y, pushLog, pushCallout);
      }
    }
    if (forecast.shoveInfo.moved && target.hp > 0) {
      triggerOverwatchIfEntered(state, target, pushLog, pushCallout, onSound);
    }
  }

  if (ability.chainsSoaked && forecast.chainTargets.length > 0) {
    const arcs = executeCobaltChainArc(state, forecast.chainTargets, ability.chainDamage);
    for (const arc of arcs) {
      state.vfx.push({
        kind: 'lightning',
        from: { x: arc.from.x, y: arc.from.y },
        to: { x: arc.to.x, y: arc.to.y },
        color: '#57EEFF',
        age: 0,
        duration: 0.72,
      });
      arc.to.anim.flash = 1;
      pushCallout(arc.to.x, arc.to.y, `CHAIN ARC -${arc.damage}!`, '#63F0FF', 1.5);
      pushLog(`Cobalt Arc chains from ${arc.from.name} -> ${arc.to.name} (-${arc.damage} DMG)!`, 'combo');
    }
  }

  if (target.hp > 0 && forecast.crossfireAllies.length > 0) {
    for (const ally of forecast.crossfireAllies) {
      if (target.hp <= 0) break;
      ally.crossfireReady = false;
      state.stats.crossfires += 1;
      state.stats.damageDealt += 2;
      target.hp = Math.max(0, target.hp - 2);
      target.anim.flash = 1;
      state.vfx.push({
        kind: 'crossfire',
        from: { x: ally.x, y: ally.y },
        to: { x: target.x, y: target.y },
        color: '#54F7DC',
        age: 0,
        duration: 0.72,
      });
      pushCallout(target.x, target.y, target.hp <= 0 ? 'CROSSFIRE -2 KO!' : 'CROSSFIRE -2!', '#5DF7DC', 1.45);
      pushLog(`${ally.name} joins CROSSFIRE on ${target.name} (+2 DMG${target.hp <= 0 ? ', KO!' : ''})!`, 'combo');
    }
  }

  return { ok: true, forecast, hit: true };
}

export function executeBankShot(state, attacker, target, bankShot) {
  state.stats.bankShots += 1;
  return { bouncedAt: bankShot.bouncePos, anchorTile: bankShot.anchorTile, attackerId: attacker.id, targetId: target.id };
}

export function executeShieldShove(state, target, shoveInfo) {
  if (!shoveInfo) return [];
  const events = [];
  if (shoveInfo.moved) {
    target.x = shoveInfo.toX;
    target.y = shoveInfo.toY;
  }
  if (shoveInfo.soaks) target.statuses.soaked = Math.max(target.statuses.soaked, 2);
  if (shoveInfo.stun) target.statuses.stunned = 1;
  if (shoveInfo.bonusDmg > 0) {
    target.hp = Math.max(0, target.hp - shoveInfo.bonusDmg);
    events.push({ type: 'shove_bonus', target, amount: shoveInfo.bonusDmg, label: shoveInfo.label });
  }
  if (shoveInfo.slamType === 'unit' && shoveInfo.collideUnit) {
    shoveInfo.collideUnit.hp = Math.max(0, shoveInfo.collideUnit.hp - 2);
    events.push({ type: 'collision', target: shoveInfo.collideUnit, amount: 2, label: 'COLLISION -2' });
  }
  if (shoveInfo.slamType === 'amphora') {
    events.push({ type: 'detonate_amphora', x: shoveInfo.toX, y: shoveInfo.toY });
  }
  return events;
}

export function executeCobaltChainArc(state, chainLinks, chainDamage) {
  const hits = [];
  for (const link of chainLinks) {
    link.to.hp = Math.max(0, link.to.hp - chainDamage);
    state.stats.combosTriggered += 1;
    hits.push({ from: link.from, to: link.to, damage: chainDamage });
  }
  return hits;
}

export function executeTidalAmphora(state, centerX, centerY, ability) {
  const affected = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tile = getTile(state.map, centerX + dx, centerY + dy);
      if (!tile || tile.type === 'void' || tile.type === 'pillar') continue;
      tile.wet = true;
      const u = getUnitAt(state.units, tile.x, tile.y);
      if (u && u.team === 'enemy') {
        u.statuses.soaked = 3;
        u.hp = Math.max(0, u.hp - ability.damage);
        affected.push(u);
      }
    }
  }
  return affected;
}

export function executeGrappleSwap(state, attacker, target) {
  const ax = attacker.x;
  const ay = attacker.y;
  attacker.x = target.x;
  attacker.y = target.y;
  target.x = ax;
  target.y = ay;
  target.statuses.marked = Math.max(target.statuses.marked, 2);
  const newTile = getTile(state.map, target.x, target.y);
  if (newTile?.type === 'canal') target.statuses.soaked = Math.max(target.statuses.soaked, 2);
  state.stats.combosTriggered += 1;
  return { pulledTo: { x: target.x, y: target.y } };
}

export function detonateAmphoraAt(state, x, y, pushLog, pushCallout) {
  const tile = getTile(state.map, x, y);
  if (!tile || tile.type !== 'amphora') return;
  tile.type = 'stone';
  tile.scorched = true;
  state.vfx.push({ kind: 'explosion', x, y, age: 0, duration: 0.72 });
  pushCallout(x, y, 'OIL BLAST! +4', '#FF9838', 1.5);

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const u = getUnitAt(state.units, x + dx, y + dy);
      if (!u) continue;
      u.hp = Math.max(0, u.hp - 4);
      u.anim.flash = 1;
      pushCallout(u.x, u.y, u.hp <= 0 ? '-4 KO!' : '-4 BLAST', '#FF6B3D', 1.3);
      pushLog(`Oil Amphora blasts ${u.name} for 4 DMG${u.hp <= 0 ? ' (KO!)' : ''}`, 'combo');
    }
  }
}

export function triggerOverwatchIfEntered(state, movedUnit, pushLog, pushCallout, onSound) {
  for (const watcher of state.units) {
    if (watcher.hp <= 0 || watcher.team === movedUnit.team || !watcher.overwatch) continue;
    const ow = watcher.overwatch;
    if (Math.abs(movedUnit.x - ow.cx) <= ow.radius && Math.abs(movedUnit.y - ow.cy) <= ow.radius) {
      watcher.overwatch = null;
      movedUnit.hp = Math.max(0, movedUnit.hp - ow.ability.damage);
      movedUnit.anim.flash = 1;
      state.stats.combosTriggered += 1;
      state.vfx.push({ kind: 'shot', from: { x: watcher.x, y: watcher.y }, to: { x: movedUnit.x, y: movedUnit.y }, color: '#FFD757', age: 0, duration: 0.65 });
      pushCallout(movedUnit.x, movedUnit.y, `OVERWATCH -${ow.ability.damage}!`, '#FFD757', 1.5);
      pushLog(`${watcher.name}'s Overwatch ambushes ${movedUnit.name} for ${ow.ability.damage} DMG!`, 'combo');
      if (onSound) onSound('ricochet');
      break;
    }
  }
}
