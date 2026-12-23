// Rendering: aurora sky, fjord mountains, and the pseudo-3D road with
// its karts, pickups and lanterns, projected segment by segment.

import { VIEW_W, VIEW_H, SEG_LEN, ROAD_W, DRAW_DIST, CAMERA_H, CAMERA_DEPTH, PLAYER_Z, clamp } from './config.js';
import { drawKart, drawSprite, drawGantry, drawPickup } from './kartArt.js';

const PALETTE = {
  light: { road: '#3d4468', grass: '#173a4d', rumble: '#e8f4ff', lane: '#cfe8ff' },
  dark:  { road: '#363e60', grass: '#143344', rumble: '#e63b2e', lane: null },
  start: { road: '#454e78', grass: '#173a4d', rumble: '#f2f2f2', lane: null },
};

const stars = Array.from({ length: 170 }, (_, i) => ({
  x: (i * 733 % 1280), y: (i * 389 % 300), r: (i % 3) * 0.7 + 0.6, tw: i * 0.7,
}));

export function drawSky(ctx, time, skyOffset, hillOffset) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.62);
  grad.addColorStop(0, '#05081f'); grad.addColorStop(0.45, '#0d1b4a');
  grad.addColorStop(0.78, '#173a6d'); grad.addColorStop(1, '#1d5c74');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.8 + s.tw));
    ctx.fillStyle = `rgba(235,244,255,${a})`;
    ctx.beginPath(); ctx.arc((s.x - skyOffset * 0.4 % VIEW_W + VIEW_W) % VIEW_W, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  // Moon
  const mx = VIEW_W * 0.82 - (skyOffset * 0.2 % 200), my = 86;
  const moonGlow = ctx.createRadialGradient(mx, my, 10, mx, my, 90);
  moonGlow.addColorStop(0, 'rgba(240,248,255,0.5)'); moonGlow.addColorStop(1, 'rgba(240,248,255,0)');
  ctx.fillStyle = moonGlow; ctx.beginPath(); ctx.arc(mx, my, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4f8ff'; ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9e4f5';
  for (const [dx, dy, r] of [[-9, -4, 6], [8, 9, 4.5], [12, -11, 3.5]]) {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2); ctx.fill();
  }

  // Aurora ribbons: layered translucent sine bands in green and violet.
  for (let band = 0; band < 3; band++) {
    const baseY = 62 + band * 44;
    const hue = band === 1 ? '150,110,255' : '64,255,190';
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const y = baseY + Math.sin(x * 0.004 + time * 0.35 + band * 1.7) * 26
              + Math.sin(x * 0.011 - time * 0.22) * 10;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let x = VIEW_W; x >= 0; x -= 16) {
      const y = baseY + 74 + band * 18 + Math.sin(x * 0.004 + time * 0.35 + band * 1.7) * 26;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, baseY - 30, 0, baseY + 110);
    g.addColorStop(0, `rgba(${hue},0)`);
    g.addColorStop(0.35, `rgba(${hue},${0.30 - band * 0.06})`);
    g.addColorStop(1, `rgba(${hue},0)`);
    ctx.fillStyle = g; ctx.fill();
  }

  drawMountains(ctx, hillOffset, 0.30, '#10264d', 300, 150, 7);
  drawMountains(ctx, hillOffset, 0.55, '#0b1c3a', 352, 110, 11);
}

function drawMountains(ctx, offset, parallax, color, baseY, amp, peaks) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, VIEW_H);
  const w = VIEW_W / peaks;
  const shift = -((offset * parallax) % (w * 2));
  for (let i = -1; i <= peaks + 1; i++) {
    const x = shift + i * w;
    const peakY = baseY - amp * (0.55 + 0.45 * Math.sin(i * 2.39 + parallax * 10));
    ctx.lineTo(x + w / 2, peakY);
    ctx.lineTo(x + w, baseY);
  }
  ctx.lineTo(VIEW_W, VIEW_H); ctx.closePath(); ctx.fill();
  // Snow on the nearer ridge
  if (parallax > 0.4) {
    ctx.fillStyle = 'rgba(232,244,255,0.75)';
    for (let i = -1; i <= peaks + 1; i++) {
      const x = shift + i * w + w / 2;
      const peakY = baseY - amp * (0.55 + 0.45 * Math.sin(i * 2.39 + parallax * 10));
      ctx.beginPath();
      ctx.moveTo(x - 16, peakY + 20); ctx.lineTo(x, peakY); ctx.lineTo(x + 16, peakY + 20);
      ctx.lineTo(x + 6, peakY + 14); ctx.lineTo(x, peakY + 20); ctx.lineTo(x - 7, peakY + 13);
      ctx.closePath(); ctx.fill();
    }
  }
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
  const r1 = p1.w / 7, r2 = p2.w / 7;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, c.rumble);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, c.rumble);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, c.road);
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
  // Boost pads painted on the surface.
  for (const pk of seg.pickups) {
    if (pk.kind !== 'boost') continue;
    const cx1 = p1.x + p1.w * pk.offset, cx2 = p2.x + p2.w * pk.offset;
    const bw1 = p1.w * 0.34, bw2 = p2.w * 0.34;
    polygon(ctx, cx1 - bw1, p1.y, cx1 + bw1, p1.y, cx2 + bw2, p2.y, cx2 - bw2, p2.y, '#0e7a6d');
    polygon(ctx, cx1 - bw1 * 0.55, p1.y, cx1, p1.y - (p1.y - p2.y) * 0.9, cx1 + bw1 * 0.55, p1.y,
            cx1, p1.y - (p1.y - p2.y) * 0.45, '#7dffd4');
  }
}

// Draw the road and everything on it, far to near.
export function drawRoad(ctx, state) {
  const { segments, trackLength, position, playerX, time, racers } = state;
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
        drawGantry(ctx, destX, destY, seg.p1.screen.w, scale * 2600 * VIEW_W / 2 / 10);
      } else {
        const size = scale * (spr.kind === 'stand' ? 5200 : spr.kind === 'pine' ? 3400 : 2100) * VIEW_W / 2 / 10;
        if (size > 2) drawSprite(ctx, spr.kind, sx, destY, size, time);
      }
    }
    for (const pk of seg.pickups) {
      if (pk.kind === 'boost' || pk.taken) continue;
      const px = destX + scale * pk.offset * ROAD_W * VIEW_W / 2;
      const size = scale * 1900 * VIEW_W / 2 / 10;
      if (size > 3) drawPickup(ctx, pk.kind, px, destY, size, time);
    }
    for (const kart of seg.karts) {
      if (kart.isPlayer) continue;
      const kx = destX + scale * kart.offset * ROAD_W * VIEW_W / 2;
      const kw = scale * 2550 * VIEW_W / 2 / 10;
      if (kw < 4) continue;
      drawKart(ctx, kx, destY, kw, racers[kart.racerIndex], {
        steer: clamp(seg.curve * 0.22, -1, 1),
        spin: kart.spinT > 0 ? kart.spinT * 14 : 0,
        boost: kart.boostT > 0, shield: kart.shieldT > 0, frozen: kart.frozenT > 0,
        bob: Math.sin(time * 18 + kart.racerIndex * 2) * kw * 0.008,
      });
      if (kw > 46) { // name plate over near rivals
        ctx.font = `700 ${Math.max(11, kw * 0.16)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(6,10,28,0.55)';
        const label = racers[kart.racerIndex].name;
        const tw = ctx.measureText(label).width;
        ctx.beginPath(); ctx.roundRect(kx - tw / 2 - 6, destY - kw * 1.28, tw + 12, kw * 0.24, 6); ctx.fill();
        ctx.fillStyle = '#eafff8';
        ctx.fillText(label, kx, destY - kw * 1.10);
      }
    }
    if (seg.fog > 0.02) {
      ctx.fillStyle = `rgba(16,34,74,${seg.fog * 0.72})`;
      ctx.fillRect(0, seg.p2.screen.y, VIEW_W, seg.p1.screen.y - seg.p2.screen.y);
    }
  }
  return { playerSegment, playerY };
}

// The player's own kart, big at the bottom of the screen.
export function drawPlayerKart(ctx, state, time) {
  const { speedRatio, steer, drift, boostT, shieldT, spinT, offroad } = state;
  const bounce = Math.sin(time * (10 + speedRatio * 22)) * (offroad ? 5 : 1.6) * speedRatio;
  const x = VIEW_W / 2 + steer * 26;
  const y = VIEW_H - 14 + bounce;
  if (drift) { // tyre smoke while drifting
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(220,232,245,0.35)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(x + s * (120 + i * 22), y - 6 - i * 7, 13 + i * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  drawKart(ctx, x, y, 242, state.racer, {
    steer, spin: spinT > 0 ? spinT * 14 : 0,
    boost: boostT > 0, shield: shieldT > 0, bob: 0,
  });
  if (boostT > 0) { // speed lines at the screen edges
    ctx.strokeStyle = 'rgba(190,240,255,0.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const yy = (i * 149 + time * 900) % VIEW_H;
      const len = 60 + (i % 4) * 30;
      ctx.beginPath(); ctx.moveTo(8, yy); ctx.lineTo(8 + len, yy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(VIEW_W - 8, yy + 40); ctx.lineTo(VIEW_W - 8 - len, yy + 40); ctx.stroke();
    }
  }
}
