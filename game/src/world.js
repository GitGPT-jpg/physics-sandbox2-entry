// Tumbleworks world: terrain, part spawners and the four starter presets.
// The yard is 1280 x 760 of play area with a toolbar strip above it. The ground
// has a ditch in the middle (the bridge goal), a flag line on the left and a
// tower pad on the right. All sizes are in canvas pixels.

// Link two stacked boxes with breakable joints. A pair of vertical joints
// alone cannot stop shear: the corners slide sideways, the joints rotate to
// horizontal, and the upper box falls through. So each interface also gets
// an X-brace of two diagonal joints, which stretch on any shear and hold
// the stack square. A blast strains every joint past breaking point and
// tears the tower apart.
import { makeParticle, makeConstraint, makeBreakableConstraint, addBody } from './physics.js';

export function linkStackedBoxes(engine, lower, upper) {
  const gap = Math.abs(upper.particles[4].y - lower.particles[2].y);
  const span = Math.abs(upper.particles[6].x - lower.particles[2].x);
  const diag = Math.hypot(span, gap);
  engine.constraints.push(makeBreakableConstraint(upper.particles[4], lower.particles[2], gap, 0.6));
  engine.constraints.push(makeBreakableConstraint(upper.particles[6], lower.particles[0], gap, 0.6));
  engine.constraints.push(makeBreakableConstraint(upper.particles[6], lower.particles[2], diag, 0.6));
  engine.constraints.push(makeBreakableConstraint(upper.particles[4], lower.particles[0], diag, 0.6));
}

export const YARD = { width: 1280, height: 800, groundY: 760, toolbarH: 64 };

export function buildTerrain(engine) {
  // Ground runs left to right with a 150px ditch between x=560 and x=710.
  engine.segments = [
    { x1: 0, y1: 760, x2: 560, y2: 760 },
    { x1: 710, y1: 760, x2: 1280, y2: 760 },
    { x1: 560, y1: 760, x2: 560, y2: 800 },
    { x1: 710, y1: 760, x2: 710, y2: 800 },
    { x1: 560, y1: 800, x2: 710, y2: 800 },
    // Gentle hill on the far left, and a low ramp ledge on the right.
    { x1: 0, y1: 760, x2: 170, y2: 700 },
    { x1: 170, y1: 700, x2: 300, y2: 700 },
    { x1: 1080, y1: 760, x2: 1180, y2: 716 },
    { x1: 1180, y1: 716, x2: 1280, y2: 716 },
  ];
  engine.bounds = { left: 8, right: 1272, top: 64, bottom: 800 };
}

function linkRing(particles, kind, stiff) {
  const cons = [];
  for (let i = 0; i < particles.length; i++) {
    const a = particles[i];
    const b = particles[(i + 1) % particles.length];
    cons.push(makeConstraint(a, b, kind, Math.hypot(b.x - a.x, b.y - a.y), stiff));
  }
  return cons;
}

export function spawnBall(engine, x, y, radius) {
  const r = radius || 26;
  const center = makeParticle(x, y, 2, 6, false);
  const ring = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ring.push(makeParticle(x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 6, false));
  }
  const cons = [];
  for (const p of ring) cons.push(makeConstraint(center, p, 'rod', r, 1));
  cons.push(...linkRing(ring, 'rod', 1));
  return addBody(engine, { kind: 'ball', color: '#e8632c', particles: [center, ...ring], constraints: cons, radius: r });
}

export function spawnBox(engine, x, y, size) {
  const s = size || 46;
  const h = s / 2;
  // Eight particles in perimeter order: corners plus edge midpoints. The
  // midpoints give stacked boxes flat edge-to-edge contact instead of a
  // single ball-bearing point, so a tower stands instead of skating apart.
  // Corner particles sit exactly on the corners with a small radius, so two
  // neighbouring boxes never start overlapped and their rods never snap.
  const c = [
    makeParticle(x - h, y - h, 1, 5, false),
    makeParticle(x + h, y - h, 1, 5, false),
    makeParticle(x + h, y + h, 1, 5, false),
    makeParticle(x - h, y + h, 1, 5, false),
  ];
  const m = [
    makeParticle(x, y - h, 1, 4, false),
    makeParticle(x + h, y, 1, 4, false),
    makeParticle(x, y + h, 1, 4, false),
    makeParticle(x - h, y, 1, 4, false),
  ];
  const pts = [c[0], m[0], c[1], m[1], c[2], m[2], c[3], m[3]];
  const cons = [];
  for (let i = 0; i < 8; i++) {
    cons.push(makeConstraint(pts[i], pts[(i + 1) % 8], 'rod', h, 1));
  }
  cons.push(makeConstraint(c[0], c[2], 'rod', s * Math.SQRT2, 1));
  cons.push(makeConstraint(c[1], c[3], 'rod', s * Math.SQRT2, 1));
  cons.push(makeConstraint(m[0], m[2], 'rod', s, 1));
  cons.push(makeConstraint(m[1], m[3], 'rod', s, 1));
  return addBody(engine, { kind: 'box', color: '#d9a441', particles: pts, constraints: cons, size: s });
}

export function spawnPlank(engine, x, y, len, angle) {
  const l = len || 120;
  const a = angle || 0;
  const dx = Math.cos(a) * l / 2;
  const dy = Math.sin(a) * l / 2;
  const p = [
    makeParticle(x - dx, y - dy, 1, 5, false),
    makeParticle(x, y, 1, 5, false),
    makeParticle(x + dx, y + dy, 1, 5, false),
  ];
  const cons = [
    makeConstraint(p[0], p[1], 'rod', l / 2, 1),
    makeConstraint(p[1], p[2], 'rod', l / 2, 1),
    makeConstraint(p[0], p[2], 'rod', l, 1),
  ];
  return addBody(engine, { kind: 'plank', color: '#8a5a2b', particles: p, constraints: cons, length: l });
}

export function spawnWheel(engine, x, y, radius) {
  const r = radius || 30;
  // Every particle has the same mass, so rim friction cannot tear the spokes.
  const center = makeParticle(x, y, 1, 6, false);
  const rim = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    rim.push(makeParticle(x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 6, false));
  }
  const cons = [];
  for (const p of rim) cons.push(makeConstraint(center, p, 'rod', r, 1));
  cons.push(...linkRing(rim, 'rod', 1));
  return addBody(engine, { kind: 'wheel', color: '#3f7d5c', particles: [center, ...rim], constraints: cons, radius: r });
}

export function spawnSpring(engine, x, y) {
  const a = makeParticle(x - 34, y, 1.4, 7, false);
  const b = makeParticle(x + 34, y, 1.4, 7, false);
  const cons = [makeConstraint(a, b, 'spring', 68, 1)];
  return addBody(engine, { kind: 'spring', color: '#7a5fd0', particles: [a, b], constraints: cons });
}

export function spawnRope(engine, x, y) {
  const pts = [];
  for (let i = 0; i < 6; i++) pts.push(makeParticle(x, y + i * 16, 0.6, 4, false));
  const cons = [];
  for (let i = 0; i < pts.length - 1; i++) cons.push(makeConstraint(pts[i], pts[i + 1], 'rope', 16, 1));
  return addBody(engine, { kind: 'rope', color: '#c9a86a', particles: pts, constraints: cons });
}

export function spawnPin(engine, x, y) {
  const p = makeParticle(x, y, 1, 7, true);
  return addBody(engine, { kind: 'pin', color: '#e8e8e8', particles: [p], constraints: [] });
}

export function spawnAt(engine, kind, x, y) {
  switch (kind) {
    case 'ball': return spawnBall(engine, x, y, 26);
    case 'box': return spawnBox(engine, x, y, 46);
    case 'plank': return spawnPlank(engine, x, y, 120, 0);
    case 'wheel': return spawnWheel(engine, x, y, 30);
    case 'spring': return spawnSpring(engine, x, y);
    case 'rope': return spawnRope(engine, x, y);
    case 'pin': return spawnPin(engine, x, y);
    default: return null;
  }
}

// ---- presets: one call builds a whole starting scene ----

export function presetTower(engine) {
  // A five-box tower on the right pad. Boxes sit 58px apart: 46px of wood
  // plus both corner radii (5px each) plus a 2px air gap, so no corner
  // particles ever start overlapped. Breakable joints link each box to the
  // one below, so the tower stands until a blast tears it apart.
  let prev = null;
  for (let i = 0; i < 5; i++) {
    const box = spawnBox(engine, 990, 760 - 23 - i * 58, 46);
    if (prev) linkStackedBoxes(engine, prev, box);
    prev = box;
  }
  spawnBall(engine, 880, 700, 22);
}

export function presetBridge(engine) {
  // Three planks laid across the ditch, each end resting exactly on a lip.
  spawnPlank(engine, 560, 748, 130, 0);
  spawnPlank(engine, 635, 748, 130, 0);
  spawnPlank(engine, 710, 748, 130, 0);
  spawnWheel(engine, 460, 700, 30);
  spawnBox(engine, 380, 730, 46);
}

export function presetRampCart(engine) {
  // A ramp whose low end meets the ground and whose high end meets the
  // ledge, plus a wheeled cart and a ball to roll down it.
  spawnPlank(engine, 1100, 735, 147, -0.318);
  spawnBox(engine, 1210, 693, 46);
  spawnWheel(engine, 900, 700, 30);
  spawnWheel(engine, 960, 700, 30);
  spawnPlank(engine, 930, 668, 110, 0);
  spawnBall(engine, 820, 700, 22);
}

export function presetCrane(engine) {
  // A crane mast, a jib pin, and a ball hanging from a rope.
  const jibEnd = spawnPin(engine, 470, 250);
  // The mast beam itself: a plank whose end particles are pinned, so it
  // stands as a rigid tower the jib hangs from.
  const mastBeam = spawnPlank(engine, 300, 460, 480, -Math.PI / 2);
  mastBeam.particles[0].pinned = true;
  mastBeam.particles[2].pinned = true;
  const rope = spawnRope(engine, 470, 262);
  const ball = spawnBall(engine, 470, 356, 24); // rope end (y=342) meets ball centre 14px away = rod rest length
  engine.constraints.push(makeConstraint(rope.particles[0], jibEnd.particles[0], 'rod', 12, 1));
  engine.constraints.push(makeConstraint(rope.particles[5], ball.particles[0], 'rod', 14, 1));
  const craneBase = spawnBox(engine, 780, 730, 46);
  const craneTop = spawnBox(engine, 780, 672, 46);
  linkStackedBoxes(engine, craneBase, craneTop);
  spawnBox(engine, 900, 730, 46);
}

export function applyPreset(engine, name) {
  if (name === 'tower') presetTower(engine);
  else if (name === 'bridge') presetBridge(engine);
  else if (name === 'ramp') presetRampCart(engine);
  else if (name === 'crane') presetCrane(engine);
}

// ---- goals: checked every frame, each with a done flag ----

export function makeGoals() {
  return [
    { id: 'bridge', label: 'Bridge the ditch', done: false, hint: 'Lay planks across the gap at x 560-710' },
    { id: 'flag', label: 'Stack above the flag line', done: false, hint: 'Get any part above the red flag at y 430' },
    { id: 'tower', label: 'Topple the tower top', done: false, hint: 'Knock the top box off its perch' },
  ];
}

export function checkGoals(engine, goals, state) {
  // Bridge: some particle rests over the ditch midpoint, above the ditch floor.
  const bridge = goals[0];
  if (!bridge.done) {
    for (const p of engine.particles) {
      if (p.x > 580 && p.x < 690 && p.y < 752 && p.y > 640) { bridge.done = true; state.score += 100; break; }
    }
  }
  // Flag: any particle climbs above the flag line.
  const flag = goals[1];
  if (!flag.done) {
    for (const p of engine.particles) {
      if (!p.pinned && p.y < 430 && p.x > 60 && p.x < 1220) { flag.done = true; state.score += 100; break; }
    }
  }
  // Tower: the top box of the right-hand tower has moved far from its perch.
  const tower = goals[2];
  if (!tower.done && state.towerTop) {
    const c = state.towerTop;
    const moved = Math.hypot(c.x - 990, c.y - (760 - 23 - 4 * 58));
    if (moved > 90) { tower.done = true; state.score += 100; }
  }
}
