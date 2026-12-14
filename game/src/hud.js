/**
 * DOM HUD synchronization: mission bar, 6-chapter campaign selector, interleaved turn strip,
 * 3-skill + class passive ability dock, directional cover tile inspector, combat log,
 * and sunlit 3-star Victory Debrief with 3-Card Permanent Squad Promotion Draft.
 */

import { getActiveUnit } from './turn-order.js';
import { getTile } from './grid-rules.js';
import { getDirectionalCoverShields } from './cover-los.js';
import { getObjectiveSummary } from './mission-objectives.js';
import { CAMPAIGN_MAPS, getTileTerrainRule } from './maps.js';
import { isAudioMuted } from './audio.js';

const BIOME_TAG = {
  daylight: { label: 'DAYLIGHT', cls: 'biome-day' },
  sunset: { label: 'SUNSET', cls: 'biome-sun' },
  twilight: { label: 'TWILIGHT', cls: 'biome-twi' },
};

export function syncGameHud(dom, state, callbacks) {
  renderMissionHeader(dom.header, state, callbacks);
  renderTurnOrderBar(dom.turnBar, state);
  renderPhaseBanner(dom.banner, state);
  renderCombatLog(dom.combatLog, state);
  renderAbilityDock(dom.abilityDock, state, callbacks);
  renderTileInspector(dom.inspector, state);
  renderMissionDebrief(dom.debrief, state, callbacks);
  renderChapterModal(dom.chapterModal, state, callbacks);
  renderHelpModal(dom.helpModal, state, callbacks);
}

function renderMissionHeader(el, state, cb) {
  const obj = getObjectiveSummary(state);
  const pills = CAMPAIGN_MAPS.map((m, idx) => {
    const active = idx === state.mapIndex ? ' active' : '';
    const stars = state.campaign.chapterStars[idx] || 0;
    const starMark = stars > 0 ? `<span class="ch-star">${'★'.repeat(stars)}</span>` : '';
    return `<button class="ch-pill${active}" data-map="${idx}" title="Ch.${m.chapter} ${m.name}">${m.chapter}${starMark}</button>`;
  }).join('');

  const threatCls = state.showThreatZone ? 'hud-btn threat-on' : 'hud-btn';
  const promoBadge =
    state.campaign.activePromotions.length > 0
      ? `<span class="promo-pill">★ ${state.campaign.activePromotions.length} PROMO</span>`
      : '';

  const html = `
    <div class="header-row">
      <div class="brand-block">
        <span class="brand-title">TERRACOTTA RICOCHET</span>
        <span class="chapter-tag">${state.mapMeta.act} · CH.${state.mapMeta.chapter} ${state.mapMeta.name}</span>
      </div>
      <div class="chapter-pills">${pills}</div>
      <div class="header-actions">
        <button class="${threatCls}" data-act="threat" title="Toggle Enemy Threat Zone [T]">Threat [T]</button>
        <button class="hud-btn" data-act="chapters" title="6-Chapter Campaign Select [C]">Chapters</button>
        <button class="hud-btn" data-act="help" title="Tactical Guide [?]">?</button>
        <button class="hud-btn" data-act="mute" title="Toggle Sound [M]">${isAudioMuted() ? 'Muted' : 'SFX'}</button>
        <button class="hud-btn" data-act="restart" title="Restart Chapter [R]">Reset</button>
      </div>
    </div>
    <div class="objective-row">
      <span class="obj-badge">${obj.label}: <strong>${obj.value}</strong></span>
      ${promoBadge}
      <span class="obj-hint">${state.mapMeta.hint}</span>
    </div>`;

  if (el._lastHtml !== html) {
    el._lastHtml = html;
    el.innerHTML = html;
    el.querySelectorAll('[data-map]').forEach((btn) => {
      btn.addEventListener('click', () => cb.onSelectMap(Number(btn.dataset.map)));
    });
    el.querySelector('[data-act="threat"]')?.addEventListener('click', () => cb.onToggleThreat());
    el.querySelector('[data-act="chapters"]')?.addEventListener('click', () => cb.onToggleChapters());
    el.querySelector('[data-act="help"]')?.addEventListener('click', () => cb.onToggleHelp());
    el.querySelector('[data-act="mute"]')?.addEventListener('click', () => cb.onToggleMute());
    el.querySelector('[data-act="restart"]')?.addEventListener('click', () => cb.onRestart());
  }
}

function renderTurnOrderBar(el, state) {
  const active = getActiveUnit(state);
  const living = state.turnOrder
    .map((id) => state.units.find((u) => u.id === id))
    .filter((u) => u && u.hp > 0);

  const phaseText = active?.team === 'enemy' ? 'CRIMSON TURN' : 'COBALT TURN';
  const phaseCls = active?.team === 'enemy' ? 'phase-enemy' : 'phase-player';

  const chips = living
    .slice(0, 8)
    .map((u) => {
      const isAct = active?.id === u.id ? ' active' : '';
      const isTgt = state.forecast?.target?.id === u.id ? ' targeted' : '';
      const teamCls = u.team === 'player' ? 'ally' : u.isBoss ? 'boss' : 'enemy';
      const bossTag = u.isBoss ? '♛ ' : '';
      return `<div class="turn-chip ${teamCls}${isAct}${isTgt}">
        <span class="chip-name">${bossTag}${u.name}</span>
        <span class="chip-hp">${u.hp}/${u.maxHp}</span>
      </div>`;
    })
    .join('');

  const html = `
    <div class="turn-meta">
      <span class="round-pill">ROUND ${state.round}</span>
      <span class="phase-pill ${phaseCls}">${phaseText}</span>
    </div>
    <div class="turn-strip">${chips}</div>`;

  if (el._lastHtml !== html) {
    el._lastHtml = html;
    el.innerHTML = html;
  }
}

function renderPhaseBanner(el, state) {
  const visible =
    Boolean(state.banner && state.banner.timer > 0) &&
    !state.outcome &&
    !state.showHelp &&
    !state.showChapterMenu &&
    !(state.forecast && state.forecast.valid);

  if (!visible) {
    if (el._shown !== false) {
      el._shown = false;
      el.classList.remove('visible');
    }
    return;
  }
  const html = `<div class="banner-title">${state.banner.text}</div><div class="banner-sub">${state.banner.sub || ''}</div>`;
  if (el._lastHtml !== html || !el._shown) {
    el._lastHtml = html;
    el._shown = true;
    el.innerHTML = html;
    el.classList.add('visible');
  }
}

function renderCombatLog(el, state) {
  const items = state.combatLog
    .slice(0, 3)
    .map((entry) => `<div class="log-line tone-${entry.tone}">[R${entry.round}] ${entry.text}</div>`)
    .join('');
  const html = `<div class="log-title">COMBAT LOG</div>${items}`;
  if (el._lastHtml !== html) {
    el._lastHtml = html;
    el.innerHTML = html;
  }
}

function renderAbilityDock(el, state, cb) {
  const active = getActiveUnit(state);
  if (!active || active.team !== 'player' || state.outcome) {
    const waitHtml = `<div class="dock-waiting">${
      state.outcome ? 'BATTLE COMPLETE' : active ? `${active.name.toUpperCase()} ACTING…` : 'RESOLVING…'
    }</div>`;
    if (el._lastHtml !== waitHtml) {
      el._lastHtml = waitHtml;
      el.innerHTML = waitHtml;
    }
    return;
  }

  const abilitiesHtml = active.abilities
    .map((ab, idx) => {
      const sel = idx === state.activeAbilityIndex ? ' selected' : '';
      const disabled = active.ap < ab.apCost ? ' disabled' : '';
      return `<button class="ab-btn${sel}${disabled}" data-ab="${idx}" title="${ab.desc}">
        <div class="ab-top">
          <span class="ab-key">${ab.hotkey}</span>
          <span class="ab-name">${ab.name}</span>
        </div>
        <div class="ab-tag">${ab.tag}</div>
      </button>`;
    })
    .join('');

  const canUndo = state.moveHistory.length > 0;
  const passiveHtml = active.passive
    ? `<span class="passive-pill" title="${active.passive.desc}">★ ${active.passive.name}</span>`
    : '';

  const html = `
    <div class="dock-head">
      <div class="dock-unit">
        <span class="dock-name">${active.name}</span>
        <span class="dock-role">${active.role}</span>
        ${passiveHtml}
      </div>
      <div class="dock-ap">AP <strong>${active.ap}/${active.maxAp}</strong></div>
    </div>
    <div class="dock-body">
      <div class="ab-list">${abilitiesHtml}</div>
      <div class="dock-controls">
        <button class="ctrl-btn" data-act="undo"${canUndo ? '' : ' disabled'} title="Undo last move [Z]">Undo [Z]</button>
        <button class="ctrl-btn end-btn" data-act="end" title="End unit turn [Space]">End [Space]</button>
      </div>
    </div>`;

  if (el._lastHtml !== html) {
    el._lastHtml = html;
    el.innerHTML = html;
    el.querySelectorAll('[data-ab]').forEach((btn) => {
      btn.addEventListener('click', () => cb.onSelectAbility(Number(btn.dataset.ab)));
    });
    el.querySelector('[data-act="undo"]')?.addEventListener('click', () => cb.onUndo());
    el.querySelector('[data-act="end"]')?.addEventListener('click', () => cb.onEndTurn());
  }
}

function renderTileInspector(el, state) {
  if (!state.hoveredTile || state.outcome || state.showHelp || state.showChapterMenu) {
    if (el._shown !== false) {
      el._shown = false;
      el.classList.remove('visible');
    }
    return;
  }
  const tile = getTile(state.map, state.hoveredTile.x, state.hoveredTile.y);
  if (!tile || tile.type === 'void') {
    el.classList.remove('visible');
    el._shown = false;
    return;
  }

  const rule = getTileTerrainRule(tile);
  const shields = getDirectionalCoverShields(state.map, state.units, tile.x, tile.y);
  const coverNote =
    shields.length > 0
      ? `<span class="insp-cover">⛨ ${shields.some((s) => s.level === 'full') ? 'FULL COVER -40%' : 'HALF COVER -20%'}</span>`
      : '';
  const elevNote = tile.elev > 0 ? `<span class="insp-elev">TIER +${tile.elev}</span>` : '';

  const html = `
    <div class="insp-head">
      <span class="insp-title">${rule.name}</span>
      ${elevNote}
      ${coverNote}
    </div>
    <div class="insp-desc">${rule.effect}</div>`;

  if (el._lastHtml !== html || !el._shown) {
    el._lastHtml = html;
    el._shown = true;
    el.innerHTML = html;
    el.classList.add('visible');
  }
}

function renderMissionDebrief(el, state, cb) {
  if (!state.outcome) {
    if (el._shown !== false) {
      el._shown = false;
      el.classList.remove('visible');
    }
    return;
  }

  const isWin = state.outcome.outcome === 'victory';
  const stars = isWin ? '★'.repeat(state.outcome.stars) + '☆'.repeat(3 - state.outcome.stars) : '✕';
  const hasNext = state.mapIndex + 1 < CAMPAIGN_MAPS.length;
  const selectedId = state.campaign.selectedPromotionId;

  const chapterStrip = CAMPAIGN_MAPS.map((m, idx) => {
    const done = state.campaign.completedChapters.includes(idx);
    const cur = idx === state.mapIndex;
    const st = state.campaign.chapterStars[idx] || 0;
    const bTag = BIOME_TAG[m.palette.id] || BIOME_TAG.daylight;
    return `<div class="camp-node${done ? ' done' : ''}${cur ? ' current' : ''}">
      <div class="camp-num">CH.${m.chapter}</div>
      <div class="camp-name">${m.name}</div>
      <div class="camp-meta">
        <span class="biome-dot ${bTag.cls}">${bTag.label}</span>
        <span class="camp-stars">${st > 0 ? '★'.repeat(st) : '···'}</span>
      </div>
    </div>`;
  }).join('');

  const draftHtml = isWin && state.draftOptions.length > 0
    ? `<div class="draft-section">
        <div class="draft-label">PERMANENT SQUAD PROMOTION DRAFT — PICK 1 UPGRADE FOR NEXT CHAPTER</div>
        <div class="draft-grid">
          ${state.draftOptions
            .map((card) => {
              const picked = selectedId === card.id ? ' picked' : '';
              return `<button class="draft-card${picked}" data-promo="${card.id}">
                <div class="draft-top">
                  <span class="draft-icon">${card.icon}</span>
                  <span class="draft-title">${card.title}</span>
                </div>
                <div class="draft-tag">${card.tag}</div>
                <div class="draft-desc">${card.desc}</div>
                <div class="draft-foot">${picked ? 'EQUIPPED ✓' : 'SELECT PROMOTION'}</div>
              </button>`;
            })
            .join('')}
        </div>
      </div>`
    : '';

  const html = `
    <div class="debrief-card ${isWin ? 'win' : 'loss'}">
      <div class="debrief-header">
        <div>
          <div class="debrief-kicker">${state.mapMeta.act} · CHAPTER ${state.mapMeta.chapter} — ${state.mapMeta.name.toUpperCase()}</div>
          <h2 class="debrief-title">${isWin ? 'VICTORY' : 'SQUAD FALLEN'} <span class="debrief-stars">${stars}</span></h2>
        </div>
        <div class="survivor-badge">${state.outcome.survivors}/4 SURVIVED · R${state.round}</div>
      </div>
      <div class="debrief-stats">
        <div class="stat-pill"><span>BANK SHOTS</span><strong>${state.stats.bankShots}</strong></div>
        <div class="stat-pill"><span>CROSSFIRES</span><strong>${state.stats.crossfires}</strong></div>
        <div class="stat-pill"><span>SHOVE / BLAST</span><strong>${state.stats.shoveSlams}</strong></div>
        <div class="stat-pill"><span>TOTAL DMG</span><strong>${state.stats.damageDealt}</strong></div>
      </div>
      <div class="campaign-strip">${chapterStrip}</div>
      ${draftHtml}
      <div class="debrief-actions">
        ${
          isWin && hasNext
            ? `<button class="primary-btn" data-act="next">Advance to Ch.${state.mapIndex + 2}: ${CAMPAIGN_MAPS[state.mapIndex + 1].name} →</button>`
            : ''
        }
        <button class="secondary-btn" data-act="replay">Replay Chapter</button>
        <button class="secondary-btn" data-act="chapters">Campaign Map</button>
      </div>
    </div>`;

  if (el._lastHtml !== html || !el._shown) {
    el._lastHtml = html;
    el._shown = true;
    el.innerHTML = html;
    el.classList.add('visible');
    el.querySelectorAll('[data-promo]').forEach((btn) => {
      btn.addEventListener('click', () => cb.onPickPromotion(btn.dataset.promo));
    });
    el.querySelector('[data-act="next"]')?.addEventListener('click', () => cb.onNextChapter());
    el.querySelector('[data-act="replay"]')?.addEventListener('click', () => cb.onRestart());
    el.querySelector('[data-act="chapters"]')?.addEventListener('click', () => cb.onToggleChapters());
  }
}

function renderChapterModal(el, state, cb) {
  if (!state.showChapterMenu) {
    if (el._shown !== false) {
      el._shown = false;
      el.classList.remove('visible');
    }
    return;
  }

  const cards = CAMPAIGN_MAPS.map((m, idx) => {
    const bTag = BIOME_TAG[m.palette.id] || BIOME_TAG.daylight;
    const stars = state.campaign.chapterStars[idx] || 0;
    const cur = idx === state.mapIndex ? ' current' : '';
    return `<button class="chapter-card${cur}" data-pick-map="${idx}">
      <div class="cc-top">
        <span class="cc-act">${m.act} · CH.${m.chapter}</span>
        <span class="biome-dot ${bTag.cls}">${bTag.label}</span>
      </div>
      <div class="cc-title">${m.name}</div>
      <div class="cc-sub">${m.subtitle}</div>
      <div class="cc-obj">${m.objective}</div>
      <div class="cc-foot">
        <span>${stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'PLAY CHAPTER'}</span>
      </div>
    </button>`;
  }).join('');

  const html = `
    <div class="modal-card chapter-modal-card">
      <div class="modal-head">
        <div>
          <div class="modal-kicker">6-CHAPTER MEDITERRANEAN CAMPAIGN &amp; SKIRMISH SELECT</div>
          <h3>Choose Battlefield</h3>
        </div>
        <button class="hud-btn" data-act="close-chapters">Close [Esc]</button>
      </div>
      <div class="chapter-grid">${cards}</div>
    </div>`;

  if (el._lastHtml !== html || !el._shown) {
    el._lastHtml = html;
    el._shown = true;
    el.innerHTML = html;
    el.classList.add('visible');
    el.querySelectorAll('[data-pick-map]').forEach((btn) => {
      btn.addEventListener('click', () => cb.onSelectMap(Number(btn.dataset.pickMap)));
    });
    el.querySelector('[data-act="close-chapters"]')?.addEventListener('click', () => cb.onToggleChapters());
  }
}

function renderHelpModal(el, state, cb) {
  if (!state.showHelp) {
    if (el._shown !== false) {
      el._shown = false;
      el.classList.remove('visible');
    }
    return;
  }

  const html = `
    <div class="modal-card help-modal-card">
      <div class="modal-head">
        <div>
          <div class="modal-kicker">TACTICAL FIELD GUIDE</div>
          <h3>Terracotta Ricochet Rules</h3>
        </div>
        <button class="hud-btn" data-act="close-help">Close [Esc]</button>
      </div>
      <div class="help-grid">
        <div class="help-box"><strong>⌖ Bank Shots &amp; Cover</strong><span>Bounce Mireia's shot off Fluted Pillars or Parapets to bypass Full Cover (-40%) for +3 Bank DMG &amp; +25% Hit.</span></div>
        <div class="help-box"><strong>⛨ Friendly-Fire Shoves</strong><span>Watch crimson Enemy Intent arrows on the grid. Shove a foe into another enemy's sniper lane for REDIRECTED FRIENDLY FIRE +5!</span></div>
        <div class="help-box"><strong>⚡ Wet Canals &amp; Pylons</strong><span>Cobalt Arc chains across SOAKED targets &amp; Brass Pylons (+4 Chain DMG). Oil Amphorae explode 3x3 for +4 DMG!</span></div>
        <div class="help-box"><strong>⌨ Controls</strong><span>Click gold/teal tiles to Move or Attack · [1][2][3] Skills · [T] Threat Zone · [C] Chapters · [Z] Undo · [Space] End Turn · [WASD] Pan.</span></div>
      </div>
    </div>`;

  if (el._lastHtml !== html || !el._shown) {
    el._lastHtml = html;
    el._shown = true;
    el.innerHTML = html;
    el.classList.add('visible');
    el.querySelector('[data-act="close-help"]')?.addEventListener('click', () => cb.onToggleHelp());
  }
}
