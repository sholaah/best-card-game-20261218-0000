// input.js — mouse and keyboard for the kelir screen.
// Clicks are mapped from CSS pixels to the fixed 1280x800 stage, buttons
// win over cards, and the hand is hit-tested topmost-first so overlapping
// fan cards select the one the player actually sees.

import { VIEW_W, VIEW_H } from './table-renderer.js';

/**
 * Where each hand card sits: a fan along the bottom of the cloth.
 * Centred a touch left of stage centre with a tighter spread, so the
 * rightmost card never tucks under the ANSWER button (which owns the
 * cloth from x=920) and the leftmost clears the player's life panel.
 */
export function handLayout(count) {
  const positions = [];
  const spread = Math.min(116, 580 / Math.max(1, count));
  const startX = 612 - (spread * (count - 1)) / 2;
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    positions.push({
      x: startX + i * spread,
      y: 652 + Math.abs(t) * 16,
      rotation: t * 0.14,
    });
  }
  return positions;
}

/** Rival hand backs fanned small at the top centre. */
export function rivalHandLayout(count) {
  const positions = [];
  const spread = Math.min(52, 300 / Math.max(1, count));
  const startX = VIEW_W / 2 - (spread * (count - 1)) / 2;
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    positions.push({ x: startX + i * spread, y: 96 + Math.abs(t) * 8, rotation: Math.PI + t * 0.12 });
  }
  return positions;
}

export function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

/** Index of the hand card under the point, or -1. Topmost card wins. */
export function handCardAt(px, py, count, scale = 0.85) {
  const layout = handLayout(count);
  const halfW = 75 * scale + 6;
  const halfH = 106 * scale + 6;
  for (let i = count - 1; i >= 0; i--) {
    const p = layout[i];
    if (Math.abs(px - p.x) <= halfW && Math.abs(py - p.y) <= halfH) return i;
  }
  return -1;
}

/**
 * Attach listeners to the canvas. Handlers receive stage coordinates.
 * onKey receives the key string ('Enter', '1'..'7', 'Escape', 'm').
 */
export function attachInput(canvas, { onClick, onHover, onKey }) {
  const toStage = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  };
  canvas.addEventListener('pointerdown', (event) => {
    const p = toStage(event);
    onClick(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!onHover) return;
    const p = toStage(event);
    onHover(p.x, p.y);
  });
  window.addEventListener('keydown', (event) => {
    if (onKey) onKey(event.key);
  });
}
