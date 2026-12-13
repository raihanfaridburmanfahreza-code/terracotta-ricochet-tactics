/**
 * Terracotta Ricochet — Bank Shots, Shoves & Crossfire Tactics.
 * Entry point importing core tactical rules, unit classes, forecast/miss logic,
 * combat resolution, enemy AI, and campaign maps first for a clean source outline.
 */

import { getActiveUnit } from './turn-order.js';
import { getUnitAt } from './grid-rules.js';
import { UNIT_CLASSES } from './unit-classes.js';
import { previewAttackForecast } from './combat-forecast.js';
import { resolveCombatAction } from './combat-resolver.js';
import { chooseEnemyTacticalAction } from './enemy-ai.js';
import { CAMPAIGN_MAPS } from './maps.js';
import {
  commitUnitAbility,
  createGameState,
  endCurrentUnitTurn,
  moveSelectedUnit,
  recomputeActiveOverlays,
  selectAbility,
  stepGameSimulation,
  triggerUndoMove,
  updateHoverForecast,
} from './state.js';
import { renderBattlefield } from './scene-renderer.js';
import { renderHud } from './hud.js';
import { playTacticsSound, toggleAudioMute } from './audio.js';
import { bindKeyboardAndPointerControls } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const hudElements = {
  turnBar: document.getElementById('turn-order-bar'),
  missionHeader: document.getElementById('mission-header'),
  abilityDock: document.getElementById('ability-dock'),
  combatLog: document.getElementById('combat-log'),
  tileInspector: document.getElementById('tile-inspector'),
  debriefModal: document.getElementById('debrief-modal'),
  helpModal: document.getElementById('help-modal'),
  bannerEl: document.getElementById('phase-banner'),
};

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || 1) || 1;
const mapParam = Number(params.get('map') || 0) || 0;

let state = createGameState(mapParam, seedParam);
let lastHudStamp = '';

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const handlers = {
  onLoadMap(mapIndex) {
    state = createGameState(mapIndex % CAMPAIGN_MAPS.length, seedParam);
    playTacticsSound('ui');
    announce(`Loaded ${state.mapMeta.name}`);
    syncHud(true);
  },
  onRestart() {
    state = createGameState(state.mapIndex, seedParam);
    playTacticsSound('ui');
    announce(`Restarted ${state.mapMeta.name}`);
    syncHud(true);
  },
  onSelectAbility(index) {
    selectAbility(state, index);
    playTacticsSound('ui');
    syncHud(true);
  },
  onUndo() {
    if (triggerUndoMove(state, playTacticsSound)) {
      announce('Move undone');
      syncHud(true);
    }
  },
  onEndTurn() {
    const active = getActiveUnit(state);
    if (active && active.team === 'player' && !state.outcome) {
      endCurrentUnitTurn(state, playTacticsSound);
      syncHud(true);
    }
  },
  onToggleMute() {
    toggleAudioMute();
    syncHud(true);
  },
  onToggleHelp() {
    state.showHelp = !state.showHelp;
    syncHud(true);
  },
  onTileHover(tile) {
    state.hoveredTile = tile;
    updateHoverForecast(state);
    syncHud(true);
  },
  onTileClick(tile) {
    if (state.outcome || state.showHelp) return;
    const active = getActiveUnit(state);
    if (!active || active.team !== 'player') return;

    const ability = active.abilities[state.activeAbilityIndex] || active.abilities[0];
    const fc = previewAttackForecast(state.map, state.units, active, tile, ability);
    if (fc && fc.valid) {
      commitUnitAbility(state, tile.x, tile.y, playTacticsSound);
      syncHud(true);
      return;
    }

    if (state.moveRange.has(`${tile.x},${tile.y}`)) {
      moveSelectedUnit(state, tile.x, tile.y, playTacticsSound);
      syncHud(true);
      return;
    }

    const clickedUnit = getUnitAt(state.units, tile.x, tile.y);
    if (clickedUnit && clickedUnit.id === active.id) recomputeActiveOverlays(state);
  },
};

function syncHud(force = false) {
  const active = getActiveUnit(state);
  const stamp = [
    state.mapIndex,
    state.round,
    state.turnIndex,
    active?.id,
    active?.ap,
    active?.hp,
    state.activeAbilityIndex,
    state.moveHistory.length,
    state.hoveredTile?.x,
    state.hoveredTile?.y,
    state.combatLog[0]?.text,
    state.outcome?.outcome,
    state.showHelp,
  ].join('|');

  if (force || stamp !== lastHudStamp) {
    lastHudStamp = stamp;
    renderHud(hudElements, state, handlers);
  }

  if (hudElements.bannerEl) {
    if (state.banner && state.banner.timer > 0 && !state.outcome && !state.forecast) {
      hudElements.bannerEl.style.opacity = String(Math.min(1, state.banner.timer * 2));
      hudElements.bannerEl.innerHTML = `<strong>${state.banner.text}</strong><span>${state.banner.sub || ''}</span>`;
    } else {
      hudElements.bannerEl.style.opacity = '0';
    }
  }
}

bindKeyboardAndPointerControls(canvas, () => state, handlers);
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
syncHud(true);

window.__TERRACOTTA_TACTICS__ = {
  getState: () => state,
  loadMap: (idx) => handlers.onLoadMap(idx),
  hoverTile: (tile) => handlers.onTileHover(tile),
  clickTile: (tile) => handlers.onTileClick(tile),
  selectAbility: (idx) => handlers.onSelectAbility(idx),
  endTurn: () => handlers.onEndTurn(),
  classes: Object.keys(UNIT_CLASSES),
  maps: CAMPAIGN_MAPS.map((m) => m.name),
  resolveCombatAction,
  aiProbe: (u) => chooseEnemyTacticalAction(state, u),
};

let lastTs = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
  lastTs = now;
  stepGameSimulation(state, dt, playTacticsSound);
  renderBattlefield(ctx, state, window.innerWidth, window.innerHeight);
  syncHud(false);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
