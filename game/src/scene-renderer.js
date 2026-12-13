/**
 * Top-level battlefield render pipeline coordinating backdrop, tiles, props,
 * distinct character silhouettes, tactical overlays, VFX, and forecast card.
 */

import { getActiveUnit } from './turn-order.js';
import { getTile } from './grid-rules.js';
import { getBoardOrigin, gridToScreen } from './iso-projection.js';
import { drawArchitecturalProp, drawIsometricTileGrid, drawMediterraneanBackdrop } from './board-renderer.js';
import { drawDistinctUnitSilhouette } from './unit-renderer.js';
import {
  drawBankShotAndComboVectors,
  drawCombatVfxAndCallouts,
  drawFloatingDamageForecast,
  drawRangeOverlays,
} from './tactical-overlay.js';

export function renderBattlefield(ctx, state, width, height) {
  const { map, units, camera, forecast, time } = state;
  const zoom = camera?.zoom || 1;
  const { originX, originY } = getBoardOrigin(width, height, map, camera);

  drawMediterraneanBackdrop(ctx, width, height, map.palette, time);
  drawIsometricTileGrid(ctx, state, originX, originY, zoom);
  drawRangeOverlays(ctx, state, originX, originY, zoom);

  const activeUnit = getActiveUnit(state);
  const activeAnchor = forecast?.isBankShot ? forecast.bankShot?.anchorTile : null;
  const renderables = [];

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const tile = map.tiles[y][x];
      if (!tile || tile.type === 'void') continue;
      if (tile.type === 'pillar' || tile.type === 'parapet' || tile.type === 'amphora' || tile.type === 'olive') {
        renderables.push({ kind: 'prop', depth: x + y + 0.1, tile });
      }
    }
  }
  for (const u of units) {
    if (u.hp <= 0) continue;
    renderables.push({ kind: 'unit', depth: u.anim.renderX + u.anim.renderY + 0.35, unit: u });
  }
  renderables.sort((a, b) => a.depth - b.depth);

  // Reserve upper-right forecast card and active ricochet bounce vertex so labels never clip!
  const placedLabels = [];
  if (forecast && forecast.valid) {
    placedLabels.push({ x: width - 264, y: 64, w: 260, h: 196 });
    if (forecast.isBankShot && forecast.bankShot) {
      const aTile = getTile(map, forecast.bankShot.anchorTile.x, forecast.bankShot.anchorTile.y);
      const bp = gridToScreen(forecast.bankShot.bouncePos.x, forecast.bankShot.bouncePos.y, aTile?.elev ?? 0, originX, originY, zoom);
      placedLabels.push({ x: bp.x - 20, y: bp.y - 54 * zoom, w: 40, h: 36 * zoom });
    }
  }

  for (const item of renderables) {
    if (item.kind === 'prop') {
      const t = item.tile;
      const p = gridToScreen(t.x, t.y, t.elev, originX, originY, zoom);
      const isAnchor = Boolean(activeAnchor && activeAnchor.x === t.x && activeAnchor.y === t.y);
      drawArchitecturalProp(ctx, t, p.x, p.y, zoom, isAnchor, time);
    } else {
      const u = item.unit;
      const tile = getTile(map, Math.round(u.anim.renderX), Math.round(u.anim.renderY));
      const p = gridToScreen(u.anim.renderX, u.anim.renderY, tile?.elev ?? 0, originX, originY, zoom);
      const cy = p.y + (tile?.type === 'canal' ? 7 * zoom : 0);
      drawDistinctUnitSilhouette(ctx, u, p.x, cy, zoom, activeUnit?.id === u.id, forecast, time, placedLabels);
    }
  }

  drawBankShotAndComboVectors(ctx, state, originX, originY, zoom, placedLabels);
  drawCombatVfxAndCallouts(ctx, state, originX, originY, zoom, placedLabels);
  drawFloatingDamageForecast(ctx, state, width, originX, originY, zoom);
}
