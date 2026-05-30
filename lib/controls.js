// A tiny singleton input store shared by keyboard + touch.
// Read directly inside useFrame so changing it never triggers React re-renders.

export const controls = {
  forward: false,
  back: false,
  left: false,
  right: false,
  brake: false,
  resetRequested: false,
};

const keyMap = {
  // Arrow up/down are intentionally inverted vs. WASD.
  ArrowUp: 'back', KeyW: 'forward',
  ArrowDown: 'forward', KeyS: 'back',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'brake',
};

export function setControl(name, value) {
  if (name in controls) controls[name] = value;
}

export function requestReset() {
  controls.resetRequested = true;
}

// Attach global keyboard listeners. Returns a detach function.
export function attachKeyboard() {
  const down = (e) => {
    if (e.code === 'KeyR') { controls.resetRequested = true; return; }
    const k = keyMap[e.code];
    if (k) { controls[k] = true; e.preventDefault(); }
  };
  const up = (e) => {
    const k = keyMap[e.code];
    if (k) { controls[k] = false; e.preventDefault(); }
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}
