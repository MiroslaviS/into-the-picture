// The lie of the land: heights, paths, stream, fields, and the ground shader that paints them.
import * as THREE from 'three';
import { clay, fbm2, noise2, smooth, lerp, clamp, water, rng, scatter, instances, tube } from '../../kit.js';
import { join, petal, part, ball } from './sculpt.js';

/* ---------- lines on the map ---------- */
export function line(pts, n = 70) { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), a = c.getSpacedPoints(n).map((p) => [p.x, p.z]);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of a) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const f = (x, z, far = 14) => { const bx = Math.max(x0 - x, x - x1, 0), bz = Math.max(z0 - z, z - z1, 0); if (bx > far || bz > far) return far; let m = far * far;
    for (let i = 0; i < n; i++) { const [ax, az] = a[i], dx = a[i + 1][0] - ax, dz = a[i + 1][1] - az, h = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), u = x - ax - dx * h, v = z - az - dz * h, d = u * u + v * v; if (d < m) m = d; } return Math.sqrt(m); };
  f.at = (t) => { const p = c.getPointAt(clamp(t)); return [p.x, p.z]; }; f.dir = (t) => { const p = c.getTangentAt(clamp(t)); return Math.atan2(p.x, p.z); }; f.len = c.getLength(); return f; }

export const BARN = { x: 12.4, z: -3, yaw: -0.4 };
export const POND = [-9.3, 3.5], MILL = [-17, -54], EDGE = (x) => -87 + 3 * Math.sin(x * 0.07);
export const TREE = [2, -166], VALLEY = -14;
export const stream = line([[-7, 1], [-8, -6], [-7, -12], [-4.5, -18], [0, -25], [2.5, -32], [1.5, -39], [-4, -44.5], [-16, -45], [-34, -43], [-60, -47]], 60);
export const lane = line([[0.5, 40], [0.8, 27], [2.8, 20], [6.4, 13.5], [8.4, 8], [10, 3]], 40); // to the barn door
export const track = line([[4, 17], [1.0, 11], [-0.2, 4], [-0.2, -4], [-2.2, -13], [-7, -18.6], [-14, -23], [-18, -32], [-14, -42], [-13, -50]], 50); // over the footbridge to the mill
export const garden = (x, z) => { const u = Math.abs(x - 17) - 11, v = Math.abs(z + 21.5) - 7; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - 1; };
export const river = line([[-90, -120], [-45, -128], [-18, -121], [6, -133], [30, -130], [52, -142], [110, -136]], 50);
export const MUD = [4.1, 7.2];
const mudR = (x, z) => Math.hypot((x - MUD[0]) / 1.15, z - MUD[1]) - 1.9 + 0.25 * noise2(x * 1.3, z * 1.3);

export function height(x, z) {
  const ax = Math.abs(x), side = smooth(24, 95, ax);
  let y = 0.95 + fbm2(x * 0.03 + 3, z * 0.03, 3) * 1.5; y = Math.max(y, 0.15 + (y - 0.15) * 0.25);
  y += side * (13 + 8 * noise2(x * 0.022 + 5, z * 0.022));
  if (z < -28) { const tun = smooth(27, 40, ax) * smooth(-28, -36, z) * smooth(-62, -50, z); y = Math.max(y, lerp(y, 11.5, tun)); }
  const ridge = smooth(-46, -63, z); y = lerp(y, 5 + fbm2(x * 0.05, z * 0.05, 2) * 0.7 + side * (16 + 7 * noise2(x * 0.025, z * 0.025 + 8)), ridge);
  const dm = Math.hypot(x - MILL[0], z - MILL[1]); y = lerp(y, 4.6, smooth(15, 5, dm));
  if (z > -34) { y = lerp(y, 0.35, smooth(13, 8.5, Math.hypot(x - BARN.x, z - BARN.z))); y = lerp(y, 0.45, smooth(4, 0, garden(x, z))); }
  if (z > 8) y = lerp(y, 0.5 + 0.35 * noise2(x * 0.12, z * 0.12), smooth(20, 10, ax) * smooth(8, 14, z));
  if (z > -62) {
    const d = stream(x, z), q = Math.hypot((x - POND[0]) / 7.2, (z - POND[1]) / 5); y = lerp(-1.7, y, smooth(1.1, 4.4, d)); y = lerp(-1.5, y, smooth(0.72, 1.22, q));
    const m = mudR(x, z); if (m < 1.5) y = lerp(y - 0.3, y, smooth(-1.2, 0.4, m)) + 0.12 * smooth(0.9, 0.2, Math.abs(m - 0.3));
  }
  const e = EDGE(x), v = smooth(e + 3, e - 21, z);
  if (v > 0) { let b = VALLEY + 0.95 + 1.3 * fbm2(x * 0.03, z * 0.03 + 9, 3) + smooth(38, 130, Math.abs(x - 4)) * (24 + 10 * noise2(x * 0.02, z * 0.02 + 3)) + smooth(-188, -250, z) * (24 + 10 * noise2(x * 0.03 + 2, 0));
    b = lerp(VALLEY - 2, b, smooth(1.5, 7, river(x, z, 20))); b = lerp(b, VALLEY + 1.2, smooth(16, 8, Math.hypot(x - TREE[0], z - TREE[1]))); y = lerp(y, b, v); }
  return y;
}
/** Cheap look-ups on the finished grid are not needed: height() is only called at build time and for a few walkers. */

const lin = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
export async function makeGround(ctx) {
  const xs = [], zs = []; for (let i = -58; i <= 58; i++) { const u = Math.abs(i), x = u <= 34 ? u * 0.92 : 31.3 + (u - 34) * 1.6 + (u - 34) ** 2 * 0.17; xs.push(Math.sign(i) * x); }
  for (let z = 46; z > -240;) { zs.push(z); z -= z > -94 ? 0.95 : z > -172 ? 1.7 : 4; }
  const nx = xs.length, nz = zs.length, H = new Float32Array(nx * nz), M = new Float32Array(nx * nz * 4), C = new Float32Array(nx * nz * 3), N = new Float32Array(nx * nz * 3);
  const c1 = new THREE.Color(), cols = ['#43a03c', '#62bf42', '#9bdb4e', '#d3e65a', '#b59a63'].map((c) => new THREE.Color(c));
  for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) { const x = xs[i], z = zs[j], o = j * nx + i, y = H[o] = height(x, z);
    M[o * 4] = Math.min(lane(x, z) - 1.75, track(x, z) - 1.15); M[o * 4 + 1] = z < 0 && z > -40 ? garden(x, z) : 9; M[o * 4 + 3] = z > 0 && z < 14 ? mudR(x, z) : 9;
    const ax = Math.abs(x); M[o * 4 + 2] = Math.max(smooth(26, 40, ax) * smooth(40, 20, z) * (z > -84 ? 1 : 1), smooth(EDGE(x) - 12, EDGE(x) - 22, z)) * smooth(-162, -148, z);
    const n = noise2(x * 0.09, z * 0.09) * 0.6 + noise2(x * 0.3 + 8, z * 0.3) * 0.3; c1.copy(cols[1]).lerp(n > 0 ? cols[2] : cols[0], Math.min(1, Math.abs(n) * 1.5)); if (n > 0.45) c1.lerp(cols[3], (n - 0.45) * 1.6);
    if (z > -62) c1.lerp(cols[4], smooth(0.05, -0.75, y)); if (z < -150) c1.lerp(cols[0], smooth(-150, -166, z) * 0.75); C.set([c1.r, c1.g, c1.b], o * 3); } if (j % 8 === 7) await ctx.tick(); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = Math.max(0, i - 1), b = Math.min(nx - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(nz - 1, j + 1), gx = (H[j * nx + b] - H[j * nx + a]) / (xs[b] - xs[a]), gz = (H[d * nx + i] - H[c * nx + i]) / (zs[d] - zs[c]), l = Math.hypot(gx, 1, gz), o = (j * nx + i) * 3; N[o] = -gx / l; N[o + 1] = 1 / l; N[o + 2] = -gz / l; }
  await ctx.tick();
  const base = clay(null, { rim: 0.1, rough: 0.96 }), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
  mat.onBeforeCompile = (s) => { base.onBeforeCompile(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM; varying vec4 vM; varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = aM; vP = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vM; varying vec2 vP;
      float gh(vec2 p){ p = fract(p * vec2(.1031,.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31); }
      vec2 gh2(vec2 p){ return vec2(gh(p), gh(p + 17.7)); }
      float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vP; float dist = length(vViewPosition), n1 = gn(p * .9), n2 = gn(p * 3.1), n3 = gn(p * vec2(9., 6.)); vec3 g = diffuseColor.rgb;
        g *= .86 + .2 * n1 + .1 * n2 + .1 * n3 * smoothstep(60., 10., dist);
        // tiny daisies and clover printed into the turf
        for (int L = 0; L < 2; L++) { vec2 q = p * (L == 0 ? 1.5 : 2.3) + float(L) * 9.; vec2 c = floor(q); float h = gh(c + 3.1), patchy = smoothstep(.42, .62, gn(p * .16 + float(L) * 5.)); vec2 o = .5 + .5 * (gh2(c) - .5); float r = length(fract(q) - o);
          float a = step(h, .42 * patchy) * smoothstep(.17, .11, r) * smoothstep(75., 35., dist); vec3 fc = h < .12 ? ${lin('#ffd23f')} : h < .24 ? ${lin('#ff9ec4')} : ${lin('#ffffff')}; g = mix(g, mix(fc, ${lin('#ffc02e')}, smoothstep(.07, .04, r)), a); }
        // patchwork fields on the far hills
        if (vM.z > .01) { vec2 q = p / vec2(17., 13.) + .35 * vec2(gn(p * .05), gn(p * .05 + 7.)); vec2 n = floor(q), f = fract(q); float d1 = 8., d2 = 8.; vec2 best = n;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 b = vec2(i, j), r = b + .2 + .6 * gh2(n + b) - f; float d = max(abs(r.x), abs(r.y)) * .6 + length(r) * .4; if (d < d1) { d2 = d1; d1 = d; best = n + b; } else if (d < d2) d2 = d; }
          float k = gh(best + 1.7) * 7.99, w = gh(best + 5.1); vec3 F = k < 1. ? ${lin('#8fd24a')} : k < 2. ? ${lin('#ffd84a')} : k < 3. ? ${lin('#57b04a')} : k < 4. ? ${lin('#c79bf0')} : k < 5. ? ${lin('#f2c36a')} : k < 6. ? ${lin('#b9e35a')} : k < 7. ? ${lin('#ff9f7a')} : ${lin('#3f9e5a')};
          float an = w * 3.14; float row = sin(dot(p, vec2(cos(an), sin(an))) * 3.3); F *= .93 + .12 * smoothstep(-.35, .35, row) * smoothstep(190., 60., dist) + .1 * n1; F = mix(F, ${lin('#2f8a45')}, smoothstep(.085, .05, d2 - d1 + .03 * n2)); g = mix(g, F, vM.z); }
        // vegetable beds
        float s = vM.y + (n1 - .5) * .7 + (n2 - .5) * .3; if (s < .3) { float r = sin((p.x * .94 + p.y * .05) * 2.856); vec3 e = mix(${lin('#6b3f2a')}, ${lin('#b5744a')}, smoothstep(-.7, .8, r)) * (.85 + .3 * n3); g = mix(g, e, smoothstep(.25, .05, s)); }
        float m = vM.w + (n2 - .5) * .25; g = mix(g, mix(${lin('#5b3524')}, ${lin('#8a5638')}, n1 * .6 + .4 * n2), smoothstep(.35, .12, m));
        // sandy path with soft pale middle, darker rim and pebbles
        float t = vM.x + (n1 - .5) * .55 + (n2 - .5) * .22; vec3 S = mix(${lin('#f7dc9a')}, ${lin('#e2b56c')}, smoothstep(-1.1, .1, t)) * (.92 + .13 * n2); vec2 pc = floor(p * 2.6), po = .5 + .5 * (gh2(pc) - .5); float pr = length(fract(p * 2.6) - po);
        S = mix(S, mix(${lin('#fff4d6')}, ${lin('#c9976a')}, gh(pc + 8.)), step(.72, gh(pc + 4.)) * smoothstep(.2, .14, pr) * smoothstep(45., 20., dist)); g = mix(g, g * .72, smoothstep(.55, .12, t)); g = mix(g, S, smoothstep(.16, .02, t));
        diffuseColor.rgb = g; }`); };
  mat.customProgramCacheKey = () => 'meadowGround';
  const cuts = [0, 48, 96, zs.findIndex((z) => z < -94) + 4, nz - 1], out = [];
  for (let c = 0; c < cuts.length - 1; c++) { const a = cuts[c], b = cuts[c + 1], g = new THREE.BufferGeometry(), P = new Float32Array((b - a + 1) * nx * 3), I = [];
    for (let j = a; j <= b; j++) for (let i = 0; i < nx; i++) { const o = ((j - a) * nx + i) * 3; P[o] = xs[i]; P[o + 1] = H[j * nx + i]; P[o + 2] = zs[j]; if (j < b && i < nx - 1) { const q = (j - a) * nx + i; I.push(q, q + 1, q + nx, q + 1, q + nx + 1, q + nx); } }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const cut = (A, k) => new THREE.BufferAttribute(A.slice(a * nx * k, (b + 1) * nx * k), k); g.setAttribute('normal', cut(N, 3)); g.setAttribute('color', cut(C, 3)); g.setAttribute('aM', cut(M, 4)); g.setIndex(I);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'ground'; ctx.scene.add(m); out.push(m); }
  const shore = (y) => (x, z) => Math.max(0, y - height(x, z)) * 2.4;
  const pond = water({ w: 52, d: 62, seg: 60, cx: -18, cz: -20.5, y: -0.5, shallow: '#7fe6da', deep: '#2f9fd8', scale: 0.8, amp: 0.03, shore: shore(-0.5) }); pond.name = 'pond'; await ctx.tick();
  const riv = water({ w: 190, d: 34, seg: 95, cx: 5, cz: -130, y: VALLEY - 0.6, shallow: '#8fe8e2', deep: '#3aa6e0', scale: 0.35, amp: 0.04, shore: shore(VALLEY - 0.6) }); riv.name = 'river'; ctx.scene.add(pond, riv); await ctx.tick();
}

/* ---------- things that grow ---------- */
const blade = (h, w, bend) => petal(h, w, { seg: 3, thick: 0.1, curl: bend, cup: 0.3, width: (t) => 1 - t * 0.86 });
/** paper-thin leaf drawn from both sides, lit softly from above; very cheap */
function slip(rows, up = 0.8) { const P = [], N = [], I = []; for (const [w, y, z] of rows) { P.push(-w, y, z, w, y, z); } const n = P.length / 3; for (let i = 0; i < n * 2; i++) N.push(0, up, Math.sqrt(1 - up * up)); P.push(...P);
  for (let i = 0; i < rows.length - 1; i++) { const a = i * 2; const b = a + n, tip = !rows[i + 1][0]; I.push(a, a + 1, a + 2, b, b + 2, b + 1); if (!tip) I.push(a + 1, a + 3, a + 2, b + 1, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
export function tuftGeo(seed) { const r = rng(seed), L = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + r() * 0.8, d = r.range(0.02, 0.24), h = r.range(0.3, 0.72), b = r.range(0.12, 0.38), w = r.range(0.04, 0.062); L.push(part(slip([[w, 0, 0], [w * 0.9, h * 0.5, b * 0.3], [0, h, b]], 0.9), { p: [Math.sin(a) * d, -0.05, Math.cos(a) * d], r: [0, a, 0], c: '#58b03f', top: r.pick(['#b7ea62', '#9fdf55', '#d2f07a']), jitter: 0 })); } return join(L); }
/** One small bunch of flowers. kinds: daisy, poppy, bell, butter, pink. hi: rounded petals for close-ups */
export function bunchGeo(seed, kinds, { n = 6, spread = 0.62, hi = false } = {}) {
  const r = rng(seed), L = [], pg = (len, w) => slip(hi || w > 0.2 ? [[w * 0.2, 0, 0], [w * 0.55, len * 0.66, len * 0.05], [w * 0.24, len, len * 0.14]] : [[w * 0.22, 0, 0], [w * 0.5, len * 0.92, len * 0.1]], 0.35), B = (q, o) => part(hi ? ball(q, 6) : ball(q * 1.1, 4), o);
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r(), d = Math.sqrt(r()) * spread, x = Math.sin(a) * d, z = Math.cos(a) * d, h = r.range(0.45, 0.95), k = r.pick(kinds), top = [x + r.range(-0.1, 0.1), h, z + r.range(-0.02, 0.14)];
    L.push(part(slip([[0.027, 0, 0], [0.023, h, 0]], 0.8), { p: [x, 0, z], r: [0, 0, (x - top[0]) / h], c: '#3f9a3a', top: '#7cc44d', jitter: 0 }), part(slip([[0.05, 0, 0], [0.045, h * 0.35, 0.08], [0.005, h * 0.65, 0.25]], 0.9), { p: [x, 0, z], r: [0, a, 0], c: '#3f9a3a', top: '#8ed65a', jitter: 0 }));
    const F = []; const pet = (m, len, w, tilt, c, t) => { for (let j = 0; j < m; j++) F.push(part(pg(len, w), { r: [tilt, 0, 0], c, top: t, jitter: 0 }).applyMatrix4(new THREE.Matrix4().makeRotationZ(j / m * 6.283))); };
    if (k === 'daisy') { pet(9, 0.19, 0.11, 0.15, '#ffe3ec', '#fffaf5'); F.push(B(0.07, { s: [1, 1, 0.6], c: '#ffb52e', top: '#ffd84a', jitter: 0 })); }
    else if (k === 'pink') { pet(7, 0.22, 0.14, 0.2, '#ff4f94', '#ff9ac6'); F.push(B(0.065, { s: [1, 1, 0.6], c: '#ffe26a', jitter: 0 })); }
    else if (k === 'poppy') { pet(5, 0.25, 0.27, 0.62, '#b81f2a', '#ff5a3c'); F.push(B(0.065, { p: [0, 0, 0.05], c: '#2b1a24', jitter: 0 })); }
    else if (k === 'butter') { pet(5, 0.17, 0.19, 0.5, '#ffbe1a', '#ffe24a'); F.push(B(0.05, { p: [0, 0, 0.03], c: '#ff9d1e', jitter: 0 })); }
    else { for (let j = 0; j < 4; j++) F.push(B(0.074 - j * 0.01, { p: [Math.sin(j * 2.4) * 0.05, -0.02 + j * 0.085 - 0.12, Math.cos(j * 2.4) * 0.05], s: [1, 1.2, 1], c: '#5a55e0', top: '#9a8cff', jitter: 0 })); }
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(k === 'bell' ? 0 : -0.75, r.range(-0.7, 0.7), 0, 'YXZ')).setPosition(...top); for (const f of F) L.push(f.applyMatrix4(m)); }
  return join(L);
}
export { scatter, instances };
