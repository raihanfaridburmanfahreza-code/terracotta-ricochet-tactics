/**
 * State-mutating combat resolution: Bank Shots, Shield Shoves (including Friendly-Fire
 * Redirects & Oil Amphora explosions), Phalanx Brace, Brass Pylon, Vault Roll,
 * Cobalt Chain-Arcs, Crossfire follow-ups, Boss Phase-2 transitions, and trauma feel.
 */

import { getTile, getUnitAt, manhattan } from './grid-rules.js';
import { applyStatusEffect } from './status-effects.js';
import { explainMissOrGrazeReason, previewAttackForecast } from './combat-forecast.js';
import { applyBossPhaseTransition } from './mission-objectives.js';

export function resolveCombatAction(state, attacker, targetPos, ability, rng, callbacks = {}) {
  const forecast = previewAttackForecast(state, attacker, targetPos, ability);
  if (!forecast || !forecast.valid) return { ok: false };

  const pushLog = callbacks.pushLog || (() => {});
  const pushCallout = callbacks.pushCallout || (() => {});
  const onSound = callbacks.onSound || (() => {});
  const addTrauma = callbacks.addTrauma || (() => {});

  attacker.facing = targetPos.x >= attacker.x ? 1 : -1;
  attacker.hasAttacked = true;
  attacker.ap = Math.max(0, attacker.ap - ability.apCost);
  state.moveHistory = [];

  if (forecast.mode === 'self_aura') {
    attacker.guarding = true;
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + (ability.healAmount || 3));
    if (ability.grantsEvade) applyStatusEffect(attacker, 'evasive', 2);
    for (const ally of state.units) {
      if (ally.hp > 0 && ally.team === attacker.team && manhattan(ally.x, ally.y, attacker.x, attacker.y) <= 1) {
        ally.guarding = true;
        if (ability.grantsEvade) applyStatusEffect(ally, 'evasive', 2);
      }
    }
    if (attacker.battleStats) attacker.battleStats.combos += 1;
    pushCallout(attacker.x, attacker.y, ability.grantsEvade ? 'REFRACT WARD · EVADE' : `PHALANX GUARD +${ability.healAmount} HP`, '#7CE8FF', 1.6);
    pushLog(`${attacker.name} activates ${ability.name} (+${ability.healAmount} HP, Guard aura).`, 'combo');
    onSound('ui');
    return { ok: true, forecast, hit: true };
  }

  if (forecast.mode === 'empty_tile') {
    if (ability.placesMirror) {
      const tile = getTile(state.map, targetPos.x, targetPos.y);
      if (tile) tile.type = 'mirror';
      if (attacker.battleStats) attacker.battleStats.combos += 1;
      state.stats.combosTriggered += 1;
      pushCallout(targetPos.x, targetPos.y, 'MIRROR PILLAR RAISED!', '#FFE866', 1.7);
      pushLog(`${attacker.name} deploys a Solar Mirror Pillar at (${targetPos.x},${targetPos.y}) for custom Bank Shots!`, 'combo');
      onSound('ricochet');
      return { ok: true, forecast, hit: true };
    }
    if (ability.placesAmphora) {
      const tile = getTile(state.map, targetPos.x, targetPos.y);
      if (tile) tile.type = 'amphora';
      if (attacker.battleStats) attacker.battleStats.combos += 1;
      state.stats.combosTriggered += 1;
      pushCallout(targetPos.x, targetPos.y, 'OIL AMPHORA PRIMED!', '#FFAE42', 1.7);
      pushLog(`${attacker.name} lobs a fresh Oil Amphora onto (${targetPos.x},${targetPos.y})!`, 'combo');
      onSound('shove');
      return { ok: true, forecast, hit: true };
    }
    if (ability.placesPylon) {
      const tile = getTile(state.map, targetPos.x, targetPos.y);
      if (tile) tile.type = 'pylon';
      if (attacker.battleStats) attacker.battleStats.combos += 1;
      pushCallout(targetPos.x, targetPos.y, 'BRASS PYLON DEPLOYED', '#FFD95C', 1.6);
      pushLog(`${attacker.name} drops a Conductive Brass Pylon at (${targetPos.x},${targetPos.y}).`, 'combo');
      onSound('ricochet');
      return { ok: true, forecast, hit: true };
    }
    if (ability.dashEvasive) {
      attacker.x = targetPos.x;
      attacker.y = targetPos.y;
      attacker.crossfireReady = true;
      applyStatusEffect(attacker, 'evasive', 2);
      pushCallout(attacker.x, attacker.y, 'VAULT ROLL · EVADE -25%', '#70F5AE', 1.5);
      pushLog(`${attacker.name} performs Vault Roll into flanking position (Evade -25%).`, 'combo');
      onSound('step');
      return { ok: true, forecast, hit: true };
    }
  }

  if (forecast.mode === 'overwatch') {
    attacker.overwatch = { cx: targetPos.x, cy: targetPos.y, radius: 1, ability };
    attacker.ap = 0;
    pushCallout(attacker.x, attacker.y, 'OVERWATCH ARC SET', '#FFD95C', 1.5);
    pushLog(`${attacker.name} watches (${targetPos.x},${targetPos.y}) — auto-fires on move or shove.`, 'info');
    onSound('ui');
    return { ok: true, forecast, hit: true };
  }

  if (forecast.mode === 'ground_aoe') {
    if (ability.telegraphMortar) {
      state.telegraphs.push({ ownerId: attacker.id, cx: targetPos.x, cy: targetPos.y, radius: 1, damage: ability.damage });
      pushCallout(targetPos.x, targetPos.y, 'MORTAR LOCKED!', '#FF6464', 1.5);
      pushLog(`${attacker.name} telegraphs 3x3 Mortar at (${targetPos.x},${targetPos.y}) — shove foes inside!`, 'enemy');
      onSound('telegraph');
      return { ok: true, forecast, hit: true };
    }
    const soaked = executeTidalAmphora(state, targetPos.x, targetPos.y, ability);
    state.vfx.push({ kind: 'splash', from: { x: attacker.x, y: attacker.y }, to: targetPos, age: 0, duration: 0.65 });
    pushCallout(targetPos.x, targetPos.y, 'SPLASH! SOAKED', '#4EE2FF', 1.6);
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
      color: '#FFD95C',
      age: 0,
      duration: 0.6,
    });
    onSound(forecast.isBankShot ? 'ricochet' : 'hit');
    addTrauma(0.55);
    detonateAmphoraAt(state, targetPos.x, targetPos.y, pushLog, pushCallout, attacker);
    return { ok: true, forecast, hit: true };
  }

  const target = forecast.target;
  const roll = Math.floor(rng() * 100) + 1;
  const hit = roll <= forecast.hitChance;

  if (!hit) {
    const missInfo = explainMissOrGrazeReason(roll, forecast.hitChance, forecast.modifiers);
    const sparkPos = forecast.evalInfo.coverSource || { x: target.x, y: target.y };
    state.vfx.push({ kind: 'miss_spark', from: { x: attacker.x, y: attacker.y }, to: sparkPos, age: 0, duration: 2.8 });
    pushCallout(target.x, target.y, missInfo.headline, '#FFD566', 6.5, true);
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
      color: '#FFD95C',
      age: 0,
      duration: 0.8,
    });
    onSound('ricochet');
    addTrauma(0.35);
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
    addTrauma(0.28);
  }

  const wasAlive = target.hp > 0;
  target.hp = Math.max(0, target.hp - forecast.baseDamage);
  target.anim.flash = 1;
  target.anim.squashY = 0.84;
  if (attacker.team === 'player') {
    state.stats.damageDealt += forecast.baseDamage;
    if (attacker.battleStats) {
      attacker.battleStats.damage += forecast.baseDamage;
      if (wasAlive && target.hp <= 0) attacker.battleStats.kills += 1;
      if (forecast.isBankShot) attacker.battleStats.combos += 1;
    }
  }

  if (ability.stripsGuard) target.guarding = false;
  if (ability.appliesPin) applyStatusEffect(target, 'pinned', 2);
  if (ability.appliesMark) applyStatusEffect(target, 'marked', 2);
  if (ability.grantsGuard) attacker.guarding = true;

  const hitTag = forecast.isBankShot ? `BANK -${forecast.baseDamage}!` : `-${forecast.baseDamage}`;
  pushCallout(target.x, target.y, target.hp <= 0 ? `${hitTag} KO!` : hitTag, forecast.isBankShot ? '#FFE066' : '#FFFFFF', 1.5);
  pushLog(
    `${attacker.name} ${forecast.isBankShot ? 'banks off stone into' : 'hits'} ${target.name} for ${forecast.baseDamage} DMG (${forecast.hitChance}% hit).`,
    forecast.isBankShot ? 'combo' : 'hit',
  );

  if (ability.swapsPosition && target.hp > 0) {
    executeGrappleSwap(state, attacker, target);
    pushCallout(target.x, target.y, 'PULLED & MARKED!', '#63F2A6', 1.4);
    pushLog(`${attacker.name} swaps with ${target.name}, exposing them to Crossfire!`, 'combo');
  }

  if (forecast.shoveInfo && target.hp > 0) {
    const preShoveAlive = target.hp > 0;
    const shoveEvents = executeShieldShove(state, target, forecast.shoveInfo);
    if (forecast.shoveInfo.bonusDmg > 0) {
      state.stats.shoveSlams += 1;
      if (attacker.battleStats) {
        attacker.battleStats.damage += forecast.shoveInfo.bonusDmg;
        attacker.battleStats.combos += 1;
        if (preShoveAlive && target.hp <= 0) attacker.battleStats.kills += 1;
      }
    }
    if (ability.splashShove) {
      for (const foe of state.units) {
        if (foe.hp > 0 && foe.team !== attacker.team && foe.id !== target.id && manhattan(foe.x, foe.y, target.x, target.y) <= 1) {
          foe.hp = Math.max(0, foe.hp - 2);
          foe.anim.flash = 1;
          if (attacker.battleStats) attacker.battleStats.damage += 2;
          pushCallout(foe.x, foe.y, 'SHOCKWAVE -2', '#FFAE42', 1.3);
        }
      }
    }
    for (const ev of shoveEvents) {
      if (ev.type === 'shove_bonus') {
        pushCallout(target.x, target.y, ev.label, '#FFB047', 1.8, ev.big);
        pushLog(`${target.name} suffers ${ev.label}!`, 'combo');
        addTrauma(0.45);
      } else if (ev.type === 'collision') {
        pushCallout(ev.target.x, ev.target.y, ev.label, '#FFB047', 1.4);
      } else if (ev.type === 'detonate_amphora') {
        addTrauma(0.65);
        detonateAmphoraAt(state, ev.x, ev.y, pushLog, pushCallout, attacker);
      }
    }
    if (forecast.shoveInfo.moved && target.hp > 0) {
      triggerOverwatchIfEntered(state, target, pushLog, pushCallout, onSound);
    }
  }

  if (ability.chainsSoaked && forecast.chainTargets.length > 0) {
    const arcs = executeCobaltChainArc(state, forecast.chainTargets, forecast.chainDmg);
    for (const arc of arcs) {
      state.vfx.push({ kind: 'lightning', from: { x: arc.from.x, y: arc.from.y }, to: { x: arc.to.x, y: arc.to.y }, color: '#57EEFF', age: 0, duration: 0.72 });
      arc.to.anim.flash = 1;
      pushCallout(arc.to.x, arc.to.y, `CHAIN ARC -${arc.damage}!`, '#63F0FF', 1.5);
      pushLog(`Cobalt Arc chains ${arc.from.name} -> ${arc.to.name} (-${arc.damage} DMG)!`, 'combo');
    }
  }

  if (target.hp > 0 && forecast.crossfireAllies.length > 0) {
    for (const ally of forecast.crossfireAllies) {
      if (target.hp <= 0) break;
      ally.crossfireReady = false;
      state.stats.crossfires += 1;
      state.stats.damageDealt += forecast.cfPerAlly;
      const cfPre = target.hp > 0;
      target.hp = Math.max(0, target.hp - forecast.cfPerAlly);
      if (ally.battleStats) {
        ally.battleStats.damage += forecast.cfPerAlly;
        ally.battleStats.combos += 1;
        if (cfPre && target.hp <= 0) ally.battleStats.kills += 1;
      }
      target.anim.flash = 1;
      state.vfx.push({ kind: 'crossfire', from: { x: ally.x, y: ally.y }, to: { x: target.x, y: target.y }, color: '#54F7DC', age: 0, duration: 0.72 });
      pushCallout(target.x, target.y, target.hp <= 0 ? `CROSSFIRE -${forecast.cfPerAlly} KO!` : `CROSSFIRE -${forecast.cfPerAlly}!`, '#5DF7DC', 1.45);
      pushLog(`${ally.name} joins CROSSFIRE on ${target.name} (+${forecast.cfPerAlly} DMG${target.hp <= 0 ? ', KO!' : ''})!`, 'combo');
    }
  }

  if (target.isBoss && target.hp > 0) {
    applyBossPhaseTransition(state, pushLog, pushCallout, onSound);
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
  if (shoveInfo.soaks) applyStatusEffect(target, 'soaked', 2);
  if (shoveInfo.stun) applyStatusEffect(target, 'stunned', 1);
  if (shoveInfo.bonusDmg > 0) {
    target.hp = Math.max(0, target.hp - shoveInfo.bonusDmg);
    if (shoveInfo.slamType === 'friendly_fire') state.stats.combosTriggered += 1;
    events.push({
      type: 'shove_bonus',
      target,
      amount: shoveInfo.bonusDmg,
      label: shoveInfo.label,
      big: shoveInfo.slamType === 'friendly_fire',
    });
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
        applyStatusEffect(u, 'soaked', 3);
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
  applyStatusEffect(target, 'marked', 2);
  if (getTile(state.map, target.x, target.y)?.type === 'canal') applyStatusEffect(target, 'soaked', 2);
  state.stats.combosTriggered += 1;
  return { pulledTo: { x: target.x, y: target.y } };
}

export function detonateAmphoraAt(state, x, y, pushLog, pushCallout, sourceUnit = null) {
  const tile = getTile(state.map, x, y);
  if (!tile || tile.type !== 'amphora') return;
  tile.type = 'stone';
  tile.scorched = true;
  state.stats.shoveSlams += 1;
  state.stats.combosTriggered += 1;
  if (sourceUnit?.battleStats) sourceUnit.battleStats.combos += 1;
  const blastDmg = 4 + (sourceUnit?.bonusAmphoraDmg || 0);
  state.vfx.push({ kind: 'explosion', x, y, age: 0, duration: 0.78 });
  pushCallout(x, y, `OIL BLAST! +${blastDmg}`, '#FF9838', 1.6);

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const u = getUnitAt(state.units, x + dx, y + dy);
      if (!u) continue;
      const pre = u.hp > 0;
      u.hp = Math.max(0, u.hp - blastDmg);
      state.stats.damageDealt += blastDmg;
      if (sourceUnit?.battleStats && u.team !== sourceUnit.team) {
        sourceUnit.battleStats.damage += blastDmg;
        if (pre && u.hp <= 0) sourceUnit.battleStats.kills += 1;
      }
      u.anim.flash = 1;
      pushCallout(u.x, u.y, u.hp <= 0 ? `-${blastDmg} KO!` : `-${blastDmg} BLAST`, '#FF6B3D', 1.35);
      pushLog(`Oil Amphora blasts ${u.name} for ${blastDmg} DMG${u.hp <= 0 ? ' (KO!)' : ''}`, 'combo');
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
      state.vfx.push({ kind: 'shot', from: { x: watcher.x, y: watcher.y }, to: { x: movedUnit.x, y: movedUnit.y }, color: '#FFD95C', age: 0, duration: 0.65 });
      pushCallout(movedUnit.x, movedUnit.y, `OVERWATCH -${ow.ability.damage}!`, '#FFD95C', 1.5);
      pushLog(`${watcher.name}'s Overwatch ambushes ${movedUnit.name} for ${ow.ability.damage} DMG!`, 'combo');
      if (onSound) onSound('ricochet');
      break;
    }
  }
}
