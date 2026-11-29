// Tumbleworks physics core: a small verlet particle engine written for this game.
// Particles carry position, previous position and mass. Constraints are rods
// (fixed length), springs (soft) and ropes (only pull when stretched). Bodies are
// groups of particles plus constraints; the renderer draws each body as a shape.

export function makeParticle(x, y, mass, radius, pinned) {
  return { x, y, px: x, py: y, m: mass || 1, r: radius || 4, pinned: !!pinned, dead: false };
}

export function makeConstraint(a, b, kind, rest, stiff) {
  return { a, b, kind: kind || 'rod', rest: rest ?? 0, stiff: stiff ?? 1, breakStrain: Infinity, dead: false };
}

export function makeBreakableConstraint(a, b, rest, breakStrain) {
  const c = makeConstraint(a, b, 'rod', rest, 1);
  c.breakStrain = breakStrain;
  return c;
}

export function makeEngine() {
  return {
    particles: [],
    constraints: [],
    bodies: [],
    gravity: 900,
    airDrag: 0.999,
    groundFriction: 0.86,
    wallFriction: 0.9,
    segments: [], // terrain: {x1,y1,x2,y2}
    bounds: { left: 0, right: 1280, top: 0, bottom: 760 },
    blasts: [], // visual explosion rings {x,y,t}
  };
}

export function addBody(engine, body) {
  engine.bodies.push(body);
  for (const p of body.particles) engine.particles.push(p);
  for (const c of body.constraints) engine.constraints.push(c);
  return body;
}

export function removeBody(engine, body) {
  body.particles.forEach((p) => { p.dead = true; });
  engine.particles = engine.particles.filter((p) => !p.dead);
  const deadSet = new Set(body.particles);
  engine.constraints = engine.constraints.filter((c) => !deadSet.has(c.a) && !deadSet.has(c.b));
  engine.bodies = engine.bodies.filter((b) => b !== body);
}

function verletStep(engine, dt) {
  const g = engine.gravity * dt * dt;
  for (const p of engine.particles) {
    if (p.pinned || p.dead) continue;
    const vx = (p.x - p.px) * engine.airDrag;
    const vy = (p.y - p.py) * engine.airDrag;
    p.px = p.x; p.py = p.y;
    p.x += vx;
    p.y += vy + g;
  }
}

function solveConstraint(c) {
  const { a, b } = c;
  if (a.dead || b.dead || c.dead) return;
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  let dist = Math.hypot(dx, dy);
  if (dist < 1e-6) return;
  // A breakable joint snaps when stretched (or crushed) past its strain:
  // a blast tears a tower apart, but ordinary resting never reaches it.
  if (Math.abs(dist - c.rest) / c.rest > c.breakStrain) { c.dead = true; return; }
  let diff = (dist - c.rest) / dist;
  if (c.kind === 'rope' && dist <= c.rest) return; // rope only pulls, never pushes
  if (c.kind === 'spring') diff *= 0.18 * c.stiff;
  else diff *= c.stiff;
  const wa = a.pinned ? 0 : 1 / a.m;
  const wb = b.pinned ? 0 : 1 / b.m;
  const sum = wa + wb;
  if (sum === 0) return;
  const ox = dx * diff;
  const oy = dy * diff;
  a.x += ox * (wa / sum);
  a.y += oy * (wa / sum);
  b.x -= ox * (wb / sum);
  b.y -= oy * (wb / sum);
}

// Collide one particle against a terrain segment. The side the particle came
// from (its previous position) decides which way it is pushed out, so a
// particle that sinks a hair past the line is pushed back up instead of
// through to the wrong side. Friction is applied along the segment and the
// normal velocity is zeroed, so contacts cannot pump energy back into a
// stack and launch its top off.
function collideSegment(engine, p, seg) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const len = Math.hypot(dx, dy);
  if (len === 0) return;
  const nx = -dy / len;
  const ny = dx / len;
  let t = ((p.x - seg.x1) * dx + (p.y - seg.y1) * dy) / (len * len);
  t = Math.max(0, Math.min(1, t));
  const cx = seg.x1 + dx * t;
  const cy = seg.y1 + dy * t;
  // First the real distance to the closest point on the segment: the signed
  // distance to the infinite line means nothing past an endpoint, so a
  // particle far beyond a segment's end must never collide with it.
  const ddx = p.x - cx;
  const ddy = p.y - cy;
  if (ddx * ddx + ddy * ddy >= p.r * p.r) return;
  // Signed distance of the current position from the segment line.
  const sd = ddx * nx + ddy * ny;
  // Which side did it come from? The previous position decides; a particle
  // spawned exactly on the line takes the upward-pointing side.
  let side = (p.px - cx) * nx + (p.py - cy) * ny;
  if (side === 0) side = ny < 0 ? 1 : (ny > 0 ? -1 : (nx < 0 ? 1 : -1));
  else side = side > 0 ? 1 : -1;
  const ox = nx * side;
  const oy = ny * side;
  // Capture the velocity BEFORE moving the particle: the push-out distance
  // must never become velocity, or a resting particle gets kicked upward
  // by its own radius every step and the whole stack starts jumping.
  const vx0 = p.x - p.px;
  const vy0 = p.y - p.py;
  p.x = cx + ox * p.r;
  p.y = cy + oy * p.r;
  // Kill the velocity into the surface, then damp the tangential slide.
  const vn = vx0 * ox + vy0 * oy;
  if (vn < 0) {
    const tx = (vx0 - vn * ox) * engine.groundFriction;
    const ty = (vy0 - vn * oy) * engine.groundFriction;
    p.px = p.x - tx;
    p.py = p.y - ty;
  } else {
    p.px = p.x - vx0;
    p.py = p.y - vy0;
  }
}

function collideBounds(engine, p) {
  const b = engine.bounds;
  if (p.x - p.r < b.left) {
    p.x = b.left + p.r;
    p.px = p.x; // kill the velocity into the wall
    p.py = p.y - (p.y - p.py) * engine.wallFriction;
  }
  if (p.x + p.r > b.right) {
    p.x = b.right - p.r;
    p.px = p.x;
    p.py = p.y - (p.y - p.py) * engine.wallFriction;
  }
  if (p.y - p.r < b.top) {
    p.y = b.top + p.r;
    p.py = p.y;
  }
}

export function stepEngine(engine, dt, iterations) {
  verletStep(engine, dt);
  const iters = iterations || 3;
  for (let i = 0; i < iters; i++) {
    for (const c of engine.constraints) solveConstraint(c);
    for (const p of engine.particles) {
      if (p.pinned || p.dead) continue;
      for (const s of engine.segments) collideSegment(engine, p, s);
      collideBounds(engine, p);
    }
  }
  if (engine.constraints.some((c) => c.dead)) {
    engine.constraints = engine.constraints.filter((c) => !c.dead);
  }
  // Particle-particle separation so stacked boxes do not sink into each other.
  const ps = engine.particles;
  for (let i = 0; i < ps.length; i++) {
    const a = ps[i];
    if (a.dead) continue;
    for (let j = i + 1; j < ps.length; j++) {
      const b = ps[j];
      if (b.dead) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 < 1e-6) continue;
      const d = Math.sqrt(d2);
      // Relative velocity, captured BEFORE the positional push: the push
      // distance must never become velocity, or contacts inject energy.
      const rvx0 = (a.x - a.px) - (b.x - b.px);
      const rvy0 = (a.y - a.py) - (b.y - b.py);
      const push = (min - d) / d * 0.5;
      const wa = a.pinned ? 0 : 1 / a.m;
      const wb = b.pinned ? 0 : 1 / b.m;
      const sum = wa + wb;
      if (sum === 0) continue;
      a.x -= dx * push * (wa / sum) * 2;
      a.y -= dy * push * (wa / sum) * 2;
      b.x += dx * push * (wb / sum) * 2;
      b.y += dy * push * (wb / sum) * 2;
      // Contact friction: kill the approach velocity (inelastic) and damp
      // the tangential slide, so a box stacked on ball-bearing corners
      // does not slowly skate sideways off the box below it.
      const rvx = rvx0;
      const rvy = rvy0;
      const nx = dx / d;
      const ny = dy / d;
      const rvn = rvx * nx + rvy * ny;
      if (rvn > 0) {
        const jn = rvn * 0.5;
        a.px += nx * jn * (wb / sum);
        a.py += ny * jn * (wb / sum);
        b.px -= nx * jn * (wa / sum);
        b.py -= ny * jn * (wa / sum);
      }
      const mu = 0.4;
      const rtx = rvx - rvn * nx;
      const rty = rvy - rvn * ny;
      a.px += rtx * mu * (wb / sum);
      a.py += rty * mu * (wb / sum);
      b.px -= rtx * mu * (wa / sum);
      b.py -= rty * mu * (wa / sum);
    }
  }
}

export function explodeAt(engine, x, y, radius, power) {
  engine.blasts.push({ x, y, t: 0 });
  for (const p of engine.particles) {
    if (p.pinned || p.dead) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy);
    if (d > radius || d < 1e-6) continue;
    const fall = 1 - d / radius;
    const kick = (power * fall) / Math.max(d, 24);
    // Shove the previous position away: verlet velocity jumps outward.
    p.px -= dx * kick;
    p.py -= dy * kick;
  }
}

export function bodyCenter(body) {
  let x = 0, y = 0, n = 0;
  for (const p of body.particles) { x += p.x; y += p.y; n++; }
  return n ? { x: x / n, y: y / n } : { x: 0, y: 0 };
}

export function bodySpeed(body) {
  let s = 0;
  for (const p of body.particles) s += Math.hypot(p.x - p.px, p.y - p.py);
  return body.particles.length ? s / body.particles.length : 0;
}
