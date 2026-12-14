/**
 * Twelve-chapter campaign progression across 3 Mediterranean acts, 4 game modes
 * (Campaign, Skirmish, Boss Rush, Ironman), 4-of-6 squad loadout drafting,
 * Bonus Contracts & Sun-Gold rewards, Per-Unit Squad Reports (XP/Level-Up/MVP),
 * and permanent 3-card Squad Promotion Drafts.
 */

export const GAME_MODES = [
  { id: 'campaign', label: 'Campaign', desc: '12 Chapters · Gold & Armory progression' },
  { id: 'skirmish', label: 'Skirmish', desc: 'Instant access to all 12 maps & 6 classes' },
  { id: 'boss_rush', label: 'Boss Rush', desc: 'Ch.4 Warden → Ch.8 Forgemaster → Ch.12 Architect' },
  { id: 'ironman', label: 'Ironman', desc: 'No Move Undo · 2× Sun-Gold Honors' },
];

export const PROMOTION_CARDS = [
  { id: 'tempered_barrels', title: 'Tempered Brass Barrels', icon: '⌖', tag: 'BANK SHOT +2 DMG', desc: 'All Bank-Shot Ricochets deal +2 bonus damage off Pillars & Mirrors.', effect: 'bank_dmg' },
  { id: 'phalanx_greaves', title: 'Phalanx Greaves', icon: '⛨', tag: '+3 MAX HP · +1 MOVE', desc: 'Every deployed Cobalt Guild hero gains +3 Max HP and +1 Move.', effect: 'hp_move' },
  { id: 'voltaic_capacitors', title: 'Voltaic Capacitors', icon: '⚡', tag: 'CHAIN +2 · +1 RANGE', desc: 'Cobalt Chain-Arc deals +2 extra damage and ranged reach grows +1.', effect: 'chain_range' },
  { id: 'sluice_saboteur', title: 'Sluice Saboteur', icon: '✸', tag: 'SHOVE & BLAST +2', desc: 'Shoves, Wall Slams, and Friendly-Fire Redirects deal +2 extra DMG.', effect: 'shove_dmg' },
  { id: 'crossfire_signets', title: 'Crossfire Signets', icon: '⚔', tag: 'CROSSFIRE +1 DMG', desc: 'Every synchronized ally Crossfire follow-up adds +1 bonus DMG.', effect: 'crossfire_dmg' },
  { id: 'sunstone_plating', title: 'Sunstone Plating', icon: '◈', tag: 'COVER EVADE +10%', desc: 'Directional Parapet & Pillar cover adds an extra -10% Evade.', effect: 'cover_evade' },
];

export function createCampaignProgress() {
  return {
    mode: 'campaign',
    gold: 240,
    completedChapters: [0],
    chapterStars: { 0: 3 },
    activeSquad: ['vanguard', 'slinger', 'artificer', 'vaulter'],
    ownedRelics: ['solar_lens', 'ram_spurs'],
    equippedRelics: ['solar_lens', 'ram_spurs'],
    activePromotions: [],
    selectedPromotionId: null,
    heroXp: { vanguard: 60, slinger: 85, artificer: 70, vaulter: 55, mirror_oracle: 40, siege_sapper: 40 },
  };
}

export function setGameMode(campaign, modeId) {
  if (GAME_MODES.some((m) => m.id === modeId)) campaign.mode = modeId;
}

export function toggleSquadMember(campaign, classId) {
  const idx = campaign.activeSquad.indexOf(classId);
  if (idx >= 0) {
    if (campaign.activeSquad.length <= 4) return false;
    campaign.activeSquad.splice(idx, 1);
    return true;
  }
  if (campaign.activeSquad.length >= 4) campaign.activeSquad.shift();
  campaign.activeSquad.push(classId);
  return true;
}

export function evaluateChapterContracts(state, verdict) {
  const mult = state.campaign.mode === 'ironman' ? 2 : 1;
  const contracts = [
    { label: 'No Hero Fallen (4/4 Survived)', met: verdict.survivors === 4, reward: 60 * mult, medal: '⛨ FLAWLESS' },
    { label: state.mapMeta.contractLabel || 'Tactical Combo Mastery (2+ Combos)', met: state.stats.combosTriggered + state.stats.bankShots + state.stats.shoveSlams >= 2, reward: 50 * mult, medal: '⌖ TACTICIAN' },
    { label: 'Swift Resolution (≤ 3 Rounds)', met: state.round <= 3, reward: 30 * mult, medal: '⚡ BLITZ' },
  ];
  const goldEarned = contracts.reduce((acc, c) => acc + (c.met ? c.reward : 0), 40 * mult);
  return { contracts, goldEarned };
}

export function buildSquadBattleReport(state, verdict) {
  const players = state.units.filter((u) => u.team === 'player');
  let mvpId = players[0]?.id;
  let topScore = -1;

  const rows = players.map((u) => {
    const bs = u.battleStats || { kills: 0, damage: 0, combos: 0 };
    const perf = bs.damage * 2 + bs.kills * 12 + bs.combos * 8 + (u.hp > 0 ? 10 : 0);
    if (perf > topScore) {
      topScore = perf;
      mvpId = u.id;
    }
    const prevXp = state.campaign.heroXp[u.unitClass] || 0;
    const xpGain = verdict.outcome === 'victory' ? 35 + bs.kills * 15 + bs.combos * 10 : 15;
    const nextXp = prevXp + xpGain;
    const prevLvl = Math.floor(prevXp / 100) + 1;
    const nextLvl = Math.floor(nextXp / 100) + 1;
    state.campaign.heroXp[u.unitClass] = nextXp;
    return {
      id: u.id,
      name: u.name,
      role: u.role,
      unitClass: u.unitClass,
      survived: u.hp > 0,
      kills: bs.kills,
      damage: bs.damage,
      combos: bs.combos,
      xpGain,
      level: nextLvl,
      leveledUp: nextLvl > prevLvl,
      isMvp: false,
    };
  });

  for (const r of rows) if (r.id === mvpId) r.isMvp = true;
  const { contracts, goldEarned } = evaluateChapterContracts(state, verdict);
  if (verdict.outcome === 'victory') state.campaign.gold += goldEarned;
  return { rows, contracts, goldEarned };
}

export function recordChapterVictory(campaign, chapterIndex, stars) {
  if (!campaign.completedChapters.includes(chapterIndex)) campaign.completedChapters.push(chapterIndex);
  campaign.chapterStars[chapterIndex] = Math.max(campaign.chapterStars[chapterIndex] || 0, stars);
  campaign.selectedPromotionId = null;
}

export function getDraftOptionsForChapter(campaign, chapterIndex) {
  const owned = new Set(campaign.activePromotions.map((p) => p.id));
  const pool = PROMOTION_CARDS.filter((c) => !owned.has(c.id));
  const rotated = pool.length >= 3 ? pool : PROMOTION_CARDS;
  const start = (chapterIndex * 2) % rotated.length;
  return [0, 1, 2].map((i) => rotated[(start + i) % rotated.length]);
}

export function chooseCampaignPromotion(campaign, promoId) {
  const card = PROMOTION_CARDS.find((c) => c.id === promoId);
  if (!card) return null;
  if (!campaign.activePromotions.some((p) => p.id === card.id)) campaign.activePromotions.push(card);
  campaign.selectedPromotionId = card.id;
  return card;
}
