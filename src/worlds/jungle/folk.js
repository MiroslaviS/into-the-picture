// Jungle Dash: the cast. Every creature is one sculpted, skinned mesh; all face +Z, feet at y = 0.
import * as THREE from 'three';
import { blob, tube, lathe, puffy, noise3, smooth, clamp, lerp, TAU } from '../../kit.js';
import { col, part, ball, cyl, rbox, critter, mir, eyeParts, toy, petal } from '../meadow/sculpt.js';

const J0 = { jitter: 0 };
const cheek = (x, y, z, r, c = '#ff8a9a', turn = 0.7) => part(ball(r, 10), { p: [x, y, z], r: [0, Math.sign(x) * turn, 0], s: [1, 0.75, 0.28], c, ...J0 });
export const grin = (y, z, w, { r = 0.02, c = '#5a2433', drop = 0.55, back = 0.35, x = 0 } = {}) => part(tube([[x - w, y, z - w * back], [x - w * 0.5, y - w * drop * 0.8, z], [x, y - w * drop, z + 0.01], [x + w * 0.5, y - w * drop * 0.8, z], [x + w, y, z - w * back]], r, { seg: 12, sides: 6 }), { c, ...J0 });
/** open laughing mouth: dark inside, tongue, a row of teeth on top */
export const laugh = (p, w, h, d = 0.3, teeth = true) => [part(ball(1, 14), { p, s: [w, h, h * d], c: '#6d1530', ...J0 }), part(ball(1, 10), { p: [p[0], p[1] - h * 0.5, p[2] + h * d * 0.35], s: [w * 0.62, h * 0.42, h * d * 0.8], c: '#ff6f8d', ...J0 }), teeth && part(rbox(w * 1.15, h * 0.34, h * d * 0.7, h * 0.12, 2), { p: [p[0], p[1] + h * 0.62, p[2] + h * d * 0.45], c: '#ffffff', ...J0 })];
export const starShape = (R = 1, k = 0.52, o = {}) => puffy(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? R * k : R; return [Math.cos(a) * q, Math.sin(a) * q]; }), { depth: R * 0.2, bevel: R * 0.14, round: true, curveSegments: 30, bevelSegments: 2, ...o });
const ring = (r, w, n = 18, sides = 7) => new THREE.TorusGeometry(r, w, sides, n);

/* two-legged friends share these joints, so one set of poses fits all of them */
const biped = ({ hip = 0.62, chest = 0.82, neck = 1.12, ear = [0.34, 1.62, 0], eye = [0.15, 1.42, 0.36], sh = [0.22, 1.0, 0], el = [0.42, 0.82, 0], leg = 0.14, knee = 0.34, tail = [[0, 0.62, -0.2]] }) => ({
  root: [null, 0, 0, 0], hips: ['root', 0, hip, 0], chest: ['hips', 0, chest, 0], head: ['chest', 0, neck, 0.02],
  earL: ['head', -ear[0], ear[1], ear[2]], earR: ['head', ear[0], ear[1], ear[2]], eyeL: ['head', -eye[0], eye[1], eye[2]], eyeR: ['head', eye[0], eye[1], eye[2]],
  armL: ['chest', -sh[0], sh[1], sh[2]], armR: ['chest', sh[0], sh[1], sh[2]], foreL: ['armL', -el[0], el[1], el[2]], foreR: ['armR', el[0], el[1], el[2]],
  legL: ['hips', -leg, hip - 0.02, 0], legR: ['hips', leg, hip - 0.02, 0], shinL: ['legL', -leg, knee, 0.02], shinR: ['legR', leg, knee, 0.02],
  ...Object.fromEntries(tail.map((p, i) => ['tail' + (i + 1), [i ? 'tail' + i : 'hips', ...p]])),
});
const S2 = (s) => (s < 0 ? 'L' : 'R');

/* ---------- the hero: a blue ring-tailed scamp with golden goggles, a pink scarf and a backpack ---------- */
export function hero() {
  const B = '#1f6fd6', B2 = '#4fb6f5', C = '#fff0d8', N = '#2c2670', P = '#ff3d8f';
  const tail = [[0, 0.62, -0.2], [0, 0.66, -0.52], [0, 0.92, -0.82], [0, 1.32, -0.94], [0, 1.72, -0.82], [0, 1.98, -0.52]];
  const T = (i) => tail[Math.min(tail.length - 1, i)], rs = [0.09, 0.13, 0.17, 0.185, 0.17, 0.1];
  // where along the tail is a point? used for the rings
  const along = (x, y, z) => { let b = 0, m = 1e9; for (let i = 0; i < 5; i++) { const a = tail[i], c = tail[i + 1], dy = c[1] - a[1], dz = c[2] - a[2], h = clamp(((y - a[1]) * dy + (z - a[2]) * dz) / (dy * dy + dz * dz)), d = Math.hypot(x, y - a[1] - dy * h, z - a[2] - dz * h); if (d < m) { m = d; b = i + h; } } return b; };
  const bones = { ...biped({ eye: [0.165, 1.41, 0.33], ear: [0.3, 1.66, -0.02], tail: tail.slice(0, 5) }), mouth: ['head', 0, 1.2, 0.42], scarf1: ['chest', 0.1, 1.08, -0.22], scarf2: ['scarf1', 0.2, 1.06, -0.52], pack: ['chest', 0, 0.86, -0.2] };
  const paint = (x, y, z, c, nx, ny, nz) => {
    if (z < -0.3 && !(y > 1.15 && z > -0.45)) { const q = along(x, y, z); if (q > 0.35) return c.lerp(col('#2f3fb0').lerp(col('#fff6e6'), smooth(-0.3, 0.3, Math.sin(q * 7.2 + 0.9))), smooth(0.35, 0.5, q)); }
    if (y < 1.05 && y > 0.5 && Math.abs(x) < 0.3 && z < 0.12) { const s = Math.sin(y * 34 + Math.abs(x) * 9); return c.lerp(col('#2a3fa8'), smooth(0.35, 0.7, s) * smooth(0.14, -0.02, z)); }
    if (y > 1.55 && Math.abs(x) < 0.1 && z < 0.34) return c.lerp(col('#2a3fa8'), 0.8 * smooth(0.1, 0.05, Math.abs(x)));
    return c;
  };
  return critter({
    bones, res: 0.041, k: 0.09, paint, colorK: 0.018,
    clay: [
      { e: [0, 0.68, 0], r: [0.235, 0.24, 0.205], c: B, top: B2, b: 'hips' }, { e: [0, 0.92, -0.01], r: [0.225, 0.22, 0.19], c: B, top: B2, b: 'chest' }, { e: [0, 0.78, 0.1], r: [0.165, 0.27, 0.13], c: C, b: 'chest', k: 0.05 },
      { e: [0, 1.4, 0], r: [0.44, 0.385, 0.375], c: B, top: B2, b: 'head', k: 0.06 },
      { e: [0, 1.36, 0.115], r: [0.375, 0.31, 0.285], c: C, top: '#ffffff', b: 'head', k: 0.03 },
      { e: [0, 1.255, 0.35], r: [0.165, 0.125, 0.135], c: '#ffffff', top: '#fff6ea', b: 'head', k: 0.09 },
      ...mir((s) => [
        { e: [s * 0.18, 1.41, 0.27], r: [0.165, 0.185, 0.13], rot: [0, s * 0.25, s * 0.35], c: N, top: '#4a3fb0', b: 'head', k: 0.03 },
        { e: [s * 0.35, 1.72, -0.03], r: [0.185, 0.21, 0.08], rot: [0, s * 0.25, -s * 0.5], c: B, top: B2, b: 'ear' + S2(s), k: 0.06 }, { e: [s * 0.36, 1.72, 0.035], r: [0.115, 0.14, 0.05], rot: [0, s * 0.25, -s * 0.5], c: '#ff8fbd', top: '#ffc0d8', b: 'ear' + S2(s), k: 0.02 },
        { e: [s * 0.42, 1.27, 0.06], r: [0.13, 0.1, 0.12], c: '#ffffff', b: 'head', k: 0.08 },
        { a: [s * 0.2, 1.0, 0], z: [s * 0.42, 0.82, 0], r: [0.085, 0.072], c: B, top: B2, b: 'arm' + S2(s), k: 0.07 }, { a: [s * 0.42, 0.82, 0], z: [s * 0.56, 0.64, 0.02], r: [0.072, 0.08], c: B2, b: 'fore' + S2(s), k: 0.04 },
        { e: [s * 0.61, 0.57, 0.03], r: [0.105, 0.115, 0.095], c: N, top: '#4338a0', b: 'fore' + S2(s), k: 0.04 }, { e: [s * 0.545, 0.58, 0.1], r: [0.045, 0.065, 0.045], c: '#4338a0', b: 'fore' + S2(s), k: 0.03 },
        { a: [s * 0.13, 0.6, 0], z: [s * 0.14, 0.34, 0.02], r: [0.115, 0.09], c: B, b: 'leg' + S2(s), k: 0.07 }, { a: [s * 0.14, 0.34, 0.02], z: [s * 0.14, 0.13, 0], r: [0.088, 0.07], c: B, top: B2, b: 'shin' + S2(s), k: 0.04 },
        { e: [s * 0.15, 0.085, 0.1], r: [0.115, 0.085, 0.2], c: N, top: '#4338a0', b: 'shin' + S2(s), k: 0.05 },
      ]),
      ...tail.slice(0, 5).map((p, i) => ({ a: p, z: T(i + 1), r: [rs[i], rs[i + 1]], c: '#fff6e6', b: 'tail' + (i + 1), k: 0.05 })), { e: [0, 2.02, -0.44], r: [0.13, 0.13, 0.17], c: '#2f3fb0', b: 'tail5', k: 0.05 },
      { e: [0, 1.79, 0.02], r: [0.09, 0.13, 0.1], rot: [-0.5, 0, 0], c: B, top: '#8fe0ff', b: 'head', k: 0.06 }, { e: [0.1, 1.76, 0.0], r: [0.06, 0.1, 0.07], rot: [-0.5, 0, -0.6], c: B, top: '#8fe0ff', b: 'head', k: 0.05 },
    ],
    parts: [
      ['eyeL', eyeParts([-0.165, 1.41, 0.355], 0.128, { side: -1, iris: '#ff9d12', turn: 0.22 })], ['eyeR', eyeParts([0.165, 1.41, 0.355], 0.128, { side: 1, iris: '#ff9d12', turn: 0.22 })],
      ['head', part(ball(0.058, 12), { p: [0, 1.315, 0.475], s: [1.25, 0.85, 0.8], c: '#1c1640', ...J0 }), mir((s) => cheek(s * 0.335, 1.25, 0.285, 0.078, '#ff86a8')),
        // goggles pushed up on the forehead
        mir((s) => [part(ring(0.125, 0.035, 22, 8), { p: [s * 0.15, 1.655, 0.28], r: [-0.75, s * 0.22, 0], c: '#ffb21f', top: '#ffe071', ...J0 }), part(ball(0.12, 14), { p: [s * 0.15, 1.655, 0.28], r: [-0.75, s * 0.22, 0], s: [1, 1, 0.35], c: '#17c3c9', top: '#a8fff0', ...J0 }), part(ball(0.03, 8), { p: [s * 0.15 - 0.04, 1.705, 0.315], c: '#ffffff', ...J0 })]),
        part(rbox(0.08, 0.05, 0.05, 0.02, 2), { p: [0, 1.655, 0.305], c: '#ffb21f', ...J0 }), part(tube([[-0.26, 1.63, 0.23], [-0.42, 1.55, 0.02], [-0.33, 1.5, -0.27], [0, 1.48, -0.385], [0.33, 1.5, -0.27], [0.42, 1.55, 0.02], [0.26, 1.63, 0.23]], 0.028, { seg: 30, sides: 6 }), { c: '#7a3b22', ...J0 })],
      ['mouth', laugh([0, 1.2, 0.435], 0.112, 0.08, 0.55)],
      ['chest', part(tube([...Array(15)].map((_, i) => { const a = i / 14 * TAU; return [Math.sin(a) * 0.225, 1.085 + Math.cos(a * 2) * 0.012 - 0.02 * Math.cos(a), Math.cos(a) * 0.205 + 0.0]; }), 0.068, { seg: 28, sides: 8 }), { c: P, top: '#ff86b8', ...J0 }), mir((s) => part(tube([[s * 0.14, 1.03, 0.16], [s * 0.2, 0.86, 0.2], [s * 0.19, 0.72, 0.06]], 0.026, { seg: 8, sides: 5 }), { c: '#8a4a22', ...J0 }))],
      ['scarf1', part(petal(0.42, 0.2, { seg: 4, thick: 0.2, curl: 0, cup: 0.05, width: (t) => 0.6 + 0.4 * t }), { p: [0.08, 1.08, -0.2], r: [-Math.PI / 2 - 0.1, 0, -0.28], c: P, ...J0 })],
      ['scarf2', part(petal(0.46, 0.24, { seg: 4, thick: 0.18, curl: 0, cup: 0.05, width: (t) => 0.85 + 0.25 * Math.sin(t * 3) }), { p: [0.195, 1.06, -0.55], r: [-Math.PI / 2 + 0.05, 0, -0.35], c: P, top: '#ff7fb4', ...J0 })],
      ['pack', part(rbox(0.36, 0.36, 0.2, 0.08, 4), { p: [0, 0.86, -0.29], c: '#c4702c', top: '#f0a24a', ...J0 }), part(rbox(0.38, 0.15, 0.22, 0.06, 3), { p: [0, 0.99, -0.295], c: '#8a4a22', top: '#a55e2c', ...J0 }), part(starShape(0.07, 0.52, { bevelSegments: 1, curveSegments: 20 }), { p: [0, 0.92, -0.42], c: '#ffd23f', ...J0 }), part(new THREE.CapsuleGeometry(0.075, 0.34, 6, 14), { p: [0, 1.12, -0.31], r: [0, 0, Math.PI / 2], c: '#16b7b0', top: '#7cf0dc', ...J0 }), mir((s) => part(ring(0.078, 0.014, 12, 5), { p: [s * 0.1, 1.12, -0.31], r: [0, Math.PI / 2, 0], c: '#fff2c4', ...J0 })), part(tube([[-0.21, 0.72, -0.28], [-0.235, 0.9, -0.29], [-0.2, 1.08, -0.3]], 0.035, { seg: 6, sides: 7 }), { c: '#fff0c9', ...J0 })],
    ],
  });
}

/* ---------- monkey ---------- */
export function monkey() {
  const B = '#7a3b26', B2 = '#b9683a', F = '#ffc796', F2 = '#ffe3c0', tail = [[0, 0.6, -0.17], [0, 0.55, -0.55], [0, 0.85, -0.85], [0, 1.2, -0.75]];
  return critter({
    bones: { ...biped({ ear: [0.4, 1.38, 0], eye: [0.13, 1.44, 0.33], tail: tail.slice(0, 3) }), mouth: ['head', 0, 1.2, 0.4] }, res: 0.05, k: 0.09,
    clay: [
      { e: [0, 0.7, 0], r: [0.24, 0.25, 0.2], c: B, top: B2, b: 'hips' }, { e: [0, 0.92, 0], r: [0.21, 0.2, 0.17], c: B, top: B2, b: 'chest' }, { e: [0, 0.76, 0.1], r: [0.17, 0.24, 0.13], c: F, top: F2, b: 'chest', k: 0.04 },
      { e: [0, 1.4, 0], r: [0.38, 0.36, 0.34], c: B, top: B2, b: 'head', k: 0.05 }, ...mir((s) => ({ e: [s * 0.13, 1.45, 0.17], r: [0.185, 0.2, 0.18], c: F, top: F2, b: 'head', k: 0.05 })), { e: [0, 1.24, 0.24], r: [0.25, 0.165, 0.19], c: F, top: F2, b: 'head', k: 0.07 },
      { e: [0, 1.77, 0.03], r: [0.07, 0.13, 0.08], rot: [-0.4, 0, 0.3], c: B2, b: 'head', k: 0.05 },
      ...mir((s) => [{ e: [s * 0.43, 1.38, -0.02], r: [0.15, 0.165, 0.07], rot: [0, s * 0.3, 0], c: B, top: B2, b: 'ear' + S2(s), k: 0.04 }, { e: [s * 0.44, 1.38, 0.035], r: [0.095, 0.11, 0.045], rot: [0, s * 0.3, 0], c: '#ff9f8c', b: 'ear' + S2(s), k: 0.02 },
        { a: [s * 0.19, 1.0, 0], z: [s * 0.42, 0.82, 0], r: [0.075, 0.062], c: B, top: B2, b: 'arm' + S2(s), k: 0.06 }, { a: [s * 0.42, 0.82, 0], z: [s * 0.57, 0.6, 0.02], r: [0.062, 0.066], c: B, top: B2, b: 'fore' + S2(s), k: 0.04 }, { e: [s * 0.61, 0.53, 0.03], r: [0.095, 0.11, 0.085], c: F, b: 'fore' + S2(s), k: 0.03 },
        { a: [s * 0.13, 0.6, 0], z: [s * 0.14, 0.34, 0.02], r: [0.105, 0.08], c: B, b: 'leg' + S2(s), k: 0.07 }, { a: [s * 0.14, 0.34, 0.02], z: [s * 0.14, 0.12, 0], r: [0.078, 0.062], c: B, b: 'shin' + S2(s), k: 0.04 }, { e: [s * 0.15, 0.075, 0.09], r: [0.105, 0.075, 0.18], c: F, b: 'shin' + S2(s), k: 0.03 }]),
      ...tail.slice(0, 3).map((p, i) => ({ a: p, z: tail[i + 1], r: [0.06, 0.055], c: B, top: B2, b: 'tail' + (i + 1), k: 0.04 })), { e: [0, 1.26, -0.62], r: 0.085, c: F, b: 'tail3', k: 0.04 },
    ],
    parts: [['eyeL', eyeParts([-0.135, 1.45, 0.335], 0.105, { side: -1, iris: '#5b2f16', turn: 0.2 })], ['eyeR', eyeParts([0.135, 1.45, 0.335], 0.105, { side: 1, iris: '#5b2f16', turn: 0.2 })],
      ['head', mir((s) => [part(ball(0.022, 7), { p: [s * 0.045, 1.315, 0.43], c: '#8a4636', ...J0 }), cheek(s * 0.24, 1.25, 0.34, 0.06)])], ['mouth', laugh([0, 1.195, 0.415], 0.12, 0.07, 0.5)],
      ['chest', part(tube([...Array(13)].map((_, i) => { const a = i / 12 * TAU; return [Math.sin(a) * 0.2, 1.08 - 0.03 * Math.cos(a), Math.cos(a) * 0.18]; }), 0.05, { seg: 24, sides: 7 }), { c: '#12b5a6', top: '#5fe8cf', ...J0 }), part(petal(0.26, 0.26, { seg: 3, curl: 0.1, width: (t) => 1 - t * 0.9 }), { p: [0, 1.06, 0.2], r: [Math.PI - 0.15, 0, 0], c: '#12b5a6', top: '#5fe8cf', ...J0 })]],
  });
}

/* ---------- baby dinosaur with an eggshell helmet ---------- */
export function dino() {
  const G = '#5cc22e', G2 = '#b7ee4f', Y = '#fff0a8', P = '#ff4f97', tail = [[0, 0.5, -0.24], [0, 0.4, -0.62], [0, 0.42, -0.98]];
  const spots = (x, y, z, c, nx, ny, nz) => (nz < 0.35 && noise3(x * 4.2 + 3, y * 4.2, z * 4.2) > 0.42 ? c.lerp(col('#2fa04a'), 0.85) : c);
  return critter({
    bones: { ...biped({ hip: 0.5, chest: 0.72, neck: 0.98, ear: [0.3, 1.5, 0], eye: [0.22, 1.38, 0.3], sh: [0.24, 0.86, 0.1], el: [0.38, 0.76, 0.24], leg: 0.18, knee: 0.28, tail: tail.slice(0, 2) }), mouth: ['head', 0, 1.12, 0.45] }, res: 0.055, k: 0.12, paint: spots,
    clay: [{ e: [0, 0.6, -0.02], r: [0.34, 0.36, 0.3], c: G, top: G2, b: 'hips' }, { e: [0, 0.82, 0.02], r: [0.27, 0.25, 0.23], c: G, top: G2, b: 'chest' }, { e: [0, 0.64, 0.13], r: [0.25, 0.32, 0.2], c: Y, b: 'hips', k: 0.05 },
      { e: [0, 1.32, 0.02], r: [0.41, 0.36, 0.37], c: G, top: G2, b: 'head', k: 0.08 }, { e: [0, 1.18, 0.3], r: [0.3, 0.21, 0.27], c: G, top: G2, b: 'head', k: 0.12 }, { e: [0, 1.06, 0.26], r: [0.25, 0.1, 0.23], c: Y, b: 'head', k: 0.05 },
      ...mir((s) => [{ a: [s * 0.23, 0.86, 0.1], z: [s * 0.38, 0.76, 0.24], r: [0.08, 0.065], c: G, top: G2, b: 'arm' + S2(s), k: 0.06 }, { e: [s * 0.42, 0.74, 0.31], r: [0.075, 0.075, 0.09], c: G2, b: 'fore' + S2(s), k: 0.05 },
        { a: [s * 0.2, 0.5, -0.02], z: [s * 0.22, 0.26, 0.04], r: [0.18, 0.13], c: G, top: G2, b: 'leg' + S2(s), k: 0.09 }, { e: [s * 0.22, 0.1, 0.12], r: [0.145, 0.1, 0.21], c: G, top: G2, b: 'shin' + S2(s), k: 0.07 }]),
      { a: tail[0], z: tail[1], r: [0.24, 0.15], c: G, top: G2, b: 'tail1', k: 0.1 }, { a: tail[1], z: tail[2], r: [0.15, 0.045], c: G, top: G2, b: 'tail2', k: 0.05 }],
    parts: [['eyeL', eyeParts([-0.21, 1.37, 0.32], 0.135, { side: -1, iris: '#b0386d', turn: 0.35 })], ['eyeR', eyeParts([0.21, 1.37, 0.32], 0.135, { side: 1, iris: '#b0386d', turn: 0.35 })], ['mouth', laugh([0, 1.105, 0.515], 0.13, 0.065, 0.5)],
      ['head', mir((s) => [part(ball(0.022, 7), { p: [s * 0.09, 1.27, 0.545], c: '#2f7a2a', ...J0 }), cheek(s * 0.3, 1.18, 0.4, 0.075, '#ff8f7a')]),
        // broken eggshell worn as a helmet
        part((() => { const g = new THREE.SphereGeometry(0.44, 28, 10, 0, TAU, 0, 1.25), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.18) p.setY(i, p.getY(i) + (i % 2 ? 0.09 : -0.02)); g.computeVertexNormals(); return g; })(), { p: [0, 1.36, -0.03], r: [-0.14, 0, 0.06], s: [1.02, 1.0, 0.98], c: (x, y, z) => (noise3(x * 6, y * 6 + 4, z * 6) > 0.38 ? '#2cc4c4' : '#fff8ea'), ...J0 })],
      ['chest', [0.95, 0.76].map((y, i) => part(new THREE.ConeGeometry(0.09, 0.2, 8), { p: [0, y, -0.25 - i * 0.05], r: [-1.2, 0, 0], s: [0.5, 1, 1], c: P, top: '#ff9ac0', ...J0 }))], ['tail1', [0, 1].map((i) => part(new THREE.ConeGeometry(0.08, 0.19, 8), { p: [0, 0.66 - i * 0.1, -0.42 - i * 0.2], r: [-0.4, 0, 0], s: [0.5, 1, 1], c: P, top: '#ff9ac0', ...J0 }))], ['tail2', part(new THREE.ConeGeometry(0.06, 0.15, 8), { p: [0, 0.53, -0.8], r: [-0.2, 0, 0], s: [0.5, 1, 1], c: P, top: '#ff9ac0', ...J0 })]],
  });
}

/* ---------- crocodile musician ---------- */
export function croc() {
  const G = '#0f8f5c', G2 = '#4fd57f', Y = '#ffe58a', tail = [[0, 0.55, -0.25], [0, 0.3, -0.7], [0, 0.2, -1.25]];
  return critter({
    bones: { ...biped({ hip: 0.6, chest: 0.95, neck: 1.4, ear: [0.2, 1.9, 0], eye: [0.17, 1.86, 0.2], sh: [0.3, 1.25, 0.05], el: [0.52, 1.02, 0.12], leg: 0.2, knee: 0.32, tail: tail.slice(0, 2) }), jaw: ['head', 0, 1.52, 0.22] }, res: 0.062, k: 0.12,
    clay: [{ e: [0, 0.76, 0], r: [0.36, 0.42, 0.32], c: G, top: G2, b: 'hips' }, { e: [0, 1.14, 0], r: [0.29, 0.3, 0.25], c: G, top: G2, b: 'chest' }, { e: [0, 0.88, 0.14], r: [0.25, 0.45, 0.21], c: Y, b: 'chest', k: 0.05 },
      { e: [0, 1.6, 0], r: [0.33, 0.29, 0.31], c: G, top: G2, b: 'head', k: 0.1 }, { a: [0, 1.62, 0.25], z: [0, 1.6, 0.86], r: [0.23, 0.165], c: G, top: G2, b: 'head', k: 0.1 }, { a: [0, 1.5, 0.2], z: [0, 1.45, 0.8], r: [0.16, 0.115], c: Y, b: 'jaw', k: 0.02 },
      ...mir((s) => [{ e: [s * 0.17, 1.84, 0.14], r: [0.145, 0.15, 0.14], c: G2, b: 'head', k: 0.06 }, { e: [s * 0.09, 1.76, 0.9], r: [0.075, 0.06, 0.075], c: G2, b: 'head', k: 0.05 },
        { a: [s * 0.27, 1.25, 0.03], z: [s * 0.52, 1.02, 0.12], r: [0.1, 0.08], c: G, top: G2, b: 'arm' + S2(s), k: 0.07 }, { a: [s * 0.52, 1.02, 0.12], z: [s * 0.52, 0.9, 0.4], r: [0.08, 0.075], c: G, top: G2, b: 'fore' + S2(s), k: 0.05 }, { e: [s * 0.52, 0.88, 0.46], r: 0.105, c: G2, b: 'fore' + S2(s), k: 0.04 },
        { a: [s * 0.2, 0.58, 0], z: [s * 0.22, 0.26, 0.04], r: [0.17, 0.13], c: G, b: 'leg' + S2(s), k: 0.09 }, { e: [s * 0.23, 0.1, 0.13], r: [0.15, 0.1, 0.25], c: G, top: G2, b: 'shin' + S2(s), k: 0.07 }]),
      { a: tail[0], z: tail[1], r: [0.25, 0.17], c: G, top: G2, b: 'tail1', k: 0.1 }, { a: tail[1], z: tail[2], r: [0.17, 0.05], c: G, top: G2, b: 'tail2', k: 0.05 }],
    parts: [['eyeL', eyeParts([-0.17, 1.875, 0.215], 0.115, { side: -1, iris: '#d4651a', turn: 0.15 })], ['eyeR', eyeParts([0.17, 1.875, 0.215], 0.115, { side: 1, iris: '#d4651a', turn: 0.15 })],
      ['head', mir((s) => [...[0.35, 0.5, 0.65, 0.79].map((z, i) => part(new THREE.ConeGeometry(0.036, 0.1, 6), { p: [s * (0.185 - i * 0.012), 1.5, z], r: [Math.PI, 0, 0], c: '#ffffff', ...J0 })), part(ball(0.022, 6), { p: [s * 0.075, 1.8, 0.955], c: '#0b5d3e', ...J0 }), cheek(s * 0.24, 1.6, 0.3, 0.075, '#ff8f8a', 1.1)]), part(cyl(0.2, 0.21, 0.17, 18), { p: [0.04, 1.99, -0.06], r: [-0.15, 0, -0.14], c: '#ffd97a', top: '#fff0b0', ...J0 }), part(cyl(0.34, 0.35, 0.045, 24), { p: [0.03, 1.91, -0.05], r: [-0.15, 0, -0.14], c: '#f2b648', top: '#ffe39a', ...J0 }), part(cyl(0.212, 0.216, 0.06, 18), { p: [0.035, 1.945, -0.055], r: [-0.15, 0, -0.14], c: '#ff3d8f', ...J0 })],
      ['chest', part(puffy([[0, 0], [0.17, 0.1], [0.17, -0.1]], { depth: 0.05, bevel: 0.03, bevelSegments: 1, curveSegments: 14 }), { p: [0.02, 1.33, 0.27], c: '#ff3d8f', ...J0 }), part(puffy([[0, 0], [-0.17, 0.1], [-0.17, -0.1]], { depth: 0.05, bevel: 0.03, bevelSegments: 1, curveSegments: 14 }), { p: [-0.02, 1.33, 0.27], c: '#ff3d8f', ...J0 }), part(ball(0.05, 8), { p: [0, 1.33, 0.3], c: '#ffd23f', ...J0 }), [1.2, 1.02, 0.84].map((y, i) => part(new THREE.ConeGeometry(0.075, 0.17, 7), { p: [0, y, -0.27 - i * 0.03], r: [-1.3, 0, 0], s: [0.6, 1, 1], c: '#0b6e4a', top: '#2fb56d', ...J0 }))], ['tail1', [0, 1].map((i) => part(new THREE.ConeGeometry(0.075, 0.17, 7), { p: [0, 0.68 - i * 0.12, -0.45 - i * 0.2], r: [-0.6, 0, 0], s: [0.6, 1, 1], c: '#0b6e4a', top: '#2fb56d', ...J0 }))]],
  });
}

/* ---------- elephant with a golden festival cap ---------- */
export function elephant() {
  const A = '#3f74d6', A2 = '#8dbcf7', K = '#ff9cc4', trunk = [[0, 2.1, 1.25], [0, 1.75, 1.75], [0, 1.75, 2.3], [0, 2.15, 2.7], [0, 2.7, 2.82]], rt = [0.34, 0.27, 0.22, 0.18, 0.165];
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 1.6, 0], ...Object.fromEntries([['FL', -0.55, 0.65], ['FR', 0.55, 0.65], ['BL', -0.55, -0.75], ['BR', 0.55, -0.75]].map(([n, x, z]) => ['leg' + n, ['body', x, 1.1, z]])), head: ['body', 0, 2.3, 0.9], earL: ['head', -0.65, 2.75, 0.75], earR: ['head', 0.65, 2.75, 0.75], eyeL: ['head', -0.42, 2.65, 1.5], eyeR: ['head', 0.42, 2.65, 1.5], tr1: ['head', ...trunk[0]], tr2: ['tr1', ...trunk[1]], tr3: ['tr2', ...trunk[2]], tr4: ['tr3', ...trunk[3]], tail: ['body', 0, 1.9, -1.25] },
    res: 0.105, k: 0.22,
    clay: [{ e: [0, 1.65, -0.15], r: [1.0, 0.95, 1.2], c: A, top: A2, b: 'body' }, { e: [0, 2.5, 0.98], r: [0.82, 0.78, 0.68], c: A, top: A2, b: 'head', k: 0.18 }, { e: [0, 1.98, 1.32], r: [0.3, 0.16, 0.2], c: K, b: 'head', k: 0.06 },
      ...[['FL', -0.55, 0.65], ['FR', 0.55, 0.65], ['BL', -0.55, -0.75], ['BR', 0.55, -0.75]].flatMap(([n, x, z]) => [{ a: [x, 1.1, z], z: [x, 0.34, z], r: [0.42, 0.34], c: A, top: A2, b: 'leg' + n, k: 0.15 }, { e: [x, 0.14, z + 0.04], r: [0.38, 0.17, 0.4], c: A, b: 'leg' + n, k: 0.1 }]),
      ...mir((s) => [{ e: [s * 1.1, 2.6, 0.62], r: [0.72, 0.8, 0.19], rot: [0, s * -0.45, s * 0.12], c: A, top: A2, b: 'ear' + S2(s), k: 0.12 }, { e: [s * 1.15, 2.58, 0.75], r: [0.52, 0.6, 0.14], rot: [0, s * -0.45, s * 0.12], c: K, top: '#ffc6dd', b: 'ear' + S2(s), k: 0.04 }]),
      ...[0, 1, 2, 3].map((i) => ({ a: trunk[i], z: trunk[i + 1], r: [rt[i], rt[i + 1]], c: A, top: A2, b: 'tr' + (i + 1), k: 0.1 })), { a: [0, 1.9, -1.25], z: [0.1, 1.2, -1.55], r: [0.07, 0.05], c: A, b: 'tail', k: 0.05 }, { e: [0.1, 1.1, -1.58], r: [0.1, 0.16, 0.1], c: '#2a4aa0', b: 'tail', k: 0.05 }],
    parts: [['eyeL', eyeParts([-0.4, 2.62, 1.5], 0.2, { side: -1, iris: '#5b2f86', turn: 0.35, lash: true })], ['eyeR', eyeParts([0.4, 2.62, 1.5], 0.2, { side: 1, iris: '#5b2f86', turn: 0.35, lash: true })],
      ['head', mir((s) => [cheek(s * 0.6, 2.25, 1.35, 0.17, '#ff8fb0', 0.8), part(tube([[s * 0.32, 2.05, 1.5], [s * 0.42, 1.9, 1.75], [s * 0.42, 1.98, 1.98]], (t) => 0.085 * (1 - t * 0.55), { seg: 8, sides: 8 }), { c: '#fff3dc', ...J0 })]), part(lathe([[0.62, 0], [0.6, 0.12], [0.42, 0.34], [0, 0.44]], { seg: 20, steps: 10 }), { p: [0, 2.98, 0.82], r: [0.12, 0, 0], c: '#e0218a', top: '#ff6fb4', ...J0 }), part(ring(0.6, 0.07, 26, 7), { p: [0, 3.0, 0.83], r: [Math.PI / 2 + 0.12, 0, 0], c: '#ffb21f', top: '#ffe071', ...J0 }), part(ball(0.12, 10), { p: [0, 3.48, 0.88], c: '#ffd23f', ...J0 }), part(ball(0.13, 10), { p: [0, 3.0, 1.46], s: [1, 1.2, 0.6], c: '#16c4b8', top: '#a8fff0', ...J0 }), [...Array(7)].map((_, i) => part(ball(0.06, 6), { p: [Math.sin((i - 3) * 0.4) * 0.63, 2.88, 0.83 + Math.cos((i - 3) * 0.4) * 0.63], c: '#ffd23f', ...J0 }))],
      ['body', part((() => { const g = new THREE.SphereGeometry(1, 40, 12, 0, TAU, 0, 1.25); return g; })(), { p: [0, 1.7, -0.28], s: [1.06, 0.99, 0.86], c: (x, y) => (y < 0.44 ? '#ffc93c' : y < 0.62 ? '#17c3b8' : y < 0.72 ? '#ffc93c' : '#e0218a'), ...J0 })],
      ['tr1', part(ring(0.3, 0.035, 18, 6), { p: [0, 1.98, 1.42], r: [0.85, 0, 0], c: '#ffc93c', ...J0 })]],
  });
}

/* ---------- sleepy tiger, sprawled on his tummy ---------- */
export function tiger() {
  const O = '#ff8a1f', O2 = '#ffb94a', W = '#fff4e2', D = '#5a2530';
  const paint = (x, y, z, c, nx, ny) => { if (c.b > 0.55) return c; const head = z > 0.85; const s = head ? Math.sin(Math.abs(x) * 11 + (y - 1) * 6) * smooth(0.7, 1.0, y) * (z < 1.55 ? 1 : 0) : Math.sin(z * 8.5 + noise3(x * 2, y * 2, z * 2) * 1.6 + Math.abs(x) * 1.5); return c.lerp(col(D), smooth(0.55, 0.72, s) * (ny > -0.4 ? 1 : 0)); };
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 0.5, 0], head: ['body', 0, 0.7, 1.0], jaw: ['head', 0, 0.45, 1.5], earL: ['head', -0.4, 1.35, 1.1], earR: ['head', 0.4, 1.35, 1.1], eyeL: ['head', -0.24, 0.98, 1.66], eyeR: ['head', 0.24, 0.98, 1.66], lids: ['head', 0, 0.98, 1.68], tail1: ['body', 0, 0.5, -1.1], tail2: ['tail1', 0.4, 0.35, -1.55], tail3: ['tail2', 0.95, 0.3, -1.6] },
    res: 0.075, k: 0.15, paint, colorK: 0.025,
    clay: [{ e: [0, 0.56, 0.1], r: [0.62, 0.55, 0.85], c: O, top: O2, b: 'body' }, { e: [0, 0.55, -0.6], r: [0.66, 0.55, 0.6], c: O, top: O2, b: 'body' }, ...mir((s) => [{ e: [s * 0.58, 0.35, -0.65], r: [0.27, 0.34, 0.45], c: O, top: O2, b: 'body' }, { a: [s * 0.62, 0.15, -0.55], z: [s * 0.72, 0.14, -0.05], r: [0.16, 0.17], c: O, top: O2, b: 'body', k: 0.08 }, { a: [s * 0.45, 0.3, 0.7], z: [s * 0.52, 0.15, 1.55], r: [0.21, 0.165], c: O, top: O2, b: 'body', k: 0.1 }, { e: [s * 0.52, 0.14, 1.68], r: [0.19, 0.14, 0.2], c: W, b: 'body', k: 0.06 }]),
      { e: [0, 0.86, 1.2], r: [0.62, 0.55, 0.52], c: O, top: O2, b: 'head', k: 0.1 }, ...mir((s) => [{ e: [s * 0.15, 0.63, 1.62], r: [0.22, 0.17, 0.18], c: W, b: 'head', k: 0.07 }, { e: [s * 0.45, 0.6, 1.38], r: [0.2, 0.2, 0.2], c: W, b: 'head', k: 0.1 }, { e: [s * 0.42, 1.36, 1.1], r: [0.19, 0.2, 0.1], c: O, top: O2, b: 'ear' + S2(s), k: 0.06 }, { e: [s * 0.42, 1.36, 1.17], r: [0.11, 0.12, 0.06], c: '#ffb0b8', b: 'ear' + S2(s), k: 0.02 }]), { e: [0, 0.42, 1.5], r: [0.26, 0.12, 0.2], c: W, b: 'jaw', k: 0.04 },
      { a: [0, 0.5, -1.05], z: [0.4, 0.3, -1.55], r: [0.13, 0.12], c: O, top: O2, b: 'tail1', k: 0.06 }, { a: [0.4, 0.3, -1.55], z: [0.95, 0.25, -1.6], r: [0.12, 0.12], c: O, top: O2, b: 'tail2', k: 0.05 }, { a: [0.95, 0.25, -1.6], z: [1.35, 0.35, -1.35], r: [0.12, 0.11], c: O, top: O2, b: 'tail3', k: 0.05 }, { e: [1.42, 0.38, -1.28], r: 0.14, c: D, b: 'tail3', k: 0.05 }],
    parts: [['eyeL', eyeParts([-0.25, 0.98, 1.65], 0.15, { side: -1, iris: '#2f9f5a', turn: 0.25 })], ['eyeR', eyeParts([0.25, 0.98, 1.65], 0.15, { side: 1, iris: '#2f9f5a', turn: 0.25 })],
      ['lids', mir((s) => part(tube([[s * 0.1, 1.0, 1.7], [s * 0.18, 0.93, 1.74], [s * 0.3, 0.93, 1.7], [s * 0.38, 1.0, 1.62]], 0.028, { seg: 8, sides: 6 }), { c: '#4a1f2c', ...J0 }))],
      ['head', part(ball(0.1, 12), { p: [0, 0.76, 1.8], s: [1.2, 0.75, 0.7], c: '#ff6f91', ...J0 }), mir((s) => [grin(0.65, 1.8, 0.09, { x: s * 0.09, r: 0.016, drop: 0.7 }), cheek(s * 0.44, 0.72, 1.6, 0.1, '#ff9a8a'), ...[0, 1].map((i) => part(tube([[s * 0.3, 0.62 + i * 0.07, 1.74], [s * 0.62, 0.6 + i * 0.14, 1.72]], 0.011, { seg: 3, sides: 4 }), { c: '#fffaf0', ...J0 }))])]],
  });
}

/* ---------- hippo, made to sit in the river (water line about y = .55) ---------- */
export function hippo() {
  const A = '#a864d0', A2 = '#dba6f2', K = '#ff9cc0';
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 0.5, 0], head: ['body', 0, 0.9, 0.9], jaw: ['head', 0, 0.62, 1.05], earL: ['head', -0.42, 1.62, 1.0], earR: ['head', 0.42, 1.62, 1.0], eyeL: ['head', -0.3, 1.42, 1.32], eyeR: ['head', 0.3, 1.42, 1.32] }, res: 0.09, k: 0.18, floor: -0.35,
    clay: [{ e: [0, 0.35, -0.3], r: [1.05, 0.82, 1.35], c: A, top: A2, b: 'body' }, { e: [0, 1.02, 1.0], r: [0.62, 0.56, 0.52], c: A, top: A2, b: 'head', k: 0.15 }, { e: [0, 0.92, 1.62], r: [0.68, 0.36, 0.5], c: A, top: '#efc2ff', b: 'head', k: 0.14 }, { e: [0, 0.5, 1.5], r: [0.6, 0.2, 0.5], c: K, top: '#ffc3d8', b: 'jaw', k: 0.03 },
      ...mir((s) => [{ e: [s * 0.3, 1.4, 1.2], r: [0.21, 0.22, 0.2], c: A2, b: 'head', k: 0.08 }, { e: [s * 0.27, 1.24, 1.92], r: [0.17, 0.12, 0.14], c: '#efc2ff', b: 'head', k: 0.07 }, { e: [s * 0.48, 1.62, 0.98], r: [0.13, 0.16, 0.07], rot: [0, 0, -s * 0.4], c: A, top: K, b: 'ear' + S2(s), k: 0.05 }])],
    parts: [['eyeL', eyeParts([-0.3, 1.43, 1.32], 0.15, { side: -1, iris: '#3a7fd0', turn: 0.3 })], ['eyeR', eyeParts([0.3, 1.43, 1.32], 0.15, { side: 1, iris: '#3a7fd0', turn: 0.3 })],
      ['head', mir((s) => [part(ball(0.05, 8), { p: [s * 0.27, 1.27, 2.045], c: '#7a3aa0', ...J0 }), cheek(s * 0.6, 0.98, 1.72, 0.12, '#ff7fae', 1.0)])], ['jaw', part(ball(1, 14), { p: [0, 0.62, 1.52], s: [0.5, 0.09, 0.42], c: '#d8436f', ...J0 }), mir((s) => part(rbox(0.13, 0.2, 0.11, 0.045, 3), { p: [s * 0.33, 0.74, 1.84], c: '#ffffff', ...J0 }))],
      ['head', flowerParts([0.33, 1.62, 1.12], 0.32, '#ff4f97', [-0.5, 0.3, -0.4])]],
  });
}
/** five round petals and a golden middle, facing +Z */
export function flowerParts(p, s, c, r = [0, 0, 0], c2 = '#ffd23f') { const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(s, s, s)); return [...Array(5)].map((_, i) => part(petal(1, 0.86, { seg: 3, curl: 0.18, cup: 0.25, thick: 0.1, width: (u) => Math.sin(Math.PI * (0.1 + 0.8 * Math.pow(u, 0.75))) }), { c, top: '#ffd0e4', ...J0 }).applyMatrix4(new THREE.Matrix4().makeRotationZ(i * TAU / 5))).concat(part(ball(0.24, 8), { p: [0, 0, 0.12], c: c2, top: '#fff0a0', ...J0 })).map((g) => g.applyMatrix4(m)); }

/* ---------- toucan ---------- */
export function toucan(tint = ['#2a2478', '#5a4fd0']) {
  const [A, A2] = tint;
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 0.5, 0], head: ['body', 0, 0.95, 0.1], beak: ['head', 0, 0.98, 0.35], eyeL: ['head', -0.2, 1.12, 0.28], eyeR: ['head', 0.2, 1.12, 0.28], wingL: ['body', -0.3, 0.75, 0], wingR: ['body', 0.3, 0.75, 0], tail: ['body', 0, 0.35, -0.3] }, res: 0.062, k: 0.1,
    clay: [{ e: [0, 0.55, 0], r: [0.34, 0.42, 0.32], c: A, top: A2, b: 'body' }, { e: [0, 1.02, 0.08], r: [0.31, 0.29, 0.29], c: A, top: A2, b: 'head' }, { e: [0, 0.74, 0.18], r: [0.24, 0.26, 0.2], c: '#fff6da', top: '#ffffff', b: 'body', k: 0.04 }, ...mir((s) => ({ e: [s * 0.17, 1.08, 0.2], r: [0.15, 0.15, 0.12], c: '#3fd8e0', b: 'head', k: 0.03 })),
      { a: [0, 1.08, 0.3], z: [0, 1.06, 0.78], r: [0.17, 0.15], c: '#ff9a1f', top: '#ffd84f', b: 'head', k: 0.03 }, { a: [0, 1.06, 0.78], z: [0, 0.93, 1.1], r: [0.15, 0.07], c: '#ff3d7f', top: '#ff7a4d', b: 'head', k: 0.04 }, { a: [0, 0.94, 0.3], z: [0, 0.9, 0.88], r: [0.1, 0.05], c: '#12b5a6', b: 'beak', k: 0.02 },
      { a: [0, 0.35, -0.2], z: [0, 0.05, -0.62], r: [0.14, 0.11], c: A, b: 'tail', k: 0.08 }, { e: [0, 0.02, -0.66], r: [0.15, 0.07, 0.14], c: '#ff3d7f', b: 'tail', k: 0.04 }],
    parts: [['eyeL', eyeParts([-0.2, 1.12, 0.27], 0.095, { side: -1, iris: '#1c1640', turn: 0.55 })], ['eyeR', eyeParts([0.2, 1.12, 0.27], 0.095, { side: 1, iris: '#1c1640', turn: 0.55 })],
      ['wingL', part(petal(0.95, 0.5, { seg: 5, thick: 0.16, curl: 0.0 }), { p: [-0.28, 0.78, 0], r: [0.35, 0, Math.PI - 0.5], c: A, top: '#ff3d7f', ...J0 })], ['wingR', part(petal(0.95, 0.5, { seg: 5, thick: 0.16, curl: 0.0 }), { p: [0.28, 0.78, 0], r: [0.35, 0, Math.PI + 0.5], c: A, top: '#ff3d7f', ...J0 })],
      ['body', mir((s) => part(tube([[s * 0.12, 0.2, 0.05], [s * 0.13, 0.03, 0.08], [s * 0.13, 0.02, 0.22]], 0.04, { seg: 6, sides: 6 }), { c: '#ff9a1f', ...J0 }))]],
  });
}

/* ---------- chameleon lying along a branch (branch top at y = 0) ---------- */
export function chameleon() {
  const G = '#16b59a', G2 = '#9df07a';
  const paint = (x, y, z, c, nx, ny) => (z < 0.72 && y > 0.1 ? c.lerp(col('#ffd23f'), 0.85 * smooth(0.2, 0.7, Math.sin(z * 9 + y * 3)) * smooth(0.1, 0.25, y)).lerp(col('#ff4f97'), 0.85 * smooth(0.45, 0.8, Math.sin(z * 9 + y * 3 + 2.6)) * smooth(0.1, 0.25, y)) : c);
  const coil = [...Array(13)].map((_, i) => { const a = i * 0.72 - 1.4, r = 0.42 * (1 - i / 16); return [0, 0.06 + Math.cos(a) * r - 0.1, -1.35 - Math.sin(a) * r]; });
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 0.4, 0], head: ['body', 0, 0.55, 0.75], eyeL: ['head', -0.27, 0.78, 1.05], eyeR: ['head', 0.27, 0.78, 1.05], tongue: ['head', 0, 0.5, 1.5], tail: ['body', 0, 0.3, -0.85] }, res: 0.065, k: 0.1, paint, mat: toy({ tag: 'cham' }),
    clay: [{ e: [0, 0.45, 0], r: [0.3, 0.42, 0.75], c: G, top: G2, b: 'body' }, { e: [0, 0.65, 0.95], r: [0.33, 0.32, 0.38], c: G, top: G2, b: 'head' }, { e: [0, 0.58, 1.3], r: [0.24, 0.2, 0.25], c: G, top: G2, b: 'head' }, { e: [0, 1.0, 0.72], r: [0.1, 0.28, 0.27], rot: [-0.5, 0, 0], c: G2, top: '#ff7ab0', b: 'head' }, { a: [0, 0.3, -0.6], z: [0, 0.2, -1.0], r: [0.2, 0.12], c: G, top: G2, b: 'tail' },
      ...mir((s) => [{ e: [s * 0.27, 0.78, 1.05], r: 0.19, c: G2, top: '#ffe071', b: 'eye' + S2(s), k: 0.02 }, ...[0.45, -0.4].flatMap((z) => [{ a: [s * 0.24, 0.32, z], z: [s * 0.4, 0.12, z + 0.1], r: [0.09, 0.075], c: G, b: 'body', k: 0.06 }, { e: [s * 0.3, -0.02, z + 0.14], r: [0.11, 0.09, 0.11], c: G2, b: 'body', k: 0.05 }])])],
    parts: [['tail', part(tube(coil, (t) => 0.115 * (1 - t * 0.65), { seg: 30, sides: 8 }), { c: G, top: G2, ...J0 })], ...mir((s) => [['eye' + S2(s), part(ball(0.095, 12), { p: [s * 0.4, 0.79, 1.13], s: [0.6, 1, 1], r: [0, s * -0.6, 0], c: '#160f22', ...J0 }), part(ball(0.03, 7), { p: [s * 0.445, 0.83, 1.17], c: '#ffffff', ...J0 })]]), ['head', mir((s) => cheek(s * 0.26, 0.55, 1.25, 0.075, '#ff8fa8', 1.0)), grin(0.56, 1.52, 0.17, { r: 0.018, back: 0.6 })]],
  });
}

/* ---------- toy-like snapping plant: big pink lips, rounded teeth, freckles ---------- */
export function snapper() {
  const P = '#ff2f86', P2 = '#ff86bd', G = '#1f9f4a', G2 = '#9fe84f';
  const teeth = (y, z0, s) => [...Array(7)].map((_, i) => { const a = (i - 3) * 0.42; return part(new THREE.CapsuleGeometry(0.055, 0.07, 4, 8), { p: [Math.sin(a) * 0.62, y, z0 + Math.cos(a) * 0.62], c: '#ffffff', ...J0 }); });
  const half = (up) => { const g = new THREE.SphereGeometry(0.72, 26, 9, 0, TAU, 0, Math.PI / 2); if (!up) g.rotateX(Math.PI); return g; };
  return critter({
    bones: { root: [null, 0, 0, 0], stem: ['root', 0, 0.1, 0], neck: ['stem', 0.1, 0.9, -0.15], head: ['neck', 0, 1.6, 0], jaw: ['head', 0, 1.62, -0.35], eyeL: ['head', -0.25, 2.42, 0.4], eyeR: ['head', 0.25, 2.42, 0.4] },
    parts: [['stem', part(tube([[0, 0, 0], [0.12, 0.45, -0.12], [0.1, 0.95, -0.16]], 0.12, { seg: 8, sides: 9 }), { c: G, top: G2 }), [...Array(6)].map((_, i) => part(petal(1.0, 0.55, { seg: 5, curl: 0.35, thick: 0.1 }), { r: [1.0 + (i % 2) * 0.25, 0, 0], yaw: i * TAU / 6 + 0.3, c: G, top: G2 }))], ['neck', part(tube([[0.1, 0.9, -0.16], [0.06, 1.3, -0.15], [0, 1.6, 0]], 0.115, { seg: 8, sides: 9 }), { c: G, top: G2 })],
      ['head', part(half(true), { p: [0, 1.72, 0.3], s: [1, 1, 1.05], c: P, top: P2, ...J0 }), [[0.9, 0.35, 0.5], [-0.8, 0.4, 0.75], [0.2, 0.45, 1], [-1, 0.5, -0.1], [1, 0.6, -0.2], [0.5, 0.5, -0.9], [-0.5, 0.45, -0.9], [0, 0.9, -0.4], [-0.25, 0.35, 1]].map(([x, y, z], i) => { const v = new THREE.Vector3(x, y, z).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v)); return part(ball(0.085 + 0.03 * (i % 3), 10), { p: [v.x * 0.715, 1.72 + v.y * 0.715, 0.3 + v.z * 0.75], r: [e.x, e.y, e.z], s: [1, 1, 0.3], c: '#ffe066', ...J0 }); }), part(ring(0.68, 0.12, 30, 10), { p: [0, 1.72, 0.3], r: [Math.PI / 2, 0, 0], s: [1, 1.05, 1], c: '#ffb21f', top: '#ffe58a', ...J0 }), part(new THREE.CircleGeometry(0.66, 24), { p: [0, 1.7, 0.3], r: [Math.PI / 2, 0, 0], c: '#a8124f', ...J0 }), teeth(1.63, 0.3)],
      ['jaw', part(half(false), { p: [0, 1.6, 0.3], s: [0.98, 0.72, 1.04], c: P, top: P2, ...J0 }), part(ring(0.67, 0.12, 30, 10), { p: [0, 1.6, 0.3], r: [Math.PI / 2, 0, 0], s: [1, 1.05, 1], c: '#ffb21f', top: '#ffe58a', ...J0 }), part(new THREE.CircleGeometry(0.66, 24), { p: [0, 1.6, 0.3], r: [-Math.PI / 2, 0, 0], c: '#a8124f', ...J0 }), part(ball(1, 14), { p: [0, 1.64, 0.45], s: [0.34, 0.09, 0.42], c: '#ff8fb0', ...J0 }), teeth(1.7, 0.3).filter((_, i) => i % 2)],
      ['eyeL', part(ball(0.215, 12), { p: [-0.25, 2.42, 0.38], c: P2, ...J0 }), eyeParts([-0.25, 2.44, 0.47], 0.185, { side: -1, iris: '#1f8f3a', turn: 0.12 })], ['eyeR', part(ball(0.215, 12), { p: [0.25, 2.42, 0.38], c: P2, ...J0 }), eyeParts([0.25, 2.44, 0.47], 0.185, { side: 1, iris: '#1f8f3a', turn: 0.12 })]],
  });
}

/* ---------- the grumpy boulder: a rolling shell and a face that always looks where it is going ---------- */
export function boulderShell(R = 1) {
  const g = blob(R, { detail: 14, lumps: 0.13, freq: 2.2, seed: 5 }), p = g.attributes.position;
  return part(g, { c: (x, y, z) => { const q = noise3(x * 2.4 / R + 4, y * 2.4 / R, z * 2.4 / R), cr = Math.abs(noise3(x * 1.9 / R + 9, y * 1.9 / R + 2, z * 1.9 / R)); if (cr < 0.045) return '#8a4f46'; if (q > 0.32) return q > 0.42 ? '#8fdc52' : '#3fae55'; return new THREE.Color('#d98a5a').lerp(new THREE.Color('#f7c58a'), clamp(0.5 + q * 1.2)); }, jitter: 0.08 });
}
/** face for a ball of radius 1, on +Z */
export function boulderFace() {
  const R = 1.08, on = (x, y, k = 1) => Math.sqrt(Math.max(0, R * R - x * x - y * y)) * k, S = '#f0b27a', S2c = '#ffd3a0';
  return critter({
    bones: { root: [null, 0, 0, 0], browL: ['root', -0.33, 0.42, on(0.33, 0.42)], browR: ['root', 0.33, 0.42, on(0.33, 0.42)], eyeL: ['root', -0.29, 0.14, on(0.29, 0.14)], eyeR: ['root', 0.29, 0.14, on(0.29, 0.14)], frown: ['root', 0, -0.42, 0.98], smile: ['root', 0, -0.36, 0.98], nose: ['root', 0, -0.06, 1.1] },
    parts: [['eyeL', eyeParts([-0.29, 0.14, on(0.29, 0.14, 0.95)], 0.225, { side: -1, iris: '#1fa0a8', turn: 0.24 })], ['eyeR', eyeParts([0.29, 0.14, on(0.29, 0.14, 0.95)], 0.225, { side: 1, iris: '#1fa0a8', turn: 0.24 })],
      ...mir((s) => [['brow' + S2(s), part(rbox(0.5, 0.17, 0.2, 0.08, 3), { p: [s * 0.32, 0.45, on(0.32, 0.45)], r: [-0.3, s * 0.28, 0], c: '#2f9a4a', top: '#a4e552', ...J0 }), [0, 1, 2].map((i) => part(petal(0.24, 0.14, { seg: 2 }), { p: [s * (0.16 + i * 0.15), 0.5, on(0.3, 0.5)], r: [-0.4, 0, s * (0.5 - i * 0.5)], c: '#3fae55', top: '#c2f070', ...J0 }))]]),
      ['nose', part(ball(0.19, 14), { p: [0, -0.08, 1.1], s: [1.25, 0.95, 0.9], c: S, top: S2c, ...J0 })],
      ['root', mir((s) => cheek(s * 0.62, -0.18, on(0.62, 0.18, 0.99), 0.15, '#ff7f6a', 0.7))],
      ['frown', part(tube([[-0.34, -0.56, on(0.34, 0.56)], [-0.2, -0.42, on(0.2, 0.42, 1.03)], [0, -0.38, on(0, 0.38, 1.05)], [0.2, -0.42, on(0.2, 0.42, 1.03)], [0.34, -0.56, on(0.34, 0.56)]], 0.05, { seg: 14, sides: 8 }), { c: '#6d2a34', ...J0 }), part(rbox(0.14, 0.13, 0.07, 0.03, 2), { p: [0.14, -0.49, on(0.14, 0.49, 1.0)], r: [0.4, 0, 0], c: '#ffffff', ...J0 })],
      ['smile', laugh([0, -0.4, 0.97], 0.36, 0.23, 0.55)]],
  });
}
