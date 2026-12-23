// Aurora Fjord Kart GP — shared constants for the whole game.
// One original night race under the aurora: eight karts, three laps,
// item lanterns to pick up, drift-boosts to earn, and a finish line
// you can cross first.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SEG_LEN = 200;          // world units per road segment
export const RUMBLE = 3;             // segments per colour band
export const ROAD_W = 2100;          // half-width of the road surface
export const LANES = 3;
export const DRAW_DIST = 110;        // segments drawn ahead
export const CAMERA_H = 1150;
export const CAMERA_DEPTH = 0.84;    // 1 / tan(fov/2)
export const PLAYER_Z = CAMERA_H * CAMERA_DEPTH;

export const MAX_SPEED = SEG_LEN * 62;       // world units per second
export const ACCEL = MAX_SPEED / 4.2;
export const BRAKE = -MAX_SPEED / 1.1;
export const DECEL = -MAX_SPEED / 6;
export const OFFROAD_DECEL = -MAX_SPEED / 1.4;
export const OFFROAD_LIMIT = MAX_SPEED / 4;
export const CENTRIFUGAL = 0.31;

export const TOTAL_LAPS = 3;
export const RACER_COUNT = 8;

export const ITEMS = {
  ember:  { name: 'Ember Boost',   icon: '🔥', color: '#ff9a3c' },
  bubble: { name: 'Bubble Shield', icon: '🫧', color: '#7fe7ff' },
  frost:  { name: 'Frost Lantern', icon: '❄️', color: '#bfe9ff' },
  magnet: { name: 'Coin Magnet',   icon: '🧲', color: '#ffd94d' },
};

// The eight racers: name, kart colour, helmet colour, top-speed
// factor and the number painted on the driver's back.
export const RACERS = [
  { name: 'YOU',   kart: '#ffcf3f', helmet: '#e63b2e', skill: 1.00, num: 1 },
  { name: 'SIV',   kart: '#ff5d8f', helmet: '#7b2ff7', skill: 0.985, num: 2 },
  { name: 'BJORN', kart: '#3fa7ff', helmet: '#123a6d', skill: 0.975, num: 3 },
  { name: 'MIRA',  kart: '#39d98a', helmet: '#0c5c38', skill: 0.965, num: 4 },
  { name: 'OTTO',  kart: '#ff7a3c', helmet: '#5c2a0c', skill: 0.955, num: 5 },
  { name: 'FREYA', kart: '#b78bff', helmet: '#3d1a78', skill: 0.945, num: 6 },
  { name: 'KAI',   kart: '#2ee6d6', helmet: '#075e57', skill: 0.935, num: 7 },
  { name: 'NOVA',  kart: '#f2f2f2', helmet: '#22264a', skill: 0.925, num: 8 },
];

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const overlap = (x1, w1, x2, w2, pct = 1) => {
  const half = (pct / 2);
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
};
export const increase = (start, inc, max) => {
  let r = start + inc;
  while (r >= max) r -= max;
  while (r < 0) r += max;
  return r;
};
export const fmtTime = (t) => {
  if (!isFinite(t)) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};
