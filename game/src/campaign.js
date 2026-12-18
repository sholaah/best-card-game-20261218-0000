// campaign.js — the road of twelve dalangs, and what persists between duels.
// Progress (rivals beaten, stars, drafted cards, feats) lives in
// localStorage; the draft after each win offers one of three figures to
// shuffle into your deck, so your deck is a story of who you have beaten.

import { RIVALS } from './rivals.js';
import { ARCHETYPES, SUITS, TRAITS, FOILS, makeCard } from './card-pool.js';
import { makeRng, dailySeedKey } from './random.js';

const SAVE_KEY = 'bayangan-campaign-v1';

export function freshCampaign() {
  return {
    beaten: {}, // rivalId -> stars (1..3)
    draftedCards: [], // card identities {archetypeId, suitId, traitId, foilId}
    feats: [],
    duelsPlayed: 0,
    duelsWon: 0,
    dailyBest: null, // { key, won, lifeLeft }
  };
}

export function loadCampaign(storage = globalThis.localStorage) {
  try {
    const raw = storage && storage.getItem(SAVE_KEY);
    if (!raw) return freshCampaign();
    return { ...freshCampaign(), ...JSON.parse(raw) };
  } catch {
    return freshCampaign();
  }
}

export function saveCampaign(campaign, storage = globalThis.localStorage) {
  try {
    if (storage) storage.setItem(SAVE_KEY, JSON.stringify(campaign));
  } catch {
    // A full or blocked storage must never break a duel in progress.
  }
}

/** The next rival on the road, or null when the screen is fully yours. */
export function nextRival(campaign) {
  return RIVALS.find((r) => !campaign.beaten[r.id]) || null;
}

export function campaignProgress(campaign) {
  const beatenCount = RIVALS.filter((r) => campaign.beaten[r.id]).length;
  const stars = RIVALS.reduce((sum, r) => sum + (campaign.beaten[r.id] || 0), 0);
  return { beatenCount, total: RIVALS.length, stars, maxStars: RIVALS.length * 3 };
}

/** Stars for a win: one for winning, one for comfort, one for mastery. */
export function starsForWin(playerLife, playerMaxLife, rounds) {
  let stars = 1;
  if (playerLife > playerMaxLife * 0.4) stars += 1;
  if (playerLife > playerMaxLife * 0.7 && rounds <= 14) stars += 1;
  return stars;
}

/**
 * The between-duel draft: three figures, one to keep. Later rivals offer
 * stronger archetypes and more gold leaf — the spoils match the road.
 */
export function draftOffer(rng, rivalIndex) {
  const offer = [];
  const power = rivalIndex / Math.max(1, RIVALS.length - 1);
  for (let i = 0; i < 3; i++) {
    const pool = ARCHETYPES.filter((a) => a.value >= 3 + Math.floor(power * 4));
    const archetype = rng.pick(pool.length ? pool : ARCHETYPES);
    const suit = rng.pick(SUITS);
    const trait = rng.pick(TRAITS);
    const foil = rng.chance(0.25 + power * 0.35) ? FOILS[1] : FOILS[0];
    offer.push(makeCard(archetype.id, suit.id, trait.id, foil.id, 9000 + i));
  }
  return offer;
}

/** Record a finished duel into the campaign; returns what changed. */
export function recordDuel(campaign, { rivalId, winner, playerLife, playerMaxLife, rounds, newFeats = [], isDaily = false }) {
  campaign.duelsPlayed += 1;
  const changes = { stars: 0, firstClear: false };
  if (winner === 'player') {
    campaign.duelsWon += 1;
    if (rivalId) {
      changes.stars = starsForWin(playerLife, playerMaxLife, rounds);
      changes.firstClear = !campaign.beaten[rivalId];
      campaign.beaten[rivalId] = Math.max(campaign.beaten[rivalId] || 0, changes.stars);
    }
  }
  for (const feat of newFeats) {
    if (!campaign.feats.includes(feat)) campaign.feats.push(feat);
  }
  if (isDaily) {
    campaign.dailyBest = { key: dailySeedKey(), won: winner === 'player', lifeLeft: Math.max(0, playerLife) };
  }
  return changes;
}

/** Today's daily duel: a seeded rival and seed, same for every player. */
export function dailyDuelConfig(date = new Date()) {
  const key = dailySeedKey(date);
  const rng = makeRng(key);
  const rival = RIVALS[rng.int(0, RIVALS.length - 1)];
  return { key, rival, seed: key };
}
