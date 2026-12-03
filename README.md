# emberline-grand-prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/uncle-vince/emberline-grand-prix/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/uncle-vince/emberline-grand-prix/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

**Emberline Grand Prix** — an original top-down racing game for desktop
browsers. The whole Emberline circuit fits on one screen: a looping ribbon
of asphalt with red-and-white kerbs, a chequered start/finish line, hairpins
that reward braking early and a long back straight. You race three rival
cars — Vex, Moss and Juno, each with its own livery, lane and nerve into
corners — over 3 laps. Hold Space through a bend to drift: the car slides,
smoke pours off the tyres and the steering sharpens, but scrub too long and
the grass run-off (top speed slashed) is waiting. The HUD keeps the racing
facts on screen at all times: lap counter, race position, race clock, last
and best lap, and a big speed readout. A countdown with lights starts every
race, car-to-car contact pushes and thuds, the engine and skid are
synthesised live with WebAudio, and the finish screen reports your place,
race time and best lap.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or serve the `game/` folder with any
static file server and open `game/index.html`. The game is plain static
files: no build step and no network requests.

## Play

- Drive: `W`/`A`/`S`/`D` or the arrow keys (accelerate, steer, brake/reverse)
- Drift: hold `Space` through a corner
- Start / restart: `Enter`, `R`, or click
- Pause: `P`

## Hand in

`node main.ts` copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with the vendored kit library. The screenshots
are real renders of this game's own code, taken in a browser from its
`?shot=` scenes (see `game/src/shots.js` and `shots.json`).

## License

MIT — see LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
