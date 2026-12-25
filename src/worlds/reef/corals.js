// Coral shapes. Baked with pale gradients so that one geometry can be tinted per instance.
import * as THREE from 'three';
import { part, ball, blob, lathe, puffy, deform, paint, rng, noise3, smooth, lerp, tube, TAU } from '../../kit.js';
import { V, join, pipe } from './util.js';

const base = '#7a5fa6', tip = '#ffffff';
const shade = (g, b = base, t = tip, j = 0.05) => paint(g, b, t, { jitter: j });

export function staghorn(seed = 1, depth = 3) {
  const r = rng(seed), out = [];
  const grow = (p, d, len, rad, k) => {
    const q = p.clone().addScaledVector(d, len), m = p.clone().lerp(q, 0.5).add(V(r.range(-1, 1), 0, r.range(-1, 1)).multiplyScalar(len * 0.1));
    out.push(pipe([p, m, q], [rad, rad * 0.88, rad * 0.74], 6)); if (!k) return;
    const n = k > 1 ? 3 : 2, a0 = r() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + r.range(-0.3, 0.3), e = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.85).add(d.clone().multiplyScalar(0.7)).add(V(0, 0.45, 0)).normalize(); grow(q, e, len * r.range(0.68, 0.86), rad * 0.74, k - 1); }
  };
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + r(); grow(V(Math.cos(a) * 0.1, -0.1, Math.sin(a) * 0.1), V(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5).normalize(), 0.62, 0.17, depth - 1); }
  return shade(join(out));
}
export function fan(seed = 1) {
  const r = rng(seed), out = [];
  const grow = (x, y, a, len, rad, k) => {
    const nx = x + Math.sin(a) * len, ny = y + Math.cos(a) * len, z = (v, w) => 0.16 * Math.sin(v * 1.6) + 0.05 * w;
    out.push(pipe([V(x, y, z(x, y)), V((x + nx) / 2 + Math.cos(a) * len * 0.06, (y + ny) / 2, z((x + nx) / 2, y)), V(nx, ny, z(nx, ny))], [rad, rad * 0.9, rad * 0.75], 4)); if (!k) return;
    const s = 0.34 + 0.05 * k; grow(nx, ny, a - s * r.range(0.7, 1.2), len * r.range(0.78, 0.92), rad * 0.76, k - 1); grow(nx, ny, a + s * r.range(0.7, 1.2), len * r.range(0.78, 0.92), rad * 0.76, k - 1); if (k > 3) grow(nx, ny, a + r.range(-0.12, 0.12), len * 0.85, rad * 0.8, k - 2);
  };
  grow(0, -0.1, 0, 0.5, 0.115, 5); return shade(join(out), '#8b4f9e', '#ffffff');
}
export function tubes(seed = 1) {
  const r = rng(seed), out = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, d = i ? 0.32 + 0.05 * i : 0, h = (1.7 - 0.17 * i) * r.range(0.8, 1.15), w = r.range(0.19, 0.26);
    const g = lathe([[w * 0.7, 0], [w * 0.82, h * 0.4], [w, h * 0.86], [w * 1.22, h * 0.97], [w * 1.05, h * 1.02], [w * 0.68, h * 0.93], [w * 0.5, h * 0.6]], { seg: 11, steps: 9 });
    g.deleteAttribute('uv'); paint(g, (x, y, z) => { const ri = Math.hypot(x, z), inn = ri < w * 0.75 && y > h * 0.55; return new THREE.Color(inn ? '#6b3a78' : '#8a63ad').lerp(new THREE.Color('#ffffff'), inn ? smooth(h * 0.7, h, y) * 0.4 : smooth(0, h, y)); });
    out.push(part(g, { p: [Math.cos(a) * d, -0.05, Math.sin(a) * d], r: [Math.sin(a) * d * 0.5, 0, -Math.cos(a) * d * 0.5] }));
  }
  return join(out);
}
export function brain(seed = 1, detail = 8) {
  const g = new THREE.IcosahedronGeometry(1, detail); let b = deform(g, () => {}); const p = b.attributes.position, v = V(), dark = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = noise3(v.x * 2.1 + seed * 7, v.y * 2.1, v.z * 2.1) + 0.4 * noise3(v.x * 4.3, v.y * 4.3 + seed, v.z * 4.3), w = Math.sin(n * 11), k = smooth(-0.75, 0.35, w); dark.push(k);
    v.multiplyScalar(0.93 + 0.085 * k + 0.05 * n); v.y *= 0.78; p.setXYZ(i, v.x, v.y, v.z);
  }
  b.computeVertexNormals(); const c = new Float32Array(p.count * 3), A = new THREE.Color('#7a5aa0'), B = new THREE.Color('#ffffff'), C = new THREE.Color();
  for (let i = 0; i < p.count; i++) { C.copy(A).lerp(B, 0.15 + 0.85 * dark[i] * smooth(-0.7, 0.75, p.getY(i))); c.set([C.r, C.g, C.b], i * 3); }
  b.setAttribute('color', new THREE.BufferAttribute(c, 3)); return b;
}
export function table(seed = 1) {
  const r = rng(seed), out = [];
  for (let k = 0; k < 3; k++) {
    const R = [1.45, 1.05, 0.7][k], y = 0.55 + k * 0.42, ox = [0, 0.35, -0.2][k], oz = [0, -0.2, 0.25][k];
    let g = lathe([[0.16, -0.5], [0.13, -0.2], [0.3, -0.05], [R * 0.7, 0.06], [R, 0.16], [R * 0.98, 0.25], [R * 0.6, 0.2], [0, 0.17]], { seg: 22, steps: 8 });
    g = deform(g, (v) => { const a = Math.atan2(v.z, v.x), q = Math.hypot(v.x, v.z) / R, w = 1 + 0.1 * q * Math.sin(a * 5 + k * 2 + seed) + 0.05 * q * Math.sin(a * 11); v.x *= w; v.z *= w; v.y += 0.07 * q * q * Math.sin(a * 4 + k); });
    out.push(part(g, { p: [ox, y, oz], c: '#7b62ab', top: '#fff5f0' }));
    for (let i = 0; i < 11 - k * 3; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.86; out.push(part(ball(0.07 * r.range(0.8, 1.5), 5), { p: [ox + Math.cos(a) * d, y + 0.24, oz + Math.sin(a) * d], s: [1, 1.5, 1], c: '#ffffff', top: '#fffbe0' })); }
  }
  return join(out);
}
export function fingers(seed = 1) {
  const r = rng(seed), out = [];
  for (let i = 0; i < 15; i++) { const a = i * 2.4, d = 0.15 * Math.sqrt(i) * 1.15, h = r.range(0.6, 1.15) * (1.25 - d), t = d * 0.55, w = r.range(0.13, 0.18), c = Math.cos(a), s = Math.sin(a);
    out.push(pipe([V(c * d, -0.1, s * d), V(c * (d + t * 0.4), h * 0.5, s * (d + t * 0.4)), V(c * (d + t), h, s * (d + t))], [w * 0.8, w, w * 1.12], 8)); }
  return shade(join(out), '#8354a5', '#ffffff');
}
export function lettuce(seed = 1) {
  const out = [], r = rng(seed);
  for (let k = 0; k < 4; k++) {
    const R = 1.15 - k * 0.24, g = new THREE.PlaneGeometry(1, 1, 36, 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = (p.getX(i) + 0.5) * TAU, q = p.getY(i) + 0.5, w = q * q; const rr = 0.1 + R * q * (1 + 0.1 * w * Math.sin(a * 7 + k)); p.setXYZ(i, Math.cos(a) * rr, 0.12 + k * 0.17 + (0.75 + k * 0.1) * w + 0.12 * w * Math.sin(a * 9 + k * 2), Math.sin(a) * rr); }
    g.computeVertexNormals(); g.deleteAttribute('uv'); paint(g, (x, y, z) => new THREE.Color('#7455a8').lerp(new THREE.Color('#ffffff'), smooth(0.2, 1, Math.hypot(x, z) / R))); out.push(part(g, { r: [r.range(-0.1, 0.1), r() * 6, r.range(-0.1, 0.1)] }));
  }
  return join(out);
}
export function buttons(seed = 1) { // daisy polyps on stems
  const r = rng(seed), out = [];
  for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 0.2 * Math.sqrt(i), h = r.range(0.45, 0.95), c = Math.cos(a) * d, s = Math.sin(a) * d;
    out.push(paint(pipe([V(c * 0.5, -0.1, s * 0.5), V(c, h * 0.6, s), V(c * 1.15, h, s * 1.15)], [0.06, 0.05, 0.07], 5), '#8d6bb5', '#e9d5ff'));
    out.push(part(ball(0.17, 7), { p: [c * 1.15, h + 0.04, s * 1.15], s: [1, 0.55, 1], c: '#ffd9ec', top: '#ffffff' }), part(ball(0.07, 5), { p: [c * 1.15, h + 0.12, s * 1.15], c: '#ffe27a' })); }
  return join(out);
}
export function anemone(seed = 1, n = 46) {
  const r = rng(seed), out = [part(lathe([[0.55, -0.15], [0.5, 0.1], [0.62, 0.42], [0.5, 0.52], [0, 0.46]], { seg: 20, steps: 12 }), { c: '#8c4a9c', top: '#ffd0e6' })];
  for (let i = 0; i < n; i++) { const a = i * 2.4, d = 0.6 * Math.sqrt((i + 0.5) / n), c = Math.cos(a), s = Math.sin(a), l = r.range(0.75, 1.05), t = 0.35 + d * 1.1;
    const g = pipe([V(c * d, 0.42, s * d), V(c * (d + t * 0.25), 0.42 + l * 0.45, s * (d + t * 0.25)), V(c * (d + t * 0.6), 0.42 + l * 0.8, s * (d + t * 0.6)), V(c * (d + t * 0.75), 0.42 + l, s * (d + t * 0.75))], [0.085, 0.078, 0.068, 0.085], 6);
    out.push(paint(g, (x, y) => new THREE.Color('#d98fd0').lerp(new THREE.Color('#ffffff'), smooth(0.42 + l * 0.3, 0.42 + l * 0.95, y)), null, { jitter: 0 })); }
  return join(out);
}
export function kelp(seed = 1, h = 9) {
  const r = rng(seed), out = [], P = []; const st = (y) => V(0.35 * Math.sin(y * 0.55 + seed), y, 0.3 * Math.cos(y * 0.45 + seed));
  for (let i = 0; i <= 10; i++) P.push(st(i / 10 * h - 0.2)); out.push(paint(pipe(P, P.map((_, i) => 0.11 - 0.006 * i), 5), '#3c6b3a', '#b7cf4b'));
  const leaf = puffy([[0, 0], [0.35, 0.2], [0.95, 0.26], [1.6, 0.12], [1.95, 0], [1.6, -0.1], [0.95, -0.2], [0.35, -0.16]], { depth: 0.02, bevel: 0.025, bevelSegments: 1, curveSegments: 14 });
  const bent = deform(leaf, (v) => { v.z += 0.12 * Math.sin(v.x * 3.5); v.y += 0.18 * v.x * v.x * 0.5; });
  for (let i = 1; i < 19; i++) { const y = i / 19 * h, q = st(y), a = i * 2.2 + r(), s = r.range(0.75, 1.15) * (1 - 0.35 * i / 19); const k = i / 19;
    out.push(part(bent, { p: q.toArray(), r: [0, a, 0.35], s, c: new THREE.Color('#2f7d4a').lerp(new THREE.Color('#8fc23f'), k), top: new THREE.Color('#6fb84a').lerp(new THREE.Color('#ffe066'), k) }), part(ball(0.12, 7), { p: [q.x + Math.cos(a) * 0.12, y, q.z - Math.sin(a) * 0.12], c: '#e8c24a' })); }
  return join(out);
}
export function grass(seed = 1) {
  const r = rng(seed), out = []; for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * 0.28, h = r.range(0.7, 1.5), l = r.range(0.1, 0.35), c = Math.cos(a), s = Math.sin(a);
    out.push(pipe([V(c * d, -0.1, s * d), V(c * (d + l * 0.3), h * 0.55, s * (d + l * 0.3)), V(c * (d + l), h, s * (d + l))], [0.05, 0.055, 0.02], 4)); }
  return shade(join(out), '#4f7fa0', '#ffffff');
}
export function urchin(seed = 1) {
  const out = [part(ball(0.32, 12), { c: '#5b3a8c', top: '#a06be0' })], v = V(), n = 44;
  for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 1.5, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; v.set(Math.cos(a) * q, y, Math.sin(a) * q); out.push(paint(pipe([v.clone().multiplyScalar(0.25), v.clone().multiplyScalar(0.72)], [0.045, 0.012], 4), () => '#8a55d6')); }
  return join(out);
}
function makeStar(c = '#ff8f5a', top = '#ffc56b', hi = false) {
  const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, d = i % 2 ? 0.42 : 1; pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
  const g = deform(puffy(pts, { depth: 0.06, bevel: 0.13, bevelSegments: hi ? 4 : 2, curveSegments: hi ? 60 : 30 }), (v) => { const d = Math.hypot(v.x, v.y); v.z *= 1.35 - 0.6 * Math.min(1, d); v.z -= 0.1 * d * d; });
  const out = [part(g, { c, top, jitter: 0.02 })]; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + Math.PI / 2; for (const d of [0.45, 0.66, 0.84]) out.push(part(ball(0.075 * (1.25 - d * 0.6), hi ? 9 : 5), { p: [Math.cos(a) * d, Math.sin(a) * d, 0.2 - 0.12 * d], c: '#fff0c8', jitter: 0 })); }
  return join(out); // faces +Z
}
function makeShell(c = '#ffb8c8') { // scallop, faces +Z, hinge at the bottom
  const pts = []; for (let i = 0; i <= 24; i++) { const a = lerp(-0.35, Math.PI + 0.35, i / 24), d = 1 + 0.05 * Math.cos(i * Math.PI); pts.push([Math.cos(a) * d, Math.sin(a) * d * 0.92 + 0.35]); } pts.push([-0.28, -0.32], [0.28, -0.32]);
  const g = deform(puffy(pts, { round: false, depth: 0.04, bevel: 0.05, bevelSegments: 1 }), (v) => { v.z += 0.3 * (1 - Math.min(1, (v.x * v.x + (v.y - 0.3) ** 2))); });
  const out = [part(g, { c, top: '#fff3ea' })]; for (let i = -3; i <= 3; i++) { const a = Math.PI / 2 + i * 0.36; out.push(part(tube([[0, -0.2, 0.18], [Math.cos(a) * 0.5, 0.1 + Math.sin(a) * 0.45, 0.4], [Math.cos(a) * 0.97, 0.33 + Math.sin(a) * 0.86, 0.1]], 0.05, { seg: 4, sides: 4 }), { c: '#ffffff', top: c })); }
  return join(out);
}
export function rock(seed = 1, c = '#6a5a9c', top = '#c59ad6') { return part(blob(1, { detail: 6, lumps: 0.42, freq: 1.5, seed, squash: 0.8 }), { c, top, jitter: 0.12 }); }
// the beach uses many of these: build each colour once (part() clones, so sharing is safe)
const memo = (fn) => { const c = new Map(); return (...a) => { const k = a.join(); if (!c.has(k)) c.set(k, fn(...a)); return c.get(k); }; };
export const star = memo(makeStar), shell = memo(makeShell);
