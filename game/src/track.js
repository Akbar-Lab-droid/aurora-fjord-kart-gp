// The Aurora Fjord circuit: a closed loop of road segments built from
// straights, sweepers, hairpins and hills, dressed with pines, lanterns,
// grandstands, item lanterns, coins and boost pads.

import { SEG_LEN, RUMBLE } from './config.js';

const LENGTH = { NONE: 0, SHORT: 25, MEDIUM: 50, LONG: 90 };
const CURVE = { NONE: 0, EASY: 2, MEDIUM: 4, HARD: 6 };
const HILL = { NONE: 0, LOW: 20, MEDIUM: 40, HIGH: 62 };

let segments = [];
let trackLength = 0;

function lastY() {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { y: lastY(), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],   // roadside dressing: { kind, offset }
    pickups: [],   // { kind: 'item'|'coin'|'boost', offset, taken, respawn }
    karts: [],
    color: Math.floor(n / RUMBLE) % 2 ? 'dark' : 'light',
    fog: 0, clip: 0, looped: false,
  });
}

function addRoad(enter, hold, leave, curve, y) {
  const startY = lastY();
  const endY = startY + y * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++)
    addSegment(curve * (n / enter), startY + (endY - startY) * (n / total));
  for (let n = 0; n < hold; n++)
    addSegment(curve, startY + (endY - startY) * ((enter + n) / total));
  for (let n = 0; n < leave; n++)
    addSegment(curve * (1 - n / leave), startY + (endY - startY) * ((enter + hold + n) / total));
}

const straight = (n) => addRoad(n, n, n, CURVE.NONE, HILL.NONE);
const curveRoad = (n, curve, hill) => addRoad(n, n, n, curve, hill);
const hillRoad = (n, hill) => addRoad(n, n, n, CURVE.NONE, hill);

function addSprite(index, kind, offset) {
  segments[index % segments.length].sprites.push({ kind, offset });
}
function addPickup(index, kind, offset) {
  segments[index % segments.length].pickups.push({ kind, offset, taken: false, respawn: 0 });
}

// Deterministic pseudo-random so every load builds the same fjord.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function buildTrack() {
  segments = [];
  // Start straight under the gantry, then the fjord loop: a climb past
  // the lantern village, two hairpins over the water, an S-bend through
  // the pines, and a fast downhill run back to the line.
  straight(LENGTH.MEDIUM);
  curveRoad(LENGTH.MEDIUM, CURVE.EASY, HILL.LOW);
  hillRoad(LENGTH.MEDIUM, HILL.MEDIUM);
  curveRoad(LENGTH.LONG, CURVE.MEDIUM, -HILL.LOW);
  straight(LENGTH.SHORT);
  curveRoad(LENGTH.MEDIUM, -CURVE.HARD, HILL.NONE);      // hairpin left
  curveRoad(LENGTH.MEDIUM, CURVE.EASY, HILL.HIGH);
  hillRoad(LENGTH.LONG, -HILL.MEDIUM);
  curveRoad(LENGTH.LONG, -CURVE.MEDIUM, HILL.NONE);
  curveRoad(LENGTH.MEDIUM, CURVE.HARD, HILL.LOW);        // hairpin right
  straight(LENGTH.SHORT);
  curveRoad(LENGTH.SHORT, -CURVE.EASY, -HILL.LOW);       // S-bend
  curveRoad(LENGTH.SHORT, CURVE.EASY, HILL.NONE);
  curveRoad(LENGTH.LONG, -CURVE.EASY, -HILL.HIGH);       // downhill sweeper
  straight(LENGTH.MEDIUM);
  curveRoad(LENGTH.MEDIUM, CURVE.MEDIUM, HILL.NONE);
  straight(LENGTH.SHORT);

  // Close the loop smoothly back to the start height.
  const total = segments.length;
  const drop = lastY();
  for (let n = 0; n < total; n++) {
    const t = n / total;
    segments[n].p1.world.y -= drop * t;
    segments[n].p2.world.y -= drop * ((n + 1) / total);
  }
  trackLength = total * SEG_LEN;

  dressTrack();
  placePickups();
  return { segments, trackLength };
}

function dressTrack() {
  const rand = rng(20261223);
  const total = segments.length;
  for (let n = 0; n < total; n++) {
    // Lanterns line both edges every few segments — the track's signature.
    if (n % 5 === 0) { addSprite(n, 'lantern', -1.32); addSprite(n, 'lantern', 1.32); }
    // Two staggered rows of snowy pines crowd both verges.
    if (n % 7 === 3) addSprite(n, 'pine', -(2.0 + rand() * 1.6));
    if (n % 7 === 6) addSprite(n, 'pine', 2.0 + rand() * 1.6);
    if (n % 13 === 8) addSprite(n, 'pine', -(3.6 + rand() * 2.2));
    if (n % 13 === 11) addSprite(n, 'pine', 3.6 + rand() * 2.2);
    // Lit fjord cabins with smoking chimneys dot the shore.
    if (n % 47 === 20) addSprite(n, 'cabin', (Math.floor(n / 47) % 2 ? -1 : 1) * 3.2);
    if (n % 37 === 12) addSprite(n, 'rock', (rand() < 0.5 ? -1 : 1) * (2.4 + rand() * 1.4));
    if (n % 53 === 20) addSprite(n, 'sign', 1.7);
    if (n % 29 === 10) { addSprite(n, 'banner', -1.85); addSprite(n, 'banner', 1.85); }
  }
  // Bunting arches dress the corners and item rows.
  for (const frac of [0.16, 0.315, 0.44, 0.535, 0.66, 0.86])
    addSprite(Math.floor(total * frac), 'arch', 0);
  // Start/finish dressing: gantry, grandstands, banner poles — plus
  // stands at the fast sweeper and the second item row so the whole
  // lap feels like a festival, not just the home straight.
  addSprite(2, 'gantry', 0);
  for (const n of [6, 14,
                   Math.floor(total * 0.325), Math.floor(total * 0.528)]) {
    addSprite(n, 'stand', -3.7);
    addSprite(n + 3, 'stand', 3.7);
  }
  for (const n of [4, 12, 20, total - 14]) {
    addSprite(n, 'banner', -1.8);
    addSprite(n, 'banner', 1.8);
  }
}

function placePickups() {
  const total = segments.length;
  // Item lanterns in rows of three across the road, five times a lap.
  for (const frac of [0.10, 0.32, 0.52, 0.72, 0.90]) {
    const base = Math.floor(total * frac);
    for (const off of [-0.55, 0, 0.55]) addPickup(base, 'item', off);
  }
  // Coin arcs on the racing line through the corners.
  for (const frac of [0.20, 0.44, 0.64, 0.84]) {
    const base = Math.floor(total * frac);
    for (let i = 0; i < 6; i++)
      addPickup(base + i * 2, 'coin', Math.sin(i / 5 * Math.PI) * 0.7 - 0.35);
  }
  // Boost pads on the two fast exits.
  for (const frac of [0.27, 0.78]) {
    const base = Math.floor(total * frac);
    addPickup(base, 'boost', -0.45);
    addPickup(base, 'boost', 0.45);
  }
}

export function findSegment(z) {
  return segments[Math.floor(z / SEG_LEN) % segments.length];
}
export function getSegments() { return segments; }
export function getTrackLength() { return trackLength; }
