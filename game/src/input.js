// Keyboard and mouse input. Held keys steer the player; the mouse aims and gathers;
// one-shot presses (craft, cook, pause, confirm) are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CRAFT_FIRE = 4;
export const ACTION_CRAFT_TORCH = 8;
export const ACTION_CRAFT_SPEAR = 16;
export const ACTION_CRAFT_WALL = 32;
export const ACTION_COOK = 64;
export const ACTION_MENU = 128;
export const ACTION_EAT = 256;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

const CRAFT_KEYS = new Map([
  ['Digit1', ACTION_CRAFT_FIRE],
  ['Digit2', ACTION_CRAFT_TORCH],
  ['Digit3', ACTION_CRAFT_SPEAR],
  ['Digit4', ACTION_CRAFT_WALL],
  ['Digit5', ACTION_COOK],
]);

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let mouseClicked = false;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code) || DOWN.has(event.code) || LEFT.has(event.code) || RIGHT.has(event.code)) {
      held.add(event.code);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (CRAFT_KEYS.has(event.code)) {
      if (!event.repeat) actions |= CRAFT_KEYS.get(event.code);
    } else if (event.code === 'KeyC') {
      if (!event.repeat) actions |= ACTION_MENU;
    } else if (event.code === 'KeyE' || event.code === 'KeyF') {
      if (!event.repeat) actions |= ACTION_EAT;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    mouseDown = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
    mouseDown = true;
    mouseClicked = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
  });

  const has = (codes) => [...codes].some((code) => held.has(code));

  return {
    /** Normalised steering direction from WASD / arrow keys. */
    moveDirection() {
      const x = (has(RIGHT) ? 1 : 0) - (has(LEFT) ? 1 : 0);
      const y = (has(DOWN) ? 1 : 0) - (has(UP) ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length };
    },
    /** Mouse position in canvas pixels (the renderer scales it to world space). */
    mouse() {
      return { x: mouseX, y: mouseY, down: mouseDown };
    },
    /** True once when the mouse was clicked since the last call. */
    takeClick() {
      const clicked = mouseClicked;
      mouseClicked = false;
      return clicked;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
