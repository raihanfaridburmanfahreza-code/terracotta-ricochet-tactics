/**
 * Battlefield pointer & keyboard controller: isometric tile picking, skill switching (1-3),
 * threat-zone toggle (T), chapter selector (C), move undo (Z), and camera pan/zoom.
 */

import { getActiveUnit } from './turn-order.js';
import { pickTileAtScreen } from './iso-projection.js';
import { tileKey } from './grid-rules.js';

export function attachBattlefieldInput(canvas, getState, actions) {
  let dragStart = null;
  let dragged = false;

  const getCanvasPoint = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
      w: rect.width,
      h: rect.height,
    };
  };

  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.button === 2) {
      actions.onCancel();
      return;
    }
    dragStart = { x: ev.clientX, y: ev.clientY };
    dragged = false;
  });

  canvas.addEventListener('pointermove', (ev) => {
    const state = getState();
    if (!state || state.outcome || state.showHelp || state.showChapterMenu) return;

    if (dragStart && (ev.buttons & 1)) {
      const dx = ev.clientX - dragStart.x;
      const dy = ev.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 8) dragged = true;
      if (dragged) {
        state.camera.x = Math.max(-220, Math.min(220, state.camera.x + dx));
        state.camera.y = Math.max(-160, Math.min(160, state.camera.y + dy));
        dragStart = { x: ev.clientX, y: ev.clientY };
        return;
      }
    }

    const pt = getCanvasPoint(ev);
    const tile = pickTileAtScreen(pt.x, pt.y, pt.w, pt.h, state.map, state.camera);
    const prev = state.hoveredTile;
    if (tile) {
      if (!prev || prev.x !== tile.x || prev.y !== tile.y) {
        actions.onHoverTile(tile);
      }
    }
  });

  canvas.addEventListener('pointerup', (ev) => {
    const wasDragged = dragged;
    dragStart = null;
    dragged = false;
    if (wasDragged || ev.button !== 0) return;

    const state = getState();
    if (!state || state.outcome || state.showHelp || state.showChapterMenu) return;
    const active = getActiveUnit(state);
    if (!active || active.team !== 'player') return;

    const pt = getCanvasPoint(ev);
    const tile = pickTileAtScreen(pt.x, pt.y, pt.w, pt.h, state.map, state.camera);
    if (!tile) return;

    const key = tileKey(tile.x, tile.y);
    if (state.attackRange.has(key)) {
      actions.onAttackTile(tile.x, tile.y);
      return;
    }
    if (state.moveRange.has(key)) {
      actions.onMoveTile(tile.x, tile.y);
    }
  });

  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  canvas.addEventListener(
    'wheel',
    (ev) => {
      const state = getState();
      if (!state || state.showHelp || state.showChapterMenu) return;
      ev.preventDefault();
      const delta = ev.deltaY > 0 ? -0.06 : 0.06;
      state.camera.zoom = Math.max(0.84, Math.min(1.22, state.camera.zoom + delta));
    },
    { passive: false },
  );

  window.addEventListener('keydown', (ev) => {
    const state = getState();
    if (!state) return;
    const key = ev.key.toLowerCase();

    if (key === 'escape') {
      actions.onCancel();
      return;
    }
    if (key === '?' || key === 'h') {
      actions.onToggleHelp();
      return;
    }
    if (key === 'c') {
      actions.onToggleChapters();
      return;
    }
    if (key === 'm') {
      actions.onToggleMute();
      return;
    }
    if (key === 'r') {
      actions.onRestart();
      return;
    }
    if (state.outcome || state.showHelp || state.showChapterMenu) return;

    if (key === '1' || key === '2' || key === '3') {
      actions.onSelectAbility(Number(key) - 1);
    } else if (key === 't') {
      actions.onToggleThreat();
    } else if (key === 'z') {
      actions.onUndo();
    } else if (key === ' ' || key === 'enter') {
      ev.preventDefault();
      actions.onEndTurn();
    } else if (key === 'arrowleft' || key === 'a') {
      state.camera.x = Math.min(220, state.camera.x + 28);
    } else if (key === 'arrowright' || key === 'd') {
      state.camera.x = Math.max(-220, state.camera.x - 28);
    } else if (key === 'arrowup' || key === 'w') {
      state.camera.y = Math.min(160, state.camera.y + 24);
    } else if (key === 'arrowdown' || key === 's') {
      state.camera.y = Math.max(-160, state.camera.y - 24);
    }
  });
}
