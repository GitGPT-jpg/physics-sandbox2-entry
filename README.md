[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/GitGPT-jpg/physics-sandbox2-entry/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/GitGPT-jpg/physics-sandbox2-entry/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Tumbleworks — Gravity Yard

A physics sandbox game for the [make.fun](https://make.fun) best-physics-sandbox-game bounty. Build with balls, boxes, planks, wheels, springs, ropes and pins — then blast it all apart.

## Play

Open `game/index.html` in desktop Chrome (or `node serve.ts` and visit http://localhost:8080). No network, no build step.

- **Tools (keys 1–0):** Grab, Ball, Box, Plank, Wheel, Spring, Rope, Pin, Blast, Erase
- **Goals:** bridge the ditch, stack above the flag line, topple the tower top
- **Presets:** tower, bridge, ramp cart and a crane with a swinging load
- **Gravity slider** in the toolbar, **Space** to pause, **C** to clear, **M** to mute
- **Sound:** synthesized thuds, pops and booms (WebAudio, no audio files)

## Engine

A hand-written verlet particle engine (`game/src/physics.js`): particles with
rod / spring / rope constraints, terrain-segment collision with friction and
zeroed normal velocity, and particle separation. Terrain, spawners, presets and
goals live in `game/src/world.js`; tools in `game/src/tools.js`; input in
`game/src/input.js`; rendering in `game/src/render.js`; sound in
`game/src/audio.js`; screenshot scenes in `game/src/shots.js`.

## Screenshots

Four real renders of the game's own code, taken in headless Chrome at 1280×800:
`1-cover.jpg` (tower + bridge + balls mid-flight), `2-collapse.jpg` (tower
mid-blast), `3-bridge.jpg` (wheel crossing the plank bridge),
`4-crane.jpg` (crane swinging its load over a crate stack).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed.
