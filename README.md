# makefun-four-banners

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/thelxy535/makefun-four-banners/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/thelxy535/makefun-four-banners/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Four Banners: Emberfall Duel** — an original card battler against Keeper Vess,
gatekeeper of Emberfall. Raise creatures of Flame, Tide, Grove and Gale, spend
your growing ember, break through her Guards, and bring her 30 health to
nothing before she does the same to you. Every card, creature portrait, sound
and name is drawn or synthesised in code: no image files, no fonts, no network.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Or open `game/index.html` through any static file server. The hand-in program
is `main.ts` (Node 22): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## How to play

- 🔥 **Ember** is your mana: it refills and grows by 1 each turn (max 10). The
  gem on a card is its cost; the badges are ⚔ attack and ♥ health.
- 🃏 Click a glowing card in your hand (or press its number key) to play it.
  Creatures stand on your side of the table, up to five.
- ⚔ Click a green-ringed creature, then a glowing target. Creatures fight back.
- 🛡 **Guard** must be attacked first · ⚡ **Swift** attacks the turn it arrives ·
  ♥ **Drain** heals your hero · ✦ **Ward** ignores the first damage taken.
- ✨ Spells: Ember Bolt, Kindled Rally, Second Dawn, Deep Insight, Banner
  Tempest and The Unmaking — click the spell, then its glowing target.
- 🧠 Keeper Vess trades up, holds removal for your best creature, heals when
  hurt and hunts for lethal. Three difficulties: Squire, Keeper, Warlord.
- ⌨ Keys: `1–8` hand · `←→` + `Enter` choose · `Space` end turn · `Esc` cancel ·
  `H` help · `M` mute · `N` new duel.

## Layout

- `game/index.html` + `game/src/` — the game: `cards.js` (the 22-card pool and
  deck recipes), `art.js` (all SVG portraits and scenery), `audio.js`
  (WebAudio synthesis), `engine.js` (rules), `ai.js` (the Keeper's brain),
  `render.js` (the table), `main.js` (input, turn flow, endings), `style.css`.
- `main.ts` — hand-in; `vendor/makefun-game.ts` — the kit library, unchanged.
- `screenshots/` — the table mid-duel, the title screen, victory and defeat.
- Screenshot states are deterministic: `?shot=table|title|win|loss`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
