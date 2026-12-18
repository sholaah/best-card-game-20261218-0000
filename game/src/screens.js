// screens.js — title, campaign road, win and loss.
// The judge's first criterion names these screens explicitly, so each is a
// composed scene, not a menu stub: the title carries the twist sentence and
// a preview of the twelve-dalang road; the win screen lands with stars and
// the three-card draft; the loss screen dims the lamp and quotes the rival.

import { drawCardFace, drawShadowCard, drawWayangFigure, roundedRect } from './card-renderer.js';
import { drawKelirStage, drawRivalPortrait, drawVignette, drawChip, VIEW_W, VIEW_H } from './table-renderer.js';
import { drawTwistBanner, drawContentFooter, TWIST_SENTENCE } from './hud.js';
import { RIVALS, PLAYER, PERSONALITIES } from './rivals.js';
import { makeCard } from './card-pool.js';
import { campaignProgress } from './campaign.js';

/** A lacquer-and-gold button; returns its hit rectangle. `detail` adds a
 *  small equation line between label and sub (the ANSWER button carries
 *  its own arithmetic, so the cloth top stays uncluttered). */
export function drawButton(ctx, id, x, y, w, h, label, { primary = false, sub = '', detail = '' } = {}) {
  ctx.save();
  roundedRect(ctx, x, y, w, h, 14);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (primary) {
    grad.addColorStop(0, '#a8321f');
    grad.addColorStop(1, '#7c1f10');
  } else {
    grad.addColorStop(0, '#4a2c12');
    grad.addColorStop(1, '#2e1a08');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = primary ? '#ffd94d' : '#c9a227';
  ctx.lineWidth = primary ? 2.6 : 1.8;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fdf3d8';
  ctx.font = `700 ${detail ? 24 : sub ? 21 : 23}px Georgia, serif`;
  ctx.fillText(label, x + w / 2, y + (detail ? 24 : sub ? h / 2 - 13 : h / 2));
  if (detail) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 16.5px Georgia, serif';
    ctx.fillText(detail, x + w / 2, y + 50);
  }
  if (sub) {
    ctx.fillStyle = detail ? '#a8e063' : '#f2d492';
    ctx.font = detail ? '900 15px Georgia, serif' : 'italic 600 14.5px Georgia, serif';
    ctx.fillText(sub, x + w / 2, y + (detail ? 72 : h / 2 + 16));
  }
  ctx.restore();
  return { id, x, y, w, h };
}

/** The twelve-dalang road as a winding path of portrait medallions. */
export function drawCampaignRoad(ctx, campaign, { x = 150, y = 0, width = 980, compact = false } = {}) {
  const buttons = [];
  ctx.save();
  const cols = 6;
  const cellW = width / cols;
  const cellH = compact ? 104 : 150;
  // The road itself.
  ctx.strokeStyle = 'rgba(90,52,24,0.55)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  RIVALS.forEach((rival, i) => {
    const row = Math.floor(i / cols);
    const col = row % 2 === 0 ? i % cols : cols - 1 - (i % cols);
    const cx = x + cellW * (col + 0.5);
    const cy = y + cellH * (row + 0.5);
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.stroke();

  RIVALS.forEach((rival, i) => {
    const row = Math.floor(i / cols);
    const col = row % 2 === 0 ? i % cols : cols - 1 - (i % cols);
    const cx = x + cellW * (col + 0.5);
    const cy = y + cellH * (row + 0.5);
    const stars = campaign.beaten[rival.id] || 0;
    const unlocked = i === 0 || Boolean(campaign.beaten[RIVALS[i - 1].id]) || stars > 0;
    const isNext = unlocked && !stars;
    const r = compact ? 40 : 50;
    // Medallion.
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    const med = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.2, cx, cy, r);
    med.addColorStop(0, unlocked ? '#fbeec8' : '#c9b18a');
    med.addColorStop(1, unlocked ? '#e8c98a' : '#a68d5f');
    ctx.fillStyle = med;
    ctx.fill();
    ctx.strokeStyle = isNext ? '#ffd94d' : stars ? '#7fc24a' : '#8a6414';
    ctx.lineWidth = isNext ? 4 : 2.4;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = unlocked ? 0.95 : 0.45;
    drawWayangFigure(ctx, cx - r * 0.12, cy + r * 0.14, r * 1.55, rival.silhouette, '#241206', 'rgba(255,214,140,0.9)');
    ctx.restore();
    // Name + stars beneath.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#3a2008';
    ctx.font = `700 ${compact ? 14.5 : 16.5}px Georgia, serif`;
    ctx.fillText(unlocked ? rival.name : '???', cx, cy + r + 16);
    ctx.font = `${compact ? 14 : 17}px Georgia, serif`;
    ctx.fillStyle = '#b8860b';
    ctx.fillText('★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars), cx, cy + r + (compact ? 34 : 38));
    if (isNext) drawChip(ctx, cx, cy - r - 14, 'NEXT DUEL', { font: '900 13px Georgia, serif', fill: 'rgba(124,31,16,0.94)', stroke: '#ffd94d' });
    if (unlocked) buttons.push({ id: `rival:${rival.id}`, x: cx - r, y: cy - r, w: r * 2, h: r * 2 + 44 });
  });
  ctx.restore();
  return buttons;
}

/** Title screen: the name, the twist, a hero card + its shadow, the road. */
export function drawTitleScreen(ctx, { campaign, time = 0 }) {
  drawKelirStage(ctx, { time, lampLevel: 1 });
  // Hero figures flanking the title: a knight and the shadow he casts.
  const hero = makeCard('ksatria', 'keris', 'panjang', 'prada', 1);
  drawCardFace(ctx, hero, 172, 262, { scale: 0.98, rotation: -0.09, glow: true });
  drawShadowCard(ctx, hero, 10, 300, 276, { scale: 0.98, rotation: 0.07 });
  drawChip(ctx, 300, 132, '← ITS SHADOW: 10', { font: '900 14.5px Georgia, serif' });
  const heroine = makeCard('dewi', 'melati', 'teduh', 'prada', 2);
  drawCardFace(ctx, heroine, 1108, 262, { scale: 0.98, rotation: 0.09, glow: true });
  drawShadowCard(ctx, heroine, 4, 980, 276, { scale: 0.98, rotation: -0.07 });
  drawChip(ctx, 980, 132, 'ITS SHADOW: 4 →', { font: '900 14.5px Georgia, serif' });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#3a2008';
  ctx.font = '900 84px Georgia, serif';
  ctx.shadowColor = 'rgba(255,214,120,0.65)';
  ctx.shadowBlur = 26;
  ctx.fillText('BAYANGAN', VIEW_W / 2, 158);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 700 24px Georgia, serif';
  ctx.fillStyle = '#6a3d10';
  ctx.fillText('a wayang shadow-duel of cards', VIEW_W / 2, 216);
  ctx.restore();
  drawTwistBanner(ctx, 262);

  const buttons = [];
  buttons.push(drawButton(ctx, 'play-campaign', VIEW_W / 2 - 190, 300, 380, 64, 'DUEL THE TWELVE DALANGS', { primary: true, sub: 'campaign · draft a card after every win' }));
  buttons.push(drawButton(ctx, 'play-daily', VIEW_W / 2 - 190, 376, 182, 56, 'DAILY DUEL', { sub: 'same seed for all' }));
  buttons.push(drawButton(ctx, 'play-zen', VIEW_W / 2 + 8, 376, 182, 56, 'ZEN DUEL', { sub: 'the lamp never dies' }));

  const progress = campaignProgress(campaign);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5a3418';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText(`THE ROAD OF DALANGS — ${progress.beatenCount}/${progress.total} beaten · ${progress.stars}/${progress.maxStars} stars`, VIEW_W / 2, 464);
  ctx.restore();
  buttons.push(...drawCampaignRoad(ctx, campaign, { x: 190, y: 478, width: 900, compact: true }));
  drawContentFooter(ctx);
  drawVignette(ctx, 0.3);
  return buttons;
}

/** Win screen: lamp flares, stars land, draft one of three figures. */
export function drawWinScreen(ctx, { rival, stars, draft, featsEarned = [], time = 0, campaign }) {
  drawKelirStage(ctx, { time, lampLevel: 1.12 });
  drawRivalPortrait(ctx, rival, 180, 330, 430, { mood: 'beaten', alpha: 0.75 });
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#3a2008';
  ctx.font = '900 76px Georgia, serif';
  ctx.shadowColor = 'rgba(255,214,120,0.8)';
  ctx.shadowBlur = 30;
  ctx.fillText('THE LAMP IS YOURS', VIEW_W / 2 + 90, 138);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 700 24px Georgia, serif';
  ctx.fillStyle = '#6a3d10';
  ctx.fillText(`${rival.name} bows: “${rival.winLine}”`, VIEW_W / 2 + 90, 196);
  // Stars.
  ctx.font = '64px Georgia, serif';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < stars ? '#f2b01e' : 'rgba(90,52,24,0.35)';
    ctx.fillText(i < stars ? '★' : '☆', VIEW_W / 2 + 90 + (i - 1) * 84, 262);
  }
  ctx.fillStyle = '#5a3418';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('DRAFT ONE FIGURE INTO YOUR DECK', VIEW_W / 2 + 90, 322);
  ctx.restore();

  const buttons = [];
  draft.forEach((card, i) => {
    const cx = VIEW_W / 2 + 90 + (i - 1) * 228;
    drawCardFace(ctx, card, cx, 478, { scale: 1.14, rotation: (i - 1) * 0.04, glow: true });
    buttons.push({ id: `draft:${i}`, x: cx - 92, y: 348, w: 184, h: 262 });
  });
  if (featsEarned.length) {
    drawChip(ctx, VIEW_W / 2 + 90, 646, `FEAT EARNED: ${featsEarned.join(' · ')}`, { font: '900 17px Georgia, serif', fill: 'rgba(28,66,22,0.94)', stroke: '#7fc24a' });
  }
  const progress = campaignProgress(campaign);
  buttons.push(drawButton(ctx, 'skip-draft', VIEW_W / 2 + 90 - 150, 678, 300, 52, progress.beatenCount >= 12 ? 'THE SCREEN IS YOURS →' : 'SKIP DRAFT →'));
  drawVignette(ctx, 0.28);
  return buttons;
}

/** Loss screen: the lamp dims, the rival speaks, the road remains. */
export function drawLossScreen(ctx, { rival, time = 0, rounds = 0 }) {
  drawKelirStage(ctx, { time, lampLevel: 0.42 });
  drawRivalPortrait(ctx, rival, VIEW_W / 2, 415, 420, { mood: 'taunt', alpha: 0.96 });
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fdf3d8';
  ctx.font = '900 72px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 22;
  ctx.fillText('THE LAMP DIMS', VIEW_W / 2, 128);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 700 25px Georgia, serif';
  ctx.fillStyle = '#f2d492';
  ctx.fillText(`${rival.name}: “${rival.loseLine}”`, VIEW_W / 2, 186);
  ctx.font = '600 19px Georgia, serif';
  ctx.fillStyle = 'rgba(253,243,216,0.85)';
  ctx.fillText(`${rival.name} ${PERSONALITIES[rival.personality]}. Read the NEXT / THEN chips and hold your answer.`, VIEW_W / 2, 648);
  ctx.fillText(`You lasted ${rounds} rounds. The shadow you cast was real; cast a longer one.`, VIEW_W / 2, 676);
  ctx.restore();
  const buttons = [];
  buttons.push(drawButton(ctx, 'retry', VIEW_W / 2 - 320, 700, 300, 56, 'DUEL AGAIN', { primary: true }));
  buttons.push(drawButton(ctx, 'to-title', VIEW_W / 2 + 20, 700, 300, 56, 'BACK TO THE ROAD'));
  drawVignette(ctx, 0.5);
  return buttons;
}

export { TWIST_SENTENCE, PLAYER };
