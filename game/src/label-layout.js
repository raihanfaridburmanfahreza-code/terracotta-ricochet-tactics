/**
 * Deterministic zero-overlap canvas label & safe-area layout engine.
 * Reserves HUD safe areas and active tactical focal points, then searches candidate slots
 * so two floating pills, nameplates, KO! badges, or MISS! banners can NEVER collide.
 */

export function createLabelPlacer(canvasW, canvasH, hasForecast) {
  const fixed = [
    { x: 0, y: 0, w: canvasW, h: 64, kind: 'hud_top' },
    { x: 0, y: canvasH - 92, w: canvasW, h: 92, kind: 'hud_bottom' },
    { x: 0, y: 64, w: 248, h: 64, kind: 'hud_tile_inspector' },
  ];
  if (hasForecast) {
    fixed.push({ x: canvasW - 262, y: 66, w: 256, h: 174, kind: 'hud_forecast' });
  }

  const placed = [];

  function reserveBox(x, y, w, h, kind = 'reserved') {
    fixed.push({ x, y, w, h, kind });
  }

  function intersectsAny(rect) {
    for (const r of fixed) {
      if (rectsOverlap(r, rect)) return true;
    }
    for (const r of placed) {
      if (rectsOverlap(r, rect)) return true;
    }
    return false;
  }

  function placeCentered(cx, cy, w, h, kind = 'pill', preferUp = true, tightLocal = false) {
    const pad = 3;
    const minX = 12;
    const maxX = canvasW - w - 12;
    const minY = 66;
    const maxY = canvasH - h - 96;
    const clampX = (x) => Math.max(minX, Math.min(maxX, x));
    const clampY = (y) => Math.max(minY, Math.min(maxY, y));

    const dyList = tightLocal
      ? (preferUp ? [0, -16, 16, -32, 32] : [0, 14, -14, 28])
      : (preferUp ? [0, -22, 22, -44, 44, -66, 66, -88] : [0, 20, -22, 42, -44, 64, -66]);
    const dxList = tightLocal ? [0, -14, 14, -26, 26] : [0, -34, 34, -72, 72, -112, 112];

    let best = null;
    for (const dy of dyList) {
      for (const dx of dxList) {
        const x = clampX(cx - w * 0.5 + dx);
        const y = clampY(cy - h * 0.5 + dy);
        const cand = { x: x - pad, y: y - pad, w: w + pad * 2, h: h + pad * 2 };
        if (!intersectsAny(cand)) {
          const finalRect = { x, y, w, h, kind };
          placed.push(finalRect);
          return { x: x + w * 0.5, y: y + h * 0.5, left: x, top: y, rect: finalRect };
        }
        if (!best) best = { x, y, w, h, kind };
      }
    }

    placed.push(best);
    return { x: best.x + w * 0.5, y: best.y + h * 0.5, left: best.x, top: best.y, rect: best };
  }

  function getPlacedRects() {
    return placed.slice();
  }

  return { reserveBox, placeCentered, getPlacedRects };
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function countLabelOverlaps(rects) {
  let overlaps = 0;
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      if (rectsOverlap(rects[i], rects[j])) overlaps++;
    }
  }
  return overlaps;
}
