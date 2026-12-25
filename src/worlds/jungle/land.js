// Jungle Dash: where everything is. Path, ground, river, gorge, cliffs, valley. The ride goes towards -z.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, noise2, noise3, fbm2, clay, paint, terrain, mesh, rng } from '../../kit.js';

export const FLIGHT = { duration: 34, easeOut: 4, bank: 0.8, keys: [
  { p: [0.6, 4.3, 14.5], look: [0.1, 3.9, -8], speed: 0.8 },
  { p: [-0.4, 3.9, 4], look: [-1.8, 3.4, -16], speed: 0.85 },
  { p: [-2.2, 3.5, -8], look: [-2.4, 3.3, -28], speed: 0.95 },
  { p: [-2.6, 3.4, -20], look: [-0.9, 2.9, -40], speed: 0.95 },
  { p: [-0.9, 3.7, -32], look: [2.2, 2.6, -52], speed: 0.95 },
  { p: [1.7, 4.8, -43], look: [3.0, 1.9, -62], speed: 0.95 },
  { p: [2.2, 4.8, -54], look: [0.9, 2.9, -76], speed: 0.95 },
  { p: [0.5, 3.6, -66], look: [0, 3.2, -88], speed: 0.95 },
  { p: [-0.1, 3.5, -80], look: [2.2, 3.4, -101], speed: 0.95 },
  { p: [-1.6, 4.6, -93], look: [11, 2.6, -108], speed: 0.95 },
  { p: [-4.6, 5.8, -105], look: [14, 2.6, -118], speed: 1 },
  { p: [-4.4, 6.2, -118], look: [9, 3.4, -134], speed: 1 },
  { p: [-1.4, 5.8, -130], look: [0.6, 5.0, -152], speed: 1 },
  { p: [0, 5.8, -142], look: [0, 4.6, -172], speed: 1.05 },
  { p: [0.5, 6.4, -156], look: [0, 4.6, -190], speed: 1 },
  { p: [1.7, 5.4, -169], look: [0, 5, -205], speed: 0.95 },
  { p: [0.7, 4.7, -180], look: [0, 5.2, -210], speed: 0.9 },
  { p: [0, 4.4, -186.5], look: [0, 5.5, -212], speed: 0.8 },
] };
export const RIVER = { a: -44.5, b: -61.5, y: -0.95 }, FALL = -141, MOUTH = [0, 4.6], VY = 0, SEA = -1.5; // valley floor and lagoon level
/** middle of the jungle path */
export const cx = (z) => 3.4 * Math.sin((z - 14) * 0.066) * smooth(-74, -58, z) * smooth(24, 8, z);
export const POND = [9.6, -5.5, 5.2, 4.4];
const pondD = (x, z) => Math.hypot((x - POND[0]) / POND[2], (z - POND[1]) / POND[3]) + 0.08 * noise2(x * 0.8, z * 0.8);
export function height(x, z) {
  const c = cx(z), d = Math.abs(x - c), wide = 1.6 * smooth(-16, 0, z) + 2.2 * smooth(6, 2, Math.abs(z + 33)); // clearings
  let h = 0.12 * noise2(x * 0.5, z * 0.5) * smooth(1.5, 3, d) + 3.2 * smooth(3.4 + wide, 10 + wide, d) + 4.5 * smooth(10, 26, d) + 1.1 * fbm2(x * 0.11 + 5, z * 0.11, 3) * smooth(4 + wide, 11, d);
  h -= 0.1 * smooth(2.2, 1.5, d);
  const p = pondD(x, z); if (p < 1.4) h = lerp(-1.1, Math.min(h, 0.4), smooth(0.72, 1.12, p));
  const rv = smooth(RIVER.a + 2.2, RIVER.a - 1.6, z + 0.9 * noise2(x * 0.18, 3)) * smooth(RIVER.b - 2.2, RIVER.b + 1.6, z + 0.9 * noise2(x * 0.18, 9)); h = lerp(h, -2.6, rv * smooth(46, 30, Math.abs(x) * 0.5));
  if (z < -62) { const k = smooth(-62, -67, z); h = lerp(h, d < 7 ? 0 : 3.2 * smooth(7, 13, d) + 3.5 * smooth(13, 26, d), k); if (z < -66 && d > 3.3 && d < 6.6) h = Math.min(h, lerp(h, -2, smooth(3.3, 3.7, d) * smooth(6.6, 6.1, d) * smooth(-66, -67, z) * smooth(-97.5, -96.5, z))); }
  if (z < -69.6 && z > -77 && d < 5) h = Math.min(h, lerp(h, -2, smooth(-69.9, -70.4, z) * smooth(-76.7, -76.2, z)));
  if (z < -96) h = lerp(h, -16, smooth(-96, -100, z + 1.2 * noise2(x * 0.3, 1)));
  return h;
}
const C = (h) => new THREE.Color(h);
export function ground() {
  const sand = C('#ffd68c'), sand2 = C('#f0ac66'), g0 = C('#0f8a58'), g1 = C('#38b84c'), g2 = C('#93dc4a'), mud = C('#b0684c'), stone = C('#e2a268'), o = C('#fff'), pebble = C('#ffe3ae');
  return terrain({ w: 92, d: 134, cx: 0, cz: -35, seg: 96, segD: 176, height, color: (x, z, y, slope) => {
    const d = Math.abs(x - cx(z)) + 0.5 * noise2(x * 0.9, z * 0.9), n = noise2(x * 0.28, z * 0.28) * 0.5 + 0.5;
    o.copy(g0).lerp(g1, clamp(n * 1.3)).lerp(g2, clamp((n - 0.5) * 1.6 + 0.12 * noise2(x * 1.6, z * 1.6))); o.lerp(g0, smooth(9, 24, d) * 0.6);
    const pk = smooth(2.7, 2.1, d); if (pk > 0) o.lerp(C('#fff').copy(sand).lerp(sand2, 0.5 + 0.5 * noise2(x * 1.1, z * 0.7)).lerp(pebble, smooth(0.45, 0.7, noise2(x * 2.2 + 4, z * 2.2)) * 0.8), pk);
    if (y < -0.35) o.lerp(mud, smooth(-0.35, -0.8, y)); if (z < -64) { const k = smooth(-64, -67, z) * smooth(8, 6.8, d); o.lerp(stone, k); if (y < -0.4) o.lerp(C('#c0452c'), k); }
    return slope > 0.35 && y > -1 ? o.lerp(mud, smooth(0.35, 0.6, slope) * 0.6) : o;
  } });
}
/**
 * A cliff face: a wall that follows [[x,z],...] from y0 to y1, facing left of the direction of travel (flip with side = -1).
 * Rounded ledges, strata, moss on everything that looks up.
 */
export function cliff({ pts, y0 = -16, y1 = 14, cols = 60, rows = 26, seed = 1, depth = 2.2, side = 1, lean = 0.12, c = ['#7a3f6a', '#c4604f', '#f0a45c', '#ffd28a'], moss = ['#1f9a58', '#8fe052'], top = 6 }) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), P = [], K = [], I = [], p = new THREE.Vector3(), t = new THREE.Vector3(), H = y1 - y0, R = rows + 5, q = C('#fff'), cc = c.map(C), m0 = C(moss[0]), m1 = C(moss[1]);
  for (let i = 0; i <= cols; i++) { const u = i / cols; curve.getPointAt(u, p); curve.getTangentAt(u, t); const nx = t.z * side, nz = -t.x * side, s = u * curve.getLength();
    const rim = 1.6 * noise2(s * 0.12 + seed, 4) + 0.7 * noise2(s * 0.4, seed);
    for (let j = 0; j <= R; j++) { let v = Math.min(1, j / rows), y = y0 + (H + rim) * v, off; const over = Math.max(0, j - rows) / 5;
      const led = Math.abs(((v * H * 0.21 + 0.7 * noise2(s * 0.09, seed + v * 1.3)) % 1 + 1) % 1 - 0.5) * 2; // ledges
      off = depth * (0.55 * noise3(s * 0.13 + seed * 3, y * 0.16, seed) + 0.3 * noise3(s * 0.4, y * 0.42, seed + 7)) + 1.0 * Math.pow(led, 2.5) - lean * v * H; off -= over * top + 0.5 * over; y += 0.9 * Math.sin(over * 1.6) + (over ? 0.5 * noise2(s * 0.5, over * 5) : 0);
      P.push(p.x + nx * off, y, p.z + nz * off); K.push(v, s, over); } }
  const W = R + 1; for (let i = 0; i < cols; i++) for (let j = 0; j < R; j++) { const a = i * W + j; side > 0 ? I.push(a, a + W, a + 1, a + 1, a + W, a + W + 1) : I.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal, co = new Float32Array(P.length);
  for (let i = 0; i < N.count; i++) { const v = K[i * 3], s = K[i * 3 + 1], ov = K[i * 3 + 2], x = P[i * 3], y = P[i * 3 + 1], b = clamp(v + 0.07 * noise2(s * 0.2, v * 4) + 0.03 * Math.sin(y * 2.4)) * 2.999, k = Math.floor(b); q.copy(cc[k]).lerp(cc[k + 1], smooth(0.1, 0.9, b - k)); const st = 0.93 + 0.12 * Math.sin(y * 1.9 + noise2(s * 0.3, y * 0.2) * 2.5); q.multiplyScalar(st);
    const up = N.getY(i) + 0.35 * noise3(s * 0.5, y * 0.5, seed), m = Math.max(smooth(0.42, 0.7, up), ov > 0 ? 1 : 0); q.lerp(o2.copy(m0).lerp(m1, clamp(0.5 + 0.7 * noise2(s * 0.35, y * 0.4 + ov * 3))), m); co[i * 3] = q.r; co[i * 3 + 1] = q.g; co[i * 3 + 2] = q.b; }
  g.setAttribute('color', new THREE.BufferAttribute(co, 3)); return g;
}
const o2 = new THREE.Color();
/** rock tunnel the camera arrives through (from z = z0 to z1), seen from inside */
export function tunnel(z0 = 46, z1 = 19.5) {
  const g = new THREE.CylinderGeometry(1, 1, z0 - z1, 34, 26, true).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2), p = g.attributes.position, a = C('#5a2f6a'), b = C('#b85a5a'), d = C('#ffb870'), q = C('#fff'), K = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), an = Math.atan2(y, x), t = (z0 - z) / (z0 - z1), n = noise3(Math.cos(an) * 2.2, Math.sin(an) * 2.2, z * 0.34), m = noise3(Math.cos(an) * 5, Math.sin(an) * 5, z * 0.8); const r = 5.6 + 1.1 * n + 0.45 * m + 1.3 * smooth(0.82, 1, t); p.setXYZ(i, Math.cos(an) * r * 1.12, Math.max(-0.9 + 0.2 * m, 4.2 + Math.sin(an) * r) , z); q.copy(a).lerp(b, clamp(0.45 + n * 0.6 + 0.3 * m)).lerp(d, smooth(0.55, 1, t) * 0.75); if (y < -0.72) q.lerp(C('#f0b878'), 0.8); K[i * 3] = q.r; K[i * 3 + 1] = q.g; K[i * 3 + 2] = q.b; }
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count * 3; i++) N.array[i] *= -1; const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } return g;
}
/* ---------- mine railway: from the ruins, round the gorge and up the ramp into the laughing idol's mouth ---------- */
export const TRACK = new THREE.CatmullRomCurve3([[0, 0.35, -90], [1.2, 0.35, -94], [5.5, 0.5, -98.5], [11.5, 0.7, -103], [15.2, -0.2, -110], [14.6, -1.8, -118], [10.2, -2.6, -126], [4.6, -1.2, -132.5], [1.0, 1.0, -138], [0, 2.6, -143]].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
TRACK.arcLengthDivisions = 400;
/** valley ground: lagoon in the middle, festival island in front of the temple */
export const ISLE = { z: -212, R: 25 };
export function valleyH(x, z) {
  const e = Math.hypot(x / 1.35, z - ISLE.z - 5) + 1.6 * noise2(x * 0.16, z * 0.16), isle = smooth(ISLE.R, ISLE.R - 4.5, e); const bank = smooth(30, 48, Math.abs(x) + 3 * noise2(z * 0.08, 2) + 0.12 * (z + 200)) * smooth(-300, -200, z + 40) ;
  let y = lerp(-5, VY + 0.12 * noise2(x * 0.4, z * 0.4), isle); y = Math.max(y, lerp(-5, 5 + 4 * fbm2(x * 0.05, z * 0.05, 3), bank)); y = Math.max(y, lerp(-5, 7 + 5 * noise2(x * 0.05, 3), smooth(-252, -275, z))); return y;
}
export function valley() {
  const sand = C('#ffdf9a'), g0 = C('#1f9f58'), g1 = C('#62cc48'), g2 = C('#c4ee5a'), pave = C('#f7c27a'), pave2 = C('#e79a5c'), o = C('#fff');
  return terrain({ w: 170, d: 170, cx: 0, cz: -232, seg: 120, segD: 120, height: valleyH, color: (x, z, y) => { const n = noise2(x * 0.22, z * 0.22) * 0.5 + 0.5; if (y < SEA + 0.75 + 0.3 * noise2(x, z)) return o.copy(sand); o.copy(g0).lerp(g1, clamp(n * 1.4)).lerp(g2, clamp((n - 0.5) * 1.7)); const e = Math.hypot(x / 1.55, z + 206); const pl = smooth(11.5, 10.8, e + 0.7 * noise2(x * 0.8, z * 0.8)); if (pl > 0) o.lerp(C('#fff').copy(pave).lerp(pave2, smooth(-0.2, 0.3, Math.sin(e * 2.6)) * 0.7), pl); return o; } });
}
