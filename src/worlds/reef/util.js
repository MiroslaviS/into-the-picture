// Reef helpers: underwater materials (caustics + swimming in the vertex shader) and a few extra modelling tools.
import * as THREE from 'three';
import { clay, shared, paint, part, tube, ball, clamp } from '../../kit.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ---------- caustics: a small tileable net of light, sampled twice ---------- */
function causticTexture(N = 192, cells = 6) {
  const h = (a, b, k) => { const s = Math.sin(((a + cells) % cells) * 127.1 + ((b + cells) % cells) * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const px = [], py = []; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) { px.push(h(i, j, 1)); py.push(h(i, j, 2)); }
  const data = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * cells, v = y / N * cells, cx = Math.floor(u), cy = Math.floor(v); let a = 9, b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const id = ((cy + j + cells) % cells) * cells + (cx + i + cells) % cells, dx = cx + i + px[id] - u, dy = cy + j + py[id] - v, d = Math.sqrt(dx * dx + dy * dy);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    data[y * N + x] = 255 * Math.exp(-5.5 * (b - a));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export const U = { uCaus: { value: null }, uCausK: { value: 1 } };
export function initCaustics() { U.uCaus.value ??= causticTexture(); return U.uCaus.value; }

const f = (x) => Number(x).toFixed(4);
/**
 * clay() plus: moving caustics and blue depth tint below y=0, and vertex motion:
 *  swim:[amp, freq along z, speed, zHead, zTail, vertical?]  wave:[amp, height, speed, yFreq]  arms:[amp, speed]  pulse:[amp, speed]  flap:[amp, speed]
 */
export function sea(color = null, { caus = 1, swim, wave, arms, pulse, flap, ...rest } = {}) {
  const tag = JSON.stringify([caus, swim, wave, arms, pulse, flap]), m = clay(color, { ...rest, reef: tag });
  if (m.userData.reef) return m;
  m.userData.reef = true;
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey;
  let move = '';
  if (swim) { const [amp, fr, sp, z0, z1, vert] = swim; move += `{ float k = smoothstep(${f(z0)}, ${f(z1)}, position.z); transformed.${vert ? 'y' : 'x'} += ${f(amp)} * k * sin(uCT * ${f(sp)} + position.z * ${f(fr)} + ph); }`; }
  if (wave) { const [amp, h, sp, yf = 0.6] = wave; move += `{ float k = max(0., position.y) / ${f(h)}; k *= k * .5 + .5; transformed.x += ${f(amp)} * k * sin(uCT * ${f(sp)} + position.y * ${f(yf)} + position.z * .9 + ph); transformed.z += ${f(amp * 0.6)} * k * cos(uCT * ${f(sp * 0.83)} + position.y * ${f(yf)} + position.x * 1.1 + ph); }`; }
  if (arms) { const [amp, sp] = arms; move += `{ float r = length(position.xz); float an = atan(position.x, position.z); float k = smoothstep(.45, 2., r); transformed.y += ${f(amp)} * k * (sin(uCT * ${f(sp)} + an * 3. + r * 1.4) + .6); transformed.xz += ${f(amp * 0.7)} * k * vec2(cos(an), -sin(an)) * sin(uCT * ${f(sp * 0.8)} + an * 5. - r * 1.7); }`; }
  if (pulse) { const [amp, sp] = pulse; move += `{ float s = sin(uCT * ${f(sp)} + ph); float d = max(0., -position.y); transformed.xz *= 1. + ${f(amp)} * s * smoothstep(1., -.3, position.y); transformed.y += ${f(amp * 0.5)} * -s; transformed.x += .16 * d * sin(uCT * 1.3 + d * 1.5 + ph + position.z * 2.); transformed.z += .12 * d * cos(uCT * 1.1 + d * 1.7 + ph); }`; }
  if (flap) { const [amp, sp] = flap; move += `{ float k = abs(position.x); transformed.y += ${f(amp)} * k * sin(uCT * ${f(sp)} - k * .8 + ph); }`; }
  m.onBeforeCompile = (s, r) => {
    prev(s, r); Object.assign(s.uniforms, U); s.uniforms.uCT = shared.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uCT; varying vec3 vCW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float ph = 0.;
        #ifdef USE_INSTANCING
          ph = float(gl_InstanceID) * 1.73;
        #endif
        ${move} }`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 cw = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          cw = instanceMatrix * cw;
        #endif
        vCW = (modelMatrix * cw).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCT, uCausK; uniform sampler2D uCaus; varying vec3 vCW;')
      .replace('#include <opaque_fragment>', `
        { float dp = -vCW.y; if (dp > 0.) {
          vec3 wn = inverseTransformDirection(normal, viewMatrix); vec2 q = vCW.xz + vCW.y * vec2(.35, -.3);
          float c = min(texture2D(uCaus, q * .062 + vec2(uCT * .017, uCT * .011)).r, texture2D(uCaus, vec2(q.y, -q.x) * .049 + vec2(-uCT * .013, uCT * .016)).r);
          c = c * c * 1.9;
          float k = smoothstep(.05, 1.2, dp) * exp(-dp * .035) * (.15 + .85 * saturate(wn.y));
          outgoingLight += (diffuseColor.rgb * .85 + .15) * vec3(1., 1., .82) * c * k * uCausK * ${f(caus)};
          outgoingLight *= mix(vec3(1.), vec3(.66, .86, 1.04), saturate(dp / 24.) * .62);
        } }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key() + tag;
  return m;
}
/** wet, glossy version */
export const seaShiny = (color = null, o = {}) => sea(color, { rough: 0.28, rim: 0.5, envIntensity: 1.5, ...o });

/* ---------- geometry ---------- */
/** Fast merge that keeps indices (no vertex hashing): parts -> one geometry with position, normal, colour. */
export function join(parts) {
  const L = parts.flat(9).filter(Boolean); let nv = 0, ni = 0;
  for (const g of L) { if (!g.attributes.color) paint(g, '#ffffff'); nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni); let v = 0, k = 0;
  for (const g of L) {
    P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); C.set(g.attributes.color.array, v * 3);
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) I[k++] = a[i] + v; } else for (let i = 0; i < g.attributes.position.count; i++) I[k++] = v + i;
    v += g.attributes.position.count;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); o.setIndex(new THREE.BufferAttribute(I, 1));
  return o;
}
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Smooth body along Z. secs: [[z, rx, ry, y=0, flat=0], ...] with z ascending (tail -> nose at +z). Radii close to round ends. */
export function loft(secs, { seg = 36, sides = 22 } = {}) {
  const S = secs.map(([z, x, y, o = 0, b = 0]) => [z, x * x, y * y, o, b]), n = S.length - 1, pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    // denser rings near both ends keep them round
    const e = i / seg, u = (e - Math.sin(e * Math.PI * 2) / (Math.PI * 4)) * n, k = Math.min(n - 1, Math.floor(u)), t = u - k, g = (d) => cr(S[Math.max(0, k - 1)][d], S[k][d], S[k + 1][d], S[Math.min(n, k + 2)][d], t);
    const z = g(0), rx = Math.sqrt(Math.max(0, g(1))), ry = Math.sqrt(Math.max(0, g(2))), y = g(3), fl = g(4);
    for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, s = Math.sin(a); pos.push(rx * Math.cos(a), y + ry * (s < 0 ? s * (1 - fl) : s), z); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides; idx.push(a, b, c, b, d, c); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals(); return o;
}
/** Cheap tapered pipe with a rounded tip, for corals. pts: Vector3[], radii: number[] */
export function pipe(pts, radii, sides = 6, open = false) {
  const pos = [], idx = [], n = pts.length, T = V(), A = V(), B = V(); let rings = 0;
  const ring = (c, r) => { for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2; pos.push(c.x + r * (Math.cos(a) * A.x + Math.sin(a) * B.x), c.y + r * (Math.cos(a) * A.y + Math.sin(a) * B.y), c.z + r * (Math.cos(a) * A.z + Math.sin(a) * B.z)); } rings++; };
  for (let i = 0; i < n; i++) {
    T.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
    if (i === 0) A.set(Math.abs(T.x) < 0.8 ? 1 : 0, 0, Math.abs(T.x) < 0.8 ? 0 : 1);
    A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A); ring(pts[i], radii[i]);
  }
  const e = pts[n - 1], r = radii[n - 1]; if (!open) ring(e.clone().addScaledVector(T, r * 0.65), r * 0.74);
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides; idx.push(a, b, c, b, d, c); }
  if (!open) { const c = e.clone().addScaledVector(T, r); pos.push(c.x, c.y, c.z); const k = pos.length / 3 - 1, o = (rings - 1) * sides; for (let j = 0; j < sides; j++) idx.push(k, o + j, o + (j + 1) % sides); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Smile that faces +Z. */
export const smile = (w = 0.2, { p = [0, 0, 0], r, th = 0.02, c = '#5b2233', drop = 0.4, back = 0.3 } = {}) =>
  part(tube([-1, -0.6, 0, 0.6, 1].map((x) => [x * w, -w * drop * (1 - x * x), -w * back * x * x]), th, { seg: 12, sides: 6 }), { p, r, c, jitter: 0 });
export const cheek = (r, p, c = '#ff9aa8', rot) => part(ball(r, 12), { p, r: rot, s: [1, 0.75, 0.3], c, jitter: 0 });
/** thin fin outline in the (z forward, y up) plane; use as r for part(puffy()) */
export const SIDE = [0, -Math.PI / 2, 0];
export const bump = (a, b, c, d, x) => { const s = (p, q, v) => { const t = clamp((v - p) / (q - p)); return t * t * (3 - 2 * t); }; return s(a, b, x) * (1 - s(c, d, x)); };
