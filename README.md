# EMBERFALL — Duel of the Three Lanes

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/333666656q-alt/emberfall-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/333666656q-alt/emberfall-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original card game for the make.fun competition
[Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

**EMBERFALL** is a lane-duelling card game against the Ashen Warden. You
command ember, tide, thorn and star spirits across three lanes: spend
growing energy to summon creatures and cast spells, then end your turn and
watch every creature strike the foe across its lane — or the enemy hero
when the lane stands open. Guard, Pierce, Swift and Drain abilities, a
24-card deck, three AI difficulties, synthesized sound, full keyboard play,
and a scored victory or defeat screen. No libraries, no image assets, no
network requests: the whole game is the static `game/` folder and plays
offline in any desktop browser.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
npx serve game        # or any static file server
```

Keys: **1–6** pick a card, **Q W E** choose a lane, **Space** ends the
turn, **M** mutes sound. Mouse works everywhere too.

## How a duel works

- Both heroes start at 24 ♥ (the Warden's health scales with difficulty).
- Energy ◆ refills each turn and grows by 1, up to 8. Cards cost energy.
- One creature per lane per side. Combat resolves lane by lane when you
  end your turn; Swift creatures strike first, Guard creatures take 1 less
  damage, Pierce sends leftover damage to the hero, Drain heals its owner.
- Spells burn, buff, heal and draw. Empty decks cause fatigue damage.
- Score rewards hero damage, summons, spells, remaining health and a fast
  victory.

## Layout

- `game/index.html` — title, battle and end screens
- `game/style.css` — ember-dark table and CSS card art
- `game/src/cards.js` — the original 26-card pool and deck builder
- `game/src/engine.js` — pure duel rules (state, combat, scoring)
- `game/src/ai.js` — the Ashen Warden's heuristic brain
- `game/src/render.js` — DOM rendering of cards, lanes, hands and HUD
- `game/src/audio.js` — WebAudio-synthesized sound effects
- `game/src/main.js` — input, turn flow, animation, screenshot staging
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes
  `dossier.json` with the vendored make.fun library)
- `screenshots/` — title, mid-duel table, victory and defeat screens

## Run the entry program

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
