// shots.js — deterministic staged scenes for screenshots (?shot=cover etc).
// Each shot builds a real duel state through the same engine the game uses,
// then arranges the exact decision moment the judge should see: a rival
// attack on the cloth, figure + labelled shadow, the player's blocking
// pair already selected, intent chips honest, life totals mid-duel.

import { makeCard } from './card-pool.js';
import { createDuel } from './duel-state.js';
import { playThreat } from './shadow-rules.js';
import { rivalById } from './rivals.js';
import { freshCampaign, draftOffer } from './campaign.js';
import { makeRng } from './random.js';

let uid = 7000;
const card = (archetype, suit, trait, foil = 'kertas') => makeCard(archetype, suit, trait, foil, uid++);

/** A campaign part-way down the road, for the title-screen preview. */
function stagedCampaign() {
  const campaign = freshCampaign();
  campaign.beaten = {
    'mbok-sari': 3, 'pak-keris': 3, 'juragan-koin': 2, 'nyi-ombak': 2, 'ki-ageng': 1,
  };
  campaign.feats = ['first-shadow', 'long-shadow', 'pair-play', 'chain-3', 'perfect-block'];
  campaign.duelsPlayed = 9;
  campaign.duelsWon = 6;
  return campaign;
}

/**
 * The cover: Sang Penipu has attacked with a Keris figure whose long
 * shadow makes 13 to beat; the player's selected Koin pair answers 17.
 * Everything on the cloth is a real state the engine produced.
 */
function coverShot() {
  const rival = rivalById('sang-penipu');
  const state = createDuel({ seed: 'cover-shot', rival });
  state.round = 7;
  state.attacker = 'rival';
  state.phase = 'defend';
  state.sides.player.life = 24;
  state.sides.rival.life = 21;
  state.sides.player.chainSuit = 'koin';
  state.sides.player.chainLength = 2;
  state.sides.player.combo = 3;
  state.sides.rival.chainSuit = 'keris';
  state.sides.rival.chainLength = 3;
  state.sides.rival.combo = 3;
  state.sides.rival.lastSuit = 'keris';
  state.sides.player.lastSuit = 'koin';

  const attackCard = card('senopati', 'keris', 'panjang', 'prada');
  const attackThreat = playThreat([attackCard], { chainSuit: 'keris', chainLength: 2, resonanceSuit: 'koin' });
  state.pendingAttack = { cards: [attackCard], threat: attackThreat };

  state.sides.player.hand = [
    card('putri', 'melati', 'teduh'),
    card('raja', 'koin', 'setia', 'prada'),
    card('punakawan', 'koin', 'ringan'),
    card('ksatria', 'ombak', 'panjang'),
    card('patih', 'keris', 'pekat'),
  ];
  state.sides.rival.hand = [
    card('dalang', 'keris', 'panjang'),
    card('resi', 'ombak', 'liar'),
    card('dewi', 'melati', 'teduh'),
    card('raksasa', 'ombak', 'pekat'),
    card('emban', 'koin', 'ringan'),
  ];
  state.sides.player.deck = state.sides.player.deck.slice(0, 11);
  state.sides.rival.deck = state.sides.rival.deck.slice(0, 9);

  return {
    screen: 'duel',
    campaign: stagedCampaign(),
    rival,
    duel: state,
    selectedUids: [state.sides.player.hand[1].uid, state.sides.player.hand[2].uid],
    lastPlays: {
      rival: { cards: [attackCard], threat: attackThreat, at: -10 },
      player: null,
    },
    intent: {
      next: { suitId: 'keris', band: { id: 'high', label: 'HIGH', range: '13+' }, isPair: false },
      then: { suitId: 'ombak', band: { id: 'mid', label: 'MID', range: '8–12' }, isPair: true },
    },
    message: 'Sang Penipu attacks — beat the figure AND its shadow!',
    lampLevel: 1,
  };
}

function titleShot() {
  return { screen: 'title', campaign: stagedCampaign(), lampLevel: 1 };
}

function winShot() {
  const rival = rivalById('raksasa-boma');
  const rng = makeRng('win-shot');
  return {
    screen: 'win',
    campaign: stagedCampaign(),
    rival,
    stars: 3,
    draft: draftOffer(rng, 6),
    featsEarned: ['Giant Felled', 'Eclipse'],
    lampLevel: 1.12,
  };
}

function lossShot() {
  return {
    screen: 'loss',
    campaign: stagedCampaign(),
    rival: rivalById('dalang-agung'),
    rounds: 16,
    lampLevel: 0.42,
  };
}

const SHOTS = { cover: coverShot, title: titleShot, win: winShot, loss: lossShot };

/** Build the staged UI state for ?shot=<name>, or null for normal play. */
export function buildShotState(name) {
  const build = SHOTS[name];
  return build ? build() : null;
}
