// Fireworks, confetti, bubbles of light: single draw calls, animated in the shader from the shared clock.
import * as THREE from 'three';
import { rng, shared, motePx, TAU } from '../../kit.js';

const mat = (vertexShader, fragmentShader, uniforms, additive) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uTime: shared.uTime, uPx: motePx, uOn: { value: 0 }, ...uniforms }, vertexShader, fragmentShader });
const points = (attrs, n, m) => { const g = new THREE.BufferGeometry(); for (const [k, [a, s]] of Object.entries(attrs)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); void n; const p = new THREE.Points(g, m); p.frustumCulled = false; p.userData.noHit = true; return p; };
/** bursts: [{p, c, c2, r, at (phase 0..1)}], each repeats every `period` seconds; uOn 0..1 fades the whole show */
export function fireworks(bursts, { n = 110, period = 3.2, size = 0.62, seed = 3 } = {}) {
  const r = rng(seed), pos = [], dir = [], col = [], k = [], A = new THREE.Color();
  bursts.forEach((b, bi) => { for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), inner = i % 3 === 0 ? 0.55 : 1; pos.push(...b.p); const v = b.r * inner * r.range(0.93, 1.05); if (b.ring) dir.push(Math.cos(a) * v, Math.sin(a) * v, y * 0.1 * v); else dir.push(Math.cos(a) * q * v, y * v, Math.sin(a) * q * v); A.set(inner < 1 ? b.c2 ?? '#fff4b0' : b.c); col.push(A.r, A.g, A.b); k.push(b.at ?? bi / bursts.length, r()); } });
  const m = mat(`attribute vec3 dir, color; attribute vec2 k; uniform float uTime, uPx, uOn; varying vec3 vC; varying float vA;
    void main(){ float a = fract(uTime / ${period.toFixed(2)} + k.x); float up = smoothstep(0., .22, a); float e = clamp((a - .22) / .78, 0., 1.); float grow = 1. - pow(1. - e, 3.2);
      vec3 q = position + dir * grow; q.y -= (1. - up) * 16. + e * e * 2.4; if (a < .22) q.xz += vec2(k.y - .5) * .3; if (a < .22) q.y -= k.y * 2.2; vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv;
      float fade = a < .22 ? .75 * step(.8, fract(k.y * 7.)) : (1. - smoothstep(.55, 1., e)) * (.7 + .3 * sin(uTime * 22. + k.y * 60.)); gl_PointSize = min(60., ${size.toFixed(2)} * (a < .22 ? .7 : 1.25 - .6 * e) * uPx * projectionMatrix[1][1] / -mv.z); vA = fade * uOn * smoothstep(1., 4., -mv.z); vC = color * 1.7; }`,
    `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .35, d); gl_FragColor = vec4(mix(vC, vec3(1.6), smoothstep(.45, 0., d) * .55), a * vA); if (gl_FragColor.a < .01) discard; }`, {}, false);
  return points({ position: [pos, 3], dir: [dir, 3], color: [col, 3], k: [k, 2] }, n, m);
}
/** paper confetti thrown from cannons: [{p, v:[x,y,z], spread}], loops while uOn > 0 */
export function confetti(jets, { n = 170, period = 4.2, size = 0.34, g = 7.5, colors = ['#ff3b46', '#ffc21f', '#1fb0ff', '#22c39a', '#a05cff', '#ff5fb0', '#ffffff'], seed = 9 } = {}) {
  const r = rng(seed), pos = [], dir = [], col = [], k = [], A = new THREE.Color(); jets.forEach((j, ji) => { for (let i = 0; i < n; i++) { const s = j.spread ?? 2.2; pos.push(...j.p); dir.push(j.v[0] + r.range(-s, s), j.v[1] * r.range(0.55, 1.1), j.v[2] + r.range(-s, s)); A.set(r.pick(colors)); col.push(A.r, A.g, A.b); k.push(r() * 0.35 + (j.at ?? ji * 0.13), r()); } });
  const m = mat(`attribute vec3 dir, color; attribute vec2 k; uniform float uTime, uPx, uOn; varying vec3 vC; varying vec3 vS;
    void main(){ float T = ${period.toFixed(2)}, a = fract(uTime / T + k.x) * T; float drag = 1.35, e = (1. - exp(-drag * a)) / drag; vec3 q = position + dir * e; q.y -= ${(g / 1.35).toFixed(3)} * (a - e) * .62; q.x += sin(uTime * (1.5 + k.y * 2.) + k.y * 40.) * .5 * min(1., a); q.z += cos(uTime * (1.2 + k.y * 2.) + k.y * 70.) * .4 * min(1., a);
      vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = min(40., ${size.toFixed(2)} * (.7 + .6 * k.y) * uPx * projectionMatrix[1][1] / -mv.z);
      float flip = sin(uTime * (5. + 6. * k.y) + k.y * 90.); vS = vec3(k.y * 6.28 + uTime * (k.y - .5) * 5., abs(flip) * .85 + .15, uOn * (1. - smoothstep(T * .82, T, a)) * smoothstep(.0, .05, a) * smoothstep(1., 3., -mv.z)); vC = color * (.72 + .4 * step(0., flip)); }`,
    `varying vec3 vC; varying vec3 vS; void main(){ vec2 q = gl_PointCoord - .5; float c = cos(vS.x), s = sin(vS.x); q = mat2(c, -s, s, c) * q; if (abs(q.x) > .4 || abs(q.y) > .27 * vS.y || vS.z < .02) discard; gl_FragColor = vec4(vC, vS.z); }`, {}, false);
  return points({ position: [pos, 3], dir: [dir, 3], color: [col, 3], k: [k, 2] }, n, m);
}
/** a curved spray of drops from p to q (elephant shower) */
export function spray({ n = 220, size = 0.3, seed = 4 } = {}) {
  const r = rng(seed), pos = [], k = []; for (let i = 0; i < n; i++) { pos.push(0, 0, 0); k.push(r(), r(), r(), r()); }
  const m = mat(`attribute vec4 k; uniform float uTime, uPx, uOn; uniform vec3 uA, uB; varying float vA; void main(){ float u = fract(uTime * .95 + k.x); vec3 q = mix(uA, uB, u); q.y += 4. * u * (1. - u) * 1.9; float s = .12 + 1.5 * u * u; q += (vec3(k.y, k.z, k.w) - .5) * 2. * s; vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = min(50., ${size.toFixed(2)} * (.6 + k.w) * uPx * projectionMatrix[1][1] / -mv.z); vA = uOn * (1. - smoothstep(.8, 1., u)) * smoothstep(1., 3., -mv.z); }`,
    `varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .85, d) * (.35 + .65 * smoothstep(.4, .95, d)) + .9 * smoothstep(.3, .1, length(gl_PointCoord - vec2(.36, .32))); gl_FragColor = vec4(mix(vec3(.55, .88, 1.), vec3(1.), .4), a * vA); if (gl_FragColor.a < .02) discard; }`, { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() } }, false);
  return points({ position: [pos, 3], k: [k, 4] }, n, m);
}
export { TAU };

/** soft dust for instanced puffs: see-through at the rim, never a hard ball */
export const dust = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {},
  vertexShader: `varying vec3 vN, vV; void main(){ mat4 m = modelViewMatrix * instanceMatrix; vec4 mv = m * vec4(position, 1.); vN = mat3(m) * position; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying vec3 vN, vV; void main(){ vec3 n = normalize(vN); float f = clamp(dot(n, normalize(vV)), 0., 1.); float a = f * f * .5 * smoothstep(1.2, 4., length(vV)); if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.97, .84, .74), vec3(1.05, 1.0, .95), n.y * .5 + .5), a); }` });
