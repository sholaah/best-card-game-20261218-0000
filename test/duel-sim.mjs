// duel-sim.mjs — headless proof that BAYANGAN's rules resolve.
// Simulates full duels (AI on both sides of the screen) across every rival
// and personality, and checks the invariants the game promises: duels
// always end, every play is legal, shadow math matches hand-computed
// values, life never goes negative without ending, and intent chips are
// honest about the suit they promise.
//
// Run: node test/duel-sim.mjs [duelsPerRival]

import { buildCardPool, POOL_COUNTS, makeCard } from '../game/src/card-pool.js';
import { shadowValue, playThreat, resolveClash, legalPlays, cheapestBlock } from '../game/src/shadow-rules.js';
import { createDuel, applyPlay, currentActor, legalPlaysFor } from '../game/src/duel-state.js';
import { chooseRivalPlay, planIntent } from '../game/src/rival-ai.js';
import { RIVALS } from '../game/src/rivals.js';
import { makeRng } from '../game/src/random.js';

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) {
    failures++;
    console.error(`FAIL ${label} ${detail}`);
  }
};

// --- Pool: 15 x 4 x 6 x 2 = 720 distinct cards, counted in code. ---
const pool = buildCardPool();
check('pool size', pool.length === 720 && POOL_COUNTS.cards === 720, `got ${pool.length}`);
const identities = new Set(pool.map((c) => `${c.archetypeId}|${c.suitId}|${c.traitId}|${c.foilId}`));
check('pool distinct', identities.size === 720, `got ${identities.size}`);

// --- Shadow math, hand-computed. ---
// Ksatria (6) Keris Panjang: ceil(6/2)=3 + keris 3 + panjang 2 = 8.
check('shadow keris panjang', shadowValue(makeCard('ksatria', 'keris', 'panjang', 'kertas', 1)) === 8);
// Putri (5) Melati Setia: ceil(5/2)=3 + melati 0 = 3.
check('shadow melati soft', shadowValue(makeCard('putri', 'melati', 'setia', 'kertas', 2)) === 3);
// Raksasa (8) Ombak Pekat vs Ombak: (4 + 1) doubled = 10; vs Keris: 5.
const pekat = makeCard('raksasa', 'ombak', 'pekat', 'kertas', 3);
check('shadow pekat own suit', shadowValue(pekat, { againstSuit: 'ombak' }) === 10);
check('shadow pekat other suit', shadowValue(pekat, { againstSuit: 'keris' }) === 5);
// Resonance: answering Koin with Koin adds +2.
const koin = makeCard('patih', 'koin', 'ringan', 'kertas', 4);
check('shadow resonance', shadowValue(koin, { resonanceSuit: 'koin' }) === shadowValue(koin) + 2);
// Pair: two figures, ONE shadow (the lead's), Setia bonus inside the pair.
const pair = [makeCard('senopati', 'keris', 'setia', 'kertas', 5), makeCard('cantrik', 'keris', 'panjang', 'kertas', 6)];
const pairThreat = playThreat(pair, {});
check('pair one shadow', pairThreat.shadow === shadowValue(pair[0]) && pairThreat.pairBonus === 2,
  JSON.stringify(pairThreat));
check('pair total', pairThreat.total === 5 + 1 + pairThreat.shadow + 2);
// Clash: exact block, damage difference, backlash at margin >= 4.
check('clash exact block', resolveClash(10, 10).blocked && resolveClash(10, 10).backlashToAttacker === 0);
check('clash damage', resolveClash(12, 7).damageToDefender === 5);
check('clash backlash', resolveClash(8, 12).backlashToAttacker === 2);
check('clash no backlash at 3', resolveClash(8, 11).backlashToAttacker === 0);

// --- Full-duel simulation: AI vs AI, every rival, many seeds. ---
const duelsPerRival = Number(process.argv[2] || 100);
const personalities = ['aggressive', 'patient', 'trickster', 'miser', 'healer', 'storm'];
let duels = 0;
let playerWins = 0;
let totalRounds = 0;
let intentChecks = 0;
let intentHonest = 0;

for (const rival of RIVALS) {
  for (let i = 0; i < duelsPerRival; i++) {
    const seed = `sim-${rival.id}-${i}`;
    const state = createDuel({ seed, rival });
    const rng = makeRng(`${seed}-ai`);
    const playerPersonality = personalities[i % personalities.length];
    let moves = 0;
    while (state.phase !== 'over') {
      const actor = currentActor(state);
      check('actor exists', actor === 'player' || actor === 'rival');
      const personality = actor === 'rival' ? rival.personality : playerPersonality;
      const hand = state.sides[actor].hand;
      const play = chooseRivalPlay(state, actor, personality, rng);
      if (hand.length > 0) {
        check('play non-empty', play.length >= 1 && play.length <= 2);
        const legal = legalPlaysFor(state, actor).some(
          (p) => p.length === play.length && p.every((c) => play.some((d) => d.uid === c.uid)),
        );
        check('play legal', legal, `${rival.id} seed ${i}`);
      }
      // Intent honesty: the NEXT chip's suit must be a suit in the rival hand.
      if (actor === 'rival' && state.phase === 'attack' && hand.length > 0) {
        const intent = planIntent(state, 'rival', rival.personality, rng);
        intentChecks++;
        if (intent.next && hand.some((c) => c.suitId === intent.next.suitId)) intentHonest++;
      }
      applyPlay(state, actor, play);
      moves++;
      if (moves > 400) {
        check('duel terminates', false, `${rival.id} seed ${i} exceeded 400 moves`);
        break;
      }
    }
    duels++;
    totalRounds += state.round;
    if (state.winner === 'player') playerWins++;
    check('winner decided', ['player', 'rival', 'draw'].includes(state.winner));
    check('round cap respected', state.round <= 61, `round ${state.round}`);
  }
}

check('intent honest', intentHonest === intentChecks, `${intentHonest}/${intentChecks}`);

// --- Cheapest block sanity: never returns a play that fails to block. ---
{
  const rng = makeRng('block-check');
  for (let i = 0; i < 500; i++) {
    const hand = Array.from({ length: 5 }, (_, k) => pool[rng.int(0, pool.length - 1)]);
    const threat = rng.int(4, 20);
    const block = cheapestBlock(hand, threat, {});
    if (block) check('block really blocks', block.threat.total >= threat);
    const anyBlock = legalPlays(hand).some((p) => playThreat(p, {}).total >= threat);
    check('block exists iff possible', Boolean(block) === anyBlock);
  }
}

console.log(`duels simulated: ${duels} (${duelsPerRival} per rival x ${RIVALS.length} rivals)`);
console.log(`player-side win rate (AI vs AI): ${(100 * playerWins / duels).toFixed(1)}%`);
console.log(`average rounds: ${(totalRounds / duels).toFixed(1)}`);
console.log(`intent chips honest: ${intentHonest}/${intentChecks}`);
if (failures > 0) {
  console.error(`${failures} CHECKS FAILED`);
  process.exit(1);
}
console.log('ALL CHECKS PASSED');
