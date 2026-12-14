/**
 * Zero-overlap overhead unit HP bars, pulsing striped lethal damage previews,
 * collision-free KO! pills, nameplates, and pedestal status chips via LabelPlacer.
 * Two-phase layout (reserve BEFORE trajectories, paint AFTER trajectories) prevents
 * trajectory beams from slicing across unit text while preventing label eviction.
 */

import { roundRect } from './iso-projection.js';
import { getUnitStatusBadges } from './status-effects.js';

export function reserveUnitBadgeSlots(ctx, unitPositions, zoom, activeId, forecast, placer) {
  const layouts = [];
  ctx.save();
  for (const up of unitPositions) {
    const { unit, cx, cy } = up;
    const barW = (unit.isBoss ? 56 : 44) * zoom;
    const desiredY = cy - (unit.isBoss ? 92 : 78) * zoom;
    const isTargeted = Boolean(forecast && forecast.target && forecast.target.id === unit.id);
    const hasKo = isTargeted && forecast.isLethal;
    const tagText = `${unit.name} ${unit.hp}`;

    ctx.font = `800 ${Math.round(10 * zoom)}px system-ui, sans-serif`;
    const textW = ctx.measureText(tagText).width;
    const plateW = Math.max(barW + (hasKo ? 30 : 4), textW + 8);
    const plateH = 22 * zoom;
    const slot = placer.placeCentered(cx, desiredY, plateW, plateH, `unit_${unit.id}`, true, true);

    const badges = getUnitStatusBadges(unit);
    let badgeSlot = null;
    if (badges.length > 0) {
      const chipW = 34 * zoom;
      const chipH = 12 * zoom;
      const totalW = badges.length * chipW + (badges.length - 1) * 3;
      badgeSlot = placer.placeCentered(cx, cy + 16 * zoom, totalW, chipH, `status_${unit.id}`, false, true);
    }

    layouts.push({
      unit,
      isActive: activeId === unit.id,
      isTargeted,
      hasKo,
      tagText,
      textW,
      barW,
      slot,
      badges,
      badgeSlot,
    });
  }
  ctx.restore();
  return layouts;
}

export function drawUnitHudBadges(ctx, layout, zoom, forecast, time) {
  const { unit, isActive, isTargeted, hasKo, tagText, textW, barW, slot, badges, badgeSlot } = layout;
  const isPlayer = unit.team === 'player';
  const barH = 7 * zoom;
  const barX = slot.x - barW * 0.5 - (hasKo ? 13 : 0);
  const barY = slot.top + 13 * zoom;

  ctx.save();
  ctx.font = `800 ${Math.round(10 * zoom)}px system-ui, sans-serif`;

  // Crisp opaque dark nameplate pill painted OVER trajectory beams -> zero beam slicing!
  ctx.fillStyle = 'rgba(10, 16, 28, 0.90)';
  roundRect(ctx, slot.x - textW * 0.5 - 5, slot.top - 1, textW + 10, 13 * zoom, 4);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = isActive ? '#FFE86B' : isPlayer ? '#E4F6FF' : '#FFE0E4';
  ctx.fillText(tagText, slot.x, slot.top + 1);

  ctx.fillStyle = 'rgba(8, 13, 24, 0.96)';
  ctx.fillRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3);

  const hpFrac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = isPlayer ? '#38C8FF' : '#F44E5E';
  ctx.fillRect(barX, barY, barW * hpFrac, barH);

  if (isTargeted) {
    const afterFrac = Math.max(0, (unit.hp - forecast.totalDamage) / unit.maxHp);
    const dmgX = barX + barW * afterFrac;
    const dmgW = barW * (hpFrac - afterFrac);
    const pulse = 0.72 + 0.28 * Math.sin(time * 10);
    ctx.fillStyle = `rgba(255, 228, 88, ${pulse})`;
    ctx.fillRect(dmgX, barY, dmgW, barH);
    ctx.strokeStyle = 'rgba(20, 14, 6, 0.78)';
    ctx.lineWidth = 1.4;
    for (let sx = dmgX + 3; sx < dmgX + dmgW; sx += 5) {
      ctx.beginPath();
      ctx.moveTo(sx, barY);
      ctx.lineTo(sx - 3, barY + barH);
      ctx.stroke();
    }
    if (hasKo) {
      const kx = barX + barW + 4;
      const ky = barY - 3;
      ctx.fillStyle = '#E63946';
      roundRect(ctx, kx, ky, 26, 13, 4);
      ctx.fill();
      ctx.strokeStyle = '#FFE46B';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#FFF';
      ctx.font = '900 8.6px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KO!', kx + 13, ky + 7);
    }
  }

  ctx.fillStyle = 'rgba(8, 12, 22, 0.56)';
  for (let hp = 4; hp < unit.maxHp; hp += 4) {
    ctx.fillRect(barX + (hp / unit.maxHp) * barW, barY, 1, barH);
  }

  if (badges.length > 0 && badgeSlot) {
    ctx.font = `800 ${Math.round(8.4 * zoom)}px system-ui, sans-serif`;
    const chipW = 34 * zoom;
    const chipH = 12 * zoom;
    let bx = badgeSlot.left;
    for (const b of badges) {
      ctx.fillStyle = 'rgba(9, 14, 26, 0.94)';
      roundRect(ctx, bx, badgeSlot.top, chipW, chipH, 4 * zoom);
      ctx.fill();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = b.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.short, bx + chipW * 0.5, badgeSlot.top + chipH * 0.5 + 0.5);
      bx += chipW + 3;
    }
  }

  ctx.restore();
}
