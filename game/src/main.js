// Boot and the fixed-step loop: read the shot scene if one is named,
// otherwise run the title screen and let input start the race. The canvas
// always draws the 1280x720 field letterboxed to the window.

import { FIELD, STEP } from './config.js';
import { createInput, consumeEdges, steerOf, watchMouse } from './input.js';
import { createAudio } from './audio.js';
import { createRace, SCREEN_COUNTDOWN, SCREEN_FINISHED, SCREEN_PAUSED, SCREEN_RACING, SCREEN_TITLE, startRace, stepRace } from './race.js';
import { drawRace } from './render.js';
import { stageShot } from './shots.js';
import { BEST_KEY } from './config.js';
import { forwardSpeed } from './cars.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const input = createInput();
watchMouse(canvas, FIELD, input.state);
const audio = createAudio();
const race = createRace();

let bestEver = 0;
try { bestEver = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { bestEver = 0; }

race.onEvent = (kind) => {
  if (kind === 'count') audio.countBeep(false);
  else if (kind === 'go') audio.countBeep(true);
  else if (kind === 'lap') audio.lapChime();
  else if (kind === 'thud') audio.thud();
  else if (kind === 'finish') {
    audio.lapChime();
    const t = race.player.finishTime;
    if (t && (!bestEver || t < bestEver)) {
      bestEver = t;
      try { localStorage.setItem(BEST_KEY, String(t)); } catch { /* private mode */ }
    }
  }
};

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(shot, race);
// A staged scene is a still: the live loop draws it but never steps it,
// so the frame the screenshot takes is exactly the frame staging posed.
const frozen = shot !== null;

let lastStatus = '';
function announce() {
  const text = race.screen === SCREEN_RACING || race.screen === SCREEN_COUNTDOWN
    ? `Lap ${Math.min(3, Math.max(1, Math.floor(Math.max(0, race.player.progress) / race.track.count) + 1))} of 3, speed ${Math.round(Math.abs(forwardSpeed(race.player)) * 0.6)} kilometres per hour`
    : race.screen;
  if (text !== lastStatus) { lastStatus = text; status.textContent = text; }
}

let accumulator = 0;
let previous = performance.now();

function frame(now) {
  if (frozen) {
    drawRace(ctx, race, bestEver);
    announce();
    requestAnimationFrame(frame);
    return;
  }
  let elapsed = (now - previous) / 1000;
  previous = now;
  if (elapsed > 0.25) elapsed = 0.25;
  accumulator += elapsed;

  const s = input.state;
  if (s.clicked || s.startPressed) {
    audio.unlock();
    if (race.screen === SCREEN_TITLE || race.screen === SCREEN_FINISHED) startRace(race);
  }
  if (s.pausePressed) {
    if (race.screen === SCREEN_RACING) race.screen = SCREEN_PAUSED;
    else if (race.screen === SCREEN_PAUSED) race.screen = SCREEN_RACING;
  }

  const control = {
    throttle: s.up,
    brake: s.down,
    steer: steerOf(s),
    drift: s.drift,
  };
  while (accumulator >= STEP) {
    stepRace(race, control);
    accumulator -= STEP;
  }
  consumeEdges(s);
  audio.update(Math.abs(forwardSpeed(race.player)) / 395, race.player.drifting, race.screen === SCREEN_RACING);
  drawRace(ctx, race, bestEver);
  announce();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
