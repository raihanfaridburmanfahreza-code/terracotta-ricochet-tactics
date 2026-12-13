/**
 * Keyboard and pointer interaction controls: tile picking, hover damage forecast,
 * move/attack execution, move-undo hotkey, and smooth camera panning/zooming.
 */

import { pickTileAtScreen } from './iso-projection.js';

export function screenToGridTile(canvas, clientX, clientY, state) {
  const rect = canvas.getBoundingClientRect();
  return pickTileAtScreen(clientX - rect.left, clientY - rect.top, rect.width, rect.height, state.map, state.camera);
}

export function bindKeyboardAndPointerControls(canvas, getState, handlers) {
  let dragging = false;
  let dragStart = { x: 0, y: 0 };
  let camStart = { x: 0, y: 0 };
  let movedWhileDrag = false;

  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.button === 2 || ev.button === 1) {
      dragging = true;
      movedWhileDrag = false;
      dragStart = { x: ev.clientX, y: ev.clientY };
      const st = getState();
      camStart = { x: st.camera.x, y: st.camera.y };
      return;
    }
    if (ev.button === 0) {
      const tile = screenToGridTile(canvas, ev.clientX, ev.clientY, getState());
      if (tile) handlers.onTileClick(tile);
    }
  });

  canvas.addEventListener('pointermove', (ev) => {
    const st = getState();
    if (dragging) {
      const dx = ev.clientX - dragStart.x;
      const dy = ev.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 4) movedWhileDrag = true;
      st.camera.x = Math.max(-180, Math.min(180, camStart.x + dx));
      st.camera.y = Math.max(-120, Math.min(120, camStart.y + dy));
      return;
    }
    const tile = screenToGridTile(canvas, ev.clientX, ev.clientY, st);
    const prev = st.hoveredTile;
    if ((tile?.x ?? -1) !== (prev?.x ?? -1) || (tile?.y ?? -1) !== (prev?.y ?? -1)) {
      handlers.onTileHover(tile);
    }
  });

  window.addEventListener('pointerup', () => {
    dragging = false;
    movedWhileDrag = false;
  });

  canvas.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    if (!movedWhileDrag) handlers.onUndo();
  });

  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const st = getState();
    st.camera.zoom = Math.max(0.84, Math.min(1.24, st.camera.zoom + (ev.deltaY > 0 ? -0.07 : 0.07)));
  }, { passive: false });

  window.addEventListener('keydown', (ev) => {
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    const st = getState();
    const key = ev.key.toLowerCase();

    if (key === '1') handlers.onSelectAbility(0);
    else if (key === '2') handlers.onSelectAbility(1);
    else if (key === 'z') handlers.onUndo();
    else if (key === ' ' || key === 'enter') {
      ev.preventDefault();
      handlers.onEndTurn();
    } else if (key === 'r') handlers.onRestart();
    else if (key === 'm') handlers.onToggleMute();
    else if (key === '?' || key === 'h') handlers.onToggleHelp();
    else if (key === 'escape' && st.showHelp) handlers.onToggleHelp();
    else if (key === '0') {
      st.camera.x = 0;
      st.camera.y = 0;
      st.camera.zoom = 1;
    } else if (key === 'arrowleft' || key === 'a') st.camera.x = Math.min(180, st.camera.x + 28);
    else if (key === 'arrowright' || key === 'd') st.camera.x = Math.max(-180, st.camera.x - 28);
    else if (key === 'arrowup' || key === 'w') st.camera.y = Math.min(120, st.camera.y + 24);
    else if (key === 'arrowdown' || key === 's') st.camera.y = Math.max(-120, st.camera.y - 24);
  });
}
