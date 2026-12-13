# Emberfall — Climb of the Ashen Spire

![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yiyirosilah0/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yiyirosilah0/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)

A roguelike deckbuilder for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600).

You are the Ember Warden, climbing a burning spire room by room. Three acts,
each a branching map of fights, elites, rests, shops, mysteries and treasure,
each ending in a boss — and the Pyrelord waits at the crown.

## How it plays

- **Turn-based card combat.** Draw 5 cards a turn, spend 3 Energy, click a
  card then its target (or use keys 1-9 and Enter to end the turn).
- **Telegraphed intents.** Every foe shows exactly what it will do next —
  damage, Block, Might, Poison, Exposed, Weak — so every turn is a puzzle.
- **A deck that grows.** Draft 1 of 3 cards after fights, upgrade at rests,
  remove cards at shops, and keep it lean: 40+ original cards across attacks,
  skills and powers, all upgradeable.
- **Relics and potions.** 14 passive relics from elites and bosses, 6
  one-use draughts on your belt.
- **Status warfare.** Poison ticks through Block, Exposed takes +50% damage,
  Weak deals -25%, Might adds to every hit, plus thorns, plated armor,
  regeneration and toxic builds.
- **A full run.** Score, run stats, victory and defeat screens, synthesized
  WebAudio sound with an ember-crackle drone, and a seeded RNG so every climb
  is reproducible.

## Run it

Static files, no build step, no network:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand the entry in (needs the vendored make.fun library in `vendor/`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; `game/src/` holds the engine (`state.js`),
  content (`data.js`), renderer (`render.js`), sound (`audio.js`), seeded
  RNG (`rng.js`) and input/boot (`main.js`).
- `screenshots/` — combat, map, reward and boss scenes, reproducible via
  `?shot=combat|map|reward|boss&seed=7` (see `shots.json`).
- `main.ts` — copies `game/` and `screenshots/` to the output and writes the
  dossier. `serve.ts` — local preview server.

MIT licensed. All names, art, sounds and code are original to this entry.

## Controls

| Input | Action |
| --- | --- |
| Click card, click target | Play a card (click again for cards with no target) |
| Keys 1-9 | Select a card in hand |
| Enter / Space | End turn |
| D | View deck |
| M | Mute |
| Esc / right-click | Deselect / close |
