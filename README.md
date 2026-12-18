# BAYANGAN — every card you play casts a shadow card, and your opponent must beat them both

![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/sholaah/best-card-game-20261218-0000/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/sholaah/best-card-game-20261218-0000/reward.svg)

A wayang kulit shadow-duel card game for the browser, built for
[make.fun](https://make.fun/c/best-card-game-20261218-0000).

You are a young dalang dueling twelve rival dalangs across a backlit kelir
screen. Every figure you play casts a **shadow card** beside it — Keris
casts long, Melati casts soft and heals, Ombak draws, Koin sparks your
combo — and your opponent must beat figure + shadow combined, or take the
difference. Play same-suit pairs that share one shadow, build chains,
answer a suit with its own suit for shadow resonance, and read the rival's
NEXT / THEN intent chips to hold the right answer before it lands.

**720 cards** (15 archetypes × 4 suits × 6 traits × 2 foils, generated and
counted in code) · **12 rival dalangs** with distinct decks and readable AI
personalities · **17 feats** · between-duel card draft · daily-seed duel ·
zen mode · original WebAudio gamelan, no files, no network.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Click cards to select (a second card must share the suit to form a pair),
Enter or the ANSWER / ATTACK button to play. Keys 1–7 select, Esc clears,
M mutes. Add `?seed=<anything>` for a reproducible duel.

## Verify

```sh
node test/duel-sim.mjs   # 1,200 headless AI-vs-AI duels + shadow-math checks
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # dossier build
```

## Structure

- `game/src/card-pool.js` — the 720-card pool, suits, traits, foils
- `game/src/shadow-rules.js` — shadow math, clash resolution, legal plays
- `game/src/duel-state.js` — the pure duel engine (no DOM)
- `game/src/rival-ai.js` — readable rival personalities + honest intent
- `game/src/rivals.js` — the twelve dalangs
- `game/src/campaign.js` — road progress, draft, daily duel, persistence
- `game/src/card-renderer.js` / `table-renderer.js` / `hud.js` / `screens.js` — the kelir stage
- `game/src/audio-synth.js` — synthesized gamelan, kendang and gong
- `game/src/main.js` — screen flow, animation, input wiring
