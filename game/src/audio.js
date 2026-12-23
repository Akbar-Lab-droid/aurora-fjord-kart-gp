// Tiny WebAudio synth: engine hum that follows speed, pickup chimes,
// boost whoosh, countdown beeps and a finish fanfare. No audio files.

let ctx = null, engineOsc = null, engineGain = null, master = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 60;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(master);
    engineOsc.start();
  } catch { ctx = null; }
}

export function engineSound(speedRatio, racing) {
  if (!ctx) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, t, 0.06);
  engineGain.gain.setTargetAtTime(racing ? 0.035 + speedRatio * 0.05 : 0, t, 0.1);
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  coin: () => { tone(1318, 0.09, 'square', 0.07); tone(1760, 0.16, 'square', 0.07, null, 0.07); },
  item: () => { tone(660, 0.12, 'triangle', 0.16, 990); tone(1320, 0.18, 'triangle', 0.14, null, 0.1); },
  boost: () => tone(220, 0.55, 'sawtooth', 0.12, 880),
  drift: () => tone(340, 0.3, 'sawtooth', 0.06, 620),
  bump: () => tone(110, 0.18, 'square', 0.16, 55),
  spin: () => tone(700, 0.6, 'triangle', 0.15, 140),
  frost: () => { tone(1568, 0.3, 'sine', 0.14, 2093); tone(2093, 0.4, 'sine', 0.1, 2637, 0.12); },
  shield: () => tone(523, 0.35, 'sine', 0.14, 784),
  beep: () => tone(440, 0.16, 'square', 0.12),
  go: () => tone(880, 0.5, 'square', 0.16),
  lap: () => { tone(784, 0.14, 'triangle', 0.16); tone(1046, 0.22, 'triangle', 0.16, null, 0.13); },
  fanfare: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.18, null, i * 0.16)),
};
