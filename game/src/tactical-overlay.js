/**
 * Non-occluding tactical overlays: corner-bracket move ranges, dark-cased Bank-Shot &
 * Crossfire trajectories, crossed-out blocked LOS indicator, oversized Shove arrows,
 * high-contrast MISS! COVER callouts, and the itemized upper-right Damage Forecast card.
 */

import { TILE_H, TILE_W, drawDiamond, gridToScreen, rectsOverlap, roundRect } from './iso-projection.js';
import { getTile } from './grid-rules.js';

export function drawRangeOverlays(ctx, state, originX, originY, zoom) {
  const { map, moveRange, attackRange, hoveredTile, forecast, telegraphs, units, time } = state;
  const hw = TILE_W * 0.5 * zoom;
  const hh = TILE_H * 0.5 * zoom;

  // 1. Movement tiles: crisp ivory-aqua corner brackets (distinct from Cobalt Canal water, never hides tiles!)
  for (const m of moveRange.values()) {
    const tile = getTile(map, m.x, m.y);
    if (!tile) continue;
    const pos = gridToScreen(m.x, m.y, tile.elev, originX, originY, zoom);
    const cy = pos.y + (tile.type === 'canal' ? 8 * zoom : 0);
    drawDiamond(ctx, pos.x, cy, hw * 0.88, hh * 0.88);
    ctx.fillStyle = 'rgba(130, 238, 255, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(182, 248, 255, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 2. Attack / Ability target tiles (distinct warm coral/gold target reticles)
  for (const a of attackRange.values()) {
    const tile = getTile(map, a.x, a.y);
    if (!tile) continue;
    const hasEnemy = units.some((u) => u.hp > 0 && u.team === 'enemy' && u.x === a.x && u.y === a.y);
    const isAmphora = tile.type === 'amphora';
    if (!hasEnemy && !isAmphora) continue;

    const pos = gridToScreen(a.x, a.y, tile.elev, originX, originY, zoom);
    const cy = pos.y + (tile.type === 'canal' ? 8 * zoom : 0);
    drawDiamond(ctx, pos.x, cy, hw * 0.90, hh * 0.90);
    ctx.fillStyle = a.bankShot && !a.direct ? 'rgba(255, 208, 68, 0.28)' : 'rgba(255, 92, 74, 0.26)';
    ctx.fill();
    ctx.strokeStyle = a.bankShot && !a.direct ? '#FFE066' : '#FF725C';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // 3. Overwatch watch zones
  for (const u of units) {
    if (u.hp <= 0 || !u.overwatch) continue;
    const ow = u.overwatch;
    for (let dy = -ow.radius; dy <= ow.radius; dy++) {
      for (let dx = -ow.radius; dx <= ow.radius; dx++) {
        const tile = getTile(map, ow.cx + dx, ow.cy + dy);
        if (!tile || tile.type === 'void' || tile.type === 'pillar') continue;
        const pos = gridToScreen(tile.x, tile.y, tile.elev, originX, originY, zoom);
        drawDiamond(ctx, pos.x, pos.y, hw * 0.84, hh * 0.84);
        ctx.fillStyle = 'rgba(248, 198, 68, 0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 220, 102, 0.78)';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // 4. Enemy Mortar Telegraphs
  for (const t of telegraphs) {
    const pulse = 0.65 + 0.35 * Math.sin(time * 5);
    for (let dy = -t.radius; dy <= t.radius; dy++) {
      for (let dx = -t.radius; dx <= t.radius; dx++) {
        const tile = getTile(map, t.cx + dx, t.cy + dy);
        if (!tile || tile.type === 'void' || tile.type === 'pillar') continue;
        const pos = gridToScreen(tile.x, tile.y, tile.elev, originX, originY, zoom);
        const cy = pos.y + (tile.type === 'canal' ? 8 * zoom : 0);
        drawDiamond(ctx, pos.x, cy, hw * 0.86, hh * 0.86);
        ctx.fillStyle = `rgba(235, 52, 64, ${0.18 + 0.1 * pulse})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 98, 98, ${0.72 + 0.25 * pulse})`;
        ctx.lineWidth = 1.9;
        ctx.stroke();
      }
    }
    const centerTile = getTile(map, t.cx, t.cy);
    if (centerTile) {
      const cp = gridToScreen(t.cx, t.cy, centerTile.elev, originX, originY, zoom);
      drawPillLabel(ctx, cp.x - hw * 0.35, cp.y + hh * 0.9, 'MORTAR -5', '#FFF0F0', 'rgba(154, 24, 34, 0.94)', zoom);
    }
  }

  // 5. Hovered tile highlight + dotted move path
  if (hoveredTile) {
    const tile = getTile(map, hoveredTile.x, hoveredTile.y);
    if (tile && tile.type !== 'void') {
      const pos = gridToScreen(tile.x, tile.y, tile.elev, originX, originY, zoom);
      const cy = pos.y + (tile.type === 'canal' ? 8 * zoom : 0);
      drawDiamond(ctx, pos.x, cy, hw * 0.94, hh * 0.94);
      ctx.strokeStyle = '#FFF7D6';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      const moveEntry = moveRange.get(`${tile.x},${tile.y}`);
      if (moveEntry && moveEntry.path.length > 1) {
        ctx.save();
        ctx.beginPath();
        moveEntry.path.forEach((step, idx) => {
          const st = getTile(map, step.x, step.y);
          const sp = gridToScreen(step.x, step.y, st?.elev ?? 0, originX, originY, zoom);
          if (idx === 0) ctx.moveTo(sp.x, sp.y - 4);
          else ctx.lineTo(sp.x, sp.y - 4);
        });
        ctx.strokeStyle = '#122238';
        ctx.lineWidth = 5.4;
        ctx.stroke();
        ctx.strokeStyle = '#9BF0FF';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }
  }

  // 6. Ground AoE preview highlight
  if (forecast && (forecast.mode === 'ground_aoe' || forecast.mode === 'overwatch')) {
    const c = forecast.targetTile;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tile = getTile(map, c.x + dx, c.y + dy);
        if (!tile || tile.type === 'void' || tile.type === 'pillar') continue;
        const pos = gridToScreen(tile.x, tile.y, tile.elev, originX, originY, zoom);
        drawDiamond(ctx, pos.x, pos.y, hw * 0.88, hh * 0.88);
        ctx.fillStyle = forecast.mode === 'overwatch' ? 'rgba(255, 214, 90, 0.28)' : 'rgba(42, 216, 250, 0.30)';
        ctx.fill();
        ctx.strokeStyle = forecast.mode === 'overwatch' ? '#FFE475' : '#72F0FF';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    }
  }
}

export function drawBankShotAndComboVectors(ctx, state, originX, originY, zoom, placedLabels) {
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

  // 1. Subtle red crossed-out direct LOS line showing WHY Bank Shot bends around cover!
  if (forecast.isBankShot && forecast.directBlockedAt) {
    const blk = forecast.directBlockedAt;
    const bt = getTile(map, blk.x, blk.y);
    const bp = gridToScreen(blk.x, blk.y, bt?.elev ?? 0, originX, originY, zoom);
    const bMid = { x: bp.x, y: bp.y - 18 * zoom };

    ctx.strokeStyle = 'rgba(255, 86, 86, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(bMid.x, bMid.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bold crimson X mark right on the blocking parapet/pillar
    ctx.strokeStyle = '#24080B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(bMid.x - 6, bMid.y - 6);
    ctx.lineTo(bMid.x + 6, bMid.y + 6);
    ctx.moveTo(bMid.x + 6, bMid.y - 6);
    ctx.lineTo(bMid.x - 6, bMid.y + 6);
    ctx.stroke();
    ctx.strokeStyle = '#FF5C66';
    ctx.lineWidth = 2.4;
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

      // Dark espresso casing for high contrast over sunlit stone
      ctx.strokeStyle = 'rgba(6, 22, 28, 0.85)';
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

      drawPillLabel(ctx, ctrlX, curveDown ? ctrlY + 12 * zoom : ctrlY - 12 * zoom, '+2 CROSSFIRE', '#062422', '#5CF7DF', zoom, placedLabels);
    });
  }

  // 3. Dark-cased Radiant GOLD Bank-Shot Ricochet Beam!
  if (forecast.isBankShot && forecast.bankShot) {
    const anchor = forecast.bankShot.anchorTile;
    const aTile = getTile(map, anchor.x, anchor.y);
    const bp = forecast.bankShot.bouncePos;
    const p1 = gridToScreen(bp.x, bp.y, aTile?.elev ?? 0, originX, originY, zoom);
    const mid = { x: p1.x, y: p1.y - 38 * zoom };

    // Dark outer casing so gold pops crisply over light travertine!
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(28, 16, 6, 0.85)';
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(mid.x, mid.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    // Warm golden glow body
    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Bright ivory animated flow core
    ctx.strokeStyle = '#FFF7BF';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -time * 46;
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead at target flank
    drawArrowHead(ctx, mid.x, mid.y, end.x, end.y, '#FFE470', 11 * zoom);

    // Multi-point golden ricochet starburst right on the Marble Pillar!
    const sparkR = (12 + Math.sin(time * 9) * 2.2) * zoom;
    ctx.fillStyle = '#FFE46B';
    ctx.strokeStyle = '#2B1806';
    ctx.lineWidth = 2.2;
    drawDiamond(ctx, mid.x, mid.y, sparkR, sparkR);
    ctx.fill();
    ctx.stroke();

    drawPillLabel(ctx, mid.x, mid.y - 26 * zoom, 'BANK SHOT +3', '#1C1204', '#FFD957', zoom, placedLabels);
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

  // 4. Oversized Dark-Outlined Blazing-Orange SHOVE Knockback Arrow + Blast Ring (legible at 256x160!)
  if (forecast.shoveInfo && forecast.target) {
    const sh = forecast.shoveInfo;
    const dx = Math.sign(forecast.target.x - forecast.origin.x);
    const dy = Math.sign(forecast.target.y - forecast.origin.y);
    const destTile = getTile(map, forecast.target.x + dx, forecast.target.y + dy);
    const dp = gridToScreen(forecast.target.x + dx, forecast.target.y + dy, destTile?.elev ?? dstTile.elev, originX, originY, zoom);

    if (sh.slamType === 'amphora') {
      // Glowing 3x3 blast ring around targeted Oil Amphora!
      const hw = TILE_W * 0.5 * zoom;
      const hh = TILE_H * 0.5 * zoom;
      ctx.strokeStyle = '#FF9C38';
      ctx.fillStyle = 'rgba(255, 132, 42, 0.24)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(dp.x, dp.y - 4, hw * 1.45, hh * 1.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.strokeStyle = '#2B1004';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y - 12);
    ctx.lineTo(dp.x, dp.y - 12);
    ctx.stroke();
    ctx.strokeStyle = '#FF9F38';
    ctx.lineWidth = 5.5;
    ctx.stroke();
    drawArrowHead(ctx, p2.x, p2.y - 12, dp.x, dp.y - 12, '#FFD266', 14 * zoom);

    drawPillLabel(ctx, dp.x, dp.y - 44 * zoom, sh.label, '#2B1104', '#FFAF42', zoom, placedLabels, true);
  }

  // 5. Thick Double-Layered Cobalt CHAIN-ARC Lightning Preview (legible at 256x160!)
  if (forecast.chainTargets && forecast.chainTargets.length > 0) {
    for (const link of forecast.chainTargets) {
      const tA = getTile(map, link.from.x, link.from.y);
      const tB = getTile(map, link.to.x, link.to.y);
      const pA = gridToScreen(link.from.x, link.from.y, tA?.elev ?? 0, originX, originY, zoom);
      const pB = gridToScreen(link.to.x, link.to.y, tB?.elev ?? 0, originX, originY, zoom);
      drawLightningBolt(ctx, pA.x, pA.y - 22 * zoom, pB.x, pB.y - 22 * zoom, '#072838', 8.5);
      drawLightningBolt(ctx, pA.x, pA.y - 22 * zoom, pB.x, pB.y - 22 * zoom, '#5EF2FF', 4.4);
      drawLightningBolt(ctx, pA.x, pA.y - 22 * zoom, pB.x, pB.y - 22 * zoom, '#E6FDFF', 1.8);
      drawPillLabel(ctx, (pA.x + pB.x) * 0.5 + 42 * zoom, (pA.y + pB.y) * 0.5, 'CHAIN ARC +4', '#05222E', '#62F2FF', zoom, placedLabels, true);
    }
  }

  ctx.restore();
}

export function drawCombatVfxAndCallouts(ctx, state, originX, originY, zoom, placedLabels) {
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
      drawLightningBolt(ctx, p0.x, p0.y - 25 * zoom, p2.x, p2.y - 25 * zoom, '#72F5FF', 4.5);
    } else if (fx.kind === 'miss_spark') {
      const tTile = getTile(map, fx.to.x, fx.to.y);
      const p = gridToScreen(fx.to.x, fx.to.y, tTile?.elev ?? 0, originX, originY, zoom);
      ctx.strokeStyle = '#FFD568';
      ctx.lineWidth = 3.2;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + t * 1.2;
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
    const fontSize = isMiss || c.big ? 14.5 : 12;
    ctx.font = `900 ${Math.round(fontSize * zoom)}px system-ui, sans-serif`;
    const padX = isMiss ? 13 : 9;
    const tw = ctx.measureText(c.text).width + padX * 2;
    const th = isMiss ? 28 : 22;
    let cy = p.y - (isMiss ? 106 : 82) * zoom + c.dy;
    let cxPos = Math.max(tw * 0.5 + 14, Math.min(736 - tw * 0.5, p.x));
    if (placedLabels) {
      const rect = { x: cxPos - tw * 0.5 - 2, y: cy - th * 0.5 - 2, w: tw + 4, h: th + 4 };
      for (const off of [0, -28, -54, 28]) {
        rect.y = cy + off - th * 0.5 - 2;
        if (!placedLabels.some((r) => rectsOverlap(r, rect))) {
          cy += off;
          break;
        }
      }
      placedLabels.push({ x: cxPos - tw * 0.5 - 2, y: cy - th * 0.5 - 2, w: tw + 4, h: th + 4 });
    }
    ctx.fillStyle = isMiss ? 'rgba(34, 14, 8, 0.96)' : 'rgba(11, 18, 32, 0.92)';
    roundRect(ctx, cxPos - tw * 0.5, cy - th * 0.5, tw, th, 8);
    ctx.fill();
    ctx.strokeStyle = c.color;
    ctx.lineWidth = isMiss ? 2.4 : 1.7;
    ctx.stroke();
    ctx.fillStyle = c.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.text, cxPos, cy + 0.5);
    ctx.restore();
  }
}

export function drawFloatingDamageForecast(ctx, state, canvasW, originX, originY, zoom) {
  const { forecast, map } = state;
  if (!forecast || !forecast.valid) return;
  const tile = getTile(map, forecast.targetTile.x, forecast.targetTile.y);
  if (!tile) return;

  const anchor = gridToScreen(forecast.targetTile.x, forecast.targetTile.y, tile.elev, originX, originY, zoom);
  const cardW = 248;
  const modRows = Math.min(4, forecast.modifiers?.length || 1);
  const cardH = 104 + modRows * 16;

  // Dock cleanly in upper-right open Mediterranean sky
  const x = canvasW - cardW - 12;
  const y = 68;

  ctx.save();
  ctx.strokeStyle = forecast.isBankShot ? 'rgba(255, 218, 88, 0.55)' : 'rgba(104, 200, 255, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x, y + 36);
  ctx.lineTo(anchor.x + 20, anchor.y - 30 * zoom);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(10, 17, 32, 0.95)';
  roundRect(ctx, x, y, cardW, cardH, 11);
  ctx.fill();
  ctx.strokeStyle = forecast.isBankShot ? '#FFD957' : forecast.isLethal ? '#FF755C' : '#65C8FF';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillStyle = '#F7EBD5';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(forecast.ability.name.toUpperCase(), x + 12, y + 10);

  if (forecast.isLethal) {
    ctx.fillStyle = '#FF525E';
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

  // Crisp itemized Damage Math formula pill!
  ctx.fillStyle = 'rgba(255, 217, 87, 0.14)';
  roundRect(ctx, x + 10, y + 69, cardW - 20, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#FFE48C';
  ctx.font = '800 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(forecast.dmgFormula || `${forecast.totalDamage} DMG`, x + cardW * 0.5, y + 73);

  // Itemized Hit-Chance breakdown rows
  let ry = y + 94;
  ctx.font = '600 10.5px system-ui, sans-serif';
  for (const mod of (forecast.modifiers || []).slice(0, 4)) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#C7D8EB';
    ctx.fillText(mod.label, x + 12, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = mod.kind === 'neg' ? '#FF7F70' : mod.kind === 'combo' ? '#FFD757' : '#73F2B3';
    const sign = mod.kind === 'base' ? '' : mod.delta > 0 ? '+' : '';
    ctx.fillText(`${sign}${mod.delta}%`, x + cardW - 12, ry);
    ry += 16;
  }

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

function drawLightningBolt(ctx, x1, y1, x2, y2, color, width) {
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

function drawPillLabel(ctx, x, y, text, fg, bg, zoom, placedLabels = null, boldLarge = false) {
  ctx.save();
  ctx.font = `900 ${Math.round((boldLarge ? 11.2 : 9.8) * zoom)}px system-ui, sans-serif`;
  const padX = (boldLarge ? 9 : 7) * zoom;
  const w = ctx.measureText(text).width + padX * 2;
  const h = (boldLarge ? 21 : 18) * zoom;
  let py = y;
  if (placedLabels) {
    const rect = { x: x - w * 0.5 - 2, y: py - h * 0.5 - 2, w: w + 4, h: h + 4 };
    for (const off of [0, -22, 22, -44, 44]) {
      rect.y = y + off - h * 0.5 - 2;
      if (!placedLabels.some((r) => rectsOverlap(r, rect))) {
        py = y + off;
        break;
      }
    }
    placedLabels.push({ x: x - w * 0.5 - 2, y: py - h * 0.5 - 2, w: w + 4, h: h + 4 });
  }
  ctx.fillStyle = bg;
  roundRect(ctx, x - w * 0.5, py - h * 0.5, w, h, 8 * zoom);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 14, 24, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, py + 0.5);
  ctx.restore();
}
