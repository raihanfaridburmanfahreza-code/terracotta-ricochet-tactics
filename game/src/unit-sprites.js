/**
 * Illustrated isometric character miniatures with filled-polygon armored greaves/boots
 * (zero stick legs or stroke limbs), 2-tone shaded plate/tunics, pauldrons, flowing capes,
 * custom sculpted weapons across 6 playable classes + 7 enemy/boss silhouettes, plus
 * directional sunlit shadows and reusable portrait rendering for Squad Loadout cards.
 */

const INK = '#1A1110';

export function drawLayeredUnitMiniature(ctx, unit, cx, cy, zoom, isActive, time) {
  const isPlayer = unit.team === 'player';
  const scale = (unit.isBoss ? 1.42 : 1.24) * zoom;
  const bob = Math.sin(time * 3.1 + unit.x * 1.4 + unit.y) * 1.4 * scale + unit.anim.hop * zoom;
  const dir = unit.facing >= 0 ? 1 : -1;
  const uy = cy - 4 * zoom - bob;
  const sqY = unit.anim.squashY || 1;
  const sqX = 1 / Math.sqrt(sqY);

  ctx.save();

  // Active unit radiant sunlit brass turn ring
  if (isActive) {
    const pulse = 1 + 0.07 * Math.sin(time * 6);
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1 * zoom, 27 * scale * pulse, 13.5 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 218, 92, 0.24)';
    ctx.fill();
    ctx.strokeStyle = '#FFE466';
    ctx.lineWidth = 3.2;
    ctx.stroke();
  }

  // Boss Phase-2 radiant crimson-gold Archon aura
  if (unit.isBoss && unit.bossPhase >= 2) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1 * zoom, 31 * scale, 15.5 * scale, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 114, 138, 0.88)';
    ctx.lineWidth = 2.8;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Directional sunlit cast shadow (sun upper-left -> warm umber shadow lower-right!)
  ctx.save();
  ctx.translate(cx + 10 * scale, cy + 5.5 * scale);
  ctx.rotate(0.22);
  ctx.beginPath();
  ctx.ellipse(0, 0, 21 * scale, 8.5 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(22, 14, 10, 0.34)';
  ctx.fill();
  ctx.restore();

  // Soft elliptical contact shadow under boots
  ctx.beginPath();
  ctx.ellipse(cx, cy + 3 * zoom, 17 * scale, 8.2 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(14, 12, 16, 0.44)';
  ctx.fill();

  // Sculpted beveled faction pedestal disc
  const baseGrad = ctx.createLinearGradient(cx - 16 * scale, cy, cx + 16 * scale, cy);
  if (isPlayer) {
    baseGrad.addColorStop(0, '#3696EA');
    baseGrad.addColorStop(1, '#124074');
  } else {
    baseGrad.addColorStop(0, '#D43048');
    baseGrad.addColorStop(1, '#631222');
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1.2 * zoom, 15.5 * scale, 7.6 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = baseGrad;
  ctx.fill();
  ctx.strokeStyle = isPlayer ? '#CBEBFF' : '#FFABA8';
  ctx.lineWidth = 2;
  ctx.stroke();

  const flash = unit.anim.flash > 0.35;
  ctx.translate(cx, uy);
  ctx.scale(dir * scale * sqX, scale * sqY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  drawUnitFigureBody(ctx, unit.silhouette, isPlayer, flash, time);
  ctx.restore();
}

export function drawPortraitMiniature(ctx, silhouette, isPlayer, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w * 0.48, h * 0.88);
  const s = Math.min(w, h) / 76;
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawUnitFigureBody(ctx, silhouette, isPlayer, false, 0.6);
  ctx.restore();
}

function drawUnitFigureBody(ctx, silhouette, isPlayer, flash, time) {
  const palette = isPlayer
    ? { boot: '#244A75', bootHi: '#4B82BA', cloth: '#185492', clothHi: '#44A3F5', trim: '#F6CB5B', skin: '#F4C9A4' }
    : { boot: '#4F1824', bootHi: '#8A2A3B', cloth: '#7A1626', clothHi: '#DA3B4E', trim: '#F2B857', skin: '#EABFA0' };

  switch (silhouette) {
    case 'shield_pike':
      drawVanguardFigure(ctx, palette, flash);
      break;
    case 'brim_carbine':
      drawSlingerFigure(ctx, palette, flash);
      break;
    case 'coil_staff':
      drawArtificerFigure(ctx, palette, flash, time);
      break;
    case 'hook_scarf':
      drawVaulterFigure(ctx, palette, flash, time);
      break;
    case 'mirror_prism':
      drawMirrorOracleFigure(ctx, palette, flash, time);
      break;
    case 'siege_ram':
      drawSiegeSapperFigure(ctx, palette, flash, time);
      break;
    case 'horned_halberd':
      drawHalberdierFigure(ctx, palette, flash);
      break;
    case 'iron_spear':
      drawSpearmanFigure(ctx, palette, flash);
      break;
    case 'hooded_crossbow':
      drawArbalestFigure(ctx, palette, flash);
      break;
    case 'mortar_pack':
      drawEnemySapperFigure(ctx, palette, flash, time);
      break;
    case 'boss_warden':
      drawBossWardenFigure(ctx, palette, flash, time);
      break;
    case 'boss_forgemaster':
      drawBossForgemasterFigure(ctx, palette, flash, time);
      break;
    default:
      drawBossArchitectFigure(ctx, palette, flash, time);
      break;
  }
}

function fillPoly(ctx, pts, fill, stroke = INK, lw = 1.7) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function shadedGrad(ctx, x0, y0, x1, y1, hi, lo, flash) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, flash ? '#FFFFFF' : hi);
  g.addColorStop(1, flash ? '#FFF4D6' : lo);
  return g;
}

/**
 * Sculpted striding armored greaves & cuffed boots (100% filled polygons, ZERO stick legs!).
 */
function drawSculptedGreaves(ctx, p, wide = 1) {
  const legBg = shadedGrad(ctx, -11, -15, -2, 0, p.bootHi, p.boot, false);
  const legFg = shadedGrad(ctx, 1, -15, 11, 0, p.bootHi, p.boot, false);
  // Back striding leg + armored greave + cuffed boot with toe
  fillPoly(ctx, [[-8 * wide, -15], [-2.5 * wide, -15], [-3.5 * wide, -5], [-1.5 * wide, -1], [-10.5 * wide, -1], [-10 * wide, -5.5]], legBg, INK, 1.7);
  // Front planted leg + knee cop + cuffed boot with forward toe
  fillPoly(ctx, [[1.5 * wide, -15], [7.5 * wide, -15], [8.5 * wide, -5], [11.2 * wide, -1], [2 * wide, -1], [2.2 * wide, -6]], legFg, INK, 1.7);
  // Golden knee plates & sunlit shin rim highlights
  fillPoly(ctx, [[-7.2 * wide, -11.5], [-3.2 * wide, -11.5], [-3.6 * wide, -8.5], [-7.4 * wide, -8.5]], p.trim, INK, 1.1);
  fillPoly(ctx, [[2.6 * wide, -11.5], [7.0 * wide, -11.5], [7.3 * wide, -8.5], [2.4 * wide, -8.5]], p.trim, INK, 1.1);
}

/**
 * Sculpted bent armored arm + pauldron + gauntlet (100% filled polygons, ZERO stroke lines!).
 */
function drawArmAndPauldron(ctx, sx, sy, ex, ey, hx, hy, armorHi, armorLo, trim, flash) {
  const armG = shadedGrad(ctx, sx, sy, hx, hy, armorHi, armorLo, flash);
  fillPoly(ctx, [
    [sx - 2.6, sy - 2], [sx + 3, sy - 1], [ex + 3.2, ey - 1.5], [hx + 2.8, hy - 1.6],
    [hx - 1.8, hy + 2.6], [ex - 2.8, ey + 2.8], [sx - 3.4, sy + 2.5],
  ], armG, INK, 1.5);
  // Pauldron cap
  ctx.fillStyle = trim;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 4.8, 3.8, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Gauntlet fist
  ctx.fillStyle = '#382B2B';
  ctx.beginPath();
  ctx.arc(hx, hy, 2.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawShadedTorso(ctx, hi, lo, trim, flash, w = 1) {
  const tg = shadedGrad(ctx, -10 * w, -34, 10 * w, -12, hi, lo, flash);
  fillPoly(ctx, [[-10 * w, -33], [9.5 * w, -33], [8 * w, -13], [-8.5 * w, -13]], tg, INK, 1.8);
  // Sunlit left rim specular highlight
  fillPoly(ctx, [[-8.6 * w, -31.5], [-4.5 * w, -31.5], [-5.2 * w, -15], [-7.6 * w, -15]], 'rgba(255, 250, 232, 0.22)', null);
  // Leather belt & brass buckle + hanging pleated tasset tabard
  fillPoly(ctx, [[-8.8 * w, -16], [8.5 * w, -16], [8.2 * w, -12.4], [-8.6 * w, -12.4]], '#4D2C1B', INK, 1.3);
  fillPoly(ctx, [[-2.2, -16.2], [2.6, -16.2], [2.6, -12.2], [-2.2, -12.2]], trim, INK, 1.1);
  fillPoly(ctx, [[-4.2 * w, -12.5], [4.4 * w, -12.5], [5.4 * w, -5.5], [0, -3.5], [-5.2 * w, -5.5]], lo, INK, 1.3);
}

function drawVanguardFigure(ctx, p, flash) {
  // Flowing cobalt battle mantle behind shoulders
  fillPoly(ctx, [[-4, -33], [-15, -24], [-19, -5], [-9, -3], [-2, -9]], flash ? '#FFF' : '#123F73', INK, 1.7);
  drawSculptedGreaves(ctx, p, 1.06);
  // Upright sculpted lance shaft & leaf spearhead (filled polygons!)
  fillPoly(ctx, [[-5.2, -3], [-2.2, -3], [1.4, -52], [-1.6, -52]], '#C9A472', INK, 1.5);
  fillPoly(ctx, [[-0.2, -64], [5.5, -50], [-0.4, -47], [-6.2, -50]], '#F2FAFF', INK, 1.5);
  drawShadedTorso(ctx, '#47A4F7', '#134D8A', p.trim, flash, 1.08);
  drawArmAndPauldron(ctx, -7, -29, -10, -20, -4, -18, '#47A4F7', '#134D8A', p.trim, flash);
  // Sculpted crested hoplite helm with sunlit ridge & flowing golden plume
  fillPoly(ctx, [[-11, -43], [-4, -54], [6, -50], [10, -41], [2, -39], [-7, -39]], '#FFD957', INK, 1.5);
  const hg = shadedGrad(ctx, -7, -45, 7, -33, '#F2F7FC', '#8FAAC4', flash);
  ctx.fillStyle = hg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0, -39, 7.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillPoly(ctx, [[0, -40], [7.2, -40], [6.6, -37], [0, -37]], '#1C304A', INK, 1);
  // Engraved Kite Tower Shield held by forward arm
  drawArmAndPauldron(ctx, 7, -29, 10, -21, 9, -18, '#47A4F7', '#134D8A', p.trim, flash);
  const sg = shadedGrad(ctx, 4, -37, 22, 0, '#50AFFA', '#134E8C', flash);
  fillPoly(ctx, [[4, -37], [22, -33], [21, -7], [12.5, 2], [4, -7]], sg, INK, 2);
  fillPoly(ctx, [[7, -33.5], [19, -30.5], [18.4, -9.5], [12.5, -2.5], [7, -9.5]], null, '#FFE066', 1.5);
  fillPoly(ctx, [[12.5, -27], [16.5, -20], [12.5, -13], [8.5, -20]], '#FFE066', INK, 1.1);
}

function drawSlingerFigure(ctx, p, flash) {
  fillPoly(ctx, [[-3, -32], [-15, -22], [-19, -7], [-6, -9]], flash ? '#FFF' : '#185492', INK, 1.7);
  drawSculptedGreaves(ctx, p, 0.96);
  drawShadedTorso(ctx, '#3E9DF0', '#165291', '#E29E48', flash, 0.96);
  // Terracotta leather bandolier sash
  fillPoly(ctx, [[-8, -31], [-4.5, -31], [7, -14], [3.5, -14]], '#D9863B', INK, 1.1);
  // Illustrated head + face + wide sunlit terracotta sun-hat
  ctx.fillStyle = p.skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -37, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillPoly(ctx, [[-17, -40], [-7, -44], [8, -44], [17, -41.5], [8, -37.5], [-9, -37]], '#DB6C40', INK, 1.6);
  fillPoly(ctx, [[-8, -41.5], [-5, -48], [5, -48], [8, -41.5]], '#AD4824', INK, 1.5);
  fillPoly(ctx, [[-8.2, -42.5], [8.2, -42.5], [8.2, -40.3], [-8.2, -40.3]], '#FFE066', INK, 0.9);
  // Forward aiming arms + sculpted brass ricochet carbine (filled polygon stock & golden barrel!)
  drawArmAndPauldron(ctx, -6, -28, 1, -21, 7, -23, '#3E9DF0', '#165291', '#E29E48', flash);
  fillPoly(ctx, [[-5, -20], [10, -23], [9.5, -26.5], [-6, -24]], '#874D28', INK, 1.5);
  fillPoly(ctx, [[9, -23], [29, -27], [28.4, -30.5], [8.5, -26.5]], '#F8CC52', INK, 1.5);
  fillPoly(ctx, [[26, -27.5], [31, -28.5], [26.5, -31]], '#FFF9C8', INK, 1.1);
  drawArmAndPauldron(ctx, 6, -28, 11, -22, 16, -25, '#3E9DF0', '#165291', '#E29E48', flash);
}

function drawArtificerFigure(ctx, p, flash, time) {
  drawSculptedGreaves(ctx, { ...p, boot: '#134A57', bootHi: '#278499' }, 0.94);
  // Layered layered teal scholar coat + embroidered gold hem
  const rg = shadedGrad(ctx, -12, -34, 12, -4, '#2DB4CC', '#105A6B', flash);
  fillPoly(ctx, [[-8, -34], [8, -34], [12.5, -5], [5, -3.5], [-5, -3.5], [-13, -5]], rg, INK, 1.8);
  fillPoly(ctx, [[-11.5, -8.5], [11.5, -8.5], [12, -5.5], [-12, -5.5]], '#F5C451', INK, 1);
  fillPoly(ctx, [[-3.5, -31], [3.5, -31], [5, -10], [0, -7], [-5, -10]], '#124654', '#6CF5FF', 1.3);
  // Hooded scholar cowl + glowing cyan brass goggles
  fillPoly(ctx, [[-9, -35], [-7, -46], [2, -48], [9, -42], [7, -34]], '#1E95AA', INK, 1.7);
  fillPoly(ctx, [[-1, -41.5], [7.5, -41.5], [7.5, -36.5], [-1, -36.5]], '#2A1D1B', INK, 1.2);
  ctx.fillStyle = '#8CF8FF';
  ctx.beginPath();
  ctx.arc(2.5, -39, 2.2, 0, Math.PI * 2);
  ctx.arc(6.2, -39, 1.9, 0, Math.PI * 2);
  ctx.fill();
  // Sculpted brass coil staff (filled polygon shaft & twin prongs!) + animated electric orb
  drawArmAndPauldron(ctx, 6, -29, 11, -24, 14, -22, '#2DB4CC', '#105A6B', '#F5C451', flash);
  fillPoly(ctx, [[12.5, -2], [16, -2], [16, -45], [12.5, -45]], '#D9A63E', INK, 1.5);
  fillPoly(ctx, [[12.5, -44], [5.5, -55], [8.5, -56.5], [14.5, -46.5]], '#F5C451', INK, 1.4);
  fillPoly(ctx, [[15.8, -44], [22.8, -55], [19.8, -56.5], [14, -46.5]], '#F5C451', INK, 1.4);
  const orbR = 6.2 + Math.sin(time * 9) * 1.1;
  ctx.fillStyle = 'rgba(72, 240, 255, 0.44)';
  ctx.beginPath();
  ctx.arc(14.2, -55, orbR + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E0FEFF';
  ctx.strokeStyle = '#158EA8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(14.2, -55, orbR * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawVaulterFigure(ctx, p, flash, time) {
  const wave = Math.sin(time * 7) * 2.4;
  // Streaming golden courier scarf (filled polygon!)
  fillPoly(ctx, [[-1, -33], [-14, -39], [-27, -27 + wave], [-24, -22 + wave], [-12, -31], [-2, -28]], '#FFD94D', INK, 1.6);
  drawSculptedGreaves(ctx, { ...p, boot: '#195439', bootHi: '#349C69' }, 1.02);
  drawShadedTorso(ctx, '#38C080', '#186643', '#FFD94D', flash, 0.94);
  // Agile hooded cowl + scarf mask
  fillPoly(ctx, [[-5, -34], [-3, -44], [7, -44], [10, -37], [6, -32]], '#1D7A50', INK, 1.7);
  fillPoly(ctx, [[1, -38.5], [8.2, -38.5], [7.4, -35.5], [1, -35.5]], p.skin, INK, 1);
  // Twin curved silver grappling hook blades held in sculpted arms
  drawArmAndPauldron(ctx, -6, -27, -12, -21, -13, -16, '#38C080', '#186643', '#FFD94D', flash);
  fillPoly(ctx, [[-13, -18], [-22, -21], [-19, -12], [-11, -14]], '#EEF9FF', INK, 1.5);
  drawArmAndPauldron(ctx, 7, -27, 13, -22, 16, -20, '#38C080', '#186643', '#FFD94D', flash);
  fillPoly(ctx, [[15, -22], [25, -29], [24, -17], [15, -17]], '#EEF9FF', INK, 1.5);
}

/** NEW CLASS 5: Lyra — Mirror Oracle (deploys custom Mirror Pillars!) */
function drawMirrorOracleFigure(ctx, p, flash, time) {
  // Radiant violet-ivory solar mantle
  fillPoly(ctx, [[-5, -33], [-17, -22], [-18, -5], [11, -5], [10, -24]], flash ? '#FFF' : '#4C3685', '#FFE066', 1.6);
  drawSculptedGreaves(ctx, { ...p, boot: '#3A286B', bootHi: '#6E52B5' }, 0.92);
  drawShadedTorso(ctx, '#8A6BE0', '#4A3385', '#FFE066', flash, 0.92);
  // Sunlit face + radiant brass sun-diadem crown
  ctx.fillStyle = p.skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -38, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillPoly(ctx, [[-9, -41], [-11, -49], [-4, -44], [0, -52], [4, -44], [11, -49], [9, -41]], '#FFE066', INK, 1.4);
  // Floating levitating mirror prism crystal + guiding arm
  drawArmAndPauldron(ctx, 6, -28, 12, -25, 16, -28, '#8A6BE0', '#4A3385', '#FFE066', flash);
  const py = -42 + Math.sin(time * 5.5) * 2.5;
  fillPoly(ctx, [[18, py - 12], [25, py], [18, py + 12], [11, py]], '#FFF7CC', '#C98A1A', 1.6);
  fillPoly(ctx, [[18, py - 8], [22, py], [18, py + 8], [14, py]], '#7AF4FF', null);
}

/** NEW CLASS 6: Dorian — Siege Sapper (deploys Oil Amphorae & Shockwave Ram!) */
function drawSiegeSapperFigure(ctx, p, flash, time) {
  // Heavy strapped oil-keg backpack on back
  fillPoly(ctx, [[-17, -33], [-6, -33], [-6, -12], [-17, -12]], '#9E461F', INK, 1.7);
  fillPoly(ctx, [[-17, -26], [-6, -26], [-6, -22], [-17, -22]], '#F2B84B', INK, 1.1);
  drawSculptedGreaves(ctx, { ...p, boot: '#59341E', bootHi: '#9C5C34' }, 1.1);
  drawShadedTorso(ctx, '#E08238', '#8F4218', '#F2C14E', flash, 1.08);
  // Riveted bronze dome sapper helmet + goggles
  const hg = shadedGrad(ctx, -7, -45, 7, -33, '#E8B058', '#8A541C', flash);
  ctx.fillStyle = hg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0, -38, 7.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillPoly(ctx, [[0, -40], [7.5, -40], [7.5, -36.5], [0, -36.5]], '#2B1B14', '#F5C451', 1.1);
  // Heavy bronze battering-ram piston + glowing ember fuse
  drawArmAndPauldron(ctx, 6, -28, 12, -22, 16, -23, '#E08238', '#8F4218', '#F2C14E', flash);
  fillPoly(ctx, [[4, -27], [26, -27], [28, -22], [26, -17], [4, -17]], '#C98A3A', INK, 1.7);
  fillPoly(ctx, [[22, -28], [29, -26], [29, -18], [22, -16]], '#FFE066', INK, 1.4);
  ctx.fillStyle = '#FFE86B';
  ctx.beginPath();
  ctx.arc(-11, -36, 3.6 + Math.sin(time * 12) * 0.9, 0, Math.PI * 2);
  ctx.fill();
}

function drawHalberdierFigure(ctx, p, flash) {
  fillPoly(ctx, [[-5, -33], [-16, -21], [-17, -5], [-4, -8]], '#5E101E', INK, 1.6);
  drawSculptedGreaves(ctx, p, 1.08);
  drawShadedTorso(ctx, '#E33B50', '#7D1624', '#E8B860', flash, 1.1);
  // Horned iron helm
  fillPoly(ctx, [[-6, -42], [-14, -52], [-9, -53], [-3, -44]], '#F2DFC4', INK, 1.4);
  fillPoly(ctx, [[6, -42], [14, -52], [9, -53], [3, -44]], '#F2DFC4', INK, 1.4);
  ctx.fillStyle = '#3B252E';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0, -39, 7.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillPoly(ctx, [[1, -40], [7, -40], [6.5, -37.5], [1, -37.5]], '#FF6B78', null);
  // Sculpted polearm shaft & axe-halberd blade held in gauntleted arm
  drawArmAndPauldron(ctx, 7, -29, 11, -22, 13, -22, '#E33B50', '#7D1624', '#E8B860', flash);
  fillPoly(ctx, [[11.6, -1], [14.6, -1], [14.6, -57], [11.6, -57]], '#87482E', INK, 1.5);
  fillPoly(ctx, [[13, -61], [18.5, -48], [28.5, -42], [20.5, -31.5], [13, -37]], '#F2F6FC', INK, 1.7);
}

function drawSpearmanFigure(ctx, p, flash) {
  drawSculptedGreaves(ctx, p, 0.98);
  drawShadedTorso(ctx, '#BA2D44', '#6E1424', '#D99E4E', flash, 0.98);
  // Iron nasal helm + bronze cheek guards
  ctx.fillStyle = '#52404A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -37, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillPoly(ctx, [[-8, -39], [0, -47], [8, -39]], '#8F7A84', INK, 1.4);
  // Sculpted forward-thrusting spear + round embossed bronze buckler
  drawArmAndPauldron(ctx, 6, -28, 12, -24, 15, -26, '#BA2D44', '#6E1424', '#D99E4E', flash);
  fillPoly(ctx, [[-9, -14], [26, -30], [27.5, -27], [-7.5, -11]], '#A86438', INK, 1.4);
  fillPoly(ctx, [[34.5, -32.5], [24.5, -34], [26.5, -25.5]], '#F5F8FC', INK, 1.5);
  drawArmAndPauldron(ctx, -7, -27, -10, -21, -9, -19, '#BA2D44', '#6E1424', '#D99E4E', flash);
  ctx.fillStyle = '#D49246';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(-9, -19, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFE08A';
  ctx.beginPath();
  ctx.arc(-9, -19, 2.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawArbalestFigure(ctx, p, flash) {
  fillPoly(ctx, [[-3, -33], [-16, -7], [9, -7], [6, -31]], flash ? '#FFF' : '#962044', INK, 1.7);
  drawSculptedGreaves(ctx, p, 0.94);
  drawShadedTorso(ctx, '#CE2E5C', '#781432', '#E8B860', flash, 0.94);
  // Pointed crimson sniper hood + shadowed visor
  fillPoly(ctx, [[-9, -33], [-4, -50], [9, -34], [2, -31]], '#D63262', INK, 1.6);
  fillPoly(ctx, [[-1, -39], [6, -39], [5.5, -35.5], [-1, -35.5]], '#2A141E', null);
  ctx.fillStyle = '#FF9098';
  ctx.fillRect(2.5, -38, 2.5, 1.8);
  // Heavy sculpted steel arbalest crossbow (filled stock & recurve prod!)
  drawArmAndPauldron(ctx, 5, -27, 10, -23, 14, -23, '#CE2E5C', '#781432', '#E8B860', flash);
  fillPoly(ctx, [[2, -21], [27, -21.5], [27, -25], [2, -25.5]], '#784830', INK, 1.5);
  fillPoly(ctx, [[17, -37], [21, -37], [25, -23], [21, -9], [17, -9], [20.5, -23]], '#E4EBF5', INK, 1.5);
  ctx.fillStyle = '#FF646C';
  ctx.beginPath();
  ctx.arc(28, -23.2, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawEnemySapperFigure(ctx, p, flash, time) {
  fillPoly(ctx, [[-16, -32], [-5, -32], [-5, -12], [-16, -12]], '#702C1A', INK, 1.7);
  drawSculptedGreaves(ctx, p, 1.0);
  drawShadedTorso(ctx, '#DE542E', '#8C2914', '#E8B860', flash, 1.02);
  ctx.fillStyle = '#3E2324';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -37, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawArmAndPauldron(ctx, 6, -27, 10, -22, 12, -22, '#DE542E', '#8C2914', '#E8B860', flash);
  ctx.save();
  ctx.translate(6, -27);
  ctx.rotate(-0.6);
  fillPoly(ctx, [[-4, -7], [22, -7], [22, 5], [-4, 5]], '#CF8E48', INK, 1.7);
  fillPoly(ctx, [[17, -8], [23, -8], [23, 6], [17, 6]], '#543222', INK, 1.4);
  ctx.restore();
  ctx.fillStyle = '#FFE86B';
  ctx.beginPath();
  ctx.arc(21, -41, 4.4 + Math.sin(time * 14) * 1.1, 0, Math.PI * 2);
  ctx.fill();
}

function drawBossWardenFigure(ctx, p, flash, time) {
  fillPoly(ctx, [[-6, -39], [-24, -26], [-21, -4], [14, -4], [18, -26]], '#471222', '#F2C14E', 1.7);
  drawSculptedGreaves(ctx, p, 1.18);
  drawShadedTorso(ctx, '#C93048', '#6B1222', '#F7CB56', flash, 1.2);
  ctx.fillStyle = '#361C24';
  ctx.strokeStyle = '#F7CB56';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0, -42, 8.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillPoly(ctx, [[-11, -47], [0, -60 + Math.sin(time * 5)], [11, -47]], '#F7CB56', INK, 1.5);
  // Twin bronze tower shield & halberd
  fillPoly(ctx, [[6, -38], [25, -34], [24, -5], [15, 3], [6, -6]], '#8F1E32', '#F7CB56', 2);
}

function drawBossForgemasterFigure(ctx, p, flash, time) {
  fillPoly(ctx, [[-8, -39], [-24, -24], [-18, -4], [14, -4], [20, -24]], '#5E1E10', '#FFAE42', 1.7);
  drawSculptedGreaves(ctx, p, 1.2);
  drawShadedTorso(ctx, '#E65C26', '#82220E', '#FFCC5C', flash, 1.22);
  ctx.fillStyle = '#2B1814';
  ctx.strokeStyle = '#FFAE42';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -42, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillPoly(ctx, [[12, -2], [16, -2], [16, -54], [12, -54]], '#6E3820', INK, 1.5);
  fillPoly(ctx, [[4, -60], [25, -60], [25, -46], [4, -46]], '#FF8C36', '#FFE47A', 1.8);
  ctx.fillStyle = '#FFF0A0';
  ctx.beginPath();
  ctx.arc(14, -53, 4.5 + Math.sin(time * 10), 0, Math.PI * 2);
  ctx.fill();
}

function drawBossArchitectFigure(ctx, p, flash, time) {
  // Winged crimson-gold Archon cloak!
  fillPoly(ctx, [[-4, -40], [-28, -28], [-21, -3], [15, -3], [24, -26]], '#520E1F', '#FFD95C', 1.8);
  drawSculptedGreaves(ctx, p, 1.2);
  drawShadedTorso(ctx, '#D92446', '#731024', '#FFD95C', flash, 1.22);
  // Mechanical radiant brass sun-crown helm
  ctx.fillStyle = '#2B1520';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(0, -43, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  fillPoly(ctx, [[-3, -44], [5, -44], [4.5, -41.5], [-3, -41.5]], '#FF7A8C', null);
  fillPoly(ctx, [
    [-9, -48], [-15, -64], [-4, -52], [0, -67 + Math.sin(time * 6) * 1.5], [4, -52], [15, -64], [9, -48],
  ], '#FFE066', INK, 1.6);
  // Towering golden Archon War-Glaive held in gauntleted arm
  drawArmAndPauldron(ctx, 10, -32, 15, -24, 16, -24, '#D92446', '#731024', '#FFD95C', flash);
  fillPoly(ctx, [[13.5, 0], [17, 0], [19.5, -59], [16, -59]], '#F0BE4A', INK, 1.6);
  fillPoly(ctx, [[18, -66], [31, -47], [17, -37]], '#FFF3B8', INK, 1.8);
}
