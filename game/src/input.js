// Keyboard and mouse input. The game reads one plain state object each
// step: throttle and brake as booleans, steering as -1..1, plus edge flags
// for the keys that start, pause and restart a race.

export function createInput() {
  const state = {
    up: false, down: false, left: false, right: false, drift: false,
    startPressed: false, pausePressed: false,
    clicked: false, clickX: 0, clickY: 0,
  };
  const down = new Set();

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'drift',
  };

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (action) {
      state[action] = true;
      down.add(action);
      event.preventDefault();
    }
    if (event.code === 'Enter') state.startPressed = true;
    if (event.code === 'KeyP' || event.code === 'Escape') state.pausePressed = true;
    if (event.code === 'KeyR') state.startPressed = true;
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) {
      down.delete(action);
      state[action] = down.has(action);
      event.preventDefault();
    }
  });
  window.addEventListener('blur', () => {
    down.clear();
    state.up = state.down = state.left = state.right = state.drift = false;
  });

  return { state };
}

/** Attach mouse handling to the canvas; clicks arrive in logical field units. */
export function watchMouse(canvas, scale, state) {
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.clickX = (event.clientX - rect.left) / rect.width * scale.width;
    state.clickY = (event.clientY - rect.top) / rect.height * scale.height;
    state.clicked = true;
  });
}

/** Steering as a signed value: left is negative, right is positive. */
export function steerOf(state) {
  return (state.right ? 1 : 0) - (state.left ? 1 : 0);
}

/** Clear the one-frame edge flags after the step that consumed them. */
export function consumeEdges(state) {
  state.startPressed = false;
  state.pausePressed = false;
  state.clicked = false;
}
