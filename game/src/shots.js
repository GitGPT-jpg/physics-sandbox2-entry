// Tumbleworks shots: deterministic screenshot scenes for ?shot=N.
// Each scene builds a preset, steps the physics a fixed number of frames so
// the picture shows motion or collapse, and optionally fires one blast.
// The same seed always gives the same picture.

import { applyPreset, spawnBall, spawnBox, spawnWheel, linkStackedBoxes } from './world.js';
import { explodeAt } from './physics.js';

export const SHOTS = [
  { name: '1-cover.jpg', query: '?shot=1' },
  { name: '2-collapse.jpg', query: '?shot=2' },
  { name: '3-bridge.jpg', query: '?shot=3' },
  { name: '4-crane.jpg', query: '?shot=4' },
];

export function applyShot(engine, state, shot, stepFn) {
  if (shot === 1) {
    // Cover: tower + bridge + balls in the air, toolbar and goals visible.
    applyPreset(engine, 'tower');
    applyPreset(engine, 'bridge');
    spawnBall(engine, 640, 300, 26);
    spawnBall(engine, 520, 240, 20);
    for (let i = 0; i < 55; i++) stepFn();
    state.hint = 'Cover: tower, bridge and balls mid-flight — drag parts with Grab (1).';
  } else if (shot === 2) {
    // Collapse: blast the tower base and catch it mid-topple.
    applyPreset(engine, 'tower');
    spawnBox(engine, 700, 730, 46);
    spawnWheel(engine, 500, 700, 30);
    for (let i = 0; i < 30; i++) stepFn();
    explodeAt(engine, 990, 720, 200, 26000);
    for (let i = 0; i < 26; i++) stepFn();
    state.hint = 'Blast (9) under the tower — watch five crates fly!';
  } else if (shot === 3) {
    // Bridge: planks across the ditch with a wheel rolling over them.
    applyPreset(engine, 'bridge');
    spawnBall(engine, 470, 260, 22);
    for (let i = 0; i < 80; i++) stepFn();
    state.hint = 'Goal 1 done: planks bridge the ditch — roll a wheel across!';
  } else if (shot === 4) {
    // Crane: ball swinging from the jib over a crate stack by the flag line.
    applyPreset(engine, 'crane');
    const s1 = spawnBox(engine, 200, 730, 46);
    const s2 = spawnBox(engine, 200, 672, 46);
    const s3 = spawnBox(engine, 200, 614, 46);
    linkStackedBoxes(engine, s1, s2);
    linkStackedBoxes(engine, s2, s3);
    for (let i = 0; i < 70; i++) stepFn();
    state.hint = 'Crane swings its load — stack crates above the FLAG LINE!';
  }
}
