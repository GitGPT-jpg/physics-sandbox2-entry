// Tumbleworks render: draws the yard, terrain, bodies, toolbar and HUD on one
// 2D canvas. Bodies are drawn as filled shapes with a wood/metal look: a base
// colour, a darker edge and a lighter top highlight, plus particle dots at the
// joints so the construction reads as built, not dumped.

import { bodyCenter } from './physics.js';
import { TOOLS } from './tools.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

export function drawSky(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1d3a5f');
  sky.addColorStop(0.55, '#2e5d7a');
  sky.addColorStop(1, '#7a9a7a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Distant hills and a sun for depth.
  ctx.fillStyle = '#274b63';
  ctx.beginPath();
  ctx.moveTo(0, 640); ctx.quadraticCurveTo(320, 560, 640, 630);
  ctx.quadraticCurveTo(960, 700, 1280, 610); ctx.lineTo(1280, 800); ctx.lineTo(0, 800);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(1120, 130, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,122,0.25)';
  ctx.beginPath(); ctx.arc(1120, 130, 62, 0, Math.PI * 2); ctx.fill();
}

export function drawTerrain(ctx, engine) {
  ctx.lineCap = 'round';
  for (const s of engine.segments) {
    ctx.strokeStyle = '#5c4632';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
    ctx.strokeStyle = '#7fae62';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1 - 4); ctx.lineTo(s.x2, s.y2 - 4); ctx.stroke();
  }
  // The ditch: dark pit walls and a warning chevron strip on each lip.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(560, 760, 150, 40);
  ctx.fillStyle = '#e8c33a';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(566 + i * 30, 752, 14, 6);
  }
  // Flag line on the left: a red dashed line at y=430 with a flag.
  ctx.strokeStyle = '#e23b2e';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(80, 430); ctx.lineTo(340, 430); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#d8d8d8';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(80, 430); ctx.lineTo(80, 340); ctx.stroke();
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath(); ctx.moveTo(80, 340); ctx.lineTo(126, 354); ctx.lineTo(80, 368); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('FLAG LINE', 96, 352);
  // Tower pad marker on the right.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('TOWER PAD', 936, 742);
}

export function drawBody(ctx, body) {
  const pts = body.particles;
  if (body.kind === 'pin') {
    const p = pts[0];
    ctx.fillStyle = '#f2f2f2';
    ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (body.kind === 'rope') {
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    return;
  }
  if (body.kind === 'spring') {
    const a = pts[0], b = pts[1];
    ctx.strokeStyle = '#7a5fd0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const nx = -(b.y - a.y), ny = (b.x - a.x);
    const nl = Math.hypot(nx, ny) || 1;
    ctx.moveTo(a.x, a.y);
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const off = (i % 2 === 0 ? -10 : 10);
      ctx.lineTo(a.x + (b.x - a.x) * t + (nx / nl) * off, a.y + (b.y - a.y) * t + (ny / nl) * off);
    }
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    for (const p of pts) {
      ctx.fillStyle = '#7a5fd0';
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  // Ball / wheel: filled circle with spokes and a hub.
  if (body.kind === 'ball' || body.kind === 'wheel') {
    const c = bodyCenter(body);
    const r = body.radius || 26;
    ctx.fillStyle = body.color;
    ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = shade(body.color, -50);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = shade(body.color, 50);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(c.x, c.y, r - 7, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
    const hub = pts[0];
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let i = 1; i < pts.length; i++) {
      ctx.beginPath(); ctx.moveTo(hub.x, hub.y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
    }
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(hub.x, hub.y, 5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // Box / plank: polygon through the corner particles, with joint dots.
  ctx.fillStyle = body.color;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = shade(body.color, -55);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (body.kind === 'box') {
    const c = bodyCenter(body);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[4].x, pts[4].y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pts[2].x, pts[2].y); ctx.lineTo(pts[6].x, pts[6].y); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('×', c.x, c.y + 5);
    ctx.textAlign = 'left';
  }
  for (const p of pts) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawBlasts(ctx, engine) {
  for (const b of engine.blasts) {
    const a = Math.max(0, 1 - b.t / 0.5);
    ctx.strokeStyle = `rgba(255,180,60,${a})`;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(b.x, b.y, 20 + b.t * 320, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(255,120,40,${a * 0.7})`;
    ctx.beginPath(); ctx.arc(b.x, b.y, 12 + b.t * 160, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawToolbar(ctx, state, mouse) {
  ctx.fillStyle = 'rgba(12,18,28,0.92)';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('TUMBLEWORKS', 16, 28);
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '13px sans-serif';
  ctx.fillText('Gravity Yard — build it, break it, rebuild it', 16, 48);
  let x = 300;
  for (const t of TOOLS) {
    const active = state.tool === t.id;
    const hover = mouse.x >= x && mouse.x < x + 76 && mouse.y >= 6 && mouse.y < 58;
    ctx.fillStyle = active ? t.color : (hover ? '#3a4a5c' : '#232f3d');
    roundRect(ctx, x, 6, 76, 52, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#fff' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = active ? 3 : 1;
    ctx.stroke();
    ctx.fillStyle = active ? '#111' : '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${t.key} ${t.label}`, x + 38, 28);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = active ? '#222' : '#b8c6d2';
    ctx.fillText(t.blurb, x + 38, 46);
    ctx.textAlign = 'left';
    x += 82;
  }
  // Gravity slider and pause, far right.
  ctx.fillStyle = '#b8c6d2';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Gravity', 1140, 22);
  ctx.fillStyle = '#2c3a48';
  roundRect(ctx, 1140, 30, 110, 10, 5); ctx.fill();
  const gx = 1140 + (state.gravity / 1800) * 110;
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(gx, 35, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8c6d2';
  ctx.fillText(state.paused ? '▶ Resume (Space)' : '⏸ Pause (Space)', 1140, 56);
}

export function drawGoals(ctx, goals, state) {
  ctx.fillStyle = 'rgba(12,18,28,0.85)';
  roundRect(ctx, 12, 76, 268, 118, 10); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('★ GOALS', 24, 98);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Score ${state.score}`, 190, 98);
  goals.forEach((g, i) => {
    const y = 122 + i * 22;
    ctx.fillStyle = g.done ? '#7ddc8a' : '#e8e8e8';
    ctx.font = '14px sans-serif';
    ctx.fillText(g.done ? '✓' : '○', 24, y);
    ctx.fillStyle = g.done ? '#7ddc8a' : '#fff';
    ctx.fillText(g.label, 46, y);
  });
  const done = goals.filter((g) => g.done).length;
  if (done === goals.length) {
    ctx.fillStyle = '#7ddc8a';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('ALL GOALS DONE!', 24, 190);
  }
}

export function drawHint(ctx, state) {
  ctx.fillStyle = 'rgba(12,18,28,0.8)';
  roundRect(ctx, 12, 764, 560, 28, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '14px sans-serif';
  ctx.fillText(state.hint, 24, 783);
}
