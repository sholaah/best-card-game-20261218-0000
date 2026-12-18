// feats.js — seventeen feats a dalang can earn across the campaign.
// Each feat is a named, checkable moment in a duel (a shadow of 10+, a
// backlash kill, a five-chain) rather than a grind counter, so the win
// screen can celebrate something specific the player actually did.

export const FEATS = [
  { id: 'first-shadow', name: 'First Shadow', how: 'Play your first card' },
  { id: 'long-shadow', name: 'Long Shadow', how: 'Cast a shadow worth 8 or more' },
  { id: 'eclipse', name: 'Eclipse', how: 'Cast a shadow worth 11 or more' },
  { id: 'perfect-block', name: 'Exact Answer', how: 'Block with a margin of exactly 0' },
  { id: 'backlash', name: 'Thrown Back', how: 'Deal backlash damage' },
  { id: 'backlash-kill', name: 'Hoist', how: 'Win a duel by backlash' },
  { id: 'pair-play', name: 'Two Figures, One Shadow', how: 'Play a same-suit pair' },
  { id: 'chain-3', name: 'Chain of Three', how: 'Reach a same-suit chain of 3' },
  { id: 'chain-5', name: 'Unbroken Chain', how: 'Reach a same-suit chain of 5' },
  { id: 'resonance', name: 'Resonance', how: 'Answer a suit with its own suit' },
  { id: 'jasmine-mend', name: 'Jasmine Mend', how: 'Heal 6 or more in one duel' },
  { id: 'gold-leaf', name: 'Gold Leaf', how: 'Play a prada-foil card' },
  { id: 'giant-felled', name: 'Giant Felled', how: 'Beat Boma the Giant' },
  { id: 'trickster-read', name: 'Read the Trickster', how: 'Beat Sang Penipu' },
  { id: 'lamp-keeper', name: 'Lamp Keeper', how: 'Win a duel above half life' },
  { id: 'last-breath', name: 'Last Breath', how: 'Win a duel at 3 life or less' },
  { id: 'dalang-agung', name: 'Behind the Screen', how: 'Beat the Dalang Agung' },
];

export const featById = (id) => FEATS.find((f) => f.id === id);

/**
 * Watch a duel's event stream for feat moments. Feed every event batch
 * from applyPlay plus the final state; returns newly earned feat ids.
 * `context` carries what events alone cannot say (who the rival was).
 */
export function featsFromEvents(events, state, context = {}) {
  const earned = new Set();
  const stats = state.stats.player;
  for (const event of events) {
    if (event.type === 'play' && event.side === 'player') {
      earned.add('first-shadow');
      if (event.threat.shadow >= 8) earned.add('long-shadow');
      if (event.threat.shadow >= 11) earned.add('eclipse');
      if (event.cards.length === 2) earned.add('pair-play');
      if (event.cards.some((c) => c.foilId === 'prada')) earned.add('gold-leaf');
      if (event.threat.chainBonus > 0 && state.sides.player.chainLength >= 3) earned.add('chain-3');
      if (state.sides.player.chainLength >= 5) earned.add('chain-5');
    }
    if (event.type === 'blocked' && event.side === 'player' && event.margin === 0) {
      earned.add('perfect-block');
    }
    if (event.type === 'backlash' && event.side === 'rival') earned.add('backlash');
  }
  if (stats.heals >= 6) earned.add('jasmine-mend');
  if (state.winner === 'player') {
    if (state.sides.player.life > state.sides.player.maxLife / 2) earned.add('lamp-keeper');
    if (state.sides.player.life <= 3) earned.add('last-breath');
    if (context.rivalId === 'raksasa-boma') earned.add('giant-felled');
    if (context.rivalId === 'sang-penipu') earned.add('trickster-read');
    if (context.rivalId === 'dalang-agung') earned.add('dalang-agung');
    if (context.wonByBacklash) earned.add('backlash-kill');
  }
  return [...earned];
}
