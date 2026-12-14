/**
 * Layered, rim-lit isometric character miniatures with distinct faction armor,
 * flowing cloaks, engraved shields, custom class weapons, and a winged-cape Boss.
 */

export function drawLayeredUnitMiniature(ctx, unit, cx, cy, zoom, isActive, time) {
  const isPlayer = unit.team === 'player';
  const scale = (unit.isBoss ? 1.34 : 1.18) * zoom;
  const bob = Math.sin(time * 3.2 + unit.x * 1.4 + unit.y) * 1.5 * scale + unit.anim.hop * zoom;
  const dir = unit.facing >= 0 ? 1 : -1;
  const uy = cy - 4 * zoom - bob;
  const sqY = unit.anim.squashY || 1;
  const sqX = 1 / Math.sqrt(sqY);

  ctx.save();

  // Active unit radiant sunlight turn ring
  if (isActive) {
    const pulse = 1 + 0.08 * Math.sin(time * 6);
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1 * zoom, 26 * scale * pulse, 13 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 222, 92, 0.22)';
    ctx.fill();
    ctx.strokeStyle = '#FFE466';
    ctx.lineWidth = 3.2;
    ctx.stroke();
  }

  // Boss Phase-2 golden Archon Decree aura
  if (unit.isBoss && unit.bossPhase >= 2) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1 * zoom, 29 * scale, 14.5 * scale, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 110, 140, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Soft elliptical contact shadow & sculpted beveled pedestal
  ctx.beginPath();
  ctx.ellipse(cx + 2 * zoom, cy + 5 * zoom, 19.5 * scale, 10 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(12, 16, 26, 0.44)';
  ctx.fill();

  const baseGrad = ctx.createLinearGradient(cx - 16 * scale, cy, cx + 16 * scale, cy);
  if (isPlayer) {
    baseGrad.addColorStop(0, '#2B86DF');
    baseGrad.addColorStop(1, '#103D6E');
  } else {
    baseGrad.addColorStop(0, '#C92B42');
    baseGrad.addColorStop(1, '#611120');
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1.5 * zoom, 16.5 * scale, 8.2 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = baseGrad;
  ctx.fill();
  ctx.strokeStyle = isPlayer ? '#A8E4FF' : '#FF969E';
  ctx.lineWidth = 2.1;
  ctx.stroke();

  const flash = unit.anim.flash > 0.35;
  const ink = '#1B1112';
  ctx.translate(cx, uy);
  ctx.scale(dir * scale * sqX, scale * sqY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Layered armored boots & greaves (no stick legs!)
  drawBoots(ctx, isPlayer, ink);

  switch (unit.silhouette) {
    case 'shield_pike':
      drawVanguardMiniature(ctx, flash, ink);
      break;
    case 'brim_carbine':
      drawSlingerMiniature(ctx, flash, ink);
      break;
    case 'coil_staff':
      drawArtificerMiniature(ctx, flash, ink, time);
      break;
    case 'hook_scarf':
      drawVaulterMiniature(ctx, flash, ink, time);
      break;
    case 'horned_halberd':
      drawHalberdierMiniature(ctx, flash, ink);
      break;
    case 'iron_spear':
      drawSpearmanMiniature(ctx, flash, ink);
      break;
    case 'hooded_crossbow':
      drawArbalestMiniature(ctx, flash, ink);
      break;
    case 'mortar_pack':
      drawSapperMiniature(ctx, flash, ink, time);
      break;
    default:
      drawArchitectBossMiniature(ctx, flash, ink, time);
      break;
  }

  ctx.restore();
}

function drawBoots(ctx, isPlayer, ink) {
  ctx.fillStyle = isPlayer ? '#1E4672' : '#4D1420';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.fillRect(-8, -11, 5.5, 11);
  ctx.strokeRect(-8, -11, 5.5, 11);
  ctx.fillRect(2.5, -11, 5.5, 11);
  ctx.strokeRect(2.5, -11, 5.5, 11);
}

function drawVanguardMiniature(ctx, flash, ink) {
  // Flowing cobalt-gold mantle cape
  ctx.fillStyle = flash ? '#FFF' : '#13447A';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-4, -33);
  ctx.quadraticCurveTo(-16, -20, -18, -3);
  ctx.lineTo(-2, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tall upright lance behind shoulder
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-3, -4);
  ctx.lineTo(1, -55);
  ctx.stroke();
  ctx.strokeStyle = '#DFC59A';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#F7FBFF';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(1, -63);
  ctx.lineTo(6.5, -49);
  ctx.lineTo(-4.5, -49);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Layered breastplate + shoulder pauldron + warm rim light
  const tg = ctx.createLinearGradient(-10, -34, 10, -10);
  tg.addColorStop(0, flash ? '#FFF' : '#3C9AF0');
  tg.addColorStop(1, flash ? '#FFF' : '#144F8C');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(-10, -33);
  ctx.lineTo(9, -33);
  ctx.lineTo(8, -10);
  ctx.lineTo(-9, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crested helm with plumed gold crest
  ctx.fillStyle = '#E6F0FA';
  ctx.beginPath();
  ctx.arc(0, -38, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#203854';
  ctx.fillRect(1, -39, 5.5, 2.4);
  ctx.fillStyle = '#FFD957';
  ctx.beginPath();
  ctx.moveTo(-10, -42);
  ctx.quadraticCurveTo(-1, -53, 8, -41);
  ctx.lineTo(2, -39);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Engraved royal-cobalt Kite Tower Shield with gold sun emblem
  const sg = ctx.createLinearGradient(4, -36, 21, -2);
  sg.addColorStop(0, '#44A2F7');
  sg.addColorStop(1, '#125396');
  ctx.fillStyle = flash ? '#FFF' : sg;
  ctx.beginPath();
  ctx.moveTo(4, -37);
  ctx.lineTo(21, -33);
  ctx.lineTo(20, -8);
  ctx.lineTo(12, 1);
  ctx.lineTo(4, -8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.1;
  ctx.stroke();
  ctx.strokeStyle = '#FFE066';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(7, -24);
  ctx.lineTo(12.5, -16);
  ctx.lineTo(18, -24);
  ctx.stroke();
}

function drawSlingerMiniature(ctx, flash, ink) {
  ctx.fillStyle = flash ? '#FFF' : '#185494';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-2, -31);
  ctx.quadraticCurveTo(-14, -22, -18, -8);
  ctx.lineTo(-4, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tailored Mediterranean poncho tunic + leather bandolier
  const tg = ctx.createLinearGradient(-8, -31, 8, -10);
  tg.addColorStop(0, flash ? '#FFF' : '#3594EA');
  tg.addColorStop(1, flash ? '#FFF' : '#175494');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(-8, -31);
  ctx.lineTo(8, -30);
  ctx.lineTo(6.5, -10);
  ctx.lineTo(-7, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#E09A48';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-6, -29);
  ctx.lineTo(5, -13);
  ctx.stroke();

  // Head + tilted terracotta sun hat with gold ribbon
  ctx.fillStyle = '#F5CEA8';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0, -36, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D96B40';
  ctx.beginPath();
  ctx.ellipse(0, -40, 16, 4.4, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#A84826';
  ctx.beginPath();
  ctx.arc(0, -41, 7, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#FFE066';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-7, -40.5);
  ctx.lineTo(7, -40.5);
  ctx.stroke();

  // Polished brass ricochet carbine with glowing sight
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(-4, -22);
  ctx.lineTo(28, -28);
  ctx.stroke();
  ctx.strokeStyle = '#8A502A';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-3, -22);
  ctx.lineTo(9, -24.4);
  ctx.stroke();
  ctx.strokeStyle = '#FFD95C';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(8, -24.2);
  ctx.lineTo(28, -28);
  ctx.stroke();
  ctx.fillStyle = '#FFF9C8';
  ctx.beginPath();
  ctx.arc(29, -28.2, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawArtificerMiniature(ctx, flash, ink, time) {
  const rg = ctx.createLinearGradient(-12, -34, 12, -4);
  rg.addColorStop(0, flash ? '#FFF' : '#25A5BD');
  rg.addColorStop(1, flash ? '#FFF' : '#105A6B');
  ctx.fillStyle = rg;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-4, -34);
  ctx.lineTo(6, -34);
  ctx.lineTo(12, -4);
  ctx.lineTo(-14, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden brass shoulder collar + glowing cyan stole
  ctx.strokeStyle = '#FFD95C';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-7, -30);
  ctx.lineTo(7, -30);
  ctx.stroke();
  ctx.strokeStyle = '#6CF5FF';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-7, -14);
  ctx.lineTo(0, -23);
  ctx.lineTo(6, -14);
  ctx.stroke();

  // Scholar cowl & glowing visor
  ctx.fillStyle = '#1E95AA';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -38, 7.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D6FCFF';
  ctx.fillRect(1, -39, 5, 2.8);

  // Twin-prong brass lightning coil staff
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(14, -2);
  ctx.lineTo(14, -45);
  ctx.moveTo(14, -45);
  ctx.lineTo(6.5, -56);
  ctx.moveTo(14, -45);
  ctx.lineTo(21.5, -56);
  ctx.stroke();
  ctx.strokeStyle = '#F5C451';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  const orbR = 6.2 + Math.sin(time * 9) * 1.1;
  ctx.fillStyle = 'rgba(72, 240, 255, 0.45)';
  ctx.beginPath();
  ctx.arc(14, -54, orbR + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D6FDFF';
  ctx.beginPath();
  ctx.arc(14, -54, orbR * 0.72, 0, Math.PI * 2);
  ctx.fill();
}

function drawVaulterMiniature(ctx, flash, ink, time) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = 7.6;
  ctx.beginPath();
  ctx.moveTo(-2, -30);
  ctx.quadraticCurveTo(-16, -36, -27, -24 + Math.sin(time * 7) * 2.5);
  ctx.stroke();
  ctx.strokeStyle = '#FFD94D';
  ctx.lineWidth = 4.8;
  ctx.stroke();

  const vg = ctx.createLinearGradient(-8, -30, 10, -10);
  vg.addColorStop(0, flash ? '#FFF' : '#35B87B');
  vg.addColorStop(1, flash ? '#FFF' : '#186643');
  ctx.fillStyle = vg;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-7, -30);
  ctx.lineTo(9, -27);
  ctx.lineTo(7, -9);
  ctx.lineTo(-9, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1E7A51';
  ctx.beginPath();
  ctx.arc(3, -35, 6.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Twin curved silver hook blades
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.arc(16, -22, 9.2, -1.0, 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-10, -16, 7.8, 1.8, 4.2);
  ctx.stroke();
  ctx.strokeStyle = '#EEF9FF';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(16, -22, 9.2, -1.0, 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-10, -16, 7.8, 1.8, 4.2);
  ctx.stroke();
}

function drawHalberdierMiniature(ctx, flash, ink) {
  const hg = ctx.createLinearGradient(-11, -34, 11, -10);
  hg.addColorStop(0, flash ? '#FFF' : '#DF384C');
  hg.addColorStop(1, flash ? '#FFF' : '#7D1624');
  ctx.fillStyle = hg;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, -34);
  ctx.lineTo(12, -34);
  ctx.lineTo(9, -10);
  ctx.lineTo(-9, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38242C';
  ctx.beginPath();
  ctx.arc(0, -39, 7.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-5, -43);
  ctx.lineTo(-12, -51);
  ctx.moveTo(5, -43);
  ctx.lineTo(12, -51);
  ctx.stroke();
  ctx.strokeStyle = '#F5E2C8';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.8;
  ctx.beginPath();
  ctx.moveTo(13, -1);
  ctx.lineTo(13, -57);
  ctx.stroke();
  ctx.strokeStyle = '#82462C';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#EEF2FA';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(13, -60);
  ctx.lineTo(18, -48);
  ctx.lineTo(28, -42);
  ctx.lineTo(20, -32);
  ctx.lineTo(13, -37);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawSpearmanMiniature(ctx, flash, ink) {
  // Distinct sleek crimson-iron spearman with round buckler & angled forward spear!
  ctx.fillStyle = flash ? '#FFF' : '#A8263C';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-8, -31);
  ctx.lineTo(8, -31);
  ctx.lineTo(7, -10);
  ctx.lineTo(-7, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4B3A42';
  ctx.beginPath();
  ctx.arc(0, -36, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Round bronze buckler on side
  ctx.fillStyle = '#C98A42';
  ctx.beginPath();
  ctx.arc(-8, -20, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Angled forward-thrusting spear
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.8;
  ctx.beginPath();
  ctx.moveTo(-10, -16);
  ctx.lineTo(28, -32);
  ctx.stroke();
  ctx.strokeStyle = '#A66238';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#F2F5FA';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(34, -34.5);
  ctx.lineTo(24, -35.5);
  ctx.lineTo(26, -27.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawArbalestMiniature(ctx, flash, ink) {
  ctx.fillStyle = flash ? '#FFF' : '#9C2246';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-3, -32);
  ctx.lineTo(-16, -6);
  ctx.lineTo(9, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#CE2C5C';
  ctx.beginPath();
  ctx.moveTo(-8, -32);
  ctx.lineTo(-3, -49);
  ctx.lineTo(8, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(2, -23);
  ctx.lineTo(26, -23);
  ctx.moveTo(19, -37);
  ctx.quadraticCurveTo(26, -23, 19, -9);
  ctx.stroke();
  ctx.strokeStyle = '#E0E6F0';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.fillStyle = '#FF6E6E';
  ctx.beginPath();
  ctx.arc(27, -23, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawSapperMiniature(ctx, flash, ink, time) {
  ctx.fillStyle = '#6E2B19';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.fillRect(-15, -31, 11, 19);
  ctx.strokeRect(-15, -31, 11, 19);

  ctx.fillStyle = flash ? '#FFF' : '#D9502A';
  ctx.fillRect(-6, -30, 14, 19);
  ctx.strokeRect(-6, -30, 14, 19);

  ctx.fillStyle = '#3B2322';
  ctx.beginPath();
  ctx.arc(1, -35, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(4, -28);
  ctx.rotate(-0.62);
  ctx.fillStyle = '#CE8E4A';
  ctx.fillRect(-4, -8, 26, 12);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(-4, -8, 26, 12);
  ctx.restore();

  ctx.fillStyle = '#FFE86B';
  ctx.beginPath();
  ctx.arc(21, -41, 4.6 + Math.sin(time * 14) * 1.1, 0, Math.PI * 2);
  ctx.fill();
}

function drawArchitectBossMiniature(ctx, flash, ink, time) {
  // Winged crimson-gold archon cloak!
  ctx.fillStyle = '#520E1F';
  ctx.strokeStyle = '#FFD95C';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-4, -39);
  ctx.lineTo(-26, -28);
  ctx.lineTo(-20, -4);
  ctx.lineTo(14, -4);
  ctx.lineTo(22, -26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gilded royal breastplate
  const bg = ctx.createLinearGradient(-11, -38, 11, -10);
  bg.addColorStop(0, flash ? '#FFF' : '#D12242');
  bg.addColorStop(1, flash ? '#FFF' : '#731024');
  ctx.fillStyle = bg;
  ctx.fillRect(-10, -37, 20, 26);
  ctx.strokeStyle = '#FFD95C';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(-10, -37, 20, 26);

  // Mechanical radiant brass crown helm
  ctx.fillStyle = '#2B1520';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(0, -43, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFE066';
  ctx.beginPath();
  ctx.moveTo(-9, -48);
  ctx.lineTo(-14, -63);
  ctx.lineTo(-4, -52);
  ctx.lineTo(0, -65 + Math.sin(time * 6) * 1.5);
  ctx.lineTo(4, -52);
  ctx.lineTo(14, -63);
  ctx.lineTo(9, -48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Towering golden Archon War-Glaive
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(18, -59);
  ctx.stroke();
  ctx.strokeStyle = '#FFD95C';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#FFF2B2';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(18, -65);
  ctx.lineTo(30, -47);
  ctx.lineTo(17, -38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
