// Tumbleworks input: mouse drag / click and keyboard shortcuts.
// The grab tool holds a particle with a soft spring toward the cursor; every
// other tool spawns or fires on click. Toolbar clicks and the gravity slider
// are hit-tested here too, so the canvas owns all pointer input.

import { nearestParticle, bodyOf } from './tools.js';
import { spawnAt } from './world.js';
import { explodeAt } from './physics.js';

export function makeInput() {
  return {
    mouse: { x: 0, y: 0, down: false },
    grab: null, // {particle, x, y} while dragging
    dragSlider: false,
  };
}

export function attachInput(canvas, engine, state, input, actions) {
  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const p = pos(e);
    input.mouse.x = p.x; input.mouse.y = p.y; input.mouse.down = true;
    actions.onPointerDown(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pos(e);
    input.mouse.x = p.x; input.mouse.y = p.y;
    if (input.grab) { input.grab.x = p.x; input.grab.y = p.y; }
    if (input.dragSlider) actions.onSliderDrag(p.x);
  });
  window.addEventListener('pointerup', () => {
    input.mouse.down = false;
    input.grab = null;
    input.dragSlider = false;
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); actions.onTogglePause(); }
    else if (e.key === 'c' || e.key === 'C') actions.onClear();
    else if (e.key === 'm' || e.key === 'M') actions.onToggleMute();
    else actions.onKey(e.key);
  });
}

// One click at (x, y): toolbar, slider, or the active tool in the yard.
export function handleClick(engine, state, input, x, y, actions) {
  if (y < 64) {
    // Toolbar buttons: 10 tools starting at x=300, each 76 wide + 6 gap.
    if (x >= 300 && x < 300 + 10 * 82) {
      const i = Math.floor((x - 300) / 82);
      if ((x - 300) % 82 < 76) {
        actions.onSelectTool(i);
        return true;
      }
    }
    if (x >= 1140 && x <= 1250 && y >= 24 && y <= 46) {
      input.dragSlider = true;
      actions.onSliderDrag(x);
      return true;
    }
    return true;
  }
  if (y > 760 && x < 600) return true; // hint strip: no building there
  const tool = state.tool;
  if (tool === 'grab') {
    const p = nearestParticle(engine, x, y, 70);
    if (p && !p.pinned) input.grab = { particle: p, x, y };
    return true;
  }
  if (tool === 'blast') {
    explodeAt(engine, x, y, 190, 26000);
    actions.onBlast();
    return true;
  }
  if (tool === 'erase') {
    const p = nearestParticle(engine, x, y, 60);
    if (p) {
      const b = bodyOf(engine, p);
      if (b) actions.onEraseBody(b);
    }
    return true;
  }
  const body = spawnAt(engine, tool, x, y);
  if (body) actions.onSpawn(body);
  return true;
}

// While a grab is held, pull the particle toward the cursor with a spring.
export function applyGrab(input) {
  const g = input.grab;
  if (!g) return;
  const p = g.particle;
  if (p.dead) { input.grab = null; return; }
  p.x += (g.x - p.x) * 0.35;
  p.y += (g.y - p.y) * 0.35;
  p.px = p.x - (g.x - p.px) * 0.1;
  p.py = p.y - (g.y - p.py) * 0.1;
}
