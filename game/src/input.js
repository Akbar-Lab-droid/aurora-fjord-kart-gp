// Keyboard + mouse input. Arrows/WASD drive, Shift drifts, Space or
// click uses the held item, Enter starts, P pauses, R restarts.

export const keys = { left: false, right: false, up: false, down: false, drift: false };
let itemQueued = false;
let confirmQueued = false;

export function initInput(canvas, onAnyGesture) {
  const map = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ShiftLeft: 'drift', ShiftRight: 'drift',
  };
  window.addEventListener('keydown', (e) => {
    onAnyGesture();
    if (map[e.code]) { keys[map[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space') { itemQueued = true; e.preventDefault(); }
    if (e.code === 'Enter') confirmQueued = true;
    if (e.code === 'KeyP') window.dispatchEvent(new CustomEvent('game-pause'));
    if (e.code === 'KeyR') window.dispatchEvent(new CustomEvent('game-restart'));
  });
  window.addEventListener('keyup', (e) => {
    if (map[e.code]) keys[map[e.code]] = false;
  });
  canvas.addEventListener('pointerdown', () => { onAnyGesture(); itemQueued = true; confirmQueued = true; });
  // Holding the mouse on the left/right half steers toward that side.
  let mouseSteer = 0;
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons !== 1) { mouseSteer = 0; return; }
    const r = canvas.getBoundingClientRect();
    mouseSteer = (e.clientX - r.left) / r.width < 0.5 ? -1 : 1;
  });
  canvas.addEventListener('pointerup', () => { mouseSteer = 0; });
  return { get mouseSteer() { return mouseSteer; } };
}

export function takeItemPress() { const v = itemQueued; itemQueued = false; return v; }
export function takeConfirm() { const v = confirmQueued; confirmQueued = false; return v; }
export function clearQueues() { itemQueued = false; confirmQueued = false; }
