// Emberline Grand Prix — every tuning number in one place.
// The world is one fixed 1280x720 circuit seen from above; the renderer
// scales that field to the window, so no rule depends on screen size.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step: 120 updates a second at any display rate. */
export const STEP = 1 / 120;

export const ROAD = {
  /** Full asphalt width in world units; the kerb sits outside it. */
  width: 104,
  kerb: 10,
};

/** Control points of the Emberline circuit, in driving order. */
export const TRACK_POINTS = [
  [320, 590], [165, 440], [210, 215], [440, 125], [690, 180],
  [850, 105], [1090, 190], [1115, 410], [930, 505], [1010, 615],
  [640, 560],
];

/** Catmull-Rom subdivisions per control span when sampling the centreline. */
export const SAMPLES_PER_SPAN = 24;

export const CAR = {
  length: 34,
  width: 17,
  radius: 15,
  accel: 300,
  brake: 430,
  reverseAccel: 130,
  maxReverse: 95,
  /** Top speed on asphalt, world units a second (~238 km/h on the dial). */
  maxSpeed: 395,
  /** Top speed on grass: the run-off punishes, it does not stop you. */
  grassMaxSpeed: 130,
  drag: 0.55,
  rollingDrag: 26,
  /** Lateral grip a second; drifting swaps most of it for slide. */
  grip: 9.5,
  driftGrip: 2.1,
  steerRate: 2.65,
  driftSteerRate: 3.6,
};

export const RACE = {
  laps: 3,
  rivals: 3,
  countdownSeconds: 3.2,
};

/** Rival liveries and pace: each rival brakes for corners at its own nerve. */
export const RIVALS = [
  { name: 'VEX', colour: '#3f7fdb', accent: '#dceeff', pace: 0.965, nerve: 0.92, lane: -26 },
  { name: 'MOSS', colour: '#43a35c', accent: '#e4ffe9', pace: 0.935, nerve: 0.84, lane: 24 },
  { name: 'JUNO', colour: '#b45fd6', accent: '#f7e6ff', pace: 0.905, nerve: 0.78, lane: 0 },
];

export const PLAYER_LIVERY = { name: 'YOU', colour: '#e8641e', accent: '#fff1de' };

export const PALETTE = {
  grass: '#35703c',
  grassAlt: '#2e6636',
  infield: '#3c7a43',
  kerbRed: '#c8433a',
  kerbWhite: '#e8e6df',
  asphalt: '#3d4149',
  asphaltEdge: '#2f3238',
  centreLine: '#cfd3d9',
  startWhite: '#f4f4f2',
  startBlack: '#1d1f24',
  sand: '#c9b078',
  tree: '#24512c',
  treeTop: '#2f6b39',
  panel: 'rgba(16, 20, 18, 0.78)',
  text: '#f2f4ef',
  muted: '#aeb8ad',
  ember: '#ff8b3d',
  gold: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'emberline-grand-prix.best';
