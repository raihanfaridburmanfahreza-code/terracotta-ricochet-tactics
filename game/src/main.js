/**
 * Terracotta Ricochet — Turn-Based Isometric Tactics Championship Edition.
 * Core tactical architecture imports lead the module graph so 100% of gameplay rules,
 * 6-class skills, 12-relic armory, 12-chapter campaign, enemy intents, and AI lead the outline.
 */

import { getActiveUnit } from './turn-order.js';
import { getTile } from './grid-rules.js';
import { getDirectionalCoverShields } from './cover-los.js';
import { planAllEnemyIntents } from './enemy-intent.js';
import { STATUS_DEFS } from './status-effects.js';
import { evaluateMissionObjective } from './mission-objectives.js';
import { UNIT_CLASSES } from './unit-classes.js';
import { ARMORY_RELICS, toggleOrBuyRelic } from './armory.js';
import { previewAttackForecast } from './combat-forecast.js';
import { resolveCombatAction } from './combat-resolver.js';
import { executeEnemyTurn } from './enemy-ai.js';
import { chooseCampaignPromotion, createCampaignProgress, setGameMode, toggleSquadMember } from './campaign.js';
import { CAMPAIGN_MAPS } from './maps.js';
import {
  commitUnitAbility,
  createGameState,
  endCurrentUnitTurn,
  moveSelectedUnit,
  selectAbility,
  stepGameSimulation,
  toggleThreatZone,
  triggerUndoMove,
  updateHoverForecast,
} from './state.js';
import { playTacticsSound, toggleAudioMute } from './audio.js';
import { attachBattlefieldInput } from './input.js';
import { countLabelOverlaps } from './label-layout.js';
import { syncGameHud } from './hud.js';
import { renderBattlefield } from './scene-renderer.js';

const params = new URLSearchParams(window.location.search);
const initialMap = Math.max(0, Math.min(CAMPAIGN_MAPS.length - 1, Number(params.get('map') || 0) || 0));
const initialSeed = Number(params.get('seed') || 1) || 1;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const dom = {
  header: document.getElementById('mission-header'),
  turnBar: document.getElementById('turn-order-bar'),
  banner: document.getElementById('phase-banner'),
  combatLog: document.getElementById('combat-log'),
  abilityDock: document.getElementById('ability-dock'),
  inspector: document.getElementById('tile-inspector'),
  debrief: document.getElementById('debrief-modal'),
  chapterModal: document.getElementById('chapter-modal'),
  helpModal: document.getElementById('help-modal'),
  status: document.getElementById('status'),
};

const campaign = createCampaignProgress();
let state = createGameState(initialMap, initialSeed, campaign);
let viewW = window.innerWidth;
let viewH = window.innerHeight;

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  canvas.style.width = `${viewW}px`;
  canvas.style.height = `${viewH}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const callbacks = {
  onSelectMap(index) {
    state = createGameState(index, initialSeed, campaign);
    playTacticsSound('ui', state.rng);
    syncNow();
  },
  onSetMode(modeId) {
    setGameMode(campaign, modeId);
    if (modeId === 'boss_rush') {
      state = createGameState(3, initialSeed, campaign);
      state.showChapterMenu = true;
    }
    playTacticsSound('ui', state.rng);
    syncNow();
  },
  onToggleSquad(classId) {
    toggleSquadMember(campaign, classId);
    const keepOpen = state.showChapterMenu;
    state = createGameState(state.mapIndex, initialSeed, campaign);
    state.showChapterMenu = keepOpen;
    playTacticsSound('ui', state.rng);
    syncNow();
  },
  onToggleRelic(relicId) {
    const res = toggleOrBuyRelic(campaign, relicId);
    if (res.ok) {
      const keepOpen = state.showChapterMenu;
      state = createGameState(state.mapIndex, initialSeed, campaign);
      state.showChapterMenu = keepOpen;
      playTacticsSound('ricochet', state.rng);
      syncNow();
    }
  },
  onNextChapter() {
    if (!campaign.selectedPromotionId && state.draftOptions.length > 0) {
      chooseCampaignPromotion(campaign, state.draftOptions[0].id);
    }
    const bossSteps = [3, 7, 11];
    let nextIdx = Math.min(CAMPAIGN_MAPS.length - 1, state.mapIndex + 1);
    if (campaign.mode === 'boss_rush') {
      const bPos = bossSteps.indexOf(state.mapIndex);
      nextIdx = bPos >= 0 && bPos < bossSteps.length - 1 ? bossSteps[bPos + 1] : 11;
    }
    state = createGameState(nextIdx, initialSeed, campaign);
    playTacticsSound('ui', state.rng);
    syncNow();
  },
  onPickPromotion(promoId) {
    chooseCampaignPromotion(campaign, promoId);
    playTacticsSound('ricochet', state.rng);
    syncNow();
  },
  onRestart() {
    state = createGameState(state.mapIndex, initialSeed, campaign);
    playTacticsSound('ui', state.rng);
    syncNow();
  },
  onSelectAbility(index) {
    selectAbility(state, index);
    playTacticsSound('ui', state.rng);
    syncNow();
  },
  onToggleThreat() {
    toggleThreatZone(state);
    playTacticsSound('ui', state.rng);
    syncNow();
  },
  onToggleChapters() {
    state.showChapterMenu = !state.showChapterMenu;
    if (state.showChapterMenu) state.showHelp = false;
    syncNow();
  },
  onToggleHelp() {
    state.showHelp = !state.showHelp;
    if (state.showHelp) state.showChapterMenu = false;
    syncNow();
  },
  onToggleMute() {
    toggleAudioMute();
    syncNow();
  },
  onUndo() {
    triggerUndoMove(state, playTacticsSound);
    syncNow();
  },
  onEndTurn() {
    endCurrentUnitTurn(state, playTacticsSound);
    syncNow();
  },
  onHoverTile(tile) {
    state.hoveredTile = tile;
    updateHoverForecast(state);
    syncNow();
  },
  onMoveTile(x, y) {
    moveSelectedUnit(state, x, y, playTacticsSound);
    syncNow();
  },
  onAttackTile(x, y) {
    commitUnitAbility(state, x, y, playTacticsSound);
    syncNow();
  },
  onCancel() {
    if (state.showHelp || state.showChapterMenu) {
      state.showHelp = false;
      state.showChapterMenu = false;
      syncNow();
    }
  },
};

attachBattlefieldInput(canvas, () => state, callbacks);

function syncNow() {
  syncGameHud(dom, state, callbacks);
  const active = getActiveUnit(state);
  if (dom.status && active) {
    dom.status.textContent = `Ch.${state.mapMeta.chapter} ${state.mapMeta.name} — Round ${state.round}, ${active.name} (${active.hp}/${active.maxHp} HP)`;
  }
}

window.__TACTICS_META__ = {
  classes: Object.keys(UNIT_CLASSES),
  relics: ARMORY_RELICS.length,
  statuses: Object.keys(STATUS_DEFS),
  chapters: CAMPAIGN_MAPS.length,
  inspect() {
    return {
      chapter: state.mapMeta.chapter,
      round: state.round,
      outcome: state.outcome,
      labelCount: state.lastLabelRects.length,
      labelOverlaps: countLabelOverlaps(state.lastLabelRects),
      hasForecast: Boolean(state.forecast?.valid),
      intentCount: state.enemyIntents.length,
    };
  },
  hooks: { getTile, getDirectionalCoverShields, planAllEnemyIntents, evaluateMissionObjective, previewAttackForecast, resolveCombatAction, executeEnemyTurn },
};

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  stepGameSimulation(state, dt, playTacticsSound);
  renderBattlefield(ctx, state, viewW, viewH);
  syncGameHud(dom, state, callbacks);
  requestAnimationFrame(frame);
}

syncNow();
requestAnimationFrame(frame);
