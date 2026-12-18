// shadow-rules.js — the one twist of BAYANGAN, as pure arithmetic.
// Every card you play casts a shadow card beside it, and your opponent must
// beat them both. This file owns that math: what a shadow is worth, what a
// play threatens, and how a clash resolves. No DOM, no state — the duel
// engine and the self-test both call exactly these functions.

import { suitById, traitById } from './card-pool.js';

/**
 * The shadow a single card casts.
 * Base: half the figure's value, rounded up — a shadow is never nothing.
 * Then the suit speaks: Keris casts long (+3), Koin and Ombak cast +1,
 * Melati casts soft (+0 but heals). Traits bend it further: Panjang +2,
 * Pekat doubles against its own suit, and shadow resonance adds +2 when
 * your suit answers the suit your opponent played last.
 *
 * ctx: { againstSuit, resonanceSuit } — either may be null.
 */
export function shadowValue(card, ctx = {}) {
  const suit = suitById(card.suitId);
  const trait = traitById(card.traitId);
  let shadow = Math.ceil(card.value / 2) + suit.shadowBonus + (trait.shadowFlat || 0);
  if (trait.denseVsOwnSuit && ctx.againstSuit === card.suitId) shadow *= 2;
  if (ctx.resonanceSuit && (card.suitId === ctx.resonanceSuit || trait.wildSuit)) shadow += 2;
  return shadow;
}

/** Does this play continue the player's same-suit chain? Liar is wild. */
export function continuesChain(cards, chainSuit) {
  if (!chainSuit) return false;
  return cards.some((c) => c.suitId === chainSuit || traitById(c.traitId).wildSuit);
}

/**
 * What a play threatens: the figures' values, plus ONE shadow — the lead
 * figure's (the larger card casts it; a pair shares a single shadow) —
 * plus the chain bonus for same-suit streaks and Setia's loyalty bonus
 * inside a pair. Returns the full breakdown so the table can label every
 * number it shows.
 *
 * ctx: { againstSuit, resonanceSuit, chainSuit, chainLength }
 */
export function playThreat(cards, ctx = {}) {
  const lead = cards.reduce((a, b) => (b.value > a.value ? b : a), cards[0]);
  const figureValue = cards.reduce((sum, c) => sum + c.value, 0);
  const shadow = shadowValue(lead, ctx);
  const pairBonus = cards.length > 1
    ? cards.reduce((sum, c) => sum + (traitById(c.traitId).pairBonus || 0), 0)
    : 0;
  const chainBonus = continuesChain(cards, ctx.chainSuit)
    ? Math.min(ctx.chainLength || 0, 4)
    : 0;
  return {
    lead,
    figureValue,
    shadow,
    pairBonus,
    chainBonus,
    total: figureValue + shadow + pairBonus + chainBonus,
  };
}

/**
 * The gifts that fire when a play lands: Melati's soft shadow heals,
 * Ombak's shadow draws, Koin's shadow sparks the combo meter, and the
 * Ringan / Teduh traits add their own. Gifts come from the lead card's
 * suit (the shadow that actually fell) plus every played card's trait.
 */
export function giftsOnPlay(cards) {
  const lead = cards.reduce((a, b) => (b.value > a.value ? b : a), cards[0]);
  const gifts = { heal: 0, draw: 0, comboSpark: 0 };
  const gift = suitById(lead.suitId).shadowGift;
  if (gift === 'heal') gifts.heal += 2;
  if (gift === 'draw') gifts.draw += 1;
  if (gift === 'combo-spark') gifts.comboSpark += 1;
  for (const card of cards) {
    const trait = traitById(card.traitId);
    gifts.draw += trait.drawOnPlay || 0;
    gifts.heal += trait.healOnShadow || 0;
  }
  return gifts;
}

/**
 * Resolve one clash. The defender must meet or beat the attacker's total
 * (figure + shadow + bonuses) or take the difference as damage. Beating it
 * by 4 or more throws 2 backlash damage back at the attacker — overkill is
 * punished, so the cheapest sufficient defence is usually the right one.
 */
export function resolveClash(attackTotal, defenseTotal) {
  if (defenseTotal >= attackTotal) {
    return { blocked: true, damageToDefender: 0, backlashToAttacker: defenseTotal - attackTotal >= 4 ? 2 : 0 };
  }
  return { blocked: false, damageToDefender: attackTotal - defenseTotal, backlashToAttacker: 0 };
}

/**
 * Every legal play from a hand: each single card, plus each same-suit pair
 * (two figures, one shared shadow). Pairs are capped so a huge hand stays
 * readable for the AI; singles are always all there.
 */
export function legalPlays(hand) {
  const plays = hand.map((card) => [card]);
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      if (hand[i].suitId === hand[j].suitId) plays.push([hand[i], hand[j]]);
    }
  }
  return plays;
}

/**
 * The cheapest play that blocks `threat`, or null if nothing in hand can.
 * "Cheapest" counts total threat spent, preferring singles over pairs so a
 * defender does not burn two figures to stop one shadow.
 */
export function cheapestBlock(hand, threat, ctx = {}) {
  let best = null;
  for (const cards of legalPlays(hand)) {
    const t = playThreat(cards, ctx);
    if (t.total < threat) continue;
    const cost = t.total + (cards.length - 1) * 3;
    if (!best || cost < best.cost) best = { cards, threat: t, cost };
  }
  return best;
}

/** The strongest play in hand — for finishing blows and desperate defence. */
export function strongestPlay(hand, ctx = {}) {
  let best = null;
  for (const cards of legalPlays(hand)) {
    const t = playThreat(cards, ctx);
    if (!best || t.total > best.threat.total) best = { cards, threat: t };
  }
  return best;
}
