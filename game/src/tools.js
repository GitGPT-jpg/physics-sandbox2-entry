// Tumbleworks tools: the ten build tools on keys 1-0, plus grab and erase.
// Each tool knows its key, its label for the toolbar, and what a click does.

export const TOOLS = [
  { key: '1', id: 'grab', label: 'Grab', color: '#e8e8e8', blurb: 'Drag it' },
  { key: '2', id: 'ball', label: 'Ball', color: '#e8632c', blurb: 'Bouncy' },
  { key: '3', id: 'box', label: 'Box', color: '#d9a441', blurb: 'Crate' },
  { key: '4', id: 'plank', label: 'Plank', color: '#8a5a2b', blurb: 'Bridge' },
  { key: '5', id: 'wheel', label: 'Wheel', color: '#3f7d5c', blurb: 'Rolls' },
  { key: '6', id: 'spring', label: 'Spring', color: '#7a5fd0', blurb: 'Stretch' },
  { key: '7', id: 'rope', label: 'Rope', color: '#c9a86a', blurb: 'Swing' },
  { key: '8', id: 'pin', label: 'Pin', color: '#f2f2f2', blurb: 'Anchor' },
  { key: '9', id: 'blast', label: 'Blast', color: '#d33a2c', blurb: 'Boom!' },
  { key: '0', id: 'erase', label: 'Erase', color: '#9aa4b0', blurb: 'Remove' },
];

export function toolByKey(key) {
  return TOOLS.find((t) => t.key === key) || null;
}

export function toolById(id) {
  return TOOLS.find((t) => t.id === id) || TOOLS[0];
}

// Find the closest live particle to a point, within maxDist.
export function nearestParticle(engine, x, y, maxDist) {
  let best = null;
  let bestD = maxDist || 60;
  for (const p of engine.particles) {
    if (p.dead) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// Find the body that owns a particle.
export function bodyOf(engine, particle) {
  for (const b of engine.bodies) {
    if (b.particles.includes(particle)) return b;
  }
  return null;
}
