# The Last Light — Oil + Flint = Light Before the Storm

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Azazil1666/the-last-light-point-click/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Azazil1666/the-last-light-point-click/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

A complete, original point-and-click adventure for the
[make.fun "Make the best point and click game" bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000).
It plays offline in a desktop browser from its own static files — no network
request, keyboard and mouse.

## The game

Mira keeps the lighthouse on a cliff where the storm is coming. The great lamp
is dark, three ships are fighting the swell, and the storm arrives in five
minutes. Take the brass oil can, take the flint striker, pour the oil, strike
the spark — then guide each ship home by clicking it as it crosses the window
while the lamp burns. Pip the cat watches from the sill and remembers
everything you do; ask him when you are stuck.

- **One scene, one goal, counted:** light the lamp (3 steps) before the storm
  clock runs out, then guide 3 ships home. Score for every deed, plus a time
  bonus for the ships you bring in early.
- **Three hotspots that look usable** (oil can, flint striker, the great lamp),
  plus Pip to talk to and the storm sea to watch.
- **A dialogue line** in every frame, and an **inventory strip** holding the
  two objects you pick up and use.
- **Keyboard play:** Tab cycles the glowing rings, Enter uses one, 1 and 2
  examine the objects in your pack, M mutes, P pauses.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library. The four screenshots under
`screenshots/` are real renders of this game's own code, staged by
`game/src/shots.js` (`?shot=cover|oil|lit|win&seed=1`).

## Files

- `game/index.html` — the page; `game/src/main.js` — boot and the one loop
- `game/src/world.js` — state and rules; `game/src/render.js` — all the art
- `game/src/dialogue.js` — Pip's memory and every spoken line
- `game/src/input.js` — mouse + keyboard; `game/src/audio.js` — synthesised sound
- `game/src/config.js` — tuning, palette, layout; `game/src/random.js` — seeded RNG
- `game/src/shots.js` — the four staged screenshot scenes
- `main.ts` — the entrypoint; `vendor/makefun-game.ts` — the kit library, unchanged

All art is drawn in code and all sound is synthesised. No files are loaded
from the network at runtime.
