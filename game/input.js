// input.js — keyboard + mouse state for Sunnybrook Garden.

export function emptyInput() {
  return { left: false, right: false, up: false, down: false };
}

export function createInput() {
  const keys = new Set();
  const input = emptyInput();
  // click queue: {x, y} in canvas pixels, consumed by main.js
  const clicks = [];
  let mouse = { x: 640, y: 360 };

  function sync() {
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
    input.up = keys.has('ArrowUp') || keys.has('KeyW');
    input.down = keys.has('ArrowDown') || keys.has('KeyS');
  }

  return {
    input,
    clicks,
    mouse,
    keyDown(code) { keys.add(code); sync(); },
    keyUp(code) { keys.delete(code); sync(); },
    has(code) { return keys.has(code); },
    mouseMove(x, y) { mouse.x = x; mouse.y = y; },
    click(x, y) { clicks.push({ x, y }); },
    clearKeys() { keys.clear(); sync(); },
  };
}
