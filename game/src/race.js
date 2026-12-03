// Race state: countdown, timing, laps, positions and the finish.
// The screens are plain strings — TITLE, COUNTDOWN, RACING, PAUSED,
// FINISHED — and main.js moves between them on input edges.

import { PLAYER_LIVERY, RACE, RIVALS, STEP } from './config.js';
import { buildTrack } from './track.js';
import { collideCars, makeCar, rivalControl, stepCar } from './cars.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_RACING = 'racing';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FINISHED = 'finished';

export function createRace() {
  const track = buildTrack();
  const player = makeCar(PLAYER_LIVERY, 0, track);
  const rivals = RIVALS.map((rival, i) => ({ ...makeCar(rival, i + 1, track), rival }));
  const cars = [player, ...rivals];
  return {
    track,
    player,
    rivals,
    cars,
    screen: SCREEN_TITLE,
    countdown: 0,
    lastCount: 4,
    time: 0,
    message: '',
    messageUntil: 0,
    particles: [],
    onEvent: null,
  };
}

export function startRace(race) {
  const fresh = createRace();
  race.player = fresh.player;
  race.rivals = fresh.rivals;
  race.cars = fresh.cars;
  race.screen = SCREEN_COUNTDOWN;
  race.countdown = RACE.countdownSeconds;
  race.lastCount = 4;
  race.time = 0;
  race.message = '';
  race.messageUntil = 0;
  race.particles = [];
}

/** Laps completed by a car: full centreline loops past the start line. */
export function lapsDone(race, car) {
  return Math.max(0, Math.floor(car.progress / race.track.count));
}

/** The lap a car is on, 1-based, capped at the race distance. */
export function currentLap(race, car) {
  return Math.min(RACE.laps, lapsDone(race, car) + 1);
}

/** Running order, best first: finished cars by time, then by progress. */
export function standings(race) {
  return [...race.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

export function playerPosition(race) {
  return standings(race).indexOf(race.player) + 1;
}

function emit(race, kind) {
  if (race.onEvent) race.onEvent(kind);
}

function noteLapTimes(race, car, wasLaps) {
  const now = lapsDone(race, car);
  if (now <= wasLaps || car.progress < 0) return;
  car.lastLap = race.time - car.lapStartedAt;
  car.lapStartedAt = race.time;
  if (!car.bestLap || car.lastLap < car.bestLap) car.bestLap = car.lastLap;
  if (car === race.player) {
    if (now >= RACE.laps) return;
    race.message = now === RACE.laps - 1 ? 'FINAL LAP' : `LAP ${now + 1}`;
    race.messageUntil = race.time + 2.2;
    emit(race, 'lap');
  }
}

function spawnParticles(race, car) {
  if (!car.drifting && car.scrape <= 0) return;
  if (Math.random() > 0.55) return;
  race.particles.push({
    x: car.x - Math.cos(car.heading) * 14,
    y: car.y - Math.sin(car.heading) * 14,
    vx: -car.vx * 0.12 + (Math.random() - 0.5) * 22,
    vy: -car.vy * 0.12 + (Math.random() - 0.5) * 22,
    life: 0.55,
    maxLife: 0.55,
    dust: car.scrape > 0 && !car.drifting,
  });
}

function stepParticles(race, dt) {
  for (let i = race.particles.length - 1; i >= 0; i -= 1) {
    const p = race.particles[i];
    p.life -= dt;
    if (p.life <= 0) { race.particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  if (race.particles.length > 260) race.particles.splice(0, race.particles.length - 260);
}

/**
 * Advance the race one fixed step. `control` is the player's control
 * object; rivals drive themselves. During the countdown the field is
 * held on the grid; the clock starts when the light goes out.
 */
export function stepRace(race, control, dt = STEP) {
  if (race.screen === SCREEN_COUNTDOWN) {
    race.countdown -= dt;
    const count = Math.ceil(race.countdown);
    if (count !== race.lastCount && count >= 1) {
      race.lastCount = count;
      emit(race, 'count');
    }
    if (race.countdown <= 0) {
      race.screen = SCREEN_RACING;
      for (const car of race.cars) car.lapStartedAt = 0;
      emit(race, 'go');
    }
    return;
  }
  if (race.screen !== SCREEN_RACING) return;

  race.time += dt;
  const before = race.cars.map((car) => lapsDone(race, car));

  stepCar(race.player, control, dt, race.track);
  for (const car of race.rivals) {
    if (car.finished) continue;
    const ai = rivalControl(car, car.rival, dt, race.track, race.player.progress);
    stepCar(car, ai, dt, race.track);
  }
  collideCars(race.cars, () => emit(race, 'thud'));
  for (const car of race.cars) spawnParticles(race, car);
  stepParticles(race, dt);

  race.cars.forEach((car, i) => {
    noteLapTimes(race, car, before[i]);
    if (!car.finished && lapsDone(race, car) >= RACE.laps) {
      car.finished = true;
      car.finishTime = race.time;
      if (car === race.player) {
        race.screen = SCREEN_FINISHED;
        emit(race, 'finish');
      }
    }
  });
}

export function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
