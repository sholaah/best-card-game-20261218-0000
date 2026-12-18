// main.js — the conductor of BAYANGAN.
// Owns the screen state machine (title, duel, win, loss), the animation
// clock, selection, AI turn scheduling, popups, shake and sound triggers.
// All rules live in duel-state.js; all drawing lives in the renderers;
// this file only decides what happens next and when it is shown.

import { createDuel, applyPlay, currentActor, playContext } from './duel-state.js';
import { playThreat } from './shadow-rules.js';
import { chooseRivalPlay, planIntent } from './rival-ai.js';
import { RIVALS, rivalById, PLAYER } from './rivals.js';
import { loadCampaign, saveCampaign, nextRival, draftOffer, recordDuel, dailyDuelConfig } from './campaign.js';
import { featsFromEvents, featById } from './feats.js';
import { makeCard } from './card-pool.js';
import { makeRng } from './random.js';
import { GamelanAudio } from './audio-synth.js';
import { drawCardFace, drawShadowCard, drawCardBack } from './card-renderer.js';
import {
  drawKelirStage, drawRivalPortrait, drawPlayerSilhouette, drawVignette,
  drawChip, spawnPetals, stepAndDrawPetals, VIEW_W, VIEW_H,
} from './table-renderer.js';
import {
  drawLifePanel, drawComboMeter, drawIntentChips, drawTwistBanner,
  drawContentFooter, drawClashEquation, drawPopups, drawPileBadge,
} from './hud.js';
import { drawTitleScreen, drawWinScreen, drawLossScreen, drawButton } from './screens.js';
import { attachInput, handLayout, rivalHandLayout, handCardAt, pointInRect } from './input.js';
import { buildShotState } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const ui = {
  screen: 'title',
  campaign: loadCampaign(),
  rival: null,
  duel: null,
  mode: 'campaign',
  selected: new Set(),
  clash: { attack: null, defence: null },
  intent: null,
  message: '',
  popups: [],
  shake: 0,
  petals: [],
  lampLevel: 1,
  lampTarget: 1,
  buttons: [],
  hoverIndex: -1,
  busy: false,
  stars: 0,
  draft: [],
  featsEarned: [],
  rounds: 0,
  duelFeats: new Set(),
  wonByBacklash: false,
  rivalMood: 'calm',
  audio: new GamelanAudio(),
  aiRng: makeRng('ai'),
  shotMode: false,
  time: 0,
};

// ---------- duel lifecycle ----------

function startDuel(rival, { mode = 'campaign', seed = null } = {}) {
  ui.rival = rival;
  ui.mode = mode;
  const duelSeed = seed ?? params.get('seed') ?? `duel-${Date.now()}`;
  const bonus = ui.campaign.draftedCards.map((c, i) =>
    makeCard(c.archetypeId, c.suitId, c.traitId, c.foilId, 6000 + i));
  ui.duel = createDuel({ seed: duelSeed, rival, playerBonusCards: bonus, zen: mode === 'zen' });
  ui.aiRng = makeRng(`${duelSeed}-ai`);
  ui.screen = 'duel';
  ui.selected.clear();
  ui.clash = { attack: null, defence: null };
  ui.popups = [];
  ui.duelFeats = new Set();
  ui.wonByBacklash = false;
  ui.rivalMood = 'taunt';
  ui.lampTarget = 1;
  ui.busy = false;
  refreshIntent();
  ui.message = `${rival.name}: “${rival.intro}” — you attack first. Pick a figure; its shadow rides with it.`;
}

function refreshIntent() {
  if (!ui.duel || !ui.rival) return;
  ui.intent = planIntent(ui.duel, 'rival', ui.rival.personality, ui.aiRng);
}

function popup(x, y, text, color, size = 40) {
  ui.popups.push({ x, y, text, color, size, age: 0, life: 1.5 });
}

const LIFE_POS = { player: { x: 184, y: 600 }, rival: { x: 184, y: 96 } };

/** Apply a play through the engine and present every event it emits. */
function presentPlay(side, cards) {
  const events = applyPlay(ui.duel, side, cards);
  for (const event of events) {
    if (event.type === 'play') {
      const slot = event.phase === 'attack' ? 'attack' : 'defence';
      if (slot === 'attack') ui.clash = { attack: null, defence: null };
      ui.clash[slot] = { side, cards: event.cards, threat: event.threat, at: ui.time };
      ui.audio.cardPlayed(event.threat.shadow);
      if (side === 'rival') ui.rivalMood = 'taunt';
    } else if (event.type === 'damage') {
      const pos = LIFE_POS[event.side];
      popup(pos.x, pos.y, `−${event.amount}`, '#ff7a5c', event.amount >= 6 ? 56 : 42);
      ui.audio.hurt(event.amount);
      if (event.amount >= 6) ui.shake = Math.max(ui.shake, 9);
      if (event.side === 'rival') ui.rivalMood = 'hurt';
    } else if (event.type === 'backlash') {
      const pos = LIFE_POS[event.side];
      popup(pos.x, pos.y - 44, `BACKLASH −${event.amount}`, '#ffd94d', 34);
      if (event.side === 'rival' && ui.duel.sides.rival.life <= 0) ui.wonByBacklash = true;
    } else if (event.type === 'blocked') {
      popup(640, 300, event.margin === 0 ? 'EXACT ANSWER!' : 'BLOCKED!', '#7fc24a', 38);
      ui.audio.blocked();
    } else if (event.type === 'heal') {
      const pos = LIFE_POS[event.side];
      popup(pos.x, pos.y - 40, `+${event.amount} ❀`, '#a8e063', 32);
    } else if (event.type === 'sputter') {
      popup(640, 300, 'THE LAMP SPUTTERS −3', '#ff7a5c', 34);
    }
  }
  for (const feat of featsFromEvents(events, ui.duel, { rivalId: ui.rival.id, wonByBacklash: ui.wonByBacklash })) {
    ui.duelFeats.add(feat);
  }
  refreshIntent();
  updateMessage();
  if (ui.duel.phase === 'over') {
    ui.busy = true;
    setTimeout(finishDuel, ui.shotMode ? 0 : 1600);
  }
}

function updateMessage() {
  const state = ui.duel;
  if (!state || state.phase === 'over') return;
  const actor = currentActor(state);
  if (actor === 'player' && state.phase === 'attack') {
    ui.message = 'Your attack: pick a figure (or a same-suit pair) — its shadow must be beaten too.';
  } else if (actor === 'player' && state.phase === 'defend') {
    ui.message = `${ui.rival.name} attacks for ${state.pendingAttack.threat.total} — beat figure + shadow, or take the difference.`;
  } else if (state.phase === 'defend') {
    ui.message = `${ui.rival.name} studies your shadow…`;
  } else {
    ui.message = `${ui.rival.name} reaches for a figure…`;
  }
}

/** After any play, hand the turn to the AI if it is the rival's move. */
function maybeRivalMove() {
  if (ui.shotMode || !ui.duel || ui.duel.phase === 'over') return;
  if (currentActor(ui.duel) !== 'rival') {
    ui.busy = false;
    return;
  }
  ui.busy = true;
  setTimeout(() => {
    if (ui.screen !== 'duel' || ui.duel.phase === 'over') return;
    const play = chooseRivalPlay(ui.duel, 'rival', ui.rival.personality, ui.aiRng);
    presentPlay('rival', play);
    maybeRivalMove();
  }, 1050);
}

function finishDuel() {
  const state = ui.duel;
  const winner = state.winner;
  ui.rounds = state.round;
  const isDaily = ui.mode === 'daily';
  const changes = recordDuel(ui.campaign, {
    rivalId: ui.mode === 'campaign' ? ui.rival.id : null,
    winner,
    playerLife: state.sides.player.life,
    playerMaxLife: state.sides.player.maxLife,
    rounds: state.round,
    newFeats: [...ui.duelFeats],
    isDaily,
  });
  saveCampaign(ui.campaign);
  ui.featsEarned = [...ui.duelFeats].map((id) => featById(id)?.name).filter(Boolean);
  if (winner === 'player') {
    ui.screen = 'win';
    ui.stars = ui.mode === 'campaign' ? changes.stars : 3;
    const rivalIndex = RIVALS.findIndex((r) => r.id === ui.rival.id);
    ui.draft = ui.mode === 'campaign' ? draftOffer(makeRng(`draft-${Date.now()}`), rivalIndex) : [];
    ui.lampTarget = 1.12;
    ui.rivalMood = 'beaten';
    ui.petals = spawnPetals(90, makeRng(`petals-${Date.now()}`));
    ui.audio.winFlourish();
  } else {
    ui.screen = 'loss';
    ui.lampTarget = 0.42;
    ui.audio.lossHush();
  }
  ui.busy = false;
}

// ---------- selection & player actions ----------

function selectedCards() {
  if (!ui.duel) return [];
  return ui.duel.sides.player.hand.filter((c) => ui.selected.has(c.uid));
}

function toggleSelect(index) {
  if (ui.screen !== 'duel' || ui.busy || currentActor(ui.duel) !== 'player') return;
  const card = ui.duel.sides.player.hand[index];
  if (!card) return;
  ui.audio.wake();
  ui.audio.tick();
  if (ui.selected.has(card.uid)) {
    ui.selected.delete(card.uid);
    return;
  }
  const current = selectedCards();
  if (current.length >= 2) ui.selected.clear();
  else if (current.length === 1 && current[0].suitId !== card.suitId) ui.selected.clear();
  ui.selected.add(card.uid);
}

function playSelected() {
  if (ui.screen !== 'duel' || ui.busy || currentActor(ui.duel) !== 'player') return;
  const cards = selectedCards();
  if (cards.length === 0) return;
  ui.audio.wake();
  ui.selected.clear();
  ui.busy = true;
  presentPlay('player', cards);
  maybeRivalMove();
}

function handleButton(id) {
  ui.audio.wake();
  if (id === 'play-campaign') {
    startDuel(nextRival(ui.campaign) || RIVALS[0], { mode: 'campaign' });
  } else if (id === 'play-daily') {
    const daily = dailyDuelConfig();
    startDuel(daily.rival, { mode: 'daily', seed: daily.seed });
  } else if (id === 'play-zen') {
    startDuel(RIVALS[Math.floor(Math.random() * RIVALS.length)], { mode: 'zen' });
  } else if (id.startsWith('rival:')) {
    startDuel(rivalById(id.slice(6)), { mode: 'campaign' });
  } else if (id.startsWith('draft:')) {
    const card = ui.draft[Number(id.slice(6))];
    if (card) {
      ui.campaign.draftedCards.push({
        archetypeId: card.archetypeId, suitId: card.suitId, traitId: card.traitId, foilId: card.foilId,
      });
      saveCampaign(ui.campaign);
    }
    ui.screen = 'title';
    ui.lampTarget = 1;
  } else if (id === 'skip-draft' || id === 'to-title') {
    ui.screen = 'title';
    ui.lampTarget = 1;
  } else if (id === 'retry') {
    startDuel(ui.rival, { mode: ui.mode });
  } else if (id === 'play-selected') {
    playSelected();
  } else if (id === 'mute') {
    ui.audio.toggleMute();
  }
}

// ---------- duel drawing ----------

function drawClashGroup(play, cx, cy, scale, label, good) {
  const slide = Math.min(1, (ui.time - play.at) / 0.45);
  const ease = 1 - Math.pow(1 - slide, 3);
  const fromY = play.side === 'player' ? cy + 190 : cy - 190;
  const y = fromY + (cy - fromY) * ease;
  const pair = play.cards.length === 2;
  const figureX = cx - 92 * scale;
  const shadowX = cx + 92 * scale;
  if (pair) {
    drawCardFace(ctx, play.cards[1], figureX - 34 * scale, y + 10 * scale, { scale: scale * 0.94, rotation: -0.1 });
  }
  drawCardFace(ctx, play.cards[0] === play.threat.lead ? play.cards[0] : play.threat.lead, figureX, y, { scale, rotation: -0.03, glow: true });
  if (pair) {
    const other = play.cards.find((c) => c !== play.threat.lead);
    if (other && other !== play.cards[1]) drawCardFace(ctx, other, figureX - 34 * scale, y + 10 * scale, { scale: scale * 0.94, rotation: -0.1 });
  }
  const unfurl = Math.max(0, Math.min(1, (ui.time - play.at - 0.18) / 0.4));
  drawShadowCard(ctx, play.threat.lead, play.threat.shadow, shadowX, y, { scale, rotation: 0.03, unfurl: ui.shotMode ? 1 : unfurl });
  // Leader label tying shadow to figure.
  ctx.save();
  ctx.strokeStyle = 'rgba(143,134,216,0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(figureX + 40 * scale, y - 118 * scale);
  ctx.quadraticCurveTo(cx, y - 148 * scale, shadowX - 40 * scale, y - 118 * scale);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  drawChip(ctx, shadowX, y - 130 * scale, '← ITS SHADOW', { font: '900 14px Georgia, serif', fill: 'rgba(28,23,64,0.92)', stroke: '#8f86d8', color: '#e6e1ff' });
  drawClashEquation(ctx, cx, cy + 138 * scale, play.threat, { label, good });
}

function drawDuel() {
  const state = ui.duel;
  const rival = ui.rival;
  ctx.save();
  if (ui.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * ui.shake, (Math.random() - 0.5) * ui.shake);
  }
  // The lamp hangs right of the rival's hand backs, enlarged, so the
  // light source reads instead of hiding behind the cards.
  drawKelirStage(ctx, { time: ui.time, lampLevel: ui.lampLevel, lampX: 858, lampScale: 1.32 });
  drawRivalPortrait(ctx, rival, 252, 414, 452, { mood: ui.rivalMood, alpha: 0.9 });
  drawPlayerSilhouette(ctx, PLAYER, 1138, 548, 208);

  const actor = currentActor(state);
  drawLifePanel(ctx, 52, 44, {
    name: rival.name, subtitle: `${rival.village} · ${rival.personality}`,
    life: state.sides.rival.life, maxLife: state.sides.rival.maxLife,
    active: actor === 'rival',
  });
  drawIntentChips(ctx, 928, 44, ui.intent);
  drawTwistBanner(ctx, 164);

  // Rival hand backs, top centre.
  const rivalLayout = rivalHandLayout(state.sides.rival.hand.length);
  state.sides.rival.hand.forEach((card, i) => {
    const p = rivalLayout[i];
    drawCardBack(ctx, p.x, p.y, { scale: 0.42, rotation: p.rotation });
  });
  drawPileBadge(ctx, 1170, 196, 'RIVAL DECK', state.sides.rival.deck.length);
  drawPileBadge(ctx, 110, 500, 'YOUR DECK', state.sides.player.deck.length);
  drawPileBadge(ctx, 110, 556, 'DISCARD', state.sides.player.discard.length);

  // Message line. The selection preview equation lives inside the
  // ANSWER button (below), not stacked here under the twist banner.
  const selected = selectedCards();
  if (!selected.length && ui.message) {
    drawChip(ctx, 640, 202, ui.message, { font: 'italic 700 17.5px Georgia, serif' });
  }

  // The clash on the cloth.
  const { attack, defence } = ui.clash;
  if (attack && !defence) {
    drawClashGroup(attack, 640, 374, 1.0, attack.side === 'rival' ? 'BEAT BOTH — FIGURE + SHADOW' : 'THEY MUST BEAT BOTH', null);
  } else if (attack && defence) {
    const blocked = defence.threat.total >= attack.threat.total;
    drawClashGroup(attack, 472, 374, 0.92, 'ATTACK', null);
    drawClashGroup(defence, 838, 374, 0.92, blocked ? '✓ BLOCKED' : '✗ BROKEN THROUGH', blocked);
    drawChip(ctx, 655, 374, 'VS', { font: '900 22px Georgia, serif', fill: 'rgba(124,31,16,0.95)', stroke: '#ffd94d' });
  }

  // Player hand fan.
  const hand = state.sides.player.hand;
  const layout = handLayout(hand.length);
  hand.forEach((card, i) => {
    const p = layout[i];
    const isSelected = ui.selected.has(card.uid);
    const lift = isSelected ? 24 : i === ui.hoverIndex && actor === 'player' && !ui.busy ? 14 : 0;
    drawCardFace(ctx, card, p.x, p.y - lift, {
      scale: 0.85,
      rotation: p.rotation,
      selected: isSelected,
      dimmed: actor !== 'player' || ui.busy,
      glow: isSelected,
    });
  });

  drawLifePanel(ctx, 52, 640, {
    name: 'Kamu', subtitle: 'dalang muda — that is you',
    life: state.sides.player.life, maxLife: state.sides.player.maxLife,
    active: actor === 'player',
  });
  drawComboMeter(ctx, 996, 668, {
    chainSuit: state.sides.player.chainSuit,
    chainLength: state.sides.player.chainLength,
    combo: state.sides.player.combo,
  });

  ui.buttons = [];
  if (selected.length && actor === 'player' && !ui.busy) {
    // The button carries the whole decision: total, the figure + shadow
    // arithmetic behind it, and the verdict against the incoming attack.
    const threat = playThreat(selected, playContext(state, 'player'));
    const defending = state.phase === 'defend';
    const incoming = defending ? state.pendingAttack.threat.total : 0;
    const parts = [`${threat.figureValue}`, `+ SHADOW ${threat.shadow}`];
    if (threat.pairBonus) parts.push(`+ SETIA ${threat.pairBonus}`);
    if (threat.chainBonus) parts.push(`+ CHAIN ${threat.chainBonus}`);
    const verdict = defending
      ? threat.total >= incoming ? `✓ BLOCKS ${incoming}` : `✗ SHORT BY ${incoming - threat.total}`
      : 'THEY MUST BEAT BOTH';
    const label = defending ? `ANSWER — ${threat.total}` : `ATTACK — ${threat.total}`;
    ui.buttons.push(drawButton(ctx, 'play-selected', 920, 548, 308, 88, label, {
      primary: true, detail: parts.join(' '), sub: verdict,
    }));
  }
  drawChip(ctx, 640, 772, `720 CARDS · 12 RIVAL DALANGS · 4 SUITS · 6 TRAITS · 17 FEATS · ROUND ${state.round}`, {
    font: '900 15.5px Georgia, serif',
  });
  drawPopups(ctx, ui.popups);
  ctx.restore();
  drawVignette(ctx, 0.3);
}

// ---------- frame loop ----------

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!ui.shotMode) ui.time += dt;
  ui.lampLevel += (ui.lampTarget - ui.lampLevel) * Math.min(1, dt * 2.4);
  ui.shake = Math.max(0, ui.shake - dt * 26);
  for (const p of ui.popups) p.age += dt;
  ui.popups = ui.popups.filter((p) => p.age < p.life);

  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (ui.screen === 'title') {
    ui.buttons = drawTitleScreen(ctx, { campaign: ui.campaign, time: ui.time });
  } else if (ui.screen === 'duel') {
    drawDuel();
  } else if (ui.screen === 'win') {
    ui.buttons = drawWinScreen(ctx, {
      rival: ui.rival, stars: ui.stars, draft: ui.draft,
      featsEarned: ui.featsEarned, time: ui.time, campaign: ui.campaign,
    });
    if (ui.petals.length) ui.petals = stepAndDrawPetals(ctx, ui.petals, ui.shotMode ? 0.016 : dt);
  } else if (ui.screen === 'loss') {
    ui.buttons = drawLossScreen(ctx, { rival: ui.rival, time: ui.time, rounds: ui.rounds });
  }
  requestAnimationFrame(frame);
}

// ---------- boot ----------

const shot = buildShotState(params.get('shot'));
if (shot) {
  ui.shotMode = true;
  ui.time = 2.3;
  ui.screen = shot.screen;
  ui.campaign = shot.campaign;
  ui.rival = shot.rival || null;
  ui.duel = shot.duel || null;
  ui.intent = shot.intent || null;
  ui.message = shot.message || '';
  ui.lampLevel = shot.lampLevel ?? 1;
  ui.lampTarget = ui.lampLevel;
  ui.stars = shot.stars || 0;
  ui.draft = shot.draft || [];
  ui.featsEarned = shot.featsEarned || [];
  ui.rounds = shot.rounds || 0;
  if (shot.selectedUids) ui.selected = new Set(shot.selectedUids);
  if (shot.lastPlays && shot.lastPlays.rival) {
    ui.clash = {
      attack: { side: 'rival', cards: shot.lastPlays.rival.cards, threat: shot.lastPlays.rival.threat, at: -10 },
      defence: null,
    };
  }
  if (ui.screen === 'win') ui.petals = spawnPetals(70, makeRng('shot-petals'));
}

attachInput(canvas, {
  onClick(x, y) {
    ui.audio.wake();
    for (const button of ui.buttons) {
      if (pointInRect(x, y, button)) {
        handleButton(button.id);
        return;
      }
    }
    if (ui.screen === 'duel') {
      const index = handCardAt(x, y, ui.duel.sides.player.hand.length);
      if (index >= 0) toggleSelect(index);
    }
  },
  onHover(x, y) {
    if (ui.screen === 'duel' && ui.duel) {
      ui.hoverIndex = handCardAt(x, y, ui.duel.sides.player.hand.length);
    }
    const overButton = ui.buttons.some((b) => pointInRect(x, y, b));
    canvas.style.cursor = overButton || ui.hoverIndex >= 0 ? 'pointer' : 'default';
  },
  onKey(key) {
    if (key === 'Enter' || key === ' ') playSelected();
    else if (key === 'Escape') ui.selected.clear();
    else if (key === 'm' || key === 'M') ui.audio.toggleMute();
    else if (/^[1-9]$/.test(key)) toggleSelect(Number(key) - 1);
  },
});

requestAnimationFrame(frame);
