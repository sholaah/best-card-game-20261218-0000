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
 * The world painted on the cloth behind the duel: a volcano and village
 * rooftops on the horizon, banyan trees, puppets hanging at the cloth's
 * edges and a banana-trunk base with figures stuck in it. Kept in low
 * brown silhouette so the cards stay the brightest thing on screen.
 */
function drawClothBackdrop(ctx, glow) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(34, 30, VIEW_W - 68, VIEW_H - 60);
  ctx.clip();
  const far = `rgba(122,66,24,${0.22 * glow + 0.04})`;
  const near = `rgba(84,42,14,${0.38 * glow + 0.06})`;

  // A great gunungan (tree of life) painted at the cloth's centre,
  // peeking around the clash cards — the stage's sacred backdrop.
  // Strong enough to read as a tree, faint enough to stay behind play:
  // filled tiers, a carved outline, and pierced holes along each tier.
  for (let i = 0; i < 6; i++) {
    const ty = 596 - i * 72;
    const spread = 268 - i * 34;
    ctx.fillStyle = `rgba(104,52,14,${0.17 * glow + 0.03})`;
    ctx.beginPath();
    ctx.moveTo(640, ty - 108);
    ctx.quadraticCurveTo(640 + spread, ty - 30, 640 + spread * 0.74, ty + 18);
    ctx.quadraticCurveTo(640, ty - 22, 640 - spread * 0.74, ty + 18);
    ctx.quadraticCurveTo(640 - spread, ty - 30, 640, ty - 108);
    ctx.fill();
    ctx.strokeStyle = `rgba(84,40,10,${0.34 * glow + 0.05})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = `rgba(255,226,160,${0.3 * glow + 0.04})`;
    for (let j = -2; j <= 2; j++) {
      if (j === 0) continue;
      ctx.beginPath();
      ctx.ellipse(640 + j * spread * 0.3, ty - 34 + Math.abs(j) * 9, 6, 9, j * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = `rgba(84,40,10,${0.3 * glow + 0.05})`;
  ctx.fillRect(632, 196, 16, 404);
  ctx.strokeStyle = `rgba(84,40,10,${0.3 * glow + 0.05})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const by = 540 - i * 72;
    ctx.beginPath();
    ctx.moveTo(640, by);
    ctx.quadraticCurveTo(640 - 90 + i * 12, by - 34, 640 - 150 + i * 20, by - 58);
    ctx.moveTo(640, by);
    ctx.quadraticCurveTo(640 + 90 - i * 12, by - 34, 640 + 150 - i * 20, by - 58);
    ctx.stroke();
  }

  // Distant volcano and ridge, left of centre.
  ctx.fillStyle = far;
  ctx.beginPath();
  ctx.moveTo(34, 612);
  ctx.quadraticCurveTo(240, 470, 392, 512);
  ctx.quadraticCurveTo(470, 430, 548, 500);
  ctx.quadraticCurveTo(760, 452, 980, 540);
  ctx.quadraticCurveTo(1120, 500, VIEW_W - 34, 580);
  ctx.lineTo(VIEW_W - 34, 770);
  ctx.lineTo(34, 770);
  ctx.closePath();
  ctx.fill();

  // Village rooftops along the horizon: proper joglo houses — a wide
  // lower roof tier with upturned eave tips, a smaller upper tier, a
  // ridge finial, posts and lamplit windows — silhouettes with edges,
  // not mounds.
  const roofs = [
    [60, 618, 118, 44], [196, 634, 92, 34], [330, 610, 132, 50], [500, 638, 96, 32],
    [640, 620, 120, 42], [796, 636, 92, 34], [922, 612, 128, 48], [1084, 632, 104, 36],
  ];
  for (const [rx, ry, rw, rh] of roofs) {
    const cx = rx + rw / 2;
    // House body with corner posts.
    ctx.fillStyle = near;
    ctx.fillRect(rx + rw * 0.16, ry, rw * 0.68, 732 - ry);
    ctx.fillRect(rx + rw * 0.1, ry, rw * 0.05, 732 - ry);
    ctx.fillRect(rx + rw * 0.85, ry, rw * 0.05, 732 - ry);
    // Lower roof tier: broad trapezoid, eaves flicking up at the tips.
    ctx.beginPath();
    ctx.moveTo(rx - rw * 0.04, ry - rh * 0.3);
    ctx.quadraticCurveTo(rx + rw * 0.02, ry - rh * 0.08, rx + rw * 0.14, ry - rh * 0.14);
    ctx.lineTo(rx + rw * 0.3, ry - rh * 0.58);
    ctx.lineTo(rx + rw * 0.7, ry - rh * 0.58);
    ctx.lineTo(rx + rw * 0.86, ry - rh * 0.14);
    ctx.quadraticCurveTo(rx + rw * 0.98, ry - rh * 0.08, rx + rw * 1.04, ry - rh * 0.3);
    ctx.quadraticCurveTo(cx, ry + rh * 0.1, rx - rw * 0.04, ry - rh * 0.3);
    ctx.closePath();
    ctx.fill();
    // Upper tier: the steep joglo peak with its own upturned eaves.
    ctx.beginPath();
    ctx.moveTo(rx + rw * 0.24, ry - rh * 0.52);
    ctx.quadraticCurveTo(rx + rw * 0.3, ry - rh * 0.38, rx + rw * 0.36, ry - rh * 0.44);
    ctx.lineTo(cx - rw * 0.07, ry - rh * 1.02);
    ctx.lineTo(cx + rw * 0.07, ry - rh * 1.02);
    ctx.lineTo(rx + rw * 0.64, ry - rh * 0.44);
    ctx.quadraticCurveTo(rx + rw * 0.7, ry - rh * 0.38, rx + rw * 0.76, ry - rh * 0.52);
    ctx.quadraticCurveTo(cx, ry - rh * 0.3, rx + rw * 0.24, ry - rh * 0.52);
    ctx.closePath();
    ctx.fill();
    // Ridge cap and finial spike.
    ctx.fillRect(cx - rw * 0.1, ry - rh * 1.1, rw * 0.2, rh * 0.1);
    ctx.beginPath();
    ctx.moveTo(cx - 3, ry - rh * 1.08);
    ctx.lineTo(cx, ry - rh * 1.34);
    ctx.lineTo(cx + 3, ry - rh * 1.08);
    ctx.closePath();
    ctx.fill();
    // Lamplit windows: the village is awake behind the duel.
    ctx.fillStyle = `rgba(255,214,120,${0.55 * glow + 0.08})`;
    ctx.fillRect(rx + rw * 0.3, ry + 16, rw * 0.11, 15);
    ctx.fillRect(rx + rw * 0.59, ry + 16, rw * 0.11, 15);
    ctx.fillStyle = near;
  }
  // Banyan trees flanking the village: trunk + layered canopy blobs.
  for (const [tx, ts] of [[150, 1], [1136, 0.85]]) {
    ctx.beginPath();
    ctx.moveTo(tx - 7 * ts, 648);
    ctx.quadraticCurveTo(tx - 3 * ts, 582, tx - 16 * ts, 550);
    ctx.lineTo(tx - 4 * ts, 546);
    ctx.quadraticCurveTo(tx, 578, tx + 6 * ts, 546);
    ctx.lineTo(tx + 18 * ts, 550);
    ctx.quadraticCurveTo(tx + 5 * ts, 584, tx + 8 * ts, 648);
    ctx.closePath();
    ctx.fill();
    for (const [ox, oy, r] of [[-38, -118, 34], [0, -140, 42], [38, -116, 32], [-16, -96, 28], [20, -94, 26]]) {
      ctx.beginPath();
      ctx.ellipse(tx + ox * ts, 648 + oy * ts, r * ts, r * 0.62 * ts, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Puppets hanging at the cloth's edges, waiting their turn. Hung at
  // staggered heights in the clear lanes beside the panels — the left
  // one below the rival's name plate, the right one below the intent
  // chips and deck badge — so neither hides behind the HUD.
  ctx.globalAlpha = 0.55;
  for (const [px, py, flip] of [[88, 232, 1], [1192, 316, -1]]) {
    ctx.strokeStyle = 'rgba(60,32,10,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, 30);
    ctx.lineTo(px, py - 74);
    ctx.stroke();
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(flip, 1);
    drawWayangFigure(ctx, 0, 0, 140, { headdress: 4, nose: 0.7, shoulders: 1, armBend: 0.5 },
      'rgba(70,38,14,0.85)', 'rgba(255,214,140,0.5)');
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // Banana-trunk base along the foot of the cloth, figures stuck in it.
  const trunk = ctx.createLinearGradient(0, 726, 0, 770);
  trunk.addColorStop(0, `rgba(96,58,20,${0.55 * glow + 0.1})`);
  trunk.addColorStop(1, `rgba(56,30,10,${0.7 * glow + 0.12})`);
  ctx.fillStyle = trunk;
  ctx.fillRect(34, 730, VIEW_W - 68, 40);
  ctx.strokeStyle = 'rgba(40,20,6,0.5)';
  ctx.lineWidth = 2;
  for (let x = 90; x < VIEW_W - 60; x += 74) {
    ctx.beginPath();
    ctx.moveTo(x, 732);
    ctx.quadraticCurveTo(x + 10, 750, x, 768);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.75;
  for (const fx of [402, 878]) {
    drawWayangFigure(ctx, fx, 694, 84, { headdress: 3, nose: 0.5, shoulders: 0.9, armBend: 0.4 },
      'rgba(52,28,10,0.9)', 'rgba(255,214,140,0.45)');
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/**
 * The full stage: dark room, carved frame, glowing cloth, lamp.
 * `time` seconds drives the lamp flicker; `lampLevel` scales its strength.
 * `lampX`/`lampScale` let the duel hang the lamp clear of the rival's
 * hand backs so the light source always reads.
 */
export function drawKelirStage(ctx, { time = 0, lampLevel = 1, lampX = 640, lampScale = 1 } = {}) {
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
  // Soft vertical folds: alternating shade and sheen down the cloth.
  for (let x = 34; x < VIEW_W - 34; x += 92) {
    const fold = ctx.createLinearGradient(x, 0, x + 92, 0);
    fold.addColorStop(0, 'rgba(110,58,16,0.10)');
    fold.addColorStop(0.45, 'rgba(255,240,200,0.07)');
    fold.addColorStop(1, 'rgba(110,58,16,0.10)');
    ctx.fillStyle = fold;
    ctx.fillRect(x, 30, 92, VIEW_H - 60);
  }
  ctx.restore();

  drawClothBackdrop(ctx, glow);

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

  drawHangingLamp(ctx, lampX, 30, glow, time, lampScale);
}

/** The blencong oil lamp hanging before the screen, flame alive. */
export function drawHangingLamp(ctx, x, y, glow, time = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // A dark contrast halo behind the lamp: the cloth is cream, so pale
  // rays alone wash out on it. This smoked-glass disc of shadow gives
  // the flame and its ray fan something dark to burn against — the
  // light source reads at thumbnail size, not just the brass bowl.
  const shadow = ctx.createRadialGradient(0, 34, 8, 0, 34, 168 * glow + 30);
  shadow.addColorStop(0, `rgba(43,20,4,${0.62 * glow})`);
  shadow.addColorStop(0.55, `rgba(58,28,6,${0.4 * glow})`);
  shadow.addColorStop(1, 'rgba(58,28,6,0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(0, 40, 168 * glow + 30, 138 * glow + 24, 0, 0, Math.PI * 2);
  ctx.fill();
  // A thin gold ring where the halo meets the cloth, like the scorch
  // mark a real blencong leaves on the kelir over a night's play.
  ctx.strokeStyle = `rgba(201,140,44,${0.35 * glow})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 40, 132 * glow + 22, 106 * glow + 18, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Glow rays fanning from the flame — the light source, stated plainly.
  const raySway = Math.sin(time * 5.2) * 2.4;
  ctx.save();
  ctx.translate(raySway, 30);
  for (let i = 0; i < 9; i++) {
    const angle = Math.PI * (0.08 + i * 0.105);
    const len = (168 + (i % 3) * 48) * glow;
    const grad = ctx.createLinearGradient(0, 0, Math.cos(angle) * len, Math.sin(angle) * len);
    grad.addColorStop(0, `rgba(255,240,190,${0.85 * glow})`);
    grad.addColorStop(0.55, `rgba(255,206,110,${0.42 * glow})`);
    grad.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle - 0.05) * len, Math.sin(angle - 0.05) * len);
    ctx.lineTo(Math.cos(angle + 0.05) * len, Math.sin(angle + 0.05) * len);
    ctx.closePath();
    ctx.fill();
    // A bright core line down each ray so the fan's structure survives
    // even where the soft wedge fades into the cloth.
    ctx.strokeStyle = `rgba(255,246,210,${0.55 * glow})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * len * 0.92, Math.sin(angle) * len * 0.92);
    ctx.stroke();
  }
  ctx.restore();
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
  // Carved rim and droplet pendants on the brass.
  ctx.strokeStyle = 'rgba(74,44,8,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-44, 54);
  ctx.quadraticCurveTo(0, 66, 44, 54);
  ctx.stroke();
  ctx.fillStyle = '#c9973a';
  for (const px of [-30, 0, 30]) {
    ctx.beginPath();
    ctx.moveTo(px, 70);
    ctx.quadraticCurveTo(px + 5, 80, px, 86);
    ctx.quadraticCurveTo(px - 5, 80, px, 70);
    ctx.fill();
  }
  // Flame with a halo that breathes with the flicker. The flame is
  // drawn big — a dalang's blencong throws a tall tongue of fire, and
  // against the dark halo it must be unmistakable at a glance.
  const flameH = 44 * glow + 5;
  const sway = Math.sin(time * 5.2) * 2.4;
  const halo = ctx.createRadialGradient(sway, 28, 2, sway, 28, 104 * glow + 8);
  halo.addColorStop(0, `rgba(255,222,140,${0.75 * glow})`);
  halo.addColorStop(0.5, `rgba(255,186,84,${0.34 * glow})`);
  halo.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sway, 28, 104 * glow + 8, 0, Math.PI * 2);
  ctx.fill();
  // Outer flame: deep amber, licking sideways with the sway.
  ctx.fillStyle = '#f59a23';
  ctx.beginPath();
  ctx.moveTo(sway + sway * 0.7, 42 - flameH);
  ctx.quadraticCurveTo(sway + 13, 30, sway + 6, 42);
  ctx.quadraticCurveTo(sway, 47, sway - 6, 42);
  ctx.quadraticCurveTo(sway - 13, 30, sway + sway * 0.7, 42 - flameH);
  ctx.fill();
  // Inner flame: bright gold, narrower and taller.
  ctx.fillStyle = '#ffd873';
  ctx.beginPath();
  ctx.moveTo(sway + sway * 0.5, 42 - flameH * 0.82);
  ctx.quadraticCurveTo(sway + 8, 32, sway + 4, 42);
  ctx.quadraticCurveTo(sway, 46, sway - 4, 42);
  ctx.quadraticCurveTo(sway - 8, 32, sway + sway * 0.5, 42 - flameH * 0.82);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.ellipse(sway, 37, 4.2, flameH * 0.34, 0, 0, Math.PI * 2);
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
  // Layered rim light toward the lamp: a wide faint halo pass, then a
  // tighter brighter edge, so the leather reads as lit, not pasted on.
  drawWayangFigure(ctx, 11, -6, height, rival.silhouette, 'rgba(255,176,80,0.22)', 'rgba(0,0,0,0)');
  drawWayangFigure(ctx, 5, -3, height, rival.silhouette, 'rgba(255,196,96,0.55)', 'rgba(0,0,0,0)');
  // The figure itself: ink-black leather with a warm gradient falling
  // from the lamp side, pierced details shining through.
  const leather = ctx.createLinearGradient(-height * 0.3, -height * 0.55, height * 0.35, height * 0.55);
  leather.addColorStop(0, '#3a2010');
  leather.addColorStop(0.45, '#241206');
  leather.addColorStop(1, '#120802');
  drawWayangFigure(ctx, 0, 0, height, rival.silhouette, leather, 'rgba(255,214,140,0.92)');
  ctx.restore();
}

/** The player's own smaller silhouette at the cloth's lower corner. */
export function drawPlayerSilhouette(ctx, player, x, y, height) {
  ctx.save();
  ctx.globalAlpha = 0.88;
  drawWayangFigure(ctx, x + 6, y - 4, height, player.silhouette, 'rgba(255,176,80,0.2)', 'rgba(0,0,0,0)');
  drawWayangFigure(ctx, x + 3, y - 2, height, player.silhouette, 'rgba(255,196,96,0.5)', 'rgba(0,0,0,0)');
  const leather = ctx.createLinearGradient(x - height * 0.3, y - height * 0.55, x + height * 0.35, y + height * 0.55);
  leather.addColorStop(0, '#3a2010');
  leather.addColorStop(0.5, '#241206');
  leather.addColorStop(1, '#120802');
  drawWayangFigure(ctx, x, y, height, player.silhouette, leather, 'rgba(255,214,140,0.9)');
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
