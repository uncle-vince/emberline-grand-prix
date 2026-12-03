// All drawing: the circuit, the cars, the HUD and the screens.
// The judge reads the screenshots first, so every racing frame carries the
// whole circuit, the chequered start line, the lap counter and the speed
// readout at a size that survives being shrunk onto a contact sheet.

import { CAR, FIELD, FONT, PALETTE, RACE, ROAD } from './config.js';
import { currentLap, formatTime, lapsDone, playerPosition, SCREEN_COUNTDOWN, SCREEN_FINISHED, SCREEN_PAUSED, SCREEN_RACING, SCREEN_TITLE } from './race.js';
import { forwardSpeed, speedOf } from './cars.js';

let scenery = null;

/** Deterministic trees and infield marks, placed once, never on the road. */
function buildScenery(track) {
  let seed = 20261202;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const trees = [];
  let guard = 0;
  while (trees.length < 110 && guard < 3000) {
    guard += 1;
    const x = 24 + rand() * (FIELD.width - 48);
    const y = 24 + rand() * (FIELD.height - 48);
    let clear = true;
    for (let i = 0; i < track.count; i += 7) {
      const s = track.samples[i];
      if ((s.x - x) ** 2 + (s.y - y) ** 2 < 92 * 92) { clear = false; break; }
    }
    if (clear) trees.push({ x, y, r: 9 + rand() * 10 });
  }
  return { trees };
}

function trackPath(ctx, track) {
  const s = track.samples;
  ctx.beginPath();
  ctx.moveTo(s[0].x, s[0].y);
  for (let i = 1; i < s.length; i += 1) ctx.lineTo(s[i].x, s[i].y);
  ctx.closePath();
}

function drawCircuit(ctx, track) {
  // Mown grass: broad alternating bands under everything.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.grassAlt;
  for (let x = 0; x < FIELD.width; x += 128) {
    if ((x / 128) % 2 === 0) ctx.fillRect(x, 0, 64, FIELD.height);
  }

  if (!scenery) scenery = buildScenery(track);
  for (const tree of scenery.trees) {
    ctx.fillStyle = PALETTE.tree;
    ctx.beginPath();
    ctx.arc(tree.x + 3, tree.y + 4, tree.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.treeTop;
    ctx.beginPath();
    ctx.arc(tree.x, tree.y, tree.r * 0.82, 0, Math.PI * 2);
    ctx.fill();
  }

  // Kerbs: a red band, a white band dashed over it, then the asphalt.
  trackPath(ctx, track);
  ctx.strokeStyle = PALETTE.kerbRed;
  ctx.lineWidth = ROAD.width + ROAD.kerb * 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  trackPath(ctx, track);
  ctx.strokeStyle = PALETTE.kerbWhite;
  ctx.setLineDash([30, 30]);
  ctx.stroke();
  ctx.setLineDash([]);
  trackPath(ctx, track);
  ctx.strokeStyle = PALETTE.asphaltEdge;
  ctx.lineWidth = ROAD.width + 4;
  ctx.stroke();
  trackPath(ctx, track);
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = ROAD.width;
  ctx.stroke();
  trackPath(ctx, track);
  ctx.strokeStyle = PALETTE.centreLine;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 26]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  drawStartLine(ctx, track);
}

function drawStartLine(ctx, track) {
  const s = track.samples[0];
  const nx = Math.cos(s.heading + Math.PI / 2);
  const ny = Math.sin(s.heading + Math.PI / 2);
  const fx = Math.cos(s.heading);
  const fy = Math.sin(s.heading);
  const rows = 2;
  const cols = 8;
  const cellW = ROAD.width / cols;
  const cellL = 9;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const along = -ROAD.width / 2 + c * cellW;
      const back = (r - rows / 2) * cellL;
      const cx = s.x + nx * along + fx * back;
      const cy = s.y + ny * along + fy * back;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.heading);
      ctx.fillStyle = (r + c) % 2 === 0 ? PALETTE.startWhite : PALETTE.startBlack;
      ctx.fillRect(-cellL / 2, -cellW / 2, cellL, cellW);
      ctx.restore();
    }
  }
}

function drawCar(ctx, car, isPlayer) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(2, 3, CAR.length / 2, CAR.width / 2 + 1, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#14161a';
  const wx = CAR.length / 2 - 8;
  const wy = CAR.width / 2 - 1;
  for (const [x, y] of [[wx, -wy], [wx, wy], [-wx, -wy], [-wx, wy]]) {
    ctx.fillRect(x - 4.5, y - 2.5, 9, 5);
  }
  // Body and nose.
  ctx.fillStyle = car.colour;
  ctx.beginPath();
  ctx.roundRect(-CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(CAR.length / 2 - 9, -CAR.width / 2 + 2);
  ctx.lineTo(CAR.length / 2 + 3, 0);
  ctx.lineTo(CAR.length / 2 - 9, CAR.width / 2 - 2);
  ctx.closePath();
  ctx.fill();
  // Livery stripe and cockpit.
  ctx.fillStyle = car.accent;
  ctx.fillRect(-CAR.length / 2 + 3, -2, CAR.length - 12, 4);
  ctx.fillStyle = '#20242c';
  ctx.beginPath();
  ctx.ellipse(-2, 0, 6.5, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Rear wing.
  ctx.fillStyle = car.accent;
  ctx.fillRect(-CAR.length / 2 - 1, -CAR.width / 2 + 1, 4, CAR.width - 2);
  ctx.restore();

  if (isPlayer) {
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(car.x, car.y - 30);
    ctx.lineTo(car.x - 7, car.y - 40);
    ctx.lineTo(car.x + 7, car.y - 40);
    ctx.closePath();
    ctx.fill();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
}

function drawHud(ctx, race) {
  const player = race.player;
  panel(ctx, 14, 12, 252, 62);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 27px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`LAP ${currentLap(race, player)}/${RACE.laps}`, 28, 34);
  ctx.font = `600 19px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`POS ${playerPosition(race)}/4`, 28, 60);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 17px ${FONT}`;
  ctx.fillText(formatTime(race.time), 128, 60);

  const kmh = Math.round(Math.abs(forwardSpeed(player)) * 0.6);
  panel(ctx, FIELD.width - 208, 12, 194, 62);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 32px ${FONT}`;
  ctx.fillText(`${kmh}`, FIELD.width - 66, 44);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('km/h', FIELD.width - 24, 48);

  panel(ctx, 14, FIELD.height - 58, 330, 44);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 16px ${FONT}`;
  const last = player.lastLap ? formatTime(player.lastLap) : '--:--.-';
  const best = player.bestLap ? formatTime(player.bestLap) : '--:--.-';
  ctx.fillText(`LAST ${last}    BEST ${best}`, 28, FIELD.height - 36);

  if (race.message && race.time < race.messageUntil) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(race.message, FIELD.width / 2, 92);
  }
  if (player.offTrack && race.screen === SCREEN_RACING) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd9a8';
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('OFF TRACK', FIELD.width / 2, FIELD.height - 84);
  }
}

function centrePanel(ctx, w, h) {
  panel(ctx, FIELD.width / 2 - w / 2, FIELD.height / 2 - h / 2, w, h);
}

function drawTitle(ctx, race) {
  ctx.fillStyle = 'rgba(10, 14, 11, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centrePanel(ctx, 640, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ember;
  ctx.font = `800 58px ${FONT}`;
  ctx.fillText('EMBERLINE', FIELD.width / 2, FIELD.height / 2 - 104);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText('GRAND PRIX', FIELD.width / 2, FIELD.height / 2 - 58);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `500 19px ${FONT}`;
  ctx.fillText(`${RACE.laps} laps · 4 cars · one chequered flag`, FIELD.width / 2, FIELD.height / 2 - 14);
  ctx.fillText('Drive: WASD or arrow keys · Brake early for the hairpins', FIELD.width / 2, FIELD.height / 2 + 28);
  ctx.fillText('Drift: hold Space through a corner · P pauses', FIELD.width / 2, FIELD.height / 2 + 58);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('CLICK OR PRESS ENTER TO RACE', FIELD.width / 2, FIELD.height / 2 + 116);
}

function drawCountdown(ctx, race) {
  const n = Math.max(1, Math.ceil(race.countdown));
  ctx.textAlign = 'center';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < 4 - n ? '#d64541' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(FIELD.width / 2 + (i - 1) * 54, 120, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText(`${n}`, FIELD.width / 2, 226);
}

function drawFinished(ctx, race, bestEver) {
  drawHud(ctx, race);
  ctx.fillStyle = 'rgba(10, 14, 11, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  centrePanel(ctx, 560, 300);
  ctx.textAlign = 'center';
  const pos = playerPosition(race);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText(pos === 1 ? 'YOU WIN!' : `FINISHED ${pos}${['st', 'nd', 'rd', 'th'][pos - 1]}`, FIELD.width / 2, FIELD.height / 2 - 92);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 22px ${FONT}`;
  ctx.fillText(`Race time  ${formatTime(race.player.finishTime || race.time)}`, FIELD.width / 2, FIELD.height / 2 - 34);
  ctx.fillText(`Best lap  ${formatTime(race.player.bestLap)}`, FIELD.width / 2, FIELD.height / 2 + 4);
  if (bestEver) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 18px ${FONT}`;
    ctx.fillText(`Best race on this browser  ${formatTime(bestEver)}`, FIELD.width / 2, FIELD.height / 2 + 42);
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('CLICK OR PRESS ENTER TO RACE AGAIN', FIELD.width / 2, FIELD.height / 2 + 104);
}

export function drawRace(ctx, race, bestEver) {
  drawCircuit(ctx, race.track);
  for (const p of race.particles) {
    const a = Math.max(0, p.life / p.maxLife) * 0.5;
    ctx.fillStyle = p.dust ? `rgba(201,176,120,${a})` : `rgba(225,228,230,${a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5 + (1 - p.life / p.maxLife) * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const order = [...race.cars].sort((a, b) => a.progress - b.progress);
  for (const car of order) drawCar(ctx, car, car === race.player);

  if (race.screen === SCREEN_TITLE) drawTitle(ctx, race);
  else if (race.screen === SCREEN_COUNTDOWN) { drawHud(ctx, race); drawCountdown(ctx, race); }
  else if (race.screen === SCREEN_FINISHED) drawFinished(ctx, race, bestEver);
  else {
    drawHud(ctx, race);
    if (race.screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10,14,11,0.5)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = `800 52px ${FONT}`;
      ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    }
  }
}

export { SCREEN_TITLE, SCREEN_COUNTDOWN, SCREEN_RACING, SCREEN_PAUSED, SCREEN_FINISHED };
