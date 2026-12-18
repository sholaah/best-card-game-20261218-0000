// table-renderer.js — the kelir screen the duel is played on.
// A backlit cloth screen in a carved teak frame: warm lamp glow at the
// centre, banana-trunk base, hanging oil lamp, and the rival dalang looming
// large behind the cloth. `lampLevel` (0..1) is the duel's mood — it flares
// on a win and dies down on a loss.

import { drawWayangFigure, roundedRect } from './card-renderer.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

/** Carved flame-leaf motif repeated along the frame rails. */
function carveRail(ctx, x, y, length, horizontal, color) {
  ctx.save();
  ctx.translate(x, y);
  if (!horizontal) ctx.rotate(Math.PI / 2);
  ctx.fillStyle = color;
  const step = 34;
  for (let d = 0; d < length; d += step) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.quadraticCurveTo(d + step * 0.5, -11, d + step, 0);
    ctx.quadraticCurveTo(d + step * 0.5, 7, d, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(d + step * 0.5, 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The full stage: dark room, carved frame, glowing cloth, lamp.
 * `time` seconds drives the lamp flicker; `lampLevel` scales its strength.
 */
export function drawKelirStage(ctx, { time = 0, lampLevel = 1 } = {}) {
  // The dark room beyond the screen.
  const room = ctx.createRadialGradient(640, 380, 120, 640, 400, 900);
  room.addColorStop(0, '#2a1608');
  room.addColorStop(0.6, '#170b04');
  room.addColorStop(1, '#0a0502');
  ctx.fillStyle = room;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // The cloth: warm cream, brightest where the lamp hangs behind it.
  const flicker = 0.96 + 0.04 * Math.sin(time * 7.3) * Math.sin(time * 3.1);
  const glow = lampLevel * flicker;
  const cloth = ctx.createRadialGradient(640, 330, 60, 640, 400, 760);
  cloth.addColorStop(0, `rgb(${255 * glow + 40},${226 * glow + 26},${168 * glow + 18})`);
  cloth.addColorStop(0.45, `rgb(${243 * glow + 30},${196 * glow + 22},${124 * glow + 14})`);
  cloth.addColorStop(0.8, `rgb(${206 * glow + 24},${140 * glow + 16},${74 * glow + 10})`);
  cloth.addColorStop(1, `rgb(${150 * glow + 20},${92 * glow + 12},${44 * glow + 8})`);
  ctx.fillStyle = cloth;
  ctx.fillRect(34, 30, VIEW_W - 68, VIEW_H - 60);

  // Cloth weave: faint horizontal threads.
  ctx.save();
  ctx.beginPath();
  ctx.rect(34, 30, VIEW_W - 68, VIEW_H - 60);
  ctx.clip();
  ctx.strokeStyle = 'rgba(120,70,20,0.07)';
  ctx.lineWidth = 1;
  for (let y = 34; y < VIEW_H - 30; y += 5) {
    ctx.beginPath();
    ctx.moveTo(34, y);
    ctx.lineTo(VIEW_W - 34, y);
    ctx.stroke();
  }
  ctx.restore();

  // Carved teak frame.
  const frame = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  frame.addColorStop(0, '#5a3418');
  frame.addColorStop(0.5, '#40230e');
  frame.addColorStop(1, '#2c1708');
  ctx.fillStyle = frame;
  ctx.fillRect(0, 0, VIEW_W, 30);
  ctx.fillRect(0, VIEW_H - 30, VIEW_W, 30);
  ctx.fillRect(0, 0, 34, VIEW_H);
  ctx.fillRect(VIEW_W - 34, 0, 34, VIEW_H);
  carveRail(ctx, 40, 16, VIEW_W - 80, true, '#c9a227');
  carveRail(ctx, 40, VIEW_H - 16, VIEW_W - 80, true, '#c9a227');
  carveRail(ctx, 17, 40, VIEW_H - 80, false, '#c9a227');
  carveRail(ctx, VIEW_W - 17, 40, VIEW_H - 80, false, '#c9a227');
  // Gold inner rule where cloth meets wood.
  ctx.strokeStyle = 'rgba(201,162,39,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 30, VIEW_W - 68, VIEW_H - 60);

  drawHangingLamp(ctx, 640, 30, glow, time);
}

/** The blencong oil lamp hanging before the screen, flame alive. */
export function drawHangingLamp(ctx, x, y, glow, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  // Chain.
  ctx.strokeStyle = '#1c1006';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 34);
  ctx.stroke();
  // Lamp body: a winged brass reservoir.
  const brass = ctx.createLinearGradient(-46, 34, 46, 74);
  brass.addColorStop(0, '#8a6414');
  brass.addColorStop(0.5, '#e8bc4a');
  brass.addColorStop(1, '#8a6414');
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.moveTo(-48, 52);
  ctx.quadraticCurveTo(-30, 34, 0, 40);
  ctx.quadraticCurveTo(30, 34, 48, 52);
  ctx.quadraticCurveTo(30, 72, 0, 74);
  ctx.quadraticCurveTo(-30, 72, -48, 52);
  ctx.fill();
  // Flame with a halo that breathes with the flicker.
  const flameH = 30 * glow + 4;
  const sway = Math.sin(time * 5.2) * 2.4;
  const halo = ctx.createRadialGradient(sway, 30, 2, sway, 30, 90 * glow + 8);
  halo.addColorStop(0, `rgba(255,214,120,${0.55 * glow})`);
  halo.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sway, 30, 90 * glow + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd873';
  ctx.beginPath();
  ctx.moveTo(sway, 40 - flameH);
  ctx.quadraticCurveTo(sway + 8, 34, sway + 4, 42);
  ctx.quadraticCurveTo(sway, 46, sway - 4, 42);
  ctx.quadraticCurveTo(sway - 8, 34, sway, 40 - flameH);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(sway, 38, 3.4, flameH * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * The rival dalang looming behind the cloth, large and near-black with a
 * warm rim where the lamp catches the leather's edge. `mood` shifts the
 * lean: 'taunt' forward, 'hurt' recoiling, 'beaten' sinking.
 */
export function drawRivalPortrait(ctx, rival, x, y, height, { mood = 'calm', alpha = 0.92 } = {}) {
  const lean = mood === 'taunt' ? 0.06 : mood === 'hurt' ? -0.05 : mood === 'beaten' ? -0.02 : 0;
  const sink = mood === 'beaten' ? height * 0.06 : 0;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y + sink);
  ctx.rotate(lean);
  // Rim light pass, offset toward the lamp.
  drawWayangFigure(ctx, 5, -3, height, rival.silhouette, 'rgba(255,190,90,0.5)', 'rgba(0,0,0,0)');
  // The figure itself: ink-black leather.
  drawWayangFigure(ctx, 0, 0, height, rival.silhouette, '#1d0f06', 'rgba(255,214,140,0.9)');
  ctx.restore();
}

/** The player's own smaller silhouette at the cloth's lower corner. */
export function drawPlayerSilhouette(ctx, player, x, y, height) {
  ctx.save();
  ctx.globalAlpha = 0.88;
  drawWayangFigure(ctx, x + 3, y - 2, height, player.silhouette, 'rgba(255,190,90,0.45)', 'rgba(0,0,0,0)');
  drawWayangFigure(ctx, x, y, height, player.silhouette, '#241206', 'rgba(255,214,140,0.9)');
  ctx.restore();
}

/** A soft dark vignette to seat the eye on the centre of the cloth. */
export function drawVignette(ctx, strength = 0.34) {
  const v = ctx.createRadialGradient(640, 400, 340, 640, 400, 860);
  v.addColorStop(0, 'rgba(20,8,0,0)');
  v.addColorStop(1, `rgba(20,8,0,${strength})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

/** Melati petals for the win flourish; `petals` is mutated by the caller. */
export function spawnPetals(count, rng) {
  return Array.from({ length: count }, () => ({
    x: rng.next() * VIEW_W,
    y: -30 - rng.next() * 260,
    vx: (rng.next() - 0.5) * 46,
    vy: 52 + rng.next() * 74,
    rot: rng.next() * Math.PI * 2,
    vr: (rng.next() - 0.5) * 3.4,
    size: 7 + rng.next() * 9,
    hue: rng.pick(['#fdf6e3', '#f9e2b8', '#f6c9d4', '#fff3c4']),
  }));
}

export function stepAndDrawPetals(ctx, petals, dt) {
  for (const p of petals) {
    p.x += p.vx * dt + Math.sin(p.rot * 2) * 22 * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.hue;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return petals.filter((p) => p.y < VIEW_H + 40);
}

/** A labelled chip: dark lacquer pill, gold rule, cream text. */
export function drawChip(ctx, x, y, text, { font = '700 17px Georgia, serif', padX = 16, padY = 8, fill = 'rgba(36,18,6,0.88)', stroke = '#c9a227', color = '#fdf3d8', align = 'center' } = {}) {
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(text).width + padX * 2;
  const h = padY * 2 + 20;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  roundedRect(ctx, left, y - h / 2, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left + w / 2, y + 1);
  ctx.restore();
  return { x: left, y: y - h / 2, w, h };
}
