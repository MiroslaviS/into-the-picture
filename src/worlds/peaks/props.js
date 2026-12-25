// Sweets, houses, trees, trains: every still thing in Candy Peaks.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, rng, noise3, noise2, part, ball, blob, tube, lathe, rbox, cyl, capsule, puffy, matrix, deform } from '../../kit.js';
import { P, fuse, candyTube, swirl, stripes, stripedLathe, RW, sweep, curve, cbox } from './bits.js';

const place = (g, p, r, s) => g.clone().applyMatrix4(matrix(p, r, s ?? 1));
/* ---------- ice-cream mountains ---------- */
/** Mountain of soft ice cream with a thick poured topping whose edge runs down in drips. */
export function peak({ R = 20, H = 30, seed = 1, body, cap, drip = 0.4, tongues = 9, pow = 1.45, seg = 96, rows = 34, lobes = 5, swirlTop = 1, th = 0.03, lean = 0 }) {
  const r = rng(seed), wob = r() * 9, C = body.map((c) => new THREE.Color(c)), K = cap.map((c) => new THREE.Color(c)), c = new THREE.Color(), parts = [];
  const surf = (a, d) => { // height over the ground at angle a and relative distance d
    const e = Math.sqrt(d * d + 0.006) - 0.0775 * (1 - d), n = noise3(Math.cos(a) * 1.6 + seed * 5, d * 2.4, Math.sin(a) * 1.6), rid = Math.abs(Math.sin(a * lobes / 2 + wob + d * 1.5 + n));
    return H * (Math.pow(Math.max(0, 1 - e), pow) + d * (1 - d) * (0.34 * (rid - 0.55) + 0.22 * n));
  };
  const rad = (a, d) => d * R * (1 + 0.1 * Math.sin(a * 3 + wob) + 0.06 * Math.sin(a * 5 - wob));
  const grid = (nr, at, colr) => { const pos = [], col = [], idx = [], o = new THREE.Vector3();
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; at(a, i / nr, o); pos.push(o.x, o.y, o.z); colr(a, i / nr, o, c); col.push(c.r, c.g, c.b); }
    for (let i = 0; i < nr; i++) for (let j = 0; j < seg; j++) { const q = i * (seg + 1) + j; idx.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; for (let i = 0; i <= nr; i++) { const a = i * (seg + 1), b = a + seg, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    return g; };
  const edge = (a) => { const w = a * tongues + 1.6 * Math.sin(a * 2 + wob) + 1.1 * Math.sin(a * 3 - wob); return drip * (0.72 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(w), 0.8) * (0.65 + 0.5 * Math.sin(a * 4 + wob * 2)) + 0.14 * Math.sin(a * 2 + wob)); };
  parts.push(grid(rows, (a, v, o) => { const d = drip * 0.4 + v * (1.02 - drip * 0.4), q = rad(a, d); o.set(Math.cos(a) * q + lean * (1 - d) * R, surf(a, d) - (v > 0.99 ? 2 : 0), Math.sin(a) * q); o.y += H * 0.006 * Math.sin(d * 58 + 3 * noise3(Math.cos(a) * 2, d * 3, Math.sin(a) * 2 + seed)); },
    (a, v, o, c) => { const h = clamp(o.y / H * 1.5 + 0.18 * noise3(o.x * 0.12, o.y * 0.2, o.z * 0.12 + seed)); h < 0.5 ? c.copy(C[0]).lerp(C[1], h * 2) : c.copy(C[1]).lerp(C[2], h * 2 - 1); }));
  const T = H * th + R * th * 0.6;
  parts.push(grid(Math.round(rows * 0.75), (a, v, o) => { const d = v * edge(a), q = rad(a, d) + T * 0.55 * Math.pow(v, 0.7) * Math.sqrt(Math.max(0, 1 - Math.pow(v, 7))), t = Math.sqrt(Math.max(0, 1 - Math.pow(v, 7)));
    const sw = swirlTop * (1 - smooth(0.25, 0.8, v)) * Math.sin(a * 2 + v * 26) * T * 0.28 * Math.min(1, v * 6);
    o.set(Math.cos(a) * q + lean * (1 - d) * R, surf(a, d) + T * t + sw - (v > 0.99 ? T * 0.35 : 0) + swirlTop * T * 1.1 * Math.pow(Math.max(0, 1 - v * 3), 2), Math.sin(a) * q); },
    (a, v, o, c) => { c.copy(K[1]).lerp(K[0], smooth(0.35, 1, v)); if (K[2]) c.lerp(K[2], 0.8 * smooth(0.55, 1, 0.5 + 0.5 * Math.sin(a * 2 + v * 14)) * (1 - v)); }));
  const g = fuse(parts); g.userData = { surf, rad, edge, T, R, H, cap: (a, v, up = 0) => { const d = v * edge(a), t = Math.sqrt(1 - Math.pow(v, 7)); return [a, d, rad(a, d) + T * 0.55 * Math.pow(v, 0.7) * t, surf(a, d) + T * t + up]; } }; return g;
}
export const cherry = (r = 1) => fuse(part(blob(r, { detail: 4, lumps: 0.03 }), { s: [1.06, 0.95, 1.06], c: '#b3123c', top: '#ff4a6b' }), part(tube([[0, r * 0.8, 0], [r * 0.1, r * 1.6, 0], [r * 0.7, r * 2.5, 0.1]], (t) => r * (0.07 + 0.05 * t), { seg: 14, sides: 8 }), { c: '#3f8f4a', top: '#8fd66a' }),
  part(ball(r * 0.25, 12), { p: [-r * 0.42, r * 0.5, r * 0.62], s: [1, 0.7, 0.3], r: [-0.6, -0.5, 0.4], c: '#ffd9e2', jitter: 0 }), part(puffy([[0, 0], [0.5, 0.35], [1.1, 0.3], [1.5, 0], [1, -0.25], [0.5, -0.25]].map(([x, y]) => [x * r, y * r]), { depth: 0.06 * r, bevel: 0.05 * r }), { p: [r * 0.45, r * 2.1, 0.1], r: [0.5, 0, -0.35], c: '#3da35a', top: '#8fe07a' }));

/* ---------- plants made of sweets ---------- */
export const mound = (r, seed = 0, c = '#e3c8f6', top = '#fff4ee') => part(blob(r, { detail: 2, lumps: 0.12, seed }), { s: [1, 0.34, 1], c, top });
export function lollipop(cols, h = 3, r = 1, seed = 1) {
  return fuse(part(candyTube([[0, -0.2, 0], [0.03, h * 0.5, 0], [0, h, 0]], 0.09, { colors: stripes('#ffffff', cols[0]), twist: 2.4, seg: 7 })), place(swirl(r, r * 0.3, cols, 2.6, 11), [0, h + r * 0.75, 0], [0, 0, 0]),
    // bow
    part(ball(0.16 * r, 10), { p: [0, h - 0.12, 0.12], c: '#ff5d8f' }), ...[-1, 1].map((s) => part(blob(0.26 * r, { detail: 2, lumps: 0.1 }), { p: [s * 0.27 * r, h - 0.1, 0.1], s: [1.15, 0.75, 0.5], r: [0, 0, s * 0.35], c: '#ff5d8f', top: '#ffa3c2' })));
}
/** Fir tree of stacked gumdrops with icing drips. */
export function gumTree(c, top, seed = 1, tiers = 3) {
  const r = rng(seed), out = [part(cyl(0.2, 0.28, 0.9, 12), { p: [0, 0.35, 0], c: '#6b3420', top: '#a8683d' })]; let y = 0.65, R = 1.35;
  for (let i = 0; i < tiers; i++) { const h = R * 1.15;
    out.push(part(lathe([[0, 0], [R * 0.8, -0.02], [R, h * 0.12], [R * 0.86, h * 0.45], [R * 0.42, h * 0.9], [0, h]], { seg: 16, steps: 6 }), { p: [r.range(-0.05, 0.05), y, 0], r: [r.range(-0.06, 0.06), r() * 6, r.range(-0.06, 0.06)], c, top }));
    out.push(place(icingRing(R * 0.93, h, seed + i), [0, y + 0.03, 0]));
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + i; out.push(part(ball(0.1, 6), { p: [Math.cos(a) * R * 0.97, y + h * 0.2, Math.sin(a) * R * 0.97], c: [P.red, P.yel, '#ff8bd0', '#7ae0ff', '#fff'][(k + i) % 5], jitter: 0 })); }
    y += h * 0.66; R *= 0.76; }
  return fuse(out);
}
/** wavy white icing lying on a cone */
function icingRing(R, h, seed) {
  const n = 26, pos = [], idx = [], rows = 3; for (let i = 0; i <= rows; i++) for (let j = 0; j <= n; j++) { const a = j / n * TAU, v = i / rows, e = 0.72 + 0.2 * Math.sin(a * 6 + seed) + 0.1 * Math.sin(a * 4 - seed), d = v * e, y = h * (1 - Math.pow(d, 1.45) * 0.86) + 0.1 * Math.sqrt(1 - Math.pow(v, 5)), q = R * d * 1.0 + 0.09 * Math.sqrt(1 - Math.pow(v, 5)) * v; pos.push(Math.cos(a) * q, y - (v === 1 ? 0.06 : 0), Math.sin(a) * q); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return part(g, { c: '#e9cdf8', top: '#fffaf4' });
}
/** Candy-floss tree */
export function flossTree(c, top, seed) { const r = rng(seed), L = [part(candyTube([[0, -0.2, 0], [0.1, 1, 0], [0, 2, 0]], 0.13, { colors: stripes('#ffffff', '#ffb3d1'), twist: 1.6, seg: 5 }))];
  L.push(part(blob(1.15, { detail: 2, lumps: 0.16, freq: 2.2, seed }), { p: [0, 2.7, 0], c, top })); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(); L.push(part(blob(r.range(0.55, 0.8), { detail: 2, lumps: 0.18, freq: 2.2, seed: seed + i }), { p: [Math.cos(a) * 0.8, 2.3 + r() * 0.9, Math.sin(a) * 0.8], c, top })); } return fuse(L); }
export function candyCane(h = 3, r = 0.16, colors = RW) { const q = h * 0.24; return fuse(candyTube([[0, -0.2, 0], [0, h * 0.4, 0], [0, h - q, 0], [q * 0.3, h - q * 0.25, 0], [q, h, 0], [q * 1.7, h - q * 0.25, 0], [q * 2, h - q * 0.95, 0]], r, { colors, twist: 1.8 / (r * 6), seg: 24 })); }

/* ---------- loose sweets ---------- */
export function wrapped(cols) { const cone = (s) => part(deform(new THREE.ConeGeometry(0.62, 0.75, 18, 2, true), (v) => { const a = Math.atan2(v.z, v.x), k = (0.375 - v.y) / 0.75; const m = 1 + 0.28 * k * Math.sin(a * 6); v.x *= m; v.z *= m * 0.6; }), { p: [s * 1.2, 0, 0], r: [0, 0, s * Math.PI / 2], c: cols[0], top: cols[3] });
  return fuse(place(stripedLathe([[0, -0.9], [0.6, -0.72], [0.86, 0], [0.6, 0.72], [0, 0.9]], cols, 1.2, 8), [0, 0, 0], [0, 0, Math.PI / 2]), cone(-1), cone(1), part(ball(0.2, 10), { p: [-0.95, 0, 0], c: cols[0] }), part(ball(0.2, 10), { p: [0.95, 0, 0], c: cols[0] })); }
/** soft cloud with finer puffs than the kit's, for close passes */
export function puffCloud(w = 10, seed = 1, puffs = 6, detail = 4) { const r = rng(seed), L = []; for (let i = 0; i < puffs + 3; i++) { const top = i >= puffs, u = top ? (i - puffs - 1) * 0.36 : i / (puffs - 1) * 2 - 1, s = w * (top ? 0.17 : 0.12 + 0.12 * (1 - u * u)) * r.range(0.85, 1.15); L.push(part(blob(s, { detail, lumps: 0.1, freq: 2.2, seed: seed + i }), { p: [u * w * 0.4, s * 0.55 + (top ? w * 0.15 : 0), r.range(-0.12, 0.12) * w], c: '#cfc6f2', top: '#ffffff', jitter: 0 })); } return fuse(L); }
export const donut = (dough, icing, seed = 1) => { const r = rng(seed), L = [part(new THREE.TorusGeometry(0.72, 0.36, 7, 18), { r: [Math.PI / 2, 0, 0], c: dough, top: '#f3c07c' })];
  const ic = new THREE.TorusGeometry(0.72, 0.385, 8, 28); ic.rotateX(Math.PI / 2); L.push(part(deform(ic, (v) => { const a = Math.atan2(v.z, v.x), lim = -0.02 + 0.1 * Math.sin(a * 5 + seed) + 0.06 * Math.sin(a * 8); if (v.y < lim) { const q = Math.hypot(v.x, v.z), k = (q - 0.72) * 0.75 + 0.72; v.x *= k / q; v.z *= k / q; v.y = Math.min(v.y, lim) * 0.6 - 0.05; } }), { c: icing, top: '#ffffff' }));
  for (let i = 0; i < 12; i++) { const a = r() * TAU, b = r.range(-0.9, 0.9), q = 0.72 + Math.sin(b) * 0.38; L.push(part(cbox(0.05, 0.05, 0.17, 0.024), { p: [Math.cos(a) * q, Math.cos(b) * 0.39, Math.sin(a) * q], r: [0, r() * 6, 0], c: r.pick([P.red, P.yel, '#fff', '#62d8ff', '#8b6bff']), jitter: 0 })); } return fuse(L); };
export const macaron = (c, top) => fuse(part(lathe([[0, 0], [0.8, 0.02], [0.86, 0.16], [0.8, 0.34]], { seg: 24, steps: 8 }), { c, top }), part(cyl(0.78, 0.78, 0.18, 24), { p: [0, 0.42, 0], c: '#fff1e2' }), part(lathe([[0.8, 0.5], [0.86, 0.66], [0.72, 0.92], [0, 1.02]], { seg: 24, steps: 10 }), { c, top }));
export const marshmallow = (c = '#ffd6e6') => fuse(part(rbox(1, 0.8, 1, 0.38, 2), { p: [0, 0.4, 0], c, top: '#fffaf5' }));
export const gumdrop = () => part(lathe([[0, 0], [0.5, 0.0], [0.56, 0.12], [0.42, 0.6], [0.2, 0.84], [0, 0.88]], { seg: 11, steps: 5 }), { c: '#d8d8e8', top: '#ffffff' });

/* ---------- gingerbread ---------- */
function icingSheet(w, len, th, c, top, seed, drops = 5) { // hangs from y=0 down to y=-len, scalloped
  const r = rng(seed), o = [[-w / 2, 0], [w / 2, 0]], n = drops; const pts = [[w / 2, -len * 0.55]];
  for (let i = 0; i < n; i++) { const x0 = w / 2 - w * i / n, s = w / n, d = len * r.range(0.86, 1.06); pts.push([x0 - s * 0.12, -d + s * 0.1], [x0 - s * 0.42, -d - s * 0.12], [x0 - s * 0.78, -d + s * 0.1], [x0 - s, -len * r.range(0.68, 0.76)]); }
  return part(puffy([...o, ...pts], { depth: th * 0.4, bevel: th * 0.5, curveSegments: 54, bevelSegments: 2 }), { c, top });
}
export const BUILD = { ginger: ['#a4562a', '#e39a55'], pink: ['#ff8fb4', '#ffd0de'], mint: ['#6fdcc0', '#d2fff0'], blue: ['#8aa0ff', '#dbe4ff'], yel: ['#ffc65a', '#fff0b8'], white: ['#e6cdf6', '#fffaf3'], lil: ['#b98cf5', '#ecd9ff'] };
/** Gingerbread house, front = +Z. returns {geo, lit, windows:[p], chimney:p} */
export function house({ w = 3.2, d = 3.4, h = 2.2, g = 1.9, roof = 'pink', seed = 1, floors = 1, chim = true }) {
  const r = rng(seed), L = [], lit = [], win = [], H = h * floors, RC = BUILD[roof], W2 = w / 2, D2 = d / 2;
  const wall = new THREE.Shape([[-W2, 0], [W2, 0], [W2, H], [0, H + g], [-W2, H]].map((q) => new THREE.Vector2(...q))), wg = new THREE.ExtrudeGeometry(wall, { depth: d - 0.16, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); wg.translate(0, 0, -d / 2 + 0.08);
  L.push(part(wg, { c: '#a4562a', top: '#eaa55e', jitter: 0.09 }));
  // roof: cookie slab + thick icing
  const a = Math.atan2(g, W2), len = Math.hypot(g, W2) + 0.55;
  for (const s of [-1, 1]) { const M = new THREE.Matrix4().makeTranslation(0, H + g + 0.12, 0).multiply(new THREE.Matrix4().makeRotationY(s > 0 ? Math.PI / 2 : -Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationX(-(Math.PI / 2 - a)));
    const slab = part(cbox(d + 0.7, len, 0.16, 0.07), { p: [0, -len / 2, 0.02], c: '#8a4524', top: '#c67c40' }), ice = place(icingSheet(d + 0.72, len * 0.94, 0.2, RC[0], RC[1], seed + s, 5), [0, 0.02, 0.16]);
    L.push(slab.applyMatrix4(M), ice.applyMatrix4(M));
    for (let i = 0; i < 7; i++) L.push(part(ball(0.12, 6), { p: [r.range(-0.42, 0.42) * d, -len * (0.16 + 0.27 * (i % 3)) + r.range(-0.08, 0.08), 0.3], s: [1, 1, 0.6], c: r.pick([P.red, P.yel, '#fff', '#5fd6ff', '#8b6bff', '#5fe0a0']), jitter: 0 }).applyMatrix4(M)); }
  // ridge cream dollops
  const nr = Math.round(d / 0.55); for (let i = 0; i <= nr; i++) L.push(part(lathe([[0, 0], [0.24, 0.02], [0.27, 0.12], [0.13, 0.28], [0, 0.4]], { seg: 7, steps: 5 }), { p: [0, H + g + 0.12, -D2 - 0.2 + (d + 0.4) * i / nr], c: '#ecd2f8', top: '#fffaf3' }));
  const front = (z, sgn) => { // white icing trims along the gable + zigzag
    const q = z + 0.1 * sgn; L.push(part(cbox(0.13, H, 0.12, 0.04), { p: [-W2 + 0.02, H / 2 + 0.05, q], c: '#fff4ee' }), part(cbox(0.13, H, 0.12, 0.04), { p: [W2 - 0.02, H / 2 + 0.05, q], c: '#fff4ee' }));
    const zz = []; for (let i = 0; i <= 16; i++) zz.push([lerp(-W2 + 0.1, W2 - 0.1, i / 16), H + 0.04 + (i % 2 ? 0.1 : -0.06), q]); L.push(part(tube(zz, 0.045, { seg: 32, sides: 4 }), { c: '#fffaf4' })); };
  front(D2, 1);
  const window_ = (p, ry, s = 1, round = false) => { const M = matrix(p, [0, ry, 0], s), fr = round ? new THREE.TorusGeometry(0.34, 0.07, 8, 20) : null; const put = (g2) => g2.applyMatrix4(M);
    if (round) { L.push(put(part(fr, { p: [0, 0, 0.06], c: '#fffaf3' }))); lit.push(put(part(ball(0.33, 14), { p: [0, 0, 0.02], s: [1, 1, 0.2], c: '#ffc34a', jitter: 0 }))); L.push(put(part(cbox(0.05, 0.62, 0.06, 0.02), { p: [0, 0, 0.09], c: '#fffaf3' })), put(part(cbox(0.62, 0.05, 0.06, 0.02), { p: [0, 0, 0.09], c: '#fffaf3' }))); }
    else { L.push(...[[0, 0, 0.9, 1.0, 0], [0, 0, 0.055, 0.84, 0.07], [0, 0.02, 0.74, 0.055, 0.07]].map(([x, y, a2, b2, z2]) => put(part(cbox(a2, b2, 0.1, 0.035), { p: [x, y, z2], c: '#fffaf3' }))), put(part(cbox(0.98, 0.14, 0.26, 0.06), { p: [0, -0.46, 0.1], c: RC[0], top: RC[1] })));
      for (let i = 0; i < 3; i++) if (!ry) L.push(put(part(ball(0.1, 6), { p: [-0.28 + i * 0.28, -0.35, 0.16], c: [P.red, P.yel, '#7ae0ff'][i], jitter: 0 }))); lit.push(put(part(cbox(0.72, 0.82, 0.05, 0.02), { p: [0, 0, 0.045], c: '#ffb83d', top: '#ffd978', jitter: 0 }))); }
    win.push([p[0] + Math.sin(ry) * 0.3, p[1], p[2] + Math.cos(ry) * 0.3]); };
  const F = D2 + 0.0; window_([-w * 0.29, 1.12, F], 0, 0.82); window_([w * 0.29, 1.12, F], 0, 0.82); window_([0, H + g * 0.36, F], 0, 0.95, true);
  if (floors > 1) { window_([-w * 0.25, h + 1.0, F], 0, 0.85); window_([w * 0.25, h + 1.0, F], 0, 0.85); }
  for (const s of [-1, 1]) for (let f = 0; f < floors; f++) for (const z of [-d * 0.22, d * 0.24]) window_([s * W2, f * h + 1.15, z], s * Math.PI / 2, 0.82);
  // door
  L.push(part(puffy([[-0.36, 0], [0.36, 0], [0.38, 0.8], [0.22, 1.2], [0, 1.32], [-0.22, 1.2], [-0.38, 0.8]], { depth: 0.08, bevel: 0.05, curveSegments: 20, bevelSegments: 1 }), { p: [0, 0.08, F + 0.1], c: '#5b2a1a', top: '#8f4c2c' }), part(tube([[-0.46, 0.05, 0], [-0.46, 0.85, 0], [-0.26, 1.32, 0], [0, 1.46, 0], [0.26, 1.32, 0], [0.46, 0.85, 0], [0.46, 0.05, 0]], 0.07, { seg: 16, sides: 6 }), { p: [0, 0.05, F + 0.12], c: RC[0], top: '#ffffff' }), part(ball(0.07, 8), { p: [0.2, 0.62, F + 0.22], c: P.yel, jitter: 0 }), part(new THREE.TorusGeometry(0.16, 0.055, 5, 12), { p: [0, 0.98, F + 0.2], c: '#3fbf7a', jitter: 0.2 }));
  for (const s of [-1, 1]) L.push(place(candyTube([[0, 0, 0], [0, 0.8, 0], [0, 1.62, 0]], 0.09, { twist: 4, seg: 5 }), [s * 0.72, 0.05, F + 0.3])); L.push(part(blob(0.5, { detail: 3, lumps: 0.1, seed }), { p: [0, 1.72, F + 0.22], s: [1.85, 0.36, 0.72], c: '#e6cdf6', top: '#fffaf3' }));
  if (chim) { const cx = w * 0.24, cy = H + g * 0.55; L.push(part(cbox(0.5, 1.3, 0.5, 0.08), { p: [cx, cy + 0.45, -d * 0.2], c: '#b03a5c', top: '#ff7f9f' }), part(blob(0.42, { detail: 2, lumps: 0.12, seed }), { p: [cx, cy + 1.12, -d * 0.2], s: [1, 0.55, 1], c: '#e6cdf6', top: '#fffaf3' })); }
  // snow bank + gumdrop border
  for (let i = 0; i < 15; i++) { const a2 = i / 15 * TAU, c2 = Math.cos(a2), s2 = Math.sin(a2), x = clamp(c2 * 1.42, -1, 1) * (W2 + 0.16), z = clamp(s2 * 1.42, -1, 1) * (D2 + 0.16); if (s2 > 0.55 && Math.abs(x) < 0.8) continue; L.push(part(blob(r.range(0.36, 0.55), { detail: 1, lumps: 0.12, seed: i }), { p: [x, 0.02, z], s: [1.1, 0.7, 1.1], c: '#d9bff5', top: '#fff3ec' })); }
  return { geo: fuse(L), lit: fuse(lit), windows: win, chimney: [w * 0.24, H + g * 0.55 + 1.3, -d * 0.2] };
}
/** Clock tower: waffle body, cone roof turned upside down like a dropped ice-cream cornet. */
export function clockTower() {
  const L = [], lit = [], win = [];
  L.push(part(waffle(1.55, 1.35, 7, 20, 14), { p: [0, 3.5, 0] })); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; L.push(place(candyTube([[Math.cos(a) * 1.62, 0, Math.sin(a) * 1.62], [Math.cos(a) * 1.5, 3.5, Math.sin(a) * 1.5], [Math.cos(a) * 1.44, 7, Math.sin(a) * 1.44]], 0.11, { twist: 2.5, seg: 14 }))); }
  L.push(part(blob(1.7, { detail: 3, lumps: 0.1 }), { p: [0, 0, 0], s: [1.35, 0.35, 1.35], c: '#d9bff5', top: '#fff3ec' }), part(lathe([[1.4, 0], [1.95, 0.1], [2.05, 0.35], [1.7, 0.6], [1.5, 0.6]], { seg: 28, steps: 12 }), { p: [0, 6.8, 0], c: '#e6cdf6', top: '#fffaf3' }), part(rbox(2.9, 2.6, 2.9, 0.4, 4), { p: [0, 8.4, 0], c: '#ff7fa8', top: '#ffc3d6' }));
  L.push(part(lathe([[2.0, 0], [2.35, 0.12], [2.3, 0.42], [1.7, 0.9], [1.0, 2.3], [0.45, 3.4], [0, 4.4]], { seg: 32, steps: 24 }), { p: [0, 9.6, 0], c: '#58cdb2', top: '#d5fff0' }), place(swirlCream(1.0, 1.3), [0, 12.9, 0])); L.push(place(cherry(0.42), [0, 14.45, 0]));
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; L.push(part(ball(0.17, 9), { p: [Math.cos(a) * 2.2, 9.98, Math.sin(a) * 2.2], c: [P.red, P.yel, '#fff', '#8b6bff'][i % 4], jitter: 0 })); }
  for (let k = 0; k < 4; k++) { const M = matrix([0, 8.4, 0], [0, k * Math.PI / 2, 0]), q = (g) => g.applyMatrix4(M); lit.push(q(part(cyl(0.98, 0.98, 0.12, 28), { p: [0, 0, 1.46], r: [Math.PI / 2, 0, 0], c: '#fff0b0', jitter: 0 })));
    L.push(q(part(new THREE.TorusGeometry(1.0, 0.13, 10, 32), { p: [0, 0, 1.5], c: '#fffaf3' }))); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; L.push(q(part(ball(i % 3 ? 0.07 : 0.12, 8), { p: [Math.cos(a) * 0.76, Math.sin(a) * 0.76, 1.55], c: i % 3 ? '#8b6bff' : P.red, jitter: 0 }))); }
    L.push(q(part(cbox(0.1, 0.62, 0.07, 0.03), { p: [-0.14, 0.22, 1.6], r: [0, 0, 0.55], c: '#5b2a1a' })), q(part(cbox(0.09, 0.42, 0.07, 0.03), { p: [0.16, 0.1, 1.6], r: [0, 0, -1], c: '#5b2a1a' }))); win.push([0, 8.4, 0]);
    for (const y of [1.6, 3.6, 5.5]) { const M2 = matrix([0, y, 0], [0, k * Math.PI / 2 + Math.PI / 8, 0]), z = 1.52 - y * 0.03; lit.push(part(capsule(0.24, 0.42, 10), { p: [0, 0, z], s: [1, 1, 0.3], c: '#ffb83d', top: '#ffd978', jitter: 0 }).applyMatrix4(M2)); L.push(part(capsule(0.33, 0.42, 10), { p: [0, 0, z - 0.06], s: [1, 1, 0.3], c: '#fffaf3' }).applyMatrix4(M2)); } }
  return { geo: fuse(L), lit: fuse(lit) };
}
export const swirlCream = (r = 1, h = 1.4, turns = 3.2, c = '#e9cdf8', top = '#fffaf3') => part(deform(new THREE.CylinderGeometry(0.001, r, h, 34, 18), (v) => { const k = clamp((v.y + h / 2) / h), a = Math.atan2(v.z, v.x), q = r * Math.pow(1 - k, 0.72) * (1 + 0.13 * Math.sin(a * 5 + k * turns * 5)) * (k < 0.04 ? 0.86 : 1), l = Math.hypot(v.x, v.z) || 1; const m = Math.min(l / (r * Math.max(0.001, 1 - k) || 1), 1); v.x = Math.cos(a) * q * (m > 0.5 ? 1 : 0); v.z = Math.sin(a) * q * (m > 0.5 ? 1 : 0); v.y = k * h; }), { c, top });
/** Waffle tube with a pressed diamond grid (outside only). */
export function waffle(r0, r1, h, seg = 24, rows = 12) {
  const S = seg * 4, V = rows * 4, pos = [], col = [], idx = [], a = new THREE.Color('#a8602a'), b = new THREE.Color('#f2b566'), c = new THREE.Color();
  for (let i = 0; i <= V; i++) for (let j = 0; j <= S; j++) { const v = i / V, u = j / S * TAU, d1 = Math.abs(((j + i * 1) / 4) % 1 - 0.5) * 2, d2 = Math.abs((((j - i * 1) / 4) % 1 + 1) % 1 - 0.5) * 2, e = Math.max(d1, d2), rib = smooth(0.4, 0.9, e), r = lerp(r0, r1, v) + rib * Math.max(r0, r1) * 0.045; pos.push(Math.cos(u) * r, (v - 0.5) * h, -Math.sin(u) * r); c.copy(a).lerp(b, 0.25 + 0.75 * rib); col.push(c.r, c.g, c.b); }
  for (let i = 0; i < V; i++) for (let j = 0; j < S; j++) { const q = i * (S + 1) + j; idx.push(q, q + 1, q + S + 1, q + 1, q + S + 2, q + S + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** The big candy tree of the village square: tiers of gumdrop jelly, icing, baubles, and a star. */
export function bigTree() {
  const L = [], lit = [], pts = [], r = rng(5), cols2 = [['#1fae86', '#6ff0b8'], ['#ff6f9f', '#ffb7d0'], ['#1fae86', '#6ff0b8'], ['#8f6bff', '#cdb8ff'], ['#1fae86', '#6ff0b8']]; let y = 1.0, R = 3.3;
  L.push(part(waffle(0.7, 0.6, 1.6, 10, 3), { p: [0, 0.6, 0] }), part(blob(2.6, { detail: 3, lumps: 0.1 }), { s: [1.2, 0.22, 1.2], c: '#d9bff5', top: '#fff3ec' }));
  for (let i = 0; i < 5; i++) { const h = R * 1.0 + 0.4; L.push(part(lathe([[0, 0], [R * 0.8, -0.05], [R, h * 0.1], [R * 0.88, h * 0.36], [R * 0.45, h * 0.85], [0, h]], { seg: 32, steps: 11 }), { p: [0, y, 0], c: cols2[i][0], top: cols2[i][1] }), place(icingRing(R * 0.94, h, i * 2), [0, y + 0.05, 0], [0, i, 0], [1, 1, 1]));
    const n = Math.round(R * 5); for (let k = 0; k < n; k++) { const a = k / n * TAU + i * 0.4, q = [Math.cos(a) * R * 1.0, y + h * 0.2 + 0.1 * Math.sin(k * 2.1), Math.sin(a) * R * 1.0], c = ['#ffd04f', '#ff5d8f', '#6fe6ff', '#fff2c0', '#b58cff'][k % 5]; lit.push(part(ball(0.15, 7), { p: q, c, jitter: 0 })); if (k % 2 === 0) pts.push({ p: q, c, s: 1.1 }); }
    y += h * 0.62; R *= 0.76; }
  const st = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? 0.42 : 0.95; st.push([Math.cos(a) * q, Math.sin(a) * q]); }
  lit.push(part(puffy(st, { depth: 0.2, bevel: 0.14, curveSegments: 50 }), { p: [0, y + 1.7, 0], c: '#ffc93d', top: '#fff0a0', jitter: 0 })); pts.push({ p: [0, y + 1.7, 0], c: '#ffc23a', s: 4.6 });
  return { geo: fuse(L), lit: fuse(lit), halos: pts, star: y + 1.7 };
}
/** Lamp post: candy cane with a hanging jelly lantern. returns {geo, lit, bulb} */
export function lampPost() { return { geo: fuse(candyCane(3.4, 0.13), part(cyl(0.3, 0.16, 0.14, 14), { p: [1.62, 2.42, 0], c: '#5b2a1a', top: '#8a4a2c' }), part(cyl(0.05, 0.05, 0.3, 6), { p: [1.62, 2.55, 0], c: '#5b2a1a' }), part(cyl(0.16, 0.22, 0.1, 14), { p: [1.62, 1.88, 0], c: '#5b2a1a' })), lit: fuse(part(ball(0.27, 14), { p: [1.62, 2.14, 0], c: '#ffb640', top: '#ffe08a', jitter: 0 })), bulb: [1.62, 2.14, 0] }; }

/* ---------- viaduct, train ---------- */
/** Wafer viaduct along X centred on 0, deck top at y=0. gaps: [[x0,x1]...] arches; ground(x)->y */
export function viaduct(x0, x1, spans, ground) {
  const L = [], top = -0.9, w = 2.1; // deck: layered wafer
  const n = Math.round((x1 - x0) / 3); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * (i + 0.5) / n, s = (x1 - x0) / n - 0.05; L.push(part(cbox(s, 0.24, w, 0.05), { p: [a, -0.12, 0], c: '#c57c3e', top: '#f0b468' }), part(cbox(s + 0.05, 0.2, w - 0.2, 0.05), { p: [a, -0.33, 0], c: '#fff0e2', top: '#ffe0ea' }), part(cbox(s, 0.24, w, 0.05), { p: [a, -0.55, 0], c: '#b96f34', top: '#e0a055' })); }
  for (let k = 0; k <= spans.length; k++) { const a = k === 0 ? x0 : spans[k - 1][1], b = k === spans.length ? x1 : spans[k][0]; const m = (a + b) / 2, W = Math.max(0.9, b - a); if (b - a < 0.2 || k === 0 || k === spans.length || -0.6 - ground(m) < 0.8) continue; const gy = ground(m) - 0.4, h = -0.6 - gy; const rows = Math.max(2, Math.round(h / 0.75));
    for (let i = 0; i < rows; i++) L.push(part(cbox(W + 0.12 * (i % 2), h / rows - 0.03, w * 0.86 + 0.12 * (i % 2), 0.12), { p: [m, gy + (i + 0.5) * h / rows, 0], c: i % 2 ? '#ffd9e6' : '#a85f2c', top: i % 2 ? '#fff6f0' : '#e09a52' })); }
  for (const [a, b] of spans) { const m = (a + b) / 2, q = (b - a) / 2, rise = Math.min(q, 3.4); // arch
    const s = new THREE.Shape(); s.moveTo(a - 0.1, -0.62); s.lineTo(b + 0.1, -0.62); s.lineTo(b + 0.1, -0.7 - rise); for (let i = 0; i <= 18; i++) { const t = i / 18 * Math.PI; s.lineTo(m + Math.cos(t) * q, -0.7 - rise + Math.sin(t) * (rise - 0.35)); } s.lineTo(a - 0.1, -0.7 - rise);
    const g = new THREE.ExtrudeGeometry(s, { depth: w * 0.72, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 1 }); g.translate(0, 0, -w * 0.36); L.push(part(g, { c: '#b2682f', top: '#e8a860', jitter: 0.1 }));
    for (const z of [-1, 1]) { const pt = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI; pt.push([m + Math.cos(t) * (q + 0.05), -0.7 - rise + Math.sin(t) * (rise - 0.25), z * (w * 0.36 + 0.1)]); } L.push(part(tube(pt, 0.11, { seg: 24, sides: 7 }), { c: '#e6cdf6', top: '#fffaf3' })); } }
  for (const z of [-1, 1]) { const m = Math.round((x1 - x0) / 1.2); for (let i = 0; i <= m; i++) { const x = x0 + (x1 - x0) * i / m; L.push(part(lathe([[0, 0], [0.2, 0.02], [0.22, 0.12], [0.12, 0.3], [0, 0.36]], { seg: 7, steps: 4 }), { p: [x, 0, z * (w / 2 - 0.12)], c: ['#ff8fb4', '#8ff0d0', '#ffd04f', '#a99bff'][i % 4], top: '#ffffff' })); }
    const wv = []; for (let i = 0; i <= m * 2; i++) wv.push([x0 + (x1 - x0) * i / (m * 2), -0.34 + (i % 2 ? 0.1 : -0.16), z * (w / 2 + 0.03)]); L.push(part(tube(wv, 0.07, { seg: m * 2, sides: 4 }), { c: '#fffaf3' })); }
  const ties = Math.round((x1 - x0) / 0.7); for (let i = 0; i < ties; i++) L.push(part(cbox(0.22, 0.08, 1.15, 0.03), { p: [x0 + (x1 - x0) * (i + 0.5) / ties, 0.04, 0], c: '#5b2a1a', top: '#8a4a2c' })); for (const z of [-0.36, 0.36]) L.push(place(candyTube([[x0, 0.13, z], [(x0 + x1) / 2, 0.13, z], [x1, 0.13, z]], 0.055, { colors: stripes('#fff6f0', '#ff6f9a'), twist: 3, seg: 60 })));
  return fuse(L);
}
/** Train parts face +X, wheels stand on y=0. */
export function trainEngine() { const L = []; L.push(part(cbox(2.5, 0.3, 1.1, 0.1), { p: [0, 0.5, 0], c: '#5b2a1a', top: '#8a4a2c' }), place(stripedLathe([[0, -0.8], [0.5, -0.78], [0.56, -0.6], [0.56, 0.6], [0.48, 0.8], [0, 0.86]], stripes('#ff4f78', '#ff4f78', '#ff86a5'), 0, 10), [0.45, 1.12, 0], [0, 0, -Math.PI / 2]), part(rbox(0.95, 1.35, 1.12, 0.14, 3), { p: [-0.72, 1.3, 0], c: '#3fbfa6', top: '#a5f7de' }), part(rbox(1.25, 0.24, 1.4, 0.11, 3), { p: [-0.72, 2.06, 0], c: '#e6cdf6', top: '#fffaf3' }), part(lathe([[0.16, 0], [0.16, 0.3], [0.32, 0.62], [0.34, 0.72], [0.2, 0.7], [0, 0.6]], { seg: 16, steps: 14 }), { p: [0.92, 1.6, 0], c: '#ffb83d', top: '#fff0b0' }), part(ball(0.2, 12), { p: [0.3, 1.72, 0], c: '#ffd04f' }), part(ball(0.2, 12), { p: [1.4, 1.12, 0], s: [0.5, 1, 1], c: '#fff0a8', jitter: 0 }), part(ball(0.13, 10), { p: [1.4, 1.0, 0], c: P.red }));
  for (const z of [-1, 1]) L.push(part(cbox(0.5, 0.5, 0.06, 0.05), { p: [-0.72, 1.5, z * 0.56], c: '#ffcf6a', jitter: 0 }), part(new THREE.TorusGeometry(0.13, 0.05, 6, 14), { p: [1.42, 1.32, z * 0.24], r: [0, Math.PI / 2, 0], c: '#fff' })); const cow = []; for (let i = -2; i <= 2; i++) cow.push(part(cbox(0.12, 0.34, 0.12, 0.04), { p: [1.4 - Math.abs(i) * 0.06, 0.34, i * 0.2], r: [0, 0, 0.5], c: '#fffaf3' })); return fuse(L, cow); }
export function trainCar(i) { const C = [['#ff8fb4', '#ffd0de'], ['#8aa0ff', '#dbe4ff'], ['#ffc65a', '#fff0b8']][i % 3], L = [part(cbox(2.0, 0.22, 1.05, 0.08), { p: [0, 0.48, 0], c: '#5b2a1a', top: '#8a4a2c' }), part(rbox(1.9, 0.72, 1.12, 0.14, 3), { p: [0, 0.92, 0], c: C[0], top: C[1] })], r = rng(i + 3);
  for (const z of [-1, 1]) { const zz = []; for (let k = 0; k <= 10; k++) zz.push([-0.85 + k * 0.17, 0.92 + (k % 2 ? 0.14 : -0.14), z * 0.57]); L.push(part(tube(zz, 0.045, { seg: 22, sides: 5 }), { c: '#fffaf3' })); }
  if (i % 3 === 0) for (let k = 0; k < 9; k++) L.push(part(gumdrop(), { p: [-0.6 + (k % 3) * 0.6, 1.1 + (k > 5 ? 0.2 : 0), -0.3 + (k % 2) * 0.55], s: r.range(0.6, 0.85), c: [P.red, P.yel, '#5fe0a0', '#8b6bff', '#62d8ff'][k % 5] })); else if (i % 3 === 1) L.push(place(donut('#c57c3e', '#ff86ab', 3), [-0.35, 1.7, 0], [1.2, 0, 0.2], 0.72), place(swirl(0.55, 0.16), [0.55, 1.75, 0.1], [0, 0.3, 0])); else for (let k = 0; k < 6; k++) L.push(part(ball(0.33, 14), { p: [-0.6 + (k % 3) * 0.6, 1.32, k < 3 ? -0.26 : 0.26], c: ['#ff9ec4', '#9ff0d8', '#fff0dc', '#b7a8ff', '#ffb27a', '#ff6f8f'][k], top: '#fff' })); return fuse(L); }
export const wheel = () => fuse(place(swirl(0.32, 0.12, RW, 1.4, 8), [0, 0, 0]));

/* ---------- sky things ---------- */
/** Cupcake hot-air balloon */
export function balloon(cols) { const L = [], n = 16, cup = lathe([[1.0, 0], [1.25, 0.5], [1.85, 1.5], [2.1, 2.0]], { seg: 64, steps: 4 }); L.push(part(deform(cup, (v) => { const a = Math.atan2(v.z, v.x), m = 1 + 0.045 * Math.sign(Math.sin(a * n)) ; v.x *= m; v.z *= m; }), { c: cols[0], top: cols[1] }), part(cyl(1, 1, 0.1, 20), { c: cols[0] }));
  L.push(place(swirlCream(2.4, 3.2, 3.4, cols[2], cols[3]), [0, 1.9, 0]), place(cherry(0.55), [0, 5.2, 0])); const r = rng(3); for (let i = 0; i < 34; i++) { const a = r() * TAU, k = r.range(0.05, 0.75), q = 2.42 * Math.pow(1 - k, 0.72); L.push(part(cbox(0.11, 0.32, 0.11, 0.04), { p: [Math.cos(a) * q, 1.95 + k * 3.2, Math.sin(a) * q], r: [r() * 3, r() * 3, r() * 3], c: r.pick([P.red, P.yel, '#5fd6ff', '#8b6bff', '#5fe0a0']), jitter: 0 })); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.78; L.push(part(cyl(0.03, 0.03, 1.5, 5), { p: [Math.cos(a) * 0.65, -0.7, Math.sin(a) * 0.65], c: '#fff4ee' })); } L.push(part(waffle(0.5, 0.75, 0.9, 8, 3), { p: [0, -1.75, 0] }), part(new THREE.TorusGeometry(0.76, 0.09, 8, 22), { p: [0, -1.3, 0], r: [Math.PI / 2, 0, 0], c: '#fffaf3' })); return fuse(L); }
/** Cable car cabin: a big wrapped sweet with windows, hanging from (0,0,0) */
export function cabin(c, top) { const L = [part(cyl(0.05, 0.05, 1.3, 7), { p: [0, -0.65, 0], c: '#5b2a1a' }), part(cbox(1.0, 0.16, 0.2, 0.07), { p: [0, 0, 0], c: '#5b2a1a', top: '#8a4a2c' }), part(rbox(2.0, 1.5, 1.6, 0.5, 5), { p: [0, -2.05, 0], c, top }), part(rbox(1.7, 0.4, 1.35, 0.19, 3), { p: [0, -1.3, 0], c: '#e6cdf6', top: '#fffaf3' })];
  const lit = []; for (const s of [-1, 1]) { lit.push(part(cbox(1.3, 0.62, 0.05, 0.02), { p: [0, -1.92, s * 0.8], c: '#ffc34a', jitter: 0 }), part(cbox(0.05, 0.6, 0.9, 0.02), { p: [s * 1.0, -1.92, 0], c: '#ffc34a', jitter: 0 })); L.push(part(cbox(1.5, 0.1, 0.1, 0.04), { p: [0, -2.28, s * 0.82], c: '#fffaf3' }), part(cbox(0.08, 0.62, 0.08, 0.03), { p: [0, -1.92, s * 0.83], c: '#fffaf3' })); } return { geo: fuse(L), lit: fuse(lit) }; }
/** Six-sided crystal, pointing up */
export function crystal(seed = 1) { const r = rng(seed), L = []; const one = (h, w, p, ro, a, b) => L.push(part(fuse(part(new THREE.CylinderGeometry(w, w * 0.72, h, 6, 1).toNonIndexed(), { p: [0, h / 2, 0] }), part(new THREE.ConeGeometry(w, w * 1.7, 6, 1).toNonIndexed(), { p: [0, h + w * 0.85, 0] })), { p, r: ro, c: a, top: b, jitter: 0.12 }));
  one(1.9, 0.42, [0, -0.2, 0], [0, 0, 0], '#b9b0e6', '#ffffff'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(); one(r.range(0.6, 1.3), r.range(0.18, 0.3), [Math.cos(a) * 0.35, -0.15, Math.sin(a) * 0.35], [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55], '#a99fe0', '#ffffff'); } const g = fuse(L).toNonIndexed(); g.computeVertexNormals(); return g; }
