/**
 * Tactical action trajectory previews (Bank-Shot golden pillar bounce + blocked LOS X,
 * Cyan Crossfire arcs, Friendly-Fire & Amphora Shove vectors, Cobalt Chain-Arc lightning)
 * plus the upper-right itemized Damage Forecast card.
 */

import { TILE_H, TILE_W, drawDiamond, gridToScreen, roundRect } from './iso-projection.js';
import { getTile } from './grid-rules.js';

export function drawTrajectoryPreviews(ctx, state, originX, originY, zoom, placer) {
  const { forecast, map, time } = state;
  if (!forecast || !forecast.valid) return;

  const srcTile = getTile(map, forecast.origin.x, forecast.origin.y);
  const dstTile = getTile(map, forecast.targetTile.x, forecast.targetTile.y);
  if (!srcTile || !dstTile) return;

  const p0 = gridToScreen(forecast.origin.x, forecast.origin.y, srcTile.elev, originX, originY, zoom);
  const p2 = gridToScreen(forecast.targetTile.x, forecast.targetTile.y, dstTile.elev, originX, originY, zoom);
  const start = { x: p0.x, y: p0.y - 30 * zoom };
  const end = { x: p2.x, y: p2.y - 26 * zoom };

  ctx.save();

  // 1. Crossed-out crimson direct LOS segment showing WHY Bank Shot bends around cover
  if (forecast.isBankShot && forecast.directBlockedAt) {
    const blk = forecast.directBlockedAt;
    const bt = getTile(map, blk.x, blk.y);
    const bp = gridToScreen(blk.x, blk.y, bt?.elev ?? 0, originX, originY, zoom);
    const bMid = { x: bp.x, y: bp.y - 18 * zoom };

    ctx.strokeStyle = 'rgba(220, 42, 52, 0.82)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(bMid.x, bMid.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#24080B';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(bMid.x - 6.5, bMid.y - 6.5);
    ctx.lineTo(bMid.x + 6.5, bMid.y + 6.5);
    ctx.moveTo(bMid.x + 6.5, bMid.y - 6.5);
    ctx.lineTo(bMid.x - 6.5, bMid.y + 6.5);
    ctx.stroke();
    ctx.strokeStyle = '#FF5C66';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  // 2. Dark-cased Cyan CROSSFIRE Assist Tethers
  if (forecast.crossfireAllies && forecast.crossfireAllies.length > 0) {
    forecast.crossfireAllies.forEach((ally, idx) => {
      const at = getTile(map, ally.x, ally.y);
      const ap = gridToScreen(ally.x, ally.y, at?.elev ?? 0, originX, originY, zoom);
      const aStart = { x: ap.x, y: ap.y - 26 * zoom };
      const ctrlX = (aStart.x + end.x) * 0.5;
      const curveDown = forecast.isBankShot || idx % 2 === 1;
      const ctrlY = curveDown ? Math.max(aStart.y, end.y) + 28 * zoom : Math.min(aStart.y, end.y) - 24 * zoom;

      ctx.strokeStyle = 'rgba(6, 22, 28, 0.86)';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(aStart.x, aStart.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, end.x, end.y);
      ctx.stroke();

      ctx.strokeStyle = '#5CF7DF';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      ctx.lineDashOffset = -time * 38;
      ctx.stroke();
      ctx.setLineDash([]);

      drawPlacedPill(ctx, ctrlX, curveDown ? ctrlY + 12 * zoom : ctrlY - 12 * zoom, `+${forecast.cfPerAlly} CROSSFIRE`, '#062422', '#5CF7DF', zoom, placer, false);
    });
  }

  // 3. Dark-cased Radiant GOLD Bank-Shot Ricochet Beam
  if (forecast.isBankShot && forecast.bankShot) {
    const anchor = forecast.bankShot.anchorTile;
    const aTile = getTile(map, anchor.x, anchor.y);
    const bp = forecast.bankShot.bouncePos;
    const p1 = gridToScreen(bp.x, bp.y, aTile?.elev ?? 0, originX, originY, zoom);
    const mid = { x: p1.x - 4 * zoom, y: p1.y - 45 * zoom };

    // Stop Bank Shot arrowhead 14px before target chest so tip never touches HP bar!
    const bAng = Math.atan2(end.y - mid.y, end.x - mid.x);
    const tipX = end.x - Math.cos(bAng) * 14 * zoom;
    const tipY = end.y - Math.sin(bAng) * 14 * zoom;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(28, 16, 6, 0.88)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(mid.x, mid.y);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#F7BC2E';
    ctx.lineWidth = 5.4;
    ctx.stroke();

    ctx.strokeStyle = '#FFF9C6';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -time * 46;
    ctx.stroke();
    ctx.setLineDash([]);

    drawArrowHead(ctx, mid.x, mid.y, tipX, tipY, '#FFE470', 11.5 * zoom);

    const sparkR = (12 + Math.sin(time * 9) * 2.2) * zoom;
    ctx.fillStyle = '#FFE46B';
    ctx.strokeStyle = '#2B1806';
    ctx.lineWidth = 2.2;
    drawDiamond(ctx, mid.x, mid.y, sparkR, sparkR);
    ctx.fill();
    ctx.stroke();

    const bBonus = forecast.bankBonusDmg || 3;
    drawPlacedPill(ctx, mid.x, mid.y - 26 * zoom, `BANK SHOT +${bBonus}`, '#1C1204', '#FFD957', zoom, placer, true);
  } else if (forecast.mode === 'unit' || forecast.mode === 'amphora') {
    ctx.strokeStyle = 'rgba(20, 14, 8, 0.72)';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.strokeStyle = '#FFD068';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -time * 32;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 4. Oversized Blazing-Orange SHOVE Knockback Arrow (Friendly-Fire Redirect / Amphora Blast / Wall Slam!)
  if (forecast.shoveInfo && forecast.target) {
    const sh = forecast.shoveInfo;
    const dx = Math.sign(forecast.target.x - forecast.origin.x);
    const dy = Math.sign(forecast.target.y - forecast.origin.y);
    const destTile = getTile(map, forecast.target.x + dx, forecast.target.y + dy);
    const dp = gridToScreen(forecast.target.x + dx, forecast.target.y + dy, destTile?.elev ?? dstTile.elev, originX, originY, zoom);

    if (sh.slamType === 'amphora' || sh.slamType === 'friendly_fire') {
      const hw = TILE_W * 0.5 * zoom;
      const hh = TILE_H * 0.5 * zoom;
      ctx.strokeStyle = sh.slamType === 'friendly_fire' ? '#FF5266' : '#FF9C38';
      ctx.fillStyle = sh.slamType === 'friendly_fire' ? 'rgba(255, 72, 92, 0.28)' : 'rgba(255, 132, 42, 0.24)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(dp.x, dp.y - 4, hw * 1.25, hh * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.strokeStyle = '#2B1004';
    ctx.lineWidth = 10.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y - 12);
    ctx.lineTo(dp.x, dp.y - 12);
    ctx.stroke();
    ctx.strokeStyle = sh.slamType === 'friendly_fire' ? '#FF7538' : '#FFA038';
    ctx.lineWidth = 5.6;
    ctx.stroke();
    drawArrowHead(ctx, p2.x, p2.y - 12, dp.x, dp.y - 12, '#FFE066', 14.5 * zoom);

    const isFF = sh.slamType === 'friendly_fire';
    const pillText = isFF ? `FRIENDLY FIRE +${sh.bonusDmg}!` : sh.label;
    const bg = isFF ? '#1D060C' : '#FFAF42';
    const fg = isFF ? '#FFE46B' : '#2B1104';
    const stroke = isFF ? '#FFE46B' : null;
    drawPlacedPill(ctx, dp.x, dp.y - 44 * zoom, pillText, fg, bg, zoom, placer, true, stroke);
  }

  // 5. Thick Double-Layered Cobalt CHAIN-ARC Lightning Preview
  if (forecast.chainTargets && forecast.chainTargets.length > 0) {
    for (const link of forecast.chainTargets) {
      const tA = getTile(map, link.from.x, link.from.y);
      const tB = getTile(map, link.to.x, link.to.y);
      const pA = gridToScreen(link.from.x, link.from.y, tA?.elev ?? 0, originX, originY, zoom);
      const pB = gridToScreen(link.to.x, link.to.y, tB?.elev ?? 0, originX, originY, zoom);
      drawLightningBolt(ctx, pA.x, pA.y - 22 * zoom, pB.x, pB.y - 22 * zoom, '#072838', 8.5);
      drawLightningBolt(ctx, pA.x, pA.y - 22 * zoom, pB.x, pB.y - 22 * zoom, '#5EF2FF', 4.4);
      drawLightningBolt(ctx, pA.x, pA.y - 22 * zoom, pB.x, pB.y - 22 * zoom, '#E6FDFF', 1.8);
      drawPlacedPill(ctx, (pA.x + pB.x) * 0.5 + 48 * zoom, (pA.y + pB.y) * 0.5, `CHAIN ARC +${forecast.chainDmg}`, '#05222E', '#62F2FF', zoom, placer, true);
    }
  }

  ctx.restore();
}

export function drawFloatingDamageForecast(ctx, state, canvasW, originX, originY, zoom) {
  const { forecast, map } = state;
  if (!forecast || !forecast.valid) return;
  const tile = getTile(map, forecast.targetTile.x, forecast.targetTile.y);
  if (!tile) return;

  const cardW = 254;
  const modRows = Math.min(4, forecast.modifiers?.length || 1);
  const cardH = 122 + modRows * 16;
  const x = canvasW - cardW - 12;
  const y = 68;

  ctx.save();
  // Warm Mediterranean bronze-espresso forecast glass (no stray yellow connector line across board!)
  ctx.fillStyle = 'rgba(34, 22, 16, 0.94)';
  roundRect(ctx, x, y, cardW, cardH, 11);
  ctx.fill();
  ctx.strokeStyle = forecast.isBankShot ? '#F5C45A' : forecast.isLethal ? '#FF7B5C' : '#E8B86A';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillStyle = '#F7EBD5';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(forecast.ability.name.toUpperCase(), x + 12, y + 10);

  if (forecast.isLethal) {
    ctx.fillStyle = '#E63946';
    roundRect(ctx, x + cardW - 44, y + 8, 32, 17, 5);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.font = '900 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KO!', x + cardW - 28, y + 11.5);
  } else if (forecast.isBankShot) {
    ctx.fillStyle = '#FFD957';
    roundRect(ctx, x + cardW - 76, y + 8, 64, 17, 5);
    ctx.fill();
    ctx.fillStyle = '#1B1408';
    ctx.font = '900 9.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RICOCHET', x + cardW - 44, y + 11.5);
  }

  const hitColor = forecast.hitChance >= 85 ? '#5CF2AA' : forecast.hitChance >= 65 ? '#FFD957' : '#FF7A68';
  ctx.textAlign = 'left';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillStyle = hitColor;
  ctx.fillText(`${forecast.hitChance}%`, x + 12, y + 29);
  ctx.font = '700 9.5px system-ui, sans-serif';
  ctx.fillStyle = '#9DB4CF';
  ctx.fillText('HIT CHANCE', x + 12, y + 54);

  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillStyle = '#FFD966';
  ctx.fillText(`${forecast.totalDamage}`, x + 98, y + 29);
  ctx.font = '700 9.5px system-ui, sans-serif';
  ctx.fillStyle = '#9DB4CF';
  ctx.fillText('TOTAL DMG', x + 98, y + 54);

  if (forecast.target) {
    const afterHp = Math.max(0, forecast.target.hp - forecast.totalDamage);
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillStyle = '#ECF2FA';
    ctx.textAlign = 'right';
    ctx.fillText(forecast.target.name, x + cardW - 12, y + 32);
    ctx.font = '700 10.5px system-ui, sans-serif';
    ctx.fillStyle = afterHp === 0 ? '#FF7566' : '#A9C2DE';
    ctx.fillText(`HP ${forecast.target.hp} -> ${afterHp}`, x + cardW - 12, y + 48);
  }

  ctx.fillStyle = 'rgba(255, 217, 87, 0.14)';
  roundRect(ctx, x + 10, y + 69, cardW - 20, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#FFE48C';
  ctx.font = '800 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(forecast.dmgFormula || `${forecast.totalDamage} DMG`, x + cardW * 0.5, y + 73);

  let ry = y + 104;
  ctx.font = '800 8.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#E6B96E';
  ctx.fillText('WHY THESE NUMBERS', x + 12, y + 90);
  ctx.font = '600 10.5px system-ui, sans-serif';
  for (const mod of (forecast.modifiers || []).slice(0, 4)) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F5E7D2';
    ctx.fillText(mod.label, x + 12, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = mod.kind === 'neg' ? '#FF8070' : mod.kind === 'combo' ? '#FFE066' : '#7BF5B8';
    const sign = mod.kind === 'base' ? '' : mod.delta > 0 ? '+' : '';
    ctx.fillText(`${sign}${mod.delta}%`, x + cardW - 12, ry);
    ry += 16;
  }
  ctx.restore();
}

export function drawLightningBolt(ctx, x1, y1, x2, y2, color, width) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const segs = 5;
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const jitter = (i % 2 === 0 ? 1 : -1) * 9;
    ctx.lineTo(x1 + (x2 - x1) * t + jitter * 0.45, y1 + (y2 - y1) * t + jitter);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawArrowHead(ctx, x1, y1, x2, y2, color, size) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#241004';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(ang - 0.48), y2 - size * Math.sin(ang - 0.48));
  ctx.lineTo(x2 - size * Math.cos(ang + 0.48), y2 - size * Math.sin(ang + 0.48));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPlacedPill(ctx, x, y, text, fg, bg, zoom, placer, boldLarge, strokeColor = null) {
  ctx.save();
  ctx.font = `900 ${Math.round((boldLarge ? 11.4 : 9.6) * zoom)}px system-ui, sans-serif`;
  const padX = (boldLarge ? 10 : 7) * zoom;
  const w = ctx.measureText(text).width + padX * 2;
  const h = (boldLarge ? 22 : 17.5) * zoom;
  const slot = placer.placeCentered(x, y, w, h, 'trajectory_pill', true);
  ctx.fillStyle = bg;
  roundRect(ctx, slot.left, slot.top, w, h, 7 * zoom);
  ctx.fill();
  ctx.strokeStyle = strokeColor || 'rgba(10, 14, 24, 0.90)';
  ctx.lineWidth = strokeColor ? 2.1 : 1.6;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, slot.x, slot.y + 0.5);
  ctx.restore();
}
