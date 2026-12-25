// Sky Islands: shared builders (fast merge, floating islands, cloud sea, falling water).
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, rng, noise2, noise3, clay, shared, part, paint, tube, ball, blob, puffy } from '../../kit.js';

/** Like kit.merge but keeps indices (no vertex welding), so big static merges stay fast. */
export function join(...list) {
  const gs = list.flat(9).filter(Boolean); let nv = 0, ni = 0;
  for (const g of gs) { if (!g.attributes.color) paint(g, '#ffffff'); if (!g.attributes.normal) g.computeVertexNormals(); nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni); let v = 0, k = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); C.set(g.attributes.color.array, v * 3);
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) I[k++] = a[i] + v; } else for (let i = 0; i < n; i++) I[k++] = v + i;
    v += n;
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); o.setIndex(new THREE.BufferAttribute(I, 1));
  return o;
}
const Z = new THREE.Vector3(0, 0, 1), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _n = new THREE.Vector3();
/** Euler that turns +Z towards a direction: lay spots, windows and buttons on curved bodies. */
export const facing = (x, y, z) => { _q.setFromUnitVectors(Z, _n.set(x, y, z).normalize()); _e.setFromQuaternion(_q); return [_e.x, _e.y, _e.z]; };
/** tiny smooth 8-sided bead: berries, petals, buttons seen from afar */
export const bead = (r = 1) => { const g = new THREE.OctahedronGeometry(r, 0); g.deleteAttribute('uv'); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r); return g; };
/** yaw then pitch, as the plain XYZ euler the kit expects */
export const yawPitch = (yaw, pitch, roll = 0) => { _q.setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')); _e.set(0, 0, 0, 'XYZ').setFromQuaternion(_q); return [_e.x, _e.y, _e.z]; };
/** flat round spot on an ellipsoid. dir = direction from centre c, rad = radii */
export const spot = (c, rad, dir, size, color, flat = 0.25) => {
  _n.set(...dir).normalize(); const p = [c[0] + _n.x * rad[0], c[1] + _n.y * rad[1], c[2] + _n.z * rad[2]];
  return part(ball(1, 12), { p, r: facing(_n.x / rad[0], _n.y / rad[1], _n.z / rad[2]), s: Array.isArray(size) ? [size[0], size[1], flat * size[0]] : [size, size, size * flat], c: color });
};
export const smile = (w, p, { d = 0.4, r = 0.03, c = '#7a2b3f', bulge = 0.12 } = {}) => part(tube([[-w, 0, -bulge * w], [-w * 0.5, -w * d * 0.8, 0], [0, -w * d, bulge * w * 0.4], [w * 0.5, -w * d * 0.8, 0], [w, 0, -bulge * w]], r, { seg: 14, sides: 6 }), { p, c });

/** clay with extra vertex animation. code may change `transformed`, uses uTime. */
export function flex(tag, code, opts = {}, uniforms = {}) {
  const m = clay(null, { ...opts, tag }); if (m.userData.flexed) { Object.assign(m.userData.u, uniforms); return m; }
  m.userData.flexed = true; m.userData.u = uniforms; const old = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    old(s); s.uniforms.uTime = shared.uTime; Object.assign(s.uniforms, m.userData.u);
    const decl = Object.keys(uniforms).map((k) => `uniform ${uniforms[k].value?.isVector3 ? 'vec3' : 'float'} ${k};`).join('');
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime; ${decl}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n{ ${code} }`);
  };
  m.customProgramCacheKey = () => 'flex' + tag; return m;
}

const C = (h) => new THREE.Color(h);
/**
 * One floating island: rolling grass cap with a dripping lip, rocky tapering underside, chunks, roots.
 * Local origin = middle of the top. Returns {geo, h(x,z), edge(angle), R}
 */
export function island({ R = 10, depth = 9, seed = 1, hill = 1, seg = 80, rings = 20, lip = 1, extra, tint, chunks = 7, roots = 6, wob = 0.13, oval = 1, green = ['#3fb56a', '#8fdc5a', '#d3f07a'], rock = ['#efbb92', '#cf8590', '#8d64b4', '#5648a4'], tip = [0.1, 0.05], RN = 18 }) {
  const r = rng(seed * 7 + 3), off = seed * 11.3;
  const edge = (a) => R * (1 + wob * noise2(Math.cos(a) * 1.4 + off, Math.sin(a) * 1.4) + wob * 0.35 * noise2(Math.cos(a) * 4 + off, Math.sin(a) * 4)) / Math.sqrt((Math.cos(a)) ** 2 + (Math.sin(a) / oval) ** 2);
  const h = (x, z) => {
    const e = Math.hypot(x, z) / edge(Math.atan2(z, x)); const k = smooth(1.02, 0.35, e);
    return hill * k * (0.55 + 0.55 * noise2(x * 0.16 + off, z * 0.16)) + 0.12 * noise2(x * 0.5, z * 0.5 + off) * k - 0.35 * smooth(0.86, 1, e) * lip + (extra ? extra(x, z) : 0);
  };
  // grass
  const pos = [], col = [], idx = [], c0 = C(green[0]), c1 = C(green[1]), c2 = C(green[2]), cLip = C('#28a672'), cLip2 = C('#17807c'), c = C('#fff');
  const lipP = [[1.03, -0.28], [1.045, -0.7], [1.02, -1.15], [0.95, -1.15]], tot = rings + lipP.length;
  pos.push(0, h(0, 0), 0); { const t = tint?.(0, 0, 0); c.copy(t ? C(t) : c1); col.push(c.r, c.g, c.b); }
  for (let i = 1; i <= tot; i++) for (let j = 0; j < seg; j++) {
    const a = j / seg * TAU, e = edge(a), ca = Math.cos(a), sa = Math.sin(a);
    if (i <= rings) {
      const d = e * Math.pow(i / rings, 0.85), x = ca * d, z = sa * d, y = h(x, z); pos.push(x, y, z);
      const n = noise2(x * 0.32 + off, z * 0.32) * 0.5 + 0.5, m = noise2(x * 1.3, z * 1.3 + off);
      c.copy(c0).lerp(c1, clamp(0.25 + n * 1.1)).lerp(c2, clamp((n - 0.45) * 1.2 + m * 0.18 + (y / Math.max(hill, 0.5)) * 0.18)).lerp(cLip, smooth(0.9, 1.02, d / e) * 0.35);
      const t = tint?.(x, z, d / e); if (t) { const tt = t.isColor ? t : C(t.c ?? t); c.lerp(tt, t.k ?? 1); }
    } else {
      const [kr, ky] = lipP[i - rings - 1], drip = 0.55 + 0.75 * Math.abs(Math.sin(a * Math.round(R * 0.9 + 2) + 3 * noise2(ca * 2 + off, sa * 2))) * (0.7 + 0.5 * noise2(ca * 5, sa * 5 + off));
      const d = e + (kr - 1) * 10 * lip, y0 = h(ca * e, sa * e); pos.push(ca * d, y0 + ky * lip * (ky < -0.5 ? drip : 1), sa * d);
      c.copy(c0).lerp(cLip, clamp(-ky * 0.9)).lerp(cLip2, clamp(-ky - 0.6) * 1.3);
    }
    col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < seg; j++) idx.push(0, 1 + (j + 1) % seg, 1 + j);
  for (let i = 0; i < tot - 1; i++) for (let j = 0; j < seg; j++) { const a = 1 + i * seg + j, b = 1 + i * seg + (j + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  // rock
  const rp = [], rc = [], ri = [], k0 = C(rock[0]), k1 = C(rock[1]), k2 = C(rock[2]), k3 = C(rock[3]);
  const rad = (a, t) => { const ca = Math.cos(a), sa = Math.sin(a), step = Math.floor(t * 5 + 0.6 * noise2(ca * 1.6 + off, sa * 1.6)) / 5;
    return edge(a) * (0.97 * Math.pow(1 - t, 0.62) * (0.72 + 0.28 * (1 - step))) * (1 + smooth(0.02, 0.2, t) * (0.3 * noise3(ca * 2.4 + off, t * 3.6, sa * 2.4) * (0.45 + t) + 0.09 * noise3(ca * 6, t * 9 + off, sa * 6))); };
  for (let i = 0; i <= RN; i++) for (let j = 0; j < seg; j++) {
    const t = i / RN, a = j / seg * TAU, d = rad(a, t), y = -0.45 * lip - depth * (t * 0.92 + 0.08 * t * noise2(Math.cos(a) * 3 + off, Math.sin(a) * 3)); rp.push(Math.cos(a) * d + tip[0] * R * t * t, y, Math.sin(a) * d + tip[1] * R * t * t);
    const band = t + 0.06 * noise2(Math.cos(a) * 3 + off, t * 6 + Math.sin(a) * 3), str = 0.5 + 0.5 * Math.sin(band * 26 + off);
    c.copy(k0).lerp(k1, smooth(0.05, 0.4, band)).lerp(k2, smooth(0.35, 0.72, band)).lerp(k3, smooth(0.7, 1, band)).multiplyScalar(0.92 + 0.16 * str); if (t < 0.06) c.lerp(cLip2, 0.5); rc.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < RN; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; ri.push(a, b, a + seg, b, b + seg, a + seg); }
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); g2.setIndex(ri); g2.computeVertexNormals();
  const parts = [g, g2];
  const cg = blob(1, { detail: 2, lumps: 0.35, freq: 1.3, seed });
  for (let i = 0; i < chunks; i++) { const a = r() * TAU, t = r.range(0.24, 0.78), d = rad(a, t) * 0.9, s = R * r.range(0.1, 0.2); parts.push(part(cg, { p: [Math.cos(a) * d + tip[0] * R * t * t, -0.45 - depth * t, Math.sin(a) * d + tip[1] * R * t * t], r: [r() * 3, r() * 3, r() * 3], s: [s, s * r.range(0.9, 1.5), s], c: t < 0.4 ? rock[1] : rock[2], top: t < 0.4 ? rock[0] : rock[1] })); }
  for (let i = 0; i < roots; i++) { // hanging roots and leafy vines
    const a = r() * TAU, d = edge(a) * r.range(0.94, 1.0), L = depth * r.range(0.3, 0.75), w = r.range(-0.5, 0.5), x = Math.cos(a) * d, z = Math.sin(a) * d, vine = i % 2;
    parts.push(part(tube([[x, -0.7, z], [x * 1.01 + w * 0.4, -0.7 - L * 0.35, z * 1.01], [x * 0.98 - w * 0.4, -0.7 - L * 0.7, z * 0.98 + w * 0.3], [x * 0.99 + w, -0.7 - L, z + w * 0.5]], (t) => (vine ? 0.06 : 0.15) * (1.15 - t) * Math.min(1.6, R / 7), { seg: 10, sides: 6 }), { c: vine ? '#2d9c69' : '#8a5a4a', top: vine ? '#57c766' : '#b98363' }));
    if (vine) for (let k = 1; k < 6; k++) { const q = k / 5.5; parts.push(part(ball(0.2 * Math.min(1.5, R / 7), 5), { p: [x + w * (q - 0.4) + (k % 2 ? 0.14 : -0.14), -0.7 - L * q, z + 0.1], s: [1, 0.7, 1], c: '#3fb86a', top: k % 3 ? '#8fe070' : '#ffa8c8' })); }
  }
  return { geo: join(parts), h, edge, R };
}

/** Billowing sea of clouds around y = 0. */
export async function cloudSea(ctx, { z0 = 90, z1 = -340, rows = 206, cols = 92 }) {
  const hash = (a, b, k) => { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + k * 97) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }; // same bits as dm() in the shader below
  const domes = (x, z, s, seed) => { const u0 = x / s, v0 = z / s, u = u0 + 0.2 * Math.sin(v0 * 2.3), v = v0 + 0.2 * Math.sin(u0 * 2.3 + 1.7), iu = Math.floor(u), iv = Math.floor(v); let m = 0, W = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const H = hash(iu + a, iv + b, seed), q = (H & 1023) / 1023, w = ((H >>> 10) & 1023) / 1023, R = 0.66 + 0.34 * ((H >>> 20) & 1023) / 1023; const dx = iu + a + q - u, dz = iv + b + w - v, d = (dx * dx + dz * dz) / (R * R); if (d < 1) { const h = Math.sqrt(1 - d) * R, e = Math.exp(h * 6) * (1 - d); m += h * e; W += e; } } return W ? m / W : 0; };
  const P = new Float32Array((rows + 1) * (cols + 1) * 3), Cc = new Float32Array(P.length), idx = [], lo = C('#8f80e0'), mi = C('#f0a9cf'), hi = C('#fff0e2'), c = C('#fff'); let k = 0;
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const u = j / cols * 2 - 1, x = 46 * u + 150 * u * u * u, z = lerp(z0, z1, i / rows), f = smooth(110, 40, Math.abs(x));
      const a = domes(x, z, 13, 1), b = domes(x, z, 6.6, 2), d = f > 0.1 ? domes(x, z, 3.1, 3) * f : 0.4, y = -5.9 + a * 2.7 + b * 4.0 + d * 1.0;
      P[k] = x; P[k + 1] = y; P[k + 2] = z; const q = a * 0.3 + b * 0.62 + d * 0.2; c.copy(lo).lerp(mi, smooth(0.1, 0.55, q)).lerp(hi, smooth(0.42, 0.95, q)); Cc[k] = c.r; Cc[k + 1] = c.g; Cc[k + 2] = c.b; k += 3;
    }
    if (i % 12 === 11) await ctx.tick();
  }
  const W = cols + 1; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * W + j; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setIndex(idx); g.computeVertexNormals();
  await ctx.tick();
  const mt = flex('sea', 'transformed.y += .45 * sin(uTime * .35 + position.x * .11 + position.z * .07) + .25 * sin(uTime * .5 + position.z * .23); vSea = position;', { rim: 0.4, rimColor: '#ffe3b4', rough: 1, emissive: '#ff9f8a', emissiveIntensity: 0.05 });
  if (!mt.userData.puffy) { mt.userData.puffy = true; const old = mt.onBeforeCompile; mt.onBeforeCompile = (s) => { old(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSea;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSea; uniform float uTime;
      vec4 dm(vec2 p, float s, uint k){ p /= s; p += .2 * sin(p.yx * 2.3 + vec2(0., 1.7)); vec2 f = floor(p); ivec2 c = ivec2(f); float m = 0., W = 1e-4; vec3 n = vec3(0., 1e-4, 0.);
        for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { uint h = uint(c.x + a) * 374761393u + uint(c.y + b) * 668265263u + k * 97u; h = (h ^ (h >> 13u)) * 1274126177u; h ^= h >> 16u;
          float R = .66 + .34 * float(h >> 20u & 1023u) / 1023.; vec2 d = p - f - vec2(a, b) - vec2(float(h & 1023u), float(h >> 10u & 1023u)) / 1023.; float q = dot(d, d) / (R * R); if (q < 1.) { float t = sqrt(1. - q), e = exp(t * R * 6.) * (1. - q); m += e * t * R; W += e; n += e * vec3(d.x / R, t, d.y / R); } }
        return vec4(normalize(n), m / W); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float seaK = smoothstep(150., 50., vViewPosition.z), seaS = smoothstep(70., 18., vViewPosition.z); vec4 d1 = dm(vSea.xz, 6.6, 2u), d2 = seaS > .01 ? dm(vSea.xz + vec2(uTime * .12, uTime * .05), 2.7, 3u) : vec4(0., 1., 0., .7);
        float puff = d1.w * .62 + mix(.7, d2.w, seaS) * .42; vec3 seaC = mix(vec3(.5, .34, .74), vec3(.92, .55, .7), smoothstep(.15, .5, puff)); seaC = mix(seaC, vec3(1., .91, .83), smoothstep(.36, .82, puff)); diffuseColor.rgb = mix(diffuseColor.rgb, seaC, .85 * seaK);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 w = normalize(d1.xyz * vec3(1., .8, 1.) + d2.xyz * vec3(.75, .35, .75) * seaS); normal = normalize(mix(normal, normalize((viewMatrix * vec4(w, 0.)).xyz), .72 * seaK)); }`); }; }
  const m = new THREE.Mesh(g, mt);
  m.receiveShadow = true; m.name = 'sea'; return m;
}

/** Streams, waterfalls and the curtain: strips with uv (x across 0..1, y = metres along). */
export function strip(points, width, { seg = 40, across = 8, bulge = 0.25, side = [1, 0, 0] } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), L = curve.getLength(), pos = [], uv = [], idx = [], S = new THREE.Vector3(...side).normalize(), T = new THREE.Vector3(), N = new THREE.Vector3(), c = new THREE.Vector3(), B = new THREE.Vector3();
  const wf = typeof width === 'function' ? width : () => width;
  for (let i = 0; i <= seg; i++) { const t = i / seg; curve.getPointAt(t, c); curve.getTangentAt(t, T); B.copy(S).addScaledVector(T, -S.dot(T)).normalize(); N.crossVectors(T, B).negate(); if (N.y < 0 && Math.abs(N.y) > 0.3) N.negate(); const w = wf(t);
    for (let j = 0; j <= across; j++) { const u = j / across * 2 - 1, b = bulge * (1 - u * u); pos.push(c.x + B.x * u * w / 2 + N.x * b, c.y + B.y * u * w / 2 + N.y * b, c.z + B.z * u * w / 2 + N.z * b); uv.push(j / across, t * L); } }
  const W = across + 1; for (let i = 0; i < seg; i++) for (let j = 0; j < across; j++) { const a = i * W + j; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
export function joinStrips(list) { let v = 0; const P = [], U = [], I = []; for (const g of list) { P.push(...g.attributes.position.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i + v); v += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
export function waterMat({ curtain = false } = {}) {
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: true, transparent: true, depthWrite: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uA: { value: C('#2fb4ee') }, uB: { value: C('#8fe6ff') }, uF: { value: C('#ffffff') }, uOpen: { value: 0 }, uW: { value: curtain ? 9 : 1 } }]),
    vertexShader: `varying vec2 vUv; varying float vY; uniform float uTime, uOpen, uW;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec3 q = position; ${curtain ? `float s = uv.x * 2. - 1.; float drop = clamp(uv.y / 9., 0., 1.); float o = uOpen * drop; // gather to the sides like a stage curtain
          float side = s < 0. ? -1. : 1.; float k = abs(s); q.x = position.x + side * uW * o * .74 * (1. - k); q.z += sin(k * 21. + uTime * 2.) * (.12 + .22 * o) + sin(uv.y * .5 - uTime * 5. + s * 7.) * .16;` : ''}
        vec4 w = modelMatrix * vec4(q, 1.); vY = w.y; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vUv; varying float vY; uniform vec3 uA, uB, uF; uniform float uTime, uOpen;
      #include <common>
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float W = ${curtain ? '18.' : '3.2'}; vec2 u = vec2(vUv.x * W, vUv.y);
        float a = n(vec2(u.x * 1.7, u.y * .32 - uTime * 1.9)), b = n(vec2(u.x * 3.9 + 7., u.y * .55 - uTime * 3.));
        float st = smoothstep(.46, .58, a * .62 + b * .38); float st2 = smoothstep(.62, .7, a * .4 + b * .6);
        vec3 c = mix(uA, uB, st); c = mix(c, uF, st2 * .95); float e = abs(vUv.x * 2. - 1.); c = mix(c, uF, smoothstep(${curtain ? '.9, .99' : '.72, .84'}, e + b * .1));
        c = mix(c, vec3(1., .97, .98), smoothstep(4.5, -.5, vY)); c *= 1.06;
        float al = ${curtain ? '.97 - .1 * st' : 'smoothstep(1.02, .93, e + b * .06)'}; if (al < .05) discard;
        gl_FragColor = vec4(c, al);
        #include <fog_fragment>
      }`,
  });
  m.uniforms.uTime = shared.uTime; return m;
}
export const bush = (seed = 1) => join([part(blob(0.7, { detail: 3, seed, lumps: 0.18, freq: 3 }), { p: [0, 0.42, 0], c: '#2f9f62', top: '#a4e56a' }), part(blob(0.5, { detail: 1, seed: seed + 1, lumps: 0.18, freq: 3 }), { p: [0.6, 0.28, 0.15], c: '#2f9f62', top: '#8fdc62' }), part(blob(0.45, { detail: 1, seed: seed + 2, lumps: 0.18, freq: 3 }), { p: [-0.58, 0.26, 0.1], c: '#2f9f62', top: '#b6ec78' }), ...[[0.2, 0.95, 0.4], [-0.3, 0.8, 0.5], [0.75, 0.6, 0.45], [-0.75, 0.5, 0.4], [0.1, 0.5, 0.68], [0, 1.0, -0.3]].map((p, i) => part(bead(0.13), { p, c: i % 2 ? '#ffd84f' : '#ff7fae' }))]);
export { C };
