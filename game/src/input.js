// Island Survival — input: keyboard (WASD / arrows to move, E to gather,
// Space to swing the spear, 1–4 to build, Q eat, F drink, R sleep,
// P pause) plus a touch joystick and on-screen action buttons for mobile.
// Buttons the renderer draws are hit-tested here by id.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_EAT = 4;
export const ACTION_DRINK = 8;
export const ACTION_SLEEP = 16;
export const ACTION_BUILD_CAMPFIRE = 32;
export const ACTION_BUILD_SHELTER = 64;
export const ACTION_BUILD_SPEAR = 128;
export const ACTION_BUILD_TORCH = 256;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyQ: ACTION_EAT,
  KeyF: ACTION_DRINK,
  KeyR: ACTION_SLEEP,
  Digit1: ACTION_BUILD_CAMPFIRE,
  Digit2: ACTION_BUILD_SHELTER,
  Digit3: ACTION_BUILD_SPEAR,
  Digit4: ACTION_BUILD_TORCH,
};

const KEY_MOVES = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const keys = new Set();
  const queued = [];
  let joystick = null; // { id, ox, oy, dx, dy } while a touch drags
  let touchButtons = []; // { id, x, y, w, h, action } set by the renderer

  function queue(action) {
    queued.push(action);
  }

  window.addEventListener('keydown', (event) => {
    if (KEY_MOVES[event.code]) {
      keys.add(event.code);
      event.preventDefault();
    } else if (KEY_ACTIONS[event.code] !== undefined) {
      if (!event.repeat) queue(KEY_ACTIONS[event.code]);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  function canvasPoint(touch) {
    const rect = canvas.getBoundingClientRect();
    return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
  }

  // Touch: left half drags a virtual joystick, right half taps buttons.
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      const p = canvasPoint(touch);
      const button = touchButtons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
      if (button) {
        queue(button.action);
        continue;
      }
      if (joystick === null && p.x < canvas.width * 0.45) {
        joystick = { id: touch.identifier, ox: p.x, oy: p.y, dx: 0, dy: 0 };
      }
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', (event) => {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      if (joystick && touch.identifier === joystick.id) {
        const p = canvasPoint(touch);
        joystick.dx = Math.max(-1, Math.min(1, (p.x - joystick.ox) / 48));
        joystick.dy = Math.max(-1, Math.min(1, (p.y - joystick.oy) / 48));
      }
    }
  }, { passive: false });
  function endTouch(event) {
    for (const touch of event.changedTouches) {
      if (joystick && touch.identifier === joystick.id) joystick = null;
    }
  }
  canvas.addEventListener('touchend', endTouch);
  canvas.addEventListener('touchcancel', endTouch);

  // Mouse click on a HUD button (build / eat / drink) does the same thing.
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const button = touchButtons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (button) queue(button.action);
    else queue(ACTION_CONFIRM);
  });

  return {
    /** Movement vector from keys or the touch joystick, each axis -1..1. */
    direction() {
      let x = 0;
      let y = 0;
      for (const code of keys) {
        const move = KEY_MOVES[code];
        if (move) {
          x += move[0];
          y += move[1];
        }
      }
      if (joystick) {
        x += joystick.dx;
        y += joystick.dy;
      }
      return { x, y };
    },
    /** Is the gather key held (E or Space held, or the on-screen button)? */
    gathering() {
      return keys.has('KeyE') || keys.has('Space');
    },
    takeActions() {
      let flags = 0;
      while (queued.length > 0) flags |= queued.shift();
      return flags;
    },
    setButtons(buttons) {
      touchButtons = buttons;
    },
    joystick() {
      return joystick;
    },
  };
}
