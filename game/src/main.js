// Aurora Fjord Kart GP — race director. Owns the game state machine
// (title → countdown → racing → results), the player's driving model
// with drift-boost, seven AI rivals with rubber-banding and item use,
// pickups, laps, positions and the finish.

import {
  VIEW_W, VIEW_H, SEG_LEN, ROAD_W, PLAYER_Z, MAX_SPEED, ACCEL, BRAKE, DECEL,
  OFFROAD_DECEL, OFFROAD_LIMIT, CENTRIFUGAL, TOTAL_LAPS, RACERS, ITEMS, clamp, increase, overlap,
} from './config.js';
import { buildTrack, findSegment } from './track.js';
import { drawSky, drawRoad, drawPlayerKart, drawFireworks } from './render.js';
import { drawHud, drawCountdown, drawTitle, drawResults, drawPaused } from './hud.js';
import { initInput, keys, takeItemPress, takeConfirm, clearQueues } from './input.js';
import { initAudio, engineSound, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const { segments, trackLength } = buildTrack();
segments[0].startLine = true;
segments[1].startLine = true;

// Minimap outline: integrate segment curves into a closed loop, normalised.
const minimap = (() => {
  let x = 0, y = 0, heading = -Math.PI / 2;
  const pts = [];
  for (const seg of segments) {
    heading += seg.curve * 0.01;
    x += Math.cos(heading); y += Math.sin(heading);
    pts.push([x, y]);
  }
  // Spread the closure error evenly so the outline is a true loop.
  const [ex, ey] = pts[pts.length - 1];
  pts.forEach((p, i) => { const t = i / (pts.length - 1); p[0] -= ex * t; p[1] -= ey * t; });
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  return pts.map(([px, py]) => [(px - minX) / (maxX - minX || 1), (py - minY) / (maxY - minY || 1)]);
})();

const state = {
  phase: 'title',           // title | countdown | racing | finished
  paused: false,
  time: 0, raceTime: 0, countdownT: 0, lastCount: 4,
  position: 0, playerX: 0, speed: 0, steerVis: 0,
  lap: 1, lapStart: 0, bestLap: null, lastLap: null,
  coins: 0, item: null, pendingItem: null, rouletteT: 0,
  boostT: 0, shieldT: 0, magnetT: 0, spinT: 0,
  driftCharge: 0, drifting: false, offroad: false, slipstream: 0, celebrate: false,
  message: '', messageT: 0, skyOffset: 0, hillOffset: 0,
  finishPosition: null, confetti: [],
};

let rivals = [];
function resetRace() {
  state.position = 0; state.playerX = 0.0; state.speed = 0;
  state.lap = 1; state.raceTime = 0; state.lapStart = 0;
  state.bestLap = null; state.coins = 0; state.item = null;
  state.pendingItem = null; state.rouletteT = 0; state.slipstream = 0;
  state.celebrate = false;
  state.boostT = state.shieldT = state.magnetT = state.spinT = 0;
  state.driftCharge = 0; state.finishPosition = null; state.confetti = [];
  for (const seg of segments) for (const pk of seg.pickups) { pk.taken = false; pk.respawn = 0; }
  // Starting grid: two columns ahead of the player, who starts 8th and
  // must fight through the field — comebacks are the fun part.
  rivals = RACERS.slice(1).map((racer, i) => ({
    racerIndex: i + 1, isPlayer: false,
    z: (i + 1) * SEG_LEN * 7, offset: (i % 2 ? 0.45 : -0.45),
    speed: 0, lap: 1, total: (i + 1) * SEG_LEN * 7,
    boostT: 0, shieldT: 0, frozenT: 0, spinT: 0,
    itemT: 6 + i * 2.7, wobble: i * 1.7, finished: false, finishTime: null,
  }));
}
resetRace();

function playerTotal() { return (state.lap - 1) * trackLength + state.position + PLAYER_Z; }
function standings() {
  const rows = rivals.map(r => ({
    name: RACERS[r.racerIndex].name, color: RACERS[r.racerIndex].kart,
    total: r.total, isPlayer: false, finished: r.finished, finishTime: r.finishTime,
  }));
  rows.push({ name: 'YOU', color: RACERS[0].kart, total: playerTotal(), isPlayer: true,
              finished: state.finishPosition !== null, finishTime: state.raceTime });
  rows.sort((a, b) => (b.finished - a.finished) ||
    (a.finished ? a.finishTime - b.finishTime : b.total - a.total));
  return rows;
}
function racePosition() {
  return standings().findIndex(r => r.isPlayer) + 1;
}
function showMessage(msg, secs = 2.2) { state.message = msg; state.messageT = secs; }

function startRace() {
  resetRace();
  state.phase = 'countdown';
  state.countdownT = 3.6; state.lastCount = 4;
  clearQueues();
}

function useItem() {
  if (!state.item || state.phase !== 'racing') return;
  const item = state.item; state.item = null;
  if (item === 'ember') { state.boostT = Math.max(state.boostT, 2.4); sfx.boost(); showMessage('🔥 EMBER BOOST!'); }
  if (item === 'bubble') { state.shieldT = 9; sfx.shield(); showMessage('🫧 BUBBLE SHIELD!'); }
  if (item === 'magnet') { state.magnetT = 10; sfx.item(); showMessage('🧲 COIN MAGNET!'); }
  if (item === 'frost') {
    sfx.frost();
    const ahead = rivals.filter(r => !r.finished && r.total > playerTotal())
                        .sort((a, b) => a.total - b.total)[0];
    if (ahead && ahead.shieldT <= 0) {
      ahead.frozenT = 2.6;
      showMessage(`❄️ ${RACERS[ahead.racerIndex].name} FROZEN!`);
    } else showMessage('❄️ FROST LANTERN!');
  }
}

function grantItem() {
  const pos = racePosition();
  // Comeback weighting: trailing racers draw stronger items.
  const pool = pos >= 6 ? ['ember', 'ember', 'frost', 'magnet']
             : pos >= 3 ? ['ember', 'bubble', 'frost', 'magnet']
             : ['bubble', 'magnet', 'ember'];
  state.pendingItem = pool[Math.floor(Math.random() * pool.length)];
  state.rouletteT = 0.95;
  sfx.item();
}

function updatePlayer(dt) {
  const playerSegment = findSegment(state.position + PLAYER_Z);
  const speedRatio = state.speed / MAX_SPEED;
  const dx = dt * 2.1 * speedRatio;
  const startPosition = state.position;

  let steer = (keys.left ? -1 : 0) + (keys.right ? 1 : 0) + (mouse.mouseSteer || 0);
  steer = clamp(steer, -1, 1);
  state.steerVis += (steer - state.steerVis) * Math.min(1, dt * 10);

  const wantDrift = keys.drift && steer !== 0 && speedRatio > 0.42 && state.spinT <= 0;
  if (wantDrift) {
    state.drifting = true;
    state.driftCharge = Math.min(1.25, state.driftCharge + dt * 0.62);
    state.playerX += steer * dx * 1.45;
  } else {
    if (state.drifting && state.driftCharge >= 1) {
      state.boostT = Math.max(state.boostT, 1.5); sfx.drift(); showMessage('💨 DRIFT BOOST!', 1.4);
    }
    state.drifting = false;
    state.driftCharge = Math.max(0, state.driftCharge - dt * 2.2);
    state.playerX += steer * dx;
  }
  state.playerX -= dx * speedRatio * playerSegment.curve * CENTRIFUGAL;

  if (state.spinT > 0) {
    state.spinT -= dt;
    state.speed = Math.max(0, state.speed + BRAKE * 0.55 * dt);
  } else if (keys.up) {
    state.speed += ACCEL * dt;
  } else if (keys.down) {
    state.speed += BRAKE * dt;
  } else {
    state.speed += DECEL * dt;
  }
  if (state.boostT > 0) {
    state.boostT -= dt;
    state.speed += ACCEL * 1.7 * dt;
  }
  const topSpeed = MAX_SPEED * (state.boostT > 0 ? 1.32 : 1) * (1 + Math.min(state.coins, 20) * 0.004);
  state.offroad = Math.abs(state.playerX) > 1;
  if (state.offroad && state.speed > OFFROAD_LIMIT) state.speed += OFFROAD_DECEL * dt;
  state.speed = clamp(state.speed, 0, topSpeed);
  state.playerX = clamp(state.playerX, -2.4, 2.4);
  state.position = increase(state.position, dt * state.speed, trackLength);

  // Lap crossing: wrapped past the start line.
  if (state.position < startPosition - trackLength / 2 && state.phase === 'racing') {
    const lapTime = state.raceTime - state.lapStart;
    if (state.lap >= 1 && lapTime > 5) {
      state.lastLap = lapTime;
      if (!state.bestLap || lapTime < state.bestLap) state.bestLap = lapTime;
    }
    state.lapStart = state.raceTime;
    state.lap++;
    if (state.lap > TOTAL_LAPS) finishRace();
    else if (state.lap === TOTAL_LAPS) { showMessage('🏁 FINAL LAP!'); sfx.lap(); }
    else { showMessage(`LAP ${state.lap}/${TOTAL_LAPS}`); sfx.lap(); }
  }

  // Slipstream: sit in a rival's wake to charge a wind boost.
  const wake = rivals.some(r => {
    const gap = r.total - playerTotal();
    return gap > SEG_LEN * 1.5 && gap < SEG_LEN * 15
        && Math.abs(r.offset - state.playerX) < 0.38 && speedRatio > 0.5;
  });
  state.slipstream = clamp(state.slipstream + (wake ? dt * 0.55 : -dt * 0.8), 0, 1);
  if (state.slipstream >= 1) {
    state.slipstream = 0.35;
    state.boostT = Math.max(state.boostT, 1.1);
    showMessage('💨 SLIPSTREAM BOOST!', 1.4); sfx.drift();
  }

  collectPickups(playerSegment);
  collideRivals(playerSegment);
  if (takeItemPress()) useItem();
}

function collectPickups(playerSegment) {
  for (const pk of playerSegment.pickups) {
    if (pk.taken) continue;
    const reach = pk.kind === 'coin' && state.magnetT > 0 ? 1.6 : 0.42;
    if (!overlap(state.playerX, 0.55, pk.offset, 0.5, reach / 0.42)) continue;
    if (pk.kind === 'item') {
      if (state.item || state.pendingItem) continue;
      pk.taken = true; pk.respawn = 9; grantItem();
    } else if (pk.kind === 'coin') {
      pk.taken = true; pk.respawn = 14; state.coins++; sfx.coin();
      if (state.coins % 10 === 0) showMessage(`★ ${state.coins} COINS — TOP SPEED UP!`, 1.6);
    } else if (pk.kind === 'boost') {
      if (state.boostT < 0.9) { state.boostT = 1.15; sfx.boost(); }
    }
  }
}

function collideRivals(playerSegment) {
  for (const kart of playerSegment.karts) {
    if (kart.isPlayer) continue;
    if (!overlap(state.playerX, 0.52, kart.offset, 0.52, 0.85)) continue;
    if (state.speed > kart.speed) {
      if (state.shieldT > 0 || state.boostT > 0) {
        if (kart.spinT <= 0 && kart.shieldT <= 0) { kart.spinT = 1.1; showMessage(`💥 ${RACERS[kart.racerIndex].name} SPUN OUT!`, 1.6); sfx.bump(); }
      } else {
        state.speed = kart.speed * 0.92;
        state.playerX += (state.playerX < kart.offset ? -1 : 1) * 0.06;
        sfx.bump();
      }
    }
  }
}

function updateRivals(dt) {
  const pTotal = playerTotal();
  for (const r of rivals) {
    if (r.finished) { r.speed = Math.max(0, r.speed - ACCEL * dt); }
    else {
      const seg = findSegment(r.z);
      let target = MAX_SPEED * RACERS[r.racerIndex].skill;
      // Mild rubber-banding keeps the pack honest but beatable.
      const gap = r.total - pTotal;
      if (gap > trackLength * 0.22) target *= 0.94;
      if (gap < -trackLength * 0.18) target *= 1.045;
      if (Math.abs(seg.curve) >= 6) target *= 0.82;
      else if (Math.abs(seg.curve) >= 4) target *= 0.90;
      if (r.boostT > 0) { r.boostT -= dt; target *= 1.28; }
      if (r.shieldT > 0) r.shieldT -= dt;
      if (r.frozenT > 0) { r.frozenT -= dt; target = 0; }
      if (r.spinT > 0) { r.spinT -= dt; target *= 0.25; }
      const rate = r.speed < target ? ACCEL * 0.92 : BRAKE * 0.8;
      r.speed = clamp(r.speed + rate * dt, 0, MAX_SPEED * 1.3);
      // Racing line: drift toward the inside of the coming curve, wobble a little.
      const lineTarget = clamp(-seg.curve * 0.11, -0.62, 0.62) + Math.sin(state.time * 0.7 + r.wobble) * 0.14;
      r.offset += clamp(lineTarget - r.offset, -dt * 0.55, dt * 0.55);
      // AI items: boost when trailing, shield when leading, frost rarely.
      r.itemT -= dt;
      if (r.itemT <= 0) {
        r.itemT = 9 + Math.random() * 9;
        const roll = Math.random();
        if (roll < 0.45) r.boostT = 1.8;
        else if (roll < 0.75) r.shieldT = 7;
        else if (r.total < pTotal && pTotal - r.total < trackLength * 0.12 && state.shieldT <= 0 && state.phase === 'racing') {
          state.spinT = Math.max(state.spinT, 0.9);
          showMessage(`❄️ ${RACERS[r.racerIndex].name}'S FROST LANTERN HIT YOU!`, 1.8);
          sfx.spin();
        }
      }
    }
    const oldZ = r.z;
    r.z = increase(r.z, dt * r.speed, trackLength);
    r.total += dt * r.speed;
    if (r.z < oldZ - trackLength / 2) {
      r.lap++;
      if (r.lap > TOTAL_LAPS && !r.finished) { r.finished = true; r.finishTime = state.raceTime; }
    }
  }
  // Place rivals into segments for rendering/collision.
  for (const seg of segments) seg.karts.length = 0;
  for (const r of rivals) findSegment(r.z).karts.push(r);
}

function finishRace() {
  state.phase = 'finished';
  state.finishPosition = racePosition();
  sfx.fanfare();
  for (let i = 0; i < 160; i++) {
    state.confetti.push({
      x: Math.random() * VIEW_W, y: -20 - Math.random() * 260,
      vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 130,
      size: 5 + Math.random() * 7, rot: Math.random() * Math.PI,
      color: ['#ffd94d', '#ff5d8f', '#3fa7ff', '#39d98a', '#7fe7ff'][i % 5],
    });
  }
}

function update(dt) {
  state.time += dt;
  if (state.messageT > 0) state.messageT -= dt;
  for (const seg of segments)
    for (const pk of seg.pickups)
      if (pk.taken && pk.respawn > 0) { pk.respawn -= dt; if (pk.respawn <= 0) pk.taken = false; }
  if (state.shieldT > 0) state.shieldT -= dt;
  if (state.magnetT > 0) state.magnetT -= dt;
  if (state.rouletteT > 0) {
    state.rouletteT -= dt;
    if (state.rouletteT <= 0 && state.pendingItem) {
      state.item = state.pendingItem; state.pendingItem = null;
      showMessage(`${ITEMS[state.item].icon} ${ITEMS[state.item].name.toUpperCase()}!`, 1.5);
      sfx.item();
    }
  }

  const speedRatio = state.speed / MAX_SPEED;
  const baseSegment = findSegment(state.position);
  state.skyOffset += baseSegment.curve * speedRatio * dt * 14;
  state.hillOffset += baseSegment.curve * speedRatio * dt * 42;

  if (state.phase === 'title') {
    // Attract mode: the camera cruises the circuit behind the title.
    state.position = increase(state.position, dt * MAX_SPEED * 0.42, trackLength);
    state.speed = MAX_SPEED * 0.42;
    updateRivals(dt * 0.0 + dt); // rivals idle on the grid, placed for the shot
    if (takeConfirm()) startRace();
  } else if (state.phase === 'countdown') {
    state.countdownT -= dt;
    const n = Math.ceil(state.countdownT - 0.6);
    if (n !== state.lastCount && n >= 0) {
      state.lastCount = n;
      if (n > 0) sfx.beep(); else { sfx.go(); showMessage('GO! GO! GO!', 1.2); }
    }
    if (state.countdownT <= 0.6) {
      state.phase = 'racing';
      if (keys.up) { state.boostT = 0.9; showMessage('🚀 PERFECT LAUNCH!', 1.4); }
    }
    updateRivals(0);
  } else if (state.phase === 'racing') {
    state.raceTime += dt;
    updatePlayer(dt);
    updateRivals(dt);
  } else if (state.phase === 'finished') {
    state.speed = Math.max(0, state.speed - DECEL * -1 * dt * 0.4);
    state.position = increase(state.position, dt * state.speed, trackLength);
    updateRivals(dt);
    for (const c of state.confetti) {
      c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 4;
      if (c.y > VIEW_H + 20) { c.y = -20; c.x = Math.random() * VIEW_W; }
    }
    if (takeConfirm()) startRace();
  }
  engineSound(state.speed / MAX_SPEED, state.phase === 'racing' || state.phase === 'countdown');
}

function hudState() {
  const rows = standings();
  const pos = rows.findIndex(r => r.isPlayer) + 1;
  const dots = rivals.map(r => {
    const [x, y] = minimap[Math.floor(r.z / SEG_LEN) % segments.length];
    return { x, y, color: RACERS[r.racerIndex].kart, isPlayer: false };
  });
  const [px, py] = minimap[Math.floor((state.position + PLAYER_Z) / SEG_LEN) % segments.length];
  dots.push({ x: px, y: py, color: RACERS[0].kart, isPlayer: true });
  const rouletteKeys = Object.keys(ITEMS);
  return {
    phase: state.phase, time: state.time,
    lap: state.lap, raceTime: state.raceTime, bestLap: state.bestLap,
    lapProgress: state.lap === 1 && state.position > trackLength / 2 ? 0 : state.position / trackLength,
    rouletteIcon: state.rouletteT > 0
      ? rouletteKeys[Math.floor(state.time * 11) % rouletteKeys.length] : null,
    slipstream: state.slipstream, magnetT: state.magnetT, shieldT: state.shieldT,
    position: pos, aheadName: pos > 1 ? rows[pos - 2].name : '',
    coins: state.coins, item: state.item, speedRatio: state.speed / MAX_SPEED,
    boostT: state.boostT, message: state.message, messageT: state.messageT,
    driftCharge: state.drifting ? state.driftCharge : 0,
    minimap, minimapDots: dots,
    standings: rows.map((r, i) => ({
      name: r.name, color: r.color, isPlayer: r.isPlayer,
      gap: i === 0 ? '★ leader' : r.finished ? `${r.finishTime.toFixed(1)}s` : `-${Math.max(0, Math.round((rows[0].total - r.total) / MAX_SPEED * 10) / 10)}s`,
    })),
  };
}

function render() {
  drawSky(ctx, state.time, state.skyOffset, state.hillOffset);
  drawRoad(ctx, {
    segments, trackLength, position: state.position,
    playerX: state.playerX, time: state.time, racers: RACERS,
    namePlates: state.phase !== 'title',
    countdown: state.phase === 'countdown'
      ? Math.min(5, Math.max(1, Math.ceil(state.countdownT - 0.6) * 2 - 1)) : 0,
  });
  if (state.celebrate || state.phase === 'finished') drawFireworks(ctx, state.time);
  if (state.phase !== 'title') {
    drawPlayerKart(ctx, {
      speedRatio: state.speed / MAX_SPEED, steer: state.steerVis,
      drift: state.drifting, driftCharge: state.driftCharge,
      boostT: state.boostT, shieldT: state.shieldT, slipstream: state.slipstream,
      spinT: state.spinT, offroad: state.offroad, racer: RACERS[0],
    }, state.time);
  }
  if (state.phase === 'racing' || state.phase === 'countdown' || state.phase === 'finished')
    drawHud(ctx, hudState());
  if (state.phase === 'countdown')
    drawCountdown(ctx, Math.max(0, Math.ceil(state.countdownT - 0.6)));
  if (state.phase === 'title') drawTitle(ctx, state.time);
  if (state.phase === 'finished') {
    for (const c of state.confetti) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.color; ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    }
    drawResults(ctx, { ...hudState(), position: state.finishPosition });
  }
  if (state.paused) drawPaused(ctx);
}

// Screenshot scenes (?shot=grid|race|item|finish): deterministic real
// renders of the game itself, used for the entry's screenshots.
function applyShotScene(name) {
  if (name === 'grid') {
    startRace(); state.phase = 'countdown'; state.countdownT = 3.4; state.lastCount = 3;
    state.position = trackLength - SEG_LEN * 23;
    rivals.forEach((r, i) => { r.z = increase(state.position, SEG_LEN * (7.2 + i * 2.4), trackLength); r.offset = i % 2 ? -0.38 : 0.38; r.total = playerTotal() + SEG_LEN * (7.2 + i * 2.4); });
    state.lap = 1; state.item = 'ember'; state.coins = 4;
  } else if (name === 'race') {
    startRace(); state.phase = 'racing';
    state.position = trackLength * 0.30; state.speed = MAX_SPEED * 0.94;
    state.lap = 2; state.raceTime = 96.4; state.bestLap = 47.2; state.coins = 13;
    state.item = 'frost'; state.boostT = 1.2; state.drifting = true; state.driftCharge = 0.82;
    state.slipstream = 0.85;
    state.playerX = -0.25; state.steerVis = -0.8;
    rivals.forEach((r, i) => {
      r.z = increase(state.position, SEG_LEN * (5.5 + i * 4.6), trackLength);
      r.offset = [-0.5, 0.4, -0.1, 0.6, -0.6, 0.15, -0.35][i];
      r.speed = MAX_SPEED * 0.9; r.boostT = i === 1 ? 1 : 0; r.shieldT = i === 3 ? 5 : 0;
      r.total = playerTotal() + (i < 2 ? SEG_LEN * (22 - i * 9) : -SEG_LEN * (14 + i * 11));
    });
    showMessage('LAP 2/3', 2);
  } else if (name === 'item') {
    startRace(); state.phase = 'racing';
    // Just before an item row, shield up, rivals close ahead.
    const rowSeg = Math.floor(segments.length * 0.52);
    state.position = rowSeg * SEG_LEN - SEG_LEN * 11;
    state.speed = MAX_SPEED * 0.88; state.lap = 2; state.raceTime = 71.8;
    state.bestLap = 46.9; state.coins = 17; state.shieldT = 6; state.item = null;
    state.pendingItem = 'ember'; state.rouletteT = 0.7;
    state.playerX = 0.1;
    rivals.forEach((r, i) => {
      r.z = increase(state.position, SEG_LEN * (15 + i * 5.5), trackLength);
      r.offset = [0.5, -0.45, 0.1, -0.6, 0.65, -0.15, 0.3][i];
      r.speed = MAX_SPEED * 0.9;
      r.total = playerTotal() + (i < 3 ? SEG_LEN * (30 - i * 8) : -SEG_LEN * (16 + i * 10));
    });
    showMessage('🫧 BUBBLE SHIELD!', 2);
  } else if (name === 'finish') {
    startRace(); state.phase = 'racing';
    state.position = trackLength - SEG_LEN * 14;
    state.speed = MAX_SPEED * 1.05; state.lap = 3; state.raceTime = 141.6;
    state.bestLap = 45.8; state.coins = 21; state.item = 'ember'; state.boostT = 1.6;
    state.celebrate = true;
    rivals.forEach((r, i) => {
      r.z = increase(state.position, SEG_LEN * (25 + i * 10), trackLength);
      r.offset = [-0.5, 0.45, -0.1, 0.6, -0.6, 0.2, -0.3][i];
      r.speed = MAX_SPEED * 0.92; r.total = 2 * trackLength + r.z; r.lap = 3;
    });
    // Player leads: totals behind the player's.
    rivals.forEach((r, i) => { r.total = playerTotal() - SEG_LEN * (18 + i * 16); });
    showMessage('🏁 FINAL LAP — YOU LEAD!', 2.4);
  }
  updateRivals(0);
}

const mouse = initInput(canvas, () => initAudio());
window.addEventListener('game-pause', () => { state.paused = !state.paused; });
window.addEventListener('game-restart', () => { if (state.phase !== 'title') startRace(); });

const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShotScene(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (!state.paused && !shot) update(dt);
  else if (shot) { state.time += dt; }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
