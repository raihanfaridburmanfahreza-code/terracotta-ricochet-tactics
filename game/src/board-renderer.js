/**
 * Three vivid Mediterranean lighting biomes (Daylight Azure, Sunset Kiln, Twilight Citadel),
 * shimmering sea & sky backdrops, high-contrast elevation tiers, cliff shadows, and tactile props.
 */

import { ELEV_H, PLINTH_H, TILE_H, TILE_W, drawDiamond, gridToScreen } from './iso-projection.js';

export function drawMediterraneanBackdrop(ctx, w, h, palette, time) {
  const horizonY = h * 0.44;

  // Sky gradient (bright daylight Mediterranean blue / golden sunset / twilight indigo-violet)
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.55, palette.skyMid);
  sky.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizonY + 2);

  // Shimmering Mediterranean sea below the horizon
  const sea = ctx.createLinearGradient(0, horizonY, 0, h);
  sea.addColorStop(0, palette.seaTop);
  sea.addColorStop(1, palette.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Warm sunlight halo & sea reflections
  const sunX = palette.id === 'sunset' ? w * 0.24 : w * 0.16;
  const sunY = palette.id === 'sunset' ? horizonY - 26 : h * 0.15;
  const sun = ctx.createRadialGradient(sunX, sunY, 14, sunX, sunY, w * 0.44);
  sun.addColorStop(0, palette.sunGlow);
  sun.addColorStop(0.45, 'rgba(255, 224, 162, 0.14)');
  sun.addColorStop(1, 'rgba(255, 224, 162, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Animated sea wave sparkles (vivid daylight turquoise glints / sunset gold shimmer)
  ctx.save();
  ctx.strokeStyle = palette.id === 'daylight' ? 'rgba(235, 252, 255, 0.32)' : 'rgba(255, 222, 174, 0.22)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    const wy = horizonY + 18 + row * 38;
    const shift = ((time * (14 + row * 2)) % 140) - 70;
    for (let wx = -40; wx < w + 80; wx += 140) {
      ctx.beginPath();
      ctx.moveTo(wx + shift, wy);
      ctx.quadraticCurveTo(wx + shift + 24, wy - 3, wx + shift + 48, wy);
      ctx.stroke();
    }
  }

  // Distant Mediterranean aqueduct silhouette arches resting cleanly on the horizon
  ctx.fillStyle = palette.archTint;
  const archTop = horizonY - 46;
  ctx.fillRect(0, archTop, w, 6);
  ctx.fillRect(0, archTop + 8, w, 2);
  for (let ax = 48; ax < w + 40; ax += 96) {
    ctx.beginPath();
    ctx.arc(ax, horizonY, 30, Math.PI, 0);
    ctx.lineTo(ax + 44, horizonY);
    ctx.lineTo(ax + 44, archTop + 8);
    ctx.lineTo(ax - 44, archTop + 8);
    ctx.lineTo(ax - 44, horizonY);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting sunlit motes or kiln embers
  ctx.fillStyle = palette.id === 'sunset' ? 'rgba(255, 198, 108, 0.50)' : 'rgba(255, 250, 226, 0.36)';
  for (let i = 0; i < 16; i++) {
    const mx = ((i * 193 + time * (8 + (i % 4) * 3)) % (w + 30)) - 15;
    const my = ((i * 87 + Math.sin(time * 0.9 + i) * 14) % (h * 0.8)) + 24;
    ctx.beginPath();
    ctx.arc(mx, my, 1.3 + (i % 3) * 0.6, 0, Math.PI * 2);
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

      // Grounded coastal sea shadow under outer island edge tiles
      if (x === map.width - 1 || y === map.height - 1 || map.tiles[y + 1]?.[x]?.type === 'void' || map.tiles[y]?.[x + 1]?.type === 'void') {
        ctx.fillStyle = 'rgba(7, 22, 38, 0.30)';
        drawDiamond(ctx, cx, cy + baseDepth + 9 * zoom, hw * 1.06, hh * 1.06);
        ctx.fill();
      }

      // Left & right carved stone cliff faces with strong sunlit/shade contrast
      const leftFace = tile.elev >= 2 ? pal.cliffLeft : tile.elev === 1 ? '#D07D52' : '#C7A27A';
      const rightFace = tile.elev >= 2 ? pal.cliffRight : tile.elev === 1 ? '#995032' : '#967252';

      ctx.beginPath();
      ctx.moveTo(cx - hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx, cy + hh + baseDepth);
      ctx.lineTo(cx - hw, cy + baseDepth);
      ctx.closePath();
      ctx.fillStyle = isCanal ? '#14557D' : leftFace;
      ctx.fill();
      ctx.strokeStyle = 'rgba(42, 20, 12, 0.38)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx, cy + hh + baseDepth);
      ctx.lineTo(cx + hw, cy + baseDepth);
      ctx.closePath();
      ctx.fillStyle = isCanal ? '#0B3757' : rightFace;
      ctx.fill();
      ctx.stroke();

      if (tile.elev > 0 && !isCanal) {
        ctx.strokeStyle = 'rgba(255, 232, 196, 0.28)';
        for (let lv = 0; lv < tile.elev; lv++) {
          const ly = lv * eh + eh * 0.52;
          ctx.beginPath();
          ctx.moveTo(cx - hw + 2, cy + ly);
          ctx.lineTo(cx, cy + hh + ly);
          ctx.lineTo(cx + hw - 2, cy + ly);
          ctx.stroke();
        }
      }

      // High-contrast 3-tier elevation top surface (Tier 0 Cream / Tier +1 Ochre / Tier +2 Terracotta!)
      const checker = (x + y) % 2 === 0;
      drawDiamond(ctx, cx, cy, hw, hh);
      if (isCanal) {
        const wg = ctx.createLinearGradient(cx - hw, cy - hh, cx + hw, cy + hh);
        wg.addColorStop(0, pal.canalTop);
        wg.addColorStop(1, pal.canalDeep);
        ctx.fillStyle = wg;
        ctx.fill();

        ctx.save();
        ctx.clip();
        ctx.strokeStyle = 'rgba(210, 248, 255, 0.52)';
        ctx.lineWidth = 1.6;
        for (let r = -1; r <= 1; r++) {
          const shift = ((time * 20 + (x + y) * 9 + r * 14) % 34) - 17;
          ctx.beginPath();
          ctx.moveTo(cx - hw * 0.46 + shift * 0.5, cy + r * 8 * zoom);
          ctx.quadraticCurveTo(cx + shift * 0.4, cy + r * 8 * zoom - 3, cx + hw * 0.36 + shift * 0.5, cy + r * 8 * zoom);
          ctx.stroke();
        }
        ctx.restore();
      } else if (tile.elev >= 2) {
        ctx.fillStyle = checker ? pal.tier2Light : pal.tier2Dark;
        ctx.fill();
        drawDiamond(ctx, cx, cy, hw * 0.80, hh * 0.80);
        ctx.strokeStyle = 'rgba(255, 230, 178, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (tile.elev === 1) {
        ctx.fillStyle = checker ? pal.tier1Light : pal.tier1Dark;
        ctx.fill();
        drawDiamond(ctx, cx, cy, hw * 0.82, hh * 0.82);
        ctx.strokeStyle = 'rgba(154, 72, 36, 0.28)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else if (tile.type === 'olive') {
        ctx.fillStyle = checker ? '#C9D69E' : '#B9C88E';
        ctx.fill();
      } else {
        ctx.fillStyle = checker ? pal.tier0Light : pal.tier0Dark;
        ctx.fill();
        ctx.strokeStyle = 'rgba(128, 94, 58, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - hw * 0.4, cy - hh * 0.4);
        ctx.lineTo(cx + hw * 0.4, cy + hh * 0.4);
        ctx.stroke();
      }

      // Drop shadow cast by higher adjacent western/northern terrace!
      if (!isCanal) {
        const northElev = map.tiles[y - 1]?.[x]?.elev ?? tile.elev;
        const westElev = map.tiles[y]?.[x - 1]?.elev ?? tile.elev;
        if (northElev > tile.elev || westElev > tile.elev) {
          drawDiamond(ctx, cx, cy, hw * 0.96, hh * 0.96);
          ctx.fillStyle = 'rgba(42, 24, 16, 0.13)';
          ctx.fill();
        }
      }

      if (!isCanal && tile.wet) {
        drawDiamond(ctx, cx, cy, hw * 0.84, hh * 0.84);
        ctx.fillStyle = 'rgba(34, 188, 236, 0.34)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(136, 242, 255, 0.65)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      if (tile.scorched) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, hw * 0.48, hh * 0.44, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(42, 20, 14, 0.48)';
        ctx.fill();
      }

      drawDiamond(ctx, cx, cy, hw, hh);
      ctx.strokeStyle = isCanal ? 'rgba(170, 236, 255, 0.52)' : 'rgba(72, 42, 22, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      if (!isCanal) {
        ctx.beginPath();
        ctx.moveTo(cx - hw + 1.5, cy);
        ctx.lineTo(cx, cy - hh + 1.5);
        ctx.lineTo(cx + hw - 1.5, cy);
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.62)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      if (tile.type === 'stairs') {
        for (let st = -1; st <= 1; st++) {
          const offset = st * 6.5 * zoom;
          ctx.fillStyle = 'rgba(255, 244, 220, 0.55)';
          ctx.beginPath();
          ctx.moveTo(cx - hw * 0.46, cy + offset - 3);
          ctx.lineTo(cx + hw * 0.46, cy + offset + 3);
          ctx.strokeStyle = 'rgba(108, 56, 28, 0.72)';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
      }
    }
  }
}

export function drawArchitecturalProp(ctx, tile, cx, cy, zoom, isActiveAnchor, palette, time) {
  if (tile.type === 'pillar') {
    const colW = 28 * zoom;
    const colH = 58 * zoom;

    ctx.beginPath();
    ctx.ellipse(cx + 10 * zoom, cy + 5 * zoom, colW * 0.78, colW * 0.36, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(24, 14, 10, 0.30)';
    ctx.fill();

    ctx.fillStyle = '#D1BA96';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2 * zoom, colW * 0.64, colW * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#52321E';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    const grad = ctx.createLinearGradient(cx - colW * 0.5, cy, cx + colW * 0.5, cy);
    grad.addColorStop(0, '#FFF9EE');
    grad.addColorStop(0.45, '#EFE0C6');
    grad.addColorStop(1, '#AC8E6B');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - colW * 0.44, cy - colH, colW * 0.88, colH);
    ctx.strokeStyle = '#52321E';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - colW * 0.44, cy - colH, colW * 0.88, colH);

    // Gleaming bronze-gold reflective Bank-Shot mirror band
    const mg = ctx.createLinearGradient(cx - colW * 0.44, 0, cx + colW * 0.44, 0);
    mg.addColorStop(0, '#C88D2B');
    mg.addColorStop(0.45, '#FFF5B8');
    mg.addColorStop(1, '#996018');
    ctx.fillStyle = mg;
    ctx.fillRect(cx - colW * 0.47, cy - colH * 0.62, colW * 0.94, 9.5 * zoom);
    ctx.strokeStyle = '#573310';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(cx - colW * 0.47, cy - colH * 0.62, colW * 0.94, 9.5 * zoom);

    ctx.strokeStyle = 'rgba(110, 78, 50, 0.34)';
    ctx.lineWidth = 1.1;
    for (let f = -1; f <= 1; f++) {
      const fx = cx + f * colW * 0.21;
      ctx.beginPath();
      ctx.moveTo(fx, cy - colH + 5);
      ctx.lineTo(fx, cy - 3);
      ctx.stroke();
    }

    ctx.fillStyle = '#CC623D';
    ctx.fillRect(cx - colW * 0.58, cy - colH - 7 * zoom, colW * 1.16, 8 * zoom);
    ctx.fillStyle = '#FDF4E2';
    ctx.beginPath();
    ctx.ellipse(cx, cy - colH - 7 * zoom, colW * 0.58, colW * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6B2F1A';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Flickering marble torch brazier in Sunset/Twilight biomes, or golden mirror diamond in Daylight!
    if (palette.torchGlow && !isActiveAnchor) {
      const fr = (6 + Math.sin(time * 11 + tile.x * 2) * 1.4) * zoom;
      ctx.fillStyle = 'rgba(255, 168, 66, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy - colH - 12 * zoom, fr * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFE47A';
      ctx.beginPath();
      ctx.arc(cx, cy - colH - 11 * zoom, fr * 0.72, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = isActiveAnchor ? '#FFE666' : 'rgba(228, 168, 56, 0.78)';
      drawDiamond(ctx, cx, cy - colH - 7 * zoom, 7.5 * zoom, 4.2 * zoom);
      ctx.fill();
    }
    return;
  }

  if (tile.type === 'pylon') {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3 * zoom, 13 * zoom, 6.5 * zoom, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(18, 22, 36, 0.34)';
    ctx.fill();
    ctx.fillStyle = '#D9A43B';
    ctx.strokeStyle = '#4A2C0E';
    ctx.lineWidth = 1.6;
    ctx.fillRect(cx - 5 * zoom, cy - 36 * zoom, 10 * zoom, 36 * zoom);
    ctx.strokeRect(cx - 5 * zoom, cy - 36 * zoom, 10 * zoom, 36 * zoom);
    ctx.fillStyle = '#70F4FF';
    ctx.beginPath();
    ctx.arc(cx, cy - 41 * zoom, (7 + Math.sin(time * 9) * 1.2) * zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0D4B63';
    ctx.stroke();
    return;
  }

  if (tile.type === 'parapet') {
    const w = 34 * zoom;
    const h = 22 * zoom;
    ctx.fillStyle = '#E6CFA9';
    ctx.beginPath();
    ctx.moveTo(cx - w, cy);
    ctx.lineTo(cx, cy + 17 * zoom);
    ctx.lineTo(cx, cy + 17 * zoom - h);
    ctx.lineTo(cx - w, cy - h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5A351E';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = '#B8936C';
    ctx.beginPath();
    ctx.moveTo(cx + w, cy);
    ctx.lineTo(cx, cy + 17 * zoom);
    ctx.lineTo(cx, cy + 17 * zoom - h);
    ctx.lineTo(cx + w, cy - h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawDiamond(ctx, cx, cy - h, w, 17 * zoom);
    ctx.fillStyle = '#CE5F3B';
    ctx.fill();
    ctx.strokeStyle = '#6A2916';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Crisp Half-Cover Shield emblem inlaid on parapet cap
    ctx.fillStyle = '#FFF4DC';
    ctx.strokeStyle = '#5A2614';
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
    ctx.fillStyle = '#1E7AD6';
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
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4 * zoom, 15 * zoom, 7.5 * zoom, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(26, 12, 6, 0.36)';
    ctx.fill();

    ctx.strokeStyle = '#9C3E1B';
    ctx.lineWidth = 3 * zoom;
    ctx.beginPath();
    ctx.arc(cx - 11 * zoom, cy - 20 * zoom, 6 * zoom, 1.3, 4.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 11 * zoom, cy - 20 * zoom, 6 * zoom, -1.6, 1.8);
    ctx.stroke();

    const ag = ctx.createRadialGradient(cx - 5 * zoom, cy - 20 * zoom, 2, cx, cy - 15 * zoom, 18 * zoom);
    ag.addColorStop(0, '#FFD075');
    ag.addColorStop(0.5, '#E46A2B');
    ag.addColorStop(1, '#7A240E');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 15 * zoom, 14 * zoom, 16.5 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#421409';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.strokeStyle = '#33B4EE';
    ctx.lineWidth = 3.2 * zoom;
    ctx.beginPath();
    ctx.moveTo(cx - 13 * zoom, cy - 15 * zoom);
    ctx.quadraticCurveTo(cx, cy - 10 * zoom, cx + 13 * zoom, cy - 15 * zoom);
    ctx.stroke();

    ctx.fillStyle = '#EB9048';
    ctx.fillRect(cx - 6 * zoom, cy - 34 * zoom, 12 * zoom, 6 * zoom);
    ctx.strokeStyle = '#421409';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - 6 * zoom, cy - 34 * zoom, 12 * zoom, 6 * zoom);
    ctx.fillStyle = '#FFE978';
    ctx.beginPath();
    ctx.arc(cx, cy - 38 * zoom, (4.4 + Math.sin(time * 10) * 1.1) * zoom, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (tile.type === 'olive') {
    const ox = cx - 16 * zoom;
    const oy = cy - 6 * zoom;
    ctx.beginPath();
    ctx.ellipse(ox + 3 * zoom, oy + 4 * zoom, 15 * zoom, 7 * zoom, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 32, 18, 0.28)';
    ctx.fill();
    ctx.fillStyle = '#6E4C34';
    ctx.fillRect(ox - 3.2 * zoom, oy - 19 * zoom, 6.4 * zoom, 19 * zoom);
    const puffs = [
      { dx: -9, dy: -23, r: 11, c: '#3D7346' },
      { dx: 8, dy: -21, r: 10, c: '#32613A' },
      { dx: 0, dy: -30, r: 12.5, c: '#54925A' },
      { dx: -5, dy: -34, r: 7.5, c: '#86C47E' },
    ];
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(ox + p.dx * zoom, oy + p.dy * zoom, p.r * zoom, 0, Math.PI * 2);
      ctx.fillStyle = p.c;
      ctx.fill();
      ctx.strokeStyle = 'rgba(24, 48, 28, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }
}
