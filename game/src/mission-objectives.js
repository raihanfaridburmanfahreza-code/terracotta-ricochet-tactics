/**
 * Varied campaign mission objectives (Eliminate, Detonate Sluices, Hold Bridge, 2-Phase Boss)
 * and Boss Phase-2 escalation transitions.
 */

export function evaluateMissionObjective(state) {
  const livingPlayers = state.units.filter((u) => u.team === 'player' && u.hp > 0);
  const livingEnemies = state.units.filter((u) => u.team === 'enemy' && u.hp > 0);

  if (livingPlayers.length === 0) {
    return { ended: true, outcome: 'defeat', stars: 0, survivors: 0, reason: 'Squad fallen' };
  }

  const obj = state.mapMeta.objectiveType || 'eliminate';
  let won = false;

  if (obj === 'eliminate' || obj === 'boss') {
    won = livingEnemies.length === 0;
  } else if (obj === 'detonate') {
    const amphoraLeft = countRemainingAmphorae(state.map);
    won = livingEnemies.length === 0 || amphoraLeft === 0;
  } else if (obj === 'hold_bridge') {
    won = livingEnemies.length === 0 || state.round >= 5;
  }

  if (!won) return { ended: false, outcome: null, stars: 0, survivors: livingPlayers.length };

  const survivors = livingPlayers.length;
  let stars = 1;
  if (survivors >= 3) stars = 2;
  if (survivors === 4 || (survivors >= 3 && state.stats.bankShots + state.stats.crossfires + state.stats.shoveSlams >= 2)) {
    stars = 3;
  }
  return { ended: true, outcome: 'victory', stars, survivors, reason: state.mapMeta.objective };
}

export function getObjectiveSummary(state) {
  const livingEnemies = state.units.filter((u) => u.team === 'enemy' && u.hp > 0);
  const totalEnemies = state.units.filter((u) => u.team === 'enemy').length;
  const obj = state.mapMeta.objectiveType || 'eliminate';

  if (obj === 'boss') {
    const boss = state.units.find((u) => u.isBoss);
    const phase = boss?.bossPhase || 1;
    return {
      label: boss && boss.hp > 0 ? `BOSS P${phase} · FOES` : 'FOES LEFT',
      value: `${livingEnemies.length}/${totalEnemies}`,
    };
  }
  if (obj === 'detonate') {
    const left = countRemainingAmphorae(state.map);
    return { label: `SLUICES ${left} · FOES`, value: `${livingEnemies.length}/${totalEnemies}` };
  }
  if (obj === 'hold_bridge') {
    return { label: `HOLD R${Math.min(5, state.round)}/5 · FOES`, value: `${livingEnemies.length}/${totalEnemies}` };
  }
  return { label: 'FOES LEFT', value: `${livingEnemies.length}/${totalEnemies}` };
}

export function applyBossPhaseTransition(state, pushLog, pushCallout, onSound) {
  const boss = state.units.find((u) => u.isBoss && u.hp > 0);
  if (!boss || boss.bossPhase >= 2) return false;
  if (boss.hp > Math.ceil(boss.maxHp * 0.55)) return false;

  boss.bossPhase = 2;
  boss.guarding = true;
  const target = state.units.find((u) => u.team === 'player' && u.hp > 0);
  if (target) {
    state.telegraphs.push({
      ownerId: boss.id,
      cx: target.x,
      cy: target.y,
      radius: 1,
      damage: 6,
    });
  }
  pushCallout(boss.x, boss.y, 'PHASE 2: ARCHON DECREE!', '#FF6E8A', 2.4, true);
  pushLog('Crimson Architect enters PHASE 2: Archon Decree — raises Guard & calls 3x3 Artillery!', 'enemy');
  if (onSound) onSound('telegraph');
  return true;
}

function countRemainingAmphorae(map) {
  let count = 0;
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (map.tiles[y][x]?.type === 'amphora') count++;
    }
  }
  return count;
}
