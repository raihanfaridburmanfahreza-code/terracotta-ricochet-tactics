/**
 * Three handcrafted Mediterranean isometric campaign maps whose distinct terrain
 * (canals, stepped kiln terraces, coastal Belvedere ramparts, oil amphorae) reshapes the plan.
 */

import { createUnitFromSpec } from './unit-classes.js';

export const CAMPAIGN_MAPS = [
  {
    id: 'sunlit-aqueduct',
    index: 0,
    name: 'Sunlit Aqueduct',
    subtitle: 'Canal Bridges & Marble Bank-Shot Arches',
    objective: 'Defeat all 4 Crimson Raiders defending the eastern aqueduct.',
    hint: 'Bounce Bank Shots off Fluted Pillars around cover, or shove foes into the Cobalt Canal!',
    palette: {
      skyTop: '#14294A',
      skyMid: '#214068',
      skyBottom: '#355475',
      sunGlow: 'rgba(255, 214, 138, 0.34)',
      archTint: 'rgba(255, 234, 194, 0.085)',
      stoneLight: '#F3E5C8',
      stoneDark: '#E6D3B0',
      terraceLight: '#EECCA0',
      terraceDark: '#DFB684',
      cliffLeft: '#C86B47',
      cliffRight: '#96492F',
      canalTop: '#1A76A8',
      canalDeep: '#104F78',
    },
    layout: [
      '....~S1111',
      '..o.~P1111',
      '....s1-111',
      '..=.~~=11.',
      '..s.~..#..',
      '.111.~*..o',
      '.111~..#..',
      '.11.~.....',
    ],
    initialTelegraphs: [{ ownerId: 'e_sapper_1', cx: 2, cy: 5, radius: 1, damage: 5 }],
    units: [
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 6, y: 4, facing: 1, speed: 10, guarding: true },
      { id: 'e_arbalest_1', name: 'Arbalest', unitClass: 'arbalest', x: 7, y: 2, facing: -1, hp: 9, marked: 1, speed: 9 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 0, y: 2, facing: 1, speed: 8 },
      { id: 'e_halberd_1', name: 'Halberdier', unitClass: 'halberdier', x: 8, y: 5, facing: -1, speed: 7 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 1, y: 4, facing: 1, speed: 6 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 8, y: 3, facing: -1, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 1, y: 6, facing: 1, speed: 4 },
      { id: 'e_halberd_2', name: 'Vanguard', unitClass: 'halberdier', x: 4, y: 6, facing: -1, soaked: 2, speed: 3 },
    ],
  },
  {
    id: 'kiln-amphitheater',
    index: 1,
    name: 'Kiln Amphitheater',
    subtitle: 'Stepped Terraces & Explosive Oil Amphorae',
    objective: 'Clear the 5 Crimson Defenders across the tiered kiln arena.',
    hint: 'Shove Halberdiers into Explosive Oil Amphorae (+4 AoE) or yank snipers off Tier +2!',
    palette: {
      skyTop: '#241B38',
      skyMid: '#482D49',
      skyBottom: '#693E4B',
      sunGlow: 'rgba(255, 174, 96, 0.36)',
      archTint: 'rgba(255, 204, 152, 0.08)',
      stoneLight: '#F2E0C2',
      stoneDark: '#E5CCA6',
      terraceLight: '#ECAA76',
      terraceDark: '#DD9561',
      cliffLeft: '#BD5638',
      cliffRight: '#893924',
      canalTop: '#207DA3',
      canalDeep: '#135473',
    },
    layout: [
      '111S222222',
      '1O.11S2_22',
      '1.#.*11Q22',
      's..~~.11A1',
      's..~~..111',
      '1.#..11P11',
      '11..*..#o1',
      '1111s....1',
    ],
    initialTelegraphs: [{ ownerId: 'e_sapper_1', cx: 3, cy: 4, radius: 1, damage: 5 }],
    units: [
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 6, y: 3, facing: 1, speed: 10 },
      { id: 'e_arbalest_1', name: 'Arbalest', unitClass: 'arbalest', x: 5, y: 0, facing: -1, marked: 1, speed: 9 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 2, y: 1, facing: 1, speed: 8 },
      { id: 'e_halberd_1', name: 'Halberdier', unitClass: 'halberdier', x: 7, y: 3, facing: -1, hp: 9, speed: 7 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 1, y: 5, facing: 1, speed: 6 },
      { id: 'e_halberd_2', name: 'Iron Guard', unitClass: 'halberdier', x: 5, y: 5, facing: -1, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 4, y: 1, facing: 1, speed: 4 },
      { id: 'e_arbalest_2', name: 'Marksman', unitClass: 'arbalest', x: 8, y: 6, facing: -1, speed: 3 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 9, y: 5, facing: -1, speed: 2 },
    ],
  },
  {
    id: 'cobalt-belvedere',
    index: 2,
    name: 'Cobalt Belvedere',
    subtitle: 'Cliffside Aqueduct — The Crimson Architect',
    objective: 'Defeat The Crimson Architect and their Belvedere Guard.',
    hint: 'Chain Cobalt Arc across soaked guards in the canal and flank the Architect on Tier +2!',
    palette: {
      skyTop: '#0F1C36',
      skyMid: '#1C3658',
      skyBottom: '#2F4D6C',
      sunGlow: 'rgba(130, 214, 255, 0.28)',
      archTint: 'rgba(190, 232, 255, 0.08)',
      stoneLight: '#ECE2CE',
      stoneDark: '#DFD2B8',
      terraceLight: '#E8BC90',
      terraceDark: '#D7A373',
      cliffLeft: '#B3573E',
      cliffRight: '#7E3727',
      canalTop: '#1A79B0',
      canalDeep: '#104970',
    },
    layout: [
      '...~111S22',
      '.o.~1P1S2Q',
      '...s1-1122',
      '...~1A1_22',
      '...~111_22',
      '...s1-1122',
      '.o.~1P1S2Q',
      '...~111S22',
    ],
    initialTelegraphs: [],
    units: [
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 4, y: 1, facing: 1, speed: 10, guarding: true },
      { id: 'e_arbalest_1', name: 'Tower Bolt', unitClass: 'arbalest', x: 6, y: 0, facing: -1, speed: 9 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 0, y: 4, facing: 1, speed: 8 },
      { id: 'e_boss', name: 'Architect', unitClass: 'architect', x: 8, y: 3, facing: -1, speed: 7 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 1, y: 6, facing: 1, speed: 6 },
      { id: 'e_halberd_1', name: 'Royal Guard', unitClass: 'halberdier', x: 3, y: 3, facing: -1, hp: 9, soaked: 2, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 2, y: 6, facing: 1, speed: 4 },
      { id: 'e_halberd_2', name: 'Iron Guard', unitClass: 'halberdier', x: 3, y: 5, facing: -1, hp: 7, soaked: 2, speed: 3 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 7, y: 6, facing: -1, speed: 2 },
    ],
  },
];

export function createBattleMap(mapIndex = 0) {
  const def = CAMPAIGN_MAPS[mapIndex % CAMPAIGN_MAPS.length];
  const parsed = parseMapLayout(def.layout);
  return {
    meta: def,
    map: {
      id: def.id,
      name: def.name,
      subtitle: def.subtitle,
      palette: def.palette,
      width: parsed.width,
      height: parsed.height,
      tiles: parsed.tiles,
    },
    units: def.units.map((spec) => createUnitFromSpec(spec)),
    initialTelegraphs: (def.initialTelegraphs || []).map((t) => ({ ...t })),
  };
}

export function getTileTerrainRule(tile) {
  if (!tile) return null;
  const rules = {
    stone: {
      name: 'Travertine Flagstone',
      effect: tile.wet ? 'Wet Stone — conducts Cobalt Arc (+10% Ranged Hit)' : 'Open courtyard stone · Move 1',
    },
    terrace: {
      name: `Terracotta Terrace (Tier +${tile.elev})`,
      effect: `High Ground +${tile.elev} · +15% Hit, +2 Dmg & +1 Range vs lower tiles`,
    },
    stairs: {
      name: 'Stepped Limestone Stairs',
      effect: 'Smooth climb between elevations · Move 1',
    },
    canal: {
      name: 'Cobalt Aqueduct Canal',
      effect: 'Move 2 · Applies SOAKED (conducts Cobalt Chain-Arc!)',
    },
    pillar: {
      name: 'Fluted Marble Pillar',
      effect: 'Blocks LOS · Full Cover (-40%) · BANK SHOT Ricochet Anchor!',
    },
    parapet: {
      name: 'Terracotta Parapet Wall',
      effect: 'Directional Half Cover (-20% Hit) · Reflective Bank Edge',
    },
    olive: {
      name: 'Sunlit Olive Grove',
      effect: 'Concealment (-25% Enemy Ranged Hit) · Move 1',
    },
    amphora: {
      name: 'Glazed Oil Amphora',
      effect: 'Shoot or Shove foes into it -> 3x3 OIL BLAST (+4 DMG)!',
    },
  };
  return rules[tile.type] || { name: 'Courtyard Stone', effect: 'Standard ground' };
}

export function checkVictoryOrDefeat(state) {
  const livingPlayers = state.units.filter((u) => u.team === 'player' && u.hp > 0);
  const livingEnemies = state.units.filter((u) => u.team === 'enemy' && u.hp > 0);

  if (livingEnemies.length === 0) {
    const survivors = livingPlayers.length;
    let stars = 1;
    if (survivors >= 3 && state.round <= 8) stars = 2;
    if (survivors === 4 && state.round <= 6) stars = 3;
    if (state.stats.bankShots + state.stats.crossfires + state.stats.shoveSlams >= 2 && survivors >= 3) {
      stars = Math.max(stars, 3);
    }
    return { ended: true, outcome: 'victory', stars, survivors };
  }
  if (livingPlayers.length === 0) return { ended: true, outcome: 'defeat', stars: 0, survivors: 0 };
  return { ended: false, outcome: null, stars: 0, survivors: livingPlayers.length };
}

function parseMapLayout(rows) {
  const height = rows.length;
  const width = rows[0].length;
  const tiles = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) row.push(decodeTileChar(rows[y][x], x, y));
    tiles.push(row);
  }
  return { width, height, tiles };
}

function decodeTileChar(ch, x, y) {
  const legend = {
    '.': { type: 'stone', elev: 0 },
    '1': { type: 'terrace', elev: 1 },
    '2': { type: 'terrace', elev: 2 },
    's': { type: 'stairs', elev: 0 },
    'S': { type: 'stairs', elev: 1 },
    '~': { type: 'canal', elev: 0 },
    '#': { type: 'pillar', elev: 0 },
    'P': { type: 'pillar', elev: 1 },
    'Q': { type: 'pillar', elev: 2 },
    '=': { type: 'parapet', elev: 0 },
    '-': { type: 'parapet', elev: 1 },
    '_': { type: 'parapet', elev: 2 },
    'o': { type: 'olive', elev: 0 },
    'O': { type: 'olive', elev: 1 },
    '*': { type: 'amphora', elev: 0 },
    'A': { type: 'amphora', elev: 1 },
    'x': { type: 'void', elev: 0 },
  };
  const base = legend[ch] || { type: 'stone', elev: 0 };
  return { x, y, type: base.type, elev: base.elev, wet: base.type === 'canal', scorched: false };
}
