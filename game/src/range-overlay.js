/**
 * Non-occluding tactical range overlays (crisp isometric borders + thin washes),
 * Enemy Intent Telegraphs projected on the grid, [T] Threat Zone overlay,
 * and XCOM-style directional Half/Full Cover shield emblems on hovered/occupied tiles.
 */

import { TILE_H, TILE_W, drawDiamond, gridToScreen, roundRect } from './iso-projection.js';
import { getTile } from './grid-rules.js';
import { getDirectionalCoverShields } from './cover-los.js';
import { getActiveUnit } from './turn-order.js';

export function drawRangeAndIntentOverlays(ctx, state, originX, originY, zoom, placer) {
  const { map, moveRange, attackRange, hoveredTile, forecast, telegraphs, enemyIntents, threatTiles, showThreatZone, units, time } = state;
  const hw = TILE_W * 0.5 * zoom;
  const hh = TILE_H * 0.5 * zoom;

  // 1. Optional [T] Enemy Threat Zone red border wash
  if (showThreatZone && threatTiles) {
    for (const [key] of threatTiles.entries()) {
      const [x, y] = key.split(',').map(Number);
      const tile = getTile(map, x, y);
      if (!tile) continue;
      const p = gridToScreen(x, y, tile.elev, originX, originY, zoom);
      drawDiamond(ctx, p.x, p.y, hw * 0.90, hh * 0.90);
      ctx.fillStyle = 'rgba(232, 52, 68, 0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 102, 112, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // 2. Non-occluding Move Range (crisp dashed cerulean-white perimeter + thin 14% wash)
  for (const m of moveRange.values()) {
    const tile = getTile(map, m.x, m.y);
    if (!tile) continue;
    const pos = gridToScreen(m.x, m.y, tile.elev, originX, originY, zoom);
    const cy = pos.y + (tile.type === 'canal' ? 8 * zoom : 0);
    drawDiamond(ctx, pos.x, cy, hw * 0.88, hh * 0.88);
    ctx.fillStyle = 'rgba(32, 168, 240, 0.14)';
    ctx.fill();
    ctx.strokeStyle = '#1E78C8';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.strokeStyle = '#B8F4FF';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 3. Targetable Enemy / Amphora tiles (clean coral or gold rim, zero tile washout!)
  for (const a of attackRange.values()) {
    const tile = getTile(map, a.x, a.y);
    if (!tile) continue;
    const hasEnemy = units.some((u) => u.hp > 0 && u.team === 'enemy' && u.x === a.x && u.y === a.y);
    const isAmphora = tile.type === 'amphora';
    if (!hasEnemy && !isAmphora) continue;

    const pos = gridToScreen(a.x, a.y, tile.elev, originX, originY, zoom);
    const cy = pos.y + (tile.type === 'canal' ? 8 * zoom : 0);
    drawDiamond(ctx, pos.x, cy, hw * 0.90, hh * 0.90);
    ctx.fillStyle = a.bankShot && !a.direct ? 'rgba(255, 208, 68, 0.24)' : 'rgba(235, 68, 56, 0.22)';
    ctx.fill();
    ctx.strokeStyle = a.bankShot && !a.direct ? '#FFE066' : '#FF5C52';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // 4. Overwatch Zones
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
        ctx.strokeStyle = '#FFD95C';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // 5. ENEMY INTENT TELEGRAPHS ON GRID (thin crimson threat lanes + damage badges!)
  for (const intent of enemyIntents || []) {
    const fTile = getTile(map, intent.from.x, intent.from.y);
    const tTile = getTile(map, intent.target.x, intent.target.y);
    if (!fTile || !tTile) continue;

    // Highlight every lane tile softly so Friendly-Fire Shove lanes are instantly legible!
    if (intent.kind === 'ranged') {
      for (const pt of intent.lineTiles) {
        const lt = getTile(map, pt.x, pt.y);
        if (!lt || lt.type === 'void' || lt.type === 'pillar') continue;
        const lp = gridToScreen(pt.x, pt.y, lt.elev, originX, originY, zoom);
        drawDiamond(ctx, lp.x, lp.y, hw * 0.80, hh * 0.80);
        ctx.fillStyle = 'rgba(235, 52, 68, 0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 88, 96, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    const p0 = gridToScreen(intent.from.x, intent.from.y, fTile.elev, originX, originY, zoom);
    const p1 = gridToScreen(intent.target.x, intent.target.y, tTile.elev, originX, originY, zoom);
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 4, 10, 0.86)';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y - 16 * zoom);
    ctx.lineTo(p1.x, p1.y - 14 * zoom);
    ctx.stroke();
    ctx.strokeStyle = '#FF5E6A';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 4]);
    ctx.lineDashOffset = -time * 28;
    ctx.stroke();
    ctx.setLineDash([]);

    // Crisp crimson intent arrowhead near target end
    const ang = Math.atan2((p1.y - 14 * zoom) - (p0.y - 16 * zoom), p1.x - p0.x);
    const ax = p1.x - Math.cos(ang) * 18 * zoom;
    const ay = (p1.y - 14 * zoom) - Math.sin(ang) * 18 * zoom;
    const asz = 9 * zoom;
    ctx.fillStyle = '#FF5E6A';
    ctx.strokeStyle = '#24040A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - asz * Math.cos(ang - 0.5), ay - asz * Math.sin(ang - 0.5));
    ctx.lineTo(ax - asz * Math.cos(ang + 0.5), ay - asz * Math.sin(ang + 0.5));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Compact red intent damage badge along the lane
    const midX = p0.x * 0.35 + p1.x * 0.65;
    const midY = (p0.y - 14) * 0.35 + (p1.y - 14) * 0.65;
    const badgeText = `⚡${intent.damage}`;
    const slot = placer.placeCentered(midX, midY, 34 * zoom, 15 * zoom, `intent_${intent.enemyId}`, false);
    ctx.fillStyle = 'rgba(156, 20, 36, 0.94)';
    roundRect(ctx, slot.left, slot.top, 34 * zoom, 15 * zoom, 5);
    ctx.fill();
    ctx.strokeStyle = '#FFA4AC';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#FFF';
    ctx.font = `900 ${Math.round(9 * zoom)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, slot.x, slot.y + 0.5);
    ctx.restore();
  }

  // 6. Enemy Mortar Telegraphs (3x3 crimson hazard zones)
  for (const t of telegraphs) {
    const pulse = 0.65 + 0.35 * Math.sin(time * 5);
    for (let dy = -t.radius; dy <= t.radius; dy++) {
      for (let dx = -t.radius; dx <= t.radius; dx++) {
        const tile = getTile(map, t.cx + dx, t.cy + dy);
        if (!tile || tile.type === 'void' || tile.type === 'pillar') continue;
        const pos = gridToScreen(tile.x, tile.y, tile.elev, originX, originY, zoom);
        const cy = pos.y + (tile.type === 'canal' ? 8 * zoom : 0);
        drawDiamond(ctx, pos.x, cy, hw * 0.86, hh * 0.86);
        ctx.fillStyle = `rgba(225, 42, 56, ${0.18 + 0.08 * pulse})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 86, 94, ${0.76 + 0.2 * pulse})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }
    const centerTile = getTile(map, t.cx, t.cy);
    if (centerTile) {
      const cp = gridToScreen(t.cx, t.cy, centerTile.elev, originX, originY, zoom);
      const tagTxt = t.label || `MORTAR -${t.damage}`;
      const tagW = Math.max(72, tagTxt.length * 6.5 + 14) * zoom;
      const slot = placer.placeCentered(cp.x - hw * 0.2, cp.y + hh * 0.85, tagW, 18 * zoom, 'mortar_tag', false);
      ctx.save();
      ctx.fillStyle = 'rgba(154, 22, 34, 0.95)';
      roundRect(ctx, slot.left, slot.top, tagW, 18 * zoom, 6);
      ctx.fill();
      ctx.strokeStyle = '#FFB2B8';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#FFF2F2';
      ctx.font = `900 ${Math.round(9.2 * zoom)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagTxt, slot.x, slot.y + 0.5);
      ctx.restore();
    }
  }

  // 7. XCOM-style Directional Cover Shields on hovered tile & covered player units!
  const coverInspectPositions = [];
  if (hoveredTile) coverInspectPositions.push(hoveredTile);
  for (const u of units) {
    if (u.hp > 0 && u.team === 'player') coverInspectPositions.push({ x: u.x, y: u.y });
  }
  const drawnShieldKeys = new Set();
  for (const pos of coverInspectPositions) {
    const key = `${pos.x},${pos.y}`;
    if (drawnShieldKeys.has(key)) continue;
    drawnShieldKeys.add(key);
    const tile = getTile(map, pos.x, pos.y);
    if (!tile || tile.type === 'void') continue;
    const shields = getDirectionalCoverShields(map, units, pos.x, pos.y);
    if (shields.length === 0) continue;
    const center = gridToScreen(pos.x, pos.y, tile.elev, originX, originY, zoom);
    for (const sh of shields) {
      const edgePt = gridToScreen(pos.x + sh.dx * 0.44, pos.y + sh.dy * 0.44, tile.elev, originX, originY, zoom);
      drawXcomCoverShield(ctx, edgePt.x, edgePt.y - 6 * zoom, sh.level === 'full', zoom);
    }
    if (hoveredTile && hoveredTile.x === pos.x && hoveredTile.y === pos.y && center) {
      // subtle crisp hovered diamond border
    }
  }

  // 8. Hovered tile reticle & move path
  if (hoveredTile) {
    const tile = getTile(map, hoveredTile.x, hoveredTile.y);
    if (tile && tile.type !== 'void') {
      const pos = gridToScreen(tile.x, tile.y, tile.elev, originX, originY, zoom);
      const cy = pos.y + (tile.type === 'canal' ? 8 * zoom : 0);
      drawDiamond(ctx, pos.x, cy, hw * 0.94, hh * 0.94);
      ctx.strokeStyle = '#FFF9D6';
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
        ctx.strokeStyle = '#0F223A';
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

  // 9. Ground AoE preview ring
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

  // Highlight active unit tile cleanly
  const active = getActiveUnit(state);
  if (active && active.team === 'player') {
    const at = getTile(map, active.x, active.y);
    if (at) {
      const ap = gridToScreen(active.x, active.y, at.elev, originX, originY, zoom);
      drawDiamond(ctx, ap.x, ap.y, hw * 0.92, hh * 0.92);
      ctx.strokeStyle = 'rgba(255, 226, 98, 0.88)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }
}

function drawXcomCoverShield(ctx, x, y, isFull, zoom) {
  const s = 6.5 * zoom;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - s, y - s * 0.9);
  ctx.lineTo(x + s, y - s * 0.9);
  ctx.lineTo(x + s * 0.9, y + s * 0.2);
  ctx.lineTo(x, y + s * 1.1);
  ctx.lineTo(x - s * 0.9, y + s * 0.2);
  ctx.closePath();
  ctx.fillStyle = 'rgba(12, 22, 38, 0.90)';
  ctx.fill();
  ctx.strokeStyle = '#E8F7FF';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = isFull ? '#40D4FF' : '#52B4FF';
  ctx.beginPath();
  if (isFull) {
    ctx.moveTo(x - s * 0.72, y - s * 0.68);
    ctx.lineTo(x + s * 0.72, y - s * 0.68);
    ctx.lineTo(x + s * 0.64, y + s * 0.14);
    ctx.lineTo(x, y + s * 0.82);
    ctx.lineTo(x - s * 0.64, y + s * 0.14);
  } else {
    ctx.moveTo(x - s * 0.72, y - s * 0.68);
    ctx.lineTo(x, y - s * 0.68);
    ctx.lineTo(x, y + s * 0.82);
    ctx.lineTo(x - s * 0.64, y + s * 0.14);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
