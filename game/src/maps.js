/**
 * Twelve handcrafted campaign chapters across 3 Mediterranean Regions:
 * Act I Sunlit Aqueducts (Ch.1-4 + Boss), Act II Volcanic Kilns (Ch.5-8 + Boss),
 * Act III Archon Citadel (Ch.9-12 + 2-Phase Crimson Architect Boss).
 * Supports dynamic 4-of-6 squad loadout deployment and Bonus Contracts.
 */

import { PLAYER_CLASS_ROSTER, createUnitFromSpec } from './unit-classes.js';

const BIOMES = {
  daylight: {
    id: 'daylight', region: 'Sunlit Aqueducts',
    skyTop: '#3588CC', skyMid: '#76C1EB', skyBottom: '#D8F0FA',
    seaTop: '#1687B2', seaDeep: '#0D5E82', sunGlow: 'rgba(255, 246, 204, 0.60)', archTint: 'rgba(255, 244, 224, 0.30)',
    tier0Light: '#F8EED6', tier0Dark: '#ECE0C2', tier1Light: '#ECC685', tier1Dark: '#DFB572',
    tier2Light: '#D97B48', tier2Dark: '#C96B3B', cliffLeft: '#C46842', cliffRight: '#8E4328',
    canalTop: '#1C8AC0', canalDeep: '#105B86', torchGlow: false,
  },
  sunset: {
    id: 'sunset', region: 'Volcanic Kilns',
    skyTop: '#4A2044', skyMid: '#B84F3C', skyBottom: '#F5B567',
    seaTop: '#8C3E3A', seaDeep: '#4D1F2B', sunGlow: 'rgba(255, 212, 126, 0.58)', archTint: 'rgba(255, 214, 152, 0.24)',
    tier0Light: '#F4E2C4', tier0Dark: '#E6CFA9', tier1Light: '#E8A866', tier1Dark: '#DA9653',
    tier2Light: '#C95D38', tier2Dark: '#B34C2A', cliffLeft: '#B84D30', cliffRight: '#7A2D1C',
    canalTop: '#1F83A8', canalDeep: '#114F6B', torchGlow: true,
  },
  twilight: {
    id: 'twilight', region: 'Archon Citadel',
    skyTop: '#151B42', skyMid: '#372B66', skyBottom: '#7E4A73',
    seaTop: '#1A345C', seaDeep: '#0D1E3B', sunGlow: 'rgba(255, 174, 134, 0.34)', archTint: 'rgba(218, 200, 255, 0.16)',
    tier0Light: '#EFE5D0', tier0Dark: '#DFD2B6', tier1Light: '#E0B27C', tier1Dark: '#CF9C65',
    tier2Light: '#C66647', tier2Dark: '#AD5236', cliffLeft: '#A84E39', cliffRight: '#6E2E22',
    canalTop: '#1E82B8', canalDeep: '#104970', torchGlow: true,
  },
};

export const CAMPAIGN_MAPS = [
  // ================= ACT I: SUNLIT AQUEDUCTS (Ch.1-4) =================
  {
    id: 'sunlit-aqueduct', chapter: 1, act: 'ACT I', name: 'Sunlit Aqueduct',
    subtitle: 'Canal Crossing & Marble Bank-Shot Arches', objectiveType: 'eliminate',
    objective: 'Defeat all 4 Crimson Raiders.', contractLabel: 'Land 1+ Pillar Bank Shot (+50g)',
    hint: 'Bounce Bank Shots off Fluted Pillars around cover & watch crimson Enemy Intent arrows!',
    palette: BIOMES.daylight,
    layout: ['x...~S111x', '..o.~P1111', '....s1-111', '..=.~~=11.', '..s.~..#..', '.111.~*..o', '.111~..#..', 'x11.~....x'],
    initialTelegraphs: [{ ownerId: 'e_sapper_1', cx: 2, cy: 5, radius: 1, damage: 5 }],
    units: [
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 3, y: 2, facing: 1, speed: 10 },
      { id: 'e_arbalest_1', name: 'Arbalest', unitClass: 'arbalest', x: 7, y: 2, facing: -1, hp: 9, marked: 1, speed: 9 },
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 5, y: 4, facing: 1, speed: 8, guarding: true },
      { id: 'e_halberd_1', name: 'Halberdier', unitClass: 'halberdier', x: 7, y: 5, facing: -1, speed: 7 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 2, y: 4, facing: 1, speed: 6 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 9, y: 5, facing: -1, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 1, y: 6, facing: 1, speed: 4 },
      { id: 'e_spear_1', name: 'Spearman', unitClass: 'spearman', x: 4, y: 6, facing: -1, soaked: 2, speed: 3 },
    ],
  },
  {
    id: 'marble-cistern', chapter: 2, act: 'ACT I', name: 'Marble Cistern',
    subtitle: 'Sunken Reservoir & Oil Sluice Gates', objectiveType: 'detonate',
    objective: 'Detonate both Oil Sluice Amphorae or clear the cistern guards.', contractLabel: 'Detonate 2 Oil Amphorae (+50g)',
    hint: 'Trigger twin Oil Amphora sluices to blast the reservoir defenders!',
    palette: BIOMES.daylight,
    layout: ['x111..111x', '1P1.~~.1P1', '1.s~~~~s.1', '...~*.~*..', '...~~~~...', '1.s~==~s.1', '1o1....1o1', 'x11....11x'],
    initialTelegraphs: [],
    units: [
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 2, y: 3, facing: 1, speed: 10 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 4, y: 2, facing: 1, speed: 9 },
      { id: 'e_arbalest_1', name: 'Arbalest', unitClass: 'arbalest', x: 8, y: 1, facing: -1, speed: 8 },
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 2, y: 4, facing: 1, speed: 7 },
      { id: 'e_halberd_1', name: 'Halberdier', unitClass: 'halberdier', x: 5, y: 3, facing: -1, speed: 6 },
      { id: 'e_spear_1', name: 'Spearman', unitClass: 'spearman', x: 6, y: 4, facing: -1, hp: 4, soaked: 2, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 2, y: 6, facing: 1, speed: 4 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 8, y: 4, facing: -1, speed: 3 },
    ],
  },
  {
    id: 'cypress-viaduct', chapter: 3, act: 'ACT I', name: 'Cypress Viaduct',
    subtitle: 'Twin Marble Bridges & Olive Groves', objectiveType: 'hold_bridge',
    objective: 'Hold the Viaduct for 5 rounds or rout the raiders.', contractLabel: 'Force 1+ Cover Miss (+50g)',
    hint: 'Deploy Mirror Pillars or Olive Cover (-25%) to hold both spans!',
    palette: BIOMES.daylight,
    layout: ['x..~11111x', '..o~1P1-11', '...s1.1111', 'xx.~..*..x', 'xx.~..#..x', '...s1.1111', '..o~1P1-11', 'x..~11111x'],
    initialTelegraphs: [],
    units: [
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 4, y: 2, facing: 1, speed: 10, guarding: true },
      { id: 'e_arbalest_1', name: 'Arbalest', unitClass: 'arbalest', x: 8, y: 1, facing: -1, speed: 9 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 2, y: 2, facing: 1, speed: 8 },
      { id: 'e_halberd_1', name: 'Halberdier', unitClass: 'halberdier', x: 6, y: 2, facing: -1, speed: 7 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 2, y: 5, facing: 1, speed: 6 },
      { id: 'e_spear_1', name: 'Spearman', unitClass: 'spearman', x: 6, y: 5, facing: -1, soaked: 2, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 4, y: 5, facing: 1, speed: 4 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 8, y: 6, facing: -1, speed: 3 },
    ],
  },
  {
    id: 'sluice-bastion', chapter: 4, act: 'ACT I', name: 'Sluice Bastion', isBossChapter: true,
    subtitle: 'Act I Boss — The Aqueduct Warden', objectiveType: 'boss',
    objective: 'Defeat Boss Aqueduct Warden and the Sluice Guard.', contractLabel: 'Break Boss Guard via Bank Shot (+60g)',
    hint: 'Act I Boss! Flank around pillars and chain Cobalt Arc across the canal.',
    palette: BIOMES.daylight,
    layout: ['x..~11S22x', '.o.~1P12Q2', '...s1-1222', '...~1A1_22', '...~111_22', '...s1-1222', '.o.~1P12Q2', 'x..~11S22x'],
    initialTelegraphs: [{ ownerId: 'e_boss', cx: 4, cy: 3, radius: 1, damage: 5 }],
    units: [
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 2, y: 2, facing: 1, speed: 10 },
      { id: 'e_boss', name: 'Warden', unitClass: 'warden', x: 8, y: 3, facing: -1, speed: 9 },
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 4, y: 2, facing: 1, speed: 8, guarding: true },
      { id: 'e_halberd_1', name: 'Gate Guard', unitClass: 'halberdier', x: 6, y: 2, facing: -1, speed: 7 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 2, y: 5, facing: 1, speed: 6 },
      { id: 'e_spear_1', name: 'Sluice Spear', unitClass: 'spearman', x: 6, y: 5, facing: -1, soaked: 2, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 1, y: 6, facing: 1, speed: 4 },
      { id: 'e_arbalest_1', name: 'Tower Bolt', unitClass: 'arbalest', x: 8, y: 6, facing: -1, speed: 3 },
    ],
  },

  // ================= ACT II: VOLCANIC KILNS (Ch.5-8) =================
  {
    id: 'sunset-kiln', chapter: 5, act: 'ACT II', name: 'Sunset Kiln',
    subtitle: 'Friendly-Fire Shove & Stepped Kiln Terraces', objectiveType: 'detonate',
    objective: 'Shatter the Kiln Amphorae or rout the 5 Crimson Defenders.', contractLabel: 'Trigger Friendly-Fire Redirect (+60g)',
    hint: 'Shove Halberdier east into Sniper Intent for FRIENDLY FIRE +7!',
    palette: BIOMES.sunset,
    layout: ['x11S22221x', '1O.11S_221', '1.#.*1P1Q2', 's..~~11111', 's..~~.11A1', '1.#..111P1', '11..*..#o1', 'x111s...1x'],
    initialTelegraphs: [{ ownerId: 'e_sapper_1', cx: 3, cy: 4, radius: 1, damage: 5 }],
    units: [
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 5, y: 3, facing: 1, speed: 10 },
      { id: 'e_arbalest_1', name: 'Arbalest', unitClass: 'arbalest', x: 7, y: 1, facing: -1, speed: 9 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 2, y: 1, facing: 1, speed: 8 },
      { id: 'e_halberd_1', name: 'Halberdier', unitClass: 'halberdier', x: 6, y: 3, facing: -1, hp: 10, speed: 7 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 7, y: 5, facing: 1, speed: 6 },
      { id: 'e_spear_1', name: 'Spearman', unitClass: 'spearman', x: 5, y: 5, facing: -1, speed: 5 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 1, y: 5, facing: 1, speed: 4 },
      { id: 'e_arbalest_2', name: 'Marksman', unitClass: 'arbalest', x: 8, y: 6, facing: -1, speed: 3 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 9, y: 4, facing: -1, speed: 2 },
    ],
  },
  {
    id: 'olive-terrace', chapter: 6, act: 'ACT II', name: 'Olive Terrace',
    subtitle: 'Hillside Switchbacks & Concealed Groves', objectiveType: 'hold_bridge',
    objective: 'Hold the Olive Terrace for 5 rounds or defeat the ambush.', contractLabel: 'Swap Sniper off Tier +2 (+50g)',
    hint: 'Olive Groves grant -25% Concealment; Grapple Swap snipers off Tier +2!',
    palette: BIOMES.sunset,
    layout: ['xx..S11S22', 'x.o.1P12Q2', '..=.1112_2', '.o..s1A122', '...~s111S2', '..o~1-112x', '....~1o1xx', 'x...~...xx'],
    initialTelegraphs: [],
    units: [
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 3, y: 3, facing: 1, speed: 10 },
      { id: 'e_arbalest_1', name: 'Arbalest', unitClass: 'arbalest', x: 8, y: 1, facing: -1, speed: 9 },
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 4, y: 4, facing: 1, speed: 8, guarding: true },
      { id: 'e_halberd_1', name: 'Halberdier', unitClass: 'halberdier', x: 6, y: 3, facing: -1, speed: 7 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 2, y: 2, facing: 1, speed: 6 },
      { id: 'e_spear_1', name: 'Spearman', unitClass: 'spearman', x: 6, y: 5, facing: -1, speed: 5 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 2, y: 5, facing: 1, speed: 4 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 8, y: 4, facing: -1, speed: 3 },
    ],
  },
  {
    id: 'brazier-foundry', chapter: 7, act: 'ACT II', name: 'Brazier Foundry',
    subtitle: 'Smelter Channels & Chain Amphorae', objectiveType: 'detonate',
    objective: 'Ignite all Foundry Oil Amphorae or clear the garrison.', contractLabel: 'Chain 2+ Blasts (+50g)',
    hint: 'Shove foes into Foundry Amphorae or lob extra Oil Jars with Dorian!',
    palette: BIOMES.sunset,
    layout: ['x111..111x', '1P1.S11P11', '1.*111A1.1', '...~..~...', '...~*1~A..', '1.s1-11s.1', '1o11..11o1', 'x11....11x'],
    initialTelegraphs: [],
    units: [
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 3, y: 3, facing: 1, speed: 10 },
      { id: 'e_arbalest_1', name: 'Arbalest', unitClass: 'arbalest', x: 8, y: 1, facing: -1, speed: 9 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 2, y: 2, facing: 1, speed: 8 },
      { id: 'e_halberd_1', name: 'Halberdier', unitClass: 'halberdier', x: 5, y: 3, facing: -1, speed: 7 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 2, y: 5, facing: 1, speed: 6 },
      { id: 'e_spear_1', name: 'Spearman', unitClass: 'spearman', x: 6, y: 5, facing: -1, soaked: 2, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 1, y: 6, facing: 1, speed: 4 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 8, y: 5, facing: -1, speed: 3 },
    ],
  },
  {
    id: 'caldera-hearth', chapter: 8, act: 'ACT II', name: 'Caldera Hearth', isBossChapter: true,
    subtitle: 'Act II Boss — The Kiln Forgemaster', objectiveType: 'boss',
    objective: 'Defeat Boss Kiln Forgemaster and his Furnace Guard.', contractLabel: 'Detonate Kiln Oil on Boss (+60g)',
    hint: 'Act II Boss! Avoid Molten Mortar zones and shove guards into kiln jars.',
    palette: BIOMES.sunset,
    layout: ['x11S222S1x', '1P12Q22_21', '1.s22A2221', '..~111122.', '..~1A1122.', '1.s1-11221', '1o11P11Q21', 'x111..111x'],
    initialTelegraphs: [{ ownerId: 'e_boss', cx: 4, cy: 4, radius: 1, damage: 6 }],
    units: [
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 3, y: 3, facing: 1, speed: 10, guarding: true },
      { id: 'e_boss', name: 'Forgemaster', unitClass: 'forgemaster', x: 7, y: 3, facing: -1, speed: 9 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 1, y: 2, facing: 1, speed: 8 },
      { id: 'e_halberd_1', name: 'Kiln Guard', unitClass: 'halberdier', x: 5, y: 2, facing: -1, speed: 7 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 1, y: 5, facing: 1, speed: 6 },
      { id: 'e_spear_1', name: 'Ash Spear', unitClass: 'spearman', x: 5, y: 5, facing: -1, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 2, y: 6, facing: 1, speed: 4 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 8, y: 5, facing: -1, speed: 3 },
    ],
  },

  // ================= ACT III: ARCHON CITADEL (Ch.9-12) =================
  {
    id: 'twilight-belvedere', chapter: 9, act: 'ACT III', name: 'Twilight Belvedere',
    subtitle: 'Twin Viaducts Over the Sapphire Chasm', objectiveType: 'eliminate',
    objective: 'Break the twin marble bridges and clear all twilight guards.', contractLabel: 'Trigger 1+ Chasm Slam (+50g)',
    hint: 'Shove bridge defenders into the chasm edge for +3 Slam & STUN!',
    palette: BIOMES.twilight,
    layout: ['x..~111S2x', '..o~1P12Q2', '...s1-1222', 'xxx~xxx2_2', 'xxx~xxx2_2', '...s1-1222', '..o~1P12Q2', 'x..~111S2x'],
    initialTelegraphs: [],
    units: [
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 2, y: 2, facing: 1, speed: 10 },
      { id: 'e_arbalest_1', name: 'Tower Bolt', unitClass: 'arbalest', x: 8, y: 1, facing: -1, speed: 9 },
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 4, y: 2, facing: 1, speed: 8, guarding: true },
      { id: 'e_halberd_1', name: 'Royal Guard', unitClass: 'halberdier', x: 6, y: 2, facing: -1, speed: 7 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 2, y: 5, facing: 1, speed: 6 },
      { id: 'e_spear_1', name: 'Iron Guard', unitClass: 'spearman', x: 6, y: 5, facing: -1, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 1, y: 6, facing: 1, speed: 4 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 8, y: 6, facing: -1, speed: 3 },
    ],
  },
  {
    id: 'prism-colonnade', chapter: 10, act: 'ACT III', name: 'Prism Colonnade',
    subtitle: 'Hall of Reflective Marble & Mirror Pillars', objectiveType: 'eliminate',
    objective: 'Outflank the Citadel marksmen across the Hall of Mirrors.', contractLabel: 'Score 2+ Bank Shots (+60g)',
    hint: 'Use built-in Mirror Pillars (and Lyra) to bend shots around every wall!',
    palette: BIOMES.twilight,
    layout: ['x..~111S2x', '..M~1-12Q2', '...s1.1222', '...~1M1_22', '...~111_22', '...s1.1222', '..M~1-12Q2', 'x..~111S2x'],
    initialTelegraphs: [],
    units: [
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 1, y: 2, facing: 1, speed: 10 },
      { id: 'e_arbalest_1', name: 'Tower Bolt', unitClass: 'arbalest', x: 7, y: 1, facing: -1, speed: 9 },
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 4, y: 3, facing: 1, speed: 8, guarding: true },
      { id: 'e_halberd_1', name: 'Royal Guard', unitClass: 'halberdier', x: 6, y: 3, facing: -1, speed: 7 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 2, y: 5, facing: 1, speed: 6 },
      { id: 'e_spear_1', name: 'Iron Guard', unitClass: 'spearman', x: 6, y: 5, facing: -1, soaked: 2, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 1, y: 6, facing: 1, speed: 4 },
      { id: 'e_arbalest_2', name: 'Marksman', unitClass: 'arbalest', x: 8, y: 6, facing: -1, speed: 3 },
    ],
  },
  {
    id: 'obsidian-causeway', chapter: 11, act: 'ACT III', name: 'Obsidian Causeway',
    subtitle: 'Artillery Gauntlet Before the Inner Gate', objectiveType: 'hold_bridge',
    objective: 'Survive 5 rounds of Citadel barrage or eliminate the siege battery.', contractLabel: 'Zero Casualties Under Barrage (+60g)',
    hint: 'Use Phalanx Brace & Vault Roll to dodge multi-tile artillery zones!',
    palette: BIOMES.twilight,
    layout: ['x11~111S2x', '1P1~1-12Q2', '1..s1A1222', '...~111_22', '...~111_22', '1..s1A1222', '1P1~1-12Q2', 'x11~111S2x'],
    initialTelegraphs: [{ ownerId: 'e_sapper_1', cx: 5, cy: 3, radius: 1, damage: 5 }],
    units: [
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 4, y: 2, facing: 1, speed: 10, guarding: true },
      { id: 'e_arbalest_1', name: 'Tower Bolt', unitClass: 'arbalest', x: 8, y: 1, facing: -1, speed: 9 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 2, y: 2, facing: 1, speed: 8 },
      { id: 'e_halberd_1', name: 'Royal Guard', unitClass: 'halberdier', x: 6, y: 2, facing: -1, speed: 7 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 2, y: 5, facing: 1, speed: 6 },
      { id: 'e_spear_1', name: 'Iron Guard', unitClass: 'spearman', x: 6, y: 5, facing: -1, soaked: 2, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 4, y: 5, facing: 1, speed: 4 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 8, y: 6, facing: -1, speed: 3 },
    ],
  },
  {
    id: 'archon-citadel', chapter: 12, act: 'ACT III', name: 'Archon Citadel', isBossChapter: true,
    subtitle: 'Final 2-Phase Boss — The Crimson Architect', objectiveType: 'boss',
    objective: 'Defeat The Crimson Architect (2 Phases) & Citadel Guard.', contractLabel: 'Force Cover Miss & Chain Arc (+80g)',
    hint: 'Hold Pillar Cover (-40%), chain Cobalt Arc through the canal, and break Archon Nova!',
    palette: BIOMES.twilight,
    layout: ['x..~111S2x', '.o.~1P1S2Q', '...s1-1122', '...~1A1_22', '...~111_22', '...s1-1122', '.o.~1P1S2Q', 'x..~111S2x'],
    initialTelegraphs: [{ ownerId: 'e_boss', cx: 6, cy: 5, radius: 1, damage: 6, label: 'ARCHON NOVA -6' }],
    units: [
      { id: 'p_vanguard', name: 'Cael', unitClass: 'vanguard', x: 4, y: 1, facing: 1, speed: 10, guarding: true },
      { id: 'e_arbalest_1', name: 'Tower Bolt', unitClass: 'arbalest', x: 6, y: 0, facing: -1, speed: 9 },
      { id: 'p_artificer', name: 'Tarek', unitClass: 'artificer', x: 0, y: 4, facing: 1, speed: 8 },
      { id: 'e_boss', name: 'Architect', unitClass: 'architect', x: 8, y: 3, facing: -1, speed: 7 },
      { id: 'p_slinger', name: 'Mireia', unitClass: 'slinger', x: 1, y: 6, facing: 1, speed: 6 },
      { id: 'e_halberd_1', name: 'Royal Guard', unitClass: 'halberdier', x: 3, y: 2, facing: -1, hp: 9, soaked: 2, speed: 5 },
      { id: 'p_vaulter', name: 'Nadia', unitClass: 'vaulter', x: 2, y: 6, facing: 1, speed: 4 },
      { id: 'e_spear_1', name: 'Iron Guard', unitClass: 'spearman', x: 3, y: 5, facing: -1, hp: 7, soaked: 2, speed: 3 },
      { id: 'e_sapper_1', name: 'Sapper', unitClass: 'sapper', x: 8, y: 6, facing: -1, speed: 2 },
    ],
  },
];

export function createBattleMap(mapIndex = 0, promotions = [], campaign = null) {
  const def = CAMPAIGN_MAPS[mapIndex % CAMPAIGN_MAPS.length];
  const parsed = parseMapLayout(def.layout);
  const equippedRelics = campaign?.equippedRelics || [];
  const drafted = campaign?.activeSquad || ['vanguard', 'slinger', 'artificer', 'vaulter'];

  // Substitute drafted 4-of-6 hero classes cleanly when the player swaps Lyra or Dorian in!
  const defaultSet = new Set(['vanguard', 'slinger', 'artificer', 'vaulter']);
  const extras = drafted.filter((c) => !defaultSet.has(c));
  const dropped = [...defaultSet].filter((c) => !drafted.includes(c));
  const swapMap = new Map();
  for (let i = 0; i < Math.min(extras.length, dropped.length); i++) {
    swapMap.set(dropped[i], extras[i]);
  }

  const units = def.units.map((spec) => {
    const replacement = swapMap.get(spec.unitClass);
    if (replacement) {
      const meta = PLAYER_CLASS_ROSTER.find((r) => r.id === replacement);
      return createUnitFromSpec({ ...spec, unitClass: replacement, name: meta?.heroName || spec.name }, promotions, equippedRelics);
    }
    return createUnitFromSpec(spec, promotions, equippedRelics);
  });

  return {
    meta: def,
    map: {
      id: def.id, name: def.name, act: def.act, chapter: def.chapter,
      subtitle: def.subtitle, palette: def.palette,
      width: parsed.width, height: parsed.height, tiles: parsed.tiles,
    },
    units,
    initialTelegraphs: (def.initialTelegraphs || []).map((t) => ({ ...t })),
  };
}

export function getTileTerrainRule(tile) {
  if (!tile) return null;
  const rules = {
    stone: { name: 'Travertine Flagstone', effect: tile.wet ? 'Wet Stone — conducts Cobalt Arc (+10% Ranged Hit)' : 'Open sunlit stone · Move 1' },
    terrace: { name: `Terraced Stone (Tier +${tile.elev})`, effect: `High Ground +${tile.elev} · +15% Hit, +2 Dmg & +1 Range vs lower tiles` },
    stairs: { name: 'Stepped Limestone Stairs', effect: 'Smooth elevation climb · Move 1' },
    canal: { name: 'Cobalt Aqueduct Canal', effect: 'Move 2 · Applies SOAKED (conducts Cobalt Chain-Arc!)' },
    pillar: { name: 'Fluted Marble Pillar', effect: 'Blocks LOS · Full Cover (-40%) · BANK SHOT Mirror Anchor!' },
    mirror: { name: 'Solar Mirror Pillar', effect: 'Full Cover (-40%) · Custom Bank-Shot Anchor (+15% Crit & +4 Dmg)!' },
    pylon: { name: 'Conductive Brass Pylon', effect: 'Bank-Shot Mirror Anchor + Extends Cobalt Chain-Arc!' },
    parapet: { name: 'Terracotta Parapet Wall', effect: 'Directional Half Cover (-20% Hit) · Reflective Bank Edge' },
    olive: { name: 'Sunlit Olive Grove', effect: 'Concealment (-25% Enemy Ranged Hit) · Move 1' },
    amphora: { name: 'Glazed Oil Amphora', effect: 'Shoot or Shove foes into it -> 3x3 OIL BLAST (+4 DMG)!' },
  };
  return rules[tile.type] || { name: 'Courtyard Stone', effect: 'Standard ground' };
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
    '.': { type: 'stone', elev: 0 }, '1': { type: 'terrace', elev: 1 }, '2': { type: 'terrace', elev: 2 },
    's': { type: 'stairs', elev: 0 }, 'S': { type: 'stairs', elev: 1 }, '~': { type: 'canal', elev: 0 },
    '#': { type: 'pillar', elev: 0 }, 'P': { type: 'pillar', elev: 1 }, 'Q': { type: 'pillar', elev: 2 },
    'M': { type: 'mirror', elev: 1 },
    '=': { type: 'parapet', elev: 0 }, '-': { type: 'parapet', elev: 1 }, '_': { type: 'parapet', elev: 2 },
    'o': { type: 'olive', elev: 0 }, 'O': { type: 'olive', elev: 1 },
    '*': { type: 'amphora', elev: 0 }, 'A': { type: 'amphora', elev: 1 },
    'x': { type: 'void', elev: 0 },
  };
  const base = legend[ch] || { type: 'stone', elev: 0 };
  return { x, y, type: base.type, elev: base.elev, wet: base.type === 'canal', scorched: false };
}
