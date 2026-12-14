/**
 * Six playable Cobalt Guild hero classes (18 active abilities + 6 class passives,
 * including Mirror Oracle deploying custom Mirror Pillars & Siege Sapper deploying Oil Amphorae)
 * versus 4 standard Crimson enemies + 3 distinct Phased Bosses.
 */

import { applyArmoryRelics } from './armory.js';

export const PLAYER_CLASS_ROSTER = [
  { id: 'vanguard', heroName: 'Cael', badge: '⛨', accent: '#3B9AF0', summary: 'Tower shield shoves & Phalanx cover aura' },
  { id: 'slinger', heroName: 'Mireia', badge: '⌖', accent: '#E89B3C', summary: 'Pillar Bank-Shot specialist & Overwatch' },
  { id: 'artificer', heroName: 'Tarek', badge: '⚡', accent: '#28B8CC', summary: 'Wet-canal Chain-Arc lightning & Brass Pylon' },
  { id: 'vaulter', heroName: 'Nadia', badge: '⚔', accent: '#35BA7B', summary: 'High-ground Grapple Swap & Flank Lunge' },
  { id: 'mirror_oracle', heroName: 'Lyra', badge: '◈', accent: '#9B75F0', summary: 'Deploys custom Mirror Pillars anywhere on grid' },
  { id: 'siege_sapper', heroName: 'Dorian', badge: '✸', accent: '#E67A35', summary: 'Lobs explosive Oil Amphorae & Shockwave Ram' },
];

export const UNIT_CLASSES = {
  vanguard: {
    id: 'vanguard', role: 'Vanguard', team: 'player', silhouette: 'shield_pike',
    passive: { name: 'Phalanx Aura', desc: 'Adjacent allies gain Directional Half Cover (-20% Hit).' },
    maxHp: 16, moveRange: 4, speed: 10, maxAp: 2, canVault: false, crossfireRange: 4,
    abilities: [
      { id: 'shield_bash', name: 'Shield Shove', hotkey: '1', kind: 'melee', targetMode: 'enemy_or_amphora', minRange: 1, maxRange: 1, apCost: 1, damage: 5, baseHit: 95, shoveDist: 1, tag: 'SHOVE · FF/BLAST', desc: 'Strike & shove 1 tile into Sniper Intent (Friendly Fire), Amphora, Wall, or Canal.' },
      { id: 'bulwark_pin', name: 'Bulwark Pin', hotkey: '2', kind: 'melee', targetMode: 'enemy', minRange: 1, maxRange: 2, apCost: 1, damage: 3, baseHit: 95, appliesPin: true, appliesMark: true, grantsGuard: true, tag: 'PIN · MARK +20%', desc: 'Pin foe in place, Mark for +20% Hit & +2 Dmg, and raise Guard.' },
      { id: 'phalanx_brace', name: 'Phalanx Brace', hotkey: '3', kind: 'utility', targetMode: 'self_aura', minRange: 0, maxRange: 0, apCost: 1, damage: 0, baseHit: 100, healAmount: 3, grantsGuard: true, tag: 'GUARD · +3 HP', desc: 'Fortify self & adjacent allies with Guard and restore +3 HP.' },
    ],
  },
  slinger: {
    id: 'slinger', role: 'Slinger', team: 'player', silhouette: 'brim_carbine',
    passive: { name: 'Ricochet Mastery', desc: 'Bank Shots off Pillars & Mirrors bypass Full Cover (+3 DMG, +25% Hit).' },
    maxHp: 12, moveRange: 4, speed: 8, maxAp: 2, canVault: false, crossfireRange: 5,
    abilities: [
      { id: 'bank_shot', name: 'Bank Shot', hotkey: '1', kind: 'ranged', targetMode: 'enemy_or_amphora', minRange: 2, maxRange: 5, apCost: 1, damage: 5, baseHit: 80, supportsRicochet: true, ricochetBonusDmg: 3, ricochetBonusHit: 25, tag: 'RICOCHET +3 DMG', desc: 'Bounce off Fluted Pillars, Mirrors, or Parapets around cover for +3 Bank Dmg.' },
      { id: 'overwatch_arc', name: 'Overwatch Arc', hotkey: '2', kind: 'ranged', targetMode: 'overwatch', minRange: 2, maxRange: 5, apCost: 1, damage: 5, baseHit: 85, tag: 'TRAP · 5 DMG', desc: 'Guard a 3x3 lane. Auto-fires when enemies move or get SHOVED inside.' },
      { id: 'piercing_volley', name: 'Piercing Bolt', hotkey: '3', kind: 'ranged', targetMode: 'enemy_or_amphora', minRange: 2, maxRange: 5, apCost: 1, damage: 4, baseHit: 85, stripsGuard: true, appliesMark: true, tag: 'SHATTER · MARK', desc: 'Armor-piercing shot that strips Guard and Marks target for Crossfire.' },
    ],
  },
  artificer: {
    id: 'artificer', role: 'Volt-Artificer', team: 'player', silhouette: 'coil_staff',
    passive: { name: 'Arc Resonance', desc: 'Hitting Soaked foes chains +4 DMG across wet tiles & Brass Pylons.' },
    maxHp: 11, moveRange: 4, speed: 6, maxAp: 2, canVault: false, crossfireRange: 4,
    abilities: [
      { id: 'cobalt_arc', name: 'Cobalt Arc', hotkey: '1', kind: 'ranged', targetMode: 'enemy_or_amphora', minRange: 1, maxRange: 4, apCost: 1, damage: 4, baseHit: 85, chainsSoaked: true, chainDamage: 4, tag: 'CHAINS SOAKED', desc: 'Voltaic bolt chaining +4 Dmg across all Soaked foes and Brass Pylons.' },
      { id: 'tidal_amphora', name: 'Tidal Amphora', hotkey: '2', kind: 'ranged', targetMode: 'ground_aoe', minRange: 2, maxRange: 4, aoeRadius: 1, apCost: 1, damage: 2, baseHit: 100, appliesSoaked: true, lobbed: true, tag: '3x3 SOAK · LOB', desc: 'Lob water jar over walls; Soaks 3x3 foes to prime Cobalt Arc.' },
      { id: 'conductive_pylon', name: 'Brass Pylon', hotkey: '3', kind: 'utility', targetMode: 'empty_tile', minRange: 1, maxRange: 4, apCost: 1, damage: 0, baseHit: 100, placesPylon: true, tag: 'RICOCHET + ARC', desc: 'Drop a Brass Pylon serving as both Bank-Shot mirror and Arc relay.' },
    ],
  },
  vaulter: {
    id: 'vaulter', role: 'Vaulter', team: 'player', silhouette: 'hook_scarf',
    passive: { name: 'Acrobatics', desc: 'Leaps ±2 elevation terraces freely and ignores Canal move cost.' },
    maxHp: 13, moveRange: 5, speed: 4, maxAp: 2, canVault: true, crossfireRange: 3,
    abilities: [
      { id: 'flank_lunge', name: 'Flank Lunge', hotkey: '1', kind: 'melee', targetMode: 'enemy_or_amphora', minRange: 1, maxRange: 2, apCost: 1, damage: 5, baseHit: 90, flankBonusDmg: 3, tag: 'VAULT · FLANK +3', desc: 'Agile strike across terraces; +3 Dmg vs Flanked, Marked, or Soaked foes.' },
      { id: 'grapple_swap', name: 'Grapple Swap', hotkey: '2', kind: 'ranged', targetMode: 'enemy', minRange: 2, maxRange: 4, apCost: 1, damage: 2, baseHit: 95, swapsPosition: true, tag: 'SWAP · PULL DOWN', desc: 'Yank a high-ground sniper off Tier +2 and swap positions.' },
      { id: 'vault_roll', name: 'Vault Roll', hotkey: '3', kind: 'utility', targetMode: 'empty_tile', minRange: 1, maxRange: 3, apCost: 1, damage: 0, baseHit: 100, dashEvasive: true, tag: 'LEAP · EVADE -25%', desc: 'Tactical tumble granting Evade (-25% enemy Hit) & fresh Crossfire.' },
    ],
  },
  mirror_oracle: {
    id: 'mirror_oracle', role: 'Mirror Oracle', team: 'player', silhouette: 'mirror_prism',
    passive: { name: 'Prism Sight', desc: 'Deployable Mirror Pillars grant Full Cover (-40%) and +4 Bank Shot DMG.' },
    maxHp: 11, moveRange: 4, speed: 9, maxAp: 2, canVault: false, crossfireRange: 5,
    abilities: [
      { id: 'prism_beam', name: 'Prism Beam', hotkey: '1', kind: 'ranged', targetMode: 'enemy_or_amphora', minRange: 2, maxRange: 5, apCost: 1, damage: 4, baseHit: 85, supportsRicochet: true, ricochetBonusDmg: 4, ricochetBonusHit: 25, appliesMark: true, tag: 'RICOCHET +4 · MARK', desc: 'Solar beam that bounces off Mirror & Fluted Pillars for +4 DMG and Mark.' },
      { id: 'deploy_mirror', name: 'Mirror Pillar', hotkey: '2', kind: 'utility', targetMode: 'empty_tile', minRange: 1, maxRange: 4, apCost: 1, damage: 0, baseHit: 100, placesMirror: true, tag: 'DEPLOY MIRROR', desc: 'Raise a gleaming Mirror Pillar on any empty tile for custom Bank-Shot angles & Full Cover!' },
      { id: 'refract_barrier', name: 'Refract Ward', hotkey: '3', kind: 'utility', targetMode: 'self_aura', minRange: 0, maxRange: 0, apCost: 1, damage: 0, baseHit: 100, healAmount: 2, grantsGuard: true, grantsEvade: true, tag: 'GUARD · EVADE', desc: 'Bend light around adjacent allies, granting Guard, Evade (-25%), and +2 HP.' },
    ],
  },
  siege_sapper: {
    id: 'siege_sapper', role: 'Siege Sapper', team: 'player', silhouette: 'siege_ram',
    passive: { name: 'Powder Mastery', desc: 'Oil Amphora blasts deal +2 DMG and Shockwave Ram blasts adjacent foes.' },
    maxHp: 15, moveRange: 4, speed: 5, maxAp: 2, canVault: false, crossfireRange: 3,
    abilities: [
      { id: 'shockwave_ram', name: 'Shockwave Ram', hotkey: '1', kind: 'melee', targetMode: 'enemy_or_amphora', minRange: 1, maxRange: 2, apCost: 1, damage: 5, baseHit: 92, shoveDist: 1, splashShove: true, tag: 'SHOVE + SPLASH', desc: 'Piston strike that shoves foes into traps/sniper lanes and jars neighbors for 2 DMG.' },
      { id: 'deploy_amphora', name: 'Lob Oil Jar', hotkey: '2', kind: 'utility', targetMode: 'empty_tile', minRange: 1, maxRange: 4, apCost: 1, damage: 0, baseHit: 100, placesAmphora: true, tag: 'PLACE AMPHORA', desc: 'Toss a fresh Glazed Oil Amphora onto any tile to prime 3x3 blast chains!' },
      { id: 'incendiary_lob', name: 'Ember Canister', hotkey: '3', kind: 'ranged', targetMode: 'ground_aoe', minRange: 2, maxRange: 4, aoeRadius: 1, apCost: 1, damage: 3, baseHit: 100, lobbed: true, tag: '3x3 SCORCH · LOB', desc: 'Lob blazing kiln pitch over parapets for 3 guaranteed 3x3 damage.' },
    ],
  },
  halberdier: {
    id: 'halberdier', role: 'Crimson Halberdier', team: 'enemy', silhouette: 'horned_halberd',
    maxHp: 13, moveRange: 3, speed: 7, maxAp: 2, canVault: false, crossfireRange: 1,
    abilities: [{ id: 'halberd_strike', name: 'Halberd Cleave', hotkey: '1', kind: 'melee', targetMode: 'enemy', minRange: 1, maxRange: 1, apCost: 1, damage: 5, baseHit: 84, tag: 'HEAVY MELEE', desc: 'Armored polearm swing.' }],
  },
  spearman: {
    id: 'spearman', role: 'Iron Spearman', team: 'enemy', silhouette: 'iron_spear',
    maxHp: 11, moveRange: 3, speed: 3, maxAp: 2, canVault: false, crossfireRange: 2,
    abilities: [{ id: 'spear_thrust', name: 'Phalanx Thrust', hotkey: '1', kind: 'melee', targetMode: 'enemy', minRange: 1, maxRange: 2, apCost: 1, damage: 4, baseHit: 86, tag: 'REACH 2 SPEAR', desc: 'Two-tile reach spear jab.' }],
  },
  arbalest: {
    id: 'arbalest', role: 'Crimson Arbalest', team: 'enemy', silhouette: 'hooded_crossbow',
    maxHp: 9, moveRange: 3, speed: 9, maxAp: 2, canVault: false, crossfireRange: 4,
    abilities: [{ id: 'piercing_bolt', name: 'Arbalest Snipe', hotkey: '1', kind: 'ranged', targetMode: 'enemy', minRange: 2, maxRange: 5, apCost: 1, damage: 5, baseHit: 76, tag: 'INTENT SNIPE', desc: 'Projects visible crimson snipe lane onto the grid.' }],
  },
  sapper: {
    id: 'sapper', role: 'Scarlet Sapper', team: 'enemy', silhouette: 'mortar_pack',
    maxHp: 10, moveRange: 3, speed: 5, maxAp: 2, canVault: false, crossfireRange: 3,
    abilities: [{ id: 'mortar_lob', name: 'Telegraphed Mortar', hotkey: '1', kind: 'ranged', targetMode: 'ground_aoe', minRange: 2, maxRange: 5, aoeRadius: 1, apCost: 1, damage: 5, baseHit: 100, telegraphMortar: true, lobbed: true, tag: '3x3 MORTAR', desc: 'Marks a 3x3 blast zone that detonates at round end.' }],
  },
  warden: {
    id: 'warden', role: 'Aqueduct Warden', team: 'enemy', isBoss: true, silhouette: 'boss_warden',
    maxHp: 18, moveRange: 3, speed: 7, maxAp: 2, canVault: false, crossfireRange: 3,
    abilities: [{ id: 'warden_slam', name: 'Sluice Slam', hotkey: '1', kind: 'melee', targetMode: 'enemy', minRange: 1, maxRange: 2, apCost: 1, damage: 6, baseHit: 84, shoveDist: 1, tag: 'ACT I BOSS', desc: 'Phased Act I Boss; fortifies Guard & calls flood mortar at 55% HP.' }],
  },
  forgemaster: {
    id: 'forgemaster', role: 'Kiln Forgemaster', team: 'enemy', isBoss: true, silhouette: 'boss_forgemaster',
    maxHp: 20, moveRange: 3, speed: 7, maxAp: 2, canVault: false, crossfireRange: 3,
    abilities: [{ id: 'kiln_hammer', name: 'Molten Hammer', hotkey: '1', kind: 'melee', targetMode: 'enemy', minRange: 1, maxRange: 2, apCost: 1, damage: 6, baseHit: 84, shoveDist: 1, tag: 'ACT II BOSS', desc: 'Phased Act II Boss; triggers molten mortar barrage at 55% HP.' }],
  },
  architect: {
    id: 'architect', role: 'Crimson Architect', team: 'enemy', isBoss: true, silhouette: 'boss_glaive',
    maxHp: 22, moveRange: 4, speed: 7, maxAp: 2, canVault: false, crossfireRange: 4,
    abilities: [{ id: 'gilded_glaive', name: 'Archon Glaive', hotkey: '1', kind: 'melee', targetMode: 'enemy', minRange: 1, maxRange: 2, apCost: 1, damage: 6, baseHit: 84, shoveDist: 1, tag: '2-PHASE BOSS', desc: 'Final Boss; projects ARCHON NOVA 3x3 artillery & Phase 2 Decree.' }],
  },
};

export function createUnitFromSpec(spec, promotions = [], equippedRelics = []) {
  const cls = UNIT_CLASSES[spec.unitClass];
  const unit = {
    id: spec.id,
    name: spec.name,
    unitClass: spec.unitClass,
    role: cls.role,
    passive: cls.passive || null,
    team: cls.team,
    isBoss: Boolean(cls.isBoss),
    bossPhase: cls.isBoss ? 1 : 0,
    x: spec.x,
    y: spec.y,
    facing: spec.facing ?? (cls.team === 'player' ? 1 : -1),
    hp: spec.hp ?? cls.maxHp,
    maxHp: cls.maxHp,
    moveRange: cls.moveRange,
    speed: spec.speed ?? cls.speed,
    ap: cls.maxAp,
    maxAp: cls.maxAp,
    canVault: cls.canVault,
    crossfireRange: cls.crossfireRange,
    silhouette: cls.silhouette,
    abilities: cls.abilities,
    crossfireReady: true,
    hasAttacked: false,
    hasMoved: false,
    guarding: Boolean(spec.guarding),
    overwatch: null,
    bonusBankDmg: 0,
    bonusBankHit: 0,
    bonusShoveDmg: 0,
    bonusChainDmg: 0,
    bonusCrossfireDmg: 0,
    bonusRange: 0,
    bonusCoverEvade: 0,
    bonusAmphoraDmg: cls.id === 'siege_sapper' ? 2 : 0,
    bonusBossDmg: 0,
    bonusHit: 0,
    battleStats: { kills: 0, damage: 0, combos: 0 },
    statuses: {
      soaked: spec.soaked ?? 0,
      marked: spec.marked ?? 0,
      pinned: spec.pinned ?? 0,
      stunned: spec.stunned ?? 0,
      evasive: spec.evasive ?? 0,
    },
    anim: { renderX: spec.x, renderY: spec.y, hop: 0, flash: 0, squashY: 1 },
  };
  if (unit.team === 'player') {
    for (const promo of promotions) applySquadPromotion(unit, promo);
    applyArmoryRelics(unit, equippedRelics);
  }
  return unit;
}

export function applySquadPromotion(unit, promo) {
  if (!unit || unit.team !== 'player' || !promo) return;
  if (promo.effect === 'bank_dmg') unit.bonusBankDmg += 2;
  if (promo.effect === 'hp_move') {
    unit.maxHp += 3;
    unit.hp += 3;
    unit.moveRange += 1;
  }
  if (promo.effect === 'chain_range') {
    unit.bonusChainDmg += 2;
    unit.bonusRange += 1;
  }
  if (promo.effect === 'crossfire_dmg') unit.bonusCrossfireDmg += 1;
  if (promo.effect === 'shove_dmg') unit.bonusShoveDmg += 2;
  if (promo.effect === 'cover_evade') unit.bonusCoverEvade += 10;
}
