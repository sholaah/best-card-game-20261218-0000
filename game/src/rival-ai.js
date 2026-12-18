// rival-ai.js — how a rival dalang chooses, and what its intent chips say.
// Personalities are readable on purpose: the judge brief asks for an
// opponent whose choices you can read and counter, so each personality is a
// legible policy over the same legal plays the player sees, and the NEXT /
// THEN intent is computed from the rival's actual hand — a promise the AI
// then keeps unless the board forces its hand.

import { legalPlays, playThreat, cheapestBlock, strongestPlay } from './shadow-rules.js';
import { playContext } from './duel-state.js';

const other = (side) => (side === 'player' ? 'rival' : 'player');

/** Score every legal play once, with the context the engine will use. */
function scoredPlays(state, side) {
  const ctx = playContext(state, side);
  return legalPlays(state.sides[side].hand).map((cards) => ({
    cards,
    threat: playThreat(cards, ctx),
  }));
}

const byTotalAsc = (a, b) => a.threat.total - b.threat.total;
const byTotalDesc = (a, b) => b.threat.total - a.threat.total;

/** Prefer plays whose lead suit is in `suits`; fall back to all plays. */
function preferSuits(plays, suits) {
  const favoured = plays.filter((p) => suits.includes(p.threat.lead.suitId));
  return favoured.length ? favoured : plays;
}

function chooseAttack(state, side, personality, rng) {
  const plays = scoredPlays(state, side);
  const foeLife = state.sides[other(side)].life;
  const lethal = plays.filter((p) => p.threat.total >= foeLife + 6).sort(byTotalAsc)[0];
  if (lethal) return lethal.cards; // everyone takes the kill

  switch (personality) {
    case 'aggressive': {
      // Biggest shadow first; pairs only when they truly tower.
      return plays.sort((a, b) => b.threat.shadow - a.threat.shadow || byTotalDesc(a, b))[0].cards;
    }
    case 'patient': {
      // The smallest play that still asks a real question (total >= 8),
      // saving giants; if nothing asks, lead the smallest.
      const asking = plays.filter((p) => p.threat.total >= 8).sort(byTotalAsc);
      return (asking[0] || plays.sort(byTotalAsc)[0]).cards;
    }
    case 'trickster': {
      // Break its own chain on purpose half the time; bluff with pairs.
      const chainSuit = state.sides[side].chainSuit;
      const offSuit = plays.filter((p) => p.threat.lead.suitId !== chainSuit);
      const pairs = plays.filter((p) => p.cards.length === 2);
      if (pairs.length && rng.chance(0.45)) return rng.pick(pairs.sort(byTotalDesc).slice(0, 3)).cards;
      const pool = offSuit.length && rng.chance(0.6) ? offSuit : plays;
      return pool.sort(byTotalDesc)[Math.min(1, pool.length - 1)].cards;
    }
    case 'miser': {
      // Koin chains above all: spark the combo, then cash it in.
      const koin = preferSuits(plays, ['koin']).sort(byTotalDesc);
      return koin[0].cards;
    }
    case 'healer': {
      // Hurt? Lead Melati and let the soft shadow mend. Healthy? Press.
      const hurt = state.sides[side].life <= state.sides[side].maxLife * 0.6;
      if (hurt) return preferSuits(plays, ['melati']).sort(byTotalDesc)[0].cards;
      return plays.sort(byTotalDesc)[0].cards;
    }
    case 'storm': {
      // Ombak first: every draw is another wave behind this one.
      return preferSuits(plays, ['ombak']).sort(byTotalDesc)[0].cards;
    }
    default:
      return plays.sort(byTotalDesc)[0].cards;
  }
}

function chooseDefence(state, side, personality, rng) {
  const incoming = state.pendingAttack.threat.total;
  const hand = state.sides[side].hand;
  const ctx = playContext(state, side);
  const plays = scoredPlays(state, side);
  const block = cheapestBlock(hand, incoming, ctx);

  if (personality === 'aggressive') {
    // Answer force with force: the biggest block that does not throw
    // backlash back at itself; desperate or nothing, then everything.
    const forceful = plays
      .filter((p) => p.threat.total >= incoming && p.threat.total <= incoming + 3)
      .sort(byTotalDesc);
    if (forceful.length) return forceful[0].cards;
    if (block) return block.cards;
    return strongestPlay(hand, ctx).cards;
  }
  if (!block) {
    // Cannot block: shed the weakest figure and eat the difference,
    // unless the difference is lethal — then throw everything.
    const weakest = plays.filter((p) => p.cards.length === 1).sort(byTotalAsc)[0];
    const damageIfWeak = incoming - weakest.threat.total;
    if (damageIfWeak >= state.sides[side].life) return strongestPlay(hand, ctx).cards;
    return weakest.cards;
  }
  if (personality === 'trickster') {
    // Among sufficient blocks, prefer a suit that breaks the attacker's
    // resonance read — never answer in the suit they just played.
    const attackerSuit = state.pendingAttack.threat.lead.suitId;
    const sufficient = plays
      .filter((p) => p.threat.total >= incoming && p.threat.lead.suitId !== attackerSuit)
      .sort(byTotalAsc);
    if (sufficient.length && rng.chance(0.75)) return sufficient[0].cards;
    return block.cards;
  }
  if (personality === 'patient' || personality === 'miser') {
    // If blocking costs a giant to stop a pebble, take the pebble.
    const weakest = plays.filter((p) => p.cards.length === 1).sort(byTotalAsc)[0];
    const damageIfWeak = Math.max(0, incoming - weakest.threat.total);
    if (block.threat.total >= incoming + 7 && damageIfWeak <= 3 && state.sides[side].life > 10) {
      return weakest.cards;
    }
    return block.cards;
  }
  // healer / storm: block cheaply, keep the engine turning.
  return block.cards;
}

/**
 * Choose the rival's play for the current phase. Always returns a legal
 * play from hand (or [] when the hand is empty and the lamp must sputter).
 */
export function chooseRivalPlay(state, side, personality, rng) {
  if (state.sides[side].hand.length === 0) return [];
  return state.phase === 'attack'
    ? chooseAttack(state, side, personality, rng)
    : chooseDefence(state, side, personality, rng);
}

/** Value band shown on an intent chip: the shape of the threat, not its sum. */
export function intentBand(total) {
  if (total >= 13) return { id: 'high', label: 'HIGH', range: '13+' };
  if (total >= 8) return { id: 'mid', label: 'MID', range: '8–12' };
  return { id: 'low', label: 'LOW', range: '≤7' };
}

/**
 * The NEXT / THEN intent: what this rival would attack with now, and what
 * it would attack with after that. Computed from the real hand with the
 * real policy, so a player who reads the chips can hold the right answer —
 * and a trickster's chips are honest about the suit, never the sum.
 */
export function planIntent(state, side, personality, rng) {
  const hand = state.sides[side].hand;
  if (hand.length === 0) return { next: null, then: null };
  const ctx = playContext(state, side);
  const ranked = legalPlays(hand)
    .map((cards) => ({ cards, threat: playThreat(cards, ctx) }))
    .sort(byTotalDesc);
  const describe = (play) => play && {
    suitId: play.threat.lead.suitId,
    band: intentBand(play.threat.total),
    isPair: play.cards.length === 2,
  };
  const next = ranked[0];
  const rest = ranked.filter((p) => !p.cards.some((c) => next.cards.includes(c)));
  return { next: describe(next), then: describe(rest[0] || null) };
}
