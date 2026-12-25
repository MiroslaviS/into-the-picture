// Sky Islands: things that stand on, hang under or fly between the islands.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, rng, part, paint, ball, blob, tube, lathe, rbox as rboxK, puffy, cyl, cloudGeo } from '../../kit.js';
import { join, C, yawPitch, bead } from './util.js';
import { star, heart, unicornParts } from './chars.js';

const rbox = (w, h, d, r = 0.1) => rboxK(w, h, d, r, 1);
const mix = (a, b, t) => C(a).lerp(C(b), t);
/** lathe whose segments alternate colours (crisp tent stripes) */
export function striped(profile, n, cols, { steps = 8, per = 3, scallop = 0 } = {}) {
  const pts = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(steps).map((v) => (v.x = Math.max(0, v.x), v));
  return join(Array.from({ length: n }, (_, i) => part(new THREE.LatheGeometry(pts, per, i / n * TAU, TAU / n), { c: mix(cols[i % cols.length], '#5a2a6a', 0.12), top: cols[i % cols.length] })));
}
/* ---------- plants ---------- */
const trunk = (h, r, c = '#8a5240', c2 = '#c58a5c', d = 4) => part(tube([[0, -0.2, 0], [0.08 * h, h * 0.5, 0.03], [0, h, 0]], (t) => r * (1.25 - 0.55 * t), { seg: d > 2 ? 4 : 2, sides: d > 2 ? 7 : 5 }), { c, top: c2 });
const fol = (list, a, b, d = 4) => list.map(([x, y, z, s, k = 1], i) => part(blob(s, { detail: i ? Math.max(1, d - 2) : d, seed: i * 3 + 2, lumps: 0.15, freq: 2.2, squash: k }), { p: [x, y, z], c: a, top: b, jitter: 0.08 }));
export const treeRound = (d = 4) => join(trunk(1.8, 0.2, undefined, undefined, d), fol([[0, 2.6, 0, 1.05], [0.75, 2.15, 0.25, 0.7], [-0.7, 2.25, 0.1, 0.72], [0.1, 2.2, -0.7, 0.7]], '#1f9068', '#b9ec6c', d), Array.from({ length: 9 }, (_, i) => part(bead(0.14), { p: [Math.cos(i * 2.4) * (0.75 + 0.25 * (i % 2)), 2.2 + (i % 4) * 0.28, Math.sin(i * 2.4) * 0.95 + 0.1], c: '#ff5f6d' })));
export const treeBlossom = (d = 4) => join(trunk(1.7, 0.19, '#7a4560', '#b57a86', d), part(tube([[0, 1.2, 0], [0.45, 1.6, 0.1], [0.8, 2.0, 0.1]], 0.09, { seg: 6, sides: 6 }), { c: '#b57a86' }), fol([[0, 2.55, 0, 0.95], [0.85, 2.15, 0.15, 0.68], [-0.75, 2.2, 0.2, 0.7], [0.1, 2.1, 0.65, 0.6]], '#e8508f', '#ffd3df', d));
export const treeSwirl = (d = 4) => join(trunk(1.0, 0.2, undefined, undefined, d), [0, 1, 2, 3].map((i) => part(blob(1.05 - i * 0.23, { detail: d - 1, seed: i, lumps: 0.1, freq: 3, squash: 0.62 }), { p: [0.05 * (i % 2 ? 1 : -1), 1.35 + i * 0.68, 0], r: [0, i, 0.08 * (i % 2 ? 1 : -1)], c: '#137c79', top: '#74dc9c' })), part(ball(0.13, 8), { p: [0.02, 4.0, 0], c: '#ffd84f' }));
export const tuft = () => join([[0, 0, 0.5, 0], [0.12, 0.35, 0.38, 1.2], [-0.12, -0.38, 0.4, 2.5], [0.03, 0.25, 0.32, 4], [-0.05, -0.2, 0.34, 5.2]].map(([x, tilt, h, a]) => part(new THREE.ConeGeometry(0.06, h, 4, 1, true), { p: [x + Math.sin(a) * 0.05, h * 0.45, Math.cos(a) * 0.08], r: [0, a, -tilt], c: '#2fa567', top: '#c7f07a' })));
export const daisy = () => join(part(new THREE.CylinderGeometry(0.025, 0.032, 0.5, 4, 1, true), { p: [0, 0.25, 0.01], c: '#58c06a' }), Array.from({ length: 6 }, (_, i) => part(bead(0.15), { p: [Math.cos(i * TAU / 6) * 0.17, 0.5, 0.05 + Math.sin(i * TAU / 6) * 0.17], r: [0.25, -i * TAU / 6, 0], s: [1.15, 0.4, 0.85], c: '#ffffff' })), part(ball(0.1, 6), { p: [0, 0.54, 0.06], s: [1, 0.7, 1], c: '#ffc52e' }));
export const mushroom = () => join(part(lathe([[0.16, 0], [0.12, 0.2], [0.13, 0.42]], { seg: 10, steps: 5 }), { c: '#ffe8d2' }), part(lathe([[0, 0.3], [0.4, 0.34], [0.38, 0.5], [0, 0.72]], { seg: 14, steps: 10 }), { c: '#e23f5f', top: '#ff7a6a' }), [[0.2, 0.6, 0.16], [-0.18, 0.62, 0.14], [0.02, 0.7, -0.08], [0, 0.5, 0.35]].map((p) => part(ball(0.065, 6), { p, c: '#fff' })));

/* ---------- small buildings ---------- */
export function cottage(roof = ['#e8415f', '#ff8a70'], wall = ['#ffd9b8', '#fff4e2'], k = 1) {
  return join(part(lathe([[1.0, 0], [1.08, 0.5], [0.98, 1.25], [0.9, 1.5]], { seg: 18, steps: 5 }), { c: wall[0], top: wall[1] }), part(lathe([[1.5, 1.2], [1.42, 1.38], [0.85, 2.05], [0.35, 2.9], [0, 3.35]], { seg: 18, steps: 9 }), { c: roof[0], top: roof[1] }), part(ball(0.13, 8), { p: [0, 3.36, 0], c: '#ffd84f' }),
    part(rbox(0.52, 0.86, 0.16, 0.14), { p: [0, 0.45, 1.02], c: '#7a4a8f', top: '#a66fc0' }), part(ball(0.05, 6), { p: [0.15, 0.45, 1.13], c: '#ffd84f' }), [-0.95, 0.95].map((a) => [part(ball(0.21, 9), { p: [Math.sin(a) * 1.03, 0.85, Math.cos(a) * 1.03], r: [0, a, 0], s: [1, 1, 0.35], c: '#fff' }), part(ball(0.16, 9), { p: [Math.sin(a) * 1.08, 0.85, Math.cos(a) * 1.08], r: [0, a, 0], s: [1, 1, 0.35], c: '#ffc23a', top: '#ffe58a' })]),
    part(rbox(0.26, 0.8, 0.26, 0.05), { p: [0.62 * k, 2.35, -0.25], c: '#c0607a', top: '#f09a9a' }));
}
export function lighthouse() {
  const P = [], prof = (y) => 2.0 - 0.085 * y - 0.25 * Math.sin(y / 11 * Math.PI), H = 10.5;
  for (let i = 0; i < 6; i++) { const y0 = i * H / 6, y1 = (i + 1) * H / 6; P.push(part(lathe([[prof(y0), y0], [prof((y0 + y1) / 2) + 0.03, (y0 + y1) / 2], [prof(y1), y1]], { seg: 28, steps: 6 }), { c: i % 2 ? '#ffe9da' : '#e8405c', top: i % 2 ? '#ffffff' : '#ff6b6b' })); }
  P.push(part(lathe([[2.5, -0.4], [2.55, 0.2], [2.1, 0.55], [1.9, 0.6]], { seg: 26, steps: 8 }), { c: '#c78a9a', top: '#ffdcc8' }));
  P.push(part(lathe([[1.0, H - 0.2], [1.75, H + 0.1], [1.8, H + 0.35], [0, H + 0.36]], { seg: 28, steps: 8, sharp: true }), { c: '#2f8f9f', top: '#6fe0d0' }), part(new THREE.TorusGeometry(1.7, 0.06, 6, 30), { p: [0, H + 0.95, 0], r: [Math.PI / 2, 0, 0], c: '#ffd84f' }));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.push(part(cyl(0.04, 0.04, 0.65, 5), { p: [Math.cos(a) * 1.7, H + 0.65, Math.sin(a) * 1.7], c: '#ffd84f' })); if (i % 3 === 0) P.push(part(cyl(0.07, 0.07, 1.6, 6), { p: [Math.cos(a) * 0.95, H + 1.1, Math.sin(a) * 0.95], c: '#fff' })); }
  P.push(part(lathe([[1.55, H + 1.85], [1.45, H + 2.05], [0.8, H + 2.75], [0.25, H + 3.5], [0, H + 3.75]], { seg: 24, steps: 14 }), { c: '#e8405c', top: '#ff8a70' }), part(star(0.45, 0.5), { p: [0, H + 4.15, 0], c: '#ffb52e', top: '#ffe98a' }));
  for (const [y, a] of [[2.6, 0.3], [5.4, -0.35], [8.2, 0.15]]) P.push(part(ball(0.42, 14), { p: [Math.sin(a) * prof(y), y, Math.cos(a) * prof(y)], r: [0, a, 0], s: [0.85, 1.1, 0.35], c: '#fff' }), part(ball(0.32, 14), { p: [Math.sin(a) * (prof(y) + 0.06), y, Math.cos(a) * (prof(y) + 0.06)], r: [0, a, 0], s: [0.85, 1.1, 0.35], c: '#ffb93a', top: '#ffe58a' }));
  P.push(part(rbox(0.95, 1.5, 0.3, 0.3), { p: [0, 1.1, 1.98], c: '#2f6f9f', top: '#54b6d8' })); return join(P);
}
export function carousel() {
  const pole = '#ffc94f', cols = ['#ff6f91', '#fff3e0', '#4fc7e8', '#fff3e0'], still = [], turn = [];
  still.push(part(lathe([[5.7, -0.5], [5.75, 0.1], [5.55, 0.42], [5.2, 0.5], [0, 0.5]], { seg: 48, steps: 10, sharp: true }), { c: '#d8486f', top: '#ffb0a8' }));
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; still.push(part(ball(0.2, 9), { p: [Math.cos(a) * 5.66, 0.12, Math.sin(a) * 5.66], c: i % 2 ? '#ffe07a' : '#ffffff' })); }
  turn.push(striped([[5.15, 0.55], [2.6, 0.6], [0.01, 0.6]], 16, ['#ffd79a', '#fff2d8'], { steps: 3 }));
  turn.push(striped([[1.15, 0.6], [0.95, 1.6], [0.95, 4.2], [1.3, 5.3]], 12, ['#ffe9c8', '#ff9fb8'], { steps: 8 }));
  turn.push(striped([[5.75, 5.15], [5.6, 5.5], [3.6, 6.35], [1.5, 7.5], [0.35, 8.9], [0.01, 9.1]], 16, cols, { steps: 12 }));
  turn.push(striped([[0.01, 5.2], [5.6, 5.15]], 16, ['#ffc6d2', '#fff3e0'], { steps: 1 }));
  for (let i = 0; i < 32; i++) { const a = (i + 0.5) / 32 * TAU; turn.push(part(ball(0.56, 9), { p: [Math.cos(a) * 5.62, 5.08, Math.sin(a) * 5.62], r: [0, -a, 0], s: [0.22, 0.95, 1], c: cols[Math.floor(i / 2) % 4] }), part(bead(0.15), { p: [Math.cos(a) * 5.74, 4.72, Math.sin(a) * 5.74], c: '#ffd84f' })); }
  turn.push(part(new THREE.TorusGeometry(5.72, 0.13, 8, 64), { p: [0, 5.45, 0], r: [Math.PI / 2, 0, 0], c: '#ffc33f' }), part(ball(0.42, 14), { p: [0, 9.2, 0], c: '#ffb52e', top: '#ffe98a' }), part(star(0.75, 0.5), { p: [0, 10.2, 0], c: '#ffb52e', top: '#fff0a0' }));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; turn.push(part(cyl(0.075, 0.075, 4.7, 8), { p: [Math.cos(a) * 3.9, 2.9, Math.sin(a) * 3.9], c: pole })); turn.push(part(ball(0.36, 14), { p: [Math.cos(a + 0.2) * 1.0, 3.2, Math.sin(a + 0.2) * 1.0], r: [0, -a - 0.2 + Math.PI / 2, 0], s: [0.8, 1.3, 0.25], c: '#9fe6ff', top: '#fff' })); }
  const [b, h] = unicornParts(['#e6e0ee', '#ffffff'], ['#ff8fb5', '#ffd05e', '#7fdcff', '#b59cff'], true);
  const horse = join(b, h.map((q) => q.translate(0, 1.75, 0.85)), part(rbox(0.75, 0.14, 0.8, 0.07), { p: [0, 2.05, 0.05], c: '#8a5bd8', top: '#c79bff' }), part(cyl(0.06, 0.06, 0.01, 6), { c: pole }));
  horse.translate(0, -1.4, 0); return { still: join(still), turn: join(turn), horse };
}
/* ---------- flying things ---------- */
export function hotAir(cols, basket = '#c98a4f') {
  return join(striped([[0.55, 0], [1.6, 1.3], [2.35, 3.0], [2.1, 4.6], [1.0, 5.6], [0.01, 5.85]], 14, cols, { steps: 14, per: 3 }), part(new THREE.TorusGeometry(0.58, 0.09, 8, 20), { p: [0, 0.02, 0], r: [Math.PI / 2, 0, 0], c: '#ffd84f' }), part(ball(0.2, 10), { p: [0, 5.95, 0], c: '#ffd84f' }),
    part(lathe([[0, -2.1], [0.55, -2.1], [0.72, -1.4], [0.76, -1.25], [0.66, -1.25]], { seg: 16, steps: 8, sharp: true }), { c: '#a5683a', top: basket }), part(new THREE.TorusGeometry(0.73, 0.09, 8, 20), { p: [0, -1.28, 0], r: [Math.PI / 2, 0, 0], c: '#ffb0a0' }),
    [0, 1, 2, 3].map((i) => part(tube([[Math.cos(i * TAU / 4 + 0.8) * 0.7, -1.28, Math.sin(i * TAU / 4 + 0.8) * 0.7], [Math.cos(i * TAU / 4 + 0.8) * 0.56, 0.02, Math.sin(i * TAU / 4 + 0.8) * 0.56]], 0.03, { seg: 3, sides: 5 }), { c: '#fff0d8' })), Array.from({ length: 8 }, (_, i) => part(bead(0.2), { p: [Math.cos(i * TAU / 8) * 0.78, -1.62, Math.sin(i * TAU / 8) * 0.78], s: [1, 1.2, 1], c: ['#ff6f91', '#ffd84f', '#4fc7e8'][i % 3] })));
}
export function flyboat(hull = ['#c74f6a', '#ff9a86'], sail = ['#fff2df', '#ffcf6a']) {
  const H = new THREE.BufferGeometry().copy(ball(1, 26)); const p = H.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = z; y = Math.min(y, 0.12); y = y * 0.95 + 0.5 * t * t + (y > 0.05 ? 0 : 0); p.setXYZ(i, x * 1.05 * Math.sqrt(1 - 0.45 * t * t), y, z * 2.5); } H.computeVertexNormals();
  const P = [part(H, { c: hull[0], top: hull[1] }), part(ball(1, 20), { p: [0, 0.14, 0], s: [0.93, 0.06, 2.0], c: '#d99a5c' })];
  for (const s of [-1, 1]) { P.push(part(tube([[s * 0.15, 0.68, 2.45], [s * 0.78, 0.32, 1.5], [s * 1.05, 0.16, 0], [s * 0.78, 0.32, -1.5], [s * 0.15, 0.68, -2.45]], 0.09, { seg: 20, sides: 7 }), { c: '#ffd36a' })); P.push(part(puffy([[0, 0.25], [0.9, 0.55], [1.9, 0.3], [1.5, -0.05], [1.2, -0.05], [1.0, -0.35], [0.7, -0.25], [0.4, -0.45], [0, -0.25]], { depth: 0.08, bevel: 0.06 }), { p: [s * 0.95, -0.1, -0.2], r: [-1.1, s * -0.25, s * 0.3], s: [s, 1, 1], c: '#ffffff', top: '#ffe3ef' })); for (const z of [-1, 0, 1]) P.push(part(ball(0.14, 9), { p: [s * 0.98 * Math.sqrt(1 - 0.16 * z * z), -0.14 + 0.07 * z * z, z], s: [0.5, 1, 1], c: '#ffe07a' })); }
  P.push(part(cyl(0.07, 0.1, 4.0, 8), { p: [0, 2.0, 0.1], c: '#b5764a' }), part(deform2(puffy([[0, 0], [1.35, 0.15], [1.5, 1.5], [1.05, 2.9], [0, 3.1], [-1.05, 2.9], [-1.5, 1.5], [-1.35, 0.15]], { depth: 0.06, bevel: 0.05 }), (v) => { v.z += 0.7 * Math.cos(v.x * 0.9) * Math.sin(clamp(v.y / 3.1) * Math.PI); }), { p: [0, 0.75, 0.2], c: sail[1], top: sail[0] }), part(heart(0.5, { bevelSegments: 1 }), { p: [0, 2.2, 1.08], r: [0, 0, 0], c: hull[1] }));
  P.push(part(puffy([[0, 0.3], [0.9, 0.12], [0.55, 0], [0.9, -0.2], [0, -0.3]], { depth: 0.03, bevel: 0.03, round: false }), { p: [0.05, 4.0, 0.1], c: '#ff5f7e' })); return join(P);
}
function deform2(g, fn) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
export function airship() { // a cheerful fish balloon with a gondola, nose towards +Z
  const cols = ['#ff8a3d', '#ffd25e'], P = [], pts = [[0.01, 4.6], [1.2, 4.2], [2.15, 2.6], [2.4, 0.4], [1.9, -2.2], [0.8, -4.2], [0.35, -4.8], [0.01, -4.9]].reverse();
  P.push(part(striped(pts.map(([x, y]) => [x, y]), 14, cols, { steps: 20, per: 3 }), { r: [Math.PI / 2, 0, 0], c: '#ffffff' }));
  P.push(part(puffy([[0, 0], [-1.2, 1.9], [-0.35, 1.5], [0, 0.9], [0.35, 1.5], [1.2, 1.9]].map(([x, y]) => [y, x]), { depth: 0.15, bevel: 0.12 }), { p: [0, 0, -4.3], r: [0, Math.PI / 2, 0], c: '#e8405c', top: '#ff8a90' }), part(puffy([[-1.6, 0], [0.9, 0], [0.4, 0.7], [-0.9, 1.5], [-1.5, 1.1]], { depth: 0.12, bevel: 0.1 }), { p: [0, 2.2, 0], r: [0, -Math.PI / 2, 0], c: '#e8405c', top: '#ff8a90' }));
  for (const s of [-1, 1]) P.push(part(puffy([[0, 0.5], [1.3, 0.3], [1.7, -0.5], [0.8, -0.5], [0, -0.4]], { depth: 0.1, bevel: 0.09 }), { p: [s * 2.2, -0.3, 0.3], r: [-1.2, 0, s * -0.4], s: [s, 1, 1], c: '#e8405c', top: '#ff8a90' }), part(ball(0.6, 18), { p: [s * 1.55, 0.6, 3.0], r: [0, s * 0.8, 0], s: [1, 1.1, 0.5], c: '#fff' }), part(ball(0.36, 14), { p: [s * 1.68, 0.6, 3.25], r: [0, s * 0.8, 0], s: [1, 1.15, 0.5], c: '#2b2260' }), part(ball(0.13, 8), { p: [s * 1.72, 0.82, 3.5], c: '#fff' }), part(ball(0.4, 12), { p: [s * 1.5, -0.4, 3.35], r: [0, s * 0.7, 0], s: [1, 0.7, 0.35], c: '#ff6f7e' }));
  P.push(part(tube([[-0.75, -0.35, 4.05], [-0.4, -0.75, 4.25], [0, -0.85, 4.3], [0.4, -0.75, 4.25], [0.75, -0.35, 4.05]], 0.08, { seg: 14, sides: 6 }), { c: '#a8431f' }));
  P.push(part(rbox(1.5, 1.0, 3.0, 0.4), { p: [0, -3.1, 0], c: '#8a4fc0', top: '#c58cf0' }), part(rbox(1.62, 0.2, 3.1, 0.1), { p: [0, -2.65, 0], c: '#ffd36a' }), [-0.9, 0, 0.9].flatMap((z) => [-1, 1].map((s) => part(ball(0.27, 12), { p: [s * 0.74, -3.0, z], s: [0.3, 1, 1], c: '#ffe58a' }))), [-1, 1].flatMap((s) => [-1, 1].map((z) => part(cyl(0.05, 0.05, 0.9, 6), { p: [s * 0.55, -2.3, z * 1.2], c: '#fff0d8' }))));
  return join(P);
}
export const paperPlane = (c = '#ffffff') => { const g = new THREE.BufferGeometry(); const v = [[0, 0, 1.1], [-0.75, 0.12, -0.7], [-0.09, 0.05, -0.6], [0, -0.32, -0.55], [0.09, 0.05, -0.6], [0.75, 0.12, -0.7]]; const t = [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 5, 4]], P = [], K = []; for (const f of t) for (const flip of [0, 1]) { const q = flip ? [f[0], f[2], f[1]] : f; for (const i of q) { P.push(...v[i]); const s = f === t[1] || f === t[2] ? 0.78 : 1; const k = C(c).multiplyScalar(s); K.push(k.r, k.g, k.b); } } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g; };
export const kite = (a, b) => join(part(puffy([[0, 1.1], [0.8, 0.2], [0, -1.2], [-0.8, 0.2]], { depth: 0.04, bevel: 0.05, round: false }), { c: a, top: b }), part(rbox(1.5, 0.08, 0.12, 0.03), { p: [0, 0.2, 0.06], c: '#fff3e0' }), part(rbox(0.08, 2.1, 0.12, 0.03), { p: [0, -0.05, 0.06], c: '#fff3e0' }), part(tube([[0, -1.2, 0], [0.35, -1.9, 0], [-0.25, -2.6, 0], [0.3, -3.3, 0], [0, -4, 0]], 0.03, { seg: 18, sides: 5 }), { c: '#fff3e0' }), [1.8, 2.5, 3.2, 3.9].map((y, i) => [-1, 1].map((s) => part(new THREE.ConeGeometry(0.15, 0.32, 6), { p: [(i % 2 ? -0.22 : 0.3) + s * 0.17, -y, 0], r: [0, 0, s * Math.PI / 2], c: i % 2 ? a : '#ffd84f' }))));
/* ---------- rainbow arches ---------- */
export const RAIN = ['#ff4d6a', '#ff8f33', '#ffd93b', '#57d76a', '#37b9f1', '#5a78f0', '#a865f2'];
/** ribbed toy rainbow in the XY plane, attribute `prog` 0..1 from left foot to right foot */
export function rainbowGeo(R = 22, w = 1.3, seg = 90, a0 = -0.16) {
  const L = []; let prog = [];
  RAIN.forEach((c, i) => { const r = R - i * w * 0.93, g = new THREE.TorusGeometry(r, w * 0.56, 10, seg, Math.PI - a0 * 2); g.rotateZ(a0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const ang = Math.atan2(p.getY(k), p.getX(k)); let q = ang < -Math.PI / 2 ? ang + TAU : ang; prog.push(1 - (q - a0) / (Math.PI - a0 * 2)); p.setZ(k, p.getZ(k) * 1.5); } g.computeVertexNormals(); const base = C(c); paint(g, (x, y, z) => base, null, { jitter: 0.03 }); L.push(g); });
  const g = join(L); g.setAttribute('prog', new THREE.Float32BufferAttribute(prog, 1)); return g;
}
/* ---------- castle ---------- */
const roofG = (r, h) => lathe([[r * 1.32, 0], [r * 1.24, h * 0.05], [r * 0.82, h * 0.27], [r * 0.4, h * 0.62], [r * 0.1, h * 0.94], [0, h]], { seg: 24, steps: 12 });
export function castle() {
  const P = [], glowP = [], flags = [], spin = [];
  const wA = '#e8a9bd', wB = '#fff3e4', gold = '#ffc53d', gold2 = '#fff0a0', roofs = [['#3a4fd0', '#6fb4ff'], ['#e0427a', '#ff9ab0'], ['#1f9fa8', '#7fecd0'], ['#7a48d0', '#c49bff']];
  const win = (x, y, z, a, s = 1) => { const p = [x, y, z], r = [0, a, 0]; P.push(part(rbox(0.72 * s, 1.15 * s, 0.22, 0.1), { p, r, c: '#fff', top: '#fff8ea' })); const q = [x + Math.sin(a) * 0.09, y - 0.02, z + Math.cos(a) * 0.09]; glowP.push(part(rbox(0.46 * s, 0.86 * s, 0.14, 0.07), { p: q, r, c: '#ff9a3a', top: '#ffd76a' })); P.push(part(rbox(0.95 * s, 0.14 * s, 0.4 * s, 0.05), { p: [x, y - 0.64 * s, z], r, c: gold })); };
  const tower = (x, z, r, h, rh, k, o = {}) => { const y0 = o.y ?? 0;
    P.push(part(lathe([[r * 1.12, 0], [r * 1.02, h * 0.12], [r * 0.95, h * 0.5], [r, h * 0.9], [r * 1.18, h], [r * 1.2, h + 0.35], [0, h + 0.36]], { seg: 24, steps: 12 }), { p: [x, y0, z], c: wA, top: wB }));
    if (y0 === 0) P.push(part(lathe([[r * 1.3, 0], [r * 1.32, 0.35], [r * 1.12, 0.6]], { seg: 24, steps: 6 }), { p: [x, y0, z], c: '#b9779f', top: '#eab0bb' }));
    P.push(part(new THREE.TorusGeometry(r * 1.2, 0.14, 6, 22), { p: [x, y0 + h + 0.1, z], r: [Math.PI / 2, 0, 0], c: gold, top: gold2 })); const n = Math.round(r * 6); for (let i = 0; i < n; i++) { const a = i / n * TAU; P.push(part(new THREE.BoxGeometry(0.36, 0.42, 0.28), { p: [x + Math.sin(a) * r * 1.17, y0 + h + 0.5, z + Math.cos(a) * r * 1.17], r: [0, a, 0], c: '#fff3e4' })); }
    P.push(part(lathe([[r * 0.92, h], [r * 0.92, h + 0.9]], { seg: 22, steps: 2, sharp: true }), { p: [x, y0, z], c: wB })); const ry = y0 + h + 0.85;
    if (o.candy) spin.push({ x, y: ry, z, r, rh }); else { P.push(part(roofG(r, rh), { p: [x, ry, z], c: roofs[k][0], top: roofs[k][1] }), part(new THREE.TorusGeometry(r * 1.27, 0.12, 6, 22), { p: [x, ry + 0.05, z], r: [Math.PI / 2, 0, 0], c: gold })); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + k, t = 0.16 + (j % 3) * 0.12, rr = r * lerp(1.2, 0.36, Math.pow(t / 0.62, 0.7)); P.push(part(star(0.2 * Math.sqrt(r), 0.5, { bevelSegments: 1, curveSegments: 10, round: false }), { p: [x + Math.sin(a) * rr, ry + rh * t, z + Math.cos(a) * rr], r: yawPitch(a, -0.5), c: gold2 })); } }
    P.push(part(ball(0.2, 10), { p: [x, ry + rh, z], c: gold, top: gold2 }), part(cyl(0.045, 0.045, 1.6, 6), { p: [x, ry + rh + 0.8, z], c: gold })); if (!o.star) flags.push({ p: [x, ry + rh + 1.25, z], c: ['#ff5f7e', '#ffd23f', '#4fc7e8', '#ff8a3d'][k], s: 0.8 + r * 0.18 });
    for (const [wy, wa] of o.w ?? []) win(x + Math.sin(wa) * r * 0.97, y0 + wy, z + Math.cos(wa) * r * 0.97, wa, o.ws ?? 1); };
  // terrace
  P.push(part(lathe([[14.4, -0.8], [14.2, 0.5], [13.7, 0.95], [13.3, 1.0], [0, 1.0]], { seg: 60, steps: 10, sharp: true }), { p: [0, -1.0, -3.6], s: [1, 1, 0.72], c: '#c98aa8', top: '#ffe6cf' }));
  // keep and towers
  tower(0, -5, 4.0, 10.5, 1, 0, { star: true, w: [[3.4, -0.55], [3.4, 0.55], [8.6, -0.75], [8.6, 0.75]], ws: 1.35, candy: 'none' }); spin.pop();
  tower(0, -5, 2.5, 5.4, 8.0, 0, { y: 11.2, star: true, w: [[3.2, 0], [3.2, -0.9], [3.2, 0.9]], ws: 1.15 });
  tower(-5.9, -4.2, 1.9, 11.4, 5.8, 1, { w: [[4.6, 0.1], [8.6, -0.1]] }); tower(5.9, -4.4, 2.0, 13.2, 6.2, 2, { w: [[5.0, -0.1], [9.6, 0.1]] });
  tower(-10.2, -2.6, 1.7, 7.0, 4.6, 3, { w: [[4.4, 0.2]], candy: 1 }); tower(10.3, -2.9, 1.75, 8.2, 4.8, 1, { w: [[5.2, -0.2]], candy: 1 });
  tower(-3.0, 1.5, 1.25, 5.8, 3.8, 2, { w: [[3.9, 0]], ws: 0.8 }); tower(3.0, 1.5, 1.25, 5.8, 3.8, 3, { w: [[3.9, 0]], ws: 0.8 });
  tower(-2.9, -2.2, 0.85, 3.4, 3.2, 1, { y: 8.6, w: [[1.7, 0]], ws: 0.7 }); tower(3.0, -2.2, 0.85, 4.4, 3.4, 3, { y: 8.6, w: [[2.2, 0]], ws: 0.7 });
  for (const s of [-1, 1]) P.push(part(lathe([[0, 0], [0.5, 0.7], [0.95, 1.5]], { seg: 14, steps: 6 }), { p: [s * 2.95, 7.2, -2.2], c: wA, top: wB }));
  // walls
  const wall = (x0, z0, x1, z1, h) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; P.push(part(rbox(L, h, 1.1, 0.12), { p: [cx, h / 2, cz], r: [0, a, 0], c: wA, top: wB }), part(rbox(L, 0.25, 1.35, 0.1), { p: [cx, h, cz], r: [0, a, 0], c: gold })); const n = Math.floor(L / 0.85); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; P.push(part(new THREE.BoxGeometry(0.48, 0.55, 1.1), { p: [lerp(x0, x1, t), h + 0.32, lerp(z0, z1, t)], r: [0, a, 0], c: '#fff3e4' })); } };
  wall(-10.2, -2.2, -3.0, 1.4, 4.0); wall(3.0, 1.4, 10.3, -2.5, 4.0); wall(-3.0, 1.6, 3.0, 1.6, 5.0);
  // gate, heart window, balcony
  P.push(part(rbox(3.0, 3.6, 0.5, 0.2), { p: [0, 1.8, 2.2], c: '#fff0dc' }), part(ball(1.5, 24), { p: [0, 3.5, 2.2], s: [1, 1, 0.17], c: '#fff0dc' }), part(rbox(2.2, 3.2, 0.3, 0.1), { p: [0, 1.6, 2.42], c: '#8a3f7a', top: '#c060a0' }), part(ball(1.1, 22), { p: [0, 3.2, 2.42], s: [1, 1, 0.14], c: '#c060a0' }), part(rbox(0.07, 4.1, 0.1, 0.03), { p: [0, 2.05, 2.6], c: '#6a2f66' }), [-0.75, 0.75].map((x) => part(rbox(0.16, 3.0, 0.1, 0.04), { p: [x, 1.6, 2.58], c: gold })), [-0.28, 0.28].map((x) => part(ball(0.13, 9), { p: [x, 1.6, 2.64], c: gold })), part(heart(0.62), { p: [0, 5.2, 2.3], c: '#ff4f7e', top: '#ff9ab5' }));
  glowP.push(part(heart(0.85), { p: [0, 7.6, -0.98], c: '#ff8f3a', top: '#ffe07a' })); P.push(part(new THREE.TorusGeometry(1.35, 0.17, 8, 30), { p: [0, 7.55, -1.02], c: gold }), part(lathe([[0, -0.9], [1.2, -0.35], [1.75, 0], [1.8, 0.2], [0, 0.2]], { seg: 24, steps: 10 }), { p: [0, 5.7, -1.1], c: wA, top: wB }), Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.42; return part(cyl(0.07, 0.07, 0.6, 6), { p: [Math.sin(a) * 1.65, 6.15, -1.1 + Math.cos(a) * 1.65], c: gold }); }), part(new THREE.TorusGeometry(1.65, 0.08, 6, 20, 2.6), { p: [0, 6.45, -1.1], r: [Math.PI / 2, 0, 0.27], c: gold }));
  // stairs and carpet
  for (let i = 0; i < 6; i++) P.push(part(rbox(4.6 + i * 0.35, 0.34, 0.8, 0.1), { p: [0, -0.1 - i * 0.24, 3.1 + i * 0.62], c: '#e9b3b8', top: '#fff0dd' }), part(rbox(2.0, 0.08, 0.84, 0.03), { p: [0, 0.09 - i * 0.24, 3.12 + i * 0.62], c: '#e0427a' }));
  for (const s of [-1, 1]) P.push(part(lathe([[0.45, 0], [0.3, 0.2], [0.28, 0.9], [0.5, 1.1], [0.5, 1.25], [0, 1.26]], { seg: 14, steps: 12 }), { p: [s * 3.4, -1.1, 6.2], c: wA, top: '#fff' }), part(ball(0.5, 14), { p: [s * 3.4, 0.55, 6.2], c: '#2f9f62', top: '#a4e56a' }), part(ball(0.36, 14), { p: [s * 3.4, 1.15, 6.2], c: '#2f9f62', top: '#a4e56a' }));
  return { geo: join(P), glow: join(glowP), flags, spin };
}
export function candyRoof(r, h, k) { // spiral striped turret cap that turns
  const cols = k ? ['#ff5f7e', '#fff3e0'] : ['#7a5be0', '#ffe07a'], P = [part(roofG(r, h), { c: cols[0], top: mix(cols[0], '#ffffff', 0.2) })];
  const rr = (t) => { const pts = [[0, 1.32], [0.05, 1.24], [0.27, 0.82], [0.62, 0.4], [0.94, 0.1], [1, 0]]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return r * lerp(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return 0; };
  for (let s = 0; s < 3; s++) { const pts = []; for (let i = 0; i <= 16; i++) { const t = 0.02 + i / 16 * 0.94, a = s * TAU / 3 + t * 5.5; pts.push([Math.cos(a) * rr(t), t * h, Math.sin(a) * rr(t)]); } P.push(part(tube(pts, (t) => 0.2 * (1.1 - t) + 0.04, { seg: 40, sides: 7 }), { c: cols[1] })); } return join(P);
}
export function fountain() { return join(part(lathe([[0, 0], [2.0, 0], [2.15, 0.5], [2.0, 0.62], [1.8, 0.5], [1.75, 0.3], [0, 0.3]], { seg: 32, steps: 14, sharp: true }), { c: '#d58fae', top: '#fff0e4' }), part(lathe([[0.35, 0.3], [0.22, 0.9], [0.3, 1.4], [1.0, 1.65], [1.05, 1.8], [0, 1.8]], { seg: 24, steps: 16 }), { c: '#e8a9bd', top: '#fff6ea' }), part(lathe([[0, 0.45], [1.8, 0.45]], { seg: 28, steps: 1, sharp: true }), { r: [0, 0, 0], c: '#59c9f2' }), part(ball(0.98, 20), { p: [0, 1.79, 0], s: [1, 0.1, 1], c: '#8fe6ff' }), part(heart(0.3), { p: [0, 2.35, 0], c: '#ffb52e', top: '#ffe98a' })); }
export function bridge(a, b, sag) { // planks and ropes between two points
  const P = [], A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(), yaw = Math.atan2(D.x, D.z), n = Math.round(L / 0.62), at = (t) => [A.x + D.x * t, A.y + D.y * t - sag * 4 * t * (1 - t), A.z + D.z * t], S = [Math.cos(yaw), -Math.sin(yaw)], cols = ['#d98a5c', '#e8a56a', '#c8744f', '#f0b678'];
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at(t), q = at(t + 0.01); P.push(part(rbox(2.0, 0.14, 0.5, 0.06, 2), { p, r: yawPitch(yaw, -Math.atan2(q[1] - p[1], 0.01 * L), 0.03 * Math.sin(i * 7)), c: cols[i % 4], top: cols[(i + 1) % 4] })); }
  for (const s of [-1, 1]) { for (const up of [0.05, 1.05]) P.push(part(tube(Array.from({ length: 9 }, (_, i) => { const p = at(i / 8); return [p[0] + S[0] * s, p[1] + up, p[2] + S[1] * s]; }), 0.065, { seg: 30, sides: 6 }), { c: '#ffe0b0' })); for (let i = 0; i <= 12; i++) { const p = at(i / 12); P.push(part(cyl(0.035, 0.035, 1, 5), { p: [p[0] + S[0] * s, p[1] + 0.55, p[2] + S[1] * s], c: '#ffe0b0' })); if (i % 2) P.push(part(puffy([[-0.25, 0], [0.25, 0], [0, -0.5]], { depth: 0.02, bevel: 0.02, round: false, bevelSegments: 1 }), { p: [p[0] + S[0] * s * 1.03, p[1] + 1.0, p[2] + S[1] * s * 1.03], r: [0, yaw + Math.PI / 2, 0], c: ['#ff5f7e', '#ffd23f', '#4fc7e8', '#9a6bff'][(i >> 1) % 4] })); } for (const e of [0, 1]) { const p = at(e); P.push(part(cyl(0.16, 0.2, 2.0, 9), { p: [p[0] + S[0] * s, p[1] + 0.5, p[2] + S[1] * s], c: '#a0593f', top: '#d98a5c' }), part(ball(0.22, 9), { p: [p[0] + S[0] * s, p[1] + 1.55, p[2] + S[1] * s], c: '#ffd23f' })); } }
  return { geo: join(P), at, yaw };
}
export function windmill() { return { base: join(part(lathe([[1.5, 0], [1.35, 1], [1.0, 3.2], [0.95, 3.6]], { seg: 20, steps: 10 }), { c: '#ffd2b0', top: '#fff6e6' }), part(roofG(1.0, 1.7), { p: [0, 3.5, 0], c: '#2f8fc0', top: '#7fd8f0' }), part(rbox(0.7, 1.2, 0.2, 0.15), { p: [0, 0.65, 1.42], c: '#8a4fc0' }), part(ball(0.24, 10), { p: [0, 2.3, 1.12], s: [1, 1, 0.4], c: '#ffc23a' })), sails: join(part(ball(0.24, 10), { p: [0, 0, 0.1], c: '#ffd23f' }), [0, 1, 2, 3].map((i) => part(join(part(rbox(0.12, 2.4, 0.1, 0.04), { p: [0, 1.2, 0], c: '#b5764a' }), part(rbox(0.75, 1.7, 0.07, 0.05), { p: [0.34, 1.45, 0], c: i % 2 ? '#ff8a70' : '#fff3e0' })), { r: [0, 0, i * Math.PI / 2], c: '#ffffff' }))) }; }
