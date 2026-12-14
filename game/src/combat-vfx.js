/**
 * Combat VFX (bank-shot beams, lightning arcs, cover deflection sparks, amphora blast waves)
 * and high-contrast explicit Roll-Audit miss callouts routed through LabelPlacer.
 */

import { gridToScreen, roundRect } from './iso-projection.js';
import { getTile } from './grid-rules.js';
import { drawLightningBolt } from './trajectory-preview.js';

export function drawCombatVfxAndCallouts(ctx, state, originX, originY, zoom, placer) {
  const { map, vfx, callouts } = state;

  for (const fx of vfx) {
    const t = Math.min(1, fx.age / fx.duration);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);

    if (fx.kind === 'bank_shot' || fx.kind === 'shot' || fx.kind === 'crossfire') {
      const fTile = getTile(map, fx.from.x, fx.from.y);
      const tTile = getTile(map, fx.to.x, fx.to.y);
      const p0 = gridToScreen(fx.from.x, fx.from.y, fTile?.elev ?? 0, originX, originY, zoom);
      const p2 = gridToScreen(fx.to.x, fx.to.y, tTile?.elev ?? 0, originX, originY, zoom);
      ctx.strokeStyle = fx.color || '#FFE16B';
      ctx.lineWidth = 5 * (1 - t * 0.4);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y - 28 * zoom);
      if (fx.bounce) {
        const bTile = getTile(map, Math.round(fx.bounce.x), Math.round(fx.bounce.y));
        const p1 = gridToScreen(fx.bounce.x, fx.bounce.y, bTile?.elev ?? 0, originX, originY, zoom);
        ctx.lineTo(p1.x, p1.y - 34 * zoom);
      }
      ctx.lineTo(p2.x, p2.y - 26 * zoom);
      ctx.stroke();
    } else if (fx.kind === 'lightning') {
      const fTile = getTile(map, fx.from.x, fx.from.y);
      const tTile = getTile(map, fx.to.x, fx.to.y);
      const p0 = gridToScreen(fx.from.x, fx.from.y, fTile?.elev ?? 0, originX, originY, zoom);
      const p2 = gridToScreen(fx.to.x, fx.to.y, tTile?.elev ?? 0, originX, originY, zoom);
      drawLightningBolt(ctx, p0.x, p0.y - 25 * zoom, p2.x, p2.y - 25 * zoom, '#72F5FF', 4.6);
    } else if (fx.kind === 'miss_spark') {
      const tTile = getTile(map, fx.to.x, fx.to.y);
      const p = gridToScreen(fx.to.x, fx.to.y, tTile?.elev ?? 0, originX, originY, zoom);
      ctx.strokeStyle = '#FFD968';
      ctx.lineWidth = 3.2;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + t * 1.1;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(ang) * (6 + t * 14) * zoom, p.y - 26 * zoom + Math.sin(ang) * (6 + t * 14) * zoom);
        ctx.lineTo(p.x + Math.cos(ang) * (15 + t * 24) * zoom, p.y - 26 * zoom + Math.sin(ang) * (15 + t * 24) * zoom);
        ctx.stroke();
      }
    } else if (fx.kind === 'explosion' || fx.kind === 'splash') {
      const cTile = getTile(map, fx.x ?? fx.to.x, fx.y ?? fx.to.y);
      const p = gridToScreen(fx.x ?? fx.to.x, fx.y ?? fx.to.y, cTile?.elev ?? 0, originX, originY, zoom);
      ctx.strokeStyle = fx.kind === 'splash' ? '#58E4FF' : '#FF9436';
      ctx.lineWidth = 6 * (1 - t);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 8 * zoom, (22 + t * 68) * zoom, (11 + t * 34) * zoom, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const c of callouts) {
    const tile = getTile(map, c.x, c.y);
    const p = gridToScreen(c.x, c.y, tile?.elev ?? 0, originX, originY, zoom);
    const alpha = Math.min(1, (1 - c.age / c.duration) * 2.5);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    const isMiss = c.text.startsWith('MISS');
    const fontSize = isMiss ? 14 : c.big ? 13 : 11.8;
    ctx.font = `900 ${Math.round(fontSize * zoom)}px system-ui, sans-serif`;
    const padX = isMiss ? 14 : 9;
    const tw = Math.max(isMiss ? 220 : 0, ctx.measureText(c.text).width + padX * 2);
    const th = isMiss ? 40 : 21;
    const desiredY = p.y - (isMiss ? 118 : 84) * zoom + c.dy;

    const slot = placer.placeCentered(p.x, desiredY, tw, th, isMiss ? 'miss_callout' : 'callout', true);
    ctx.fillStyle = isMiss ? 'rgba(38, 16, 10, 0.96)' : 'rgba(28, 18, 14, 0.92)';
    roundRect(ctx, slot.left, slot.top, tw, th, 8);
    ctx.fill();
    ctx.strokeStyle = c.color;
    ctx.lineWidth = isMiss ? 2.2 : 1.6;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isMiss) {
      ctx.fillStyle = '#FF9C8A';
      ctx.font = `900 ${Math.round(9 * zoom)}px system-ui, sans-serif`;
      ctx.fillText('WHY THE SHOT MISSED', slot.x, slot.top + 11 * zoom);
      ctx.fillStyle = c.color;
      ctx.font = `900 ${Math.round(fontSize * zoom)}px system-ui, sans-serif`;
      ctx.fillText(c.text, slot.x, slot.top + 27 * zoom);
    } else {
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, slot.x, slot.y + 0.5);
    }
    ctx.restore();
  }
}
