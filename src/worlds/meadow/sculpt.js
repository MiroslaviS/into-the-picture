// Clay sculpting for the meadow: smooth-blended signed-distance forms -> mesh, plus one-draw-call skinned characters.
import * as THREE from 'three';
import { clay, ball as kBall, rbox as kRbox, cyl as kCyl, noise3, clamp, smooth, matrix } from '../../kit.js';

const _c = new THREE.Color(), _d = new THREE.Color();

/* ---------- materials ---------- */
const soft = new Map();
/** clay() whose near-black areas (pupils, noses) turn glossy, so eyes look wet. */
export function toy(opts = {}) {
  const key = JSON.stringify(opts); if (soft.has(key)) return soft.get(key);
  const base = clay(null, { rough: 0.72, rim: 0.42, ...opts }), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: base.roughness, side: base.side });
  m.onBeforeCompile = (s) => {
    base.onBeforeCompile(s);
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(.16, roughnessFactor, smoothstep(.012, .05, max(vColor.r, max(vColor.g, vColor.b))));');
  };
  m.customProgramCacheKey = () => 'toy' + base.customProgramCacheKey(); m.userData.shared = true; soft.set(key, m); return m;
}

/* ---------- cached primitives and a quick part() ---------- */
const prim = new Map(), memo = (n, f) => (...a) => { const k = n + a.join(); if (!prim.has(k)) prim.set(k, f(...a)); return prim.get(k); };
/** Shared, never modify in place: part() copies. */
/** Chamfered box, 44 triangles; normals sweep across the chamfer so it shades like a rounded one. */
function cbox(w, h, d, r) { r = Math.min(r, w / 2.1, h / 2.1, d / 2.1); const H = [w / 2, h / 2, d / 2], P = [], N = [], I = [], at = {};
  for (let a = 0; a < 3; a++) for (const s of [1, -1]) for (const u of [1, -1]) for (const v of [1, -1]) { const b = (a + 1) % 3, c = (a + 2) % 3, p = [0, 0, 0], n = [0, 0, 0]; p[a] = s * H[a]; p[b] = u * (H[b] - r); p[c] = v * (H[c] - r); n[a] = s; n[b] = u * 0.18; n[c] = v * 0.18; const l = Math.hypot(...n), k = [0, 0, 0]; k[a] = s; k[b] = u; k[c] = v; at[a + ':' + k] = P.length / 3; P.push(...p); N.push(...n.map((x) => x / l)); }
  const A = (a, x, y, z) => at[a + ':' + [x, y, z]], tri = (i, j, k) => { const g = (q) => [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]], p = g(i), q = g(j), t = g(k), u = q.map((x, m) => x - p[m]), v = t.map((x, m) => x - p[m]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; n[0] * (p[0] + q[0] + t[0]) + n[1] * (p[1] + q[1] + t[1]) + n[2] * (p[2] + q[2] + t[2]) > 0 ? I.push(i, j, k) : I.push(i, k, j); }, quad = (a, b, c, e) => { tri(a, b, c); tri(b, e, c); };
  const V = (a, s, b, u, c, v) => { const k = [0, 0, 0]; k[a] = s; k[b] = u; k[c] = v; return k; };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const s of [1, -1]) { const q = (u, v) => A(a, ...V(a, s, b, u, c, v)); quad(q(1, 1), q(1, -1), q(-1, 1), q(-1, -1)); for (const u of [1, -1]) quad(A(a, ...V(a, s, b, u, c, 1)), A(a, ...V(a, s, b, u, c, -1)), A(b, ...V(a, s, b, u, c, 1)), A(b, ...V(a, s, b, u, c, -1))); } }
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) tri(A(0, x, y, z), A(1, x, y, z), A(2, x, y, z));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
export const ball = memo('b', kBall), rbox = memo('r', (w, h, d, r = 0.1, seg = 3) => seg <= 2 ? cbox(w, h, d, r) : kRbox(w, h, d, r, seg)), cyl = memo('c', kCyl);
const _nm = new THREE.Matrix3();
/** yaw: extra turn about Y applied last (leaves around a stalk). Same call as the kit's part(), several times faster (hundreds of planks and petals are built with it). */
export function part(geo, { p, r, s = 1, c, top, jitter = 0.04, yaw } = {}) {
  const A = geo.attributes, n = A.position.count, sp = A.position.array, sn = A.normal.array, P = new Float32Array(n * 3), N = new Float32Array(n * 3), m = yaw != null ? new THREE.Matrix4().makeRotationY(yaw).multiply(matrix(null, r, s)).setPosition(...(p ?? [0, 0, 0])) : matrix(p, r, s), e = m.elements; let C;
  if (c == null && A.color) C = A.color.array.slice(0, n * 3); else { C = new Float32Array(n * 3); const fn = typeof c === 'function' ? c : null; let y0 = 1e9, y1 = -1e9; if (!fn) { _c.set(c ?? '#fff'); _d.set(top ?? c ?? '#fff'); for (let i = 1; i < n * 3; i += 3) { if (sp[i] < y0) y0 = sp[i]; if (sp[i] > y1) y1 = sp[i]; } } const h = Math.max(1e-6, y1 - y0);
    for (let i = 0; i < n; i++) { const o = i * 3, x = sp[o], y = sp[o + 1], z = sp[o + 2], j = 1 + jitter * Math.sin(x * 2.3 + y * 1.9 + 4) * Math.sin(z * 2.1 + x * 0.7 + 1); if (fn) { _c.set(fn(x, y, z, sn[o], sn[o + 1], sn[o + 2])); C[o] = _c.r * j; C[o + 1] = _c.g * j; C[o + 2] = _c.b * j; } else { let u = (y - y0) / h; u = u * u * (3 - 2 * u); C[o] = (_c.r + (_d.r - _c.r) * u) * j; C[o + 1] = (_c.g + (_d.g - _c.g) * u) * j; C[o + 2] = (_c.b + (_d.b - _c.b) * u) * j; } } }
  const q = _nm.getNormalMatrix(m).elements; for (let o = 0; o < n * 3; o += 3) { const x = sp[o], y = sp[o + 1], z = sp[o + 2], a = sn[o], b = sn[o + 1], d = sn[o + 2]; P[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; const u = q[0] * a + q[3] * b + q[6] * d, v = q[1] * a + q[4] * b + q[7] * d, w = q[2] * a + q[5] * b + q[8] * d, l = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); N[o] = u * l; N[o + 1] = v * l; N[o + 2] = w * l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (geo.index) { let I = geo.index.array; if (m.determinant() < 0) { I = I.slice(); for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } } g.setIndex(new THREE.BufferAttribute(I, 1)); } return g;
}

/* ---------- fast merge of indexed geometry (kit merge re-welds, which is slow for big sets) ---------- */
export function join(list) {
  list = list.flat(9).filter(Boolean); let nv = 0, ni = 0; const skin = list.some((g) => g.attributes.skinIndex);
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni);
  const SI = skin && new Uint16Array(nv * 4), SW = skin && new Float32Array(nv * 4); let v = 0, i = 0;
  for (const g of list) {
    const a = g.attributes, n = a.position.count; P.set(a.position.array.subarray(0, n * 3), v * 3); N.set(a.normal.array.subarray(0, n * 3), v * 3);
    if (a.color) C.set(a.color.array.subarray(0, n * 3), v * 3); else C.fill(1, v * 3, (v + n) * 3);
    if (skin) { SI.set(a.skinIndex.array, v * 4); SW.set(a.skinWeight.array, v * 4); }
    if (g.index) { const x = g.index.array; for (let k = 0; k < x.length; k++) I[i++] = x[k] + v; } else for (let k = 0; k < n; k++) I[i++] = v + k;
    v += n;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('color', new THREE.BufferAttribute(C, 3));
  if (skin) { o.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); }
  o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}

/* ---------- signed distance sculpting ---------- */
const compile = (q) => {
  const o = { q, k: q.k, sub: !!q.sub, c: new THREE.Color(q.c ?? '#fff'), t: new THREE.Color(q.top ?? q.c ?? '#fff'), b: q.b };
  if (q.z) { // tapered capsule a -> z, r [ra, rb]
    const [ax, ay, az] = q.a, [bx, by, bz] = q.z, [r1, r2] = Array.isArray(q.r) ? q.r : [q.r, q.r], dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz;
    o.d = (x, y, z) => { const px = x - ax, py = y - ay, pz = z - az, h = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l2)), u = px - dx * h, v = py - dy * h, w = pz - dz * h; return Math.sqrt(u * u + v * v + w * w) - (r1 + (r2 - r1) * h); };
    const R = Math.max(r1, r2); o.lo = [Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.min(az, bz) - R]; o.hi = [Math.max(ax, bx) + R, Math.max(ay, by) + R, Math.max(az, bz) + R];
  } else {
    const [cx, cy, cz] = q.e, r = Array.isArray(q.r) ? q.r : [q.r, q.r, q.r], R = Math.max(...r);
    if (r[0] === r[1] && r[1] === r[2]) o.d = (x, y, z) => { x -= cx; y -= cy; z -= cz; return Math.sqrt(x * x + y * y + z * z) - R; };
    else {
      const m = new THREE.Matrix4(); if (q.rot) m.makeRotationFromEuler(new THREE.Euler(...q.rot)); const e = m.elements, [a, b, c] = r;
      const [m0, m1, m2, , m4, m5, m6, , m8, m9, m10] = e;
      o.d = (x, y, z) => { x -= cx; y -= cy; z -= cz; const u = (m0 * x + m1 * y + m2 * z) / a, v = (m4 * x + m5 * y + m6 * z) / b, w = (m8 * x + m9 * y + m10 * z) / c;
        const k0 = Math.sqrt(u * u + v * v + w * w), k1 = Math.sqrt(u * u / (a * a) + v * v / (b * b) + w * w / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
    }
    const E = q.rot ? [R, R, R] : r; o.lo = [cx - E[0], cy - E[1], cz - E[2]]; o.hi = [cx + E[0], cy + E[1], cz + E[2]];
  }
  return o;
};
const colours = new Map();
/** '#hex' -> a fresh Color (parsed once) */
export const col = (h) => { let c = colours.get(h); if (!c) colours.set(h, c = new THREE.Color(h)); return new THREE.Color().copy(c); };
/** Mirror helper: mir(p => ({...})) gives left and right copies; s is -1 / 1. */
export const mir = (f) => [f(-1), f(1)].flat();

/**
 * prims: {e:[x,y,z], r, rot, c, top, k, b, sub} ellipsoid | {a, z, r:[ra,rb], ...} tapered capsule.
 * k: blend radius. paint(x,y,z,color,nx,ny,nz) may tweak the colour. disp(x,y,z): surface displacement.
 */
export function sculpt(prims, { res = 0.08, k = 0.12, paint, disp, colorK = 0.03, skinK = 0.09, bones, ao = 0.35, floor } = {}) {
  const S = prims.flat(9).filter(Boolean).map(compile), n = S.length, D = new Float64Array(n);
  let crease = 0; const all = Uint16Array.from(S, (_, i) => i); let act = all; const near = res * 4;
  const field = (x, y, z) => { let d = 1e3, m = 1e3;
    for (let a = 0; a < act.length; a++) { const i = act[a], o = S[i], kk = o.k ?? k; let e = o.d(x, y, z); D[i] = e;
      if (o.sub) { e = -e; const h = Math.max(kk - Math.abs(d - e), 0) / kk; d = Math.max(d, e) + h * h * kk * 0.25; m = Math.max(m, e); }
      else { const h = Math.max(kk - Math.abs(d - e), 0) / kk; d = Math.min(d, e) - h * h * kk * 0.25; m = Math.min(m, e); } }
    crease = m - d; if (disp && d < near && d > -near) d += disp(x, y, z); if (floor != null) d = Math.max(d, floor - y); return d; };
  const kMax = Math.max(k, ...S.map((o) => o.k ?? 0));
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const o of S) if (!o.sub) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], o.lo[a]); hi[a] = Math.max(hi[a], o.hi[a]); }
  const pad = res * 1.5 + k * 0.3; for (let a = 0; a < 3; a++) { lo[a] -= pad; hi[a] += pad; }
  const B = 4, nx = Math.ceil((hi[0] - lo[0]) / res / B) * B + 1, ny = Math.ceil((hi[1] - lo[1]) / res / B) * B + 1, nz = Math.ceil((hi[2] - lo[2]) / res / B) * B + 1;
  const V = new Float32Array(nx * ny * nz), id = (i, j, l) => i + nx * (j + ny * l), reach = res * B * 0.9 + k * 0.3 + (disp ? res : 0), bx = (nx - 1) / B + 1, byy = (ny - 1) / B + 1, lists = new Array(bx * byy * ((nz - 1) / B + 1));
  for (let l = 0; l < nz; l += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    act = all; const far = field(lo[0] + (i + 1.5) * res, lo[1] + (j + 1.5) * res, lo[2] + (l + 1.5) * res), skip = Math.abs(far) > reach * 1.35;
    if (!skip) { let m = 1e9; for (let q = 0; q < n; q++) if (!S[q].sub && D[q] < m) m = D[q]; const lim = Math.max(m, 0) + reach * 1.5 + kMax, L = []; for (let q = 0; q < n; q++) if (D[q] < lim) L.push(q); act = lists[i / B + bx * (j / B + byy * l / B)] = Uint16Array.from(L); }
    for (let c = l; c < Math.min(nz, l + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[id(a, b, c)] = skip ? far : field(lo[0] + a * res, lo[1] + b * res, lo[2] + c * res);
  }
  const cell = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], BL = [];
  // only blocks near the surface can hold any of it
  const live = []; for (let q = 0; q < lists.length; q++) if (lists[q]) live.push(q);
  const cells = (first, fn) => { for (const q of live) { const a = (q % bx) * B, b = ((q / bx | 0) % byy) * B, c = (q / (bx * byy) | 0) * B; for (let l = Math.max(first, c); l < Math.min(nz - 1, c + B); l++) for (let j = Math.max(first, b); j < Math.min(ny - 1, b + B); j++) for (let i = Math.max(first, a); i < Math.min(nx - 1, a + B); i++) fn(i, j, l, lists[q]); } };
  const YZ = nx * ny, OF = [0, 1, nx, nx + 1, YZ, YZ + 1, YZ + nx, YZ + nx + 1];
  cells(0, (i, j, l, li) => {
    const o = id(i, j, l); let mask = 0; for (let c = 0; c < 8; c++) if (V[o + OF[c]] < 0) mask++;
    if (mask === 0 || mask === 8) return;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (let c = 0; c < 8; c++) for (let ax = 0; ax < 3; ax++) { if (c >> ax & 1) continue; const e = c | 1 << ax, a = V[o + OF[c]], b = V[o + OF[e]];
      if (a < 0 === b < 0) continue; const t = a / (a - b); sx += (c & 1) + (ax === 0 ? t : 0); sy += (c >> 1 & 1) + (ax === 1 ? t : 0); sz += (c >> 2) + (ax === 2 ? t : 0); cnt++; }
    cell[o] = P.length / 3; BL.push(li); P.push(lo[0] + (i + sx / cnt) * res, lo[1] + (j + sy / cnt) * res, lo[2] + (l + sz / cnt) * res);
  });
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  cells(1, (i, j, l) => {
    const o = id(i, j, l), a = V[o] < 0, X = 1, Y = nx, Z = nx * ny;
    if (a !== V[o + X] < 0) quad(cell[o - Y - Z], cell[o - Z], cell[o], cell[o - Y], a);
    if (a !== V[o + Y] < 0) quad(cell[o - X - Z], cell[o - X], cell[o], cell[o - Z], a);
    if (a !== V[o + Z] < 0) quad(cell[o - X - Y], cell[o - Y], cell[o], cell[o - X], a);
  });
  const nv = P.length / 3, N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), SI = bones && new Uint16Array(nv * 4), SW = bones && new Float32Array(nv * 4), h = res * 0.35, W = bones && new Float64Array(bones.length);
  const bi = bones && S.map((o) => Math.max(0, bones.indexOf(o.b ?? bones[0])));
  for (let v = 0; v < nv; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], gx, gy, gz; act = BL[v]; D.fill(1e3);
    { // tetrahedral gradient: 4 samples
      const a = field(x + h, y - h, z - h), b = field(x - h, y - h, z + h), c = field(x - h, y + h, z - h), e = field(x + h, y + h, z + h), d = (a + b + c + e) / 4; gx = a - b - c + e; gy = -a - b + c + e; gz = -a + b - c + e; const L = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1, s = clamp(d / Math.max(0.4, L / (4 * h)), -res * 0.5, res * 0.5); gx /= L; gy /= L; gz /= L; x -= gx * s; y -= gy * s; z -= gz * s; }
    field(x, y, z); const cr = crease; P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; N[v * 3] = gx; N[v * 3 + 1] = gy; N[v * 3 + 2] = gz;
    let m = 1e9; for (let i = 0; i < n; i++) if (!S[i].sub && D[i] < m) m = D[i];
    let w = 0, r = 0, g = 0, b = 0; for (let i = 0; i < n; i++) { const o = S[i]; if (o.sub) continue; const e = Math.exp(-(D[i] - m) / colorK); if (e < 0.01) continue; const u = smooth(0, 1, (y - o.lo[1]) / (o.hi[1] - o.lo[1])); w += e; r += e * (o.c.r + (o.t.r - o.c.r) * u); g += e * (o.c.g + (o.t.g - o.c.g) * u); b += e * (o.c.b + (o.t.b - o.c.b) * u); }
    _c.setRGB(r / w, g / w, b / w); if (paint) { const q = paint(x, y, z, _c, gx, gy, gz); if (q && q !== _c) _c.set(q); }
    const j = (1 - ao * clamp(cr / k * 5)) * (0.86 + 0.14 * clamp(gy + 0.6)) * (1 + 0.04 * noise3(x * 2 + 7, y * 2, z * 2)); C[v * 3] = _c.r * j; C[v * 3 + 1] = _c.g * j; C[v * 3 + 2] = _c.b * j;
    if (bones) { W.fill(0); for (let i = 0; i < n; i++) if (!S[i].sub) { const e = Math.exp(-(D[i] - m) / skinK); if (e > W[bi[i]]) W[bi[i]] = e; }
      let sum = 0; for (let s = 0; s < 4; s++) { let bk = 0; for (let i = 1; i < W.length; i++) if (W[i] > W[bk]) bk = i; SI[v * 4 + s] = bk; SW[v * 4 + s] = W[bk]; sum += W[bk]; W[bk] = 0; } for (let s = 0; s < 4; s++) SW[v * 4 + s] /= sum; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  if (bones) { g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); } g.setIndex(I); return g;
}

/* ---------- characters: many moving bits, one draw call ---------- */
/**
 * bones: {name:[parent|null, x,y,z]} absolute rest positions (first = root). clay: prims with b:'bone'. parts: [[bone, geo...]...] rigid extras in model space.
 * Returns {geo, make()} ; make() -> {obj:Group, mesh, b:{name:Bone}} ; bones rest unrotated.
 */
export function critter({ bones, clay: prims, parts = [], mat = toy(), ...opts }) {
  const names = Object.keys(bones), list = prims ? [sculpt(prims, { bones: names, ...opts, res: opts.res * 1.36 })] : [];
  for (const [bn, ...geos] of parts) for (const g of geos.flat(9)) { const i = names.indexOf(bn); if (i < 0) throw new Error('bone ' + bn); const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let v = 0; v < n; v++) { si[v * 4] = i; sw[v * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); list.push(g); }
  const geo = join(list); geo.computeBoundingSphere(); const sph = geo.boundingSphere.clone(); sph.radius *= 1.25;
  const inv = names.map((n) => new THREE.Matrix4().makeTranslation(-bones[n][1], -bones[n][2], -bones[n][3]));
  return { geo, make({ cast = true } = {}) {
    const b = {}, arr = names.map((n) => { const o = b[n] = new THREE.Bone(), [p, x, y, z] = bones[n]; o.name = n; const q = p ? bones[p] : [0, 0, 0, 0]; o.position.set(x - q[1], y - q[2], z - q[3]); o.rest = o.position.clone(); if (p) b[p].add(o); return o; });
    const mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(arr[0]); mesh.bind(new THREE.Skeleton(arr, inv), new THREE.Matrix4()); mesh.boundingSphere = sph.clone(); mesh.castShadow = cast; mesh.receiveShadow = true;
    const obj = new THREE.Group(); obj.add(mesh); return { obj, mesh, b };
  } };
}

/** Big friendly eyes as rigid parts. Put each on its own bone at the eye centre so it can blink (scale.y). */
export function eyeParts([x, y, z], r, { iris = '#4a2b18', side = 1, turn = 0.3, tilt = 0, white = '#ffffff', lash = false, lookX = 0, lookY = 0 } = {}) {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-tilt, side * turn, 0, 'YXZ')).setPosition(x, y, z), ox = -side * 0.1 + lookX;
  const L = [part(ball(r, 16), { s: [0.94, 1.1, 0.55], c: white, jitter: 0 }), part(ball(r * 0.7, 13), { p: [r * ox, r * lookY, r * 0.27], s: [1, 1.14, 0.5], c: iris, top: iris, jitter: 0 }),
    part(ball(r * 0.46, 11), { p: [r * ox, r * lookY, r * 0.43], s: [1, 1.18, 0.5], c: '#060408', jitter: 0 }),
    part(ball(r * 0.23, 7), { p: [r * (0.2 + ox), r * (0.36 + lookY), r * 0.58], c: '#ffffff', jitter: 0 }), part(ball(r * 0.11, 5), { p: [r * (ox - 0.2), r * (lookY - 0.26), r * 0.6], c: '#ffffff', jitter: 0 })];
  if (lash) for (const a of [0.45, 0.8, 1.15]) L.push(part(ball(r * 0.16, 6), { p: [side * r * Math.cos(a) * 1.08, r * Math.sin(a) * 1.18, r * 0.12], r: [0, 0, side * (a - 0.2)], s: [2, 0.55, 0.6], c: '#3a241c', jitter: 0 }));
  for (const g of L) g.applyMatrix4(m); return L;
}
export const beadEye = ([x, y, z], r, side = 1, turn = 0.6) => { const m = new THREE.Matrix4().makeRotationY(side * turn).setPosition(x, y, z); return [part(ball(r, 12), { s: [0.9, 1.15, 0.6], c: '#070509', jitter: 0 }), part(ball(r * 0.32, 8), { p: [r * 0.22, r * 0.4, r * 0.5], c: '#ffffff', jitter: 0 }), part(ball(r * 0.16, 6), { p: [-r * 0.25, -r * 0.25, r * 0.55], c: '#ffffff', jitter: 0 })].map((g) => g.applyMatrix4(m)); };

/** Closed lens-shaped leaf/petal along +Y, facing +Z. width(t 0..1) relative. */
export function petal(len, w, { seg = 4, thick = 0.12, curl = 0.2, cup = 0.15, width = (t) => Math.sin(Math.PI * Math.pow(t, 0.8)) } = {}) {
  const P = [], I = []; for (let i = 0; i <= seg; i++) { const t = i / seg, a = Math.max(0.02, width(t)) * w / 2, y = t * len, z = curl * len * t * t, e = thick * w * Math.min(1, 4 * t * (1 - t) + 0.15);
    P.push(-a, y, z + cup * a, 0, y, z + e, a, y, z + cup * a, 0, y, z - e * 0.6); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); }
  I.push(0, 1, 2, 0, 2, 3); const o = seg * 4; I.push(o, o + 2, o + 1, o, o + 3, o + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.setIndex(I); g.computeVertexNormals(); return g;
}
