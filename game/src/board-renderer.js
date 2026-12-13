/**
 * Sunlit Mediterranean backdrop, handcrafted travertine & terracotta tile geometry,
 * cliff strata shading, shimmering cobalt canals, and architectural cover/ricochet props.
 */

import { ELEV_H, PLINTH_H, TILE_H, TILE_W, drawDiamond, gridToScreen } from './iso-projection.js';

export function drawMediterraneanBackdrop(ctx, w, h, palette, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, palette.skyTop);
  bg.addColorStop(0.55, palette.skyMid);
  bg.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Warm Mediterranean sun halo from upper-left
  const sun = ctx.createRadialGradient(w * 0.14, h * 0.16, 18, w * 0.16, h * 0.2, w * 0.62);
  sun.addColorStop(0, palette.sunGlow);
  sun.addColorStop(0.52, 'rgba(255, 200, 128, 0.08)');
  sun.addColorStop(1, 'rgba(20, 34, 62, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Distant sunlit aqueduct colonnade silhouette framing the horizon
  ctx.save();
  ctx.fillStyle = palette.archTint || 'rgba(255, 232, 188, 0.075)';
  const archY = h * 0.20;
  ctx.fillRect(0, archY, w, 5);
  ctx.fillRect(0, archY + 8, w, 2);
  for (let ax = 44; ax < w; ax += 92) {
    ctx.beginPath();
    ctx.arc(ax, archY + 34, 28, Math.PI, 0);
    ctx.lineTo(ax + 40, archY + 34);
    ctx.lineTo(ax + 40, archY + 8);
    ctx.lineTo(ax - 40, archY + 8);
    ctx.lineTo(ax - 40, archY + 34);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting golden sunlit dust motes
  ctx.fillStyle = 'rgba(255, 236, 192, 0.26)';
  for (let i = 0; i < 18; i++) {
    const mx = ((i * 191 + time * (6 + (i % 4) * 2)) % (w + 40)) - 20;
    const my = ((i * 89 + Math.sin(time * 0.7 + i) * 14) % (h * 0.86)) + 28;
    ctx.beginPath();
    ctx.arc(mx, my, 1.1 + (i % 3) * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawIsometricTileGrid(ctx, state, originX, originY, zoom) {
  const { map, time } = state;
  const pal = map.palette;
  const hw = TILE_W * 0.5 * zoom;
  const hh = TILE_H * 0.5 * zoom;
  const eh = ELEV_H * zoom;
  const plinth = PLINTH_H * zoom;

  // Grounded diorama drop shadow under board footprint
  ctx.save();
  const topPt = gridToScreen(0, 0, 0, originX, originY, zoom);
  const rightPt = gridToScreen(map.width - 1, 0, 0, originX, originY, zoom);
  const botPt = gridToScreen(map.width - 1, map.height - 1, 0, originX, originY, zoom);
  const leftPt = gridToScreen(0, map.height - 1, 0, originX, originY, zoom);
  ctx.beginPath();
  ctx.moveTo(topPt.x, topPt.y - hh + plinth + 18);
  ctx.lineTo(rightPt.x + hw + 12, rightPt.y + plinth + 18);
  ctx.lineTo(botPt.x, botPt.y + hh + plinth + 26);
  ctx.lineTo(leftPt.x - hw - 12, leftPt.y + plinth + 18);
  ctx.closePath();
  ctx.fillStyle = 'rgba(6, 10, 22, 0.44)';
  ctx.fill();
  ctx.restore();

  for (let sum = 0; sum <= map.width + map.height - 2; sum++) {
    for (let x = 0; x < map.width; x++) {
      const y = sum - x;
      if (y < 0 || y >= map.height) continue;
      const tile = map.tiles[y][x];
      if (!tile || tile.type === 'void') continue;

      const isCanal = tile.type === 'canal';
      const recess = isCanal ? 8 * zoom : 0;
      const pos = gridToScreen(x, y, tile.elev, originX, originY, zoom);
      const cx = pos.x;
      const cy = pos.y + recess;
      const baseDepth = tile.elev * eh + plinth - recess;

      // Extruded terracotta & limestone cliff faces with strata lines
      const leftFace = tile.elev > 0 ? pal.cliffLeft : '#BC916A';
      const rightFace = tile.elev > 0 ? pal.cliffRight : '#8F684A';

      ctx.beginPath();
      ctx.moveTo(cx - hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx, cy + hh + baseDepth);
      ctx.lineTo(cx - hw, cy + baseDepth);
      ctx.closePath();
      ctx.fillStyle = isCanal ? '#144B70' : leftFace;
      ctx.fill();
      ctx.strokeStyle = 'rgba(46, 22, 12, 0.36)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx, cy + hh + baseDepth);
      ctx.lineTo(cx + hw, cy + baseDepth);
      ctx.closePath();
      ctx.fillStyle = isCanal ? '#0C324E' : rightFace;
      ctx.fill();
      ctx.stroke();

      if (tile.elev > 0 && !isCanal) {
        ctx.strokeStyle = 'rgba(255, 224, 182, 0.20)';
        for (let lv = 0; lv < tile.elev; lv++) {
          const ly = lv * eh + eh * 0.55;
          ctx.beginPath();
          ctx.moveTo(cx - hw + 2, cy + ly);
          ctx.lineTo(cx, cy + hh + ly);
          ctx.lineTo(cx + hw - 2, cy + ly);
          ctx.stroke();
        }
      }

      // Top tile surface (clean architectural stonework — zero debug text!)
      const checker = (x + y) % 2 === 0;
      drawDiamond(ctx, cx, cy, hw, hh);
      if (isCanal) {
        const wg = ctx.createLinearGradient(cx - hw, cy - hh, cx + hw, cy + hh);
        wg.addColorStop(0, pal.canalTop);
        wg.addColorStop(1, pal.canalDeep);
        ctx.fillStyle = wg;
        ctx.fill();

        // Rippling canal caustics & white foam glints
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = 'rgba(188, 244, 255, 0.44)';
        ctx.lineWidth = 1.5;
        for (let r = -1; r <= 1; r++) {
          const shift = ((time * 18 + (x + y) * 9 + r * 14) % 34) - 17;
          ctx.beginPath();
          ctx.moveTo(cx - hw * 0.45 + shift * 0.5, cy + r * 8 * zoom);
          ctx.quadraticCurveTo(cx + shift * 0.4, cy + r * 8 * zoom - 3, cx + hw * 0.36 + shift * 0.5, cy + r * 8 * zoom);
          ctx.stroke();
        }
        ctx.restore();
      } else if (tile.type === 'terrace' || tile.elev > 0) {
        ctx.fillStyle = checker ? pal.terraceLight : pal.terraceDark;
        ctx.fill();
        // Handcrafted terracotta tile trim (distinct Tier +1 vs royal cobalt-gold Tier +2)
        drawDiamond(ctx, cx, cy, hw * 0.82, hh * 0.82);
        ctx.strokeStyle = tile.elev >= 2 ? 'rgba(34, 114, 178, 0.42)' : 'rgba(184, 86, 48, 0.26)';
        ctx.lineWidth = tile.elev >= 2 ? 1.6 : 1.1;
        ctx.stroke();
      } else if (tile.type === 'olive') {
        ctx.fillStyle = checker ? '#C9D2A3' : '#BCC795';
        ctx.fill();
      } else {
        ctx.fillStyle = checker ? pal.stoneLight : pal.stoneDark;
        ctx.fill();
        // Subtle travertine flagstone mortar cross
        ctx.strokeStyle = 'rgba(118, 86, 56, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - hw * 0.42, cy - hh * 0.42);
        ctx.lineTo(cx + hw * 0.42, cy + hh * 0.42);
        ctx.stroke();
      }

      if (!isCanal && tile.wet) {
        drawDiamond(ctx, cx, cy, hw * 0.84, hh * 0.84);
        ctx.fillStyle = 'rgba(34, 184, 232, 0.32)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(128, 240, 255, 0.62)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      if (tile.scorched) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, hw * 0.48, hh * 0.44, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(42, 22, 16, 0.46)';
        ctx.fill();
      }

      // Crisp tile outline & sunlit rim highlight
      drawDiamond(ctx, cx, cy, hw, hh);
      ctx.strokeStyle = isCanal ? 'rgba(155, 228, 255, 0.48)' : 'rgba(74, 46, 26, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (!isCanal) {
        ctx.beginPath();
        ctx.moveTo(cx - hw + 1.5, cy);
        ctx.lineTo(cx, cy - hh + 1.5);
        ctx.lineTo(cx + hw - 1.5, cy);
        ctx.strokeStyle = tile.elev > 0 ? 'rgba(255, 246, 224, 0.68)' : 'rgba(255, 250, 238, 0.50)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      if (tile.type === 'stairs') {
        for (let st = -1; st <= 1; st++) {
          const offset = st * 6.5 * zoom;
          ctx.beginPath();
          ctx.moveTo(cx - hw * 0.44, cy + offset - 3);
          ctx.lineTo(cx + hw * 0.44, cy + offset + 3);
          ctx.strokeStyle = 'rgba(116, 66, 38, 0.60)';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      }
    }
  }
}

export function drawArchitecturalProp(ctx, tile, cx, cy, zoom, isActiveAnchor, time) {
  if (tile.type === 'pillar') {
    const colW = 28 * zoom;
    const colH = 58 * zoom;

    ctx.beginPath();
    ctx.ellipse(cx + 9 * zoom, cy + 5 * zoom, colW * 0.74, colW * 0.35, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(26, 14, 10, 0.30)';
    ctx.fill();

    // Molded limestone base
    ctx.fillStyle = '#C9B18C';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2 * zoom, colW * 0.62, colW * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5A3A24';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Fluted marble shaft
    const grad = ctx.createLinearGradient(cx - colW * 0.5, cy, cx + colW * 0.5, cy);
    grad.addColorStop(0, '#FAF3E6');
    grad.addColorStop(0.45, '#EBDAC0');
    grad.addColorStop(1, '#AC8E6B');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - colW * 0.44, cy - colH, colW * 0.88, colH);
    ctx.strokeStyle = '#5C3C24';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(cx - colW * 0.44, cy - colH, colW * 0.88, colH);

    // Gleaming bronze-gold reflective mirror band (signals Bank-Shot bounce surface!)
    const mirrorGrad = ctx.createLinearGradient(cx - colW * 0.44, 0, cx + colW * 0.44, 0);
    mirrorGrad.addColorStop(0, '#C88E2E');
    mirrorGrad.addColorStop(0.45, '#FFF0A8');
    mirrorGrad.addColorStop(1, '#9E661C');
    ctx.fillStyle = mirrorGrad;
    ctx.fillRect(cx - colW * 0.46, cy - colH * 0.62, colW * 0.92, 9 * zoom);
    ctx.strokeStyle = '#5C3812';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - colW * 0.46, cy - colH * 0.62, colW * 0.92, 9 * zoom);

    // Fluting vertical grooves
    ctx.strokeStyle = 'rgba(112, 82, 54, 0.35)';
    ctx.lineWidth = 1.1;
    for (let f = -1; f <= 1; f++) {
      const fx = cx + f * colW * 0.21;
      ctx.beginPath();
      ctx.moveTo(fx, cy - colH + 5);
      ctx.lineTo(fx, cy - 3);
      ctx.stroke();
    }

    // Terracotta Doric capital + active ricochet beacon
    ctx.fillStyle = '#C9633F';
    ctx.fillRect(cx - colW * 0.58, cy - colH - 7 * zoom, colW * 1.16, 8 * zoom);
    ctx.fillStyle = '#FAF0DC';
    ctx.beginPath();
    ctx.ellipse(cx, cy - colH - 7 * zoom, colW * 0.58, colW * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6E321C';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    const pulse = isActiveAnchor ? 0.85 + 0.15 * Math.sin(time * 9) : 0.6;
    ctx.fillStyle = isActiveAnchor ? `rgba(255, 224, 92, ${pulse})` : 'rgba(226, 166, 62, 0.72)';
    drawDiamond(ctx, cx, cy - colH - 7 * zoom, 7 * zoom, 4 * zoom);
    ctx.fill();
    return;
  }

  if (tile.type === 'parapet') {
    const w = 34 * zoom;
    const h = 22 * zoom;
    // Left sunlit stone face
    ctx.fillStyle = '#E0C7A3';
    ctx.beginPath();
    ctx.moveTo(cx - w, cy);
    ctx.lineTo(cx, cy + 17 * zoom);
    ctx.lineTo(cx, cy + 17 * zoom - h);
    ctx.lineTo(cx - w, cy - h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5D3922';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Right shaded stone face
    ctx.fillStyle = '#B4916C';
    ctx.beginPath();
    ctx.moveTo(cx + w, cy);
    ctx.lineTo(cx, cy + 17 * zoom);
    ctx.lineTo(cx, cy + 17 * zoom - h);
    ctx.lineTo(cx + w, cy - h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Terracotta barrel-tile cap
    drawDiamond(ctx, cx, cy - h, w, 17 * zoom);
    ctx.fillStyle = '#CC5F3C';
    ctx.fill();
    ctx.strokeStyle = '#6D2B18';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Crisp painted Half-Cover Shield emblem on parapet top!
    ctx.fillStyle = '#FFF2D6';
    ctx.strokeStyle = '#5D2916';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 5.5 * zoom, cy - h - 5 * zoom);
    ctx.lineTo(cx + 5.5 * zoom, cy - h - 5 * zoom);
    ctx.lineTo(cx + 5 * zoom, cy - h + 1 * zoom);
    ctx.lineTo(cx, cy - h + 5.5 * zoom);
    ctx.lineTo(cx - 5 * zoom, cy - h + 1 * zoom);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Fill left half of shield to signify Half Cover (-20%)
    ctx.fillStyle = '#2B7CD3';
    ctx.beginPath();
    ctx.moveTo(cx, cy - h - 4.2 * zoom);
    ctx.lineTo(cx - 4.6 * zoom, cy - h - 4.2 * zoom);
    ctx.lineTo(cx - 4.2 * zoom, cy - h + 0.8 * zoom);
    ctx.lineTo(cx, cy - h + 4.6 * zoom);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (tile.type === 'amphora') {
    // Unmistakable plump ceramic Oil Amphora with twin handles, cobalt wave band, and flame glint!
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4 * zoom, 15 * zoom, 7.5 * zoom, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(26, 12, 6, 0.36)';
    ctx.fill();

    // Twin ceramic ear handles
    ctx.strokeStyle = '#9C3E1B';
    ctx.lineWidth = 3 * zoom;
    ctx.beginPath();
    ctx.arc(cx - 11 * zoom, cy - 20 * zoom, 6 * zoom, 1.3, 4.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 11 * zoom, cy - 20 * zoom, 6 * zoom, -1.6, 1.8);
    ctx.stroke();

    const ag = ctx.createRadialGradient(cx - 5 * zoom, cy - 20 * zoom, 2, cx, cy - 15 * zoom, 18 * zoom);
    ag.addColorStop(0, '#FFCA6B');
    ag.addColorStop(0.5, '#E0682B');
    ag.addColorStop(1, '#7A240E');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 15 * zoom, 14 * zoom, 16.5 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#421409';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Glazed cobalt band + golden oil drop emblem
    ctx.strokeStyle = '#33B4EE';
    ctx.lineWidth = 3.2 * zoom;
    ctx.beginPath();
    ctx.moveTo(cx - 13 * zoom, cy - 15 * zoom);
    ctx.quadraticCurveTo(cx, cy - 10 * zoom, cx + 13 * zoom, cy - 15 * zoom);
    ctx.stroke();

    // Amphora spout & glowing oil-flame spark
    ctx.fillStyle = '#EB9048';
    ctx.fillRect(cx - 6 * zoom, cy - 34 * zoom, 12 * zoom, 6 * zoom);
    ctx.strokeStyle = '#421409';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - 6 * zoom, cy - 34 * zoom, 12 * zoom, 6 * zoom);
    const fr = (4.2 + Math.sin(time * 10) * 1.1) * zoom;
    ctx.fillStyle = '#FFE875';
    ctx.beginPath();
    ctx.arc(cx, cy - 38 * zoom, fr, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (tile.type === 'olive') {
    const ox = cx - 16 * zoom;
    const oy = cy - 6 * zoom;
    ctx.fillStyle = '#6B4A34';
    ctx.fillRect(ox - 3 * zoom, oy - 18 * zoom, 6 * zoom, 18 * zoom);
    const puffs = [
      { dx: -8, dy: -22, r: 10.5, c: '#467B4E' },
      { dx: 7, dy: -21, r: 9.5, c: '#396841' },
      { dx: 0, dy: -29, r: 11.5, c: '#5B9660' },
      { dx: -4, dy: -33, r: 7, c: '#7EB87C' },
    ];
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(ox + p.dx * zoom, oy + p.dy * zoom, p.r * zoom, 0, Math.PI * 2);
      ctx.fillStyle = p.c;
      ctx.fill();
      ctx.strokeStyle = 'rgba(28, 52, 32, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}
