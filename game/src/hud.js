/**
 * Warm Mediterranean DOM HUD: clean top-left Mission Bar (zero debug chapter pills!),
 * class-emblem Turn Order Bar, 3-skill + passive Ability Dock, directional cover Inspector,
 * full Campaign Atlas · 6-Class Loadout (live miniature portraits) & 12-Relic Armory screen,
 * and sunlit Victory Squad Report (Kills/DMG/Combos/XP/MVP) + 3-Card Promotion Draft.
 */

import { getActiveUnit } from './turn-order.js';
import { getTile } from './grid-rules.js';
import { getDirectionalCoverShields } from './cover-los.js';
import { getObjectiveSummary } from './mission-objectives.js';
import { PLAYER_CLASS_ROSTER, UNIT_CLASSES } from './unit-classes.js';
import { ARMORY_RELICS } from './armory.js';
import { GAME_MODES } from './campaign.js';
import { CAMPAIGN_MAPS, getTileTerrainRule } from './maps.js';
import { drawPortraitMiniature } from './unit-sprites.js';
import { isAudioMuted } from './audio.js';

const CLASS_ICON_SVG = {
  vanguard: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 1L2 3.5V8c0 3.7 2.6 6.2 6 7 3.4-.8 6-3.3 6-7V3.5L8 1zm0 2.2l3.8 1.5V8c0 2.3-1.6 4.1-3.8 4.8V3.2z"/></svg>',
  slinger: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zm0 2a4.5 4.5 0 110 9 4.5 4.5 0 010-9zm0 2.5a2 2 0 100 4 2 2 0 000-4z"/></svg>',
  artificer: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M9.5 1L3 9h4.2L6.5 15 13 7H8.8L9.5 1z"/></svg>',
  vaulter: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M13.5 2.5l-6 6-2-2-3 3 2 2-2 2 1.5 1.5 2-2 2 2 3-3-2-2 6-6-1.5-1.5z"/></svg>',
  mirror_oracle: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 1l5 7-5 7-5-7 5-7zm0 3L5.5 8 8 12l2.5-4L8 4z"/></svg>',
  siege_sapper: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 1l2 3.5 4 .8-2.8 3 .6 4.2L8 10.7 4.2 12.5l.6-4.2L2 5.3l4-.8L8 1z"/></svg>',
  halberdier: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M9 1v14H7V9.5C4.5 9 3 7.3 3 5c0-2 1.5-3.5 4-4h2zm0 2.2l4 1.8-4 2.8V3.2z"/></svg>',
  spearman: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M13 2l-4 1 1.2 1.2L2 12.4 3.6 14l8.2-8.2L13 7l1-4-1-1z"/></svg>',
  arbalest: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 2v12M3 6c2.5-2 7.5-2 10 0M5 4l3-2 3 2" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>',
  sapper: '<svg viewBox="0 0 16 16"><circle cx="7" cy="10" r="4.5" fill="currentColor"/><path d="M10 6l3-3" stroke="currentColor" stroke-width="1.8"/></svg>',
  warden: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M2 12l1-7 5 3 5-3 1 7H2z"/></svg>',
  forgemaster: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M2 12l1-7 5 3 5-3 1 7H2z"/></svg>',
  architect: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M2 12.5L3 4.5 6.5 8 8 2.5 9.5 8 13 4.5l1 8H2z"/></svg>',
};

export function syncGameHud(dom, state, callbacks) {
  renderMissionHeader(dom.header, state, callbacks);
  renderTurnOrderBar(dom.turnBar, state);
  renderPhaseBanner(dom.banner, state);
  renderCombatLog(dom.combatLog, state);
  renderAbilityDock(dom.abilityDock, state, callbacks);
  renderTileInspector(dom.inspector, state);
  renderMissionDebrief(dom.debrief, state, callbacks);
  renderAtlasArmoryModal(dom.chapterModal, state, callbacks);
  renderHelpModal(dom.helpModal, state, callbacks);
}

function renderMissionHeader(el, state, cb) {
  const obj = getObjectiveSummary(state);
  const threatCls = state.showThreatZone ? 'hud-btn threat-on' : 'hud-btn';
  const modeTag = state.campaign.mode !== 'campaign' ? `<span class="mode-tag">${state.campaign.mode.replace('_', ' ').toUpperCase()}</span>` : '';

  const objBadge =
    state.outcome?.outcome === 'victory'
      ? `<span class="obj-badge">OBJECTIVE: <strong>COMPLETE ✓</strong></span>`
      : `<span class="obj-badge">${obj.label}: <strong>${obj.value}</strong></span>`;
  const html = `
    <div class="header-row">
      <div class="brand-block">
        <span class="brand-title">TERRACOTTA RICOCHET</span>
        <span class="chapter-tag">${state.mapMeta.act} · CH.${state.mapMeta.chapter}/12 · ${state.mapMeta.name}</span>
      </div>
      <div class="header-actions">
        <span class="gold-pill" title="Sun-Gold for 12-Relic Armory">☀ ${state.campaign.gold}g</span>
        <button class="hud-btn atlas-btn" data-act="chapters" title="Campaign Atlas, 6-Class Loadout & 12-Relic Armory [C]">Atlas &amp; Armory [C]</button>
        <button class="${threatCls}" data-act="threat" title="Toggle Enemy Threat Zone [T]">Threat [T]</button>
        <button class="hud-btn" data-act="help" title="Tactical Guide [?]">?</button>
        <button class="hud-btn" data-act="mute" title="Toggle Sound [M]">${isAudioMuted() ? 'Muted' : 'SFX'}</button>
        <button class="hud-btn" data-act="restart" title="Restart Chapter [R]">Reset</button>
      </div>
    </div>
    <div class="objective-row">
      ${objBadge}
      ${modeTag}
      <span class="obj-hint">${state.mapMeta.hint}</span>
    </div>`;

  if (el._lastHtml !== html) {
    el._lastHtml = html;
    el.innerHTML = html;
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
    .slice(0, 6)
    .map((u) => {
      const isAct = active?.id === u.id ? ' active' : '';
      const isTgt = state.forecast?.target?.id === u.id ? ' targeted' : '';
      const teamCls = u.team === 'player' ? 'ally' : u.isBoss ? 'boss' : 'enemy';
      const icon = CLASS_ICON_SVG[u.unitClass] || CLASS_ICON_SVG.vanguard;
      return `<div class="turn-chip ${teamCls}${isAct}${isTgt}">
        <span class="chip-icon">${icon}</span>
        <span class="chip-info">
          <span class="chip-name">${u.name}</span>
          <span class="chip-hp">${u.hp}/${u.maxHp}</span>
        </span>
      </div>`;
    })
    .join('');
  const extraCount = living.length > 6 ? `<span class="turn-more">+${living.length - 6}</span>` : '';

  const html = `
    <div class="turn-meta">
      <span class="round-pill">ROUND ${state.round}</span>
      <span class="phase-pill ${phaseCls}">${phaseText}</span>
    </div>
    <div class="turn-strip">${chips}${extraCount}</div>`;

  if (el._lastHtml !== html) {
    el._lastHtml = html;
    el.innerHTML = html;
  }
}

function renderPhaseBanner(el, state) {
  const hasMissBanner = state.callouts.some((c) => c.text.startsWith('MISS'));
  const visible =
    Boolean(state.banner && state.banner.timer > 0) &&
    !state.outcome &&
    !state.showHelp &&
    !state.showChapterMenu &&
    !hasMissBanner &&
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
      const dynTag = ab.supportsRicochet
        ? `RICOCHET +${(ab.ricochetBonusDmg ?? 3) + (active.bonusBankDmg || 0)} DMG`
        : ab.tag;
      return `<button class="ab-btn${sel}${disabled}" data-ab="${idx}" title="${ab.desc}">
        <div class="ab-top">
          <span class="ab-key">${ab.hotkey}</span>
          <span class="ab-name">${ab.name}</span>
        </div>
        <div class="ab-tag">${dynTag}</div>
      </button>`;
    })
    .join('');

  const canUndo = state.moveHistory.length > 0 && state.campaign.mode !== 'ironman';
  const passiveHtml = active.passive
    ? `<span class="passive-pill" title="${active.passive.desc}">★ ${active.passive.name}</span>`
    : '';
  const icon = CLASS_ICON_SVG[active.unitClass] || CLASS_ICON_SVG.vanguard;

  const html = `
    <div class="dock-head">
      <div class="dock-unit">
        <span class="dock-icon">${icon}</span>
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

/**
 * SHOT 4 SHOWPIECE: Sunlit Victory Modal with Per-Unit Squad Report (Kills, DMG, Combos, XP/Level-Up, MVP),
 * Bonus Contracts & Medals Earned, and 3-Card Permanent Squad Promotion Draft!
 */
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
  const report = state.battleReport || { rows: [], contracts: [], goldEarned: 0 };

  const medalsHtml = report.contracts
    .map((c) => {
      const cleanLabel = c.label.replace(/\s*\(\+\d+g\)$/, '');
      return `<span class="medal-pill${c.met ? ' met' : ''}">${c.met ? c.medal : '○'} ${cleanLabel} ${c.met ? `(+${c.reward}g)` : ''}</span>`;
    })
    .join('');

  const squadRowsHtml = report.rows
    .map((r) => {
      const icon = CLASS_ICON_SVG[r.unitClass] || CLASS_ICON_SVG.vanguard;
      const mvp = r.isMvp ? '<span class="mvp-badge">♛ MVP</span>' : '';
      const lvl = r.leveledUp ? `<span class="lvl-badge">LVL ${r.level} UP!</span>` : `<span class="xp-tag">LVL ${r.level}</span>`;
      return `<tr class="${r.isMvp ? 'mvp-row' : ''}">
        <td class="sq-hero"><span class="sq-ico">${icon}</span><strong>${r.name}</strong> <span class="sq-role">${r.role}</span> ${mvp}</td>
        <td><strong>${r.damage}</strong></td>
        <td><strong>${r.kills}</strong></td>
        <td><strong>${r.combos}</strong></td>
        <td class="sq-xp">+${r.xpGain} XP ${lvl}</td>
      </tr>`;
    })
    .join('');

  const draftHtml = isWin && state.draftOptions.length > 0
    ? `<div class="draft-section">
        <div class="draft-label">PERMANENT SQUAD PROMOTION DRAFT — CHOOSE 1 UPGRADE FOR NEXT CHAPTER</div>
        <div class="draft-grid">
          ${state.draftOptions
            .map((card) => {
              const picked = selectedId === card.id ? ' picked' : '';
              return `<button class="draft-card${picked}" data-promo="${card.id}">
                <div class="draft-top"><span class="draft-icon">${card.icon}</span><span class="draft-title">${card.title}</span></div>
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
          <div class="debrief-kicker">${state.mapMeta.act} · CH.${state.mapMeta.chapter}/12 — ${state.mapMeta.name.toUpperCase()}</div>
          <h2 class="debrief-title">${isWin ? 'VICTORY' : 'SQUAD FALLEN'} <span class="debrief-stars">${stars}</span></h2>
        </div>
        <div class="debrief-right-badges">
          <div class="gold-earned-pill">☀ +${report.goldEarned}g EARNED</div>
          <div class="survivor-badge">${state.outcome.survivors}/4 SURVIVED · R${state.round}</div>
        </div>
      </div>
      <div class="medals-row">${medalsHtml}</div>
      <table class="squad-report-table">
        <thead><tr><th>SQUAD REPORT</th><th>DMG</th><th>KILLS</th><th>COMBOS</th><th>PROGRESSION</th></tr></thead>
        <tbody>${squadRowsHtml}</tbody>
      </table>
      ${draftHtml}
      <div class="debrief-actions">
        <button class="secondary-btn" data-act="chapters">Atlas &amp; 12-Relic Armory</button>
        <button class="secondary-btn" data-act="replay">Replay</button>
        ${
          isWin && hasNext
            ? `<button class="primary-btn" data-act="next">Advance to Ch.${state.mapIndex + 2}: ${CAMPAIGN_MAPS[state.mapIndex + 1].name} →</button>`
            : ''
        }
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

/**
 * SHOT 3 SHOWPIECE: Full-Screen Warm Ivory-Terracotta CAMPAIGN ATLAS · 6-CLASS LOADOUT & 12-RELIC ARMORY!
 */
function renderAtlasArmoryModal(el, state, cb) {
  if (!state.showChapterMenu) {
    if (el._shown !== false) {
      el._shown = false;
      el.classList.remove('visible');
    }
    return;
  }

  const modePills = GAME_MODES.map((m) => {
    const act = state.campaign.mode === m.id ? ' active' : '';
    return `<button class="mode-pill${act}" data-mode="${m.id}" title="${m.desc}">${m.label}</button>`;
  }).join('');

  const acts = [
    { title: 'ACT I · SUNLIT AQUEDUCTS', cls: 'act-day', maps: CAMPAIGN_MAPS.slice(0, 4) },
    { title: 'ACT II · VOLCANIC KILNS', cls: 'act-sun', maps: CAMPAIGN_MAPS.slice(4, 8) },
    { title: 'ACT III · ARCHON CITADEL', cls: 'act-twi', maps: CAMPAIGN_MAPS.slice(8, 12) },
  ];

  const actsHtml = acts
    .map((act) => {
      const rows = act.maps
        .map((m) => {
          const idx = m.chapter - 1;
          const stars = state.campaign.chapterStars[idx] || 0;
          const cur = idx === state.mapIndex ? ' current' : '';
          const boss = m.isBossChapter ? '<span class="boss-tag">♛ BOSS</span>' : '';
          return `<button class="atlas-ch-btn${cur}" data-pick-map="${idx}">
            <span class="ach-num">CH.${m.chapter}</span>
            <span class="ach-name">${m.name}</span>
            ${boss}
            <span class="ach-stars">${stars > 0 ? '★'.repeat(stars) : '···'}</span>
          </button>`;
        })
        .join('');
      return `<div class="act-group ${act.cls}"><div class="act-head">${act.title}</div><div class="act-list">${rows}</div></div>`;
    })
    .join('');

  const rosterHtml = PLAYER_CLASS_ROSTER.map((r) => {
    const cls = UNIT_CLASSES[r.id];
    const drafted = state.campaign.activeSquad.includes(r.id);
    const shortTag = (t) => t.split('·')[0].trim();
    const skillRows = cls.abilities
      .map((a) => `<div class="hc-sk-row"><span class="hc-sk-k">${a.hotkey}</span><span class="hc-sk-n">${a.name}</span><span class="hc-sk-t">${shortTag(a.tag)}</span></div>`)
      .join('');
    return `<button class="hero-card${drafted ? ' drafted' : ''}" data-squad="${r.id}">
      <div class="hc-top">
        <canvas class="hero-portrait-cv" data-sil="${cls.silhouette}" width="44" height="50"></canvas>
        <div class="hc-meta">
          <div class="hc-head-row">
            <span class="hc-name">${r.heroName}</span>
            <span class="hc-draft-pill${drafted ? ' on' : ''}">${drafted ? 'DRAFTED ✓' : 'RESERVE'}</span>
          </div>
          <div class="hc-role">${cls.role}</div>
          <div class="hc-pass">★ ${cls.passive.name} · HP ${cls.maxHp} · MV ${cls.moveRange}</div>
        </div>
      </div>
      <div class="hc-skill-list">${skillRows}</div>
    </button>`;
  }).join('');

  const relicsHtml = ARMORY_RELICS.map((rel) => {
    const owned = state.campaign.ownedRelics.includes(rel.id);
    const eq = state.campaign.equippedRelics.includes(rel.id);
    const canAfford = state.campaign.gold >= rel.cost;
    const status = eq ? 'EQUIPPED ✓' : owned ? 'EQUIP' : `☀ ${rel.cost}g`;
    return `<button class="relic-card${eq ? ' equipped' : owned ? ' owned' : canAfford ? '' : ' locked'}" data-relic="${rel.id}" title="${rel.desc}">
      <div class="rc-top"><span class="rc-ico">${rel.icon}</span><span class="rc-name">${rel.name}</span></div>
      <div class="rc-delta">${rel.delta}</div>
      <div class="rc-foot"><span class="rc-sch">${rel.school}</span><span class="rc-cost">${status}</span></div>
    </button>`;
  }).join('');

  const html = `
    <div class="atlas-shell">
      <div class="atlas-top">
        <div>
          <div class="atlas-kicker">TERRACOTTA RICOCHET · 12 CHAPTERS · 6 HERO CLASSES · 12 RELICS · 3 PHASED BOSSES</div>
          <h2 class="atlas-title">Campaign Atlas, Squad Loadout &amp; Armory</h2>
        </div>
        <div class="atlas-controls">
          <div class="mode-group">${modePills}</div>
          <span class="atlas-gold">☀ ${state.campaign.gold}g · ${state.campaign.equippedRelics.length}/4 RELICS</span>
          <button class="primary-btn" data-act="close-chapters">Deploy Battle [Esc]</button>
        </div>
      </div>
      <div class="atlas-grid">
        <section class="atlas-col col-chapters">
          <div class="col-head"><span>12 CAMPAIGN CHAPTERS</span><strong>3 REGIONS · 3 BOSSES</strong></div>
          ${actsHtml}
        </section>
        <section class="atlas-col col-roster">
          <div class="col-head"><span>6 HERO CLASSES (18 SKILLS)</span><strong>${state.campaign.activeSquad.length}/6 DRAFTED</strong></div>
          <div class="roster-grid">${rosterHtml}</div>
        </section>
        <section class="atlas-col col-armory">
          <div class="col-head"><span>12 RELIC ARMORY</span><strong>LIVE STAT PREVIEW</strong></div>
          <div class="relic-grid">${relicsHtml}</div>
        </section>
      </div>
    </div>`;

  if (el._lastHtml !== html || !el._shown) {
    el._lastHtml = html;
    el._shown = true;
    el.innerHTML = html;
    el.classList.add('visible');

    // Render live full-color illustrated V4 miniatures onto all 6 Hero Loadout cards!
    el.querySelectorAll('.hero-portrait-cv').forEach((cv) => {
      const pctx = cv.getContext('2d');
      drawPortraitMiniature(pctx, cv.dataset.sil, true, cv.width, cv.height);
    });

    el.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => cb.onSetMode(b.dataset.mode)));
    el.querySelectorAll('[data-pick-map]').forEach((b) => b.addEventListener('click', () => cb.onSelectMap(Number(b.dataset.pickMap))));
    el.querySelectorAll('[data-squad]').forEach((b) => b.addEventListener('click', () => cb.onToggleSquad(b.dataset.squad)));
    el.querySelectorAll('[data-relic]').forEach((b) => b.addEventListener('click', () => cb.onToggleRelic(b.dataset.relic)));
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
        <div class="help-box"><strong>⌖ Bank Shots &amp; Mirror Pillars</strong><span>Bounce shots off Fluted Pillars, Parapets, or Lyra's Deployable Mirror Pillars to bypass Full Cover (-40%) for +3/+4 Bank DMG!</span></div>
        <div class="help-box"><strong>⛨ Friendly-Fire Shoves</strong><span>Watch crimson Enemy Intent lanes. Shove enemies into another foe's sniper lane for REDIRECTED FRIENDLY FIRE +7!</span></div>
        <div class="help-box"><strong>⚡ Wet Canals &amp; Oil Amphorae</strong><span>Cobalt Arc chains across SOAKED targets &amp; Brass Pylons (+4 DMG). Dorian lobs fresh Oil Amphorae for 3x3 blasts!</span></div>
        <div class="help-box"><strong>⌨ Controls</strong><span>[1][2][3] Skills · [C] Campaign Atlas, 6-Class Loadout &amp; 12-Relic Armory · [T] Threat Zone · [Z] Undo · [Space] End Turn.</span></div>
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
