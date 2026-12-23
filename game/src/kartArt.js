// Vector art for the karts and roadside dressing. Every shape is drawn
// with canvas paths at render time — no image files, all original.
// Karts get shaded bodywork, a rear wing with endplates, hubbed wheels,
// twin exhausts with layered boost flames, a fluttering scarf and a
// number roundel on the driver's back; the fjord is dressed with snowy
// pines strung with fairy lights, lit cabins, grandstands full of
// bouncing fans, bunting arches and a start gantry with start lights.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Mix a #rrggbb colour toward white (amt > 0) or black (amt < 0).
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt));
  return `rgb(${mix(n >> 16 & 255)},${mix(n >> 8 & 255)},${mix(n & 255)})`;
}

// Draw one kart from behind, centred at (x, y) = ground contact point,
// `w` = kart width in pixels. steer leans the kart into the corner,
// spin rotates it, boost adds exhaust flames, shield draws the bubble,
// drift kicks up tier-coloured sparks, slipstream trails wind ribbons.
export function drawKart(ctx, x, y, w, racer, opts = {}) {
  const { steer = 0, spin = 0, boost = false, shield = false, frozen = false,
          bob = 0, drift = 0, time = 0 } = opts;
  const h = w * 0.78;
  ctx.save();
  ctx.translate(x, y + bob);
  if (spin) ctx.rotate(spin);
  ctx.rotate(steer * 0.09);

  // Neon underglow in the kart's own colour, then the ground shadow.
  ctx.fillStyle = racer.kart + '2e';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.02, w * 0.62, w * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = racer.kart + '40';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.02, w * 0.46, w * 0.095, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(4,8,24,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, w * 0.10, 0, 0, Math.PI * 2); ctx.fill();

  // Drift sparks: blue while charging, orange at full charge.
  if (drift > 0.05) {
    const col = drift >= 1 ? '#ff9a3c' : drift > 0.55 ? '#ffd94d' : '#57c8ff';
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const t = ((time * 3.1 + i * 0.37 + (s > 0 ? 0.19 : 0)) % 1);
        ctx.fillStyle = col;
        ctx.globalAlpha = 1 - t;
        ctx.beginPath();
        ctx.arc(s * (w * 0.46 + t * w * 0.30), -h * 0.05 - t * h * 0.22 + Math.sin(i * 7) * 3,
                Math.max(1, w * 0.022 * (1 - t * 0.6)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Boost flames: orange outer, gold middle, pale-blue core, flickering.
  if (boost) {
    for (const s of [-1, 1]) {
      const fx = s * w * 0.20;
      const flick = 0.9 + 0.25 * Math.sin(time * 43 + s * 2.4);
      const layers = [
        [0.085, 0.62, 'rgba(255,92,32,0.85)'],
        [0.058, 0.46, 'rgba(255,176,58,0.95)'],
        [0.032, 0.30, 'rgba(190,240,255,0.98)'],
      ];
      for (const [halfW, len, col] of layers) {
        const fl = w * len * flick;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(fx - w * halfW, -h * 0.15);
        ctx.quadraticCurveTo(fx - w * halfW * 0.4, -h * 0.15 + fl * 0.55, fx, -h * 0.15 + fl);
        ctx.quadraticCurveTo(fx + w * halfW * 0.4, -h * 0.15 + fl * 0.55, fx + w * halfW, -h * 0.15);
        ctx.closePath(); ctx.fill();
      }
    }
  }

  // Wheels: fat rear tyres with tread stripes and coloured hub rings,
  // smaller fronts peeking out ahead of the bodywork.
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#10121c';
    roundRect(ctx, s * w * 0.40 - w * 0.07, -h * 0.54, w * 0.14, h * 0.26, w * 0.05); ctx.fill();
    ctx.fillStyle = '#14161f';
    roundRect(ctx, s * w * 0.50 - w * 0.115, -h * 0.36, w * 0.23, h * 0.36, w * 0.07); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (let i = 0; i < 3; i++)
      ctx.fillRect(s * w * 0.50 - w * 0.115, -h * (0.30 - i * 0.10), w * 0.23, h * 0.028);
    ctx.fillStyle = '#454c66';
    ctx.beginPath(); ctx.arc(s * w * 0.50, -h * 0.18, w * 0.062, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = racer.kart; ctx.lineWidth = Math.max(1, w * 0.018);
    ctx.beginPath(); ctx.arc(s * w * 0.50, -h * 0.18, w * 0.045, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#dfe8f5';
    ctx.beginPath(); ctx.arc(s * w * 0.50, -h * 0.18, w * 0.016, 0, Math.PI * 2); ctx.fill();
  }

  // Body shell with a vertical paint gradient, side pods with dark
  // intakes, a rear bumper bar and diffuser fins.
  const paint = ctx.createLinearGradient(0, -h * 0.66, 0, h * 0.02);
  paint.addColorStop(0, shade(racer.kart, 0.38));
  paint.addColorStop(0.45, racer.kart);
  paint.addColorStop(1, shade(racer.kart, -0.42));
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.moveTo(-w * 0.43, -h * 0.10);
  ctx.quadraticCurveTo(-w * 0.47, -h * 0.54, -w * 0.25, -h * 0.62);
  ctx.lineTo(w * 0.25, -h * 0.62);
  ctx.quadraticCurveTo(w * 0.47, -h * 0.54, w * 0.43, -h * 0.10);
  ctx.quadraticCurveTo(0, h * 0.02, -w * 0.43, -h * 0.10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6,10,28,0.55)'; ctx.lineWidth = Math.max(1, w * 0.012); ctx.stroke();
  for (const s of [-1, 1]) { // side-pod intakes
    ctx.fillStyle = 'rgba(8,12,30,0.75)';
    roundRect(ctx, s * w * 0.335 - w * 0.075, -h * 0.44, w * 0.15, h * 0.20, w * 0.05); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(s * w * 0.335 - w * 0.075, -h * 0.44, w * 0.15, h * 0.035);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.30)'; // top sheen
  ctx.beginPath(); ctx.ellipse(-w * 0.08, -h * 0.56, w * 0.17, h * 0.055, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = racer.helmet; // racing stripe
  ctx.fillRect(-w * 0.045, -h * 0.64, w * 0.09, h * 0.54);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(-w * 0.045, -h * 0.64, w * 0.02, h * 0.54);
  ctx.fillStyle = '#1b1f30'; // bumper + diffuser
  roundRect(ctx, -w * 0.40, -h * 0.13, w * 0.80, h * 0.075, w * 0.03); ctx.fill();
  for (let i = -2; i <= 2; i++) ctx.fillRect(i * w * 0.11 - w * 0.012, -h * 0.055, w * 0.024, h * 0.05);
  // Twin exhaust pipes, glowing at the mouth while boosting.
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#9aa4bc';
    ctx.beginPath(); ctx.arc(s * w * 0.20, -h * 0.16, w * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = boost ? '#ffd94d' : '#232840';
    ctx.beginPath(); ctx.arc(s * w * 0.20, -h * 0.16, w * 0.032, 0, Math.PI * 2); ctx.fill();
  }

  // Rear wing on twin supports, with endplates and a painted top face.
  ctx.fillStyle = '#1b1f30';
  for (const s of [-1, 1]) ctx.fillRect(s * w * 0.16 - w * 0.025, -h * 0.78, w * 0.05, h * 0.20);
  roundRect(ctx, -w * 0.48, -h * 0.90, w * 0.96, h * 0.115, w * 0.04); ctx.fill();
  const wingPaint = ctx.createLinearGradient(0, -h * 0.90, 0, -h * 0.79);
  wingPaint.addColorStop(0, shade(racer.kart, 0.30));
  wingPaint.addColorStop(1, shade(racer.kart, -0.25));
  ctx.fillStyle = wingPaint;
  roundRect(ctx, -w * 0.48, -h * 0.90, w * 0.96, h * 0.055, w * 0.025); ctx.fill();
  for (const s of [-1, 1]) { // endplates
    ctx.fillStyle = shade(racer.kart, -0.15);
    roundRect(ctx, s * w * 0.48 - w * 0.035, -h * 0.97, w * 0.07, h * 0.20, w * 0.02); ctx.fill();
  }

  // Scarf fluttering behind the driver's neck in the slipstream.
  ctx.fillStyle = shade(racer.kart, 0.25);
  ctx.beginPath();
  const wave = Math.sin(time * 11 + x * 0.05) * h * 0.03;
  ctx.moveTo(-w * 0.10, -h * 0.82);
  ctx.quadraticCurveTo(-w * 0.30, -h * 0.80 + wave, -w * 0.38, -h * 0.68 + wave * 1.6);
  ctx.quadraticCurveTo(-w * 0.24, -h * 0.70 + wave, -w * 0.08, -h * 0.72);
  ctx.closePath(); ctx.fill();

  // Driver: two-tone suit with a number roundel, arms and gloves on a
  // spoked steering wheel, glossy helmet with strap and shine.
  const suit = ctx.createLinearGradient(0, -h * 0.80, 0, -h * 0.46);
  suit.addColorStop(0, shade(racer.helmet, 0.25));
  suit.addColorStop(1, shade(racer.helmet, -0.35));
  ctx.fillStyle = suit;
  roundRect(ctx, -w * 0.175, -h * 0.80, w * 0.35, h * 0.34, w * 0.11); ctx.fill();
  ctx.fillStyle = '#f6f9ff'; // number roundel
  ctx.beginPath(); ctx.arc(0, -h * 0.675, w * 0.082, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14161f';
  ctx.font = `900 ${w * 0.11}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(racer.num || ''), 0, -h * 0.67);
  ctx.strokeStyle = shade(racer.helmet, 0.1); ctx.lineWidth = w * 0.085; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * w * 0.15, -h * 0.74);
    ctx.quadraticCurveTo(s * w * 0.31, -h * 0.68, s * w * 0.20, -h * 0.57);
    ctx.stroke();
    ctx.fillStyle = '#f6f9ff'; // glove
    ctx.beginPath(); ctx.arc(s * w * 0.20, -h * 0.57, w * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#20242f'; ctx.lineWidth = Math.max(1.5, w * 0.03);
  ctx.beginPath(); ctx.ellipse(0, -h * 0.535, w * 0.17, h * 0.07, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = Math.max(1, w * 0.018);
  ctx.beginPath(); ctx.moveTo(-w * 0.17, -h * 0.535); ctx.lineTo(w * 0.17, -h * 0.535); ctx.stroke();

  const helm = ctx.createRadialGradient(-w * 0.06, -h * 1.03, w * 0.02, 0, -h * 0.95, w * 0.21);
  helm.addColorStop(0, shade(racer.helmet, 0.55));
  helm.addColorStop(0.55, racer.helmet);
  helm.addColorStop(1, shade(racer.helmet, -0.4));
  ctx.fillStyle = helm;
  ctx.beginPath(); ctx.arc(0, -h * 0.95, w * 0.19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6f9ff'; // helmet stripe
  ctx.beginPath();
  ctx.moveTo(-w * 0.04, -h * 1.135);
  ctx.quadraticCurveTo(0, -h * 1.16, w * 0.04, -h * 1.135);
  ctx.lineTo(w * 0.04, -h * 0.80); ctx.lineTo(-w * 0.04, -h * 0.80);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(16,24,46,0.85)'; // goggle strap
  ctx.fillRect(-w * 0.185, -h * 0.93, w * 0.37, h * 0.055);
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; // shine
  ctx.beginPath(); ctx.ellipse(-w * 0.085, -h * 1.05, w * 0.045, h * 0.035, -0.6, 0, Math.PI * 2); ctx.fill();

  if (frozen) {
    ctx.fillStyle = 'rgba(170,225,255,0.50)';
    roundRect(ctx, -w * 0.56, -h * 1.22, w * 1.12, h * 1.28, w * 0.16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1, w * 0.012);
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, -h * 1.1); ctx.lineTo(-w * 0.05, -h * 0.8); ctx.lineTo(-w * 0.28, -h * 0.45);
    ctx.moveTo(w * 0.34, -h * 1.05); ctx.lineTo(w * 0.12, -h * 0.7);
    ctx.stroke();
  }
  if (shield) {
    ctx.strokeStyle = 'rgba(127,231,255,0.9)'; ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.fillStyle = 'rgba(127,231,255,0.12)';
    ctx.beginPath(); ctx.arc(0, -h * 0.55, w * 0.68, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(0, -h * 0.55, w * 0.68, Math.PI * 1.12, Math.PI * 1.48); ctx.stroke();
    for (let i = 0; i < 5; i++) { // sparkles on the bubble
      const a = time * 2.2 + i * 1.26;
      ctx.fillStyle = 'rgba(234,255,248,0.9)';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * w * 0.68, -h * 0.55 + Math.sin(a) * w * 0.68, Math.max(1, w * 0.014), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

const CROWD_COLS = ['#ff5d8f', '#ffd94d', '#3fa7ff', '#39d98a', '#f2f2f2', '#ff7a3c', '#b78bff', '#2ee6d6'];

// Roadside dressing, drawn at ground point (x, y) with pixel height `s`.
export function drawSprite(ctx, kind, x, y, s, time) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'pine') {
    ctx.fillStyle = '#4a3220'; ctx.fillRect(-s * 0.035, -s * 0.16, s * 0.07, s * 0.16);
    const greens = ['#0c4634', '#0f5c42', '#147352', '#1a8a5f'];
    for (let i = 0; i < 4; i++) {
      const wdt = s * (0.72 - i * 0.16), base = -s * (0.10 + i * 0.24), top = base - s * 0.34;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(-wdt / 2, base);
      ctx.quadraticCurveTo(-wdt * 0.22, base - s * 0.10, 0, top);
      ctx.quadraticCurveTo(wdt * 0.22, base - s * 0.10, wdt / 2, base);
      ctx.quadraticCurveTo(0, base + s * 0.05, -wdt / 2, base);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(240,248,255,0.55)'; // snow dusting on each tier
      ctx.beginPath();
      ctx.moveTo(-wdt * 0.30, base - s * 0.13); ctx.lineTo(0, top); ctx.lineTo(wdt * 0.30, base - s * 0.13);
      ctx.quadraticCurveTo(0, base - s * 0.05, -wdt * 0.30, base - s * 0.13);
      ctx.closePath(); ctx.fill();
    }
    if (s > 42) { // fairy lights spiralling up the tree
      for (let i = 0; i < 9; i++) {
        const t = i / 9, lx = Math.sin(t * 9 + x) * s * 0.30 * (1 - t * 0.7);
        ctx.fillStyle = CROWD_COLS[i % CROWD_COLS.length];
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 5 + i * 1.7);
        ctx.beginPath(); ctx.arc(lx, -s * (0.18 + t * 0.78), Math.max(1, s * 0.022), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  } else if (kind === 'lantern') {
    const flicker = 0.85 + 0.15 * Math.sin(time * 7 + x * 0.05);
    ctx.fillStyle = '#232840';
    ctx.fillRect(-s * 0.022, -s * 0.66, s * 0.044, s * 0.66);
    ctx.fillRect(-s * 0.16, -s * 0.66, s * 0.32, s * 0.035); // cross arm
    for (const dx of [-0.13, 0.13]) { // a pair of hanging lanterns
      ctx.fillStyle = `rgba(255,176,72,${0.20 * flicker})`;
      ctx.beginPath(); ctx.arc(s * dx, -s * 0.56, s * 0.30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,205,110,${0.34 * flicker})`;
      ctx.beginPath(); ctx.arc(s * dx, -s * 0.56, s * 0.17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb84d';
      roundRect(ctx, s * dx - s * 0.06, -s * 0.65, s * 0.12, s * 0.18, s * 0.04); ctx.fill();
      ctx.fillStyle = '#fff0c0';
      roundRect(ctx, s * dx - s * 0.032, -s * 0.62, s * 0.064, s * 0.12, s * 0.025); ctx.fill();
    }
    ctx.fillStyle = '#232840';
    ctx.beginPath(); ctx.moveTo(-s * 0.09, -s * 0.66); ctx.lineTo(0, -s * 0.76); ctx.lineTo(s * 0.09, -s * 0.66); ctx.closePath(); ctx.fill();
  } else if (kind === 'cabin') {
    // A lit fjord cabin: timber walls, snow roof, smoking chimney.
    const wdt = s * 1.5, hgt = s * 0.78;
    ctx.fillStyle = '#5a3d24'; ctx.fillRect(-wdt / 2, -hgt, wdt, hgt);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 1; i < 4; i++) ctx.fillRect(-wdt / 2, -hgt + i * hgt / 4, wdt, Math.max(1, s * 0.015));
    ctx.fillStyle = '#ffd94d'; // warm windows
    for (const dx of [-0.42, 0.08, 0.48]) {
      ctx.fillRect(s * dx - s * 0.09, -hgt * 0.72, s * 0.18, s * 0.20);
      ctx.fillStyle = '#8a5a1d';
      ctx.fillRect(s * dx - s * 0.012, -hgt * 0.72, s * 0.024, s * 0.20);
      ctx.fillStyle = '#ffd94d';
    }
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-s * 0.11, -hgt * 0.52, s * 0.22, hgt * 0.52); // door
    ctx.fillStyle = '#7a2e22'; // roof
    ctx.beginPath();
    ctx.moveTo(-wdt / 2 - s * 0.16, -hgt); ctx.lineTo(0, -hgt - s * 0.52); ctx.lineTo(wdt / 2 + s * 0.16, -hgt);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(240,248,255,0.92)'; // snow on the roof
    ctx.beginPath();
    ctx.moveTo(-wdt / 2 - s * 0.16, -hgt); ctx.lineTo(0, -hgt - s * 0.52); ctx.lineTo(wdt / 2 + s * 0.16, -hgt);
    ctx.lineTo(wdt * 0.30, -hgt - s * 0.10); ctx.lineTo(0, -hgt - s * 0.36); ctx.lineTo(-wdt * 0.30, -hgt - s * 0.10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4c5878'; ctx.fillRect(s * 0.38, -hgt - s * 0.52, s * 0.16, s * 0.34); // chimney
    for (let i = 0; i < 4; i++) { // smoke puffs
      const t = ((time * 0.35 + i * 0.25 + x * 0.001) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(230,240,250,${0.35 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(s * 0.46 + t * s * 0.35, -hgt - s * (0.56 + t * 0.55), s * (0.07 + t * 0.13), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'rock') {
    const grad = ctx.createLinearGradient(0, -s * 0.5, 0, 0);
    grad.addColorStop(0, '#67739a'); grad.addColorStop(1, '#39436a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, 0); ctx.lineTo(-s * 0.30, -s * 0.36); ctx.lineTo(-s * 0.05, -s * 0.50);
    ctx.lineTo(s * 0.30, -s * 0.34); ctx.lineTo(s * 0.44, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(10,16,40,0.5)'; ctx.lineWidth = Math.max(1, s * 0.015);
    ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.50); ctx.lineTo(s * 0.02, -s * 0.18); ctx.lineTo(s * 0.22, 0); ctx.stroke();
    ctx.fillStyle = 'rgba(240,248,255,0.9)';
    ctx.beginPath(); ctx.moveTo(-s * 0.20, -s * 0.43); ctx.lineTo(-s * 0.05, -s * 0.50); ctx.lineTo(s * 0.16, -s * 0.39); ctx.lineTo(-s * 0.02, -s * 0.33); ctx.closePath(); ctx.fill();
  } else if (kind === 'sign') {
    ctx.fillStyle = '#232840'; ctx.fillRect(-s * 0.025, -s * 0.55, s * 0.05, s * 0.55);
    const grad = ctx.createLinearGradient(0, -s * 0.9, 0, -s * 0.54);
    grad.addColorStop(0, '#12a58d'); grad.addColorStop(1, '#0a5f54');
    ctx.fillStyle = grad; roundRect(ctx, -s * 0.32, -s * 0.90, s * 0.64, s * 0.36, s * 0.05); ctx.fill();
    ctx.strokeStyle = '#eafff8'; ctx.lineWidth = Math.max(1, s * 0.02); ctx.stroke();
    ctx.fillStyle = '#eafff8';
    ctx.font = `bold ${Math.max(6, s * 0.165)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('FJORD →', 0, -s * 0.72);
  } else if (kind === 'banner') {
    // A tall pole flying a pennant, with a string of bunting below it.
    ctx.fillStyle = '#232840'; ctx.fillRect(-s * 0.02, -s * 1.2, s * 0.04, s * 1.2);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(0, -s * 1.22, s * 0.045, 0, Math.PI * 2); ctx.fill();
    const flutter = Math.sin(time * 6 + x * 0.08) * s * 0.05;
    ctx.fillStyle = '#e63b2e';
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.2);
    ctx.quadraticCurveTo(s * 0.26, -s * 1.14 + flutter, s * 0.46, -s * 1.04 + flutter * 1.5);
    ctx.quadraticCurveTo(s * 0.24, -s * 0.98 + flutter, 0, -s * 0.92);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(s * 0.14, -s * 1.06 + flutter * 0.6, s * 0.05, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) { // bunting triangles down the pole
      ctx.fillStyle = CROWD_COLS[(i + 2) % CROWD_COLS.length];
      const by = -s * (0.84 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(0, by); ctx.lineTo(s * 0.17, by - s * 0.03); ctx.lineTo(s * 0.02, by - s * 0.11);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'stand') {
    // Grandstand: tiered crowd of bouncing fans, flags, floodlights
    // and a roof banner.
    const wdt = s * 2.7, hgt = s * 1.08;
    ctx.fillStyle = '#232a4a'; ctx.fillRect(-wdt / 2, -hgt, wdt, hgt);
    ctx.fillStyle = '#2e3760';
    for (let r = 0; r < 6; r++) ctx.fillRect(-wdt / 2, -hgt + r * hgt / 6, wdt, hgt / 12);
    if (s > 24) {
      for (let r = 0; r < 6; r++)
        for (let c = 0; c < 30; c++) {
          const bounce = Math.abs(Math.sin(time * 5.5 + c * 1.31 + r * 2.1)) * s * 0.03;
          const fx = -wdt / 2 + (c + 0.5) * wdt / 30;
          const fy = -hgt + (r + 0.72) * hgt / 6.4 - bounce;
          ctx.fillStyle = CROWD_COLS[(r * 7 + c * 3) % CROWD_COLS.length];
          ctx.beginPath(); ctx.arc(fx, fy, s * 0.034, 0, Math.PI * 2); ctx.fill(); // head
          ctx.fillRect(fx - s * 0.03, fy + s * 0.03, s * 0.06, s * 0.055);          // body
        }
    }
    ctx.fillStyle = '#ffd94d'; // hoarding along the front
    ctx.fillRect(-wdt / 2, -s * 0.14, wdt, s * 0.14);
    ctx.fillStyle = '#7a3c00';
    ctx.font = `900 ${Math.max(6, s * 0.10)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (s > 34) ctx.fillText('★ AURORA FJORD GP ★', 0, -s * 0.07);
    const roof = ctx.createLinearGradient(0, -hgt - s * 0.4, 0, -hgt);
    roof.addColorStop(0, '#1d4e89'); roof.addColorStop(1, '#123a6d');
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(-wdt / 2 - s * 0.18, -hgt); ctx.lineTo(0, -hgt - s * 0.40); ctx.lineTo(wdt / 2 + s * 0.18, -hgt);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(240,248,255,0.85)'; // snow line on the roof
    ctx.beginPath();
    ctx.moveTo(-wdt * 0.28, -hgt - s * 0.20); ctx.lineTo(0, -hgt - s * 0.40); ctx.lineTo(wdt * 0.28, -hgt - s * 0.20);
    ctx.lineTo(0, -hgt - s * 0.28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eafff8';
    ctx.font = `900 ${Math.max(7, s * 0.16)}px system-ui, sans-serif`;
    if (s > 40) ctx.fillText('AURORA FJORD GP', 0, -hgt - s * 0.11);
    for (const fx of [-0.42, 0, 0.42]) { // flags on the roofline
      const px = fx * wdt, py = -hgt - s * (0.40 - Math.abs(fx) * 0.55);
      ctx.strokeStyle = '#dfe8f5'; ctx.lineWidth = Math.max(1, s * 0.016);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - s * 0.30); ctx.stroke();
      ctx.fillStyle = CROWD_COLS[Math.abs(Math.round(fx * 10)) % CROWD_COLS.length];
      const fl = Math.sin(time * 7 + fx * 9) * s * 0.03;
      ctx.beginPath();
      ctx.moveTo(px, py - s * 0.30); ctx.lineTo(px + s * 0.24, py - s * 0.24 + fl); ctx.lineTo(px, py - s * 0.17);
      ctx.closePath(); ctx.fill();
    }
    for (const fx of [-0.52, 0.52]) { // floodlight glow at the corners
      const gx = fx * wdt, gy = -hgt - s * 0.06;
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, s * 0.34);
      glow.addColorStop(0, 'rgba(220,242,255,0.75)'); glow.addColorStop(1, 'rgba(220,242,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(gx, gy, s * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f4f8ff';
      ctx.beginPath(); ctx.arc(gx, gy, Math.max(1.5, s * 0.035), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// The start gantry spans the road; drawn separately with road width.
// `lights` > 0 shows that many red start lights, 0 shows green.
export function drawGantry(ctx, x, y, roadHalfW, s, lights = 0, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  const top = -s * 1.62;
  // Truss towers either side of the road.
  for (const side of [-1, 1]) {
    const tx = side * (roadHalfW + s * 0.10);
    ctx.strokeStyle = '#3a4266'; ctx.lineWidth = Math.max(1.5, s * 0.035);
    ctx.beginPath();
    ctx.moveTo(tx - s * 0.09, 0); ctx.lineTo(tx - s * 0.09, top);
    ctx.moveTo(tx + s * 0.09, 0); ctx.lineTo(tx + s * 0.09, top);
    for (let i = 0; i < 6; i++) {
      const y0 = top * i / 6, y1 = top * (i + 1) / 6;
      ctx.moveTo(tx - s * 0.09, y0); ctx.lineTo(tx + s * 0.09, y1);
      ctx.moveTo(tx + s * 0.09, y0); ctx.lineTo(tx - s * 0.09, y1);
    }
    ctx.stroke();
    // Floodlight on each tower.
    const glow = ctx.createRadialGradient(tx, top - s * 0.05, 0, tx, top - s * 0.05, s * 0.42);
    glow.addColorStop(0, 'rgba(220,242,255,0.8)'); glow.addColorStop(1, 'rgba(220,242,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(tx, top - s * 0.05, s * 0.42, 0, Math.PI * 2); ctx.fill();
  }
  // Banner beam with chequer trim top and bottom.
  const beamW = roadHalfW * 2 + s * 0.44, beamY = top - s * 0.40, beamH = s * 0.46;
  const beam = ctx.createLinearGradient(0, beamY, 0, beamY + beamH);
  beam.addColorStop(0, '#1a2450'); beam.addColorStop(1, '#0d1434');
  ctx.fillStyle = beam;
  roundRect(ctx, -beamW / 2, beamY, beamW, beamH, s * 0.06); ctx.fill();
  ctx.strokeStyle = 'rgba(127,231,255,0.6)'; ctx.lineWidth = Math.max(1, s * 0.02); ctx.stroke();
  const cell = s * 0.105;
  for (const cy of [beamY, beamY + beamH - cell * 0.8])
    for (let i = 0; i * cell < beamW; i++) {
      ctx.fillStyle = i % 2 ? '#f2f2f2' : '#14161f';
      ctx.fillRect(-beamW / 2 + i * cell, cy, cell, cell * 0.8);
    }
  ctx.fillStyle = '#ffd94d';
  ctx.font = `900 ${Math.max(9, s * 0.30)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ AURORA FJORD KART GP ★', 0, beamY + beamH / 2);
  // Start-light pod hanging under the beam.
  const podW = s * 0.92, podY = beamY + beamH + s * 0.05;
  ctx.fillStyle = '#10182e';
  roundRect(ctx, -podW / 2, podY, podW, s * 0.24, s * 0.06); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(1, s * 0.015); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const lx = -podW / 2 + podW * (i + 0.5) / 5, ly = podY + s * 0.12;
    const lit = lights > 0 ? i < lights : true;
    const col = lights > 0 ? '#ff3b30' : '#2ee66b';
    if (lit) {
      const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, s * 0.13);
      glow.addColorStop(0, col + 'cc'); glow.addColorStop(1, col + '00');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lx, ly, s * 0.13, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = lit ? col : '#2a3050';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.5, s * 0.055), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// A bunting arch over the road: two poles and sagging strings of
// pennant triangles, used to dress the item rows and corners.
export function drawBuntingArch(ctx, x, y, roadHalfW, s, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  const top = -s * 1.5, half = roadHalfW + s * 0.14;
  ctx.fillStyle = '#232840';
  ctx.fillRect(-half - s * 0.035, top, s * 0.07, -top);
  ctx.fillRect(half - s * 0.035, top, s * 0.07, -top);
  for (const row of [0, 1]) {
    const sag = s * (0.34 + row * 0.20), y0 = top + row * s * 0.30;
    ctx.strokeStyle = 'rgba(234,255,248,0.65)';
    ctx.lineWidth = Math.max(1, s * 0.018);
    ctx.beginPath();
    ctx.moveTo(-half, y0);
    ctx.quadraticCurveTo(0, y0 + sag * 2, half, y0);
    ctx.stroke();
    const n = 13;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const px = -half + 2 * half * t;
      const py = y0 + 4 * sag * t * (1 - t);
      const sway = Math.sin(time * 4 + i * 1.3 + row) * s * 0.02;
      ctx.fillStyle = CROWD_COLS[(i + row * 3) % CROWD_COLS.length];
      ctx.beginPath();
      ctx.moveTo(px - s * 0.09, py);
      ctx.lineTo(px + s * 0.09, py);
      ctx.lineTo(px + sway, py + s * 0.20);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

// Floating pickup: glowing item lantern cube, or a spinning coin.
export function drawPickup(ctx, kind, x, y, s, time) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'item') {
    const bobY = Math.sin(time * 3.2 + x * 0.02) * s * 0.10;
    // Light pool on the road beneath the box.
    ctx.fillStyle = 'rgba(255,196,92,0.28)';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.02, s * 0.5, s * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, bobY);
    const glow = ctx.createRadialGradient(0, -s * 0.5, 0, 0, -s * 0.5, s * 0.95);
    glow.addColorStop(0, 'rgba(255,217,77,0.60)'); glow.addColorStop(1, 'rgba(255,217,77,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -s * 0.5, s * 0.95, 0, Math.PI * 2); ctx.fill();
    // Orbiting sparkles.
    for (let i = 0; i < 6; i++) {
      const a = time * 2.6 + i * 1.05 + x * 0.01;
      ctx.fillStyle = 'rgba(255,240,192,0.95)';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * 0.62, -s * 0.5 + Math.sin(a) * s * 0.34, Math.max(1, s * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.rotate(Math.sin(time * 2.4 + x * 0.01) * 0.14);
    // Cube: front face, top face and side face for a 3D read.
    const d = s * 0.16;
    ctx.fillStyle = '#ff9a3c'; // side
    ctx.beginPath();
    ctx.moveTo(s * 0.42, -s * 0.92); ctx.lineTo(s * 0.42 + d, -s * 0.92 - d);
    ctx.lineTo(s * 0.42 + d, -s * 0.08 - d); ctx.lineTo(s * 0.42, -s * 0.08);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe98a'; // top
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, -s * 0.92); ctx.lineTo(-s * 0.42 + d, -s * 0.92 - d);
    ctx.lineTo(s * 0.42 + d, -s * 0.92 - d); ctx.lineTo(s * 0.42, -s * 0.92);
    ctx.closePath(); ctx.fill();
    const grad = ctx.createLinearGradient(0, -s, 0, 0);
    grad.addColorStop(0, '#ffe98a'); grad.addColorStop(0.55, '#ffc93c'); grad.addColorStop(1, '#ff9a3c');
    ctx.fillStyle = grad;
    roundRect(ctx, -s * 0.42, -s * 0.92, s * 0.84, s * 0.84, s * 0.13); ctx.fill();
    ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = Math.max(1.5, s * 0.045); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; // gloss streak
    ctx.beginPath();
    ctx.moveTo(-s * 0.34, -s * 0.86); ctx.lineTo(-s * 0.10, -s * 0.86);
    ctx.lineTo(-s * 0.26, -s * 0.16); ctx.lineTo(-s * 0.38, -s * 0.16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a3c00';
    ctx.font = `900 ${s * 0.60}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, -s * 0.49);
  } else if (kind === 'coin') {
    const squash = Math.abs(Math.cos(time * 4 + x * 0.03));
    const glow = ctx.createRadialGradient(0, -s * 0.42, 0, 0, -s * 0.42, s * 0.55);
    glow.addColorStop(0, 'rgba(255,217,77,0.45)'); glow.addColorStop(1, 'rgba(255,217,77,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -s * 0.42, s * 0.55, 0, Math.PI * 2); ctx.fill();
    const grad = ctx.createLinearGradient(0, -s * 0.75, 0, -s * 0.1);
    grad.addColorStop(0, '#ffe98a'); grad.addColorStop(1, '#f5a623');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(0, -s * 0.42, s * 0.31 * (0.25 + 0.75 * squash), s * 0.31, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9930a'; ctx.lineWidth = Math.max(1, s * 0.045); ctx.stroke();
    ctx.fillStyle = '#c9930a';
    ctx.font = `900 ${s * 0.36}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (squash > 0.45) ctx.fillText('★', 0, -s * 0.40);
  }
  ctx.restore();
}
