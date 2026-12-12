# Cinder Sigil — a roguelike deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/NathaniaQuentin/cinder-sigil-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/NathaniaQuentin/cinder-sigil-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

You are the Lantern Keeper. The observatory is burning, its cinder spirits
have learned to read the star charts, and **Vesper, the Last Flame** waits
on the fifteenth floor wearing the shape of the keeper she consumed. Climb
the tower, seal the spirits with sigil cards, and put her out.

## What's in the game

- **36 cards** — attacks, skills and powers across four rarities, every one
  with a stronger upgraded (+) version. Plans combine: stack **Burn** and
  detonate it, mark spirits with **Sigil** so every hit lands harder, build
  Block and slam with it, exhaust synergies, draw/energy engines.
- **15-floor branching map** — combat, elite, event, rest, shop and treasure
  rooms; you choose the road, every road ends at the boss.
- **16 original spirits** — 12 ordinary enemies with distinct intent
  patterns, **3 elites** guarding relics, and a **two-phase final boss**.
  Every enemy shows its intent (attack, defend, buff, debuff, summon)
  before it acts.
- **12 relics** with passive rules, **5 potions**, card-reward drafts
  (choose 1 of 3, or skip), rest sites (heal or upgrade), a shop (cards,
  relics, potions, card removal) and 6 priced-gamble events.
- Seeded runs (`?seed=anything`), floating damage numbers, synthesised
  WebAudio sound with mute, full keyboard play, victory/defeat run stats.

## How to play

Open `game/index.html` in desktop Chrome (any static server works too;
the game makes no network requests and loads only its own files).

- **Map:** click a glowing room to enter it.
- **Combat:** you have 3 Energy and draw 5 cards a turn. Click a card
  (or press **1–7**), then click the enemy it targets. The bubble above
  each spirit is its intent for the coming enemy turn. **E** or the
  End Turn button ends your turn; Block absorbs damage and fades at the
  start of your next turn.
- **Between fights:** draft a card or skip, spend gold, rest, upgrade —
  then climb. Defeat Vesper on floor 15 to win the run.

## Layout

- `game/index.html` + `game/styles.css` — page and ember-and-ink theme
- `game/src/cards.js` — the 36-card catalogue and draft pool
- `game/src/enemies.js` — spirit roster, intent patterns, encounters
- `game/src/relics.js` — relics, potions, events
- `game/src/map.js` — seeded RNG and the 15-floor branching tower
- `game/src/combat.js` — the turn engine (damage funnels, statuses, powers)
- `game/src/render.js` — DOM rendering, card faces, SVG spirit art
- `game/src/audio.js` — synthesised sound effects, no audio files
- `game/src/main.js` — run state machine, rooms, input, screenshot states
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`

Run the hand-in locally with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Screenshots

`screenshots/1-cover.jpg` mid-combat on floor 8 (hand, Energy, intents,
road to the boss), `2-map.jpg` the branching tower, `3-reward.jpg` an
elite card draft, `4-boss.jpg` Vesper's second phase. Each is a real
render of the game's own `?shot=` showcase states.

## License

MIT — see `LICENSE`.
