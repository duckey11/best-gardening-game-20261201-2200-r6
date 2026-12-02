// Mouse + keyboard input for Moonpetal Terrace. Pointer position is converted
// into the 1280x720 logical field; one-shot key presses are queued and taken
// once by the loop, so a press between frames is never lost and never double.
import { FIELD } from './config.js';

export const ACTION_END_NIGHT = 1;
export const ACTION_REFILL = 2;
export const ACTION_HARVEST_ALL = 4;
export const ACTION_SHOP = 8;
export const ACTION_CLOSE = 16;
export const ACTION_CAN = 32;

export function createInput(canvas, toLogical) {
  let actions = 0;
  let seedQueue = [];
  let click = null;
  const mouse = { x: FIELD.width / 2, y: 400, inside: false };

  function updateMouse(event) {
    const rect = canvas.getBoundingClientRect();
    const p = toLogical(event.clientX - rect.left, event.clientY - rect.top);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  }

  canvas.addEventListener('pointermove', updateMouse);
  canvas.addEventListener('pointerdown', (event) => {
    updateMouse(event);
    click = { x: mouse.x, y: mouse.y };
  });
  canvas.addEventListener('pointerleave', () => { mouse.inside = false; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space') { actions |= ACTION_END_NIGHT; event.preventDefault(); }
    else if (code === 'KeyR') actions |= ACTION_REFILL;
    else if (code === 'KeyH') actions |= ACTION_HARVEST_ALL;
    else if (code === 'KeyB') actions |= ACTION_SHOP;
    else if (code === 'Escape') actions |= ACTION_CLOSE;
    else if (code === 'KeyC') actions |= ACTION_CAN;
    else if (code.startsWith('Digit')) {
      const n = Number(code.slice(5));
      if (n >= 1 && n <= 9) seedQueue.push(n - 1);
    }
  });
  window.addEventListener('blur', () => { mouse.inside = false; });

  return {
    mouse,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeSeeds() {
      const taken = seedQueue;
      seedQueue = [];
      return taken;
    },
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
  };
}
