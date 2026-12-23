// Heads-up display and full-screen panels: lap counter with a lap
// progress bar, race position, a broadcast standings tower with gaps,
// coins, the item slot with its roulette spin, minimap, speedometer,
// slipstream and drift-charge meters, countdown, title and results.

import { VIEW_W, VIEW_H, TOTAL_LAPS, ITEMS, fmtTime, clamp } from './config.js';

function panel(ctx, x, y, w, h, r = 14) {
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, 'rgba(13,24,58,0.82)');
  grad.addColorStop(1, 'rgba(7,13,36,0.78)');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(127,231,255,0.50)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(46,230,214,0.85)'; // aurora accent along the top
  ctx.beginPath(); ctx.roundRect(x + 14, y, w - 28, 3, 1.5); ctx.fill();
}

function text(ctx, str, x, y, size, color = '#eafff8', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4,8,24,0.65)';
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, s) {
  // Lap counter, top-left — big and unmissable, with lap progress.
  panel(ctx, 22, 20, 232, 104);
  text(ctx, `LAP ${Math.min(s.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 40, 50, 40, '#ffd94d');
  text(ctx, `TIME ${fmtTime(s.raceTime)}`, 40, 86, 19, '#bfe9ff', 'left', 700);
  if (s.bestLap) text(ctx, `BEST ${fmtTime(s.bestLap)}`, 150, 86, 17, '#8affd1', 'left', 700);
  ctx.fillStyle = 'rgba(191,233,255,0.22)';
  ctx.beginPath(); ctx.roundRect(40, 104, 196, 8, 4); ctx.fill();
  ctx.fillStyle = '#2ee6d6';
  ctx.beginPath(); ctx.roundRect(40, 104, 196 * clamp(s.lapProgress || 0, 0, 1), 8, 4); ctx.fill();

  // Race position, top-centre.
  panel(ctx, VIEW_W / 2 - 92, 20, 184, 104);
  const suffix = ['st', 'nd', 'rd'][s.position - 1] || 'th';
  text(ctx, `${s.position}${suffix}`, VIEW_W / 2 - 8, 56, 52, s.position === 1 ? '#ffd94d' : '#eafff8', 'center', 900);
  text(ctx, 'of 8', VIEW_W / 2 + 52, 64, 20, '#bfe9ff', 'left', 700);
  text(ctx, s.position === 1 ? '★ LEADING ★' : `chasing ${s.aheadName || ''}`, VIEW_W / 2, 94, 16, '#8affd1', 'center', 700);

  // Coins + item slot, top-right. The slot spins through the item
  // roulette for a moment after a pickup before settling.
  panel(ctx, VIEW_W - 254, 20, 232, 104);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(VIEW_W - 222, 52, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9930a'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '★', VIEW_W - 222, 53, 17, '#c9930a', 'center', 900);
  text(ctx, `${s.coins}`, VIEW_W - 198, 52, 34, '#ffd94d');
  text(ctx, 'coins', VIEW_W - 236, 88, 15, '#bfe9ff', 'left', 700);
  const item = s.item ? ITEMS[s.item] : null;
  const roulette = s.rouletteIcon ? ITEMS[s.rouletteIcon] : null;
  ctx.strokeStyle = roulette ? '#ffd94d' : item ? item.color : 'rgba(191,233,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(VIEW_W - 118, 34, 64, 64, 12); ctx.stroke();
  if (roulette) {
    text(ctx, roulette.icon, VIEW_W - 86, 62, 36, '#fff', 'center');
    text(ctx, 'ITEM…', VIEW_W - 86, 90, 12, '#ffd94d', 'center', 800);
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.5;
    const a0 = (s.time || 0) * 9;
    ctx.beginPath(); ctx.arc(VIEW_W - 86, 66, 38, a0, a0 + Math.PI * 1.25); ctx.stroke();
  } else if (item) {
    text(ctx, item.icon, VIEW_W - 86, 62, 38, '#fff', 'center');
    text(ctx, 'SPACE', VIEW_W - 86, 90, 12, item.color, 'center', 700);
  } else {
    text(ctx, '?', VIEW_W - 86, 66, 34, 'rgba(191,233,255,0.4)', 'center', 900);
  }
  if (s.magnetT > 0) text(ctx, `🧲 ${Math.ceil(s.magnetT)}s`, VIEW_W - 236, 108, 14, '#ffd94d', 'left', 700);
  if (s.shieldT > 0) text(ctx, `🫧 ${Math.ceil(s.shieldT)}s`, VIEW_W - 168, 108, 14, '#7fe7ff', 'left', 700);

  if (s.phase === 'racing' || s.phase === 'finished') drawStandingsTower(ctx, s);
  drawMinimap(ctx, s);
  drawSpeedometer(ctx, s);

  if (s.message && s.messageT > 0) {
    const a = clamp(s.messageT, 0, 1);
    ctx.globalAlpha = a;
    text(ctx, s.message, VIEW_W / 2, 176, 44, '#ffd94d', 'center', 900);
    ctx.globalAlpha = 1;
  }
  if (s.slipstream > 0.12) {
    panel(ctx, 22, 408, 212, 32, 16);
    ctx.fillStyle = 'rgba(87,200,255,0.35)';
    ctx.beginPath(); ctx.roundRect(28, 414, 200, 20, 10); ctx.fill();
    ctx.fillStyle = '#57c8ff';
    ctx.beginPath(); ctx.roundRect(28, 414, 200 * clamp(s.slipstream, 0, 1), 20, 10); ctx.fill();
    text(ctx, s.slipstream >= 0.98 ? '💨 SLIPSTREAM BOOST!' : '💨 SLIPSTREAM', 128, 425, 14, '#eafff8', 'center', 900);
  }
  if (s.driftCharge > 0.05) {
    const dy = s.slipstream > 0.12 ? 448 : 408;
    panel(ctx, 22, dy, 212, 32, 16);
    ctx.fillStyle = s.driftCharge >= 1 ? '#ff9a3c' : s.driftCharge > 0.55 ? '#ffd94d' : '#57c8ff';
    ctx.beginPath();
    ctx.roundRect(28, dy + 6, 200 * clamp(s.driftCharge, 0, 1), 20, 10);
    ctx.fill();
    text(ctx, s.driftCharge >= 1 ? '🔥 DRIFT BOOST READY!' : 'DRIFTING…', 128, dy + 17, 14, '#eafff8', 'center', 900);
  }
}

// Broadcast-style standings tower: position, colour chip, name and gap
// to the leader for all eight racers, the player's row highlighted.
function drawStandingsTower(ctx, s) {
  const x = 22, y = 138, w = 212, rowH = 27;
  panel(ctx, x, y, w, 34 + rowH * 8 + 8);
  text(ctx, '🏁 STANDINGS', x + 16, y + 19, 16, '#7fe7ff', 'left', 900);
  s.standings.forEach((row, i) => {
    const ry = y + 34 + i * rowH + rowH / 2;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,217,77,0.22)';
      ctx.beginPath(); ctx.roundRect(x + 7, ry - rowH / 2 + 2, w - 14, rowH - 4, 7); ctx.fill();
    }
    text(ctx, `${i + 1}`, x + 18, ry, 16, i === 0 ? '#ffd94d' : '#bfe9ff', 'left', 900);
    ctx.fillStyle = row.color;
    ctx.beginPath(); ctx.arc(x + 48, ry, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(4,8,24,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, row.name, x + 62, ry, 16, row.isPlayer ? '#ffd94d' : '#eafff8', 'left', 800);
    text(ctx, i === 0 ? 'leader' : row.gap, x + w - 14, ry, 14, '#8affd1', 'right', 700);
  });
}

function drawSpeedometer(ctx, s) {
  const cx = VIEW_W - 118, cy = VIEW_H - 104, r = 76;
  panel(ctx, cx - r - 14, cy - r - 14, (r + 14) * 2, (r + 14) * 2, 20);
  for (let i = 0; i <= 10; i++) { // tick marks around the dial
    const a = Math.PI * 0.75 + Math.PI * 1.5 * i / 10;
    ctx.strokeStyle = i >= 8 ? '#ff9a3c' : 'rgba(191,233,255,0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 20), cy + Math.sin(a) * (r - 20));
    ctx.lineTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(191,233,255,0.3)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(cx, cy, r - 8, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = s.boostT > 0 ? '#ff9a3c' : '#2ee6d6';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 8, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * clamp(s.speedRatio, 0, 1.15) / 1.15);
  ctx.stroke();
  text(ctx, `${Math.round(s.speedRatio * 148)}`, cx, cy - 10, 44, s.boostT > 0 ? '#ffb03a' : '#eafff8', 'center', 900);
  text(ctx, s.boostT > 0 ? '🔥 BOOST!' : 'km/h', cx, cy + 26, 16, s.boostT > 0 ? '#ffb03a' : '#bfe9ff', 'center', 700);
}

// Stylised loop of the circuit with a dot per kart.
function drawMinimap(ctx, s) {
  const x = VIEW_W - 254, y = 138, w = 232, h = 150;
  panel(ctx, x, y, w, h);
  text(ctx, 'AURORA FJORD CIRCUIT', x + w / 2, y + 18, 13, '#bfe9ff', 'center', 700);
  const pts = s.minimap;
  ctx.strokeStyle = '#8fb8dd'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i % 9 !== 0) return; // sampled outline: same loop, far fewer points
    const X = x + 18 + px * (w - 36), Y = y + 34 + py * (h - 48);
    i === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#2a3050'; ctx.lineWidth = 3; ctx.stroke();
  // Start line tick
  const [sx, sy] = pts[0];
  ctx.fillStyle = '#f6f9ff';
  ctx.fillRect(x + 18 + sx * (w - 36) - 2, y + 34 + sy * (h - 48) - 7, 4, 14);
  for (const dot of s.minimapDots) {
    const X = x + 18 + dot.x * (w - 36), Y = y + 34 + dot.y * (h - 48);
    ctx.fillStyle = dot.color;
    ctx.strokeStyle = dot.isPlayer ? '#fff' : 'rgba(4,8,24,0.7)';
    ctx.lineWidth = dot.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(X, Y, dot.isPlayer ? 7 : 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

export function drawCountdown(ctx, n) {
  ctx.fillStyle = 'rgba(5,8,26,0.30)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const label = n > 0 ? String(n) : 'GO!';
  text(ctx, label, VIEW_W / 2, VIEW_H * 0.36, 150, n > 0 ? '#ffd94d' : '#39d98a', 'center', 900);
  // Start-light row mirroring the gantry pod.
  for (let i = 0; i < 5; i++) {
    const lx = VIEW_W / 2 - 88 + i * 44, ly = VIEW_H * 0.36 + 96;
    const lit = n > 0 ? i < [0, 5, 4, 2][n] : true;
    ctx.fillStyle = 'rgba(7,13,36,0.8)';
    ctx.beginPath(); ctx.arc(lx, ly, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lit ? (n > 0 ? '#ff3b30' : '#2ee66b') : '#2a3050';
    ctx.beginPath(); ctx.arc(lx, ly, 12, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, 'Hold ↑ to launch — release a drift with SHIFT for boost', VIEW_W / 2, VIEW_H * 0.36 + 140, 24, '#eafff8', 'center', 700);
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(5,8,26,0.38)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '★ AURORA FJORD ★', VIEW_W / 2, 138, 76, '#7fe7ff', 'center', 900);
  text(ctx, 'KART GP', VIEW_W / 2, 216, 96, '#ffd94d', 'center', 900);
  text(ctx, 'Eight karts. Three laps under the northern lights. One finish line.', VIEW_W / 2, 284, 26, '#eafff8', 'center', 700);

  panel(ctx, VIEW_W / 2 - 340, 322, 680, 232, 18);
  const lines = [
    ['↑ / W', 'accelerate        ↓ / S  brake & reverse'],
    ['← → / A D', 'steer (or hold mouse on a side)'],
    ['SHIFT', 'drift — sparks turn orange, release for boost'],
    ['SPACE / click', 'use item: 🔥 boost  🫧 shield  ❄️ frost  🧲 magnet'],
    ['SLIPSTREAM', 'tail a rival to charge a 💨 wind boost'],
    ['P / R', 'pause / restart the race'],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, VIEW_W / 2 - 308, 356 + i * 36, 20, '#ffd94d', 'left', 800);
    text(ctx, v, VIEW_W / 2 - 100, 356 + i * 36, 20, '#eafff8', 'left', 600);
  });
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, '▶  PRESS ENTER OR CLICK TO RACE  ◀', VIEW_W / 2, 596, 34, '#39d98a', 'center', 900);
  ctx.globalAlpha = 1;
  text(ctx, 'Pick up glowing ? lanterns for items · grab ★ coins · hit teal pads for boost', VIEW_W / 2, 648, 20, '#bfe9ff', 'center', 600);
}

export function drawResults(ctx, s) {
  ctx.fillStyle = 'rgba(5,8,26,0.48)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const won = s.position === 1;
  text(ctx, won ? '🏆 YOU WIN THE AURORA CUP!' : '🏁 FINISH!', VIEW_W / 2, 112, 58, won ? '#ffd94d' : '#7fe7ff', 'center', 900);
  text(ctx, `You crossed the line ${s.position}${['st', 'nd', 'rd'][s.position - 1] || 'th'} of 8 · time ${fmtTime(s.raceTime)} · best lap ${fmtTime(s.bestLap)} · ★ ${s.coins} coins`,
       VIEW_W / 2, 164, 24, '#eafff8', 'center', 700);
  panel(ctx, VIEW_W / 2 - 300, 202, 600, 8 * 46 + 30, 18);
  s.standings.forEach((row, i) => {
    const y = 244 + i * 46;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,217,77,0.20)';
      ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 282, y - 20, 564, 40, 10); ctx.fill();
    }
    if (i === 0) text(ctx, '🏆', VIEW_W / 2 - 268, y, 26, '#ffd94d', 'center');
    ctx.fillStyle = row.color;
    ctx.beginPath(); ctx.arc(VIEW_W / 2 - 228, y, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}.`, VIEW_W / 2 - 282, y, 26, '#bfe9ff', 'left', 800);
    text(ctx, row.name, VIEW_W / 2 - 198, y, 27, row.isPlayer ? '#ffd94d' : '#eafff8', 'left', 800);
    text(ctx, row.gap, VIEW_W / 2 + 282, y, 24, '#bfe9ff', 'right', 700);
  });
  text(ctx, 'Press ENTER to race again', VIEW_W / 2, 202 + 8 * 46 + 66, 28, '#39d98a', 'center', 900);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5,8,26,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '⏸ PAUSED', VIEW_W / 2, VIEW_H / 2 - 30, 64, '#7fe7ff', 'center', 900);
  text(ctx, 'Press P to resume · R to restart', VIEW_W / 2, VIEW_H / 2 + 34, 26, '#eafff8', 'center', 700);
}
