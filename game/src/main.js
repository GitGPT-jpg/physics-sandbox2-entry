// Tumbleworks main: game loop, state, goals, HUD wiring and shot mode.
// The default scene opens with a tower, a bridge and a ramp cart already
// built, so the first thing a player sees is a yard full of physics. The
// loop steps the verlet engine at a fixed 60 Hz and renders every frame.

import { makeEngine, stepEngine, bodyCenter, bodySpeed, removeBody } from './physics.js';
import { buildTerrain, makeGoals, checkGoals, applyPreset } from './world.js';
import { TOOLS, toolByKey } from './tools.js';
import { makeInput, attachInput, handleClick, applyGrab } from './input.js';
import { drawSky, drawTerrain, drawToolbar, drawGoals, drawHint, drawBlasts } from './render.js';
import { drawBody } from './render.js';
import { applyShot } from './shots.js';
import { ensureAudio, playThud, playPop, playBoom, playClick, playChime, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const engine = makeEngine();
buildTerrain(engine);

const state = {
  tool: 'grab',
  gravity: 900,
  paused: false,
  score: 0,
  hint: 'Pick a tool (keys 1-0), click to build — bridge the ditch, beat the flag line, topple the tower!',
  towerBody: null,
  towerTop: null,
  parts: 0,
  muted: false,
};

const goals = makeGoals();
const input = makeInput();
let lastThud = 0;

function trackTowerTop() {
  // The top box is the last box the tower preset spawned.
  const boxes = engine.bodies.filter((b) => b.kind === 'box');
  if (boxes.length) state.towerBody = boxes[boxes.length - 1];
}

function stepOnce() {
  applyGrab(input);
  stepEngine(engine, 1 / 60, 8); // 8 relaxation passes: keeps tall linked towers standing
  for (const b of engine.blasts) b.t += 1 / 60;
  engine.blasts = engine.blasts.filter((b) => b.t < 0.5);
  if (state.towerBody) state.towerTop = bodyCenter(state.towerBody);
  const before = goals.filter((g) => g.done).length;
  checkGoals(engine, goals, state);
  if (goals.filter((g) => g.done).length > before) playChime();
  // Impact thuds: loudest moving body sets the volume, at most twice a second.
  const now = performance.now();
  if (now - lastThud > 500) {
    let loud = 0;
    for (const b of engine.bodies) loud = Math.max(loud, bodySpeed(b));
    if (loud > 14) { playThud(loud); lastThud = now; }
  }
  state.parts = engine.particles.length;
}

function render() {
  drawSky(ctx, canvas.width, canvas.height);
  drawTerrain(ctx, engine);
  for (const b of engine.bodies) drawBody(ctx, b);
  drawBlasts(ctx, engine);
  // Grab line from cursor to held particle.
  if (input.grab) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(input.grab.x, input.grab.y);
    ctx.lineTo(input.grab.particle.x, input.grab.particle.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawToolbar(ctx, state, input.mouse);
  drawGoals(ctx, goals, state);
  drawHint(ctx, state);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Parts: ${state.parts}   M: ${isMuted() ? 'muted' : 'sound on'}   C: clear`, 980, 783);
  const done = goals.filter((g) => g.done).length;
  statusEl.textContent = `Tumbleworks Gravity Yard. Score ${state.score}. ${done} of 3 goals done. Tool: ${state.tool}.`;
}

const actions = {
  onPointerDown(x, y) {
    ensureAudio();
    handleClick(engine, state, input, x, y, actions);
  },
  onSelectTool(i) {
    state.tool = TOOLS[i].id;
    state.hint = `${TOOLS[i].label}: ${TOOLS[i].blurb}. Click in the yard to place it.`;
    playClick();
  },
  onSliderDrag(x) {
    state.gravity = Math.max(0, Math.min(1800, ((x - 1140) / 110) * 1800));
    engine.gravity = state.gravity;
    state.hint = `Gravity ${Math.round(state.gravity)} — slide it low for floaty moon physics!`;
  },
  onTogglePause() {
    state.paused = !state.paused;
    state.hint = state.paused ? 'Paused — press Space to resume.' : 'Running again!';
    playClick();
  },
  onToggleMute() {
    setMuted(!isMuted());
    state.hint = isMuted() ? 'Sound off (M to turn back on).' : 'Sound on.';
  },
  onClear() {
    for (const b of [...engine.bodies]) removeBody(engine, b);
    state.score = 0;
    goals.forEach((g) => { g.done = false; });
    state.towerBody = null; state.towerTop = null;
    state.hint = 'Yard cleared — build something new!';
    playPop();
  },
  onKey(key) {
    const t = toolByKey(key);
    if (t) {
      state.tool = t.id;
      state.hint = `${t.label}: ${t.blurb}. Click in the yard to place it.`;
      playClick();
    }
  },
  onBlast() { playBoom(); state.score += 5; },
  onSpawn() { playPop(); state.score += 2; },
  onEraseBody(b) { removeBody(engine, b); playPop(); state.hint = 'Removed. Undo is rebuilding it yourself!'; },
};

attachInput(canvas, engine, state, input, actions);

// Default scene: tower + bridge + ramp cart, so the yard opens full.
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) {
  applyShot(engine, state, shot, stepOnce);
  trackTowerTop();
  render();
} else {
  applyPreset(engine, 'tower');
  applyPreset(engine, 'bridge');
  applyPreset(engine, 'ramp');
  trackTowerTop();
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      if (!state.paused) stepOnce();
    }
    render();
  }
  requestAnimationFrame(frame);
}
