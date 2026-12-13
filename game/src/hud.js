/**
 * Translucent tactical HUD overlay: Turn Order Bar, compact Mission header,
 * Ability Command Dock, explicit Miss-Reason Combat Feed, Tile Inspector, and Victory Debrief.
 */

import { getActiveUnit } from './turn-order.js';
import { getTile } from './grid-rules.js';
import { CAMPAIGN_MAPS, getTileTerrainRule } from './maps.js';
import { isAudioMuted } from './audio.js';

export function renderHud(elements, state, handlers) {
  renderTurnOrderBar(elements.turnBar, state);
  renderMissionHeader(elements.missionHeader, state, handlers);
  renderAbilityDeck(elements.abilityDock, state, handlers);
  renderCombatLog(elements.combatLog, state);
  renderTileInspector(elements.tileInspector, state);
  renderMissionDebrief(elements.debriefModal, state, handlers);
  renderHelpModal(elements.helpModal, state, handlers);
}

export function renderTurnOrderBar(container, state) {
  const active = getActiveUnit(state);
  const items = state.turnOrder
    .map((id) => state.units.find((u) => u.id === id))
    .filter((u) => u && u.hp > 0);

  const chipsHtml = items
    .map((u) => {
      const isAct = active && active.id === u.id;
      const teamCls = u.team === 'player' ? 'team-player' : 'team-enemy';
      const hpPct = Math.round((u.hp / u.maxHp) * 100);
      return `<div class="turn-chip ${teamCls} ${isAct ? 'active' : ''}" title="${u.name} · ${u.role} (${u.hp}/${u.maxHp} HP)">
        <span class="chip-glyph">${classGlyph(u.unitClass)}</span>
        <span class="chip-name">${u.name}</span>
        <span class="chip-bar"><i style="width:${hpPct}%"></i></span>
      </div>`;
    })
    .join('');

  const phaseText = active?.team === 'enemy' ? 'CRIMSON PHASE' : 'COBALT TURN';
  container.innerHTML = `
    <div class="turn-meta">
      <span class="round-pill">ROUND ${state.round}</span>
      <span class="phase-label ${active?.team === 'enemy' ? 'enemy' : 'player'}">${phaseText}</span>
    </div>
    <div class="turn-chips">${chipsHtml}</div>
  `;
}

export function renderMissionHeader(container, state, handlers) {
  const enemiesLeft = state.units.filter((u) => u.team === 'enemy' && u.hp > 0).length;
  const enemiesTotal = state.units.filter((u) => u.team === 'enemy').length;
  const mapButtons = CAMPAIGN_MAPS.map(
    (m, i) => `<button class="map-btn ${i === state.mapIndex ? 'active' : ''}" data-map="${i}" title="${m.name}">${i + 1}</button>`,
  ).join('');

  container.innerHTML = `
    <div class="brand-row">
      <span class="game-title">TERRACOTTA RICOCHET</span>
      <span class="map-name">${state.mapMeta.name}</span>
    </div>
    <div class="obj-row">
      <span class="obj-pill">FOES LEFT: <b>${enemiesLeft}/${enemiesTotal}</b></span>
      <div class="map-switcher">${mapButtons}</div>
      <button class="icon-btn" id="btn-help" title="Tactical Rules [?]">?</button>
      <button class="icon-btn" id="btn-mute" title="Toggle Audio [M]">${isAudioMuted() ? '🔇' : '🔊'}</button>
      <button class="icon-btn" id="btn-restart" title="Restart Map [R]">↺</button>
    </div>
  `;

  container.querySelectorAll('.map-btn').forEach((btn) => {
    btn.addEventListener('click', () => handlers.onLoadMap(Number(btn.dataset.map)));
  });
  container.querySelector('#btn-help')?.addEventListener('click', handlers.onToggleHelp);
  container.querySelector('#btn-mute')?.addEventListener('click', handlers.onToggleMute);
  container.querySelector('#btn-restart')?.addEventListener('click', handlers.onRestart);
}

export function renderAbilityDeck(container, state, handlers) {
  const active = getActiveUnit(state);
  if (!active || state.outcome) {
    container.innerHTML = '';
    container.style.display = 'none';
    return;
  }
  container.style.display = 'flex';

  const tile = getTile(state.map, active.x, active.y);
  const elevText = tile?.elev > 0 ? `TIER +${tile.elev}` : 'GROUND';
  const apPips = Array.from({ length: active.maxAp }, (_, i) =>
    `<span class="ap-pip ${i < active.ap ? 'filled' : ''}"></span>`,
  ).join('');

  if (active.team === 'enemy') {
    container.innerHTML = `
      <div class="unit-card enemy-turn">
        <div class="unit-head">
          <span class="unit-glyph">${classGlyph(active.unitClass)}</span>
          <div>
            <div class="unit-name">${active.name}</div>
            <div class="unit-role">${active.role} · Thinking…</div>
          </div>
        </div>
      </div>
    `;
    return;
  }

  const abilitiesHtml = active.abilities
    .map((ab, idx) => {
      const sel = idx === state.activeAbilityIndex;
      return `<button class="ability-btn ${sel ? 'selected' : ''}" data-idx="${idx}" title="${ab.desc}">
        <span class="ab-key">[${ab.hotkey}]</span>
        <span class="ab-body">
          <span class="ab-name">${ab.name}</span>
          <span class="ab-tag">${ab.tag}</span>
        </span>
      </button>`;
    })
    .join('');

  const canUndo = state.moveHistory.length > 0 && !active.hasAttacked;
  container.innerHTML = `
    <div class="unit-card">
      <div class="unit-head">
        <span class="unit-glyph">${classGlyph(active.unitClass)}</span>
        <div>
          <div class="unit-name">${active.name} <span class="unit-hp">${active.hp}/${active.maxHp} HP</span></div>
          <div class="unit-role">${active.role} · ${elevText} · AP ${apPips}</div>
        </div>
      </div>
    </div>
    <div class="ability-row">${abilitiesHtml}</div>
    <div class="action-controls">
      <button class="ctrl-btn" id="btn-undo" ${canUndo ? '' : 'disabled'} title="Undo Move [Z]">Undo [Z]</button>
      <button class="ctrl-btn primary" id="btn-end" title="End Unit Turn [Space]">End Turn</button>
    </div>
  `;

  container.querySelectorAll('.ability-btn').forEach((btn) => {
    btn.addEventListener('click', () => handlers.onSelectAbility(Number(btn.dataset.idx)));
  });
  container.querySelector('#btn-undo')?.addEventListener('click', handlers.onUndo);
  container.querySelector('#btn-end')?.addEventListener('click', handlers.onEndTurn);
}

export function renderCombatLog(container, state) {
  const recent = state.combatLog.slice(0, 3);
  container.innerHTML = recent
    .map((entry) => `<div class="log-line tone-${entry.tone}">${entry.text}</div>`)
    .join('');
}

export function renderTileInspector(container, state) {
  if (!state.hoveredTile || state.outcome) {
    container.style.display = 'none';
    return;
  }
  const tile = getTile(state.map, state.hoveredTile.x, state.hoveredTile.y);
  if (!tile || tile.type === 'void') {
    container.style.display = 'none';
    return;
  }
  const rule = getTileTerrainRule(tile);
  container.style.display = 'block';
  container.innerHTML = `
    <div class="tile-title">${rule.name} <span class="tile-coord">(${tile.x},${tile.y})</span></div>
    <div class="tile-desc">${rule.effect}</div>
  `;
}

export function renderMissionDebrief(container, state, handlers) {
  if (!state.outcome) {
    container.style.display = 'none';
    return;
  }
  container.style.display = 'flex';
  const win = state.outcome.outcome === 'victory';
  const stars = win ? '★'.repeat(state.outcome.stars) + '☆'.repeat(3 - state.outcome.stars) : '✕';
  const hasNext = state.mapIndex + 1 < CAMPAIGN_MAPS.length;
  const comboTotal = state.stats.crossfires + state.stats.shoveSlams + state.stats.combosTriggered;

  container.innerHTML = `
    <div class="debrief-card ${win ? 'victory' : 'defeat'}">
      <div class="debrief-eyebrow">${win ? 'VICTORY · MAP CLEARED' : 'DEFEAT · RETRY MISSION'}</div>
      <h2 class="debrief-title">${win ? `${state.mapMeta.name.toUpperCase()} SECURED` : `${state.mapMeta.name.toUpperCase()} LOST`}</h2>
      <div class="debrief-stars">${stars}</div>
      <div class="debrief-grid">
        <div class="stat-box"><span>BANK SHOTS</span><b>${state.stats.bankShots}</b></div>
        <div class="stat-box"><span>COMBOS</span><b>${comboTotal}</b></div>
        <div class="stat-box"><span>SURVIVED</span><b>${state.outcome.survivors}/4</b></div>
      </div>
      <div class="debrief-sub">Rounds: <b>${state.round}</b> · Cover Misses Forced: <b>${state.stats.missesForced}</b></div>
      <div class="debrief-actions">
        ${win && hasNext ? '<button class="debrief-btn primary" id="btn-next-map">Next Mission →</button>' : ''}
        <button class="debrief-btn ${win && hasNext ? '' : 'primary'}" id="btn-replay-map">Play Again</button>
        ${win && !hasNext ? '<button class="debrief-btn" id="btn-campaign-reset">Restart Campaign</button>' : ''}
      </div>
    </div>
  `;

  container.querySelector('#btn-next-map')?.addEventListener('click', () => handlers.onLoadMap(state.mapIndex + 1));
  container.querySelector('#btn-replay-map')?.addEventListener('click', handlers.onRestart);
  container.querySelector('#btn-campaign-reset')?.addEventListener('click', () => handlers.onLoadMap(0));
}

export function renderHelpModal(container, state, handlers) {
  if (!state.showHelp) {
    container.style.display = 'none';
    return;
  }
  container.style.display = 'flex';
  container.innerHTML = `
    <div class="help-card">
      <div class="help-head">
        <h3>TERRACOTTA RICOCHET · TACTICAL FIELD MANUAL</h3>
        <button class="icon-btn" id="btn-close-help">✕</button>
      </div>
      <ul class="help-list">
        <li><b>Bank Shots (Slinger):</b> Bounce shots off Fluted Pillars or Parapets to bypass cover for <b>+3 Bank DMG &amp; +25% Hit</b>.</li>
        <li><b>Crossfire Combos:</b> Any ready ally with clear sight joins your attack for <b>+2 Crossfire DMG</b>.</li>
        <li><b>Shield Shoves (Vanguard):</b> Slam foes into walls (<b>+3 &amp; STUN</b>), Explosive Oil Amphorae (<b>+4 AoE</b>), or Canals (<b>SOAKED</b>).</li>
        <li><b>Cobalt Chain-Arc (Artificer):</b> Splash foes with <b>Tidal Amphora</b> or dunk them in Canals, then chain lightning across every <b>SOAKED</b> foe!</li>
        <li><b>Elevation &amp; Miss Feedback:</b> High Ground gives <b>+15% Hit, +2 DMG, +1 Range</b>. Every missed shot calls out its exact cover/elevation reason.</li>
        <li><b>Controls:</b> Click dashed tile to move · Hover foe for Damage Forecast · <code>[1][2]</code> Abilities · <code>[Z]</code> Undo · <code>[Space]</code> End Turn · <code>WASD</code> Pan.</li>
      </ul>
    </div>
  `;
  container.querySelector('#btn-close-help')?.addEventListener('click', handlers.onToggleHelp);
}

function classGlyph(unitClass) {
  const glyphs = {
    vanguard: '⛨',
    slinger: '⌖',
    artificer: '⚡',
    vaulter: '⚔',
    halberdier: '♆',
    arbalest: '➶',
    sapper: '✸',
    architect: '♛',
  };
  return glyphs[unitClass] || '◆';
}
