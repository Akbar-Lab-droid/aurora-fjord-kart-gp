// Rendering: a living aurora sky over the fjord (layered curtains with
// falling rays, moon, starfield, snow-capped ridges, village lights and
// aurora reflections on the water), then the pseudo-3D road projected
// segment by segment with glowing edge strips, snowfields, karts,
// pickups, lanterns, cabins and grandstands.

import { VIEW_W, VIEW_H, SEG_LEN, ROAD_W, DRAW_DIST, CAMERA_H, CAMERA_DEPTH, PLAYER_Z, clamp } from './config.js';
import { drawKart, drawSprite, drawGantry, drawBuntingArch, drawPickup } from './kartArt.js';

const PALETTE = {
  light: { road: '#4d578c', grass: '#21606e', rumble: '#eef6ff', lane: '#d9f2ff', strip: '#2ee6d6' },
  dark:  { road: '#434e80', grass: '#1b5563', rumble: '#e63b2e', lane: null, strip: '#b78bff' },
  start: { road: '#57629c', grass: '#21606e', rumble: '#f2f2f2', lane: null, strip: '#ffd94d' },
};

const stars = Array.from({ length: 280 }, (_, i) => ({
  x: (i * 733 % 1280), y: (i * 389 % 330), r: (i % 3) * 0.7 + 0.6, tw: i * 0.7,
  warm: i % 9 === 0,
}));

export function drawSky(ctx, time, skyOffset, hillOffset) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.66);
  grad.addColorStop(0, '#071033'); grad.addColorStop(0.40, '#122a66');
  grad.addColorStop(0.75, '#1b4a7d'); grad.addColorStop(1, '#23748a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, 472);

  // Milky-way smudge: a faint diagonal drift of tiny stars.
  for (let i = 0; i < 90; i++) {
    const t = i / 90;
    const x = ((t * 1500 - 120 - skyOffset * 0.15) % (VIEW_W + 240) + VIEW_W + 240) % (VIEW_W + 240) - 120;
    const y = 30 + t * 210 + Math.sin(i * 12.9) * 26;
    ctx.fillStyle = `rgba(200,225,255,${0.10 + 0.10 * Math.abs(Math.sin(i * 3.7))})`;
    ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.8 + s.tw));
    ctx.fillStyle = s.warm ? `rgba(255,232,190,${a})` : `rgba(235,244,255,${a})`;
    const sx = (s.x - skyOffset * 0.4 % VIEW_W + VIEW_W) % VIEW_W;
    if (s.r > 1.5) { ctx.beginPath(); ctx.arc(sx, s.y, s.r, 0, Math.PI * 2); ctx.fill(); }
    else ctx.fillRect(sx, s.y, s.r * 1.6, s.r * 1.6);
  }
  // A slow shooting star every few seconds.
  const shootT = (time % 7) / 1.1;
  if (shootT < 1) {
    const sx = 180 + shootT * 420, sy = 52 + shootT * 130;
    const tail = ctx.createLinearGradient(sx, sy, sx - 110, sy - 34);
    tail.addColorStop(0, 'rgba(255,255,255,0.95)'); tail.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = tail; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 110, sy - 34); ctx.stroke();
  }

  drawAurora(ctx, time);
  drawMoon(ctx, skyOffset);
  drawMountains(ctx, hillOffset, 0.30, '#1a3a6e', '#122c56', 312, 158, 7, false);
  drawMountains(ctx, hillOffset, 0.55, '#12294f', '#0b1e3c', 360, 118, 11, true);
  drawFjordWater(ctx, time, hillOffset);
}

// Five aurora curtains: a soft filled band plus dozens of vertical
// rays hanging from its lower edge, green through teal to violet-pink.
// The aurora is the priciest layer to paint, so it is cached on an
// offscreen canvas and refreshed a few times a second; the curtains
// move slowly enough that nobody sees the steps.
let auroraCache = null, auroraKey = null;
function drawAurora(ctx, time) {
  const key = Math.floor(time * 4);
  if (!auroraCache || key !== auroraKey) {
    auroraKey = key;
    if (!auroraCache) {
      auroraCache = document.createElement('canvas');
      auroraCache.width = VIEW_W; auroraCache.height = 400;
    }
    const actx = auroraCache.getContext('2d');
    actx.clearRect(0, 0, VIEW_W, 400);
    paintAurora(actx, time);
  }
  ctx.drawImage(auroraCache, 0, 0);
}

function paintAurora(ctx, time) {
  const bands = [
    { baseY: 34, hue: '64,255,190', amp: 30, alpha: 0.26, speed: 0.35 },
    { baseY: 74, hue: '46,230,214', amp: 36, alpha: 0.23, speed: 0.28 },
    { baseY: 116, hue: '120,200,255', amp: 30, alpha: 0.17, speed: 0.42 },
    { baseY: 150, hue: '160,110,255', amp: 26, alpha: 0.19, speed: 0.24 },
    { baseY: 188, hue: '255,120,200', amp: 20, alpha: 0.10, speed: 0.31 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  bands.forEach((band, bi) => {
    const topY = (x) => band.baseY
      + Math.sin(x * 0.0038 + time * band.speed + bi * 1.7) * band.amp
      + Math.sin(x * 0.0105 - time * band.speed * 0.7 + bi) * 11;
    const depth = 96 + bi * 16;
    // Soft body of the curtain.
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) x === 0 ? ctx.moveTo(x, topY(x)) : ctx.lineTo(x, topY(x));
    for (let x = VIEW_W; x >= 0; x -= 16) ctx.lineTo(x, topY(x) + depth);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, band.baseY - 34, 0, band.baseY + depth + 30);
    g.addColorStop(0, `rgba(${band.hue},0)`);
    g.addColorStop(0.30, `rgba(${band.hue},${band.alpha})`);
    g.addColorStop(0.72, `rgba(${band.hue},${band.alpha * 0.55})`);
    g.addColorStop(1, `rgba(${band.hue},0)`);
    ctx.fillStyle = g; ctx.fill();
    // Falling rays with individual shimmer, soft and uneven.
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    for (let x = 6; x < VIEW_W; x += 23) {
      const shimmer = 0.35 + 0.65 * Math.abs(Math.sin(x * 0.031 + time * 1.3 + bi * 2.3));
      const len = depth * (0.45 + 0.5 * Math.abs(Math.sin(x * 0.006 + time * 0.4 + bi)));
      ctx.strokeStyle = `rgba(${band.hue},${band.alpha * 0.27 * shimmer})`;
      ctx.beginPath();
      ctx.moveTo(x, topY(x) + 8);
      ctx.lineTo(x + Math.sin(time * 0.6 + x * 0.01) * 12, topY(x) + len);
      ctx.stroke();
    }
  });
  ctx.restore();
}

function drawMoon(ctx, skyOffset) {
  const mx = VIEW_W * 0.685 - (skyOffset * 0.2 % 160), my = 78;
  const moonGlow = ctx.createRadialGradient(mx, my, 10, mx, my, 105);
  moonGlow.addColorStop(0, 'rgba(240,248,255,0.55)'); moonGlow.addColorStop(1, 'rgba(240,248,255,0)');
  ctx.fillStyle = moonGlow; ctx.beginPath(); ctx.arc(mx, my, 105, 0, Math.PI * 2); ctx.fill();
  const face = ctx.createRadialGradient(mx - 10, my - 12, 4, mx, my, 34);
  face.addColorStop(0, '#ffffff'); face.addColorStop(0.75, '#e8f0fc'); face.addColorStop(1, '#c3d2ea');
  ctx.fillStyle = face; ctx.beginPath(); ctx.arc(mx, my, 31, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(170,188,216,0.65)';
  for (const [dx, dy, r] of [[-10, -5, 6.5], [9, 10, 5], [13, -12, 4], [-3, 14, 3.4], [16, 2, 2.8]]) {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMountains(ctx, offset, parallax, topCol, botCol, baseY, amp, peaks, near) {
  const w = VIEW_W / peaks;
  const shift = -((offset * parallax) % (w * 2));
  const peakAt = (i) => baseY - amp * (0.55 + 0.45 * Math.sin(i * 2.39 + parallax * 10));
  const grad = ctx.createLinearGradient(0, baseY - amp, 0, baseY + 40);
  grad.addColorStop(0, topCol); grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(0, VIEW_H);
  for (let i = -1; i <= peaks + 1; i++) {
    const x = shift + i * w;
    ctx.lineTo(x + w * 0.28, baseY - amp * 0.34 * (0.6 + 0.4 * Math.cos(i * 1.7)));
    ctx.lineTo(x + w / 2, peakAt(i));
    ctx.lineTo(x + w * 0.74, baseY - amp * 0.40 * (0.6 + 0.4 * Math.sin(i * 2.1)));
    ctx.lineTo(x + w, baseY);
  }
  ctx.lineTo(VIEW_W, VIEW_H); ctx.closePath(); ctx.fill();
  // Lit face on the right flank of each peak, snow cap on top.
  for (let i = -1; i <= peaks + 1; i++) {
    const x = shift + i * w + w / 2, py = peakAt(i);
    ctx.fillStyle = 'rgba(150,200,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(x, py); ctx.lineTo(x + w * 0.24, baseY - amp * 0.40 * (0.6 + 0.4 * Math.sin(i * 2.1)));
    ctx.lineTo(x + w * 0.10, baseY); ctx.lineTo(x - w * 0.02, baseY);
    ctx.closePath(); ctx.fill();
    const capW = near ? 22 : 30, capH = near ? 26 : 34;
    const snow = ctx.createLinearGradient(0, py, 0, py + capH);
    snow.addColorStop(0, 'rgba(248,252,255,0.98)'); snow.addColorStop(1, 'rgba(190,220,248,0.55)');
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(x - capW, py + capH); ctx.lineTo(x, py); ctx.lineTo(x + capW, py + capH);
    ctx.lineTo(x + capW * 0.38, py + capH * 0.68); ctx.lineTo(x, py + capH * 0.95);
    ctx.lineTo(x - capW * 0.42, py + capH * 0.62);
    ctx.closePath(); ctx.fill();
  }
  if (near) {
    // Pine silhouettes fringing the shore and warm village windows.
    ctx.fillStyle = '#081a30';
    for (let i = 0; i < 64; i++) {
      const x = ((i * 97 - offset * parallax * 1.6) % (VIEW_W + 60) + VIEW_W + 60) % (VIEW_W + 60) - 30;
      const th = 15 + (i * 37 % 17);
      ctx.beginPath();
      ctx.moveTo(x - th * 0.34, baseY + 16); ctx.lineTo(x, baseY + 16 - th); ctx.lineTo(x + th * 0.34, baseY + 16);
      ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 26; i++) {
      const x = ((i * 211 - offset * parallax * 1.6) % (VIEW_W + 80) + VIEW_W + 80) % (VIEW_W + 80) - 40;
      ctx.fillStyle = i % 4 ? 'rgba(255,205,110,0.9)' : 'rgba(180,235,255,0.9)';
      ctx.fillRect(x, baseY + 8 + (i * 13 % 9), 3.2, 2.6);
    }
  }
}

// The fjord itself: dark water under the far shore carrying broken
// reflections of the aurora and a glitter path under the moon.
function drawFjordWater(ctx, time, hillOffset) {
  const top = 366, bottom = 414;
  const grad = ctx.createLinearGradient(0, top, 0, bottom);
  grad.addColorStop(0, '#155e74'); grad.addColorStop(1, '#0d3d56');
  ctx.fillStyle = grad; ctx.fillRect(0, top, VIEW_W, bottom - top);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, top, VIEW_W, bottom - top); ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  const hues = ['64,255,190', '46,230,214', '160,110,255'];
  for (let i = 0; i < 110; i++) {
    const x = ((i * 167 - hillOffset * 0.8) % (VIEW_W + 60) + VIEW_W + 60) % (VIEW_W + 60) - 30;
    const y = top + 4 + (i * 29 % (bottom - top - 8));
    const len = 14 + (i * 41 % 44);
    const a = 0.10 + 0.16 * Math.abs(Math.sin(time * 1.8 + i * 2.4));
    ctx.fillStyle = `rgba(${hues[i % 3]},${a})`;
    ctx.fillRect(x, y, len, 2.2);
  }
  for (let i = 0; i < 34; i++) { // moon glitter column
    const y = top + 3 + i * 1.35;
    const spread = 8 + i * 1.5;
    const x = VIEW_W * 0.685 + Math.sin(i * 7.3 + time * 2.2) * spread;
    ctx.fillStyle = `rgba(240,248,255,${0.34 - i * 0.008})`;
    ctx.fillRect(x - 9, y, 18 + (i % 4) * 7, 1.8);
  }
  ctx.restore();
}

// Celebration fireworks: deterministic bursts cycling over the fjord,
// drawn for the finish shot and the results screen.
export function drawFireworks(ctx, time) {
  const bursts = [
    [210, 150, '#ffd94d'], [430, 96, '#ff5d8f'], [660, 140, '#2ee6d6'],
    [880, 88, '#b78bff'], [1080, 150, '#ff9a3c'], [330, 210, '#57c8ff'],
    [980, 216, '#39d98a'],
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  bursts.forEach(([cx, cy, col], bi) => {
    const cycle = 2.6, t = ((time + bi * 0.83) % cycle) / cycle;
    if (t > 0.72) return;
    const radius = 26 + t * 118, alpha = 1 - t / 0.72;
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2 + bi;
      const px = cx + Math.cos(a) * radius;
      const py = cy + Math.sin(a) * radius * 0.82 + t * t * 46;
      ctx.strokeStyle = col;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * radius * 0.78, cy + Math.sin(a) * radius * 0.64 + t * t * 36);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.arc(px, py, 2.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(cx, cy + t * t * 20, 3.4, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
  ctx.globalAlpha = 1;
}

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(VIEW_W / 2 + p.screen.scale * p.camera.x * VIEW_W / 2);
  p.screen.y = Math.round(VIEW_H / 2 - p.screen.scale * p.camera.y * VIEW_H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * VIEW_W / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function renderSegment(ctx, seg, lanes) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const c = seg.startLine ? PALETTE.start : PALETTE[seg.color];
  ctx.fillStyle = c.grass;
  ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  // On a hard curve the far road can project far off screen; painting
  // those polygons costs a fortune for pixels nobody sees.
  if (p1.x < -p1.w * 3 || p1.x > VIEW_W + p1.w * 3) return;
  // Snow sparkle and lantern light pools on the verge.
  if (p1.y - p2.y > 3) {
    for (let i = 0; i < 4; i++) {
      const seed = seg.index * 31 + i * 17;
      const sx = (seed * 2654435761 % 1280 + 1280) % 1280;
      if (Math.abs(sx - p1.x) < p1.w + 26) continue;
      ctx.fillStyle = i === 0 ? 'rgba(255,205,110,0.20)' : 'rgba(235,248,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(sx, (p1.y + p2.y) / 2, i === 0 ? 26 : 3, i === 0 ? 4 : 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const r1 = p1.w / 7, r2 = p2.w / 7;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, c.rumble);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, c.rumble);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, c.road);
  // Polished centre band where the karts run, and asphalt speckle.
  polygon(ctx, p1.x - p1.w * 0.55, p1.y, p1.x + p1.w * 0.55, p1.y,
          p2.x + p2.w * 0.55, p2.y, p2.x - p2.w * 0.55, p2.y, 'rgba(255,255,255,0.05)');
  if (p1.y - p2.y > 7) {
    ctx.fillStyle = 'rgba(220,238,255,0.16)';
    for (let i = 0; i < 3; i++) {
      const seed = seg.index * 13 + i * 7;
      const fx = ((seed * 40503) % 160) / 100 - 0.8;
      ctx.fillRect(p1.x + p1.w * fx, (p1.y + p2.y) / 2, Math.max(1, p1.w * 0.012), 1.6);
    }
  }
  // Glowing edge strips inside the rumble, alternating aurora colours.
  const e1 = Math.max(1, p1.w * 0.030), e2 = Math.max(0.6, p2.w * 0.030);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x - p1.w + e1, p1.y, p2.x - p2.w + e2, p2.y, p2.x - p2.w, p2.y, c.strip);
  polygon(ctx, p1.x + p1.w - e1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w - e2, p2.y, c.strip);
  if (seg.startLine) {
    // Chequered start/finish line across the road.
    const rows = 2, cols = 12;
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < cols; i++) {
        const t0 = r / rows, t1 = (r + 1) / rows;
        const yA = p1.y + (p2.y - p1.y) * t0, yB = p1.y + (p2.y - p1.y) * t1;
        const xA = p1.x + (p2.x - p1.x) * t0, xB = p1.x + (p2.x - p1.x) * t1;
        const wA = p1.w + (p2.w - p1.w) * t0, wB = p1.w + (p2.w - p1.w) * t1;
        const f0 = -1 + 2 * i / cols, f1 = -1 + 2 * (i + 1) / cols;
        polygon(ctx, xA + wA * f0, yA, xA + wA * f1, yA, xB + wB * f1, yB, xB + wB * f0, yB,
                (i + r) % 2 ? '#14161f' : '#f6f9ff');
      }
  } else if (c.lane) {
    const lw1 = p1.w * 2 / lanes, lw2 = p2.w * 2 / lanes;
    let lx1 = p1.x - p1.w + lw1, lx2 = p2.x - p2.w + lw2;
    for (let lane = 1; lane < lanes; lane++) {
      polygon(ctx, lx1 - p1.w / 60, p1.y, lx1 + p1.w / 60, p1.y, lx2 + p2.w / 60, p2.y, lx2 - p2.w / 60, p2.y, c.lane);
      lx1 += lw1; lx2 += lw2;
    }
  }
  // Boost pads painted on the surface, chevrons glowing teal.
  for (const pk of seg.pickups) {
    if (pk.kind !== 'boost') continue;
    const cx1 = p1.x + p1.w * pk.offset, cx2 = p2.x + p2.w * pk.offset;
    const bw1 = p1.w * 0.34, bw2 = p2.w * 0.34;
    polygon(ctx, cx1 - bw1, p1.y, cx1 + bw1, p1.y, cx2 + bw2, p2.y, cx2 - bw2, p2.y, '#0e7a6d');
    polygon(ctx, cx1 - bw1 * 0.82, p1.y, cx1 + bw1 * 0.82, p1.y,
            cx2 + bw2 * 0.82, p2.y, cx2 - bw2 * 0.82, p2.y, '#12a58d');
    polygon(ctx, cx1 - bw1 * 0.55, p1.y, cx1, p1.y - (p1.y - p2.y) * 0.9, cx1 + bw1 * 0.55, p1.y,
            cx1, p1.y - (p1.y - p2.y) * 0.45, '#a8ffe9');
  }
}

const SPRITE_SIZE = { stand: 5600, pine: 3600, cabin: 3300, lantern: 2300, banner: 2400, rock: 2000, sign: 2100 };

// Draw the road and everything on it, far to near.
export function drawRoad(ctx, state) {
  const { segments, trackLength, position, playerX, time, racers, countdown = 0, namePlates = true } = state;
  const baseSegment = segments[Math.floor(position / SEG_LEN) % segments.length];
  const basePct = (position % SEG_LEN) / SEG_LEN;
  const playerSegment = segments[Math.floor((position + PLAYER_Z) / SEG_LEN) % segments.length];
  const playerPct = ((position + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = playerSegment.p1.world.y + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPct;

  let maxY = VIEW_H;
  let x = 0, dx = -(baseSegment.curve * basePct);

  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segments[(baseSegment.index + n) % segments.length];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = Math.pow(n / DRAW_DIST, 2.2);
    seg.clip = maxY;
    const camZ = position - (seg.looped ? trackLength : 0);
    project(seg.p1, playerX * ROAD_W - x, playerY + CAMERA_H, camZ);
    project(seg.p2, playerX * ROAD_W - x - dx, playerY + CAMERA_H, camZ);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY)
      continue;
    renderSegment(ctx, seg, 3);
    maxY = seg.p1.screen.y;
  }

  // Sprites, pickups and rival karts, back to front with clipping.
  for (let n = DRAW_DIST - 1; n >= 0; n--) {
    const seg = segments[(baseSegment.index + n) % segments.length];
    const scale = seg.p1.screen.scale;
    if (!scale || seg.p1.camera.z <= CAMERA_DEPTH) continue;
    const destX = seg.p1.screen.x, destY = seg.p1.screen.y;

    for (const spr of seg.sprites) {
      const sx = destX + scale * spr.offset * ROAD_W * VIEW_W / 2;
      if (spr.kind === 'gantry') {
        drawGantry(ctx, destX, destY, seg.p1.screen.w, scale * 2700 * VIEW_W / 2 / 10, countdown, time);
      } else if (spr.kind === 'arch') {
        drawBuntingArch(ctx, destX, destY, seg.p1.screen.w, scale * 2400 * VIEW_W / 2 / 10, time);
      } else {
        const size = scale * (SPRITE_SIZE[spr.kind] || 2100) * VIEW_W / 2 / 10;
        if (size > 2 && size < 900 && sx > -size * 3 && sx < VIEW_W + size * 3)
          drawSprite(ctx, spr.kind, sx, destY, size, time);
      }
    }
    for (const pk of seg.pickups) {
      if (pk.kind === 'boost' || pk.taken) continue;
      const px = destX + scale * pk.offset * ROAD_W * VIEW_W / 2;
      const size = scale * 2350 * VIEW_W / 2 / 10;
      if (size > 3 && px > -size * 2 && px < VIEW_W + size * 2)
        drawPickup(ctx, pk.kind, px, destY, size, time);
    }
    for (const kart of seg.karts) {
      if (kart.isPlayer) continue;
      const kx = destX + scale * kart.offset * ROAD_W * VIEW_W / 2;
      const kw = scale * 2800 * VIEW_W / 2 / 10;
      if (kw < 4 || kx < -kw * 1.6 || kx > VIEW_W + kw * 1.6) continue;
      drawKart(ctx, kx, destY, kw, racers[kart.racerIndex], {
        steer: clamp(seg.curve * 0.22, -1, 1),
        spin: kart.spinT > 0 ? kart.spinT * 14 : 0,
        boost: kart.boostT > 0, shield: kart.shieldT > 0, frozen: kart.frozenT > 0,
        bob: Math.sin(time * 18 + kart.racerIndex * 2) * kw * 0.008,
        time,
      });
      if (namePlates && kw > 42) { // name plate over near rivals, kept on screen
        ctx.font = `700 ${Math.max(11, kw * 0.15)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        const label = racers[kart.racerIndex].name;
        const tw = ctx.measureText(label).width;
        const plateX = clamp(kx, tw / 2 + 14, VIEW_W - tw / 2 - 14);
        const plateY = Math.max(128, destY - kw * 1.30);
        ctx.fillStyle = 'rgba(6,10,28,0.62)';
        ctx.beginPath(); ctx.roundRect(plateX - tw / 2 - 7, plateY, tw + 14, kw * 0.23, 7); ctx.fill();
        ctx.strokeStyle = racers[kart.racerIndex].kart; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#eafff8';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, plateX, plateY + kw * 0.12);
      }
    }
    if (seg.fog > 0.06 && seg.p1.screen.y - seg.p2.screen.y > 1) {
      ctx.fillStyle = `rgba(28,64,110,${seg.fog * 0.52})`;
      const fx = seg.p1.screen.x - seg.p1.screen.w * 2.1;
      ctx.fillRect(fx, seg.p2.screen.y, seg.p1.screen.w * 4.2, seg.p1.screen.y - seg.p2.screen.y);
    }
  }
  return { playerSegment, playerY };
}

// The player's own kart, big at the bottom of the screen, with tyre
// smoke and drift sparks while sliding, wind ribbons in a slipstream
// and speed lines while boosting.
export function drawPlayerKart(ctx, state, time) {
  const { speedRatio, steer, drift, driftCharge = 0, boostT, shieldT, spinT, offroad, slipstream = 0 } = state;
  const bounce = Math.sin(time * (10 + speedRatio * 22)) * (offroad ? 5 : 1.6) * speedRatio;
  const x = VIEW_W / 2 + steer * 26;
  const y = VIEW_H - 56 + bounce;
  if (slipstream > 0.15) { // wind ribbons curling past the kart
    ctx.strokeStyle = `rgba(190,240,255,${0.28 + slipstream * 0.4})`;
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const yy = y - 60 - i * 44 + Math.sin(time * 14 + i * 2 + s) * 7;
        ctx.beginPath();
        ctx.moveTo(x + s * 150, yy + 34);
        ctx.quadraticCurveTo(x + s * (196 + slipstream * 40), yy, x + s * 158, yy - 40);
        ctx.stroke();
      }
  }
  if (drift) { // tyre smoke while drifting
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(220,232,245,0.32)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(x + s * (128 + i * 24), y - 6 - i * 7, 13 + i * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  drawKart(ctx, x, y, 252, state.racer, {
    steer, spin: spinT > 0 ? spinT * 14 : 0,
    boost: boostT > 0, shield: shieldT > 0, bob: 0,
    drift: drift ? Math.max(0.2, driftCharge) : 0, time,
  });
  if (boostT > 0) { // speed lines at the screen edges
    ctx.strokeStyle = 'rgba(190,240,255,0.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const yy = (i * 149 + time * 900) % VIEW_H;
      const len = 60 + (i % 4) * 30;
      ctx.beginPath(); ctx.moveTo(8, yy); ctx.lineTo(8 + len, yy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(VIEW_W - 8, yy + 40); ctx.lineTo(VIEW_W - 8 - len, yy + 40); ctx.stroke();
    }
  }
}
