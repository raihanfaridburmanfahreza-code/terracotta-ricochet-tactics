/**
 * Stylized cel-shaded character silhouette renderer with bold ink contours,
 * iconic oversized class weapons, pedestal-bottom status badges, and pulsing
 * striped lethal-damage previews directly on targeted enemy HP bars.
 */

import { rectsOverlap, roundRect } from './iso-projection.js';

export function drawDistinctUnitSilhouette(ctx, unit, cx, cy, zoom, isActive, forecast, time, placedLabels) {
  const isPlayer = unit.team === 'player';
  const scale = (unit.isBoss ? 1.32 : 1.16) * zoom;
  const bob = Math.sin(time * 3.2 + unit.x * 1.4 + unit.y) * 1.6 * scale + unit.anim.hop * zoom;
  const dir = unit.facing >= 0 ? 1 : -1;
  const uy = cy - 4 * zoom - bob;

  ctx.save();

  // Active unit radiant gold halo
  if (isActive) {
    const pulse = 1 + 0.08 * Math.sin(time * 6);
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1 * zoom, 25 * scale * pulse, 12.5 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 217, 90, 0.16)';
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Contact shadow & sculpted ceramic pedestal base
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * zoom, 18.5 * scale, 9.5 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 14, 24, 0.46)';
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(cx, cy + 1.5 * zoom, 16.5 * scale, 8.2 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = isPlayer ? '#154D85' : '#851A2B';
  ctx.fill();
  ctx.strokeStyle = isPlayer ? '#80D4FF' : '#FF8288';
  ctx.lineWidth = 2.1;
  ctx.stroke();

  const flash = unit.anim.flash > 0.35;
  const ink = '#1A1112';

  ctx.translate(cx, uy);
  ctx.scale(dir * scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Grounded boots / dynamic stance
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-4, -10);
  ctx.lineTo(-7, 1);
  ctx.moveTo(4, -10);
  ctx.lineTo(7, 1);
  ctx.stroke();
  ctx.strokeStyle = isPlayer ? '#275D94' : '#5E1A26';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  if (unit.silhouette === 'shield_pike') {
    // VANGUARD: broad heroic torso + billowing cobalt cape + huge Kite Tower Shield + upright spear
    ctx.fillStyle = flash ? '#FFF' : '#124273';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -31);
    ctx.lineTo(-17, -3);
    ctx.lineTo(-2, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tall vertical spear
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(-3, -4);
    ctx.lineTo(1, -54);
    ctx.stroke();
    ctx.strokeStyle = '#D9C39E';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = '#F2F7FF';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(1, -61);
    ctx.lineTo(6, -49);
    ctx.lineTo(-4, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored torso & broad shoulder pauldron
    ctx.fillStyle = flash ? '#FFF' : '#1F72C4';
    ctx.beginPath();
    ctx.moveTo(-9, -32);
    ctx.lineTo(8, -32);
    ctx.lineTo(7, -10);
    ctx.lineTo(-8, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crested bronze-gold helm
    ctx.fillStyle = '#DCE8F5';
    ctx.beginPath();
    ctx.arc(0, -37, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD757';
    ctx.beginPath();
    ctx.moveTo(-9, -41);
    ctx.quadraticCurveTo(-1, -51, 8, -40);
    ctx.lineTo(2, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Iconic oversized royal-cobalt Tower Shield with gold sun chevron
    ctx.fillStyle = flash ? '#FFF' : '#1D7AD6';
    ctx.beginPath();
    ctx.moveTo(4, -36);
    ctx.lineTo(20, -32);
    ctx.lineTo(19, -8);
    ctx.lineTo(12, 0);
    ctx.lineTo(4, -8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = '#FFD757';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(7, -23);
    ctx.lineTo(12, -16);
    ctx.lineTo(17, -23);
    ctx.stroke();
  } else if (unit.silhouette === 'brim_carbine') {
    // SLINGER: dynamic aiming stance + wide-brimmed terracotta Mediterranean sun hat + long brass ricochet carbine!
    ctx.fillStyle = flash ? '#FFF' : '#17528F';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-2, -30);
    ctx.lineTo(-17, -8);
    ctx.lineTo(-4, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Poncho torso
    ctx.fillStyle = flash ? '#FFF' : '#2379CC';
    ctx.beginPath();
    ctx.moveTo(-7, -30);
    ctx.lineTo(7, -29);
    ctx.lineTo(5, -10);
    ctx.lineTo(-6, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Head + iconic tilted wide-brim sun hat
    ctx.fillStyle = '#F2CAA2';
    ctx.beginPath();
    ctx.arc(0, -35, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D46840';
    ctx.beginPath();
    ctx.ellipse(0, -39, 15.5, 4.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A64827';
    ctx.beginPath();
    ctx.arc(0, -40, 6.8, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFD757';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6.5, -39.5);
    ctx.lineTo(6.5, -39.5);
    ctx.stroke();

    // Oversized gleaming brass ricochet carbine with amber muzzle sight
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(27, -28);
    ctx.stroke();
    ctx.strokeStyle = '#824C28';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-3, -22);
    ctx.lineTo(8, -24.2);
    ctx.stroke();
    ctx.strokeStyle = '#FFD55C';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(7, -24);
    ctx.lineTo(27, -28);
    ctx.stroke();
    ctx.fillStyle = '#FFF8C4';
    ctx.beginPath();
    ctx.arc(28, -28.2, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.silhouette === 'coil_staff') {
    // VOLT-ARTIFICER: angular teal-gold scholar mantle + tall twin-prong brass lightning coil staff!
    ctx.fillStyle = flash ? '#FFF' : '#146F82';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(-13, -3);
    ctx.lineTo(11, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing cyan trim chevron
    ctx.strokeStyle = '#64F2FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.lineTo(0, -21);
    ctx.lineTo(6, -14);
    ctx.stroke();

    // Pointed scholar cowl
    ctx.fillStyle = '#1E95AA';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -37, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C4FAFF';
    ctx.fillRect(1, -38, 4.6, 2.6);

    // Tall brass twin-prong tuning-fork staff + crackling cyan orb!
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(13, -2);
    ctx.lineTo(13, -44);
    ctx.moveTo(13, -44);
    ctx.lineTo(6, -55);
    ctx.moveTo(13, -44);
    ctx.lineTo(20, -55);
    ctx.stroke();
    ctx.strokeStyle = '#F2C14E';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    const orbR = 6 + Math.sin(time * 9) * 1.1;
    ctx.fillStyle = 'rgba(72, 240, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(13, -53, orbR + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C8FCFF';
    ctx.beginPath();
    ctx.arc(13, -53, orbR * 0.72, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.silhouette === 'hook_scarf') {
    // VAULTER: forward-leaping emerald agile silhouette + long sweeping saffron scarf + dual curved crescent hook-blades!
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7.2;
    ctx.beginPath();
    ctx.moveTo(-2, -29);
    ctx.quadraticCurveTo(-15, -35, -26, -24 + Math.sin(time * 7) * 2.5);
    ctx.stroke();
    ctx.strokeStyle = '#FFD449';
    ctx.lineWidth = 4.6;
    ctx.stroke();

    ctx.fillStyle = flash ? '#FFF' : '#248F5F';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-6, -29);
    ctx.lineTo(9, -26);
    ctx.lineTo(6, -9);
    ctx.lineTo(-8, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#196B47';
    ctx.beginPath();
    ctx.arc(3, -34, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Twin oversized gleaming crescent hook-blades spread wide!
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(15, -21, 9, -1.0, 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-10, -16, 7.5, 1.8, 4.2);
    ctx.stroke();
    ctx.strokeStyle = '#EAF7FF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(15, -21, 9, -1.0, 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-10, -16, 7.5, 1.8, 4.2);
    ctx.stroke();
  } else if (unit.silhouette === 'horned_halberd') {
    // CRIMSON HALBERDIER: wide crimson-plated brute + horned iron helm + huge wide crescent halberd axe!
    ctx.fillStyle = flash ? '#FFF' : '#BD2639';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, -33);
    ctx.lineTo(11, -33);
    ctx.lineTo(8, -10);
    ctx.lineTo(-8, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38242C';
    ctx.beginPath();
    ctx.arc(0, -38, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Bold ivory horns
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(-5, -42);
    ctx.lineTo(-12, -50);
    ctx.moveTo(5, -42);
    ctx.lineTo(12, -50);
    ctx.stroke();
    ctx.strokeStyle = '#F2DEC4';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Massive wide crescent halberd polearm
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(12, -1);
    ctx.lineTo(12, -56);
    ctx.stroke();
    ctx.strokeStyle = '#7D422A';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = '#E8ECF4';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(12, -59);
    ctx.lineTo(17, -48);
    ctx.lineTo(27, -42);
    ctx.lineTo(19, -32);
    ctx.lineTo(12, -37);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (unit.silhouette === 'hooded_crossbow') {
    // CRIMSON ARBALEST: kneeling silhouette + sharp crimson cowl + huge wide horizontal crossbow prod!
    ctx.fillStyle = flash ? '#FFF' : '#962044';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-3, -31);
    ctx.lineTo(-15, -6);
    ctx.lineTo(8, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C42958';
    ctx.beginPath();
    ctx.moveTo(-8, -31);
    ctx.lineTo(-3, -48);
    ctx.lineTo(8, -31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wide horizontal steel crossbow prod + glowing crimson bolt
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(2, -23);
    ctx.lineTo(25, -23);
    ctx.moveTo(18, -36);
    ctx.quadraticCurveTo(25, -23, 18, -10);
    ctx.stroke();
    ctx.strokeStyle = '#DCE2EC';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.fillStyle = '#FF6E6E';
    ctx.beginPath();
    ctx.arc(26, -23, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.silhouette === 'mortar_pack') {
    // SCARLET SAPPER: bulky alchemical pack + huge bronze shoulder mortar cannon + blazing fuse spark!
    ctx.fillStyle = '#6E2B19';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.fillRect(-15, -31, 11, 19);
    ctx.strokeRect(-15, -31, 11, 19);

    ctx.fillStyle = flash ? '#FFF' : '#D44D28';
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
    ctx.fillStyle = '#C98948';
    ctx.fillRect(-4, -8, 26, 12);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(-4, -8, 26, 12);
    ctx.restore();

    ctx.fillStyle = '#FFE466';
    ctx.beginPath();
    ctx.arc(21, -41, 4.4 + Math.sin(time * 14) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // CRIMSON ARCHITECT BOSS: towering royal mantle, double-plumed gold crown helm, gleaming golden war-glaive!
    ctx.fillStyle = '#4A0C1A';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -37);
    ctx.lineTo(-20, -3);
    ctx.lineTo(14, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flash ? '#FFF' : '#B51A34';
    ctx.fillRect(-10, -36, 20, 25);
    ctx.strokeStyle = '#FFD757';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-10, -36, 20, 25);

    ctx.fillStyle = '#2B1520';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, -42, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFD757';
    ctx.beginPath();
    ctx.moveTo(-7, -47);
    ctx.lineTo(-12, -61);
    ctx.lineTo(0, -51);
    ctx.lineTo(12, -61);
    ctx.lineTo(7, -47);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(17, -58);
    ctx.stroke();
    ctx.strokeStyle = '#FFD55C';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#FFF0A8';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(17, -63);
    ctx.lineTo(28, -46);
    ctx.lineTo(16, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Overhead HP bar + pulsing striped lethal-damage preview + collision-free nameplate
  const barW = (unit.isBoss ? 54 : 42) * zoom;
  const barH = 7 * zoom;
  const barX = cx - barW * 0.5;
  let barY = uy - (unit.isBoss ? 86 : 74) * zoom;

  if (placedLabels) {
    const labelRect = { x: barX - 10, y: barY - 15, w: barW + 24, h: 24 };
    let tries = 0;
    while (tries < 4 && placedLabels.some((r) => rectsOverlap(r, labelRect))) {
      barY -= 17;
      labelRect.y = barY - 15;
      tries++;
    }
    placedLabels.push(labelRect);
  }

  ctx.fillStyle = 'rgba(10, 15, 28, 0.92)';
  ctx.fillRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3);

  const hpFrac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = isPlayer ? '#38C8FF' : '#F44E5E';
  ctx.fillRect(barX, barY, barW * hpFrac, barH);

  // Predicted damage preview directly on targeted enemy's HP bar (high-contrast gold/white pulse + KO pill!)
  const isTargeted = Boolean(forecast && forecast.target && forecast.target.id === unit.id);
  if (isTargeted) {
    const afterFrac = Math.max(0, (unit.hp - forecast.totalDamage) / unit.maxHp);
    const dmgX = barX + barW * afterFrac;
    const dmgW = barW * (hpFrac - afterFrac);
    const pulse = 0.72 + 0.28 * Math.sin(time * 10);
    ctx.fillStyle = `rgba(255, 228, 88, ${pulse})`;
    ctx.fillRect(dmgX, barY, dmgW, barH);
    // Crisp white diagonal hatch ticks over predicted damage chunk
    ctx.strokeStyle = 'rgba(20, 14, 6, 0.75)';
    ctx.lineWidth = 1.4;
    for (let sx = dmgX + 3; sx < dmgX + dmgW; sx += 5) {
      ctx.beginPath();
      ctx.moveTo(sx, barY);
      ctx.lineTo(sx - 3, barY + barH);
      ctx.stroke();
    }
    if (forecast.isLethal) {
      const kx = barX + barW + 4;
      const ky = barY - 3;
      ctx.fillStyle = '#FF4757';
      roundRect(ctx, kx, ky, 26, 13, 4);
      ctx.fill();
      ctx.strokeStyle = '#FFE46B';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#FFF';
      ctx.font = '900 8.8px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KO!', kx + 13, ky + 7);
      ctx.textBaseline = 'alphabetic';
    }
  }

  ctx.fillStyle = 'rgba(8, 12, 22, 0.58)';
  for (let hp = 4; hp < unit.maxHp; hp += 4) {
    ctx.fillRect(barX + (hp / unit.maxHp) * barW, barY, 1, barH);
  }

  ctx.font = `800 ${Math.round(10 * zoom)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(8, 13, 24, 0.96)';
  const tagText = `${unit.name} ${unit.hp}`;
  ctx.strokeText(tagText, cx, barY - 4);
  ctx.fillStyle = isActive ? '#FFE46B' : isPlayer ? '#DCF4FF' : '#FFD8DC';
  ctx.fillText(tagText, cx, barY - 4);

  // Pedestal-bottom status chips (never obscure helmets or weapons)
  const badges = [];
  if (unit.statuses.soaked > 0) badges.push({ t: 'SOAK', c: '#54E4FF' });
  if (unit.statuses.marked > 0) badges.push({ t: 'MARK', c: '#FFD757' });
  if (unit.statuses.pinned > 0) badges.push({ t: 'PIN', c: '#FFA04D' });
  if (unit.statuses.stunned > 0) badges.push({ t: 'STUN', c: '#FFE86B' });
  if (unit.guarding) badges.push({ t: 'GUARD', c: '#78F2A8' });
  if (badges.length > 0) {
    ctx.font = `800 ${Math.round(8.5 * zoom)}px system-ui, sans-serif`;
    let bx = cx - ((badges.length - 1) * 32 * zoom) * 0.5;
    const badgeY = cy + 13 * zoom;
    for (const b of badges) {
      ctx.fillStyle = 'rgba(9, 14, 26, 0.92)';
      roundRect(ctx, bx - 15 * zoom, badgeY - 5.5 * zoom, 30 * zoom, 11 * zoom, 4 * zoom);
      ctx.fill();
      ctx.fillStyle = b.c;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.t, bx, badgeY + 0.5);
      bx += 32 * zoom;
    }
    ctx.textBaseline = 'alphabetic';
  }
}
