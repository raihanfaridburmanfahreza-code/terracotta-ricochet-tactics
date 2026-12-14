/**
 * Six-chapter campaign progression across three sunlit/sunset/twilight Mediterranean acts
 * plus permanent 3-card Squad Promotion Draft rewards after every victory.
 */

export const PROMOTION_CARDS = [
  {
    id: 'tempered_barrels',
    title: 'Tempered Brass Barrels',
    icon: '⌖',
    tag: 'BANK SHOT +2 DMG',
    desc: 'All Bank-Shot Ricochets deal +2 bonus damage off pillars & parapets.',
    effect: 'bank_dmg',
  },
  {
    id: 'phalanx_greaves',
    title: 'Phalanx Greaves',
    icon: '⛨',
    tag: '+3 MAX HP · +1 MOVE',
    desc: 'Every Cobalt Guild unit gains +3 Max HP and +1 tile movement range.',
    effect: 'hp_move',
  },
  {
    id: 'voltaic_capacitors',
    title: 'Voltaic Capacitors',
    icon: '⚡',
    tag: 'CHAIN +2 · +1 RANGE',
    desc: 'Cobalt Chain-Arc deals +2 extra chain damage and ranged reach grows +1.',
    effect: 'chain_range',
  },
  {
    id: 'sluice_saboteur',
    title: 'Sluice Saboteur',
    icon: '✸',
    tag: 'SHOVE & BLAST +2',
    desc: 'Shield Shoves, Wall Slams, and Friendly-Fire Redirects deal +2 extra DMG.',
    effect: 'shove_dmg',
  },
  {
    id: 'crossfire_signets',
    title: 'Crossfire Signets',
    icon: '⚔',
    tag: 'CROSSFIRE +1 DMG',
    desc: 'Every synchronized ally Crossfire follow-up adds +1 bonus damage.',
    effect: 'crossfire_dmg',
  },
  {
    id: 'sunstone_plating',
    title: 'Sunstone Plating',
    icon: '◈',
    tag: 'COVER EVADE +10%',
    desc: 'Directional Parapet & Pillar cover reduces incoming enemy accuracy by an extra -10%.',
    effect: 'cover_evade',
  },
];

export function createCampaignProgress() {
  return {
    completedChapters: [],
    chapterStars: {},
    activePromotions: [],
    selectedPromotionId: null,
  };
}

export function recordChapterVictory(campaign, chapterIndex, stars) {
  if (!campaign.completedChapters.includes(chapterIndex)) {
    campaign.completedChapters.push(chapterIndex);
  }
  campaign.chapterStars[chapterIndex] = Math.max(campaign.chapterStars[chapterIndex] || 0, stars);
  campaign.selectedPromotionId = null;
}

export function getDraftOptionsForChapter(campaign, chapterIndex) {
  const owned = new Set(campaign.activePromotions.map((p) => p.id));
  const pool = PROMOTION_CARDS.filter((c) => !owned.has(c.id));
  const rotated = pool.length >= 3 ? pool : PROMOTION_CARDS;
  const start = (chapterIndex * 2) % rotated.length;
  const picks = [];
  for (let i = 0; i < 3; i++) {
    picks.push(rotated[(start + i) % rotated.length]);
  }
  return picks;
}

export function chooseCampaignPromotion(campaign, promoId) {
  const card = PROMOTION_CARDS.find((c) => c.id === promoId);
  if (!card) return null;
  if (!campaign.activePromotions.some((p) => p.id === card.id)) {
    campaign.activePromotions.push(card);
  }
  campaign.selectedPromotionId = card.id;
  return card;
}
