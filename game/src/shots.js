// The screenshot scenes behind ?shot=cover|race|drift|finish.
// Each scene runs the real race forward with a simple autopilot in the
// player's seat — aim at a point up the centreline, brake when the road
// bends — so every screenshot is a frame the game itself produced, and a
// seeded random source keeps the drift smoke identical between visits.

import { STEP } from './config.js';
import { angleDelta, pointAt } from './track.js';
import { forwardSpeed, speedOf } from './cars.js';
import { SCREEN_FINISHED, SCREEN_RACING, startRace, stepRace } from './race.js';

function pilotControl(race, drift) {
  const car = race.player;
  const lookAhead = 8 + speedOf(car) * 0.06;
  const target = pointAt(race.track, car.sample + lookAhead, 0);
  const wanted = Math.atan2(target.y - car.y, target.x - car.x);
  const err = angleDelta(car.heading, wanted);
  const ahead = race.track.samples[(car.sample + 30) % race.track.count];
  const bend = ahead.curve;
  const fwd = forwardSpeed(car);
  // The corner target speed has a firm floor: a pilot that lifts off
  // entirely in the tightest hairpin never gets going again.
  const cruise = Math.max(150, 335 - bend * 230);
  return {
    throttle: fwd < cruise || fwd < 25,
    brake: fwd > cruise + 24 && bend > 0.5,
    steer: Math.max(-1, Math.min(1, err * 2.6)),
    drift: Boolean(drift && Math.abs(err) > 0.3 && fwd > 130),
  };
}

function runSeconds(race, seconds, driftWindow = null) {
  const steps = Math.round(seconds / STEP);
  let driftLeft = 0;
  for (let i = 0; i < steps; i += 1) {
    let drift = false;
    if (driftWindow) {
      const car = race.player;
      const ahead = race.track.samples[(car.sample + 26) % race.track.count];
      if (driftLeft <= 0 && !driftWindow.used && ahead.curve > 0.85 && speedOf(car) > 165) {
        driftLeft = Math.round(0.65 / STEP);
        driftWindow.used = true;
      }
      if (driftLeft > 0) { drift = true; driftLeft -= 1; }
    }
    stepRace(race, pilotControl(race, drift));
    if (race.screen === SCREEN_FINISHED) break;
    // For the drift scene, stop the moment the slide ends: the smoke is
    // still up and the car is still crossed up in the bend.
    if (driftWindow && driftWindow.used && driftLeft === 0) break;
  }
}

function withSeededRandom(fn) {
  const original = Math.random;
  let seed = 987654321;
  Math.random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  try { fn(); } finally { Math.random = original; }
}

/**
 * Pose `race` as the named scene and return it. Any other name is cover.
 * cover: the grid under the title. race: lap one, midfield, HUD live.
 * drift: caught mid-slide in a bend, smoke up. finish: the full race run
 * to the flag, results panel over the circuit.
 */
export function stageShot(name, race) {
  withSeededRandom(() => {
    if (name !== 'race' && name !== 'drift' && name !== 'finish') return;
    startRace(race);
    race.screen = SCREEN_RACING;
    race.countdown = 0;
    if (name === 'race') runSeconds(race, 15);
    else if (name === 'drift') runSeconds(race, 34, {});
    else runSeconds(race, 240);
    if (name !== 'finish' && race.screen === SCREEN_FINISHED) race.screen = SCREEN_RACING;
  });
  return race;
}
