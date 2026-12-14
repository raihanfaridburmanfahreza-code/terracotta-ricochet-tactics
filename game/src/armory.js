/**
 * Twelve Mediterranean Armory Relics across 3 tactical schools (Ricochet, Assault, Bastion),
 * Sun-Gold economy earned from Bonus Contracts & victories, and live stat-delta previews.
 */

export const ARMORY_RELICS = [
  { id: 'solar_lens', name: 'Solar Mirror Lens', school: 'RICOCHET', cost: 80, icon: '⌖', delta: 'Bank +3→+5 DMG', desc: 'Polished bronze reflector adds +2 damage to all Bank Shots.' },
  { id: 'prism_compass', name: 'Prism Compass', school: 'RICOCHET', cost: 90, icon: '◈', delta: 'Mirror +15% Crit', desc: 'Bounces off Pillars & Mirror Pillars add +15% Hit & +1 Range.' },
  { id: 'tri_signet', name: 'Triad Signet', school: 'RICOCHET', cost: 85, icon: '⚔', delta: 'Crossfire +2→+3', desc: 'Synchronized ally Crossfire follow-ups deal +1 extra DMG.' },
  { id: 'hawk_fletching', name: 'Aqueduct Fletching', school: 'RICOCHET', cost: 100, icon: '➶', delta: 'Range +1 Tile', desc: 'Extends maximum reach of all ranged attacks by +1 tile.' },
  { id: 'ram_spurs', name: 'Siege Ram Spurs', school: 'ASSAULT', cost: 80, icon: '✸', delta: 'Shove +2 DMG', desc: 'Friendly-Fire Redirects, Wall Slams & Canal Dunks deal +2 DMG.' },
  { id: 'voltaic_coil', name: 'Voltaic Coil', school: 'ASSAULT', cost: 95, icon: '⚡', delta: 'Arc +4→+6 DMG', desc: 'Cobalt Chain-Arc deals +2 extra lightning damage per jump.' },
  { id: 'kiln_pitch', name: 'Volcanic Pitch', school: 'ASSAULT', cost: 75, icon: '◉', delta: 'Amphora +2 AoE', desc: 'Glazed Oil Amphora blasts deal +2 extra 3x3 explosive DMG.' },
  { id: 'archon_breaker', name: 'Archon Breaker', school: 'ASSAULT', cost: 110, icon: '♛', delta: 'Boss +2 DMG', desc: 'All guild strikes deal +2 bonus damage against Phased Bosses.' },
  { id: 'phalanx_greaves', name: 'Phalanx Greaves', school: 'BASTION', cost: 85, icon: '⛨', delta: 'Move +1 · HP +2', desc: 'Grants +1 tile movement and +2 Max HP to every deployed hero.' },
  { id: 'marble_aegis', name: 'Marble Aegis', school: 'BASTION', cost: 90, icon: '❖', delta: 'Cover -40→-50%', desc: 'Directional Parapet & Pillar cover grants an extra -10% Evade.' },
  { id: 'overwatch_glass', name: 'Sentinel Glass', school: 'BASTION', cost: 80, icon: '◎', delta: 'Overwatch +2 DMG', desc: 'Overwatch traps & reaction shots deal +2 bonus damage.' },
  { id: 'guild_banner', name: 'Guild Standard', school: 'BASTION', cost: 120, icon: '⚑', delta: 'HP +3 · +5% Hit', desc: 'Inspires all 4 heroes with +3 Max HP and +5% base accuracy.' },
];

export function toggleOrBuyRelic(campaign, relicId) {
  const relic = ARMORY_RELICS.find((r) => r.id === relicId);
  if (!relic) return { ok: false, reason: 'Unknown relic' };

  if (campaign.ownedRelics.includes(relicId)) {
    const idx = campaign.equippedRelics.indexOf(relicId);
    if (idx >= 0) {
      campaign.equippedRelics.splice(idx, 1);
      return { ok: true, action: 'unequipped', relic };
    }
    if (campaign.equippedRelics.length >= 4) campaign.equippedRelics.shift();
    campaign.equippedRelics.push(relicId);
    return { ok: true, action: 'equipped', relic };
  }

  if (campaign.gold < relic.cost) return { ok: false, reason: 'Not enough Sun-Gold' };
  campaign.gold -= relic.cost;
  campaign.ownedRelics.push(relicId);
  if (campaign.equippedRelics.length >= 4) campaign.equippedRelics.shift();
  campaign.equippedRelics.push(relicId);
  return { ok: true, action: 'bought', relic };
}

export function applyArmoryRelics(unit, equippedIds = []) {
  if (!unit || unit.team !== 'player' || !equippedIds.length) return;
  for (const id of equippedIds) {
    if (id === 'solar_lens') unit.bonusBankDmg += 2;
    if (id === 'prism_compass') {
      unit.bonusBankHit = (unit.bonusBankHit || 0) + 15;
      unit.bonusRange += 1;
    }
    if (id === 'tri_signet') unit.bonusCrossfireDmg += 1;
    if (id === 'hawk_fletching') unit.bonusRange += 1;
    if (id === 'ram_spurs') unit.bonusShoveDmg += 2;
    if (id === 'voltaic_coil') unit.bonusChainDmg += 2;
    if (id === 'kiln_pitch') unit.bonusAmphoraDmg = (unit.bonusAmphoraDmg || 0) + 2;
    if (id === 'archon_breaker') unit.bonusBossDmg = (unit.bonusBossDmg || 0) + 2;
    if (id === 'phalanx_greaves') {
      unit.moveRange += 1;
      unit.maxHp += 2;
      unit.hp += 2;
    }
    if (id === 'marble_aegis') unit.bonusCoverEvade += 10;
    if (id === 'overwatch_glass') unit.bonusOverwatchDmg = (unit.bonusOverwatchDmg || 0) + 2;
    if (id === 'guild_banner') {
      unit.maxHp += 3;
      unit.hp += 3;
      unit.bonusHit = (unit.bonusHit || 0) + 5;
    }
  }
}
