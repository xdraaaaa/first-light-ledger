# first-light-ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/xdraaaaa/first-light-ledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/xdraaaaa/first-light-ledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**First Light Ledger** — you keep a small dock on a quiet lake, one day at a
time. Cast at dawn with a timing meter and a sweet-spot band, watch the
bobber and the fish shadows circling under it, set the hook inside the bite
window, then reel against a tension meter that punishes greed: hold too long
in the red and the line snaps, give too much slack and the fish shakes free.
Landed fish splash into a counted creel with a catch card — species, weight,
length, dock price, a stamp when the species is new. At dusk (or any time with
**L**) the ledger opens: every catch ruled in rows with weights and prices,
the day total, the twelve-species journal, and the dock shop where coins buy
a better rod, stronger line, richer bait, and deeper water — Reed Shallows,
Old Pier, Deep Channel, Misty Inlet. Weather crosses the lake, the sun rides
the day clock, and progress persists between visits.

- **Hold Space / mouse** — charge the cast, release in the sweet spot;
  tap on the bite ring to set the hook; hold to reel, release to give line
- **A / D or mouse** — aim along the water · **1–4** switch unlocked spot
- **L** ledger & shop · **P / Esc** pause · **M** sound · **F** fullscreen
- Touch: tap-hold to cast and reel

Everything is generated in code: the lake, dock, fisherman, and all twelve
species drawn on canvas; every sound synthesized with WebAudio. No libraries,
no assets, no network requests.

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 — or open `game/index.html` in desktop
Chrome. Add `?seed=42` for a reproducible lake, or
`?shot=cover|cast|catch|ledger` to stage the four screenshot states. The entry program is `main.ts` (Node 22, standard library only): it
copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.

## Files

- `game/index.html` + `game/styles.css` — page, rail, ledger, catch card
- `game/js/main.js` — boot, frame loop, modes, screenshot staging
- `game/js/state.js` — day/run state, seeded random, clock, persistence
- `game/js/fish.js` — twelve species: tables, fight patterns, drawing
- `game/js/cast.js` — cast charge, bite window, tension fight, particles
- `game/js/render.js` — the canvas lake: sky, water, dock, line, bobber
- `game/js/hud.js` — coins, creel, day value, cast/tension meter, hints
- `game/js/ledger.js` — ruled catch rows, journal, dock shop, spot unlocks
- `game/js/input.js` — keyboard, mouse, touch intent
- `game/js/audio.js` — WebAudio whoosh, splash, reel clicks, coin ticks
- `game/js/spots.js` — four waters, weather, gear ladders
- `screenshots/` — four real renders: mid-fight cover, bite ring, catch
  card with new-species stamp, and the ledger/shop page
- `vendor/makefun-game.ts` — copied from the kit unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=bvnzfcrt&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
