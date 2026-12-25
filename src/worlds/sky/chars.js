// Sky Islands: the creatures. All face +Z, stand on y = 0 (flyers are centred).
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, rng, clay, shiny, glow, part, paint, mesh, model, ball, blob, tube, lathe, rbox, puffy, cyl, capsule, eyes, deform, cloudGeo } from '../../kit.js';
import { join, spot, smile, flex, facing, bead } from './util.js';

const B = (r, p, s, c, top, seg = 16) => part(ball(r, seg), { p, s, c, top });
const T = (pts, r, c, top, o = {}) => part(tube(pts, r, { seg: 16, sides: 9, ...o }), { c, top });
const add = (parent, geo, mat = clay(), o = {}) => { const m = mesh(geo, mat, o); parent.add(m); return m; };
const cheeks = (x, y, z, r = 0.13, c = '#ff8f9f', sg = 12) => [-1, 1].map((s) => part(ball(r, sg), { p: [s * x, y, z], r: [0, s * 0.5, 0], s: [1, 0.72, 0.4], c }));
export const star = (R = 1, k = 0.5, o = {}) => puffy(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? R * k : R; return [Math.cos(a) * q, Math.sin(a) * q]; }), { depth: R * 0.18, bevel: R * 0.12, round: true, curveSegments: 40, bevelSegments: 2, ...o });
export const heart = (R = 1, o = {}) => puffy([[0, -1], [-0.55, -0.45], [-0.98, 0.1], [-0.92, 0.62], [-0.48, 0.86], [-0.12, 0.68], [0, 0.42], [0.12, 0.68], [0.48, 0.86], [0.92, 0.62], [0.98, 0.1], [0.55, -0.45]].map(([x, y]) => [x * R, y * R]), { depth: R * 0.24, bevel: R * 0.16, curveSegments: 40, bevelSegments: 2, ...o });

/* ---------- the little dragon ---------- */
export function dragon() {
  const g = new THREE.Group(), A = '#12a7a4', A2 = '#58e2c0', D = '#0d7f92', Y = '#ffe39a', O = '#ff7d4d', O2 = '#ffb347';
  const body = [
    part(deform(ball(0.82, 28), (v) => { v.z *= 1.28; v.y *= 1 - 0.1 * v.z; if (v.y < 0) v.x *= 1.06; }), { c: A, top: A2 }),
    part(deform(ball(0.74, 24), (v) => { v.z *= 1.22; v.x *= 0.82; }), { p: [0, -0.15, 0.13], c: '#ffc86e', top: Y }),
    ...[-0.45, -0.1, 0.25, 0.58].map((z, i) => part(new THREE.TorusGeometry(0.56 - Math.abs(z) * 0.18, 0.025, 6, 20, 2.0), { p: [0, -0.2 + i * 0.03, z + 0.14], r: [0.25 * z, 0, Math.PI + 0.57], c: '#f3ae57' })),
    T([[0, 0.12, 0.6], [0, 0.45, 0.95], [0, 0.8, 1.15]], (t) => 0.52 - 0.12 * t, A, A2),
    T([[0, 0, 0.72], [0, 0.3, 1.18], [0, 0.6, 1.34]], (t) => 0.36 - 0.08 * t, '#ffd27c', Y),
    T([[0, 0.02, -0.7], [0, -0.06, -1.5], [0, 0.08, -2.3], [0, 0.45, -3.0], [0, 0.95, -3.35]], (t) => 0.55 * Math.pow(1 - t, 0.8) + 0.09, A, A2, { seg: 26, sides: 12 }),
    part(heart(0.36), { p: [0, 1.25, -3.42], r: [0, Math.PI / 2, 0], c: O, top: O2 }),
  ];
  for (const s of [-1, 1]) {
    body.push(B(0.42, [s * 0.6, -0.35, -0.45], [0.8, 1, 1.15], A, A2), T([[s * 0.66, -0.55, -0.35], [s * 0.7, -0.88, -0.5], [s * 0.7, -1.0, -0.2]], (t) => 0.22 - 0.03 * t, A, A2), B(0.24, [s * 0.7, -1.02, -0.1], [1, 0.72, 1.35], A2));
    for (const k of [-1, 0, 1]) body.push(B(0.075, [s * 0.7 + k * 0.13, -1.05, 0.2], [1, 0.9, 1.3], '#fff3d6', undefined, 8));
    body.push(T([[s * 0.55, 0.0, 0.65], [s * 0.85, -0.3, 0.95], [s * 0.72, -0.35, 1.22]], (t) => 0.2 - 0.05 * t, A, A2), B(0.17, [s * 0.7, -0.34, 1.27], [1, 0.9, 1], A2, undefined, 12));
  }
  for (let i = 0; i < 9; i++) { const t = i / 8, z = lerp(0.7, -2.9, t), y = t < 0.4 ? lerp(0.62, 0.72, t / 0.4) : lerp(0.74, 0.62, (t - 0.4) / 0.6) - 0.35 * Math.sin((t - 0.4) / 0.6 * Math.PI); const s = 0.3 * (1 - Math.abs(t - 0.35) * 0.7);
    body.push(part(new THREE.ConeGeometry(0.62, 1.25, 10), { p: [0, y + s * 0.3, z], r: [-0.45, 0, 0], s: [s * 0.55, s, s], c: O, top: O2 })); }
  add(g, join(body), flex('dragon', 'float k = max(0., -position.z - .5); float w = k * k * .1; transformed.x += sin(uTime * 2.6 - k * 1.1) * w * 1.3; transformed.y += cos(uTime * 2.1 - k) * w * .5;', { rough: 0.55, rim: 0.45 }));
  // head
  const head = new THREE.Group(); head.position.set(0, 1.0, 1.2); g.add(head);
  const hp = [part(deform(ball(0.78, 28), (v) => { v.x *= 1.1; v.y *= 0.95; }), { p: [0, 0.32, 0], c: A, top: A2 }), B(0.5, [0, 0.1, 0.62], [1.12, 0.74, 0.95], '#2fc4b2', '#7df0cc'), B(0.44, [0, -0.08, 0.58], [1.1, 0.6, 0.98], '#ffcf7d', Y),
    B(0.06, [-0.2, 0.3, 1.02], 1, D), B(0.06, [0.2, 0.3, 1.02], 1, D), smile(0.34, [0, 0.03, 1.03], { d: 0.5, r: 0.028, bulge: 0.55 }), part(new THREE.ConeGeometry(0.05, 0.13, 8), { p: [0.2, -0.04, 1.02], r: [Math.PI, 0, 0], c: '#ffffff' }), ...cheeks(0.6, 0.12, 0.5, 0.17)];
  for (const s of [-1, 1]) {
    hp.push(T([[s * 0.36, 0.9, -0.12], [s * 0.5, 1.22, -0.25], [s * 0.46, 1.5, -0.5]], (t) => 0.14 * (1 - t) + 0.035, '#fff0c9', O2));
    hp.push(part(puffy([[0, -0.2], [0.55, -0.12], [0.85, 0.2], [0.55, 0.22], [0.62, 0.5], [0.3, 0.38], [0, 0.25]], { depth: 0.06, bevel: 0.05 }), { p: [s * 0.72, 0.38, -0.12], r: [0, s > 0 ? 0.55 : Math.PI - 0.55, 0], s: 0.8, c: O, top: O2 }));
  }
  for (let i = 0; i < 3; i++) hp.push(part(new THREE.ConeGeometry(0.2, 0.42, 10), { p: [0, 1.08 - i * 0.24, 0.02 - i * 0.36], r: [-0.25 - i * 0.6, 0, 0], s: [0.55, 1, 1], c: O, top: O2 }));
  add(head, join(hp), clay(null, { rough: 0.55, rim: 0.45 }));
  const e = eyes({ r: 0.25, gap: 0.68, iris: '#7a3cc2', seed: 1, turn: 0.35 }); e.position.set(0, 0.5, 0.64); e.rotation.x = -0.12; head.add(e);
  // wings
  const wg = join([part(puffy([[0, 0.1], [0.7, 0.85], [1.7, 1.2], [2.6, 0.9], [2.35, 0.25], [2.0, -0.15], [1.65, 0.05], [1.35, -0.45], [0.95, -0.2], [0.6, -0.55], [0.1, -0.4]], { depth: 0.05, bevel: 0.05, curveSegments: 60 }), { c: (x, y) => new THREE.Color(O).lerp(new THREE.Color('#ffd36e'), clamp(x / 2.5)) }),
    ...[[[0, 0.05, 0], [0.7, 0.86, 0], [1.7, 1.22, 0], [2.6, 0.92, 0]], [[0.72, 0.85, 0], [1.2, 0.4, 0.02], [1.98, -0.1, 0]], [[0.7, 0.82, 0], [0.9, 0.2, 0.02], [1.33, -0.42, 0]], [[0.68, 0.8, 0], [0.6, 0.1, 0.02], [0.6, -0.5, 0]]].map((p, i) => T(p, i ? 0.05 : 0.095, A, A2, { seg: 14, sides: 7 }))]).rotateX(Math.PI / 2 - 0.25);
  const wm = clay(null, { rough: 0.6, rim: 0.5, doubleSide: true }), wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.45, 0.55, -0.05); const m = add(w, wg, wm); m.scale.x = s; g.add(w); return w; });
  return { g, head, eyes: e, wings, flap(t, rate = 6, amp = 0.6, base = 0.25, tilt = 0) { const a = Math.sin(t * rate); wings[0].rotation.z = -(base + a * amp); wings[1].rotation.z = base + a * amp; const y = 0.25 * Math.cos(t * rate) + tilt; wings[0].rotation.x = y; wings[1].rotation.x = y; } };
}

/* ---------- whale with a garden on its back ---------- */
export function whale() {
  const g = new THREE.Group(), L = '#3f57c9', L2 = '#7f9cf5', W = '#fff0e2';
  const shape = (v) => { const z = v.z; v.z *= 2.0; const k = z < 0 ? Math.pow(clamp(1 + z / 2.5), 1.35) : 1; v.x *= k * 1.12; v.y *= k * (v.y < 0 ? 0.92 : 0.95); if (z < 0) v.y += z * z * 0.12; };
  const body = [part(deform(ball(2.4, 40), shape), { c: (x, y, z, nx, ny) => { const f = smooth(-0.35, -0.12, y / 2.3 - 0.05 * z / 4.8 + 0.02); return new THREE.Color(W).lerp(new THREE.Color(L).lerp(new THREE.Color(L2), smooth(0, 2.2, y)), f); }, jitter: 0.02 })];
  for (let i = -4; i <= 4; i++) { const pts = []; for (let k = 0; k <= 8; k++) { const a = i * 0.17, z = lerp(4.45, 0.4, k / 8), q = Math.sqrt(Math.max(0, 1 - (z / 4.8) ** 2)); pts.push([Math.sin(a) * 2.7 * q, -Math.cos(a) * 2.2 * q, z]); } body.push(part(tube(pts, 0.05, { seg: 14, sides: 5 }), { c: '#e9b9b6' })); }
  body.push(smile(1.35, [0, 0.0, 4.28], { d: 0.32, r: 0.07, bulge: 0.95, c: '#2b3796' }));
  for (const s of [-1, 1]) {
    body.push(part(puffy([[0, 0.4], [1.5, 0.3], [2.7, -0.7], [2.9, -1.3], [1.8, -1.2], [0.5, -0.6], [0, -0.3]], { depth: 0.2, bevel: 0.16 }), { p: [s * 2.1, -0.75, 1.2], r: [Math.PI / 2 - 0.2, 0, s * -0.35], s: [s, 1, 1], c: L, top: L2 }));
    body.push(part(puffy([[0, 0.5], [1.1, 0.5], [2.2, 1.0], [2.0, 0.0], [1.2, -0.65], [0, -0.35]], { depth: 0.18, bevel: 0.15 }), { p: [s * 0.1, 1.05, -5.0], r: [-Math.PI / 2 + 0.25, 0, 0], s: [s, 1, 1], c: L, top: L2 }));
    body.push(B(0.36, [s * 1.75, -0.12, 3.5], [0.5, 0.65, 1], '#ff9fb4', undefined, 12));
  }
  const r = rng(5); for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, z = r.range(-1.6, 3.2), u = r.range(0.35, 1.0), q = Math.sqrt(Math.max(0, 1 - (z / 4.8) ** 2)) * (z < 0 ? Math.pow(1 + z / 4.8 / 1.04, 1.35) : 1); const n = [s * Math.sin(u + 0.35), Math.cos(u + 0.35), 0.0]; body.push(part(i % 3 ? ball(1, 10) : star(1.5, 0.5, { bevelSegments: 1, curveSegments: 20 }), { p: [n[0] * 2.7 * q, n[1] * 2.28 * q + (z < 0 ? z * z * 0.03 : 0), z], r: facing(n[0], n[1], 0), s: [0.17, 0.17, 0.05].map((v) => v * r.range(0.8, 1.5)), c: '#dfe8ff' })); }
  // garden
  body.push(part(blob(1.75, { detail: 7, lumps: 0.1, freq: 2, seed: 4, squash: 0.36 }), { p: [0, 2.1, 0.6], s: [0.9, 1, 1.25], c: '#3aa866', top: '#a5e562' }));
  const puff = (x, y, z, s, a, b, k) => [T([[x, y, z], [x + 0.05, y + 0.7 * s, z]], 0.11 * s, '#9a5f45', '#c98d5f', { seg: 5, sides: 7 }), part(blob(0.62 * s, { detail: 4, lumps: 0.15, seed: k, freq: 2.4 }), { p: [x, y + 1.15 * s, z], c: a, top: b }), part(blob(0.42 * s, { detail: 3, lumps: 0.15, seed: k + 1 }), { p: [x + 0.4 * s, y + 0.88 * s, z + 0.1], c: a, top: b })];
  body.push(puff(-0.6, 2.55, -0.3, 1.1, '#e5568f', '#ffb9cf', 2), puff(0.75, 2.5, -0.5, 0.8, '#f2783f', '#ffc95e', 5), puff(0.5, 2.55, 1.8, 0.7, '#2fa66a', '#b1ea6c', 8));
  body.push(part(rbox(0.85, 0.75, 0.8, 0.12), { p: [-0.35, 2.95, 1.2], c: '#ffe2c0', top: '#fff6e6' }), part(lathe([[0.82, 0], [0.5, 0.35], [0.2, 0.75], [0, 1.0]], { seg: 14, steps: 8 }), { p: [-0.35, 3.25, 1.2], c: '#e8415f', top: '#ff8a70' }), part(rbox(0.26, 0.42, 0.1, 0.05), { p: [-0.35, 2.8, 1.62], c: '#8c4b8f' }), B(0.09, [-0.62, 3.05, 1.6], 1, '#ffd85e', undefined, 8), B(0.09, [-0.08, 3.05, 1.6], 1, '#ffd85e', undefined, 8));
  add(g, join(body), flex('whale', 'float k = max(0., -position.z); transformed.y += sin(uTime * 1.5 - k * .35) * k * k * .035; transformed.x += 0.; float f = max(0., abs(position.x) - 2.) * step(position.y, 0.) * step(-1., position.z); transformed.y += sin(uTime * 1.5 + 1.) * f * .35;', { rough: 0.45, rim: 0.5 }));
  const e = eyes({ r: 0.4, gap: 4.1, iris: '#2b2260', seed: 2, turn: 0.95 }); e.position.set(0, 0.55, 3.35); g.add(e);
  return { g, eyes: e, bake: () => { g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), out = []; g.traverse((o) => { if (o.isMesh) out.push(o.geometry.clone().applyMatrix4(o.matrixWorld.clone().premultiply(inv))); }); return join(out); } };
}

/* ---------- giraffe with balloons ---------- */
export function giraffe() {
  const g = new THREE.Group(), Y = '#f6a93b', Y2 = '#ffdc7a', P = '#c8602f', H = '#6d3b2c';
  const c0 = [0, 2.15, 0], rad = [0.72, 0.74, 1.12], body = [part(ball(1, 26), { p: c0, s: rad, c: Y, top: Y2 }), B(0.6, [0, 1.98, 0.1], [0.9, 0.8, 1.5], '#ffe9b8')];
  for (const [x, z, k] of [[-0.42, 0.68, 0], [0.42, 0.68, 0.12], [-0.42, -0.66, -0.1], [0.42, -0.66, 0]]) body.push(T([[x, 2.0, z], [x * 1.05, 1.05, z + k * 0.6], [x * 1.05, 0.3, z + k]], (t) => 0.27 - 0.07 * t, Y, Y2), part(lathe([[0.2, 0.34], [0.27, 0.1], [0.25, 0], [0, 0]].reverse(), { seg: 14, steps: 8 }), { p: [x * 1.05, 0, z + k], c: H }));
  body.push(T([[0, 2.4, -1.05], [0, 2.1, -1.4], [0.1, 1.6, -1.5]], 0.05, Y), B(0.14, [0.1, 1.5, -1.5], [1, 1.4, 1], H, undefined, 10));
  for (const d of [[1, 0.35, 0.3], [1, 0.1, -0.35], [1, 0.75, -0.1], [0.9, 0.5, -0.9], [0.9, -0.15, 0.55], [0.6, 0.9, 0.7], [0.3, 1, -0.5], [0.5, 0.6, -1.4]]) for (const s of [-1, 1]) body.push(spot(c0, rad.map((v) => v * 0.985), [d[0] * s, d[1], d[2]], [0.23, 0.19], P, 0.16));
  add(g, join(body), clay(null, { rim: 0.4 }));
  const neck = new THREE.Group(); neck.position.set(0, 2.5, 0.72); g.add(neck);
  const n = [T([[0, -0.35, -0.12], [0, 0.7, 0.2], [0, 1.7, 0.36], [0, 2.4, 0.42]], (t) => 0.42 - 0.16 * t, Y, Y2, { seg: 20, sides: 14 }), part(ball(0.52, 24), { p: [0, 2.72, 0.5], s: [1, 0.95, 1], c: Y, top: Y2 }), B(0.38, [0, 2.55, 0.95], [1.06, 0.8, 1], '#ffe1a0', '#fff1cf'), B(0.045, [-0.14, 2.66, 1.3], 1, P, undefined, 8), B(0.045, [0.14, 2.66, 1.3], 1, P, undefined, 8), smile(0.23, [0, 2.46, 1.29], { r: 0.024, bulge: 0.6 }), ...cheeks(0.36, 2.52, 0.92, 0.12)];
  for (const s of [-1, 1]) n.push(T([[s * 0.2, 3.1, 0.42], [s * 0.25, 3.5, 0.36]], 0.065, Y, Y2, { seg: 6, sides: 8 }), B(0.13, [s * 0.25, 3.56, 0.35], 1, H, undefined, 12), part(puffy([[0, -0.14], [0.4, -0.12], [0.62, 0.08], [0.35, 0.18], [0, 0.12]], { depth: 0.05, bevel: 0.05 }), { p: [s * 0.44, 2.9, 0.38], s: [s, 1, 1], r: [0, s * -0.3, 0.2 * s], c: Y, top: '#ffb8a0' }));
  for (let i = 0; i < 7; i++) { const t = i / 6, y = -0.05 + t * 2.7; n.push(B(0.15, [0, y + 0.1, -0.52 + t * 0.62 - 0.1 * Math.sin(t * 3)], [0.55, 1.1, 0.9], '#a24a2a', '#e07a3c', 10)); }
  for (let i = 0; i < 8; i++) { const y = 0.05 + i * 0.27, s = i % 2 ? 1 : -1, w = 0.39 - 0.14 * (y / 2.4), zc = -0.02 + 0.42 * Math.pow(y / 2.4, 0.7); n.push(spot([0, y, zc], [w, w, w], [s * 0.9, 0, i % 3 ? 0.4 : -0.3], [0.15, 0.13], P, 0.2)); }
  add(neck, join(n), clay(null, { rim: 0.4 }));
  const e = eyes({ r: 0.145, gap: 0.6, iris: '#4a2412', seed: 3, turn: 0.45 }); e.position.set(0, 2.86, 0.9); neck.add(e);
  return { g, neck, eyes: e };
}
/** Bunch of balloons; origin = the hand holding the strings. */
export function balloonBunch(seed = 1, n = 9, len = 3.2) {
  const r = rng(seed), P = [], cols = ['#ff4f6d', '#ffb52e', '#38c6f4', '#9a6bff', '#5fd86b', '#ff86c3', '#ff7a3d', '#fff0d0', '#2f8df5'];
  const spots = [[0, 1.5, 0], [0.95, 0.9, 0.2], [-0.95, 0.95, 0.1], [0.1, 0.55, 0.85], [0.5, 1.9, -0.6], [-0.6, 1.85, 0.4], [0.05, 2.55, 0], [-0.4, 0.75, -0.8], [0.9, 1.75, 0.55]];
  for (let i = 0; i < n; i++) { const [x, y, z] = spots[i], c = cols[i % 9], p = [x * 1.05, len + y, z * 1.05]; const f = i === 3 ? heart(0.62) : lathe([[0, -0.74], [0.1, -0.66], [0.42, -0.25], [0.6, 0.2], [0.42, 0.62], [0, 0.78]], { seg: 18, steps: 14 });
    P.push(part(f, { p, r: [z * 0.2, 0, -x * 0.2], c, top: new THREE.Color(c).lerp(new THREE.Color('#fff'), 0.35) }), B(0.1, [p[0] - 0.22, p[1] + 0.3, p[2] + 0.45], [1, 1.5, 0.5], '#ffffff', undefined, 8), part(tube([[0, 0, 0], [x * 0.3, len * 0.55, z * 0.3], [p[0] * 0.98, p[1] - 0.72, p[2]]], 0.018, { seg: 8, sides: 4 }), { c: '#fff4e0' })); }
  return join(P);
}

/* ---------- elephant ---------- */
export function elephant() {
  const g = new THREE.Group(), A = '#8a78d8', A2 = '#c3b4ff', K = '#ffa9c6';
  const body = [part(deform(ball(1.15, 28), (v) => { v.z *= 1.12; v.y *= 0.96; }), { p: [0, 1.65, -0.2], c: A, top: A2 }), T([[0, 1.9, -1.35], [0, 1.6, -1.65], [0.12, 1.2, -1.7]], 0.06, A), B(0.12, [0.12, 1.12, -1.7], 1, '#5b4aa6', undefined, 8)];
  for (const [x, z] of [[-0.58, 0.55], [0.58, 0.55], [-0.6, -0.85], [0.6, -0.85]]) { body.push(part(lathe([[0, 0], [0.4, 0], [0.42, 0.15], [0.36, 0.6], [0.4, 1.2]], { seg: 16, steps: 10 }), { p: [x, 0, z], c: A, top: A2 })); for (const k of [-1, 0, 1]) body.push(B(0.1, [x + k * 0.17, 0.1, z + 0.36 - Math.abs(k) * 0.05], [1, 0.9, 0.5], '#fff0e0', undefined, 8)); }
  body.push(part(new THREE.TorusGeometry(1.13, 0.17, 10, 30), { p: [0, 1.7, -0.25], r: [0, 0, 0], s: [1, 0.98, 1.4], c: '#ff5f7e' })); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; body.push(B(0.09, [Math.cos(a) * 1.29, 1.7 + Math.sin(a) * 1.26, -0.25], 1, '#ffd84f', undefined, 8)); }
  add(g, join(body), clay(null, { rim: 0.4 }));
  const head = new THREE.Group(); head.position.set(0, 2.35, 0.85); g.add(head);
  const h = [part(ball(0.95, 28), { p: [0, 0.15, 0.1], s: [1.05, 1, 0.95], c: A, top: A2 }), T([[0, -0.05, 0.85], [0, -0.35, 1.35], [0, -0.1, 1.85], [0, 0.55, 2.05], [0, 1.1, 1.95]], (t) => 0.36 - 0.17 * t, A, A2, { seg: 26, sides: 14 }), part(new THREE.TorusGeometry(0.2, 0.075, 8, 18), { p: [0, 1.22, 1.93], r: [Math.PI / 2 + 0.1, 0, 0], c: K }), ...cheeks(0.68, -0.12, 0.72, 0.2, '#ff8fb5'), T([[-0.34, -0.38, 0.85], [-0.2, -0.56, 0.86], [0, -0.62, 0.86], [0.2, -0.56, 0.86], [0.34, -0.38, 0.85]], 0.035, '#5a3f8f')];
  for (let i = 0; i < 5; i++) h.push(part(new THREE.TorusGeometry(0.33 - i * 0.022, 0.025, 6, 16, Math.PI), { p: [0, -0.26 + (i > 2 ? (i - 2) * 0.1 : -0.03 * i), 1.15 + i * 0.2], r: [-0.6 + i * 0.45, 0, 0], c: '#7663c4' }));
  h.push(part(new THREE.ConeGeometry(0.42, 0.95, 20), { p: [0.1, 1.45, 0], r: [-0.1, 0, -0.15], c: '#ffd447', top: '#fff0a0' }), B(0.17, [0.17, 1.95, -0.04], 1, '#ff5f7e', undefined, 12), ...[0, 1, 2, 3, 4].map((i) => B(0.08, [0.1 + Math.cos(i * 1.7) * 0.3, 1.2 + i * 0.09, Math.sin(i * 1.7 + 0.6) * 0.3], 1, i % 2 ? '#38c6f4' : '#ff5f7e', undefined, 8)));
  add(head, join(h), clay(null, { rim: 0.4 }));
  const eg = join([part(puffy([[0, 0.55], [0.6, 0.95], [1.25, 0.65], [1.4, -0.1], [1.0, -0.85], [0.35, -0.8], [0, -0.35]], { depth: 0.1, bevel: 0.09 }), { c: A, top: A2 }), part(puffy([[0.15, 0.4], [0.6, 0.7], [1.08, 0.45], [1.18, -0.1], [0.85, -0.62], [0.38, -0.58], [0.15, -0.25]], { depth: 0.06, bevel: 0.05 }), { p: [0, 0, 0.1], c: '#ff8fb5', top: K })]);
  const ears = [-1, 1].map((s) => { const q = new THREE.Group(); q.position.set(s * 0.85, 0.25, 0); add(q, eg, clay(null, { doubleSide: true })).scale.x = s; head.add(q); return q; });
  const e = eyes({ r: 0.2, gap: 0.78, iris: '#3a2a80', seed: 4, turn: 0.35 }); e.position.set(0, 0.35, 0.86); head.add(e);
  return { g, head, ears, eyes: e };
}

/* ---------- winged unicorn ---------- */
const RB = ['#ff5d73', '#ff9a3d', '#ffd83d', '#5fd86b', '#3db8f5', '#9a6bff'];
export function unicornParts(coat = ['#f3d9f2', '#ffffff'], mane = RB, simple = false) {
  const [A, A2] = coat, b = [part(deform(ball(0.62, simple ? 14 : 26), (v) => { v.z *= 1.45; }), { p: [0, 1.45, 0], c: A, top: A2 })], h = [], sg = simple ? { seg: 5, sides: 6 } : {};
  const legs = simple ? [[-0.3, 0.6, 0.45], [0.3, 0.6, 0.2], [-0.3, -0.62, -0.35], [0.3, -0.62, -0.5]] : [[-0.32, 0.55, 0.05], [0.32, 0.55, 0.3], [-0.32, -0.62, -0.05], [0.32, -0.62, -0.12]];
  legs.forEach(([x, z, k], i) => { const lift = (simple && i < 2) || i === 1 ? 0.35 : 0; b.push(T([[x, 1.35, z], [x * 1.05, 0.8 + lift * 0.4, z + k * 1.1], [x * 1.05, 0.22 + lift, z + k * 0.8 - lift * 0.4]], (t) => 0.23 - 0.07 * t, A, A2, sg), part(lathe([[0, 0], [0.2, 0], [0.16, 0.24]], { seg: 10, steps: 3, sharp: true }), { p: [x * 1.05, lift, z + k * 0.8 - lift * 0.4], c: simple ? '#ffcf4a' : '#ff9fc4' })); });
  h.push(T([[0, -0.35, -0.35], [0, 0.25, 0], [0, 0.75, 0.15]], (t) => 0.42 - 0.12 * t, A, A2, sg), part(ball(0.46, simple ? 12 : 22), { p: [0, 1.0, 0.28], s: [1, 0.95, 1.08], c: A, top: A2 }), B(0.33, [0, 0.8, 0.68], [1, 0.82, 1], '#ffc8dc', '#ffe4ec', simple ? 10 : 18));
  for (const s of [-1, 1]) h.push(part(new THREE.ConeGeometry(0.13, 0.36, 10), { p: [s * 0.27, 1.5, 0.14], r: [-0.1, 0, -s * 0.25], c: A2, top: '#ffb5d0' }));
  h.push(part(new THREE.ConeGeometry(0.1, 0.72, 10), { p: [0, 1.72, 0.5], r: [0.35, 0, 0], c: '#ffb52e', top: '#fff0a0' }));
  mane.forEach((c, i) => { const t = i / (mane.length - 1), y = lerp(1.5, -0.1, t), z = lerp(0.2, -0.62, Math.pow(t, 0.8)); h.push(B(0.25, [0.06 * (i % 2 ? 1 : -1), y, z - 0.05], [0.85, 1, 1.1], c, undefined, simple ? 8 : 14)); if (!simple) h.push(B(0.17, [0.3, y - 0.12, z + 0.06], [0.8, 1.2, 1], c, undefined, 10)); });
  h.push(B(0.2, [0.12, 1.42, 0.45], [1, 0.8, 1], mane[0], undefined, 10));
  mane.forEach((c, i) => { const x = (i - 2.5) * 0.1; b.push(T([[x * 0.4, 1.75, -0.85], [x, 1.8, -1.25], [x * 1.6, 1.2, -1.55], [x * 1.9, 0.72, -1.45 - (i % 2) * 0.15]], (t) => 0.12 * (1 - t * 0.5), c, undefined, simple ? { seg: 4, sides: 5 } : { seg: 8, sides: 6 })); });
  return [b, h];
}
export function pegasus() {
  const g = new THREE.Group(), [b, h] = unicornParts(); for (const s of [-1, 1]) b.push(part(heart(0.17, { bevelSegments: 1 }), { p: [s * 0.57, 1.5, -0.55], r: [0, s * 1.4, 0], c: '#ff7fae' }));
  add(g, join(b), flex('pega', 'float k = max(0., -position.z - .8); transformed.x += sin(uTime * 2.2 - position.y * 1.5) * k * .35;', { rim: 0.5 }));
  const head = new THREE.Group(); head.position.set(0, 1.75, 0.85); g.add(head); h.push(smile(0.16, [0, 0.72, 0.99], { r: 0.02, bulge: 0.5 }), B(0.03, [-0.1, 0.88, 1.0], 1, '#e58fb0', undefined, 6), B(0.03, [0.1, 0.88, 1.0], 1, '#e58fb0', undefined, 6), ...cheeks(0.34, 0.86, 0.6, 0.11)); add(head, join(h), clay(null, { rim: 0.5 }));
  const e = eyes({ r: 0.14, gap: 0.56, iris: '#2f7fd0', seed: 5, turn: 0.5 }); e.position.set(0, 1.08, 0.62); head.add(e);
  const F = (n, L, y, c, c2) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return part(puffy([[0, -0.14], [L * 0.6, -0.2], [L, 0], [L * 0.6, 0.18], [0, 0.14]], { depth: 0.04, bevel: 0.05, bevelSegments: 2, curveSegments: 16 }), { p: [0.15 + t * 0.85, y - t * 0.1, 0.02 * i], r: [0, 0, lerp(-1.3, 0.35, t)], s: 0.75 + t * 0.35, c, top: c2 }); });
  const wg = join([F(7, 1.25, 0, '#ffd3e6', '#fff'), F(5, 0.8, 0.1, '#c9b8ff', '#f0eaff').map((q) => q.translate(0, 0.02, 0.1)), T([[0, 0, 0.05], [0.5, 0.2, 0.08], [1.05, 0.12, 0.1]], 0.12, '#ffffff', undefined, { seg: 8, sides: 8 })]).rotateX(Math.PI / 2 - 0.5);
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.42, 1.85, 0.15); add(w, wg, clay(null, { rim: 0.5, doubleSide: true })).scale.x = s; g.add(w); return w; });
  return { g, head, eyes: e, wings, flap(t, rate, amp, base) { const a = base + Math.sin(t * rate) * amp; wings[0].rotation.z = -a; wings[1].rotation.z = a; } };
}

/* ---------- bird postman ---------- */
export function postbird() {
  const g = new THREE.Group(), A = '#ff6f61', A2 = '#ffa38c', O = '#ffb02e', N = '#2c4fa8';
  const b = [part(deform(ball(0.7, 26), (v) => { v.z *= 1.2; v.y *= 1 - 0.12 * v.z; }), { c: A, top: A2 }), B(0.55, [0, -0.14, 0.24], [0.95, 0.95, 1.1], '#fff0dc'), part(ball(0.52, 24), { p: [0, 0.62, 0.62], c: A, top: A2 }),
    part(puffy([[0, 0], [-0.34, -0.75], [0, -0.62], [0.34, -0.75]], { depth: 0.06, bevel: 0.05, round: false }), { p: [0, -0.02, -0.68], r: [Math.PI / 2 - 0.35, 0, 0], c: A, top: A2 }),
    part(deform(ball(0.34, 18), (v) => { v.z *= 1.75; v.x *= 1 - 0.3 * v.z; v.y *= 0.55; }), { p: [0, 0.6, 1.3], c: O, top: '#ffd35e' }), part(deform(ball(0.3, 16), (v) => { v.z *= 1.55; v.x *= 1 - 0.3 * v.z; v.y *= v.y < 0 ? 0.9 : 0.3; }), { p: [0, 0.5, 1.2], c: '#f58a1f' }),
    ...cheeks(0.42, 0.52, 0.95, 0.11, '#ff4f6d'), part(lathe([[0.42, 0], [0.45, 0.1], [0.44, 0.22], [0.52, 0.34], [0.42, 0.44], [0, 0.46]], { seg: 20, steps: 12, sharp: true }), { p: [0, 0.98, 0.54], r: [-0.12, 0, 0], c: N, top: '#4c78e0' }), part(ball(0.42, 16), { p: [0, 1.04, 0.92], r: [0.25, 0, 0], s: [1, 0.12, 0.75], c: '#1f3a86' }), part(rbox(0.22, 0.16, 0.06, 0.04), { p: [0, 1.22, 1.02], c: '#ffd84f' }),
    T([[-0.55, 0.45, 0.1], [0, 0.72, -0.05], [0.62, 0.1, 0.1], [0.68, -0.4, 0.1]], 0.05, '#8c4a2c'), part(rbox(0.28, 0.62, 0.8, 0.1), { p: [0.78, -0.42, 0.05], c: '#a85a32', top: '#d98a4f' }), part(rbox(0.1, 0.34, 0.86, 0.05), { p: [0.92, -0.24, 0.05], c: '#8c4a2c' }), B(0.07, [0.98, -0.36, 0.05], 1, '#ffd84f', undefined, 8), part(rbox(0.05, 0.4, 0.55, 0.03), { p: [0.74, -0.02, 0.05], r: [0.25, 0, 0], c: '#ffffff' }),
    part(rbox(0.66, 0.42, 0.06, 0.03), { p: [0, 0.2, 1.72], r: [-0.12, 0, 0.1], c: '#fffaf0' }), part(heart(0.1, { bevelSegments: 1 }), { p: [0, 0.2, 1.76], c: '#ff4f6d' })];
  for (const s of [-1, 1]) { b.push(T([[s * 0.25, -0.6, -0.1], [s * 0.27, -0.95, -0.25]], 0.05, O, undefined, { seg: 5, sides: 6 })); for (const k of [-1, 0, 1]) b.push(T([[s * 0.27, -0.97, -0.25], [s * 0.27 + k * 0.13, -1.02, -0.05]], 0.045, O, undefined, { seg: 4, sides: 6 })); }
  add(g, join(b)); const e = eyes({ r: 0.17, gap: 0.46, iris: '#3b2314', seed: 6, turn: 0.35 }); e.position.set(0, 0.74, 1.05); g.add(e);
  const wg = join([part(puffy([[0, 0.3], [0.8, 0.5], [1.7, 0.35], [2.0, 0.0], [1.75, -0.15], [1.6, -0.35], [1.25, -0.35], [1.05, -0.6], [0.7, -0.5], [0.4, -0.65], [0, -0.45]], { depth: 0.08, bevel: 0.06, curveSegments: 50 }), { c: (x) => new THREE.Color(A).lerp(new THREE.Color(N), smooth(1.0, 1.8, x)) }), part(puffy([[0, 0.2], [0.6, 0.3], [1.0, 0.1], [0.6, -0.2], [0, -0.2]], { depth: 0.08, bevel: 0.05 }), { p: [0, 0, 0.08], c: A2 })]).rotateX(Math.PI / 2 - 0.2);
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.5, 0.25, 0); add(w, wg, clay(null, { doubleSide: true })).scale.x = s; g.add(w); return w; });
  return { g, eyes: e, wings, flap(t, rate = 7, amp = 0.6, base = 0.15) { const a = base + Math.sin(t * rate) * amp; wings[0].rotation.z = -a; wings[1].rotation.z = a; } };
}

/* ---------- little folk, used for crews, passengers and the cheering crowd (one mesh each) ---------- */
const beads = (x, y, z, r) => [-1, 1].flatMap((s) => [part(ball(r, 7), { p: [s * x, y, z], s: [0.9, 1.2, 0.6], c: '#20131f' }), part(bead(r * 0.42), { p: [s * x + r * 0.25, y + r * 0.45, z + r * 0.5], c: '#ffffff' })]);
export function critter(kind) {
  const K = { bunny: ['#f3a9c4', '#ffe1ea', '#ffffff', '#4fc3f7'], bear: ['#a8623c', '#dc9a62', '#ffe2bd', '#ff5f7e'], fox: ['#ef6a2c', '#ffa55c', '#fff1e0', '#5fd86b'], penguin: ['#2d3f86', '#5a78d0', '#ffffff', '#ffb52e'], frog: ['#3fae55', '#9be36a', '#f2ffd0', '#9a6bff'], cat: ['#8a7be0', '#c6bbff', '#fff3e6', '#ffd447'] }[kind], [A, A2, W, S] = K;
  const p = [part(ball(0.4, 12), { p: [0, 0.48, 0], s: [1, 1.05, 0.9], c: A, top: A2 }), B(0.3, [0, 0.45, 0.13], [0.95, 1.05, 0.9], W, undefined, 9), part(ball(0.46, 14), { p: [0, 1.12, 0.02], s: [1.08, 0.95, 0.98], c: A, top: A2 }), ...beads(0.19, 1.18, 0.41, 0.065), ...cheeks(0.31, 1.02, 0.34, 0.075, '#ff8f9f', 6), part(new THREE.TorusGeometry(0.3, 0.075, 5, 12), { p: [0, 0.78, 0.02], r: [Math.PI / 2, 0, 0], c: S }), part(rbox(0.13, 0.3, 0.06, 0.03, 1), { p: [0.14, 0.62, 0.33], r: [-0.15, 0, 0.15], c: S })];
  for (const s of [-1, 1]) p.push(T([[s * 0.32, 0.62, 0.05], [s * 0.55, 0.85, 0.1], [s * 0.64, 1.22, 0.12]], (t) => 0.12 - 0.02 * t, A, A2, { seg: 4, sides: 6 }), B(0.17, [s * 0.18, 0.09, 0.1], [1, 0.65, 1.45], A2, undefined, 7));
  if (kind === 'penguin') p.push(part(new THREE.ConeGeometry(0.1, 0.26, 8), { p: [0, 1.06, 0.55], r: [Math.PI / 2, 0, 0], c: '#ffa126' }), B(0.36, [0, 1.1, 0.13], [1, 0.9, 0.98], W, undefined, 14), ...beads(0.17, 1.2, 0.47, 0.06));
  else p.push(B(0.15, [0, 1.02, 0.42], [1.2, 0.85, 0.7], W, undefined, 7), B(0.05, [0, 1.08, 0.53], [1.3, 1, 1], '#5a2a3a', undefined, 8), part(tube([[-0.08, 0.98, 0.53], [0, 0.94, 0.54], [0.08, 0.98, 0.53]], 0.015, { seg: 4, sides: 4 }), { c: '#5a2a3a' }));
  for (const s of [-1, 1]) {
    if (kind === 'bunny') p.push(T([[s * 0.17, 1.45, 0], [s * 0.24, 1.85, -0.05], [s * 0.34, 2.12, 0.02]], (t) => 0.11 - 0.02 * t, A, A2, { seg: 4, sides: 6 }), B(0.06, [s * 0.24, 1.78, 0.05], [0.9, 3, 0.6], '#ff8fb5', undefined, 8));
    if (kind === 'bear') p.push(B(0.17, [s * 0.34, 1.47, 0], [1, 1, 0.6], A, A2, 10), B(0.1, [s * 0.34, 1.47, 0.08], [1, 1, 0.5], W, undefined, 8));
    if (kind === 'fox' || kind === 'cat') p.push(part(new THREE.ConeGeometry(0.18, 0.4, 9), { p: [s * 0.29, 1.56, 0], r: [0, 0, -s * 0.28], s: [1, 1, 0.6], c: A, top: kind === 'fox' ? '#5a2a3a' : A2 }));
    if (kind === 'frog') p.push(B(0.17, [s * 0.24, 1.5, 0.16], 1, A, A2, 10), B(0.1, [s * 0.24, 1.52, 0.27], [1, 1, 0.6], '#fff', undefined, 8), B(0.055, [s * 0.24, 1.52, 0.33], [1, 1.2, 0.6], '#20131f', undefined, 6));
  }
  if (kind === 'fox') p.push(T([[0, 0.25, -0.3], [0.2, 0.35, -0.65], [0.4, 0.75, -0.75]], (t) => 0.1 + 0.12 * Math.sin(t * 2.6), A, W, { seg: 8, sides: 8 }));
  if (kind === 'cat') p.push(T([[0, 0.25, -0.3], [-0.15, 0.35, -0.6], [-0.25, 0.85, -0.6]], 0.07, A, A2, { seg: 8, sides: 7 }));
  if (kind === 'penguin') p.push(part(cyl(0.2, 0.26, 0.2, 12), { p: [0, 1.62, 0], c: '#ff5f7e' }), B(0.09, [0, 1.76, 0], 1, '#fff', undefined, 8));
  if (kind === 'bear') p.push(part(new THREE.ConeGeometry(0.2, 0.42, 12), { p: [0, 1.72, 0], c: '#38c6f4', top: '#fff' }));
  return join(p);
}
export function sheep() {
  const p = [], bl = blob(1, { detail: 2, lumps: 0.1, freq: 2.4, seed: 3 }), bs = blob(1, { detail: 1, lumps: 0.1, freq: 2.4, seed: 4 });
  for (const [x, y, z, s] of [[0, 0.85, 0, 0.62], [0.28, 0.95, -0.35, 0.44], [-0.28, 0.95, -0.35, 0.44], [0.32, 0.85, 0.28, 0.42], [-0.32, 0.85, 0.28, 0.42], [0, 1.2, -0.08, 0.46], [0, 0.75, -0.62, 0.36], [0, 1.18, 0.42, 0.3]]) p.push(part(s > 0.43 ? bl : bs, { p: [x, y, z], s, c: '#d9c8f5', top: '#ffffff' }));
  p.push(part(ball(0.34, 12), { p: [0, 0.98, 0.72], s: [0.95, 1.08, 0.9], c: '#6a55a8', top: '#9a86d8' }), B(0.22, [0, 0.82, 0.92], [1.05, 0.75, 0.7], '#c7b6f2', undefined, 9), ...beads(0.15, 1.05, 0.98, 0.065), ...cheeks(0.23, 0.9, 0.95, 0.07, '#ff8f9f', 6), part(tube([[-0.07, 0.8, 1.07], [0, 0.76, 1.08], [0.07, 0.8, 1.07]], 0.015, { seg: 4, sides: 4 }), { c: '#4a3580' }), part(bs, { p: [0, 1.32, 0.66], s: 0.23, c: '#efe4ff', top: '#ffffff' }));
  for (const s of [-1, 1]) { p.push(part(ball(0.16, 10), { p: [s * 0.38, 1.05, 0.66], r: [0, 0, -s * 0.4], s: [1.3, 0.6, 0.6], c: '#7a66ba', top: '#ffb5d0' })); for (const z of [0.32, -0.4]) p.push(part(cyl(0.1, 0.12, 0.42, 9), { p: [s * 0.27, 0.21, z], c: '#5a4796', top: '#8a76c8' })); }
  return join(p);
}

/* ---------- sun and sleepy moon (sky objects, no fog) ---------- */
const skyMat = (tag, e, k) => { const m = clay(null, { rough: 0.9, rim: 0.25, emissive: e, emissiveIntensity: k, tag }); m.fog = false; return m; };
export function sunFace() {
  const g = new THREE.Group(), f = [part(ball(1, 48), { s: [1, 1, 0.5], c: '#ffb02a', top: '#ffe266' }), part(tube([[-0.42, -0.14, 0.45], [-0.24, -0.36, 0.46], [0, -0.44, 0.46], [0.24, -0.36, 0.46], [0.42, -0.14, 0.45]], 0.032, { seg: 20, sides: 8 }), { c: '#a8431f' }), B(0.075, [-0.44, -0.12, 0.44], 1, '#a8431f', undefined, 10), B(0.075, [0.44, -0.12, 0.44], 1, '#a8431f', undefined, 10), B(0.13, [0, -0.04, 0.52], [1, 0.85, 0.7], '#ff9a3d', '#ffc04a', 14), B(0.18, [-0.58, -0.08, 0.36], [1, 0.7, 0.35], '#ff7a5c', undefined, 14), B(0.18, [0.58, -0.08, 0.36], [1, 0.7, 0.35], '#ff7a5c', undefined, 14)];
  for (const s of [-1, 1]) f.push(part(tube([[s * 0.15, 0.51, 0.44], [s * 0.28, 0.53, 0.43], [s * 0.41, 0.44, 0.42]], 0.028, { seg: 8, sides: 6 }), { c: '#d9651f' }));
  add(g, join(f), skyMat('sun', '#ffb43a', 0.5), { cast: false, receive: false });
  const rays = add(g, join(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, L = i % 2 ? 0.34 : 0.5; return part(puffy([[-0.16, 0], [-0.13, L * 0.5], [0, L], [0.13, L * 0.5], [0.16, 0]], { depth: 0.08, bevel: 0.05 }), { p: [Math.cos(a) * 1.13, Math.sin(a) * 1.13, -0.1], r: [0, 0, a - Math.PI / 2], c: '#ff9a2e', top: i % 2 ? '#ffd24a' : '#ffc23a' }); })), skyMat('sun', '#ffb43a', 0.5), { cast: false, receive: false });
  const e = eyes({ r: 0.15, gap: 0.52, iris: '#7a3a14', seed: 7, turn: 0.1 }); e.position.set(0, 0.2, 0.47); e.traverse((o) => { if (o.isMesh) o.material = skyMat('sunEye', '#000000', 1); }); g.add(e); return { g, rays, eyes: e };
}
export function moonFace() {
  const g = new THREE.Group(), pts = []; for (let i = 0; i <= 14; i++) { const a = lerp(-1.95, 1.95, i / 14); pts.push([-Math.cos(a) * 0.72 + 0.2, Math.sin(a) * 0.95, 0]); }
  const p = [part(tube(pts, (t) => 0.07 + 0.36 * Math.pow(Math.sin(t * Math.PI), 1.1), { seg: 40, sides: 18 }), { c: '#ffe08a', top: '#fff8d8' }), B(0.17, [0.02, -0.05, 0.12], [1.15, 0.9, 0.9], '#ffd98a', undefined, 12), B(0.1, [-0.28, -0.24, 0.34], [1.2, 0.8, 0.4], '#ff9fae', undefined, 10),
    part(tube([[-0.36, 0.13, 0.38], [-0.27, 0.07, 0.4], [-0.16, 0.13, 0.36]], 0.024, { seg: 8, sides: 6 }), { c: '#7a4a7f' }), part(tube([[-0.16, -0.27, 0.36], [-0.08, -0.33, 0.34], [0.02, -0.29, 0.28]], 0.022, { seg: 8, sides: 6 }), { c: '#7a4a7f' }),
    part(tube([[0.28, 0.78, 0], [0.12, 1.16, 0], [0.5, 1.4, 0], [0.98, 1.1, 0], [1.05, 0.82, 0]], (t) => 0.27 * (1 - t) + 0.05, { seg: 24, sides: 14 }), { c: '#4a5fd8', top: '#8f7bff' }), part(new THREE.TorusGeometry(0.27, 0.085, 10, 20), { p: [0.27, 0.8, 0], r: [Math.PI / 2, 0.25, 0], c: '#fff' }), B(0.12, [1.06, 0.74, 0], 1, '#fff', undefined, 12)];
  add(g, join(p), skyMat('moon', '#ffd98a', 0.45), { cast: false, receive: false }); return { g };
}
