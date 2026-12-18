// card-renderer.js — drawing one card, its shadow, and its back.
// Cards must read at thumbnail size: a huge value numeral, a suit told by
// colour and shape together, a wayang figure silhouette in suit ink, and a
// name banner. The shadow card is its dark mirror — indigo, dashed rim,
// figure flipped — labelled BAYANGAN with its worth in the same huge type.

import { suitById, archetypeById, traitById } from './card-pool.js';

export const CARD_W = 150;
export const CARD_H = 212;

export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Suit glyphs, drawn as shapes: dagger, coin, flower, wave. */
export function drawSuitGlyph(ctx, glyph, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const s = size;
  if (glyph === 'dagger') {
    // A wavy keris blade pointing up, with a crossguard and hilt.
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.34, -s * 0.55, -s * 0.3, -s * 0.2, s * 0.16, s * 0.28);
    ctx.lineTo(-s * 0.16, s * 0.28);
    ctx.bezierCurveTo(s * 0.3, -s * 0.2, -s * 0.34, -s * 0.55, 0, -s);
    ctx.fill();
    ctx.fillRect(-s * 0.52, s * 0.3, s * 1.04, s * 0.16);
    ctx.fillRect(-s * 0.11, s * 0.46, s * 0.22, s * 0.42);
    ctx.beginPath();
    ctx.arc(0, s * 0.95, s * 0.17, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === 'coin') {
    // A gold kepeng coin: ring, square hole, four spark ticks.
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = s * 0.13;
    for (const [dx, dy] of [[0, -1.08], [0, 1.08], [-1.08, 0], [1.08, 0]]) {
      ctx.beginPath();
      ctx.moveTo(dx * s * 0.92, dy * s * 0.92);
      ctx.lineTo(dx * s * 1.14, dy * s * 1.14);
      ctx.stroke();
    }
  } else if (glyph === 'flower') {
    // A melati blossom: five rounded petals around a gold heart.
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.52, s * 0.34, s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#f2b01e';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === 'wave') {
    // Ombak: two curling wave crests, one above the other.
    ctx.lineWidth = s * 0.3;
    ctx.lineCap = 'round';
    for (const [dy, scale] of [[-s * 0.38, 1], [s * 0.34, 0.78]]) {
      ctx.beginPath();
      ctx.arc(-s * 0.42 * scale, dy, s * 0.42 * scale, Math.PI * 0.95, Math.PI * 2.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 0.42 * scale, dy, s * 0.42 * scale, Math.PI * 0.95, Math.PI * 2.05);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * A wayang kulit figure in profile, drawn from silhouette parameters:
 * tiered headdress, long nose, leaning torso, one articulated arm reaching
 * forward. `ink` fills the figure; `cut` is the colour of the pierced
 * details (eye, chest pattern) — the screen shining through the leather.
 */
export function drawWayangFigure(ctx, x, y, height, silhouette, ink, cut) {
  const h = height;
  const w = h * 0.52;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = ink;
  const tiers = silhouette.headdress;
  const nose = silhouette.nose;
  const shoulders = silhouette.shoulders;
  const armBend = silhouette.armBend;

  // Headdress: flame tiers sweeping up and back from the crown, each a
  // carved leaf — pierced with a row of light-holes and edged with a warm
  // rim where the lamp catches the leather, never a plain slab.
  for (let i = 0; i < tiers; i++) {
    const ty = -h * 0.48 + i * h * 0.05;
    const spread = w * (0.3 + i * 0.065);
    ctx.beginPath();
    ctx.moveTo(-w * 0.04, ty);
    ctx.quadraticCurveTo(-spread * 0.72, ty - h * 0.1, -spread * 1.14, ty - h * 0.052);
    ctx.quadraticCurveTo(-spread * 0.6, ty - h * 0.005, -w * 0.02, ty + h * 0.055);
    ctx.closePath();
    ctx.fill();
    // Rim light along the tier's upper carved edge.
    ctx.strokeStyle = cut;
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = Math.max(1, h * 0.006);
    ctx.beginPath();
    ctx.moveTo(-w * 0.04, ty);
    ctx.quadraticCurveTo(-spread * 0.72, ty - h * 0.1, -spread * 1.14, ty - h * 0.052);
    ctx.stroke();
    ctx.globalAlpha /= 0.55;
    // Pierced holes following the leaf's spine, shrinking toward the tip.
    ctx.fillStyle = cut;
    const holes = 3;
    for (let j = 0; j < holes; j++) {
      const t = (j + 1) / (holes + 2);
      const hx = -w * 0.04 - spread * 0.9 * t;
      const hy = ty - h * 0.04 * Math.sin(t * Math.PI) + h * 0.008;
      ctx.beginPath();
      ctx.ellipse(hx, hy, Math.max(0.8, w * 0.02 * (1 - t * 0.5)), Math.max(0.8, h * 0.008), -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = ink;
  }
  // Head in profile, facing right: brow ridge, a long sculpted nose with
  // a concave underside and nostril notch, lips, chin and jaw — carved,
  // not a triangle stuck on a skull.
  const noseTipX = w * (0.2 + nose * 0.34);
  ctx.beginPath();
  ctx.moveTo(-w * 0.22, -h * 0.5);
  ctx.quadraticCurveTo(w * 0.1, -h * 0.535, w * 0.19, -h * 0.455); // crown to brow
  ctx.quadraticCurveTo(w * 0.235, -h * 0.425, w * 0.225, -h * 0.4); // brow ridge
  ctx.quadraticCurveTo(w * (0.24 + nose * 0.2), -h * 0.385, noseTipX, -h * 0.345); // nose bridge to tip
  ctx.quadraticCurveTo(noseTipX - w * 0.05, -h * 0.318, w * 0.19, -h * 0.312); // concave underside
  ctx.quadraticCurveTo(w * 0.235, -h * 0.29, w * 0.205, -h * 0.272); // upper lip
  ctx.quadraticCurveTo(w * 0.245, -h * 0.252, w * 0.165, -h * 0.232); // lower lip / chin
  ctx.quadraticCurveTo(w * 0.05, -h * 0.2, -w * 0.05, -h * 0.17); // jaw to neck
  ctx.lineTo(-w * 0.24, -h * 0.2);
  ctx.quadraticCurveTo(-w * 0.34, -h * 0.36, -w * 0.22, -h * 0.5);
  ctx.closePath();
  ctx.fill();
  // Torso leaning forward, shoulders scaled by the archetype, waist pinched.
  const sw = w * 0.3 * shoulders;
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, -h * 0.19);
  ctx.quadraticCurveTo(sw, -h * 0.2, sw * 0.9, -h * 0.02);
  ctx.quadraticCurveTo(sw * 0.52, h * 0.12, w * 0.06, h * 0.2);
  ctx.lineTo(-w * 0.14, h * 0.2);
  ctx.quadraticCurveTo(-w * 0.27, h * 0.02, -w * 0.2, -h * 0.19);
  ctx.closePath();
  ctx.fill();
  // Torso modelling so the chest is a carved volume, not a flat mass:
  // a lit rim down the lamp side, a deep shade along the back, and a
  // diagonal sash (sampur) with pierced dots crossing the belly.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, -h * 0.19);
  ctx.quadraticCurveTo(sw, -h * 0.2, sw * 0.9, -h * 0.02);
  ctx.quadraticCurveTo(sw * 0.52, h * 0.12, w * 0.06, h * 0.2);
  ctx.lineTo(-w * 0.14, h * 0.2);
  ctx.quadraticCurveTo(-w * 0.27, h * 0.02, -w * 0.2, -h * 0.19);
  ctx.closePath();
  ctx.clip();
  const chestLight = ctx.createLinearGradient(-w * 0.28, 0, sw, 0);
  chestLight.addColorStop(0, 'rgba(0,0,0,0.34)');
  chestLight.addColorStop(0.55, 'rgba(0,0,0,0)');
  chestLight.addColorStop(1, 'rgba(255,196,96,0.30)');
  ctx.fillStyle = chestLight;
  ctx.fillRect(-w * 0.3, -h * 0.22, w * 0.75, h * 0.45);
  ctx.fillStyle = cut;
  ctx.globalAlpha *= 0.34;
  ctx.beginPath(); // the sash band
  ctx.moveTo(-w * 0.24, h * 0.1);
  ctx.lineTo(sw * 0.95, -h * 0.1);
  ctx.lineTo(sw * 0.95, -h * 0.015);
  ctx.lineTo(-w * 0.24, h * 0.185);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha /= 0.34;
  ctx.fillStyle = cut;
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.arc(-w * 0.16 + t * (sw * 0.95 + w * 0.16), h * 0.142 - t * h * 0.2, Math.max(0.8, w * 0.014), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = ink;
  // Sarong skirt flaring to the base, with a pointed hem.
  ctx.beginPath();
  ctx.moveTo(-w * 0.14, h * 0.19);
  ctx.lineTo(w * 0.08, h * 0.19);
  ctx.quadraticCurveTo(w * 0.28, h * 0.38, w * 0.16, h * 0.5);
  ctx.lineTo(-w * 0.04, h * 0.44);
  ctx.lineTo(-w * 0.26, h * 0.5);
  ctx.quadraticCurveTo(-w * 0.3, h * 0.34, -w * 0.14, h * 0.19);
  ctx.closePath();
  ctx.fill();
  // The articulated arm, built like the real puppet: a shoulder
  // ornament (kelat bahu) of layered flame leaves, tapered upper arm
  // and forearm, and visible joint discs at shoulder, elbow and wrist
  // where the buffalo-horn pins hold the leather together.
  const shoulderX = sw * 0.72;
  const shoulderY = -h * 0.1;
  const elbowX = sw * 0.55;
  const elbowY = h * 0.08;
  const handX = elbowX + w * (0.3 + armBend * 0.15);
  const handY = elbowY - h * 0.1 * armBend;
  // One tapered limb segment between two joints, swelling at the
  // muscle and narrowing into the pin.
  const limbSegment = (x1, y1, x2, y2, thick) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const px = (-dy / len) * thick;
    const py = (dx / len) * thick;
    ctx.beginPath();
    ctx.moveTo(x1 + px, y1 + py);
    ctx.quadraticCurveTo((x1 + x2) / 2 + px * 1.25, (y1 + y2) / 2 + py * 1.25, x2 + px * 0.55, y2 + py * 0.55);
    ctx.lineTo(x2 - px * 0.55, y2 - py * 0.55);
    ctx.quadraticCurveTo((x1 + x2) / 2 - px * 1.25, (y1 + y2) / 2 - py * 1.25, x1 - px, y1 - py);
    ctx.closePath();
    ctx.fill();
    // Lit edge along the lamp side of the limb.
    ctx.strokeStyle = cut;
    ctx.globalAlpha *= 0.4;
    ctx.lineWidth = Math.max(1, h * 0.006);
    ctx.beginPath();
    ctx.moveTo(x1 + px, y1 + py);
    ctx.quadraticCurveTo((x1 + x2) / 2 + px * 1.25, (y1 + y2) / 2 + py * 1.25, x2 + px * 0.55, y2 + py * 0.55);
    ctx.stroke();
    ctx.globalAlpha /= 0.4;
  };
  ctx.fillStyle = ink;
  limbSegment(shoulderX, shoulderY, elbowX, elbowY, h * 0.034);
  limbSegment(elbowX, elbowY, handX, handY, h * 0.027);
  // Shoulder ornament: three flame leaves fanning off the upper arm,
  // pierced like the headdress tiers.
  for (let i = 0; i < 3; i++) {
    const spread = w * (0.16 + i * 0.055);
    const oy = shoulderY - h * 0.015 + i * h * 0.032;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(shoulderX, oy);
    ctx.quadraticCurveTo(shoulderX - spread * 0.6, oy - h * 0.055, shoulderX - spread, oy - h * 0.028);
    ctx.quadraticCurveTo(shoulderX - spread * 0.45, oy + h * 0.018, shoulderX, oy + h * 0.028);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = cut;
    ctx.beginPath();
    ctx.ellipse(shoulderX - spread * 0.55, oy - h * 0.012, Math.max(0.8, w * 0.016), Math.max(0.8, h * 0.006), -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Joint discs: concentric pierced rings around each pin — the
  // articulation is the puppet's signature, so show it proudly.
  const jointDisc = (jx, jy, r) => {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(jx, jy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cut;
    ctx.lineWidth = Math.max(1, h * 0.007);
    ctx.beginPath();
    ctx.arc(jx, jy, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(jx, jy, r * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = cut;
    ctx.beginPath();
    ctx.arc(jx, jy, Math.max(1, r * 0.18), 0, Math.PI * 2);
    ctx.fill();
  };
  jointDisc(shoulderX, shoulderY, h * 0.042);
  jointDisc(elbowX, elbowY, h * 0.036);
  jointDisc(handX, handY, h * 0.026);
  // The carved hand: a palm wedge and four long tapered fingers plus
  // thumb, each curving like cut leather — never a mitten.
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(handX - w * 0.02, handY - h * 0.03);
  ctx.quadraticCurveTo(handX + w * 0.09, handY - h * 0.038, handX + w * 0.1, handY);
  ctx.quadraticCurveTo(handX + w * 0.09, handY + h * 0.034, handX - w * 0.02, handY + h * 0.03);
  ctx.closePath();
  ctx.fill();
  const fingers = [
    { dy: -0.034, len: 0.17, curl: -0.012 },
    { dy: -0.012, len: 0.2, curl: 0.004 },
    { dy: 0.01, len: 0.185, curl: 0.016 },
    { dy: 0.03, len: 0.145, curl: 0.026 },
  ];
  for (const f of fingers) {
    const fx = handX + w * 0.085;
    const fy = handY + h * f.dy;
    const tipX = fx + w * f.len;
    const tipY = fy + h * f.curl;
    ctx.beginPath();
    ctx.moveTo(fx, fy - h * 0.009);
    ctx.quadraticCurveTo(fx + w * f.len * 0.55, fy - h * 0.012 + h * f.curl * 0.4, tipX, tipY);
    ctx.quadraticCurveTo(fx + w * f.len * 0.55, fy + h * 0.01 + h * f.curl * 0.4, fx, fy + h * 0.009);
    ctx.closePath();
    ctx.fill();
  }
  // Thumb reaching up from the palm's top edge.
  ctx.beginPath();
  ctx.moveTo(handX + w * 0.03, handY - h * 0.028);
  ctx.quadraticCurveTo(handX + w * 0.1, handY - h * 0.085, handX + w * 0.155, handY - h * 0.078);
  ctx.quadraticCurveTo(handX + w * 0.1, handY - h * 0.045, handX + w * 0.055, handY - h * 0.014);
  ctx.closePath();
  ctx.fill();
  // Pierced details: almond eye under a brow slash, ear spiral, nostril,
  // mouth line, necklace and chest arcs — screen light through leather.
  ctx.fillStyle = cut;
  ctx.beginPath();
  ctx.ellipse(w * 0.1, -h * 0.4, w * 0.028, h * 0.0062, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // Nose-ridge highlight: a pierced line tracing the sculpted bridge.
  ctx.strokeStyle = cut;
  ctx.globalAlpha *= 0.6;
  ctx.lineWidth = Math.max(1, h * 0.007);
  ctx.beginPath();
  ctx.moveTo(w * 0.21, -h * 0.398);
  ctx.quadraticCurveTo(w * (0.23 + nose * 0.2), -h * 0.382, w * (0.19 + nose * 0.32), -h * 0.348);
  ctx.stroke();
  ctx.globalAlpha /= 0.6;
  ctx.strokeStyle = cut;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, h * 0.011);
  ctx.beginPath(); // brow
  ctx.moveTo(w * 0.03, -h * 0.432);
  ctx.quadraticCurveTo(w * 0.11, -h * 0.448, w * 0.19, -h * 0.428);
  ctx.stroke();
  ctx.beginPath(); // nostril notch
  ctx.arc(w * (0.2 + nose * 0.15), -h * 0.33, Math.max(0.8, w * 0.012), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath(); // mouth line
  ctx.moveTo(w * 0.13, -h * 0.262);
  ctx.quadraticCurveTo(w * 0.18, -h * 0.256, w * 0.215, -h * 0.264);
  ctx.stroke();
  // Ear: a pierced spiral where the headdress meets the jaw — thin
  // rings with air between them, never a solid disc.
  ctx.globalAlpha *= 0.85;
  ctx.lineWidth = Math.max(1, h * 0.0055);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-w * 0.13, -h * 0.36, w * (0.042 - i * 0.013), Math.PI * 0.3, Math.PI * 2.1);
    ctx.stroke();
  }
  ctx.globalAlpha /= 0.85;
  // Necklace arcs and chest pattern.
  ctx.lineWidth = h * 0.012;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-w * 0.02, -h * 0.02 + i * h * 0.07, w * (0.16 - i * 0.03), Math.PI * 0.15, Math.PI * 0.95);
    ctx.stroke();
  }
  if (h > 170) {
    // Large portraits earn the full carving: a diamond lattice pierced
    // down the chest, a belt line, and batik kawung circles on the sarong.
    ctx.globalAlpha *= 0.8;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const dx = -w * 0.12 + col * w * 0.1 + (row % 2) * w * 0.05;
        const dy = h * 0.02 + row * h * 0.055;
        const r = w * 0.026;
        ctx.beginPath();
        ctx.moveTo(dx, dy - r);
        ctx.lineTo(dx + r * 0.7, dy);
        ctx.lineTo(dx, dy + r);
        ctx.lineTo(dx - r * 0.7, dy);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha /= 0.8;
    ctx.lineWidth = h * 0.014;
    ctx.beginPath(); // belt
    ctx.moveTo(-w * 0.15, h * 0.195);
    ctx.quadraticCurveTo(-w * 0.02, h * 0.22, w * 0.09, h * 0.195);
    ctx.stroke();
    ctx.globalAlpha *= 0.65;
    ctx.lineWidth = Math.max(1, h * 0.008);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const cx = -w * 0.16 + col * w * 0.13 + (row % 2) * w * 0.06;
        const cy = h * 0.27 + row * h * 0.075;
        const r = w * 0.045;
        for (const [ox, oy] of [[0, -r], [0, r], [-r, 0], [r, 0]]) {
          ctx.beginPath();
          ctx.ellipse(cx + ox * 0.62, cy + oy * 0.62, r * 0.52, r * 0.52, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha /= 0.65;
  }
  ctx.restore();
}

const RARITY_GEM = { common: '#9a8a70', rare: '#3f8fe0', epic: '#a55eea', legendary: '#f2b01e' };

/**
 * Draw a card face centred at (x, y), rotated, scaled. Options:
 * selected (lifted gold rim), dimmed (not playable now), faceDown handled
 * by drawCardBack. Returns nothing; hit-testing lives in input.js.
 */
export function drawCardFace(ctx, card, x, y, { scale = 1, rotation = 0, selected = false, dimmed = false, glow = false } = {}) {
  const suit = suitById(card.suitId);
  const archetype = archetypeById(card.archetypeId);
  const trait = traitById(card.traitId);
  const w = CARD_W * scale;
  const h = CARD_H * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  if (dimmed) ctx.globalAlpha = 0.55;

  // Drop shadow + parchment body.
  ctx.shadowColor = 'rgba(20,8,0,0.55)';
  ctx.shadowBlur = 18 * scale;
  ctx.shadowOffsetY = 8 * scale;
  const body = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  if (card.foilId === 'prada') {
    body.addColorStop(0, '#ffe9a8');
    body.addColorStop(0.45, '#f7d774');
    body.addColorStop(0.55, '#fff3c4');
    body.addColorStop(1, '#e8b84b');
  } else {
    body.addColorStop(0, '#fdf3d8');
    body.addColorStop(0.6, '#f6e3b4');
    body.addColorStop(1, '#ecd29a');
  }
  roundedRect(ctx, -w / 2, -h / 2, w, h, 14 * scale);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Suit border, double-ruled; gold rim when selected.
  roundedRect(ctx, -w / 2 + 3 * scale, -h / 2 + 3 * scale, w - 6 * scale, h - 6 * scale, 12 * scale);
  ctx.strokeStyle = selected ? '#ffd94d' : suit.deep;
  ctx.lineWidth = (selected ? 5 : 3.5) * scale;
  ctx.stroke();
  roundedRect(ctx, -w / 2 + 9 * scale, -h / 2 + 9 * scale, w - 18 * scale, h - 18 * scale, 9 * scale);
  ctx.strokeStyle = suit.color;
  ctx.lineWidth = 1.4 * scale;
  ctx.stroke();
  if (glow) {
    ctx.save();
    ctx.shadowColor = suit.color;
    ctx.shadowBlur = 26 * scale;
    roundedRect(ctx, -w / 2, -h / 2, w, h, 14 * scale);
    ctx.strokeStyle = suit.color;
    ctx.lineWidth = 2 * scale;
    ctx.stroke();
    ctx.restore();
  }

  // Value numeral, huge, top-left; suit glyph beneath it.
  ctx.fillStyle = suit.deep;
  ctx.font = `900 ${44 * scale}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(card.value), -w / 2 + 30 * scale, -h / 2 + 34 * scale);
  drawSuitGlyph(ctx, suit.glyph, -w / 2 + 30 * scale, -h / 2 + 76 * scale, 15 * scale, suit.color);
  // Mirrored corner bottom-right, like a real playing card.
  ctx.save();
  ctx.translate(w / 2 - 30 * scale, h / 2 - 34 * scale);
  ctx.rotate(Math.PI);
  ctx.font = `900 ${30 * scale}px Georgia, 'Times New Roman', serif`;
  ctx.fillText(String(card.value), 0, 0);
  ctx.restore();

  // The figure, in suit ink, centre stage.
  drawWayangFigure(ctx, w * 0.06, -h * 0.04, h * 0.52, archetype, suit.deep, '#f6e3b4');

  // Rarity gem top-right.
  ctx.save();
  ctx.translate(w / 2 - 24 * scale, -h / 2 + 26 * scale);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = RARITY_GEM[card.rarity];
  ctx.fillRect(-7 * scale, -7 * scale, 14 * scale, 14 * scale);
  ctx.restore();

  // Name banner + trait ribbon.
  ctx.fillStyle = suit.deep;
  roundedRect(ctx, -w / 2 + 10 * scale, h / 2 - 52 * scale, w - 20 * scale, 26 * scale, 6 * scale);
  ctx.fill();
  ctx.fillStyle = '#fdf3d8';
  const nameText = card.name.toUpperCase();
  let nameSize = 15.5 * scale;
  ctx.font = `700 ${nameSize}px Georgia, 'Times New Roman', serif`;
  while (ctx.measureText(nameText).width > w - 26 * scale && nameSize > 9 * scale) {
    nameSize -= 0.7 * scale;
    ctx.font = `700 ${nameSize}px Georgia, 'Times New Roman', serif`;
  }
  ctx.fillText(nameText, 0, h / 2 - 38 * scale);
  ctx.fillStyle = suit.deep;
  ctx.font = `italic 600 ${13 * scale}px Georgia, 'Times New Roman', serif`;
  ctx.fillText(`${trait.name} · ${suit.name}`, 0, h / 2 - 15 * scale);

  // Prada sparkle.
  if (card.foilId === 'prada') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [sx, sy] of [[-0.32, -0.34], [0.3, -0.18], [0.18, 0.24], [-0.26, 0.12]]) {
      const px = sx * w;
      const py = sy * h;
      const r = 5 * scale;
      ctx.beginPath();
      ctx.moveTo(px, py - r);
      ctx.quadraticCurveTo(px, py, px + r, py);
      ctx.quadraticCurveTo(px, py, px, py + r);
      ctx.quadraticCurveTo(px, py, px - r, py);
      ctx.quadraticCurveTo(px, py, px, py - r);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Draw the shadow card a play casts: dark indigo mirror of the lead figure,
 * dashed rim, labelled BAYANGAN with its worth. `unfurl` 0..1 animates it
 * stretching out from behind its figure card.
 */
export function drawShadowCard(ctx, card, shadowWorth, x, y, { scale = 1, rotation = 0, unfurl = 1 } = {}) {
  const suit = suitById(card.suitId);
  const archetype = archetypeById(card.archetypeId);
  const w = CARD_W * scale;
  const h = CARD_H * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(Math.max(0.08, unfurl), 1);
  ctx.globalAlpha = 0.96;

  const body = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  body.addColorStop(0, '#2b2350');
  body.addColorStop(0.55, '#1c1740');
  body.addColorStop(1, '#120e2e');
  ctx.shadowColor = 'rgba(10,6,40,0.7)';
  ctx.shadowBlur = 22 * scale;
  roundedRect(ctx, -w / 2, -h / 2, w, h, 14 * scale);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.setLineDash([7 * scale, 5 * scale]);
  roundedRect(ctx, -w / 2 + 5 * scale, -h / 2 + 5 * scale, w - 10 * scale, h - 10 * scale, 11 * scale);
  ctx.strokeStyle = '#8f86d8';
  ctx.lineWidth = 2.2 * scale;
  ctx.stroke();
  ctx.setLineDash([]);

  // Mirrored figure in pale moonlight ink.
  ctx.save();
  ctx.scale(-1, 1);
  drawWayangFigure(ctx, -w * 0.06, -h * 0.06, h * 0.5, archetype, '#cfc8ff', '#1c1740');
  ctx.restore();

  // Worth numeral, huge, top-left; suit glyph ghosted beside it.
  ctx.fillStyle = '#e6e1ff';
  ctx.font = `900 ${44 * scale}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(shadowWorth), -w / 2 + 30 * scale, -h / 2 + 34 * scale);
  ctx.globalAlpha = 0.75;
  drawSuitGlyph(ctx, suit.glyph, -w / 2 + 30 * scale, -h / 2 + 76 * scale, 15 * scale, suit.color);
  ctx.globalAlpha = 0.96;

  ctx.fillStyle = '#8f86d8';
  roundedRect(ctx, -w / 2 + 10 * scale, h / 2 - 52 * scale, w - 20 * scale, 26 * scale, 6 * scale);
  ctx.fill();
  ctx.fillStyle = '#171233';
  ctx.font = `900 ${16 * scale}px Georgia, 'Times New Roman', serif`;
  ctx.fillText('BAYANGAN', 0, h / 2 - 38 * scale);
  ctx.fillStyle = '#b6aeec';
  ctx.font = `italic 600 ${12.5 * scale}px Georgia, 'Times New Roman', serif`;
  ctx.fillText('beat this too', 0, h / 2 - 15 * scale);
  ctx.restore();
}

/** Card back: deep indigo with a gold gunungan (tree-of-life) motif. */
export function drawCardBack(ctx, x, y, { scale = 1, rotation = 0 } = {}) {
  const w = CARD_W * scale;
  const h = CARD_H * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.shadowColor = 'rgba(20,8,0,0.5)';
  ctx.shadowBlur = 14 * scale;
  ctx.shadowOffsetY = 6 * scale;
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, '#3a2a63');
  body.addColorStop(1, '#1e1547');
  roundedRect(ctx, -w / 2, -h / 2, w, h, 14 * scale);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  roundedRect(ctx, -w / 2 + 6 * scale, -h / 2 + 6 * scale, w - 12 * scale, h - 12 * scale, 11 * scale);
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2.4 * scale;
  ctx.stroke();
  // Gunungan: layered flame-leaf tiers around a centre trunk.
  ctx.fillStyle = '#c9a227';
  for (let i = 0; i < 5; i++) {
    const ty = h * 0.3 - i * h * 0.13;
    const spread = w * (0.34 - i * 0.045);
    ctx.beginPath();
    ctx.moveTo(0, ty - h * 0.16);
    ctx.quadraticCurveTo(spread, ty - h * 0.02, spread * 0.72, ty + h * 0.05);
    ctx.quadraticCurveTo(0, ty - h * 0.03, -spread * 0.72, ty + h * 0.05);
    ctx.quadraticCurveTo(-spread, ty - h * 0.02, 0, ty - h * 0.16);
    ctx.fill();
  }
  ctx.fillRect(-2.5 * scale, -h * 0.34, 5 * scale, h * 0.68);
  ctx.restore();
}
