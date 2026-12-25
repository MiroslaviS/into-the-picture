// Sky Islands: particles and shader effects.
import * as THREE from 'three';
import { TAU, rng, shared, motePx, noise2 } from '../../kit.js';
import { C } from './util.js';

/** how much of the big rainbow has been painted (kept here so the cached material always finds it) */
export const shareDraw = { value: -1 };
/** soft spray at the foot of the waterfalls. spots: [[x,y,z,size],...] */
export function mist(spots, per = 9) {
  const r = rng(4), p = [], q = []; for (const [x, y, z, s] of spots) for (let i = 0; i < per; i++) { p.push(x + r.range(-1, 1) * s, y, z + r.range(-0.6, 0.6) * s); q.push(r(), s, r()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime, uPx: motePx },
    vertexShader: `attribute vec3 q; uniform float uTime, uPx; varying float vA; void main(){ float k = fract(uTime * (.16 + .1 * q.z) + q.x); vec3 p = position + vec3((q.z - .5) * 2.4 * k * q.y, (k * 1.5 - .2) * q.y, (q.x - .5) * 1.6 * k * q.y); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
      gl_PointSize = min(420., q.y * (.9 + 1.6 * k) * uPx * projectionMatrix[1][1] / max(.1, -mv.z)); vA = smoothstep(0., .18, k) * smoothstep(1., .35, k) * .5 * smoothstep(1.5, 7., -mv.z); }`,
    fragmentShader: 'varying float vA; void main(){ vec2 u = gl_PointCoord - .5; float d = length(u) * 2.; gl_FragColor = vec4(mix(vec3(1., .86, .88), vec3(1.), smoothstep(.3, -.3, u.y)), vA * smoothstep(1., .25, d)); if (gl_FragColor.a < .01) discard; }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return o;
}
/** Fireworks: spheres, hearts, rings and stars that bloom one after another around a centre. */
export function fireworks({ center = [0, 40, -210], span = [70, 14, 10], bursts = 11, per = 110 }) {
  const r = rng(12), P = [], A = [], K = [], cols = ['#ff5f8f', '#ffd23f', '#5fe0ff', '#b98cff', '#7dff9a', '#ff9a4d', '#ffffff'];
  for (let b = 0; b < bursts; b++) for (let i = 0; i < per; i++) { let x, y, z; const kind = b % 4, a = i / per * TAU;
    if (kind === 1) { x = Math.pow(Math.sin(a), 3); y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16; z = r.range(-0.06, 0.06); const s = i % 3 ? 1 : 0.62; x *= s; y *= s; }
    else if (kind === 3) { const q = (a * 5 / TAU) % 1, rad = 0.45 + 0.55 * Math.abs(q * 2 - 1); x = Math.sin(a) * rad; y = Math.cos(a) * rad; z = 0; }
    else { const u = r.range(-1, 1), t = r() * TAU, s = Math.sqrt(1 - u * u), k = i % 4 ? 1 : 0.55; x = Math.cos(t) * s * k; y = u * k; z = Math.sin(t) * s * k; }
    P.push(x, y, z); A.push(b, r(), i / per); const c = C(cols[(b * 3 + (i % 4 ? 0 : 1)) % cols.length]); K.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  const u = { uTime: shared.uTime, uPx: motePx, uOn: { value: 0 }, uC: { value: new THREE.Vector3(...center) }, uS: { value: new THREE.Vector3(...span) } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: u,
    vertexShader: `attribute vec3 q; uniform float uTime, uPx, uOn; uniform vec3 uC, uS; varying vec3 vC; varying float vA; float h(float n){ return fract(sin(n * 127.1) * 43758.5); }
      void main(){ float T = 4.6; float s = uTime / T + q.x * .377; float n = floor(s) * 17. + q.x; float a = fract(s) * T; vec3 c = uC + uS * (vec3(h(n), h(n + 3.), h(n + 7.)) * 2. - 1.); float R = 8. + 5. * h(n + 11.);
        vec3 p; float sz; if (a < 1.1) { float k = a / 1.1; float lag = q.z * .22 * step(q.y, .3); p = c - vec3(0., (1. - pow(max(0., k - lag), .6)) * 30., 0.); sz = .55 * (1. - lag * 3.); vA = step(q.y, .3) * .8 * smoothstep(0., .15, k); vC = vec3(1., .8, .45); }
        else { float b = a - 1.1; p = c + position * R * (1. - exp(-3.2 * b)) + vec3(0., -.75 * b * b, 0.); sz = 1.05 * (1. - .22 * b); float tw = .6 + .4 * sin(uTime * 19. + q.y * 80.); vA = smoothstep(2.9 + .5 * q.y, 1.0, b) * mix(1., tw, smoothstep(.5, 1.6, b)); vC = color * (1.3 + 2.2 * exp(-4. * b)); }
        vA *= uOn; vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = vA < .01 ? 0. : clamp(sz * uPx * projectionMatrix[1][1] / -mv.z, 1.5, 40.); }`,
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .15, d) * vA; if (a < .01) discard; gl_FragColor = vec4(mix(vC, vec3(1.6), smoothstep(.4, 0., d) * .6), a); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.userData.u = u; return o;
}
/** Tumbling paper confetti in a box that hangs in the world. */
export function confetti({ p = [0, 24, -178], box = [56, 26, 26], count = 420 }) {
  const r = rng(8), base = new THREE.PlaneGeometry(0.34, 0.24), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); const O = [], K = []; const cols = ['#ff4f6d', '#ffb52e', '#38c6f4', '#9a6bff', '#5fd86b', '#ff86c3', '#fff0d0'];
  for (let i = 0; i < count; i++) { O.push(r(), r(), r(), r()); const c = C(r.pick(cols)); K.push(c.r, c.g, c.b); }
  g.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(O), 4)); g.setAttribute('k', new THREE.InstancedBufferAttribute(new Float32Array(K), 3)); g.instanceCount = count;
  const u = { uTime: shared.uTime, uOn: { value: 0 }, uB: { value: new THREE.Vector3(...box) } };
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec4 o; attribute vec3 k; uniform float uTime, uOn; uniform vec3 uB; varying vec3 vC; void main(){ float t = uTime; float y = fract(o.y - t * (.045 + .03 * o.w)); vec3 c = (vec3(o.x, y, o.z) - .5) * uB + vec3(sin(t * .8 + o.w * 40.), 0., cos(t * .7 + o.x * 40.)) * .9; float a = t * (2. + 3. * o.w) + o.x * 30., b = t * (1.5 + 2. * o.z) + o.y * 30.;
      vec3 p = position; p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz; p.xy = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xy; p *= step(o.w, uOn) * smoothstep(0., .08, y) * smoothstep(1., .9, y); vC = k * (.82 + .3 * abs(sin(a))); gl_Position = projectionMatrix * modelViewMatrix * vec4(c + p, 1.); }`, fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.); }' });
  const o = new THREE.Mesh(g, m); o.position.set(...p); o.frustumCulled = false; o.userData.noHit = true; o.userData.u = u; return o;
}
/** Pool of tap bursts (stars and sparkles). fire(vec3|xyz, color) */
export function bursts(n = 8, per = 34) {
  const r = rng(3), P = [], Q = []; for (let b = 0; b < n; b++) for (let i = 0; i < per; i++) { const u = r.range(-0.6, 1), t = r() * TAU, s = Math.sqrt(1 - Math.min(1, u * u)); P.push(Math.cos(t) * s, u, Math.sin(t) * s); Q.push(b, r(), r()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3));
  const E = Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, -99)), K = Array.from({ length: n }, () => new THREE.Color('#ffd84f'));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime, uPx: motePx, uE: { value: E }, uK: { value: K } },
    vertexShader: `attribute vec3 q; uniform float uTime, uPx; uniform vec4 uE[${n}]; uniform vec3 uK[${n}]; varying vec3 vC; varying float vA; varying float vR; void main(){ int i = int(q.x + .5); vec4 e = uE[i]; float a = uTime - e.w; float on = step(0., a) * step(a, 1.5); vec3 p = e.xyz + position * (1.4 + 1.8 * q.y) * (1. - exp(-4. * a)) + vec3(0., -1.1 * a * a, 0.); vA = on * smoothstep(1.4, .7, a); vC = mix(uK[i], vec3(1.), q.z * .5); vR = q.y * 6. + a * 3.; vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = on > .5 ? projectionMatrix * mv : vec4(2.); gl_PointSize = clamp((.3 + .35 * q.z) * uPx * projectionMatrix[1][1] / max(.2, -mv.z), 3., 60.); }`,
    fragmentShader: 'varying vec3 vC; varying float vA, vR; void main(){ vec2 u = gl_PointCoord * 2. - 1.; float c = cos(vR), s = sin(vR); u = mat2(c, s, -s, c) * u; float a = atan(u.x, u.y); float R = .62 + .3 * cos(a * 5.); if (length(u) > R || vA < .02) discard; gl_FragColor = vec4(vC * 1.25, vA); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; let k = 0;
  return { o, fire(x, y, z, color = '#ffd84f') { E[k].set(x, y, z, shared.uTime.value); K[k].set(color); k = (k + 1) % n; } };
}
/** Glittering ribbon behind the dragon. set(i, x,y,z, a) then commit() */
export function trail(n = 90) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), A = new Float32Array(n), r = rng(2), Q = new Float32Array(n * 3), K = new Float32Array(n * 3), cols = ['#fff3b0', '#ffd23f', '#ff9ac0', '#8fe6ff', '#ffffff'];
  for (let i = 0; i < n; i++) { Q[i * 3] = r.range(-1, 1); Q[i * 3 + 1] = r.range(-1, 1); Q[i * 3 + 2] = r(); const c = C(cols[i % 5]); K[i * 3] = c.r; K[i * 3 + 1] = c.g; K[i * 3 + 2] = c.b; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 1)); g.setAttribute('q', new THREE.BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uPx: motePx },
    vertexShader: 'attribute float a; attribute vec3 q; uniform float uTime, uPx; varying vec3 vC; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; vA = a * (.55 + .45 * sin(uTime * 7. + q.z * 60.)); vC = color * 1.7; gl_PointSize = a < .01 ? 0. : clamp((.2 + .4 * q.z) * uPx * projectionMatrix[1][1] / max(.3, -mv.z), 2., 46.); }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ vec2 u = abs(gl_PointCoord * 2. - 1.); float d = u.x + u.y; float s = max(smoothstep(.9, 0., d), smoothstep(.16, 0., min(u.x, u.y)) * smoothstep(1., .2, max(u.x, u.y))); float a = s * vA; if (a < .01) discard; gl_FragColor = vec4(vC, a); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return { o, P, A, Q, n, commit() { g.attributes.position.needsUpdate = true; g.attributes.a.needsUpdate = true; } };
}
/** Instanced soap bubbles with a rainbow skin */
export function bubbleMat() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime },
    vertexShader: 'varying vec3 vN, vV; varying vec3 vP; uniform float uTime; void main(){ vec3 q = position * (1. + .025 * sin(uTime * 2. + position.y * 3. + instanceMatrix[3].x)); vP = position; vec4 mv = modelViewMatrix * instanceMatrix * vec4(q, 1.); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying vec3 vN, vV, vP; uniform float uTime; void main(){ vec3 n = normalize(vN); float f = pow(1. - abs(dot(n, vV)), 2.2); vec3 c = .62 + .38 * cos(6.283 * (vec3(.0, .33, .67) + f * 1.1 + .25 * sin(vP.y * 3. + uTime * .6 + vP.x * 2.))); vec3 L = normalize(vec3(-.5, .65, .6)); float s = smoothstep(.93, .97, dot(n, L)) + .6 * smoothstep(.975, .985, dot(n, normalize(vec3(.55, -.5, .65)))); float a = .07 + .75 * f + s * .9; gl_FragColor = vec4(mix(c, vec3(1.), min(1., s + .25)) * 1.05, min(a, 1.)); }` });
}
