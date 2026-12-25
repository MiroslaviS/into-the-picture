// The circuit and the land it lies on.
import * as THREE from 'three';
import { clay, smooth, lerp, clamp, noise2, fbm2, shared, TAU } from '../../kit.js';
import { Road, curve, toyMat } from './util.js';

export const W = 3.9, LOOP = { x: -4, z: -56, R: 10, off: 4.1 }, WASH = { x: 13, z0: -95, z1: -113 }, RIM = [-174, -212], LIP = -171.5, LAND = -212.5, FINISH = -228, CAVE = -259;
const Z0 = LOOP.z + LOOP.off, Z1 = LOOP.z - LOOP.off, X = LOOP.x;
const loopRing = (n = 80) => [...Array(n + 1)].map((_, i) => { const a = i / n * TAU; return { p: new THREE.Vector3(X + LOOP.R * Math.sin(a), LOOP.R * (1 - Math.cos(a)), lerp(Z0, Z1, smooth(0.04, 0.96, i / n))), up: new THREE.Vector3(-Math.sin(a), Math.cos(a), 0) }; });
const JUMP = 13; // apex of the big jump
/* the race road: grid -> banked hairpin -> loop -> car wash -> ramp ~ jump ~ landing -> finish -> cave */
const before = curve([[58, 0, -26], [40, 0, -18.7], [24, 0, -12.2], [12, 0, -7.4], [2, 0, -3.3], [-5.5, 0.35, -0.2, 0.1], [-11.6, 1.0, -0.2, 0.24], [-16.2, 1.1, -5.2, 0.26], [-17.4, 0.5, -12, 0.12], [-17.6, 0, -20], [-17.9, 0, -30], [-17.0, 0.15, -39, 0.05], [-14.0, 0, -46.6], [-9.2, 0, -51.4], [X - 1.4, 0, Z0 - 0.02], [X, 0, Z0]]);
const after = curve([[X, 0, Z1], [X + 2.4, 0, Z1 - 0.02], [4.6, 0, Z1 - 1.0], [11, 0, -65.2], [13.6, 0, -72.5], [13.9, 0, -80], [13.4, 0, -90], [13, 0, -104], [12.4, 0, -118], [10.4, 0, -130], [7.8, 0, -142], [6.2, 0, -151], [5.6, 0.7, -158], [5.2, 2.9, -165], [5, 6, LIP]]);
const jumpY = (u) => lerp(6, 3.2, u) + (JUMP - 4.6) * 4 * u * (1 - u);
const air = [...Array(41)].map((_, i) => { const u = i / 40; return { p: new THREE.Vector3(lerp(5, 4, u), jumpY(u), lerp(LIP, LAND, u)) }; });
const home = curve([[4, 3.2, LAND], [3.6, 1.2, -218.5], [3, 0.1, -224], [1.8, 0, -232], [0.6, 0, -243], [0, 0, -256], [0, 0, -275], [0, 0, -300]]);
const rail = [...before, ...loopRing().slice(1), ...after.slice(1), ...air.slice(1), ...home.slice(1)];
export const road = new Road(rail);
const sOf = (p, s0, s1) => road.near(p.x, p.z, s0, s1);
export const S = {}; { let a = 0; const L = (l) => { let q = 0; for (let i = 1; i < l.length; i++) q += l[i].p.distanceTo(l[i - 1].p); return q; }; S.loop0 = a = L(before); S.loop1 = a += L(loopRing()); S.lip = a += L(after); S.land = a += L(air); S.end = a += L(home); S.grid = sOf({ x: 0, z: -2.4 }, 0, 100) + 2.6; S.finish = sOf({ x: 2, z: FINISH }, S.land, S.end); S.cave = sOf({ x: 0, z: CAVE }, S.land, S.end); S.wash0 = sOf({ x: WASH.x, z: WASH.z0 }, S.loop1, S.lip); S.wash1 = sOf({ x: WASH.x, z: WASH.z1 }, S.loop1, S.lip); }

/* the show circuit: always busy, shares the loop, climbs back over a bridge */
const showA = curve([[X, 0, Z1], [X + 2.4, 0, Z1 - 0.02], [7, 0, Z1 - 0.6], [17, 0.1, -62.8], [25.5, 2.4, -69.5, -0.2], [27, 5.2, -78, -0.2], [20, 7.6, -84.8, -0.08], [8, 8, -86.4], [-8, 8, -86.4], [-21, 7.4, -84.6, -0.08], [-31, 5.4, -78, -0.24], [-33, 2.9, -67, -0.28], [-28, 0.7, -57, -0.1], [-18, 0, -52.6], [X - 3, 0, Z0 - 0.02], [X, 0, Z0]]);
export const show = new Road([...loopRing(), ...showA.slice(1)]);

/** is this side of the road free of the other road (then it gets a kerb)? */
const kp = new THREE.Vector3(), ks = new THREE.Vector3(); const hits = (R, own, s) => { for (let i = 0; i <= R.n; i += 2) { if (own && Math.abs(i * R.ds - s) < 14) continue; const dx = R.P[i * 3] - kp.x, dy = R.P[i * 3 + 1] - kp.y, dz = R.P[i * 3 + 2] - kp.z; if (Math.abs(dy) < 1.5 && dx * dx + dz * dz < (W + 1.0) ** 2) return true; } return false; };
export const free = (R, other) => (s, side) => { R.get(R.P, s, kp); if (kp.z > -38 || kp.z < -98 || kp.y > 4) return true; R.get(R.S, s, ks); kp.addScaledVector(ks, side * (W + 0.4)); return !hits(R, true, s) && !hits(other, false, 0); };

/* ---------- ribbons ---------- */
let roadMaterial; export function roadMat() {
  if (roadMaterial) return roadMaterial; const base = clay(null, { rough: 0.62, rim: 0.12 }), m = roadMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  m.onBeforeCompile = (s) => { base.onBeforeCompile(s); s.uniforms.uTime = shared.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rd; varying vec4 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vR = rd;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vR; uniform float uTime; float boostGlow;
      float rh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y); }
      float ln(float d, float w){ float a = fwidth(d); return 1. - smoothstep(w - a, w + a, abs(d)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        boostGlow = 0.; if (vR.x < 90.) { float x = vR.x, s = vR.y, a = abs(x); vec3 c = mix(vec3(.105, .085, .2), vec3(.17, .14, .3), .5 + .5 * rn(vec2(x * .8, s * .11))); c *= .9 + .2 * rn(vec2(x * 9., s * 9.));
          float mk = smoothstep(.55, .75, rn(vec2(s * .045, 3.))); c *= 1. - .34 * mk * max(ln(x - 1.1 - sin(s * .07) * .8, .16), ln(x - 2.6 - sin(s * .07) * .8, .16)) ; c *= 1. - .3 * smoothstep(.5, .7, rn(vec2(s * .05, 9.))) * max(ln(x + 2.5 + sin(s * .09) * .5, .15), ln(x + 1. + sin(s * .09) * .5, .15));
          float ds = abs(fract(s / 4.4) - .5) * 4.4; c = mix(c, vec3(1., .86, .55), ln(x, .11) * (1. - smoothstep(1.1, 1.16, ds))); c = mix(c, vec3(.95, .93, 1.), ln(a - ${(W - 0.42).toFixed(2)}, .09));
          if (vR.z > .01) { float ch = fract((s + a * .8) / 2.6 - uTime * 1.5), w = fwidth((s + a * .8) / 2.6) * 1.5; float on = smoothstep(.0, w, ch) * (1. - smoothstep(.5, .5 + w, ch)) * (1. - smoothstep(2.5, 2.56, a)) * smoothstep(.02, .1, vR.z); vec3 hot = mix(vec3(1., .72, .05), vec3(.05, .9, 1.), smoothstep(.0, 1., fract(s / 21.))); c = mix(c, hot, on); boostGlow = on; }
          if (a > ${W.toFixed(2)} && vR.w > .5) { float k = fract(s / 3.2), w = fwidth(s / 3.2); float r = smoothstep(.5 - w, .5 + w, k) - smoothstep(1. - w, 1., k); c = mix(vec3(1., .97, .92), vec3(.93, .07, .09), r); }
          diffuseColor.rgb = c; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * boostGlow * .45;'); };
  m.customProgramCacheKey = () => 'raceRoad'; m.userData.shared = true; return m;
}
/** opts: from,to (metres), kerb(s, side)->bool, boost(s)->0..1, thick(s), shell colour(s) */
export function ribbon(R, { from = 0, to = R.length, step = 0.75, kerb = () => true, boost = () => 0, thick = () => 1.6, shell = () => '#ff9a3c', drop = 0, under = false, capA, capB } = {}) {
  const n = Math.ceil((to - from) / step), pos = [], col = [], rd = [], idx = [], p = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3(), t = new THREE.Vector3(), c = new THREE.Color();
  const E = 0.8, row = []; const cols = (kl, kr, th) => [[-W - E, -th, 1], [-W - E, 0.05, 1], [-W - E, 0.05, 0], [-W - E * 0.7, kl ? 0.17 : 0.0, 0], [-W, kl ? 0.07 : 0, 3], [-W, 0, 3], [-W, 0, 2], [-W / 2, 0, 0], [0, 0, 0], [W / 2, 0, 0], [W, 0, 2], [W, 0, 3], [W, kr ? 0.07 : 0, 3], [W + E * 0.7, kr ? 0.17 : 0.0, 0], [W + E, 0.05, 0], [W + E, 0.05, 1], [W + E, -th, 1], ...(under ? [[W + E, -th, 1], [-W - E, -th, 1]] : [])];
  const M = cols(1, 1, 1).length; void row;
  const rows = []; for (let i = 0; i <= n; i++) { const s = from + (to - from) * i / n, q = shell(s); if (i && q !== rows.at(-1)[1]) rows.push([s, rows.at(-1)[1]]); rows.push([s, q]); }
  for (const [s, sh] of rows) { R.get(R.P, s, p); R.get(R.T, s, t).normalize(); R.get(R.U, s, u).normalize(); r.crossVectors(t, u).normalize(); const kl = kerb(s, -1), kr = kerb(s, 1), b = boost(s); c.set(sh);
    for (const [x, y, k] of cols(kl, kr, thick(s))) { const yy = y - drop, dark = k === 1 && y < 0 ? 0.62 : 1; pos.push(p.x + r.x * x + u.x * yy, p.y + r.y * x + u.y * yy, p.z + r.z * x + u.z * yy); col.push(c.r * dark, c.g * dark, c.b * dark); const lat = k === 2 ? x * 0.999 : k === 3 ? x * 1.004 : x; rd.push(k === 1 ? 100 : lat, s, b, (x < 0 ? kl : kr) ? 1 : 0); } }
  for (let i = 0; i < rows.length - 1; i++) if (rows[i][0] !== rows[i + 1][0]) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const [s, cols2, flip] of [[from, capA, 0], [to, capB, 1]]) if (cols2) { R.get(R.P, s, p); R.get(R.T, s, t).normalize(); R.get(R.U, s, u).normalize(); r.crossVectors(t, u).normalize(); const Q = 10, w = (W + E) * 2 / Q; // closed ends, striped
    for (let q = 0; q < Q; q++) { c.set(cols2[q % 2]); const a = pos.length / 3; for (const [x, y] of [[-W - E + q * w, -thick(s)], [-W - E + (q + 1) * w, -thick(s)], [-W - E + (q + 1) * w, 0.05], [-W - E + q * w, 0.05]]) { pos.push(p.x + r.x * x + u.x * y, p.y + r.y * x + u.y * y, p.z + r.z * x + u.z * y); col.push(c.r, c.g, c.b); rd.push(100, s, 0, 0); } flip ? idx.push(a, a + 2, a + 1, a, a + 3, a + 2) : idx.push(a, a + 1, a + 2, a, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('rd', new THREE.Float32BufferAttribute(rd, 4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- land ---------- */
const GX = [-60, 60], GZ = [-300, 30], GC = 1.5, gw = Math.ceil((GX[1] - GX[0]) / GC) + 1, gh = Math.ceil((GZ[1] - GZ[0]) / GC) + 1, gd = new Float32Array(gw * gh).fill(99), gy = new Float32Array(gw * gh);
const stamp = (R, ok) => { for (let i = 0; i <= R.n; i += 2) { const s = i * R.ds; if (!ok(s)) continue; const x = R.P[i * 3], y = R.P[i * 3 + 1], z = R.P[i * 3 + 2], sx = R.S[i * 3], sy = R.S[i * 3 + 1], sz = R.S[i * 3 + 2], ci = Math.round((x - GX[0]) / GC), cj = Math.round((z - GZ[0]) / GC); for (let a = -11; a <= 11; a++) for (let b = -11; b <= 11; b++) { const q = ci + a, k = cj + b; if (q < 0 || k < 0 || q >= gw || k >= gh) continue; const dx = GX[0] + q * GC - x, dz = GZ[0] + k * GC - z, d = Math.hypot(dx, dz), o = k * gw + q; if (d < gd[o]) { gd[o] = d; const lat = clamp(dx * sx + dz * sz, -W - 1, W + 1); gy[o] = y + lat * sy; } } } };
stamp(road, (s) => (s < S.loop0 + 3 || (s > S.loop1 - 3 && s < S.lip - 13) || s > S.land + 10)); stamp(show, (s) => s > TAU * LOOP.R - 2 && show.get(show.P, s, new THREE.Vector3()).y < 1.6);
const cell = (A, x, z) => { const u = clamp((x - GX[0]) / GC, 0, gw - 1.001), v = clamp((z - GZ[0]) / GC, 0, gh - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, o = j * gw + i; return (A[o] * (1 - f) + A[o + 1] * f) * (1 - g) + (A[o + gw] * (1 - f) + A[o + gw + 1] * f) * g; };
export const roadDist = (x, z) => (x < GX[0] || x > GX[1] || z < GZ[0] || z > GZ[1]) ? 99 : cell(gd, x, z);
export const FLOOR = -8;
export const rims = (x) => [RIM[0] + 2.2 * noise2(x * 0.09, 3) + 1.2 * noise2(x * 0.3, 8) - smooth(14, 60, Math.abs(x)) * 5, RIM[1] + 2.4 * noise2(x * 0.08, 13) + 1.2 * noise2(x * 0.27, 18) + smooth(14, 60, Math.abs(x)) * 4];
export const canyon = (x, z) => { const [a, b] = rims(x), w = 3.4; return smooth(a + 0.6, a - w, z) * smooth(b - 0.6, b + w, z); };
const natural = (x, z) => { const far = smooth(26, 80, Math.abs(x - 2)), cave = smooth(-250, -278, z) * smooth(12, 30, Math.abs(x)); return 0.5 * fbm2(x * 0.05 + 3, z * 0.05, 3) + far * (3 + 7 * (0.5 + 0.5 * noise2(x * 0.03 + 9, z * 0.028))) + cave * 11 + smooth(6, 40, z) * smooth(20, 60, Math.abs(x)) * 3; };
export function height(x, z) {
  let y = natural(x, z) * (z < -240 ? lerp(1, smooth(9, 16, Math.abs(x)), smooth(-240, -252, z)) : 1); const d = roadDist(x, z), k = smooth(W + 0.4, W + 9, d); if (k < 1) y = lerp(cell(gy, x, z) - 0.16, y, k);
  const c = canyon(x, z); return c > 0 ? lerp(y, FLOOR + 1.3 * noise2(x * 0.12, z * 0.2), c) : y;
}
const C = (h) => new THREE.Color(h), g1 = C('#3fae4e'), g2 = C('#7ed04a'), g3 = C('#b6e35a'), s1 = C('#f0a04a'), s2 = C('#ffcf7a'), s3 = C('#ffe3a2'), sand = C('#ffdc9a'), j1 = C('#1f9a57'), j2 = C('#5cc84e'), _c = new THREE.Color(), _d = new THREE.Color();
const STRATA = ['#7a3350', '#b34a4c', '#e2703f', '#f79a4e', '#ffc06a', '#e87b4a', '#c65a4c', '#ffb25e'].map(C);
export const strata = (y, x, z, out = _d) => { const v = (y - FLOOR) / 2.3 + 0.7 * noise2(x * 0.07, z * 0.07 + 4) + 0.15 * noise2(x * 0.5, z * 0.5), i = Math.floor(v), f = v - i, n = STRATA.length; return out.copy(STRATA[((i % n) + n) % n]).lerp(STRATA[(((i + 1) % n) + n) % n], smooth(0.72, 1, f)); };
/** 0 grass, 1 desert */
export const desert = (x, z) => smooth(-104, -134, z + 9 * noise2(x * 0.05, z * 0.05)) * (1 - smooth(-232, -250, z + 8 * noise2(x * 0.06, z * 0.06 + 5)));
const ground = (x, z, y, ny) => {
  const n = 0.5 + 0.5 * fbm2(x * 0.07, z * 0.07, 3), D = desert(x, z), d = roadDist(x, z), jungle = z < -200 ? 1 : 0;
  if (jungle) _c.copy(j1).lerp(j2, n); else { const st = Math.sin((x * 0.7 + z * 0.72) * 0.75), k = smooth(-0.12, 0.12, st); _c.copy(g1).lerp(g2, 0.25 + 0.5 * k + 0.25 * n).lerp(g3, 0.35 * smooth(0.55, 0.85, n) + 0.12 * k); }
  if (D > 0) { const rip = 0.5 + 0.5 * Math.sin(z * 1.1 + x * 0.35 + 3 * noise2(x * 0.1, z * 0.1)); _d.copy(s1).lerp(s2, 0.25 + 0.75 * n).lerp(s3, rip * 0.4); _c.lerp(_d, D); }
  const v = smooth(W + 3.4 + noise2(x * 0.6, z * 0.6) * 0.7, W + 2.7 + noise2(x * 0.6, z * 0.6) * 0.7, d); if (v > 0) _c.lerp(_d.copy(sand).lerp(s2, 0.5 + 0.5 * noise2(x * 1.4, z * 1.4)), v * 0.92);
  if (canyon(x, z) > 0.02) { const k = smooth(0.02, 0.12, canyon(x, z)); _c.lerp(strata(y, x, z), k); if (y < FLOOR + 2.4) _c.lerp(_d.copy(sand), 0.7); }
  return _c;
};
export async function land(ctx) {
  const xs = [], zs = []; for (let x = -130; x < 130;) { xs.push(x); x += Math.abs(x) < 34 ? 1.15 : Math.abs(x) < 60 ? 2.2 : 5; } xs.push(130); for (let z = 46; z > -320;) { zs.push(z); const e = Math.min(Math.abs(z - RIM[0]), Math.abs(z - RIM[1])); z -= e < 9 ? 0.72 : z < -285 ? 4 : 1.25; } zs.push(-320);
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), idx = [];
  for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) { const o = (j * nx + i) * 3, y = height(xs[i], zs[j]); pos[o] = xs[i]; pos[o + 1] = y; pos[o + 2] = zs[j]; } if (j % 16 === 15) await ctx.tick(); }
  for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) { const o = (j * nx + i) * 3, q = ground(xs[i], zs[j], pos[o + 1]); const m = 1 + 0.05 * noise2(xs[i] * 0.9, zs[j] * 0.9); col[o] = q.r * m; col[o + 1] = q.g * m; col[o + 2] = q.b * m; } if (j % 16 === 15) await ctx.tick(); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx.push(a, a + 1, a + nx, a + 1, a + nx + 1, a + nx); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); await ctx.tick();
  const m = new THREE.Mesh(g, clay(null, { rim: 0.1, rough: 0.95 })); m.receiveShadow = true; m.name = 'land'; return m;
}
export { toyMat };
