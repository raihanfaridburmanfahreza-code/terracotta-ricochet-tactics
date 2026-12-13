/**
 * Isometric projection math, board framing, screen-to-grid picking, and shared geometry helpers.
 */

export const TILE_W = 94;
export const TILE_H = 47;
export const ELEV_H = 23;
export const PLINTH_H = 19;

export function getBoardOrigin(canvasW, canvasH, map, camera) {
  const halfW = TILE_W * 0.5;
  const halfH = TILE_H * 0.5;
  const minIsoX = -(map.height - 1) * halfW;
  const maxIsoX = (map.width - 1) * halfW;
  const maxIsoY = (map.width + map.height - 2) * halfH;
  const originX = canvasW * 0.5 - (minIsoX + maxIsoX) * 0.5 - 12 + (camera?.x || 0);
  const originY = canvasH * 0.5 - maxIsoY * 0.5 + 16 + (camera?.y || 0);
  return { originX, originY };
}

export function gridToScreen(gx, gy, elev, originX, originY, zoom = 1) {
  const sx = originX + (gx - gy) * (TILE_W * 0.5) * zoom;
  const sy = originY + (gx + gy) * (TILE_H * 0.5) * zoom - elev * ELEV_H * zoom;
  return { x: sx, y: sy };
}

export function pickTileAtScreen(px, py, canvasW, canvasH, map, camera) {
  const zoom = camera?.zoom || 1;
  const { originX, originY } = getBoardOrigin(canvasW, canvasH, map, camera);
  let best = null;
  let bestDepth = -Infinity;

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const tile = map.tiles[y][x];
      if (!tile || tile.type === 'void') continue;
      const c = gridToScreen(x, y, tile.elev, originX, originY, zoom);
      const dx = Math.abs(px - c.x) / (TILE_W * 0.5 * zoom);
      const dy = Math.abs(py - c.y) / (TILE_H * 0.5 * zoom);
      if (dx + dy <= 1.05) {
        const depth = x + y + tile.elev * 0.6;
        if (depth > bestDepth) {
          bestDepth = depth;
          best = { x, y };
        }
      }
    }
  }
  return best;
}

export function drawDiamond(ctx, cx, cy, hw, hh) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
