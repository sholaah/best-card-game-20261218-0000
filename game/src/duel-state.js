// duel-state.js — the duel engine: pure state, no DOM, no timers.
// A duel is a sequence of clashes. The attacker plays a figure (or a
// same-suit pair); its shadow lands beside it; the defender must answer
// with a total that meets figure + shadow, or take the difference. Then
// the lamp swings and the other dalang attacks. The UI animates the events
// this engine emits; the self-test drives it a thousand duels at a time.

import { makeRng } from './random.js';
import { dealDeck } from './card-pool.js';
import { playThreat, giftsOnPlay, resolveClash, legalPlays, continuesChain } from './shadow-rules.js';

export const HAND_START = 5;
export const HAND_CAP = 7;
export const ROUND_CAP = 60;
export const SPUTTER_DAMAGE = 3;

const other = (side) => (side === 'player' ? 'rival' : 'player');

/** One side of the kelir screen: life, deck, hand, chain and combo. */
function makeSide(life, deck) {
  return {
    life,
    maxLife: life,
    deck,
    hand: [],
    discard: [],
    chainSuit: null,
    chainLength: 0,
    combo: 0,
    lastSuit: null,
  };
}

function drawCards(state, side, count, events) {
  const s = state.sides[side];
  let drawn = 0;
  while (drawn < count && s.deck.length > 0 && s.hand.length < HAND_CAP) {
    s.hand.push(s.deck.pop());
    drawn++;
  }
  if (drawn > 0) events.push({ type: 'draw', side, count: drawn });
  return drawn;
}

/**
 * Start a duel. `rival` is a rivals.js entry; `playerBonusCards` are draft
 * picks shuffled into the player's deck; `zen` removes the round cap's
 * sting by refilling decks instead of ending on exhaustion.
 */
export function createDuel({ seed = 1, rival, playerLife = 30, playerBonusCards = [], zen = false } = {}) {
  const rng = makeRng(seed);
  const playerDeck = dealDeck(rng.fork('player-deck'), { size: 24, power: 0.32, uidStart: 0 });
  for (const card of playerBonusCards) playerDeck.push({ ...card, uid: 5000 + playerDeck.length });
  rng.shuffle(playerDeck);
  const rivalDeck = dealDeck(rng.fork('rival-deck'), {
    size: 24,
    favoredSuits: rival.favoredSuits,
    power: rival.power,
    uidStart: 1000,
  });
  const state = {
    seed,
    rivalId: rival.id,
    zen,
    round: 1,
    attacker: 'player',
    phase: 'attack', // 'attack' | 'defend' | 'over'
    pendingAttack: null, // { cards, threat } waiting for a defence
    sides: {
      player: makeSide(playerLife, playerDeck),
      rival: makeSide(rival.life, rivalDeck),
    },
    winner: null,
    events: [],
    stats: {
      player: { damageDealt: 0, biggestShadow: 0, pairsPlayed: 0, blocks: 0, backlashes: 0, heals: 0 },
      rival: { damageDealt: 0, biggestShadow: 0, pairsPlayed: 0, blocks: 0, backlashes: 0, heals: 0 },
    },
  };
  const events = [];
  drawCards(state, 'player', HAND_START, events);
  drawCards(state, 'rival', HAND_START, events);
  state.events = events;
  return state;
}

/** Whose move it is, or null when the duel is over. */
export function currentActor(state) {
  if (state.phase === 'over') return null;
  return state.phase === 'attack' ? state.attacker : other(state.attacker);
}

/** The context shadow-rules needs for a play by `side` right now. */
export function playContext(state, side) {
  const me = state.sides[side];
  const foe = state.sides[other(side)];
  return {
    againstSuit: state.pendingAttack && side !== state.attacker
      ? state.pendingAttack.threat.lead.suitId
      : foe.lastSuit,
    resonanceSuit: foe.lastSuit,
    chainSuit: me.chainSuit,
    chainLength: me.chainLength,
  };
}

/** Every legal play for the side to move (singles + same-suit pairs). */
export function legalPlaysFor(state, side) {
  return legalPlays(state.sides[side].hand);
}

function applyGifts(state, side, cards, events) {
  const gifts = giftsOnPlay(cards);
  const s = state.sides[side];
  if (gifts.heal > 0 && s.life > 0) {
    const healed = Math.min(gifts.heal, s.maxLife - s.life);
    s.life += healed;
    state.stats[side].heals += healed;
    if (healed > 0) events.push({ type: 'heal', side, amount: healed });
  }
  if (gifts.comboSpark > 0) {
    s.combo += gifts.comboSpark;
    events.push({ type: 'combo-spark', side, combo: s.combo });
  }
  if (gifts.draw > 0) drawCards(state, side, gifts.draw, events);
}

function noteChain(state, side, cards) {
  const s = state.sides[side];
  const lead = cards.reduce((a, b) => (b.value > a.value ? b : a), cards[0]);
  if (continuesChain(cards, s.chainSuit)) {
    s.chainLength += 1;
  } else {
    s.chainSuit = lead.suitId;
    s.chainLength = 1;
  }
  s.combo = Math.max(s.combo, s.chainLength);
  s.lastSuit = lead.suitId;
}

function removeFromHand(state, side, cards) {
  const s = state.sides[side];
  for (const card of cards) {
    const idx = s.hand.findIndex((c) => c.uid === card.uid);
    if (idx >= 0) s.discard.push(s.hand.splice(idx, 1)[0]);
  }
}

function checkOver(state, events) {
  const p = state.sides.player;
  const r = state.sides.rival;
  if (p.life <= 0 || r.life <= 0) {
    state.winner = p.life <= 0 && r.life <= 0 ? 'draw' : p.life <= 0 ? 'rival' : 'player';
  } else if (state.round > ROUND_CAP) {
    state.winner = p.life === r.life ? 'draw' : p.life > r.life ? 'player' : 'rival';
  }
  if (state.winner) {
    state.phase = 'over';
    events.push({ type: 'duel-over', winner: state.winner });
    return true;
  }
  return false;
}

/**
 * The side to move has no cards: the lamp sputters. They take damage and
 * draw if they can; with an empty deck too, the duel is lost on exhaustion
 * (zen mode reshuffles the discard instead — the lamp never dies there).
 */
function sputter(state, side, events) {
  const s = state.sides[side];
  if (s.deck.length === 0 && state.zen && s.discard.length > 0) {
    s.deck = s.discard.splice(0);
    events.push({ type: 'reshuffle', side });
  }
  if (s.deck.length === 0) {
    state.winner = other(side);
    state.phase = 'over';
    events.push({ type: 'exhausted', side, winner: state.winner });
    return;
  }
  s.life -= SPUTTER_DAMAGE;
  events.push({ type: 'sputter', side, damage: SPUTTER_DAMAGE });
  drawCards(state, side, 2, events);
}

/**
 * Apply one play. `cards` must be a legal play from the actor's hand.
 * Returns the events the play produced (the UI animates them in order).
 * Throws on an illegal play — callers (UI, AI, tests) must not guess.
 */
export function applyPlay(state, side, cards) {
  if (state.phase === 'over') throw new Error('duel is over');
  if (currentActor(state) !== side) throw new Error(`not ${side}'s move`);
  const events = [];
  const s = state.sides[side];

  if (s.hand.length === 0) {
    sputter(state, side, events);
    if (state.phase !== 'over' && !checkOver(state, events)) advanceAfterSputter(state, side, events);
    state.events = events;
    return events;
  }
  if (!cards || cards.length < 1 || cards.length > 2) throw new Error('a play is one card or a same-suit pair');
  if (cards.length === 2 && cards[0].suitId !== cards[1].suitId) throw new Error('a pair must share a suit');
  for (const card of cards) {
    if (!s.hand.some((c) => c.uid === card.uid)) throw new Error('card not in hand');
  }

  const threat = playThreat(cards, playContext(state, side));
  removeFromHand(state, side, cards);
  noteChain(state, side, cards);
  state.stats[side].biggestShadow = Math.max(state.stats[side].biggestShadow, threat.shadow);
  if (cards.length === 2) state.stats[side].pairsPlayed += 1;
  events.push({ type: 'play', side, cards, threat, phase: state.phase });
  applyGifts(state, side, cards, events);

  if (state.phase === 'attack') {
    state.pendingAttack = { cards, threat };
    state.phase = 'defend';
  } else {
    const attacker = state.attacker;
    const defender = side;
    const result = resolveClash(state.pendingAttack.threat.total, threat.total);
    if (result.blocked) {
      state.stats[defender].blocks += 1;
      events.push({ type: 'blocked', side: defender, margin: threat.total - state.pendingAttack.threat.total });
    }
    if (result.damageToDefender > 0) {
      state.sides[defender].life -= result.damageToDefender;
      state.stats[attacker].damageDealt += result.damageToDefender;
      events.push({ type: 'damage', side: defender, amount: result.damageToDefender });
    }
    if (result.backlashToAttacker > 0) {
      state.sides[attacker].life -= result.backlashToAttacker;
      state.stats[defender].backlashes += 1;
      events.push({ type: 'backlash', side: attacker, amount: result.backlashToAttacker });
    }
    state.pendingAttack = null;
    if (!checkOver(state, events)) {
      state.attacker = defender;
      state.round += 1;
      state.phase = 'attack';
      drawCards(state, 'player', 1, events);
      drawCards(state, 'rival', 1, events);
      checkOver(state, events);
    }
  }
  state.events = events;
  return events;
}

function advanceAfterSputter(state, side, events) {
  // A sputter consumes the move: an unanswered attack lands in full,
  // otherwise the lamp simply swings to the other dalang.
  if (state.phase === 'defend' && state.pendingAttack) {
    const damage = state.pendingAttack.threat.total;
    state.sides[side].life -= damage;
    state.stats[state.attacker].damageDealt += damage;
    events.push({ type: 'damage', side, amount: damage, unanswered: true });
    state.pendingAttack = null;
    if (checkOver(state, events)) return;
    state.attacker = side;
  } else {
    state.attacker = other(side);
  }
  state.round += 1;
  state.phase = 'attack';
  drawCards(state, 'player', 1, events);
  drawCards(state, 'rival', 1, events);
  checkOver(state, events);
}
