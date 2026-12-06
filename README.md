# makefun-space-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/tehpxul-tech/makefun-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/tehpxul-tech/makefun-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Sabuk Kala is a 2D space exploration game: pilot the survey ship Arunika through the Arunika belt, survey six planets, manage fuel and hull, collect resources, and log every discovery.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No network, no build step, no dependencies — plain static files under `game/`.

## How to play

- **WASD / arrow keys** — thrust and turn (the ship drifts: thrust is a decision, not a direction)
- **Space** — brake
- **Mouse click** — set a navigation target; the autopilot steers there
- **M** — mute

Fly close to a planet and slow down to scan it (2.5 s). Surveying a planet banks its resource — Air, Logam or Gas — writes a discovery to the log, and reveals nearby anomalies on the map. Refuel and repair only at Dermaga Arunika, the home base. Dodge the asteroids and stay out of the star's heat. Survey all six planets to complete the mission.

## Files

- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html` — the page; `game/src/` holds one job per file: `config.js` (tuning + world data), `world.js` (simulation), `render.js` (canvas drawing + HUD), `input.js` (keyboard + mouse), `pilot.js` (autopilot), `shots.js` (screenshot scenes), `audio.js` (WebAudio blips), `random.js` (seeded RNG), `main.js` (loop + screens)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders of the game's own code

---

<sub>Entered on [make.fun](https://make.fun/?ref=3zpa4ve3&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
