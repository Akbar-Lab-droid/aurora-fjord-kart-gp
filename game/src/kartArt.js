// Vector art for the karts and roadside dressing. Every shape is drawn
// with canvas paths at render time — no image files, all original.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Draw one kart from behind, centred at (x, y) = ground contact point,
// `w` = kart width in pixels. steer leans the kart, spin rotates it,
// boost adds exhaust flames, shield draws the bubble.
export function drawKart(ctx, x, y, w, racer, opts = {}) {
  const { steer = 0, spin = 0, boost = false, shield = false, frozen = false, bob = 0 } = opts;
  const h = w * 0.78;
  ctx.save();
  ctx.translate(x, y + bob);
  if (spin) ctx.rotate(spin);
  ctx.rotate(steer * 0.06);

  // Ground shadow
  ctx.fillStyle = 'rgba(4,8,24,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, w * 0.10, 0, 0, Math.PI * 2); ctx.fill();

  // Boost flames
  if (boost) {
    for (const s of [-1, 1]) {
      const fx = s * w * 0.20, fl = w * (0.42 + Math.random() * 0.22);
      const grad = ctx.createLinearGradient(fx, -h * 0.16, fx, -h * 0.16 + fl);
      grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.4, '#ffb03a'); grad.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.07, -h * 0.16);
      ctx.lineTo(fx + w * 0.07, -h * 0.16);
      ctx.lineTo(fx, -h * 0.16 + fl);
      ctx.closePath(); ctx.fill();
    }
  }

  // Rear wheels
  ctx.fillStyle = '#14161f';
  for (const s of [-1, 1]) {
    roundRect(ctx, s * w * 0.50 - w * 0.11, -h * 0.34, w * 0.22, h * 0.34, w * 0.06); ctx.fill();
    ctx.fillStyle = '#3a3f52';
    roundRect(ctx, s * w * 0.50 - w * 0.05, -h * 0.27, w * 0.10, h * 0.20, w * 0.03); ctx.fill();
    ctx.fillStyle = '#14161f';
  }
  // Front wheels peeking out
  for (const s of [-1, 1]) {
    roundRect(ctx, s * w * 0.40 - w * 0.07, -h * 0.52, w * 0.14, h * 0.24, w * 0.05); ctx.fill();
  }

  // Kart body: nose cone, side pods, rear wing
  ctx.fillStyle = racer.kart;
  ctx.beginPath(); // main shell
  ctx.moveTo(-w * 0.42, -h * 0.10);
  ctx.quadraticCurveTo(-w * 0.46, -h * 0.52, -w * 0.24, -h * 0.60);
  ctx.lineTo(w * 0.24, -h * 0.60);
  ctx.quadraticCurveTo(w * 0.46, -h * 0.52, w * 0.42, -h * 0.10);
  ctx.quadraticCurveTo(0, h * 0.02, -w * 0.42, -h * 0.10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; // top sheen
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.55, w * 0.20, h * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = racer.helmet; // racing stripe
  ctx.fillRect(-w * 0.045, -h * 0.62, w * 0.09, h * 0.52);
  // Rear wing
  ctx.fillStyle = '#1b1f30';
  roundRect(ctx, -w * 0.46, -h * 0.86, w * 0.92, h * 0.11, w * 0.04); ctx.fill();
  ctx.fillStyle = racer.kart;
  roundRect(ctx, -w * 0.46, -h * 0.86, w * 0.92, h * 0.045, w * 0.02); ctx.fill();
  ctx.fillStyle = '#1b1f30';
  ctx.fillRect(-w * 0.05, -h * 0.76, w * 0.10, h * 0.18);
  // Exhausts
  ctx.fillStyle = '#8b93a8';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * w * 0.20, -h * 0.16, w * 0.045, 0, Math.PI * 2); ctx.fill(); }

  // Driver: suit, arms to the wheel, helmet with visor stripe
  ctx.fillStyle = racer.helmet;
  roundRect(ctx, -w * 0.17, -h * 0.78, w * 0.34, h * 0.30, w * 0.10); ctx.fill(); // torso
  ctx.strokeStyle = racer.helmet; ctx.lineWidth = w * 0.085; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * w * 0.15, -h * 0.72);
    ctx.quadraticCurveTo(s * w * 0.30, -h * 0.66, s * w * 0.20, -h * 0.56);
    ctx.stroke();
  }
  ctx.fillStyle = '#20242f'; // steering wheel
  ctx.beginPath(); ctx.ellipse(0, -h * 0.57, w * 0.17, h * 0.075, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = racer.helmet; // helmet
  ctx.beginPath(); ctx.arc(0, -h * 0.94, w * 0.185, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; // helmet stripe
  ctx.fillRect(-w * 0.035, -h * 1.125, w * 0.07, h * 0.30);
  ctx.fillStyle = '#10182e'; // visor shadow at the back rim
  ctx.beginPath(); ctx.ellipse(0, -h * 0.86, w * 0.15, h * 0.05, 0, 0, Math.PI); ctx.fill();

  if (frozen) {
    ctx.fillStyle = 'rgba(170,225,255,0.55)';
    roundRect(ctx, -w * 0.55, -h * 1.2, w * 1.1, h * 1.25, w * 0.16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  }
  if (shield) {
    ctx.strokeStyle = 'rgba(127,231,255,0.9)'; ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.fillStyle = 'rgba(127,231,255,0.13)';
    ctx.beginPath(); ctx.arc(0, -h * 0.55, w * 0.68, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(0, -h * 0.55, w * 0.68, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke();
  }
  ctx.restore();
}

// Roadside dressing, drawn at ground point (x, y) with pixel height `s`.
export function drawSprite(ctx, kind, x, y, s, time) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'pine') {
    ctx.fillStyle = '#4a3220'; ctx.fillRect(-s * 0.03, -s * 0.18, s * 0.06, s * 0.18);
    const greens = ['#0e4d3a', '#12634a', '#177a58'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = greens[i];
      const wdt = s * (0.62 - i * 0.15), top = -s * (0.42 + i * 0.30);
      ctx.beginPath();
      ctx.moveTo(-wdt / 2, -s * 0.12 - i * s * 0.26);
      ctx.lineTo(0, top); ctx.lineTo(wdt / 2, -s * 0.12 - i * s * 0.26);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(240,248,255,0.85)'; // snow cap
    ctx.beginPath(); ctx.moveTo(-s * 0.07, -s * 0.94); ctx.lineTo(0, -s * 1.04); ctx.lineTo(s * 0.07, -s * 0.94); ctx.closePath(); ctx.fill();
  } else if (kind === 'lantern') {
    const flicker = 0.85 + 0.15 * Math.sin(time * 7 + x * 0.05);
    ctx.fillStyle = '#232840'; ctx.fillRect(-s * 0.02, -s * 0.62, s * 0.04, s * 0.62);
    const glow = ctx.createRadialGradient(0, -s * 0.68, 0, 0, -s * 0.68, s * 0.34);
    glow.addColorStop(0, `rgba(255,196,92,${0.75 * flicker})`);
    glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -s * 0.68, s * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    roundRect(ctx, -s * 0.07, -s * 0.78, s * 0.14, s * 0.20, s * 0.04); ctx.fill();
    ctx.fillStyle = '#fff0c0';
    roundRect(ctx, -s * 0.04, -s * 0.75, s * 0.08, s * 0.14, s * 0.03); ctx.fill();
    ctx.fillStyle = '#232840';
    ctx.beginPath(); ctx.moveTo(-s * 0.10, -s * 0.78); ctx.lineTo(0, -s * 0.88); ctx.lineTo(s * 0.10, -s * 0.78); ctx.closePath(); ctx.fill();
  } else if (kind === 'rock') {
    ctx.fillStyle = '#4c5878';
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, 0); ctx.lineTo(-s * 0.28, -s * 0.34); ctx.lineTo(0, -s * 0.46);
    ctx.lineTo(s * 0.34, -s * 0.30); ctx.lineTo(s * 0.42, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(240,248,255,0.8)';
    ctx.beginPath(); ctx.moveTo(-s * 0.16, -s * 0.40); ctx.lineTo(0, -s * 0.46); ctx.lineTo(s * 0.18, -s * 0.36); ctx.lineTo(0, -s * 0.30); ctx.closePath(); ctx.fill();
  } else if (kind === 'sign') {
    ctx.fillStyle = '#232840'; ctx.fillRect(-s * 0.025, -s * 0.55, s * 0.05, s * 0.55);
    ctx.fillStyle = '#0e7a6d'; roundRect(ctx, -s * 0.30, -s * 0.88, s * 0.60, s * 0.34, s * 0.05); ctx.fill();
    ctx.strokeStyle = '#eafff8'; ctx.lineWidth = Math.max(1, s * 0.02); ctx.stroke();
    ctx.fillStyle = '#eafff8';
    ctx.font = `bold ${Math.max(6, s * 0.16)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('FJORD →', 0, -s * 0.71);
  } else if (kind === 'banner') {
    ctx.fillStyle = '#232840'; ctx.fillRect(-s * 0.02, -s * 1.15, s * 0.04, s * 1.15);
    ctx.fillStyle = '#e63b2e';
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.15); ctx.lineTo(s * 0.42, -s * 1.02); ctx.lineTo(0, -s * 0.88);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(s * 0.13, -s * 1.02, s * 0.05, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'stand') {
    // Grandstand with a crowd of coloured dots and a roof.
    const wdt = s * 2.6, hgt = s * 1.05;
    ctx.fillStyle = '#2a3050'; ctx.fillRect(-wdt / 2, -hgt, wdt, hgt);
    const cols = ['#ff5d8f', '#ffd94d', '#3fa7ff', '#39d98a', '#f2f2f2', '#ff7a3c'];
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 26; c++) {
        ctx.fillStyle = cols[(r * 7 + c * 3) % cols.length];
        const bounce = Math.sin(time * 6 + c * 1.3 + r) * s * 0.012;
        ctx.beginPath();
        ctx.arc(-wdt / 2 + (c + 0.5) * wdt / 26, -hgt + (r + 0.7) * hgt / 7 + bounce, s * 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
    ctx.fillStyle = '#123a6d';
    ctx.beginPath();
    ctx.moveTo(-wdt / 2 - s * 0.15, -hgt); ctx.lineTo(0, -hgt - s * 0.34); ctx.lineTo(wdt / 2 + s * 0.15, -hgt);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eafff8';
    ctx.font = `bold ${Math.max(7, s * 0.17)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (s > 40) ctx.fillText('AURORA FJORD GP', 0, -hgt - s * 0.10);
  }
  ctx.restore();
}

// The start gantry spans the road; drawn separately with road width.
export function drawGantry(ctx, x, y, roadHalfW, s) {
  ctx.save();
  ctx.translate(x, y);
  const top = -s * 1.55;
  ctx.fillStyle = '#232840';
  ctx.fillRect(-roadHalfW - s * 0.10, top, s * 0.14, -top);
  ctx.fillRect(roadHalfW - s * 0.04, top, s * 0.14, -top);
  ctx.fillStyle = '#10182e';
  roundRect(ctx, -roadHalfW - s * 0.16, top - s * 0.34, roadHalfW * 2 + s * 0.32, s * 0.40, s * 0.06); ctx.fill();
  // Checker trim
  const cell = s * 0.11;
  for (let i = 0; i * cell < roadHalfW * 2 + s * 0.32; i++) {
    ctx.fillStyle = i % 2 ? '#f2f2f2' : '#14161f';
    ctx.fillRect(-roadHalfW - s * 0.16 + i * cell, top + s * 0.06, cell, cell * 0.8);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.font = `900 ${Math.max(9, s * 0.30)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ AURORA FJORD KART GP ★', 0, top - s * 0.14);
  ctx.restore();
}

// Floating pickup: item lantern box, coin, or boost pad chevrons.
export function drawPickup(ctx, kind, x, y, s, time) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'item') {
    const bobY = Math.sin(time * 3.2 + x * 0.02) * s * 0.10;
    ctx.translate(0, bobY);
    const glow = ctx.createRadialGradient(0, -s * 0.5, 0, 0, -s * 0.5, s * 0.85);
    glow.addColorStop(0, 'rgba(255,217,77,0.55)'); glow.addColorStop(1, 'rgba(255,217,77,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -s * 0.5, s * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.sin(time * 2.4 + x * 0.01) * 0.16);
    const grad = ctx.createLinearGradient(0, -s, 0, 0);
    grad.addColorStop(0, '#ffe98a'); grad.addColorStop(1, '#ff9a3c');
    ctx.fillStyle = grad;
    roundRect(ctx, -s * 0.42, -s * 0.92, s * 0.84, s * 0.84, s * 0.16); ctx.fill();
    ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = Math.max(1.5, s * 0.05); ctx.stroke();
    ctx.fillStyle = '#7a3c00';
    ctx.font = `900 ${s * 0.62}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, -s * 0.48);
  } else if (kind === 'coin') {
    const squash = Math.abs(Math.cos(time * 4 + x * 0.03));
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.42, s * 0.30 * (0.25 + 0.75 * squash), s * 0.30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9930a'; ctx.lineWidth = Math.max(1, s * 0.045); ctx.stroke();
    ctx.fillStyle = '#c9930a';
    ctx.font = `900 ${s * 0.34}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (squash > 0.45) ctx.fillText('★', 0, -s * 0.40);
  }
  ctx.restore();
}
