// card-pool.js — the 720-card pool of BAYANGAN.
// A card is one wayang figure (archetype) in one suit, carrying one trait and
// one foil: 15 archetypes x 4 suits x 6 traits x 2 foils = 720 distinct
// cards, generated and counted here in code — never a hand-typed list.

/**
 * The four suits. Each is told apart by colour AND shape, never text alone:
 * Keris a red dagger, Koin a gold coin, Melati a white flower, Ombak a teal
 * wave. `shadowBonus` is what the suit adds to the shadow it casts;
 * `shadowGift` is the extra thing that suit's shadow does when it lands.
 */
export const SUITS = [
  { id: 'keris', name: 'Keris', glyph: 'dagger', color: '#e63b2e', deep: '#8f1d14', shadowBonus: 3, shadowGift: 'long-shadow' },
  { id: 'koin', name: 'Koin', glyph: 'coin', color: '#f2b01e', deep: '#9a6a08', shadowBonus: 1, shadowGift: 'combo-spark' },
  { id: 'melati', name: 'Melati', glyph: 'flower', color: '#f5efe0', deep: '#7a6a45', shadowBonus: 0, shadowGift: 'heal' },
  { id: 'ombak', name: 'Ombak', glyph: 'wave', color: '#17b6a4', deep: '#0a6a5f', shadowBonus: 1, shadowGift: 'draw' },
];

export const suitById = (id) => SUITS.find((s) => s.id === id);

/**
 * Fifteen wayang archetypes. `value` is the figure's printed strength,
 * `tier` its rarity band, and the silhouette numbers (headdress tiers, nose
 * length, shoulder width, arm bend) drive the procedural puppet drawing so
 * every archetype reads as a different figure on the kelir screen.
 */
export const ARCHETYPES = [
  { id: 'cantrik', name: 'Cantrik', title: 'the apprentice', value: 1, tier: 'common', headdress: 1, nose: 0.5, shoulders: 0.7, armBend: 0.4 },
  { id: 'emban', name: 'Emban', title: 'the handmaid', value: 2, tier: 'common', headdress: 2, nose: 0.45, shoulders: 0.65, armBend: 0.7 },
  { id: 'punakawan', name: 'Punakawan', title: 'the clown-servant', value: 3, tier: 'common', headdress: 1, nose: 0.8, shoulders: 0.9, armBend: 1.1 },
  { id: 'patih', name: 'Patih', title: 'the vizier', value: 4, tier: 'common', headdress: 3, nose: 0.6, shoulders: 0.8, armBend: 0.5 },
  { id: 'senopati', name: 'Senopati', title: 'the war-leader', value: 5, tier: 'common', headdress: 2, nose: 0.55, shoulders: 1.0, armBend: 0.3 },
  { id: 'putri', name: 'Putri', title: 'the princess', value: 5, tier: 'rare', headdress: 4, nose: 0.4, shoulders: 0.6, armBend: 0.9 },
  { id: 'ksatria', name: 'Ksatria', title: 'the knight', value: 6, tier: 'rare', headdress: 3, nose: 0.5, shoulders: 0.95, armBend: 0.35 },
  { id: 'begawan', name: 'Begawan', title: 'the hermit sage', value: 6, tier: 'rare', headdress: 2, nose: 0.7, shoulders: 0.75, armBend: 0.6 },
  { id: 'raja', name: 'Raja', title: 'the king', value: 7, tier: 'rare', headdress: 5, nose: 0.5, shoulders: 1.05, armBend: 0.45 },
  { id: 'dewi', name: 'Dewi', title: 'the goddess', value: 7, tier: 'rare', headdress: 5, nose: 0.38, shoulders: 0.62, armBend: 1.0 },
  { id: 'raksasa', name: 'Raksasa', title: 'the giant', value: 8, tier: 'epic', headdress: 2, nose: 0.9, shoulders: 1.3, armBend: 0.25 },
  { id: 'resi', name: 'Resi', title: 'the seer', value: 8, tier: 'epic', headdress: 4, nose: 0.75, shoulders: 0.7, armBend: 0.8 },
  { id: 'dalang', name: 'Dalang', title: 'the puppet-master', value: 9, tier: 'epic', headdress: 3, nose: 0.55, shoulders: 0.85, armBend: 1.2 },
  { id: 'sanghyang', name: 'Sanghyang', title: 'the high god', value: 10, tier: 'legendary', headdress: 6, nose: 0.45, shoulders: 1.1, armBend: 0.5 },
  { id: 'bayangan-agung', name: 'Bayangan Agung', title: 'the great shadow', value: 10, tier: 'legendary', headdress: 6, nose: 1.0, shoulders: 1.25, armBend: 1.3 },
];

export const archetypeById = (id) => ARCHETYPES.find((a) => a.id === id);

/**
 * Six traits a figure can carry. Each bends the shadow rules in one named
 * way; shadow-rules.js is where the bending is applied.
 */
export const TRAITS = [
  { id: 'panjang', name: 'Panjang', meaning: 'long shadow: +2 shadow', shadowFlat: 2 },
  { id: 'pekat', name: 'Pekat', meaning: 'dense shadow: shadow counts double against its own suit', denseVsOwnSuit: true },
  { id: 'ringan', name: 'Ringan', meaning: 'light step: draw a card when played', drawOnPlay: 1 },
  { id: 'setia', name: 'Setia', meaning: 'loyal: +2 value beside a same-suit partner', pairBonus: 2 },
  { id: 'liar', name: 'Liar', meaning: 'wild: counts as every suit for chains', wildSuit: true },
  { id: 'teduh', name: 'Teduh', meaning: 'shaded: heal 2 when its shadow lands', healOnShadow: 2 },
];

export const traitById = (id) => TRAITS.find((t) => t.id === id);

/** Two foils: plain parchment, or prada gold-leaf that shimmers and scores. */
export const FOILS = [
  { id: 'kertas', name: 'Kertas', meaning: 'plain parchment', scoreBonus: 0 },
  { id: 'prada', name: 'Prada', meaning: 'gold leaf: +1 value, glitters', valueBonus: 1, scoreBonus: 1 },
];

export const foilById = (id) => FOILS.find((f) => f.id === id);

/** Rarity of a generated card, from archetype tier lifted by gold foil. */
export function rarityOf(archetype, foil) {
  const order = ['common', 'rare', 'epic', 'legendary'];
  const idx = Math.min(order.length - 1, order.indexOf(archetype.tier) + (foil.id === 'prada' && archetype.tier !== 'common' ? 1 : 0));
  return order[idx];
}

/**
 * Build one card object. `uid` makes every physical copy unique inside a
 * duel; the printed identity is archetype+suit+trait+foil.
 */
export function makeCard(archetypeId, suitId, traitId, foilId, uid) {
  const archetype = archetypeById(archetypeId);
  const suit = suitById(suitId);
  const trait = traitById(traitId);
  const foil = foilById(foilId);
  return {
    uid,
    archetypeId,
    suitId,
    traitId,
    foilId,
    name: `${archetype.name} ${suit.name}`,
    title: archetype.title,
    value: archetype.value + (foil.valueBonus || 0),
    rarity: rarityOf(archetype, foil),
  };
}

/** The full pool: every archetype x suit x trait x foil, counted in code. */
export function buildCardPool() {
  const pool = [];
  let uid = 0;
  for (const archetype of ARCHETYPES) {
    for (const suit of SUITS) {
      for (const trait of TRAITS) {
        for (const foil of FOILS) {
          pool.push(makeCard(archetype.id, suit.id, trait.id, foil.id, uid++));
        }
      }
    }
  }
  return pool;
}

/** Honest content counts for the title, cover footer and dossier. */
export const POOL_COUNTS = {
  archetypes: ARCHETYPES.length,
  suits: SUITS.length,
  traits: TRAITS.length,
  foils: FOILS.length,
  cards: ARCHETYPES.length * SUITS.length * TRAITS.length * FOILS.length,
};

/**
 * Deal a duel deck: `size` cards drawn from the pool with a value curve a
 * hand can actually play — mostly mid figures, a few giants, a few sparks —
 * biased toward `favoredSuits` when a rival's personality asks for it.
 * `power` (0..1) shifts the curve upward for late-campaign rivals.
 */
export function dealDeck(rng, { size = 24, favoredSuits = [], power = 0.3, uidStart = 0 } = {}) {
  const deck = [];
  let uid = uidStart;
  const weights = ARCHETYPES.map((a) => {
    const mid = 1 - Math.abs(a.value - (4.5 + power * 3)) / 9;
    return Math.max(0.12, mid * mid);
  });
  const totalWeight = weights.reduce((s, w) => s + w, 0);
  const pickArchetype = () => {
    let roll = rng.next() * totalWeight;
    for (let i = 0; i < ARCHETYPES.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return ARCHETYPES[i];
    }
    return ARCHETYPES[ARCHETYPES.length - 1];
  };
  const pickSuit = () => {
    if (favoredSuits.length && rng.chance(0.55)) return rng.pick(favoredSuits);
    return rng.pick(SUITS).id;
  };
  for (let i = 0; i < size; i++) {
    const archetype = pickArchetype();
    const trait = rng.pick(TRAITS);
    const foil = rng.chance(0.16 + power * 0.12) ? FOILS[1] : FOILS[0];
    deck.push(makeCard(archetype.id, pickSuit(), trait.id, foil.id, uid++));
  }
  return rng.shuffle(deck);
}
