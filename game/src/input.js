// Keyboard and pointer input. The mouse answers at once (hover shows the verb,
// a click uses the thing), and the keyboard reaches everything the mouse does:
// Tab cycles the glowing rings, Enter uses the focused one, 1 and 2 examine the
// two objects in the pack. One-shot presses are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost or counted twice.

import { FIELD, TAB_ORDER } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas, world) {
  let actions = 0;
  let mouse = { x: -1, y: -1 };

  /** Logical coordinates of a pointer event on the canvas. */
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code === 'Tab') {
      event.preventDefault();
      const list = world.tabbables();
      if (list.length === 0) return;
      const at = list.indexOf(world.state.focus);
      const next = event.shiftKey
        ? list[(at <= 0 ? list.length : at) - 1]
        : list[at < 0 || at === list.length - 1 ? 0 : at + 1];
      world.state.focus = next;
      world.state.hover = next;
    } else if (event.code === 'Digit1' || event.code === 'Digit2') {
      const item = event.code === 'Digit1' ? 'oil' : 'flint';
      if ((item === 'oil' && world.state.hasOil) || (item === 'flint' && world.state.hasFlint)) {
        world.examine(item);
      }
    } else return;
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    mouse = point;
    const hit = world.hotspotAt(point.x, point.y);
    world.state.hover = hit;
    if (hit) world.state.focus = hit;
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    mouse = point;
    const hit = world.hotspotAt(point.x, point.y);
    if (hit) {
      world.state.focus = hit;
      world.use(hit, point.x, point.y);
      return;
    }
    // A click on an inventory slot examines that object.
    const inv = { x: 888, y: 600, w: 376, h: 112 };
    if (point.x >= inv.x && point.x < inv.x + inv.w && point.y >= inv.y && point.y < inv.y + inv.h) {
      if (point.x < inv.x + 172 && world.state.hasOil) world.examine('oil');
      else if (point.x >= inv.x + 172 && world.state.hasFlint) world.examine('flint');
      return;
    }
    actions |= ACTION_CONFIRM;
  });

  canvas.addEventListener('pointerleave', () => {
    mouse = { x: -1, y: -1 };
    world.state.hover = null;
    canvas.style.cursor = 'default';
  });

  return {
    mouse() {
      return mouse;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

export { TAB_ORDER };
