// Jungle Dash: plants. Leaves are thin bent sheets (cheap, drawn double-sided); trunks and canopies are lumpy clay.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, rng, noise3, blob, tube, lathe, puffy, clay } from '../../kit.js';
import { part, ball, cyl, rbox, join as fuse, petal } from '../meadow/sculpt.js';
import { flowerParts } from './folk.js';

const J0 = { jitter: 0 }, C = (h) => new THREE.Color(h), join = (...l) => fuse(l);
/** material for every leafy thing: both sides, gentle wind */
export const leafMat = (sway = 0.05, h = 2, tag = '') => clay(null, { doubleSide: true, rough: 0.55, rim: 0.3, sway, swayHeight: h, tag });
/**
 * One leaf along +Z, starting at the origin, bending down with `droop`, V-shaped with `fold`.
 * width(t) 0..1 ; cuts: number of notches per side (monstera, palm); cutDepth 0..1
 */
export function leaf(len = 2, w = 0.8, { seg = 9, droop = 0.6, rise = 0.5, fold = 0.25, wave = 0, cuts = 0, cutDepth = 0.5, width = (t) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * Math.pow(t, 0.72))), 0.8), c = ['#0f7a4a', '#2fc05a', '#b6f06a'], vein = '#d8ff9a', stem = 0, fine = false } = {}) {
  const P = [], K = [], I = [], a = C(c[0]), b = C(c[1]), d = C(c[2]), v = C(vein), q = new THREE.Color(), n = cuts ? cuts * 3 : seg, U = fine ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1], Q = U.length;
  const at = (t) => { const s = stem + t * len; return [rise * s - droop * s * s / (len + stem), s * (1 - 0.12 * droop * t * t)]; };
  for (let i = 0; i <= n; i++) {
    const t = i / n, [y, z] = at(t); let ww = width(t) * w / 2; if (cuts && i % 3 === 0 && i > 0 && i < n) ww *= 1 - cutDepth; const back = cuts ? (i % 3 === 0 ? 0 : i % 3 === 1 ? 0.1 : 0.34) * len / cuts : 0;
    for (const u of U) { const k = Math.abs(u); P.push(u * ww, y + k * ww * fold * (k < 1 ? 1 : 0.8) + wave * ww * Math.sin(t * 13 + (u > 0 ? 1.5 : 0)) * k, z + (k > 0.6 ? back : 0)); q.copy(a).lerp(b, smooth(0, 0.6, t * 0.7 + k * 0.35)).lerp(d, smooth(0.45, 1.15, t * 0.75 + k * 0.4)); if (u === 0) q.lerp(v, 0.6); K.push(q.r, q.g, q.b); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < Q - 1; j++) { const o = i * Q + j; I.push(o, o + Q, o + 1, o + 1, o + Q, o + Q + 1); }
  if (stem) { const o = P.length / 3; for (const [t, r] of [[-1, 0.03], [0, 0.022]]) { const s = t < 0 ? 0 : stem, y = rise * s - droop * s * s / (len + stem); for (const [x, yy] of [[-r * 2, 0], [r * 2, 0], [0, r * 2]]) { P.push(x * w, y + yy * w, s); K.push(b.r, b.g, b.b); } } for (let j = 0; j < 3; j++) { const m = (j + 1) % 3; I.push(o + j, o + 3 + j, o + m, o + m, o + 3 + j, o + 3 + m); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i); if (up < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); }
  return g;
}
const GREENS = [['#0e7350', '#27b862', '#aeea62'], ['#0b6a5c', '#1fae7c', '#8ff0a0'], ['#1a7a35', '#4cc545', '#d2f562']];
/** rosette of leaves. list: [count, length, width, pitch, opts] rings */
const rosette = (rings, seed = 1) => { const r = rng(seed), L = []; for (const [n, len, w, pitch, o] of rings) for (let i = 0; i < n; i++) L.push(part(leaf(len * r.range(0.86, 1.12), w, o), { r: [-(pitch + r.range(-0.12, 0.12)), 0, r.range(-0.1, 0.1)], yaw: (i + r.range(-0.2, 0.2)) / n * TAU + n, ...J0 })); return L; };
export const fern = (k = 0) => join(rosette([[6, 1.35, 0.5, 0.35, { cuts: 4, cutDepth: 0.62, droop: 0.9, rise: 0.7, fold: 0.1, c: GREENS[k] }], [3, 1.0, 0.42, 0.9, { cuts: 4, cutDepth: 0.62, droop: 0.7, rise: 0.6, fold: 0.1, c: GREENS[k] }]], 3 + k));
export const banana = (k = 0) => join(part(tube([[0, 0, 0], [0.04, 0.6, 0], [0, 1.2, 0.02]], (t) => 0.2 - 0.07 * t, { seg: 6, sides: 9 }), { c: '#5f9a3a', top: '#b4d85a', ...J0 }), rosette([[5, 2.5, 0.95, 0.55, { seg: 9, droop: 1.0, rise: 0.75, fine: true, fold: 0.22, wave: 0.12, stem: 0.4, c: GREENS[k] }], [3, 2.1, 0.8, 1.05, { seg: 8, droop: 0.65, rise: 0.6, fold: 0.25, wave: 0.12, stem: 0.4, c: GREENS[k] }]], 7 + k).map((g) => g.translate(0, 1.0, 0)));
export const monsteraLeaf = (k = 0, s = 1, fine = false) => leaf(1.7 * s, 1.75 * s, { fine, cuts: 5, cutDepth: 0.55, droop: 0.65, rise: 0.35, fold: 0.18, c: GREENS[k], stem: 0.7 * s, width: (t) => Math.pow(Math.sin(Math.PI * clamp(0.18 + 0.82 * Math.pow(t, 0.95))), 0.7) });
export const monstera = (k = 1, fine = false) => join([0, 1, 2, 3, 4, 5, 6].map((i) => part(monsteraLeaf(k, 0.8 + 0.12 * ((i * 5) % 4), fine), { r: [-(0.55 + 0.12 * (i % 3)), 0, 0.12 * ((i % 3) - 1)], yaw: i * TAU / 7 + 0.2 * (i % 2), ...J0 })));
/** big round lily-like leaf (taro) */
export const taro = (k = 2) => join([0, 1, 2, 3, 4].map((i) => part(leaf(1.35, 1.25, { seg: 7, droop: 1.15, rise: 0.8, fold: 0.12, stem: 0.95, c: GREENS[k], vein: '#ff9ac8', width: (t) => Math.pow(Math.sin(Math.PI * clamp(0.2 + 0.8 * Math.pow(t, 0.9))), 0.6) }), { r: [-(0.6 + 0.15 * (i % 2)), 0, 0], yaw: i * TAU / 5 + 0.3, ...J0 })));
export const grass = (k = 0) => join([...Array(6)].map((_, i) => part(leaf(0.62 + 0.1 * (i % 3), 0.1, { seg: 3, droop: 0.7, rise: 0.5, fold: 0.1, c: GREENS[(k + 2) % 3], vein: '#c8f27a' }), { r: [-(0.75 + 0.2 * (i % 3)), 0, 0], yaw: i * 1.05 + k, ...J0 })));
/** pink and gold rosette */
export const bromeliad = (c = ['#d01576', '#ff4f97', '#ffd06a']) => join(rosette([[9, 0.95, 0.3, 0.45, { seg: 3, droop: 0.6, rise: 0.5, fold: 0.35, c: ['#127a50', '#38b860', '#ff8fb4'], vein: '#ff9ac8' }], [7, 0.62, 0.25, 0.95, { seg: 3, droop: 0.5, rise: 0.5, fold: 0.4, c, vein: c[2] }]], 5), part(ball(0.12, 6), { p: [0, 0.35, 0], s: [1, 1.8, 1], c: c[2], top: '#fff2b0', ...J0 }));
/** hibiscus on a short bush */
export const hibiscus = (c = '#ff3d8f', n = 3) => join([...Array(6)].map((_, i) => part(leaf(0.75, 0.45, { seg: 3, droop: 0.6, rise: 0.4, c: GREENS[1] }), { r: [-(0.4 + 0.3 * (i % 2)), 0, 0], yaw: i * 1.05, ...J0 })), [[0.05, 0.78, 0.12, 0], [-0.42, 0.52, 0.2, -0.7], [0.42, 0.46, 0.3, 0.7]].slice(0, n - 1).map(([x, y, z, yw], i) => [part(tube([[0, 0, 0], [x * 0.6, y * 0.6, z * 0.5], [x, y, z]], 0.03, { seg: 4, sides: 5 }), { c: '#2f9a4a', ...J0 }), flowerParts([x, y, z + 0.04], 0.36 - 0.05 * i, c, [-0.45, yw, i])]));
/** tall jungle giant: flaring roots, ribs and moss. Height h; canopy separate */
export function trunk(h = 14, r = 0.9, seed = 1, c = ['#5a3a4a', '#9a5f4a', '#d09a68']) {
  const n = 5 + (seed % 3), g = new THREE.CylinderGeometry(1, 1, h, 26, 10, true); const p = g.attributes.position, a = C(c[0]), b = C(c[1]), d = C(c[2]), m = C('#4fb84a'), K = new Float32Array(p.count * 3), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x0 = p.getX(i), z0 = p.getZ(i), y = p.getY(i) + h / 2, t = y / h, an = Math.atan2(z0, x0), root = Math.pow(1 - clamp(t * 3.4), 2), rib = Math.pow(0.5 + 0.5 * Math.cos(an * n + seed + t * 1.2), 3); const R = r * (0.62 + 0.38 * Math.pow(1 - t, 1.5) + 0.12 * noise3(x0 * 2 + seed, y * 0.5, z0 * 2) + rib * (0.14 + 1.9 * root) + 0.45 * root + 0.5 * smooth(0.86, 1, t)); const bend = Math.sin(t * 2.4 + seed) * 0.5 * t * r;
    p.setXYZ(i, Math.cos(an) * R + bend, y - 0.35, Math.sin(an) * R); q.copy(a).lerp(b, smooth(0, 0.5, t + rib * 0.35)).lerp(d, rib * 0.5 * smooth(0, 0.3, t)); q.lerp(m, smooth(0.2, 0.55, noise3(x0 * 1.6 + seed * 3, y * 0.4, z0 * 1.6)) * 0.75); K[i * 3] = q.r; K[i * 3 + 1] = q.g; K[i * 3 + 2] = q.b; }
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals();
  // close the seam in the shading
  const N = g.attributes.normal; for (let j = 0; j <= 10; j++) { const u = j * 27, w = u + 26; const nx = N.getX(u) + N.getX(w), ny = N.getY(u) + N.getY(w), nz = N.getZ(u) + N.getZ(w), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(u, nx / l, ny / l, nz / l); N.setXYZ(w, nx / l, ny / l, nz / l); }
  return g;
}
/** crown of a jungle giant: soft puffs with big leaves sticking out all over */
export const canopy = (seed = 1, c = ['#0a5f55', '#1fa862', '#8fe05a'], puffs = 4, leaves = 12, detail = 3) => { const r = rng(seed), L = [], S = []; for (let i = 0; i < puffs; i++) { const a = i * 2.4 + seed, d = i ? r.range(1.5, 2.5) : 0, s = i ? r.range(1.3, 1.9) : 2.3, p = [Math.cos(a) * d, r.range(-0.4, 0.4) + (i ? 0 : 0.7), Math.sin(a) * d]; S.push([p, s]); L.push(part(blob(s, { detail, lumps: 0.1, freq: 2.2, seed: seed * 3 + i, squash: 0.62 }), { p, c: (x, y, z, nx, ny) => C(c[0]).lerp(C(c[1]), smooth(-0.7, 0.3, ny)).lerp(C(c[2]), smooth(0.3, 1, ny + 0.2 * noise3(x * 2, y * 2, z * 2))) })); }
  const lf = [leaf(1.15, 0.72, { seg: 3, droop: 0.9, rise: 0.25, fold: 0.2, c }), leaf(1.35, 0.95, { cuts: 2, cutDepth: 0.5, droop: 0.9, rise: 0.25, fold: 0.15, c })];
  for (let i = 0; i < leaves; i++) { const [p, s] = S[i % puffs], a = r() * TAU, y = r.range(-0.25, 0.85), q = Math.sqrt(1 - y * y), n = [Math.cos(a) * q, y, Math.sin(a) * q]; L.push(part(lf[i % 2], { p: [0, 0, 0], r: [-(y * 0.9), 0, r.range(-0.4, 0.4)], yaw: Math.PI / 2 - a, s: r.range(0.8, 1.25), ...J0 }).translate(p[0] + n[0] * s * 0.93, p[1] + n[1] * s * 0.58, p[2] + n[2] * s * 0.93)); }
  return join(L); };
/** three plain lumps: what a crown throws as a shadow */
export const shade = () => join([[0, 0.4, 0, 2.3], [1.9, 0, 0.8, 1.6], [-1.5, 0, 1.3, 1.6], [-0.4, 0, -2, 1.6]].map(([x, y, z, k]) => part(new THREE.IcosahedronGeometry(k, 1), { p: [x, y, z], s: [1, 0.6, 1], c: '#000', ...J0 })));
/** leaning palm with coconuts. h height, lean sideways */
export function palm(h = 7, lean = 1.6, seed = 1, fronds = 9) {
  const r = rng(seed), top = [lean, h, 0], tr = tube([[0, -0.3, 0], [lean * 0.12, h * 0.35, 0.1], [lean * 0.5, h * 0.72, 0.05], top], (t) => 0.3 - 0.13 * t + 0.03 * Math.abs(Math.sin(t * h * 5)) + 0.12 * Math.pow(1 - t, 6), { seg: 20, sides: 7 });
  return join(part(tr, { c: '#a06a48', top: '#f0c98a' }), [...Array(fronds)].map((_, i) => part(leaf(2.9 * r.range(0.85, 1.1), 1.15, { cuts: 9, cutDepth: 0.72, droop: 1.25 + 0.35 * (i % 2), rise: 0.75, fold: -0.18, c: GREENS[i % 2 ? 0 : 2], width: (t) => Math.pow(Math.sin(Math.PI * clamp(0.12 + 0.85 * t)), 0.6) }), { p: top, r: [-(0.12 + 0.3 * (i % 3)), 0, 0], yaw: i / fronds * TAU + r.range(-0.15, 0.15), ...J0 })), [0, 1, 2, 3].map((i) => part(ball(0.24, 7), { p: [top[0] + Math.cos(i * 1.7) * 0.32, top[1] - 0.22, Math.sin(i * 1.7) * 0.32], c: '#7a452e', top: '#b8764a', ...J0 })));
}
/** hanging vine: rope with leaves and a few flowers, from y = 0 down to -L */
export function vine(L = 5, seed = 1, flowers = true) { const r = rng(seed), P = []; for (let i = 0; i <= 5; i++) P.push([r.range(-0.18, 0.18) * (i ? 1 : 0), -L * i / 5, r.range(-0.12, 0.12)]); const n = Math.round(L * 2.4);
  return join(part(tube(P, 0.055, { seg: 14, sides: 5 }), { c: '#1f8a4a', top: '#4fb04a', ...J0 }), [...Array(n)].map((_, i) => part(leaf(0.42, 0.3, { seg: 3, droop: 0.9, rise: 0, c: GREENS[i % 3] }), { p: [0, -L * (i + 0.6) / n, 0], r: [0.35, 0, 0], yaw: i * 2.4, ...J0 })), flowers ? [0.45, 0.98].map((q, i) => flowerParts([0, -L * q, 0.1], 0.26, i ? '#ff3d8f' : '#ffb52e', [0.1, 0.4 - i, 0])) : []); }
/** bird of paradise flower: orange crest on a beak */
export const paradise = () => join([0, 1, 2, 3].map((i) => part(leaf(1.2, 0.42, { seg: 5, droop: 0.6, rise: 0.4, c: GREENS[1] }), { r: [-(0.85 + 0.1 * i), 0, 0], yaw: i * 1.6, ...J0 })), [[0.1, 1.5, 0.1, 0.4], [-0.25, 1.15, 0.1, -0.6]].map(([x, y, z, yw]) => [part(tube([[0, 0, 0], [x * 0.7, y * 0.6, 0], [x, y, z]], 0.04, { seg: 5, sides: 6 }), { c: '#2f9a4a', ...J0 }), part(petal(0.75, 0.2, { seg: 3 }), { p: [x, y, z], r: [1.2, 0, 0], yaw: yw, c: '#1f9a70', top: '#ff3d8f', ...J0 }), [0, 1, 2].map((i) => part(petal(0.62, 0.2, { seg: 3 }), { p: [x, y, z], r: [0.1 + i * 0.35, 0, 0], yaw: yw, c: '#ff7a1f', top: '#ffd23f', ...J0 })), part(petal(0.5, 0.13, { seg: 2 }), { p: [x, y, z], r: [0.85, 0, 0], yaw: yw, c: '#3a4fe0', ...J0 })]));
/** chunky mossy rock, about 1 across */
export const rock = (seed = 1, c = ['#7a6a9a', '#c79a86', '#f2cf9c'], moss = true) => part(blob(1, { detail: 6, lumps: 0.32, freq: 1.5, seed, squash: 0.72 }), { p: [0, 0.35, 0], c: (x, y, z, nx, ny) => { const q = C(c[0]).lerp(C(c[1]), smooth(-0.5, 0.2, y)).lerp(C(c[2]), smooth(0.1, 0.8, y)); return moss ? q.lerp(C('#6fcf4a'), smooth(0.55, 0.85, ny + 0.3 * noise3(x * 3, y * 3, z * 3)) * 0.9) : q; } });
/** giant lily pad (radius 1) with a turned-up rim */
export const pad = (flower = false) => { const g = new THREE.CircleGeometry(1, 30, 0.22, TAU - 0.44), ring = lathe([[0, 0], [0.7, 0.01], [0.95, 0.03], [1.02, 0.16], [0.98, 0.17], [0.93, 0.08], [0.6, 0.05], [0, 0.04]], { seg: 28, steps: 14 }); g.dispose(); return join(part(ring, { c: (x, y, z) => { const a = Math.atan2(z, x), q = Math.hypot(x, z); return q > 0.96 ? '#ff7fae' : C('#1f9f58').lerp(C('#a4ec62'), 0.25 + 0.5 * Math.pow(Math.abs(Math.sin(a * 6)), 3) + 0.25 * q); }, ...J0 }), flower ? [part(ball(0.13, 8), { p: [0.3, 0.2, 0.1], c: '#ffd23f', ...J0 }), [0, 1].flatMap((k) => [...Array(7 - k * 2)].map((_, i) => part(petal(0.42 - k * 0.1, 0.2, { seg: 3, curl: 0.5 }), { p: [0.3, 0.08, 0.1], r: [1.05 - k * 0.45, 0, 0], yaw: i * TAU / (7 - k * 2) + k, c: k ? '#fff0f6' : '#ff7fb8', top: k ? '#ffffff' : '#ffc6de', ...J0 })))] : []); };
/** bunch of bananas hanging from the origin, all gold */
export const bananaGeo = (() => { let g; return () => g ??= part(tube([[0, 0.28, -0.1], [0.0, 0.16, 0.05], [0, -0.04, 0.1], [0, -0.24, 0.02], [0, -0.34, -0.1]], (t) => 0.105 * Math.pow(Math.sin(Math.PI * clamp(0.1 + 0.8 * t)), 0.6), { seg: 14, sides: 7 }), { c: (x, y) => (y > 0.27 || y < -0.36 ? '#8a5a1e' : C('#ffb014').lerp(C('#ffe94f'), smooth(-0.3, 0.25, y))), ...J0 }); })();
export const bananaBunch = (n = 9) => join([...Array(n)].map((_, i) => part(bananaGeo(), { p: [0, -0.35 - Math.floor(i / 5) * 0.32, 0], r: [-0.5, 0, 0], yaw: (i % 5) * TAU / 5 + Math.floor(i / 5) * 0.6, ...J0 }).translate(Math.sin((i % 5) * TAU / 5 + Math.floor(i / 5) * 0.6) * 0.16, 0, Math.cos((i % 5) * TAU / 5 + Math.floor(i / 5) * 0.6) * 0.16)), part(tube([[0, 0.4, 0], [0, -0.7, 0]], 0.07, { seg: 4, sides: 6 }), { c: '#5f8a2a', ...J0 }));
/** tropical fruit hanging on a stalk: k 0 papaya, 1 dragon fruit, 2 mango */
export const fruit = (k = 0) => join(part(tube([[0, 0.45, 0], [0.03, 0.2, 0], [0, 0, 0]], 0.03, { seg: 4, sides: 5 }), { c: '#4a8a2a', ...J0 }), part(lathe([[0, -0.62], [0.2, -0.52], [0.31, -0.28], [0.2, -0.05], [0, 0.03]], { seg: 16, steps: 14 }), { c: ['#ff8a2a', '#e8207a', '#ffb01f'][k], top: ['#ffe05a', '#ff7fb8', '#ff6a5a'][k], ...J0 }), k === 1 ? [...Array(9)].map((_, i) => part(petal(0.2, 0.1, { seg: 2 }), { p: [Math.sin(i * 2.4) * 0.24, -0.12 - (i % 3) * 0.15, Math.cos(i * 2.4) * 0.24], r: [0.5, 0, 0], yaw: i * 2.4, c: '#7ade5a', ...J0 })) : []);
