/**
 * Top-level battlefield scene coordinator combining sunlit Mediterranean backdrops,
 * elevation tiles, layered miniatures, zero-overlap badges, enemy intents, and VFX.
 */

import { getActiveUnit } from './turn-order.js';
import { getTile } from './grid-rules.js';
import { getBoardOrigin, gridToScreen } from './iso-projection.js';
import { createLabelPlacer } from './label-layout.js';
import { drawUnitHudBadges, reserveUnitBadgeSlots } from './unit-badges.js';
import { drawRangeAndIntentOverlays } from './range-overlay.js';
import { drawFloatingDamageForecast, drawTrajectoryPreviews } from './trajectory-preview.js';
import { drawCombatVfxAndCallouts } from './combat-vfx.js';
import { drawArchitecturalProp, drawIsometricTileGrid, drawMediterraneanBackdrop } from './board-renderer.js';
import { drawLayeredUnitMiniature } from './unit-sprites.js';

export function renderBattlefield(ctx, state, width, height) {
  const { map, units, camera, forecast, time } = state;
  const zoom = camera?.zoom || 1;
  const { originX, originY } = getBoardOrigin(width, height, map, camera);

  drawMediterraneanBackdrop(ctx, width, height, map.palette, time);
  drawIsometricTileGrid(ctx, state, originX, originY, zoom);

  const hasForecast = Boolean(forecast && forecast.valid);
  const placer = createLabelPlacer(width, height, hasForecast);

  // Reserve Bank-Shot bounce anchor & golden beam midpoint corridor BEFORE placing any badges
  if (hasForecast && forecast.isBankShot && forecast.bankShot) {
    const aTile = getTile(map, forecast.bankShot.anchorTile.x, forecast.bankShot.anchorTile.y);
    const bp = gridToScreen(forecast.bankShot.bouncePos.x, forecast.bankShot.bouncePos.y, aTile?.elev ?? 0, originX, originY, zoom);
    placer.reserveBox(bp.x - 22, bp.y - 54 * zoom, 44, 38 * zoom, 'bank_anchor');
    const sTile = getTile(map, forecast.origin.x, forecast.origin.y);
    const tTile = getTile(map, forecast.targetTile.x, forecast.targetTile.y);
    if (sTile && tTile) {
      const sp = gridToScreen(forecast.origin.x, forecast.origin.y, sTile.elev, originX, originY, zoom);
      const tp = gridToScreen(forecast.targetTile.x, forecast.targetTile.y, tTile.elev, originX, originY, zoom);
      const m1x = (sp.x + bp.x) * 0.5;
      const m1y = ((sp.y - 30 * zoom) + (bp.y - 38 * zoom)) * 0.5;
      const m2x = (bp.x + tp.x) * 0.5;
      const m2y = ((bp.y - 38 * zoom) + (tp.y - 26 * zoom)) * 0.5;
      placer.reserveBox(m1x - 26, m1y - 12, 52, 24, 'bank_leg1');
      placer.reserveBox(m2x - 26, m2y - 12, 52, 24, 'bank_leg2');
    }
  }

  const activeUnit = getActiveUnit(state);
  const activeAnchor = forecast?.isBankShot ? forecast.bankShot?.anchorTile : null;

  // Pre-compute unit screen positions & reserve unit badge slots FIRST so enemy intent pills
  // route cleanly around unit nameplates and pedestal SOAK/MARK/GUARD status badges!
  const unitPositions = [];
  for (const u of units) {
    if (u.hp <= 0) continue;
    const tile = getTile(map, Math.round(u.anim.renderX), Math.round(u.anim.renderY));
    const p = gridToScreen(u.anim.renderX, u.anim.renderY, tile?.elev ?? 0, originX, originY, zoom);
    const cy = p.y + (tile?.type === 'canal' ? 7 * zoom : 0);
    unitPositions.push({ unit: u, cx: p.x, cy });
  }
  const badgeLayouts = reserveUnitBadgeSlots(ctx, unitPositions, zoom, activeUnit?.id, forecast, placer);

  drawRangeAndIntentOverlays(ctx, state, originX, originY, zoom, placer);

  const renderables = [];

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const tile = map.tiles[y][x];
      if (!tile || tile.type === 'void') continue;
      if (
        tile.type === 'pillar' ||
        tile.type === 'mirror' ||
        tile.type === 'parapet' ||
        tile.type === 'amphora' ||
        tile.type === 'olive' ||
        tile.type === 'pylon'
      ) {
        renderables.push({ kind: 'prop', depth: x + y + 0.1, tile });
      }
    }
  }
  for (const up of unitPositions) {
    renderables.push({ kind: 'unit', depth: up.unit.anim.renderX + up.unit.anim.renderY + 0.35, up });
  }
  renderables.sort((a, b) => a.depth - b.depth);

  // Pass 1: Draw all props & layered character miniatures in true depth order
  for (const item of renderables) {
    if (item.kind === 'prop') {
      const t = item.tile;
      const p = gridToScreen(t.x, t.y, t.elev, originX, originY, zoom);
      const isAnchor = Boolean(activeAnchor && activeAnchor.x === t.x && activeAnchor.y === t.y);
      drawArchitecturalProp(ctx, t, p.x, p.y, zoom, isAnchor, map.palette, time);
    } else {
      const { unit: u, cx, cy } = item.up;
      drawLayeredUnitMiniature(ctx, u, cx, cy, zoom, activeUnit?.id === u.id, time);
    }
  }

  // Pass 2: Paint trajectories BEHIND badges, then paint unit badges OVER trajectories!
  drawTrajectoryPreviews(ctx, state, originX, originY, zoom, placer);
  for (const layout of badgeLayouts) {
    drawUnitHudBadges(ctx, layout, zoom, forecast, time);
  }
  drawCombatVfxAndCallouts(ctx, state, originX, originY, zoom, placer);
  drawFloatingDamageForecast(ctx, state, width, originX, originY, zoom);

  // Record placed label rects for live automated QA zero-overlap verification
  state.lastLabelRects = placer.getPlacedRects();
}
