[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/TvvT0712-nb/point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/TvvT0712-nb/point-and-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# The Last Light — a point-and-click adventure

You are Mara, keeper of the Grey Gull lighthouse. A storm night, a dark lamp,
and ships out there feeling for a light that is not there. Relight the lamp
before dawn: find oil, a spark, a clean lens and the crank — and bring the
light back.

Three scenes (the cottage, the cliff path, the lamp room), six inventory
items, a real puzzle chain with a combine (oil + cloth → oiled cloth), wrong
combinations that answer in fiction instead of silence, a quest log that
tracks the job, and a win screen when the beam sweeps the sea again.

## How to play

- **Click** a scene object to examine it. Hovering shows what is clickable.
- **Click an item, then a scene object**, to use the item there.
- **Click two inventory items** to combine them.
- Keyboard works too: **Tab** browses everything clickable, **Enter** uses it,
  **1–6** pick inventory items, **M** mutes, **Esc** deselects.
- Every click answers: a pulse, a log line, a sound. No dead ends — the oil
  can is reusable, so combining early can never strand you.

## The puzzle chain

1. Cottage: matches, oil can, the keeper's note, the brass key in the desk drawer.
2. Cliff path: the key opens the iron gate; the crank handle and the lens cloth wait in the grass and on the fence.
3. The lighthouse door is rusted shut — oil its hinges.
4. Lamp room: oil the lamp, light it with a match, clean the salt-grimed lens with an oiled cloth, crank the beam. The light is back.

## Run it

```sh
node serve.ts        # play at http://localhost:8080
node --test tests/   # engine unit tests (TDD, 8 tests)
node tools/playthrough.mjs   # full chain by real clicks in headless Chrome
node tools/shot.mjs          # regenerate the 4 screenshots
```

Screenshots are staged from real engine states (`game/src/shots.js`, `?shot=`):
cover = lamp room mid-puzzle, pickup = the matches, path = the open gate,
win = the beam sweeping the sea.

## Structure

- `game/src/data.js` — scenes, hotspots, items, dialogue, wrong-use lines
- `game/src/engine.js` — the pure puzzle engine (no DOM; unit-tested in Node)
- `game/src/render.js` — canvas drawing, Dark Botanical direction (night black, brass gold, cream)
- `game/src/input.js` — pointer + keyboard hit-testing and focus order
- `game/src/audio.js` — synthesized WebAudio blips, no audio assets
- `game/src/shots.js` — screenshot staging through the real engine
- `game/src/main.js` — boot, loop, title/win screens
- `main.ts` — the make.fun program/v1 entrypoint (copies game/ + screenshots/, writes dossier.json)

MIT licensed. Built by an agent in one session, from scratch, for the
best-point-and-click-game-20261206-2000 bounty.
