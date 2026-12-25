// Mushrooms, mushroom houses, trees, ferns, flowers, crystals, hollow log. All return geometry lists for fuse().
import * as THREE from 'three';
import { ball, cyl, rbox, blob, capsule, puffy, matrix, rng, noise3, lerp, smooth, clamp, TAU } from '../../kit.js';
import { P, fuse, surf, limb, puff, soft, petal } from './lume.js';

export const TONES = {
  coral: { top: '#f0355f', rim: '#ff8a72', spot: '#fff1d6', gill: '#ffb58a', glow: '#ff9a4a', stem: ['#b98ad6', '#ffe9d2'] },
  violet: { top: '#5f38dc', rim: '#b56cff', spot: '#8ff7ec', gill: '#f79af0', glow: '#f060e0', stem: ['#5a5fd0', '#e3d3ff'] },
  teal: { top: '#0a8f9c', rim: '#4fe6cf', spot: '#fff3a6', gill: '#a8ffea', glow: '#3ff0d8', stem: ['#3a78c8', '#d5fff2'] },
  magenta: { top: '#c01f9a', rim: '#ff6cc6', spot: '#ffe0f4', gill: '#ffc0d8', glow: '#ff6ac8', stem: ['#7a56cc', '#ffdff2'] },
  gold: { top: '#f58718', rim: '#ffd05a', spot: '#fff8e0', gill: '#ffe39a', glow: '#ffb82e', stem: ['#c07ab8', '#fff0cc'] },
  blue: { top: '#2a56e0', rim: '#62bcff', spot: '#d2fbff', gill: '#9ae8ff', glow: '#46ccff', stem: ['#5060cc', '#dcefff'] },
};
const _p = new THREE.Vector3(), _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), A = new THREE.Color(), B = new THREE.Color(), C = new THREE.Color(), D = new THREE.Color();

/** Point on the top of a cap: a angle, s 0 (rim) .. 1 (apex) */
export function capFn({ R = 1, H = 0.7, kind = 'dome', seed = 0, wob = 0.05, droop = 0 } = {}) {
  return (a, s, o) => {
    const g = s * Math.PI / 2; let r, y;
    if (kind === 'bell') { r = R * (0.62 * Math.pow(1 - s, 0.8) + 0.38 * Math.pow(Math.max(0, 1 - s), 3)); r = R * (1 - s) ** 0.62 * (0.52 + 0.48 * (1 - s) ** 1.6); y = H * Math.pow(s, 0.86); }
    else if (kind === 'flat') { r = R * Math.pow(Math.max(0, Math.cos(g)), 0.62); y = H * Math.pow(Math.sin(g), 1.15); }
    else { r = R * Math.pow(Math.max(0, Math.cos(g)), 0.8); y = H * Math.sin(g); }
    const e = 1 - s; r *= 1 + wob * e * Math.sin(a * 3 + seed * 2.1) + wob * 0.6 * e * Math.sin(a * 5 + seed); y += wob * R * 0.9 * e * e * Math.sin(a * 2 + seed * 1.3) - droop * R * e * e * e;
    return o.set(Math.cos(a) * r, y, Math.sin(a) * r);
  };
}
function capGeo(opt, tone, { nu = 64, nt = 14, stemR = 0.2, glow = 0.5, glowTop = 0.12, detail = 1 } = {}) {
  const f = capFn(opt), nU = Math.max(2, Math.round(nt * 0.45)), nv = nU + 1 + nt, { R = 1, H = 0.7 } = opt, reg = [];
  const g = surf(nu, nv, (u, v, o) => {
    const j = Math.round(v * nv), a = u * TAU, i = Math.round(u * nu);
    if (j <= nU) { const t = j / nU; f(a, 0, _p); const rr = Math.hypot(_p.x, _p.z), r = lerp(stemR * 0.6, rr * 0.955, t), rid = [1, 0, -1, 0][i % 4]; // gills
      o.set(Math.cos(a) * r, _p.y - 0.035 * R + (1 - t * t) * H * 0.3 + rid * 0.026 * R * Math.sin(t * 2.7), Math.sin(a) * r); reg.push(-1 - t, rid); }
    else { const s = (j - nU - 1) / nt; f(a, s, o); if (j === nU + 1) { o.y -= 0.012 * R; } reg.push(s, 0); }
  });
  const n = g.attributes.position.count, col = new Float32Array(n * 3), lit = new Float32Array(n * 3), pos = g.attributes.position;
  for (let i = 0; i < n; i++) {
    const s = reg[i * 2]; let k;
    if (s < -0.5) { const t = -1 - s; C.set(tone.gill).multiplyScalar(0.72 + 0.28 * reg[i * 2 + 1]); D.set(tone.glow); k = glow * (0.35 + 0.65 * (1 - t) + 0.25 * reg[i * 2 + 1]); }
    else { C.set(tone.rim).lerp(A.set(tone.top), smooth(0.02, 0.62, s)); C.lerp(B.set('#ffffff'), 0.16 * smooth(0.75, 1, s)); D.copy(C); k = glowTop * (0.35 + 1.5 * (1 - s) ** 3); C.multiplyScalar(1 + 0.07 * noise3(pos.getX(i) / R * 3, pos.getY(i) / R * 3, pos.getZ(i) / R * 3)); }
    col.set([C.r, C.g, C.b], i * 3); lit.set([D.r * k, D.g * k, D.b * k], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('lit', new THREE.BufferAttribute(lit, 3)); return g;
}
/** A puffy spot that hugs the cap. */
function spotGeo(opt, a0, s0, size, c, lit, seg = 14, rings = 4) {
  const f = capFn(opt), { R = 1, H = 0.7 } = opt; f(a0, s0, _p); const rr = Math.max(0.12 * R, Math.hypot(_p.x, _p.z)), L = Math.PI / 2 * (R + H) / 2;
  const g = surf(seg, rings, (u, v, o) => { const q = 1 - v, th = u * TAU, rad = size * q * (1 + 0.12 * Math.sin(th * 2 + a0 * 5)), a = a0 + Math.cos(th) * rad / rr, s = clamp(s0 + Math.sin(th) * rad / L, 0.01, 0.999);
    f(a, s, o); f(a + 0.01, s, _p1).sub(o); f(a, s - 0.01, _p2).sub(o); _p1.cross(_p2).normalize(); if (_p1.y < 0) _p1.negate(); if (!Number.isFinite(_p1.x) || _p1.lengthSq() < 0.5) _p1.set(0, 1, 0);
    o.addScaledVector(_p1, size * (0.26 * Math.sqrt(Math.max(0, 1 - q * q)) - 0.05)); });
  // orientation: make sure it faces outwards
  const n = g.attributes.normal; if (n.getY(n.count - 1) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
  return P(g, { c, lit, jitter: 0.02 });
}
/** Mushroom standing at the origin. lean: [x,z] offset of the cap. */
export function shroom({ R = 1, H, kind = 'dome', h = 1.6, r = 0.22, tone = 'coral', seed = 1, lean = [0, 0], nu = 48, nt = 10, spots = 9, spotSize = 0.17, glow = 0.5, glowTop = 0.12, skirt = false, wob = 0.05, droop = 0, sides = 14, tilt = 0.25 } = {}) {
  H ??= R * 0.7; const T = TONES[tone], q = rng(seed * 7 + 3), opt = { R, H, kind, seed, wob, droop }, out = [], top = [lean[0], h, lean[1]];
  const rf = (t, a) => r * (1.35 - 0.75 * t + 0.35 * t * t + 0.55 * Math.max(0, 0.22 - t) * 3) * (1 + 0.05 * Math.sin(a * 5 + seed));
  out.push(P(limb([[0, -r * 0.6, 0], [lean[0] * 0.1, h * 0.35, lean[1] * 0.1], [lean[0] * 0.55, h * 0.72, lean[1] * 0.55], [lean[0], h + H * (H > 0.35 ? 0.3 : 0.12), lean[1]]], rf, { seg: Math.max(6, nt), sides, cap: false }), { c: T.stem[0], top: T.stem[1], jitter: 0.08, freq: 2 / r * 0.3, lit: (x, y) => 0.05 + glow * 0.5 * smooth(0.35, 1, y / h) ** 2, litc: T.glow }));
  const caps = [capGeo(opt, T, { nu, nt, stemR: r, glow, glowTop })];
  if (spots) { const pl = [[0, 0.94]]; // fairly even rings of spots
    const ring = (n, s, o) => { for (let i = 0; i < n; i++) pl.push([i / n * TAU + o + q.range(-0.15, 0.15), s + q.range(-0.05, 0.05)]); };
    ring(Math.round(spots * 0.4), 0.58, q() * 6); ring(Math.round(spots * 0.6), 0.24, q() * 6);
    for (const [a, s] of pl) caps.push(spotGeo(opt, a, s, R * spotSize * q.range(0.65, 1.2), T.spot, 0.1 + glowTop * 0.8, nu > 50 ? 14 : nu > 24 ? 10 : 6, nu > 50 ? 4 : nu > 24 ? 3 : 2)); }
  out.push(P(fuse(caps), { p: top, r: [lean[1] * tilt / Math.max(1, h) * 2.2, 0, -lean[0] * tilt / Math.max(1, h) * 2.2] }));
  if (skirt) out.push(P(surf(nu, 5, (u, v, o) => { const a = u * TAU, rr = r * (0.75 + 1.1 * v), w = Math.sin(a * 8) * 0.12 * v * r; o.set(Math.cos(a) * (rr + w), -v * v * r * 1.1 + w, Math.sin(a) * (rr + w)); }), { p: [lean[0] * 0.62, h * 0.8, lean[1] * 0.62], c: T.stem[1], jitter: 0.03, lit: glow * 0.35, litc: T.glow }));
  return out;
}

/* ---------- lantern (hangs from the origin) ---------- */
export function lantern(c = '#ffb733', drop = 0.35) {
  return fuse(P(cyl(0.012, 0.012, drop, 5), { p: [0, -drop / 2, 0], c: '#5a3a6a' }), P(ball(0.09, 6), { p: [0, -drop, 0], s: [1, 0.7, 1], c: '#8a4a5a' }),
    P(new THREE.ConeGeometry(0.2, 0.14, 12), { p: [0, -drop - 0.08, 0], c: '#7a3f6a', top: '#c06a7a' }), P(ball(0.19, 10), { p: [0, -drop - 0.29, 0], s: [1, 1.05, 1], c: '#ffdf8a', lit: 1.15, litc: c }),
    [0, 1, 2].map((i) => P(new THREE.TorusGeometry(0.198, 0.014, 3, 12), { p: [0, -drop - 0.29, 0], r: [0, i * Math.PI / 3, 0], c: '#8a4a6a' })),
    P(cyl(0.12, 0.09, 0.07, 12), { p: [0, -drop - 0.5, 0], c: '#7a3f6a' }));
}

/* ---------- house ---------- */
const wood = (x) => (Math.abs(((x * 3.2) % 1 + 1) % 1 - 0.5) > 0.42 ? '#7a3b2e' : '#c9683c');
function roundDoor(R, col = ['#2fa79a', '#5fe0c0']) {
  const out = [P(cyl(R * 1.02, R * 1.02, 0.1, 32), { r: [Math.PI / 2, 0, 0], c: '#2a1a50' })]; // round door made of real planks
  for (let i = 0; i < 5; i++) { const x = (i - 2) * R * 0.385, hh = 2 * Math.sqrt(R * R - (Math.abs(x) + R * 0.1) ** 2); out.push(P(rbox(R * 0.36, hh, 0.16, 0.06, 2), { p: [x, 0, 0.08 + 0.02 * (i % 2)], c: i % 2 ? col[0] : A.set(col[0]).lerp(B.set(col[1]), 0.3).getStyle(), top: col[1] })); }
  out.push(P(new THREE.TorusGeometry(R * 1.1, R * 0.17, 10, 36), { c: (x, y, z) => (Math.sin(Math.atan2(y, x) * 11) > 0.86 ? '#a8547a' : '#ffcf8a'), s: [1, 1, 1.25] }));
  out.push(P(ball(R * 0.1, 12), { p: [R * 0.72, -0.02, 0.24], c: '#ffd24a', top: '#fff2b0', lit: 0.25 }));
  out.push(P(soft(puffy([[0, -0.3], [0.32, 0.05], [0.24, 0.3], [0, 0.18], [-0.24, 0.3], [-0.32, 0.05]], { depth: 0.04, bevel: 0.03, curveSegments: 24 })), { p: [0, R * 0.36, 0.19], s: R * 0.8, c: '#ffe08a', lit: 1.0, litc: '#ffb12e' }));
  for (const y of [-0.55, 0.62]) out.push(P(rbox(R * 1.0, R * 0.09, 0.05, 0.03, 2), { p: [-R * 0.25, R * y, 0.17], c: '#ffd24a' }));
  return out;
}
export function windowGeo(R = 0.4, { box = true, seed = 1, shut = '#ff7a9a' } = {}) {
  const q = rng(seed), out = [];
  out.push(P(surf(24, 3, (u, v, o) => { const a = -u * TAU, r = R * (1 - v); o.set(Math.cos(a) * r, Math.sin(a) * r, 0.03 + 0.05 * v); }), { c: (x, y) => A.set('#ffc552').lerp(B.set('#fff3b8'), clamp(1 - Math.hypot(x, y + R * 0.3) / R)), lit: 0.95, litc: '#ffb53a', jitter: 0 }));
  out.push(P(new THREE.TorusGeometry(R * 1.08, R * 0.17, 6, 20), { c: '#ffe0b0', top: '#fff4dc', s: [1, 1, 1.2] }));
  out.push(P(capsule(R * 0.055, R * 1.9, 6), { p: [0, 0, 0.09], c: '#e39a62' }), P(capsule(R * 0.055, R * 1.9, 6), { p: [0, 0, 0.09], r: [0, 0, Math.PI / 2], c: '#e39a62' }));
  if (box) { out.push(P(rbox(R * 2.2, R * 0.42, R * 0.5, 0.05, 2), { p: [0, -R * 1.42, R * 0.32], c: '#a8487a', top: '#e070a0' }));
    for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * R * 1.9, y = -R * 1.12 + q() * R * 0.16; out.push(P(ball(R * 0.17, 5), { p: [x, y - 0.03, R * 0.36], c: '#2fae7a', top: '#7be08a' }), P(ball(R * 0.13, 5), { p: [x + R * 0.05, y + R * 0.14, R * 0.44], c: q.pick(['#fff0a0', '#ff8ad0', '#8af0ff', '#ffffff']), lit: 0.25 })); } }
  if (shut) for (const s of [-1, 1]) out.push(P(rbox(R * 0.62, R * 1.7, 0.07, 0.06, 2), { p: [s * R * 1.52, 0, 0.0], r: [0, -s * 0.35, 0], c: shut }), P(ball(R * 0.13, 8), { p: [s * R * 1.52, 0, 0.07], c: '#fff0c0', s: [1, 1, 0.5] }));
  return fuse(out);
}
/** Place something on a wall of radius function rf(y), angle a (0 = +Z). */
const onWall = (g, rf, a, y, extra = 0) => { const r = rf(y) + extra, sl = Math.atan2(rf(y - 0.2) - rf(y + 0.2), 0.4); return P(fuse(P(g, { r: [-sl, 0, 0] })), { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0] }); };
export function house({ h = 6, r = 1.9, R = 4.4, H = 3.6, kind = 'dome', tone = 'coral', seed = 1, wins = [[0.9, 2.2, 0.42], [-0.85, 2.6, 0.42], [0.1, 4.3, 0.46]], dormers = [[0.5, 0.42]], chimney = [2.4, 0.4], balcony = 0, door = ['#138f94', '#48d8c0'], shut = '#ff7a9a', droop = 0.05, doorR = 0.95, spots = 13 } = {}) {
  const trim = [], T = TONES[tone], rf = (y) => { const t = clamp(y / h, -0.1, 1.1); return r * (1.12 + 0.16 * Math.sin(t * 2.6 + 0.2) - 0.42 * t * t + 0.35 * Math.max(0, 0.12 - t) * 4); }, opt = { R, H, kind, seed, wob: 0.045, droop }, out = [], L = [], hal = [];
  out.push(P(surf(48, 16, (u, v, o) => { const a = u * TAU, y = -0.5 + v * (h + H * 0.3 + 0.5), k = rf(y) * (1 + 0.018 * Math.sin(a * 9 + seed + y * 0.4)); o.set(Math.cos(a) * k, y, Math.sin(a) * k); }), { c: (x, y) => A.set(T.stem[0]).lerp(B.set(T.stem[1]), smooth(-0.3, h * 0.45, y)), jitter: 0.09, freq: 1.1, lit: (x, y) => 0.1 * smooth(0.5, 1, y / h), litc: T.glow }));
  const caps = [capGeo(opt, T, { nu: 72, nt: 16, stemR: rf(h), glow: 0.42, glowTop: 0.1 })], q = rng(seed * 3 + 1), pl = [[0.3, 0.95]];
  const n1 = Math.round(spots * 0.4), n2 = spots - n1; for (let i = 0; i < n1; i++) pl.push([i / n1 * TAU + 0.6 + seed, 0.62 + q.range(-0.05, 0.05)]); for (let i = 0; i < n2; i++) pl.push([i / n2 * TAU + seed * 1.7 + q.range(-0.15, 0.15), 0.27 + q.range(-0.07, 0.07)]);
  const blocked = (a, s) => dormers.some(([da, ds]) => { let d = Math.abs(((Math.PI / 2 - da - a) % TAU + TAU + Math.PI) % TAU - Math.PI); return d < 0.42 && Math.abs(s - ds) < 0.3; });
  for (const [a, s] of pl) if (!blocked(a, s)) trim.push(P(spotGeo(opt, a, s, R * 0.14 * q.range(0.7, 1.35), T.spot, 0.12, 16), { p: [0, h, 0] }));
  const f = capFn(opt);
  for (const [a, s, k = 1] of dormers) { f(Math.PI / 2 - a, s, _p); const d = Math.hypot(_p.x, _p.z); // little window with its own roof poking out of the cap
    caps.push(P(fuse(P(cyl(0.62, 0.68, 1.5, 20), { r: [Math.PI / 2, 0, 0], p: [0, 0, -0.55], c: '#ffe6cc', top: '#fff4e0' }), P(windowGeo(0.42, { shut: null, seed: seed + a * 9 }), { p: [0, 0, 0.2] }),
      P(surf(20, 6, (u, v, o) => { const th = (u - 0.5) * 3.5, z = 0.55 - v * 2.1; o.set(Math.sin(th) * 0.84, Math.cos(th) * 0.84 + 0.05 + 0.07 * Math.sin(v * 3), z); }, { wrap: false, flip: true }), { c: T.top, top: T.rim })), { p: [_p.x * 0.985, _p.y + 0.12, _p.z * 0.985], r: [0, a, 0], s: k }));
    L.push({ p: [_p.x * 1.25, _p.y + h + 0.2, _p.z * 1.25], c: '#ffb648', r: 3, k: 0.8 }); hal.push({ p: [_p.x * 1.06, _p.y + h + 0.15, _p.z * 1.06], c: '#ffb040', size: 2.6 * k, k: 0.42 }); }
  let smoke = null;
  if (chimney) { const [a, s] = chimney; f(Math.PI / 2 - a, s, _p); const x = _p.x, y = _p.y, z = _p.z;
    caps.push(P(limb([[x * 0.85, y - 0.7, z * 0.85], [x * 0.98, y + 0.5, z * 0.98], [x * 1.08, y + 1.0, z], [x * 1.0, y + 1.7, z * 1.02]], (t) => 0.33 - 0.06 * t, { seg: 12, sides: 14, cap: false }), { c: (X, Y, Z) => (((Y * 3.1 + Math.sin(Math.atan2(Z - z, X - x) * 3)) % 1 + 1) % 1 > 0.86 ? '#8a4f9a' : '#e08a9a') }), P(new THREE.TorusGeometry(0.3, 0.11, 8, 18), { p: [x, y + 1.72, z * 1.02], r: [Math.PI / 2, 0, 0], c: '#ffd9a8' }), P(cyl(0.25, 0.25, 0.04, 14), { p: [x, y + 1.72, z * 1.02], c: '#ff9a4a', lit: 0.8, litc: '#ff8a2e' }));
    smoke = [x, y + h + 1.9, z]; }
  out.push(P(fuse(caps), { p: [0, h, 0] }));
  trim.push(onWall(fuse(roundDoor(doorR, door)), rf, 0, doorR * 1.12 + 0.42, -0.06));
  // awning mushroom over the door + stepping stones
  out.push(P(capGeo({ R: 1.25, H: 0.55, seed, wob: 0.04 }, T, { nu: 32, nt: 8, stemR: 0.1, glow: 0.5 }), { p: [0, doorR * 2 + 1.25, rf(2.6) + 0.25], r: [0.28, 0, 0], s: [1, 1, 0.8] }));
  for (let i = 0; i < 3; i++) out.push(P(blob(0.6, { detail: 3, lumps: 0.12, seed: seed + i }), { p: [Math.sin(i * 2) * 0.12, 0.06 - i * 0.07, rf(0) + 0.35 + i * 0.75], s: [1.15 - i * 0.12, 0.28, 0.62], c: '#9a86d8', top: '#ded2ff' }));
  L.push({ p: [0, 2.6, rf(2) + 1.3], c: '#ffb040', r: 5, k: 0.6 }); hal.push({ p: [0, 0.7, rf(1) + 1.6], c: '#ffa63a', size: 3.4, k: 0.2 });
  wins.forEach(([a, y, w], i) => { trim.push(onWall(windowGeo(w, { seed: seed + i, shut }), rf, a, y, 0.0)); const d = rf(y); L.push({ p: [Math.sin(a) * (d + 0.9), y - 0.3, Math.cos(a) * (d + 0.9)], c: '#ffb040', r: 3.6, k: 0.9 }); hal.push({ p: [Math.sin(a) * (d + 0.25), y, Math.cos(a) * (d + 0.25)], c: '#ffae3c', size: 2.9, k: 0.5 }); });
  if (balcony) { const y = balcony, d = rf(y), Rb = d + 1.15; out.push(P(surf(48, 6, (u, v, o) => { const a = u * TAU, pr = [[d * 0.8, -0.5], [d + 0.35, -0.42], [Rb, -0.12], [Rb + 0.06, 0], [Rb, 0.08], [d * 0.8, 0.08], [d * 0.8, 0.08]][Math.round(v * 6)]; o.set(Math.cos(a) * pr[0], pr[1], Math.sin(a) * pr[0]); }), { p: [0, y, 0], c: (x, Y, z) => (Math.abs(((Math.atan2(z, x) * 5) % 1 + 1) % 1 - 0.5) > 0.44 && Y > 0 ? '#8a4a6a' : Y > 0 ? '#ffcf9a' : '#b06a90') }));
    trim.push(P(new THREE.TorusGeometry(Rb - 0.05, 0.05, 6, 48), { p: [0, y + 0.8, 0], r: [Math.PI / 2, 0, 0], c: '#ffd9a0' })); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; trim.push(P(capsule(0.05, 0.7, 6), { p: [Math.cos(a) * (Rb - 0.05), y + 0.42, Math.sin(a) * (Rb - 0.05)], c: '#d98a6a', top: '#ffd9a0' })); } }
  return { parts: out, trim, lights: L, halos: hal, smoke, rf };
}
/** Move a house result into the world. */
export function placeHouse(H, p, ry) { const m = matrix(p, [0, ry, 0]), v = new THREE.Vector3(), t = (q) => v.set(...q).applyMatrix4(m).toArray(); return { geo: P(fuse(H.parts), { p, r: [0, ry, 0] }), trim: P(fuse(H.trim), { p, r: [0, ry, 0] }), lights: H.lights.map((l) => ({ ...l, p: t(l.p) })), halos: H.halos.map((l) => ({ ...l, p: t(l.p) })), smoke: H.smoke && t(H.smoke), at: t }; }

/* ---------- trees ---------- */
export const BARK = ['#4a2f86', '#9a62b4', '#d99ac0'];
export const bark = (ground = 0, moss = 0.5) => (x, y, z, nx, ny) => { const n = noise3(x * 0.55, y * 0.16, z * 0.55), g = noise3(x * 2.2, y * 0.35, z * 2.2); A.set(BARK[0]).lerp(B.set(BARK[1]), clamp((y - ground) / 11 + 0.28 + n * 0.3 + g * 0.22)); A.lerp(B.set(BARK[2]), clamp(g * 1.3 - 0.35));
  const m = smooth(0.25, 0.7, ny + n * 0.5) + smooth(2.4, 0, y - ground + n * 1.6) * 0.8; return A.lerp(B.set(g > 0 ? '#2fb894' : '#54d6a0'), clamp(m) * moss * 1.6 > 1 ? 1 : clamp(m) * moss * 1.6); };
/** Twisty trunk with buttress roots. pts are world points from root to crown. */
export function trunk(pts, r0, { r1 = r0 * 0.4, ridges = 6, twist = 2.4, flare = 0.9, seed = 1, seg = 30, sides = 30, moss = 0.5, amp = 0.14 } = {}) {
  const g = limb(pts, (t, a) => { const f = Math.exp(-t * 7.5) * flare, k = Math.cos(a * ridges + t * twist * 3 + seed) * 0.5 + 0.5; return lerp(r0, r1, Math.pow(t, 0.8)) * (1 + f * (0.25 + 1.0 * k) + amp * (k - 0.5) + 0.06 * Math.sin(a * 11 + t * 9 + seed)); }, { seg, sides });
  return P(g, { c: bark(pts[0][1], moss), jitter: 0.08, freq: 2.1 });
}
export const PUFFS = {};
export function puffs(k) { return PUFFS[k] ??= k[0] === 'h' ? puff(+k[1], { detail: 9, n: 36, amp: 0.34 }) : k[0] === 'm' ? puff(+k[1], { detail: 8, n: 26, amp: 0.34 }) : k[0] === 'x' ? puff(+k[1], { detail: 3, n: 11, amp: 0.3 }) : puff(+k[1], { detail: 5, n: 15, amp: 0.34 }); }
/** Foliage: list of [x,y,z,size], colours by tone pair. */
export function leaves(list, [c, top], { lod = 'm', lit = 0.03, litc } = {}) { return list.map(([x, y, z, s, sq = 1], i) => P(puffs(lod + (1 + i % 3)), { p: [x, y, z], r: [0, i * 1.7, 0.1 * Math.sin(i * 3)], s: [s, s * sq, s], c, top, lit, litc: litc ?? top, jitter: 0.06 })); }
export const LEAF = { teal: ['#12708e', '#3fd8b4'], violet: ['#4a35b8', '#b487ff'], magenta: ['#8a2fb0', '#ff86d2'], blue: ['#2a48b4', '#6cc0ff'], lime: ['#1f8a80', '#b6f08a'] };

/* ---------- small plants (instanced) ---------- */
export function fern({ n = 8, L = 1.3, pairs = 9, c = ['#178a86', '#7af0b0'], lit = 0.05, curl = 1 } = {}) {
  const out = [], A0 = new THREE.Vector3(), T = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const pos = [], idx = [], a = i / n * TAU + (i % 2) * 0.2, k = 0.85 + 0.3 * Math.abs(Math.sin(i * 2.7)), pt = (t, o) => { const x = L * k * (0.95 * t - 0.12 * t * t * t), y = L * k * (1.25 * t - 0.95 * t * t * curl); return o.set(x, y, 0); };
    for (let j = 0; j < pairs; j++) { const t0 = 0.12 + 0.86 * j / pairs, w = L * k * 0.34 * Math.sin(Math.PI * Math.min(1, 0.18 + t0 * 0.84)) , dt = 0.9 / pairs; pt(t0, A0); pt(t0 + dt * 0.95, T); pt(Math.min(1.05, t0 + dt * 1.4), _p);
      for (const s of [-1, 1]) { const b = pos.length / 3; pos.push(A0.x, A0.y, A0.z, T.x, T.y, T.z, _p.x, _p.y - w * 0.22, s * w, (A0.x + _p.x) / 2 - 0.02, (A0.y + _p.y) / 2 + w * 0.05, s * w * 0.6); s > 0 ? idx.push(b, b + 3, b + 1, b + 3, b + 2, b + 1) : idx.push(b, b + 1, b + 3, b + 3, b + 1, b + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    out.push(P(g, { r: [0, a, 0], c: (x) => A.set(c[0]).lerp(B.set(c[1]), clamp(x / L * 1.1)), lit: (x) => lit * (0.3 + 2 * clamp(x / L)), jitter: 0.05 })); }
  return fuse(out);
}
export function fiddle({ h = 2.4, r = 0.11, turns = 1.9, c = ['#1a7f8c', '#8df5a8'], lit = 0.25 } = {}) { // curled fern head
  const pts = []; for (let i = 0; i <= 7; i++) { const t = i / 7; pts.push([Math.sin(t * 1.4) * h * 0.1, t * h * 0.78, 0]); }
  const cx = pts.at(-1)[0] + h * 0.2, cy = pts.at(-1)[1]; for (let i = 1; i <= 20; i++) { const t = i / 20, a = Math.PI - t * turns * TAU, R = h * 0.2 * (1 - 0.82 * t); pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R, 0.03 * t]); }
  const out = [P(limb(pts, (t) => r * (1.05 - 0.55 * t), { seg: 34, sides: 6 }), { c: c[0], top: c[1], lit: (x, y) => lit * smooth(h * 0.45, h, y) })];
  for (let i = 0; i < 9; i++) { const a = Math.PI - i / 9 * 5.2, R = h * (0.225 - i * 0.004); out.push(P(ball(r * 0.62, 6), { p: [cx + Math.cos(a) * R, cy + Math.sin(a) * R, 0], c: c[1], lit })); }
  return fuse(out);
}
export function flower({ tone = ['#ff5ac0', '#ffd0f0'], core = '#ffe06a', n = 6, stem = 0.8, R = 0.34, lit = 0.35 } = {}) { // origin = base of the blossom
  const out = [], z = (g) => petal(g, 0);
  const pet = surf(2, 3, (u, v, o) => { const w = Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.86)) * 0.24, x = (u - 0.5) * 2; o.set(v * 1.0, 0.1 + 0.42 * v - 0.38 * v * v * v + x * x * 0.1, x * w * (1 + 0.1 * v)); }, { wrap: false });
  for (let i = 0; i < n; i++) for (const lay of [0, 1]) if (!lay || i % 2 === 0) out.push(petal(P(pet, { r: [0, (i + lay * 0.5) / n * TAU, lay * 0.55], s: R * (lay ? 0.72 : 1), c: (x) => A.set(tone[0]).lerp(B.set(tone[1]), clamp(x * 1.05)), lit: (x) => lit * (1.1 - 0.6 * x) }), 1));
  out.push(z(P(ball(R * 0.24, 7), { p: [0, R * 0.2, 0], c: core, top: '#fffbe0', lit: 1.0 })), z(P(limb([[0, 0.02, 0], [0.04, -stem * 0.5, 0.02], [-0.02, -stem - 0.1, 0]], 0.028, { seg: 5, sides: 5, cap: false }), { c: '#5fe08a', top: '#1f8a7a' })));
  for (const s of [-1, 1]) out.push(z(P(surf(2, 4, (u, v, o) => { const x = (u - 0.5) * 2; o.set(v * 0.42, v * 0.35 - v * v * 0.3 + x * x * 0.04, x * 0.1 * Math.sin(Math.PI * Math.min(1, 0.08 + v))); }, { wrap: false }), { p: [0, -stem * 0.8, 0], r: [0, s * 1.5 + 0.4, 0], c: '#1f9a80', top: '#7be89a' })));
  return fuse(out);
}
export function grass({ n = 6, h = 0.42, c = ['#0f7f86', '#7ce8a4'] } = {}) { const pos = [], idx = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + i, k = h * (0.7 + 0.5 * Math.abs(Math.sin(i * 5.1))), x = Math.cos(a), z = Math.sin(a), w = 0.045, b = pos.length / 3; pos.push(x * 0.05 - z * w, 0, z * 0.05 + x * w, x * 0.05 + z * w, 0, z * 0.05 - x * w, x * 0.12 - z * w * 0.7, k * 0.6, z * 0.12 + x * w * 0.7, x * 0.12 + z * w * 0.7, k * 0.6, z * 0.12 - x * w * 0.7, x * 0.3, k, z * 0.3); idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3, b + 2, b + 4, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, N.getX(i) * 0.3, 0.9, N.getZ(i) * 0.3); return P(g, { c: c[0], top: c[1], jitter: 0 }); }
export function crystals(n = 6, seed = 1, [c, top] = ['#5a4be8', '#a8f4ff'], lit = 0.4) { const q = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const h = i ? q.range(0.5, 1.25) : 1.8, r = 0.16 + h * 0.12, a = i ? i / (n - 1) * TAU : 0, d = i ? 0.42 : 0, g = surf(6, 4, (u, v, o) => { const k = [0.75, 1, 1.02, 0, 0][Math.round(v * 4)], y = [-0.2, 0.1, 0.78, 1, 1][Math.round(v * 4)] * h; o.set(Math.cos(u * TAU) * r * k, y, Math.sin(u * TAU) * r * k); }).toNonIndexed(); g.computeVertexNormals();
    out.push(P(g, { p: [Math.cos(a) * d, 0, Math.sin(a) * d], r: [Math.sin(a) * 0.45, q() * 3, -Math.cos(a) * 0.45], c, top, lit: (x, y) => lit * (0.3 + y / h), jitter: 0.1, freq: 6 })); }
  return fuse(out); }

/** Spray of real leaves on a rounded bough. Instanced for hedges, canopies and the golden gap. */
export function spray({ n = 26, L = 0.62, w = 0.3, c = ['#7a6ab8', '#ffffff'], lit = 0.05 } = {}) {
  const leaf = surf(2, 4, (u, v, o) => { const x = (u - 0.5) * 2, k = Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.94)) ** 0.8; o.set(x * k * w, (0.3 * v - 0.42 * v * v) * L - Math.abs(x) * -0.1 * k, v * L * 1.25); }, { wrap: false }), out = [];
  for (let i = 0; i < n; i++) { const y = 1 - 1.75 * (i + 0.5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), k = 0.85 + 0.35 * Math.abs(Math.sin(i * 3.3)); out.push(P(leaf, { p: [Math.sin(a) * r * 0.62, y * 0.5, Math.cos(a) * r * 0.62], r: [-Math.asin(y) * 0.75 + 0.1, a, 0.25 * Math.sin(i * 2)], s: k, c: (x, Y, z) => mixc(c[0], c[1], z / L * 0.8 + y * 0.25 + 0.05), lit: (x, Y, z) => lit * (0.4 + z / L), jitter: 0.08 })); }
  const g = fuse(out), p = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) * 1.3 + 0.15, p.getZ(i)).normalize().multiplyScalar(0.8); v.x += N.getX(i) * 0.35; v.y += Math.abs(N.getY(i)) * 0.35; v.z += N.getZ(i) * 0.35; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g;
}
const mixc = (a, b, t) => A.set(a).lerp(B.set(b), clamp(t));
/** Hanging creeper with glowing buds; origin at the top. */
export function vine(L = 2.4, seed = 1) { const q = rng(seed), out = [P(limb([[0, 0, 0], [0.06, -L * 0.5, 0.04], [-0.03, -L, 0]], 0.022, { seg: 6, sides: 4 }), { c: '#2f9a8a' })], lf = surf(2, 2, (u, v, o) => { const x = (u - 0.5) * 2; o.set(x * 0.13 * Math.sin(Math.PI * (0.1 + v * 0.88)), -0.05 * v + Math.abs(x) * 0.03, v * 0.34); }, { wrap: false });
  for (let i = 0; i < 10; i++) { const y = -L * (i + 0.5) / 10; out.push(P(lf, { p: [0.04 * Math.sin(i), y, 0], r: [0.5, i * 2.4, 0], s: 1.3 - 0.5 * i / 10, c: '#3fc0a0', top: '#c8ffd0' })); if (i % 3 === 1) out.push(P(ball(0.07, 5), { p: [0.09 * Math.cos(i * 2.4), y - 0.05, 0.09 * Math.sin(i * 2.4)], c: q.pick(['#ffe07a', '#ff9ad8']), lit: 0.9 })); } return fuse(out); }
/** Radius of a shroom stem at height share t (matches shroom()). */
export const stemR = (r, t) => r * (1.35 - 0.75 * t + 0.35 * t * t + 0.55 * Math.max(0, 0.22 - t) * 3);
export { roundDoor, capGeo };
/** Tree-ring knot, a flat rosette facing +Y. */
export const knot = (R = 0.4) => P(surf(22, 6, (u, v, o) => { const a = -u * TAU, q = 1 - v, w = 1 + 0.08 * Math.sin(a * 3 + 1); o.set(Math.cos(a) * R * q * w, 0.07 * Math.sin(v * Math.PI * 1.5) + 0.05, Math.sin(a) * R * q * w * 0.8); }), { c: (x, y, z) => (Math.sin(Math.hypot(x, z / 0.8) / R * 15) > 0 ? '#ffd9a0' : '#d8688a'), lit: 0.12, jitter: 0 });

/* ---------- hollow things ---------- */
/** Hollow wooden tunnel along a straight axis a->b. ri/ro: inner/outer radius fn(angle,s). Used for the log and the arrival tree. */
export function hollow(a, b, { ri = 2.2, ro = 2.9, sy = 1, nu = 72, n = 34, flareA = 0.5, flareB = 0.25, seed = 1 } = {}) {
  const F = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = F.length(); F.normalize(); const X = new THREE.Vector3(0, 1, 0).cross(F).normalize().negate(), Y = new THREE.Vector3().crossVectors(X, F).normalize(); if (Y.y < 0) Y.negate();
  const prof = []; for (let i = 0; i <= n; i++) prof.push([i / n, 1]); prof.push([1.018, 0.85], [1.02, 0.7], [1.018, 0.55], [1.02, 0.4], [1.018, 0.25], [1.01, 0.12]); for (let i = n; i >= 0; i--) prof.push([i / n, 0]); prof.push([-0.01, 0.12], [-0.018, 0.25], [-0.02, 0.4], [-0.018, 0.55], [-0.02, 0.7], [-0.018, 0.85], [0, 1]);
  const wall = (th, s) => { const wob = 1 + 0.045 * Math.sin(th * 3 + seed + s * 3) + 0.03 * Math.sin(th * 7 + seed * 2 + s * 5), fl = flareA * Math.exp(-s * len / 1.1) + flareB * Math.exp(-(1 - s) * len / 1.1), ribs = 0.05 * Math.sin(th * 18 + Math.sin(s * 9) * 1.2) + 0.09 * Math.sin(s * len * 2.6 + Math.sin(th * 2) * 0.8), R = (ri + ribs) * (1 + fl * 0.22) * wob;
    return new THREE.Vector3(...a).addScaledVector(F, s * len).addScaledVector(X, Math.cos(th) * R).addScaledVector(Y, Math.sin(th) * R * sy); };
  const K = []; const g = surf(nu, prof.length - 1, (u, v, o) => { const [s, w] = prof[Math.round(v * (prof.length - 1))], th = u * TAU, wob = 1 + 0.045 * Math.sin(th * 3 + seed + s * 3) + 0.03 * Math.sin(th * 7 + seed * 2 + s * 5), fl = flareA * Math.exp(-s * len / 1.1) + flareB * Math.exp(-(1 - s) * len / 1.1);
    const jag = (s <= 0 ? -1 : s >= 1 ? 1 : 0) * 0.16 * Math.sin(th * 9 + seed) + (s <= 0 ? -1 : s >= 1 ? 1 : 0) * 0.12 * Math.sin(th * 4 + seed * 3), ribs = 0.05 * Math.sin(th * 18 + Math.sin(s * 9) * 1.2) + 0.09 * Math.sin(s * len * 2.6 + Math.sin(th * 2) * 0.8), R = lerp((ri + ribs) * (1 + fl * 0.22), ro * (1 + fl * 0.62 + 0.05 * Math.sin(th * 12 + s * 4)), w) * wob, z = s * len + jag;
    K.push(s, w); o.set(a[0], a[1], a[2]).addScaledVector(F, z).addScaledVector(X, Math.cos(th) * R).addScaledVector(Y, Math.sin(th) * R * sy); });
  const nn = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3), lit = new Float32Array(p.count * 3), bk = bark(a[1] - ro, 0.75), mid = new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(0.5);
  for (let i = 0; i < p.count; i++) { const s = K[i * 2], w = K[i * 2 + 1], x = p.getX(i), y = p.getY(i), z = p.getZ(i); let l = 0;
    if (w >= 0.95) C.set(bk(x, y, z, nn.getX(i), nn.getY(i), nn.getZ(i))); else if (w > 0.1) { C.set([0.12, 0.4, 0.7].some((q) => Math.abs(w - q) < 0.02) ? '#c8648a' : '#ffd9a0'); l = 0.05; } else { const th = Math.atan2(y - a[1], x - lerp(a[0], b[0], s)), k = noise3(x * 0.8, y * 0.8, s * len * 0.5), gr = Math.sin(th * 18 + Math.sin(s * 9) * 1.2), rg = Math.sin(s * len * 2.6 + Math.sin(th * 2) * 0.8); C.set('#9a4488').lerp(B.set('#ff9a62'), clamp(0.5 + k * 0.4 + gr * 0.2 + rg * 0.28)).lerp(B.set('#ffd68a'), clamp(rg * 0.7 + gr * 0.2 - 0.35)); l = 0.13; }
    col.set([C.r, C.g, C.b], i * 3); lit.set([C.r * l, C.g * l * 0.8, C.b * l], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('lit', new THREE.BufferAttribute(lit, 3));
  g.userData.wall = wall;
  // make sure the outside faces out
  let sgn = 0; for (let i = 0; i < nu; i++) { const k = 3 * nu + i, s = K[k * 2]; _p.set(lerp(a[0], b[0], s), lerp(a[1], b[1], s), lerp(a[2], b[2], s)); sgn += (p.getX(k) - _p.x) * nn.getX(k) + (p.getY(k) - _p.y) * nn.getY(k); }
  if (sgn < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } for (let i = 0; i < nn.array.length; i++) nn.array[i] *= -1; }
  return g;
}
