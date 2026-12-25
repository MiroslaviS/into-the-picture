// Turbo Track: shared builders. One vertex-coloured toy material with per-vertex gloss and glow, lofted car bodies, digits, chequers, roads.
import * as THREE from 'three';
import { clay, tube, TAU, clamp, lerp, shared } from '../../kit.js';
import { part, ball, rbox, cyl, sculpt, mir } from '../meadow/sculpt.js';
export { ball, rbox, cyl, sculpt, mir, tube };

/* ---------- material: vertex colours + fx = [gloss 0..1, glow 0..n] ---------- */
const mats = new Map();
/** bounce: animated crowd (instances hop, a wave runs through them); spinY etc. are done with bones or matrices. */
export function toyMat({ bounce = false, sway = 0, swayHeight = 3, rough = 0.74, rim = 0.4, double = false } = {}) {
  const key = [bounce, sway, swayHeight, rough, rim, double].join(); if (mats.has(key)) return mats.get(key);
  const base = clay(null, { rough, rim, sway, swayHeight, doubleSide: double }), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: double ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    base.onBeforeCompile(s); s.uniforms.uTime = shared.uTime; s.uniforms.uCheer = CHEER;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 fx; varying vec2 vFx; ${sway ? '' : 'uniform float uTime;'} uniform float uCheer;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n vFx = fx;
      ${bounce ? `{ vec3 o = instanceMatrix[3].xyz; float ph = fract(sin(dot(o.xz, vec2(12.9, 78.2))) * 43758.5); float wave = pow(max(0., sin(uTime * 2.1 - (o.x - o.z * .4) * .24)), 6.);
        float hop = abs(sin(uTime * (3.2 + ph * 1.6) + ph * 9.)) * (.1 + .22 * uCheer * step(.35, ph)) + wave * .55; transformed.y += hop; float up = smoothstep(.55, .95, abs(position.x)); transformed.y += up * wave * .3;
        float w = sin(uTime * 2. + ph * 20.) * .12; transformed.x += w * transformed.y * .35; }` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFx;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .2, vFx.x);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vFx.y;');
  };
  m.customProgramCacheKey = () => 'race' + key + base.customProgramCacheKey(); m.userData.shared = true; mats.set(key, m); return m;
}
export const CHEER = { value: 0 };

/* ---------- parts ---------- */
/** part() with g: gloss, e: glow */
export function P(geo, o = {}) { const q = part(geo, { jitter: 0.03, ...o }); q.userData.fx = [o.g ?? 0, o.e ?? 0]; return q; }
export const tag = (geo, g = 0, e = 0) => { geo.userData.fx = [g, e]; return geo; };
/** big glossy eye facing +Z (one side: -1 left, 1 right) */
export function eyeParts([x, y, z], r, { iris = '#4a2b18', side = 1, turn = 0.3, tilt = 0 } = {}) {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-tilt, side * turn, 0, 'YXZ')).setPosition(x, y, z), o = -side * 0.1 * r, J = { jitter: 0 };
  return [part(ball(r, 14), { s: [0.94, 1.1, 0.55], c: '#ffffff', ...J }), part(ball(r * 0.7, 13), { p: [o, 0, r * 0.27], s: [1, 1.14, 0.5], c: iris, ...J }), part(ball(r * 0.46, 10), { p: [o, 0, r * 0.43], s: [1, 1.18, 0.5], c: '#060408', ...J }), part(ball(r * 0.23, 6), { p: [r * 0.2 + o, r * 0.36, r * 0.58], c: '#ffffff', ...J }), part(new THREE.OctahedronGeometry(r * 0.1, 0), { p: [o - r * 0.2, -r * 0.26, r * 0.62], c: '#ffffff', ...J })].map((g) => g.applyMatrix4(m));
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3();
export const mat4 = (p = [0, 0, 0], r = [0, 0, 0], s = 1, order = 'YXZ') => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, order)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
/** copy of a finished geometry somewhere else (keeps colours, fx) */
export function put(geo, p, r, s) { const g = geo.clone(); if (geo.userData.fx) g.userData.fx = geo.userData.fx; g.applyMatrix4(mat4(p, r, s)); return g; }
export const move = (list, p, r, s) => list.flat(9).filter(Boolean).map((g) => put(g, p, r, s));
/** fast merge into one draw call: position, normal, color, fx (and skin) */
export function pack(...list) {
  list = list.flat(9).filter(Boolean); let nv = 0, ni = 0; const skin = list.some((g) => g.attributes.skinIndex);
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const Po = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), F = new Float32Array(nv * 2), I = new Uint32Array(ni), SI = skin && new Uint16Array(nv * 4), SW = skin && new Float32Array(nv * 4); let v = 0, i = 0;
  for (const g of list) { const a = g.attributes, n = a.position.count; if (!a.normal) g.computeVertexNormals(); Po.set(a.position.array.subarray(0, n * 3), v * 3); N.set(g.attributes.normal.array.subarray(0, n * 3), v * 3);
    if (a.color) C.set(a.color.array.subarray(0, n * 3), v * 3); else C.fill(1, v * 3, (v + n) * 3);
    if (a.fx) F.set(a.fx.array, v * 2); else { const f = g.userData.fx; if (f && (f[0] || f[1])) for (let k = v; k < v + n; k++) { F[k * 2] = f[0]; F[k * 2 + 1] = f[1]; } }
    if (skin) { SI.set(a.skinIndex.array, v * 4); SW.set(a.skinWeight.array, v * 4); }
    if (g.index) { const x = g.index.array; for (let k = 0; k < x.length; k++) I[i++] = x[k] + v; } else for (let k = 0; k < n; k++) I[i++] = v + k; v += n; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(Po, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); o.setAttribute('fx', new THREE.BufferAttribute(F, 2));
  if (skin) { o.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); } o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
export function mesh(geo, { p, r, s, cast = true, receive = true, mat = toyMat(), name } = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; if (p) m.position.set(...p); if (r) m.rotation.set(...r, 'YXZ'); if (s != null) typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(...s); if (name) m.name = name; return m; }

/* ---------- a skinned thing: many moving bits, one draw call ---------- */
/** bones {name:[parent,x,y,z]} absolute; prims (sculpted, soft) with b:'bone'; parts [[bone, geo...], ...] rigid */
export function rig({ bones, prims, parts = [], res = 0.07, k = 0.1, paint, gloss = 0 }) {
  const names = Object.keys(bones), list = []; if (prims?.length) list.push(tag(sculpt(prims, { bones: names, res, k, paint }), gloss, 0));
  for (const [bn, ...geos] of parts) for (const g of geos.flat(9)) { if (!g) continue; const i = names.indexOf(bn); if (i < 0) throw new Error('bone ' + bn); const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let v = 0; v < n; v++) { si[v * 4] = i; sw[v * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); list.push(g); }
  const geo = pack(list); geo.computeBoundingSphere(); const sph = geo.boundingSphere.clone(); sph.radius *= 1.15; const inv = names.map((n) => new THREE.Matrix4().makeTranslation(-bones[n][1], -bones[n][2], -bones[n][3]));
  return { geo, make({ cast = true, name } = {}) {
    const b = {}, arr = names.map((n) => { const o = b[n] = new THREE.Bone(), [p, x, y, z] = bones[n], q = p ? bones[p] : [0, 0, 0, 0]; if (p && !b[p]) throw new Error(`bone ${n} before ${p}`); o.name = n; o.position.set(x - q[1], y - q[2], z - q[3]); o.rest = o.position.clone(); if (p) b[p].add(o); return o; });
    const m = new THREE.SkinnedMesh(geo, toyMat()); m.add(arr[0]); m.bind(new THREE.Skeleton(arr, inv), new THREE.Matrix4()); m.boundingSphere = sph.clone(); m.castShadow = cast; m.receiveShadow = true; if (name) m.name = name;
    const obj = new THREE.Group(); obj.add(m); return { obj, mesh: m, b };
  } };
}

/* ---------- lofted bodies ---------- */
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/**
 * Smooth shell along Z. keys: [z, halfWidth, yBottom, yTop, square=4, taper=0] back to front (rising z). Ends are rounded by `cap`.
 * c: '#hex' or (x,y,z)=>'#hex' ; top: gradient
 */
export function loft(keys, { seg = 28, steps = 5, cap = 0.22, c = '#ffffff', top, g = 1, e = 0, jitter = 0.015 } = {}) {
  const K = keys.map((k) => [k[0], k[1], k[2], k[3], k[4] ?? 4, k[5] ?? 0]), n = K.length, R = [], at = (i, d) => K[clamp(i, 0, n - 1)][d];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < steps; j++) R.push([0, 1, 2, 3, 4, 5].map((d) => cr(at(i - 1, d), at(i, d), at(i + 1, d), at(i + 2, d), j / steps))); R.push(K[n - 1].slice());
  const pos = [], idx = [], ring = (q, z, f) => { const [, w, y0, y1, sq, tp] = q, m = (y0 + y1) / 2, h = (y1 - y0) / 2; for (let j = 0; j < seg; j++) { const a = (j + 0.5) / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), cx = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / sq), sy = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / sq); const s = lerp(1, f, 0.9); pos.push(w * s * cx * (1 - tp * (sy * 0.5 + 0.5)), m + h * s * sy, z); } };
  const C = [0.06, 0.5, 0.82, 0.96]; for (const k of C) ring(R[0], R[0][0] - cap * Math.sqrt(1 - k * k), k); for (const q of R) ring(q, q[0], 1); for (const k of C.slice().reverse()) ring(R[R.length - 1], R[R.length - 1][0] + cap * Math.sqrt(1 - k * k), k);
  const N = pos.length / 3 / seg; for (let i = 0; i < N - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  for (const [o, f] of [[0, 1], [(N - 1) * seg, 0]]) for (let j = 1; j < seg - 1; j++) f ? idx.push(o, o + j + 1, o + j) : idx.push(o, o + j, o + j + 1);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return P(q, { c, top, g, e, jitter });
}

/* ---------- wheels: axis X, outer side at +side*x ---------- */
const lathes = new Map(); const latheX = (key, prof, seg) => { const k = key + seg; if (!lathes.has(k)) lathes.set(k, new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg).rotateZ(-Math.PI / 2)); return lathes.get(k); };
export function wheel(r, w, { side = 1, hub = '#ffd23f', rim = '#ffffff', tyre = '#3b3352', spokes = 5, knobs = 0, seg = 18, p = [0, 0, 0] } = {}) {
  const T = [[0.55, -0.5], [0.8, -0.52], [0.95, -0.44], [1, -0.25], [1, 0.25], [0.95, 0.44], [0.8, 0.52], [0.55, 0.5]], L = [P(latheX('t', T, seg), { s: [w, r, r], c: tyre, top: tyre, g: 0.25, jitter: 0 })];
  L.push(P(latheX('b', [[0.0, -0.36], [0.58, -0.36]], 12), { s: [w * side, r, r], c: '#2a2340', jitter: 0 }), P(latheX('r', [[0.0, 0.3], [0.5, 0.3], [0.6, 0.42], [0.66, 0.54], [0.6, 0.5]].reverse(), seg), { s: [w * side, r, r], c: rim, g: 1, jitter: 0 }), P(latheX('r2', [[0.72, 0.50], [0.8, 0.545], [0.86, 0.5]].reverse(), seg), { s: [w * side, r, r], c: '#fff4dc', jitter: 0 }));
  L.push(P(ball(1, 10), { p: [side * w * 0.42, 0, 0], s: [w * 0.18, r * 0.2, r * 0.2], c: hub, g: 1, jitter: 0 }));
  for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU; L.push(P(ball(1, 6), { p: [side * w * 0.36, Math.cos(a) * r * 0.33, Math.sin(a) * r * 0.33], r: [a, 0, 0], s: [w * 0.13, r * 0.24, r * 0.1], c: hub, g: 1, jitter: 0 })); }
  for (let i = 0; i < knobs; i++) for (const q of [-1, 1]) { const a = (i + (q > 0 ? 0.5 : 0)) / knobs * TAU; L.push(P(rbox(w * 0.46, r * 0.2, r * 0.2, r * 0.05, 1), { p: [q * w * 0.26, Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0], r: [a, 0, 0], c: '#4b4164', jitter: 0 })); }
  return L.map((g) => { g.translate(...p); return g; });
}

/* ---------- digits, stars, bolts, chequers ---------- */
const arc = (cx, cy, rx, ry, a0, a1, n = 9) => [...Array(n)].map((_, i) => { const a = lerp(a0, a1, i / (n - 1)) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a), 0]; });
const DIG = { 6: [[[0.16, 0.62, 0], [-0.2, 0.2, 0], [-0.32, -0.2, 0], ...arc(0, -0.27, 0.32, 0.34, 180, 520, 12)]], 1: [[[-0.22, 0.38, 0], [0.02, 0.62, 0], [0.04, 0.3, 0], [0.04, -0.62, 0]]], 2: [[...arc(0, 0.28, 0.32, 0.34, 160, -30), [-0.05, -0.28, 0], [-0.34, -0.6, 0], [-0.1, -0.61, 0], [0.38, -0.61, 0]]], 3: [[...arc(-0.02, 0.3, 0.3, 0.3, 150, -75, 8), [0.0, 0.02, 0], ...arc(-0.02, -0.3, 0.36, 0.33, 75, -150, 9)]], 4: [[[0.14, -0.62, 0], [0.14, 0, 0], [0.14, 0.6, 0], [-0.36, -0.22, 0], [-0.1, -0.24, 0], [0.42, -0.24, 0]]], 5: [[[0.32, 0.6, 0], [-0.22, 0.6, 0], [-0.27, 0.08, 0], ...arc(0, -0.24, 0.35, 0.36, 110, -150, 9)]], 7: [[[-0.32, 0.58, 0], [0, 0.6, 0], [0.34, 0.58, 0], [0.12, 0.05, 0], [-0.08, -0.62, 0]]], 8: [[...arc(0, 0.3, 0.26, 0.28, -80, 260, 12)], [...arc(0, -0.28, 0.34, 0.34, 100, 440, 13)]], 9: [[...arc(0, 0.26, 0.31, 0.33, 0, 350, 12), [0.3, 0, 0], [0.1, -0.62, 0]]] };
const digs = new Map(); const digit = (n) => { if (!digs.has(n)) digs.set(n, DIG[n].map((l) => tube(l, 0.105, { seg: 16, sides: 5 }))); return digs.get(n); };
/** number roundel facing +Z, radius 1 */
export function roundel(n, { p = [0, 0, 0], r = [0, 0, 0], s = 1, disc = '#ffffff', ink = '#2b2350', ring } = {}) {
  const L = [P(cyl(1, 1, 0.12, 26), { r: [Math.PI / 2, 0, 0], c: ring ?? ink, g: 0.8, jitter: 0 }), P(cyl(0.86, 0.86, 0.16, 26), { r: [Math.PI / 2, 0, 0], c: disc, g: 0.8, jitter: 0 }), ...digit(n).map((g) => P(g, { p: [0, 0, 0.08], s: [1, 1, 0.4], c: ink, g: 0.5, jitter: 0 }))];
  return move(L, p, r, s);
}
export const starShape = (R = 1, r = 0.48, n = 5) => [...Array(n * 2)].map((_, i) => { const a = Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
export function flat(outline, depth = 0.1, bevel = 0.04) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -depth / 2); g.deleteAttribute('uv'); return g; }
export const BOLT = [[0.15, 1], [-0.5, -0.1], [-0.08, -0.1], [-0.2, -1], [0.5, 0.2], [0.08, 0.2], [0.42, 1]];
/** crisp chequered sheet in XY, w x h, thin box cells merged; bend(x,y)->z optional */
export function chequer(w, h, nx, ny, { a = '#ffffff', b = '#2b2350', bend, g = 0.3 } = {}) {
  const pos = [], col = [], idx = [], A = new THREE.Color(a), B = new THREE.Color(b);
  for (const f of [1, -1]) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = (i + j) % 2 ? A : B, o = pos.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const x = ((i + u) / nx - 0.5) * w, y = ((j + v) / ny - 0.5) * h; pos.push(x, y, (bend ? bend(x, y) : 0) + f * 0.02); col.push(c.r, c.g, c.b); } f > 0 ? idx.push(o, o + 1, o + 2, o, o + 2, o + 3) : idx.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(idx); q.computeVertexNormals(); return tag(q, g, 0);
}
export const smile = (w, p, { d = 0.4, r = 0.03, c = '#5a2438', bulge = 0.12, g = 0.4 } = {}) => P(tube([[-w, 0, -bulge * w], [-w * 0.5, -w * d * 0.8, 0], [0, -w * d, bulge * w * 0.4], [w * 0.5, -w * d * 0.8, 0], [w, 0, -bulge * w]], r, { seg: 12, sides: 6 }), { p, c, g, jitter: 0 });

/* ---------- roads: position + frame at any distance ---------- */
export class Road {
  /** samples: [{p:Vector3, up?:Vector3}] dense; resampled every ds */
  constructor(samples, ds = 0.5) {
    const L = [0]; for (let i = 1; i < samples.length; i++) L.push(L[i - 1] + samples[i].p.distanceTo(samples[i - 1].p)); this.length = L[L.length - 1]; const n = this.n = Math.ceil(this.length / ds); this.ds = this.length / n;
    this.P = new Float32Array((n + 1) * 3); this.T = new Float32Array((n + 1) * 3); this.U = new Float32Array((n + 1) * 3); this.S = new Float32Array((n + 1) * 3); let j = 0; const a = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), r = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= n; i++) { const s = i * this.ds; while (j < L.length - 2 && L[j + 1] < s) j++; const f = clamp((s - L[j]) / Math.max(1e-6, L[j + 1] - L[j])); a.copy(samples[j].p).lerp(samples[j + 1].p, f).toArray(this.P, i * 3); u.copy(samples[j].up ?? Y).lerp(samples[j + 1].up ?? Y, f).toArray(this.U, i * 3); }
    for (let i = 0; i <= n; i++) { const p = Math.max(0, i - 1) * 3, q = Math.min(n, i + 1) * 3; t.set(this.P[q] - this.P[p], this.P[q + 1] - this.P[p + 1], this.P[q + 2] - this.P[p + 2]).normalize().toArray(this.T, i * 3); u.fromArray(this.U, i * 3); r.crossVectors(t, u).normalize().toArray(this.S, i * 3); u.crossVectors(r, t).normalize().toArray(this.U, i * 3); }
  }
  get(A, s, out) { const x = clamp(s / this.ds, 0, this.n - 1e-4), i = Math.floor(x), f = x - i, o = i * 3; return out.set(A[o] + (A[o + 3] - A[o]) * f, A[o + 1] + (A[o + 4] - A[o + 1]) * f, A[o + 2] + (A[o + 5] - A[o + 2]) * f); }
  /** puts obj on the road at s, lat metres to the right, facing along (+Z = forward) */
  place(obj, s, lat = 0, yaw = 0, lift = 0) {
    const p = this.get(this.P, s, V1), t = this.get(this.T, s, V2).normalize(), u = this.get(this.U, s, V3).normalize(); V4.crossVectors(t, u).normalize(); u.crossVectors(V4, t);
    obj.position.copy(p).addScaledVector(V4, lat).addScaledVector(u, lift); M1.makeBasis(V4.negate(), u, t); obj.quaternion.setFromRotationMatrix(M1); if (yaw) obj.quaternion.multiply(Q1.setFromAxisAngle(YY, yaw)); return obj;
  }
  /** signed bend at s (1/radius, + = right turn), for steering */
  bend(s) { const a = this.get(this.T, s - 1.5, V1), b = this.get(this.T, s + 1.5, V2), side = this.get(this.S, s, V3); V4.subVectors(b, a); return V4.dot(side) / 3; }
  near(x, z, s0 = 0, s1 = this.length) { let b = 0, m = 1e9; for (let i = Math.floor(s0 / this.ds); i <= Math.min(this.n, s1 / this.ds); i++) { const d = (this.P[i * 3] - x) ** 2 + (this.P[i * 3 + 2] - z) ** 2; if (d < m) { m = d; b = i; } } this.dist = Math.sqrt(m); return b * this.ds; }
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3(), M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), YY = new THREE.Vector3(0, 1, 0);
/** smooth samples through [x,y,z,bank?] points */
export function curve(points, { n = 24, closed = false } = {}) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed, 'centripetal'), N = (points.length - (closed ? 0 : 1)) * n, out = [], T = new THREE.Vector3(), R = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= N; i++) { const u = i / N, q = u * (points.length - (closed ? 0 : 1)), k = Math.min(points.length - 1, Math.floor(q)), f = q - k, e = f * f * (3 - 2 * f), b = lerp(points[k][3] ?? 0, points[(k + 1) % points.length]?.[3] ?? 0, e); c.getTangent(u, T); R.crossVectors(T, Y).normalize(); const up = Y.clone().multiplyScalar(Math.cos(b)).addScaledVector(R, Math.sin(b)); out.push({ p: c.getPoint(u), up }); }
  return out;
}
/** monotone interpolation through [[t, v], ...] */
export function keyed(K) {
  const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])); m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); m.push(d[n - 2]);
  return (t) => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1] + m[n - 1] * (t - K[n - 1][0]); let i = 0; while (K[i + 1][0] < t) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; };
}
