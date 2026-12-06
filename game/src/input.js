// Keyboard + mouse input. Keys drive thrust/turn/brake; a mouse click sets a
// navigation target the autopilot steers toward. Also exposes the click
// position in world coordinates for the pilot.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    click: null, // {x, y} world coords of the latest click, consumed by main
    anyKey: false,
    attach(camera) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        keys.add(e.key.toLowerCase());
        input.anyKey = true;
      });
      window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
      window.addEventListener('blur', () => keys.clear());
      canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const sx = ((e.clientX - rect.left) / rect.width) * canvas.width;
        const sy = ((e.clientY - rect.top) / rect.height) * canvas.height;
        input.click = camera.toWorld(sx, sy);
        input.anyKey = true;
      });
    },
  };
  return input;
}

/** Read the current control state from the held keys. */
export function readControls(input) {
  const k = input.keys;
  const up = k.has('w') || k.has('arrowup');
  const down = k.has('s') || k.has('arrowdown');
  const left = k.has('a') || k.has('arrowleft');
  const right = k.has('d') || k.has('arrowright');
  const brake = k.has(' ') || k.has('shift');
  return {
    thrust: up ? 1 : down ? -0.6 : 0,
    turn: left ? -1 : right ? 1 : 0,
    brake,
  };
}
