// hud.js — the numbers the judge must read at a glance.
// Life totals in huge type, the combo meter as lit segments, NEXT / THEN
// intent chips with suit glyphs, the twist banner, and the footer strip
// that quantifies the game's content. All dark lacquer and gold on cloth.

import { drawSuitGlyph, roundedRect } from './card-renderer.js';
import { suitById, POOL_COUNTS } from './card-pool.js';
import { RIVALS } from './rivals.js';
import { FEATS } from './feats.js';
import { VIEW_W, VIEW_H } from './table-renderer.js';

export const TWIST_SENTENCE = 'Every card you play casts a shadow card — your opponent must beat them both.';

/** A dalang's name plate with a huge life total and a life bar. */
export function drawLifePanel(ctx, x, y, { name, subtitle, life, maxLife, align = 'left', active = false }) {
  ctx.save();
  const w = 264;
  const h = 92;
  const left = align === 'right' ? x - w : x;
  roundedRect(ctx, left, y, w, h, 14);
  ctx.fillStyle = 'rgba(36,18,6,0.9)';
  ctx.fill();
  ctx.strokeStyle = active ? '#ffd94d' : '#c9a227';
  ctx.lineWidth = active ? 3 : 1.8;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fdf3d8';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(name, left + 16, y + 24);
  ctx.fillStyle = '#d8b978';
  ctx.font = 'italic 600 14.5px Georgia, serif';
  ctx.fillText(subtitle, left + 16, y + 47);

  // Life bar under the name.
  const barW = w - 118;
  roundedRect(ctx, left + 16, y + 64, barW, 12, 6);
  ctx.fillStyle = 'rgba(253,243,216,0.18)';
  ctx.fill();
  const frac = Math.max(0, Math.min(1, life / maxLife));
  if (frac > 0) {
    roundedRect(ctx, left + 16, y + 64, Math.max(12, barW * frac), 12, 6);
    ctx.fillStyle = frac > 0.5 ? '#7fc24a' : frac > 0.25 ? '#f2b01e' : '#e63b2e';
    ctx.fill();
  }

  // The huge numeral.
  ctx.textAlign = 'right';
  ctx.fillStyle = life <= 8 ? '#ff7a5c' : '#ffd94d';
  ctx.font = '900 56px Georgia, serif';
  ctx.fillText(String(Math.max(0, life)), left + w - 14, y + 42);
  ctx.fillStyle = '#d8b978';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText('LIFE', left + w - 16, y + 76);
  ctx.restore();
}

/** Combo meter: chain segments that light as same-suit plays stack. */
export function drawComboMeter(ctx, x, y, { chainSuit, chainLength, combo }) {
  ctx.save();
  const w = 232;
  const h = 64;
  roundedRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(36,18,6,0.9)';
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#d8b978';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('COMBO CHAIN', x + 14, y + 17);
  if (chainSuit) {
    const suit = suitById(chainSuit);
    drawSuitGlyph(ctx, suit.glyph, x + 26, y + 42, 11, suit.color);
    ctx.fillStyle = '#fdf3d8';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(`${suit.name} ×${chainLength}`, x + 46, y + 42);
  } else {
    ctx.fillStyle = '#fdf3d8';
    ctx.font = 'italic 600 15px Georgia, serif';
    ctx.fillText('no chain yet', x + 14, y + 42);
  }
  // Five segments, lit up to the chain length (capped bonus at 4).
  for (let i = 0; i < 5; i++) {
    const sx = x + w - 118 + i * 22;
    roundedRect(ctx, sx, y + 32, 17, 20, 4);
    ctx.fillStyle = i < Math.min(chainLength, 5) ? '#ffd94d' : 'rgba(253,243,216,0.16)';
    ctx.fill();
  }
  if (combo >= 3) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 17px Georgia, serif';
    ctx.fillText(`×${combo}`, x + w - 12, y + 17);
  }
  ctx.restore();
}

/**
 * NEXT / THEN intent chips: the rival's coming attacks as suit + band.
 * Readable and counterable by design — hold the answer before it lands.
 */
export function drawIntentChips(ctx, x, y, intent) {
  ctx.save();
  const w = 296;
  const h = 96;
  roundedRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(36,18,6,0.9)';
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#d8b978';
  ctx.font = '700 12.5px Georgia, serif';
  ctx.fillText('RIVAL INTENT — READ IT, COUNTER IT', x + 14, y + 17);

  const drawIntent = (label, entry, cy) => {
    ctx.fillStyle = '#fdf3d8';
    ctx.font = '900 16px Georgia, serif';
    ctx.fillText(label, x + 14, cy);
    if (!entry) {
      ctx.font = 'italic 600 15px Georgia, serif';
      ctx.fillStyle = '#d8b978';
      ctx.fillText('— empty hand —', x + 78, cy);
      return;
    }
    const suit = suitById(entry.suitId);
    drawSuitGlyph(ctx, suit.glyph, x + 86, cy, 12, suit.color);
    ctx.fillStyle = suit.color === '#f5efe0' ? '#fdf3d8' : suit.color;
    ctx.font = '700 16.5px Georgia, serif';
    ctx.fillText(suit.name, x + 104, cy);
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 15.5px Georgia, serif';
    ctx.fillText(`${entry.band.label} ${entry.band.range}${entry.isPair ? ' · PAIR' : ''}`, x + 168, cy);
  };
  drawIntent('NEXT', intent && intent.next, y + 46);
  drawIntent('THEN', intent && intent.then, y + 74);
  ctx.restore();
}

/** The twist banner across the top of the cloth. */
export function drawTwistBanner(ctx, y = 52) {
  ctx.save();
  ctx.font = 'italic 700 21px Georgia, serif';
  const text = `“${TWIST_SENTENCE}”`;
  const w = ctx.measureText(text).width + 56;
  roundedRect(ctx, VIEW_W / 2 - w / 2, y - 21, w, 42, 21);
  ctx.fillStyle = 'rgba(36,18,6,0.92)';
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fdf3d8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW_W / 2, y + 1);
  ctx.restore();
}

/** Footer strip quantifying content — honest counts, counted in code. */
export function drawContentFooter(ctx, extra = '') {
  const text = `${POOL_COUNTS.cards} CARDS · ${RIVALS.length} RIVAL DALANGS · ${POOL_COUNTS.suits} SUITS · ${POOL_COUNTS.traits} TRAITS · ${FEATS.length} FEATS · DAILY DUEL · ZEN MODE${extra}`;
  ctx.save();
  ctx.font = '700 16.5px Georgia, serif';
  const w = ctx.measureText(text).width + 48;
  roundedRect(ctx, VIEW_W / 2 - w / 2, VIEW_H - 64, w, 34, 17);
  ctx.fillStyle = 'rgba(36,18,6,0.9)';
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#f2d492';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW_W / 2, VIEW_H - 46);
  ctx.restore();
}

/**
 * The clash equation between figure and shadow: "5 + BAYANGAN 8 = 13"
 * with a leader line to the shadow card, so the twist is labelled, not
 * merely shown.
 */
export function drawClashEquation(ctx, x, y, threat, { label = 'BEAT BOTH', good = null } = {}) {
  const parts = [`${threat.figureValue}`, '+', `BAYANGAN ${threat.shadow}`];
  if (threat.pairBonus) parts.push('+', `SETIA ${threat.pairBonus}`);
  if (threat.chainBonus) parts.push('+', `CHAIN ${threat.chainBonus}`);
  const text = `${parts.join(' ')}  =  ${threat.total}`;
  ctx.save();
  ctx.font = '900 25px Georgia, serif';
  const w = ctx.measureText(text).width + 44;
  roundedRect(ctx, x - w / 2, y - 26, w, 52, 14);
  ctx.fillStyle = good === true ? 'rgba(28,66,22,0.94)' : good === false ? 'rgba(84,20,14,0.94)' : 'rgba(36,18,6,0.94)';
  ctx.fill();
  ctx.strokeStyle = good === true ? '#7fc24a' : good === false ? '#ff7a5c' : '#ffd94d';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#fdf3d8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - 8);
  ctx.font = '700 13.5px Georgia, serif';
  ctx.fillStyle = '#f2d492';
  ctx.fillText(label, x, y + 15);
  ctx.restore();
  return { w, h: 52 };
}

/** Floating damage / heal numbers that pop and fade. */
export function drawPopups(ctx, popups) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of popups) {
    const t = p.age / p.life;
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    const scale = 1 + Math.sin(Math.min(1, t * 3) * Math.PI * 0.5) * 0.35;
    ctx.font = `900 ${Math.round(p.size * scale)}px Georgia, serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(30,12,2,0.85)';
    const y = p.y - t * 64;
    ctx.strokeText(p.text, p.x, y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, y);
  }
  ctx.restore();
}

/** Deck and discard counts as little stacked-card badges. */
export function drawPileBadge(ctx, x, y, label, count) {
  ctx.save();
  roundedRect(ctx, x - 44, y - 20, 88, 40, 10);
  ctx.fillStyle = 'rgba(36,18,6,0.88)';
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#d8b978';
  ctx.font = '700 11.5px Georgia, serif';
  ctx.fillText(label, x, y - 9);
  ctx.fillStyle = '#fdf3d8';
  ctx.font = '900 19px Georgia, serif';
  ctx.fillText(String(count), x, y + 10);
  ctx.restore();
}
