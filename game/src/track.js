// The Emberline circuit as geometry: a Catmull-Rom loop through the control
// points in config.js, sampled once into a centreline table. Everything that
// needs the track — progress, laps, run-off, the AI's racing line, the
// renderer's asphalt — reads this table and nothing else.

import { ROAD, SAMPLES_PER_SPAN, TRACK_POINTS } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

/** Build the sampled centreline: points, per-point heading and total length. */
export function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const samples = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i + n - 1) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < SAMPLES_PER_SPAN; j += 1) {
      const [x, y] = catmullRom(p0, p1, p2, p3, j / SAMPLES_PER_SPAN);
      samples.push({ x, y, heading: 0, curve: 0 });
    }
  }
  const count = samples.length;
  let length = 0;
  for (let i = 0; i < count; i += 1) {
    const a = samples[i];
    const b = samples[(i + 1) % count];
    a.heading = Math.atan2(b.y - a.y, b.x - a.x);
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  // Curvature at each sample: how sharply the heading turns over the next
  // few samples. The AI reads it to brake early; the player feels it.
  for (let i = 0; i < count; i += 1) {
    const ahead = samples[(i + 10) % count];
    let turn = ahead.heading - samples[i].heading;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    samples[i].curve = Math.abs(turn);
  }
  return { samples, count, length };
}

/** The sample nearest to (x, y), searching near a hint index first. */
export function nearestSample(track, x, y, hint) {
  const { samples, count } = track;
  let best = hint;
  let bestDist = Infinity;
  const window = 40;
  for (let k = -window; k <= window; k += 1) {
    const i = ((hint + k) % count + count) % count;
    const d = (samples[i].x - x) ** 2 + (samples[i].y - y) ** 2;
    if (d < bestDist) { bestDist = d; best = i; }
  }
  if (bestDist > 220 * 220) {
    for (let i = 0; i < count; i += 1) {
      const d = (samples[i].x - x) ** 2 + (samples[i].y - y) ** 2;
      if (d < bestDist) { bestDist = d; best = i; }
    }
  }
  return { index: best, distance: Math.sqrt(bestDist) };
}

/** A point on the centreline `index` samples along, offset sideways by `lane`. */
export function pointAt(track, index, lane) {
  const { samples, count } = track;
  const i = ((Math.round(index) % count) + count) % count;
  const s = samples[i];
  const nx = Math.cos(s.heading + Math.PI / 2);
  const ny = Math.sin(s.heading + Math.PI / 2);
  return { x: s.x + nx * lane, y: s.y + ny * lane, heading: s.heading };
}

/** True when (x, y) is off the asphalt and out on the grass run-off. */
export function isOffTrack(track, x, y, hint) {
  return nearestSample(track, x, y, hint).distance > ROAD.width / 2 - 4;
}

/** Signed smallest difference between two headings, in (-PI, PI]. */
export function angleDelta(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
