// Cars: the player's physics and the three rivals' driving.
// One car object serves both — position, heading, velocity, the centreline
// sample it sits on and an unwrapped progress counter in samples, so laps
// and positions compare directly across the whole field.

import { CAR } from './config.js';
import { angleDelta, nearestSample, pointAt } from './track.js';

export function makeCar(livery, gridIndex, track) {
  // The grid staggers two by two behind the start line (sample 0).
  const back = Math.floor(gridIndex / 2) * 46 + 26;
  const lane = gridIndex % 2 === 0 ? -24 : 24;
  const spot = pointAt(track, -back / 13, lane);
  return {
    name: livery.name,
    colour: livery.colour,
    accent: livery.accent,
    x: spot.x, y: spot.y,
    heading: spot.heading,
    vx: 0, vy: 0,
    sample: 0,
    progress: -Math.round(back / 13),
    offTrack: false,
    drifting: false,
    scrape: 0,
    finished: false,
    finishTime: 0,
    lapStartedAt: 0,
    lastLap: 0,
    bestLap: 0,
  };
}

export function speedOf(car) {
  return Math.hypot(car.vx, car.vy);
}

export function forwardSpeed(car) {
  return car.vx * Math.cos(car.heading) + car.vy * Math.sin(car.heading);
}

/**
 * Advance one car one step. `control` is {throttle, brake, steer, drift}
 * with steer in -1..1; the same shape comes from the keyboard for the
 * player and from rivalControl for the AI, so both drive by one rule set.
 */
export function stepCar(car, control, dt, track) {
  const fwdX = Math.cos(car.heading);
  const fwdY = Math.sin(car.heading);
  const fwd = forwardSpeed(car);
  const speed = speedOf(car);

  // Steering bites with speed and fades at the very top end; drifting
  // trades that fade for a much sharper, sliding turn.
  const steerAuthority = Math.min(1, Math.abs(fwd) / 60) * (1 - Math.min(0.35, Math.abs(fwd) / CAR.maxSpeed * 0.35));
  const rate = control.drift && Math.abs(fwd) > 40 ? CAR.driftSteerRate : CAR.steerRate;
  if (fwd >= -1) car.heading += control.steer * rate * steerAuthority * dt * (fwd < 0 ? -1 : 1);

  const near = nearestSample(track, car.x, car.y, car.sample);
  car.sample = near.index;
  car.offTrack = near.distance > 52 - 4;
  const cap = car.offTrack ? CAR.grassMaxSpeed : CAR.maxSpeed;

  if (control.throttle && fwd < cap) {
    car.vx += fwdX * CAR.accel * dt;
    car.vy += fwdY * CAR.accel * dt;
  }
  if (control.brake) {
    if (fwd > 12) {
      car.vx -= fwdX * CAR.brake * dt;
      car.vy -= fwdY * CAR.brake * dt;
    } else if (fwd > -CAR.maxReverse) {
      car.vx -= fwdX * CAR.reverseAccel * dt;
      car.vy -= fwdY * CAR.reverseAccel * dt;
    }
  }

  // Grip: kill sideways velocity, hard on asphalt, loosely while drifting
  // or on grass — that looseness is the slide you can see.
  const latX = -fwdY;
  const latY = fwdX;
  const lat = car.vx * latX + car.vy * latY;
  const grip = control.drift && speed > 60 ? CAR.driftGrip : (car.offTrack ? CAR.grip * 0.55 : CAR.grip);
  const kept = Math.exp(-grip * dt);
  car.vx -= latX * lat * (1 - kept);
  car.vy -= latY * lat * (1 - kept);
  car.drifting = Math.abs(lat) > 42 && speed > 80;

  // Drag and rolling resistance, then the grass cap as a firm ceiling.
  const dragK = Math.exp(-CAR.drag * dt * (speed / CAR.maxSpeed + 0.25));
  car.vx *= dragK;
  car.vy *= dragK;
  const roll = CAR.rollingDrag * dt;
  const nowSpeed = speedOf(car);
  if (nowSpeed > 0) {
    const scaled = Math.max(0, nowSpeed - roll) / nowSpeed;
    car.vx *= scaled;
    car.vy *= scaled;
  }
  const capped = speedOf(car);
  if (car.offTrack && capped > CAR.grassMaxSpeed) {
    const s = CAR.grassMaxSpeed / capped;
    car.vx *= s;
    car.vy *= s;
  }

  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Unwrapped progress: how many centreline samples the car has gained
  // since the grid, wrapping the index difference the short way round.
  const after = nearestSample(track, car.x, car.y, car.sample);
  let delta = after.index - car.sample;
  const count = track.count;
  if (delta > count / 2) delta -= count;
  if (delta < -count / 2) delta += count;
  car.sample = after.index;
  car.progress += delta;
  car.scrape = car.offTrack && speed > 60 ? 1 : Math.max(0, car.scrape - dt * 3);
}

/**
 * The rivals' driving: aim at a point up the racing line, in a lane of
 * their own, and lift or brake when the road ahead bends harder than
 * their nerve allows. A touch of rubber-banding keeps the field close:
 * a rival far behind the player gains a little pace, one far ahead
 * eases off — never enough to hand over a place for free.
 */
export function rivalControl(car, rival, dt, track, playerProgress) {
  const lookAhead = 7 + speedOf(car) * 0.055;
  const target = pointAt(track, car.sample + lookAhead, rival.lane * (1 - Math.min(0.5, car.sample % 97 / 194)));
  const wanted = Math.atan2(target.y - car.y, target.x - car.x);
  const err = angleDelta(car.heading, wanted);
  const steer = Math.max(-1, Math.min(1, err * 2.4));

  const aheadSample = track.samples[(car.sample + 16) % track.count];
  const farSample = track.samples[(car.sample + 34) % track.count];
  const bend = Math.max(aheadSample.curve, farSample.curve * 0.9);
  const cornerSpeed = CAR.maxSpeed * rival.pace * Math.max(0.34, 1 - bend * rival.nerve);
  const fwd = forwardSpeed(car);

  const gap = (playerProgress - car.progress) / track.count;
  const band = Math.max(0.94, Math.min(1.06, 1 + gap * 0.10));
  const targetSpeed = Math.min(CAR.maxSpeed * rival.pace * band, Math.max(cornerSpeed * band, 60));

  return {
    throttle: fwd < targetSpeed,
    brake: fwd > targetSpeed + 26,
    steer,
    drift: false,
  };
}

/** Simple circle collisions: cars push apart and trade a little speed. */
export function collideCars(cars, onThud) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = CAR.radius * 2 - 2;
      if (dist === 0 || dist >= min) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const push = (min - dist) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const impulse = -rel * 0.45;
        a.vx -= nx * impulse; a.vy -= ny * impulse;
        b.vx += nx * impulse; b.vy += ny * impulse;
        if (onThud && rel < -60) onThud();
      }
    }
  }
}
