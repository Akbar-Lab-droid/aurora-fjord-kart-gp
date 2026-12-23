// Heads-up display and full-screen panels: lap counter, race position,
// speedometer, item slot, minimap, countdown, title and results.

import { VIEW_W, VIEW_H, TOTAL_LAPS, ITEMS, fmtTime, clamp } from './config.js';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(7,13,36,0.72)';
  ctx.strokeStyle = 'rgba(127,231,255,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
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
  // Lap counter, top-left — big and unmissable.
  panel(ctx, 22, 20, 232, 92);
  text(ctx, `LAP ${Math.min(s.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 40, 52, 40, '#ffd94d');
  text(ctx, `TIME ${fmtTime(s.raceTime)}`, 40, 90, 19, '#bfe9ff', 'left', 700);
  if (s.bestLap) text(ctx, `BEST ${fmtTime(s.bestLap)}`, 150, 90, 19, '#8affd1', 'left', 700);

  // Race position, top-centre.
  panel(ctx, VIEW_W / 2 - 92, 20, 184, 92);
  const suffix = ['st', 'nd', 'rd'][s.position - 1] || 'th';
  text(ctx, `${s.position}${suffix}`, VIEW_W / 2 - 8, 58, 52, s.position === 1 ? '#ffd94d' : '#eafff8', 'center', 900);
  text(ctx, 'of 8', VIEW_W / 2 + 52, 66, 20, '#bfe9ff', 'left', 700);
  text(ctx, s.position === 1 ? '★ LEADING ★' : `chasing ${s.aheadName || ''}`, VIEW_W / 2, 94, 16, '#8affd1', 'center', 700);

  // Coins + item slot, top-right under the minimap.
  panel(ctx, VIEW_W - 254, 20, 232, 92);
  text(ctx, `★ ${s.coins}`, VIEW_W - 236, 52, 34, '#ffd94d');
  text(ctx, 'coins', VIEW_W - 236, 88, 16, '#bfe9ff', 'left', 700);
  const item = s.item ? ITEMS[s.item] : null;
  ctx.strokeStyle = item ? item.color : 'rgba(191,233,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(VIEW_W - 118, 34, 64, 64, 12); ctx.stroke();
  if (item) {
    text(ctx, item.icon, VIEW_W - 86, 64, 38, '#fff', 'center');
    text(ctx, 'SPACE', VIEW_W - 86, 88, 12, item.color, 'center', 700);
  } else {
    text(ctx, '?', VIEW_W - 86, 66, 34, 'rgba(191,233,255,0.4)', 'center', 900);
  }

  drawMinimap(ctx, s);
  drawSpeedometer(ctx, s);

  if (s.message && s.messageT > 0) {
    const a = clamp(s.messageT, 0, 1);
    ctx.globalAlpha = a;
    text(ctx, s.message, VIEW_W / 2, 168, 44, '#ffd94d', 'center', 900);
    ctx.globalAlpha = 1;
  }
  if (s.driftCharge > 0.05) {
    panel(ctx, VIEW_W / 2 - 110, VIEW_H - 168, 220, 26, 13);
    ctx.fillStyle = s.driftCharge >= 1 ? '#ff9a3c' : '#3fa7ff';
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - 104, VIEW_H - 162, 208 * clamp(s.driftCharge, 0, 1), 14, 7);
    ctx.fill();
    text(ctx, s.driftCharge >= 1 ? 'DRIFT BOOST READY!' : 'DRIFTING…', VIEW_W / 2, VIEW_H - 186, 16, '#bfe9ff', 'center', 800);
  }
}

function drawSpeedometer(ctx, s) {
  const cx = VIEW_W - 118, cy = VIEW_H - 104, r = 76;
  panel(ctx, cx - r - 14, cy - r - 14, (r + 14) * 2, (r + 14) * 2, 20);
  ctx.strokeStyle = 'rgba(191,233,255,0.3)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(cx, cy, r - 8, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = s.boostT > 0 ? '#ff9a3c' : '#2ee6d6';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 8, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * clamp(s.speedRatio, 0, 1.15));
  ctx.stroke();
  text(ctx, `${Math.round(s.speedRatio * 148)}`, cx, cy - 8, 44, '#eafff8', 'center', 900);
  text(ctx, 'km/h', cx, cy + 26, 17, '#bfe9ff', 'center', 700);
}

// Stylised loop of the circuit with a dot per kart.
function drawMinimap(ctx, s) {
  const x = VIEW_W - 254, y = 126, w = 232, h = 150;
  panel(ctx, x, y, w, h);
  text(ctx, 'AURORA FJORD CIRCUIT', x + w / 2, y + 18, 13, '#bfe9ff', 'center', 700);
  const pts = s.minimap;
  ctx.strokeStyle = '#8fb8dd'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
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
  ctx.fillStyle = 'rgba(5,8,26,0.35)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const label = n > 0 ? String(n) : 'GO!';
  text(ctx, label, VIEW_W / 2, VIEW_H * 0.38, 150, n > 0 ? '#ffd94d' : '#39d98a', 'center', 900);
  text(ctx, 'Hold ↑ to launch — release a drift with SHIFT for boost', VIEW_W / 2, VIEW_H * 0.38 + 104, 24, '#eafff8', 'center', 700);
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(5,8,26,0.42)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '★ AURORA FJORD ★', VIEW_W / 2, 150, 76, '#7fe7ff', 'center', 900);
  text(ctx, 'KART GP', VIEW_W / 2, 228, 96, '#ffd94d', 'center', 900);
  text(ctx, 'Eight karts. Three laps under the northern lights. One finish line.', VIEW_W / 2, 300, 26, '#eafff8', 'center', 700);

  panel(ctx, VIEW_W / 2 - 330, 344, 660, 196, 18);
  const lines = [
    ['↑ / W', 'accelerate        ↓ / S  brake & reverse'],
    ['← → / A D', 'steer (or hold mouse on a side)'],
    ['SHIFT', 'drift — release charged for a boost'],
    ['SPACE / click', 'use item: 🔥 boost  🫧 shield  ❄️ frost  🧲 magnet'],
    ['P / R', 'pause / restart the race'],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, VIEW_W / 2 - 300, 380 + i * 36, 22, '#ffd94d', 'left', 800);
    text(ctx, v, VIEW_W / 2 - 110, 380 + i * 36, 22, '#eafff8', 'left', 600);
  });
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, '▶  PRESS ENTER OR CLICK TO RACE  ◀', VIEW_W / 2, 606, 34, '#39d98a', 'center', 900);
  ctx.globalAlpha = 1;
  text(ctx, 'Pick up glowing ? lanterns for items · grab ★ coins · hit teal pads for boost', VIEW_W / 2, 656, 20, '#bfe9ff', 'center', 600);
}

export function drawResults(ctx, s) {
  ctx.fillStyle = 'rgba(5,8,26,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const won = s.position === 1;
  text(ctx, won ? '🏆 YOU WIN THE AURORA CUP!' : '🏁 FINISH!', VIEW_W / 2, 120, 58, won ? '#ffd94d' : '#7fe7ff', 'center', 900);
  text(ctx, `You crossed the line ${s.position}${['st', 'nd', 'rd'][s.position - 1] || 'th'} of 8 · time ${fmtTime(s.raceTime)} · best lap ${fmtTime(s.bestLap)} · ★ ${s.coins} coins`,
       VIEW_W / 2, 172, 24, '#eafff8', 'center', 700);
  panel(ctx, VIEW_W / 2 - 300, 210, 600, 8 * 46 + 30, 18);
  s.standings.forEach((row, i) => {
    const y = 252 + i * 46;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,217,77,0.20)';
      ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 282, y - 20, 564, 40, 10); ctx.fill();
    }
    ctx.fillStyle = row.color;
    ctx.beginPath(); ctx.arc(VIEW_W / 2 - 238, y, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}.`, VIEW_W / 2 - 282, y, 26, '#bfe9ff', 'left', 800);
    text(ctx, row.name, VIEW_W / 2 - 208, y, 27, row.isPlayer ? '#ffd94d' : '#eafff8', 'left', 800);
    text(ctx, row.gap, VIEW_W / 2 + 282, y, 24, '#bfe9ff', 'right', 700);
  });
  text(ctx, 'Press ENTER to race again', VIEW_W / 2, 210 + 8 * 46 + 66, 28, '#39d98a', 'center', 900);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5,8,26,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '⏸ PAUSED', VIEW_W / 2, VIEW_H / 2 - 30, 64, '#7fe7ff', 'center', 900);
  text(ctx, 'Press P to resume · R to restart', VIEW_W / 2, VIEW_H / 2 + 34, 26, '#eafff8', 'center', 700);
}
