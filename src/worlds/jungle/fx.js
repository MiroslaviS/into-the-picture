// Jungle Dash: light, mist, water and particles.
import * as THREE from 'three';
import { TAU, rng, shared, motePx, clamp } from '../../kit.js';
const C = (h) => new THREE.Color(h), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }`;
/** Falling / running water on strips (uv: 0..1 across, metres along). foot: world y where it turns to foam. hole: punch-through opening (curtain) */
export function fallMat({ a = '#12a8c9', b = '#7ff0ea', foam = '#ffffff', w = 3.2, foot = -99, footH = 4, speed = 1, hole = false } = {}) {
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, transparent: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uA: { value: C(a) }, uB: { value: C(b) }, uF: { value: C(foam) }, uP: { value: new THREE.Vector4(w, foot, footH, speed) }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) } }]),
    vertexShader: `varying vec2 vUv; varying vec3 vW; uniform float uTime; uniform vec4 uP, uHole;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec3 q = position; ${hole ? 'vec2 d = q.xy - uHole.xy; float l = length(d); q.z += sin(uv.x * 40. + uTime * 3.) * .18 + sin(uv.y * .9 - uTime * 6. + uv.x * 9.) * .14; q.z -= 1.6 * smoothstep(uHole.z + 2.2, uHole.z, l) * step(.05, uHole.z);' : ''}
        vec4 w = modelMatrix * vec4(q, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform vec3 uA, uB, uF; uniform float uTime; uniform vec4 uP, uHole;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      void main(){ vec2 u = vec2(vUv.x * uP.x, vUv.y); float T = uTime * uP.w; float a = n(vec2(u.x * 1.7, u.y * .3 - T * 1.8)), b = n(vec2(u.x * 3.7 + 7., u.y * .55 - T * 2.9));
        vec3 c = mix(uA, uB, smoothstep(.36, .64, a * .6 + b * .4)); c = mix(c, uF, smoothstep(.6, .7, a * .42 + b * .58) * .95);
        float e = abs(vUv.x * 2. - 1.); c = mix(c, uF, smoothstep(.78, .92, e + b * .12)); c = mix(c, uF, smoothstep(uP.y + uP.z, uP.y, vW.y + 2. * a) * .9);
        float al = smoothstep(1.03, .95, e + b * .06);
        ${hole ? `float l = length((vW.xy - uHole.xy) * vec2(.92, 1.)) + .9 * (n(vec2(atan(vW.y - uHole.y, vW.x - uHole.x) * 3., T * 1.2)) - .5); if (l < uHole.z) discard; c = mix(c, uF, smoothstep(uHole.z + 1.3, uHole.z + .1, l) * step(.05, uHole.z)); al *= .96;` : ''}
        if (al < .04) discard; gl_FragColor = vec4(c * 1.04, al);
        #include <fog_fragment>
      }` });
  m.uniforms.uTime = shared.uTime; return m;
}
/** Bubbling orange soda. depth attribute not needed: glow at the rims comes from the cells */
export function sodaMat() {
  const m = new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader: `varying vec3 vW; uniform float uTime;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); w.y += .06 * sin(w.x * 1.7 + uTime * 1.6) + .06 * sin(w.z * 1.9 + uTime * 1.3); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vW; uniform float uTime;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
      void main(){ vec2 u = vW.xz * .8 + .3 * vec2(n(vW.xz + uTime * .3), n(vW.zx - uTime * .25)); vec3 c = mix(vec3(1., .3, .03), vec3(1., .58, .06), n(u * 1.2 + uTime * .2)); c = mix(c, vec3(1., .8, .2), smoothstep(.55, .8, n(u * 2.3 - uTime * .35)) * .8);
        for (int L = 0; L < 2; L++) { float s = L == 0 ? 1.1 : 2.6; vec2 g = u * s + float(L) * 5.; vec2 id = floor(g), f = fract(g); vec2 o = .25 + .5 * h2(id); float t = fract(uTime * (.35 + .3 * o.x) + o.y * 7.); float r = .26 * smoothstep(0., .7, t); float d = length(f - o); float on = step(.35, h(id + 3.)) * step(t, .93); c = mix(c, vec3(1., .93, .6), on * (smoothstep(r, r - .03, d) * .45 + smoothstep(.05, .0, abs(d - r)) * .8)); c = mix(c, vec3(1.2), on * smoothstep(.06, .02, length(f - o + vec2(r * .35, -r * .35)))); }
        gl_FragColor = vec4(c * 1.12, 1.);
        #include <fog_fragment>
      }` });
  m.uniforms.uTime = shared.uTime; return m;
}
/** slanting sunbeams. list: [[x, yTop, z, length, width, tilt, alpha], ...] */
export function beams(list, color = '#fff3b0', k = 0.5) {
  const P = [], U = [], A = [], I = []; list.forEach(([x, y, z, L, w, tilt, al], i) => { for (let q = 0; q < 2; q++) { const o = P.length / 3, ca = q ? 0.5 : 1, sa = q ? 0.85 : 0; for (const [u, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const ww = w * (0.45 + 0.75 * v) * u; P.push(x + ww * ca + tilt * L * v, y - L * v, z + ww * sa + 0.15 * L * v); U.push(u, v); A.push(al, i * 1.7); } I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('al', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uC: { value: C(color) }, uK: { value: k } },
    vertexShader: 'attribute vec2 al; varying vec2 vU; varying float vA; uniform float uTime; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vA = al.x * (.75 + .25 * sin(uTime * .7 + al.y)) * smoothstep(2., 9., -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec2 vU; varying float vA; uniform vec3 uC; uniform float uK; void main(){ float e = 1. - vU.x * vU.x; float a = e * e * smoothstep(0., .12, vU.y) * smoothstep(1., .35, vU.y) * vA * uK; gl_FragColor = vec4(uC * a, 1.); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.noHit = true; o.name = 'beams'; return o;
}
/** soft banks of mist and spray. list: [[x,y,z,size,alpha,rise?], ...] */
export function haze(list, color = '#eafff2') {
  const r = rng(6), P = [], Q = []; for (const [x, y, z, s, a, rise = 0] of list) { P.push(x, y, z); Q.push(s, a, r(), rise); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime, uPx: motePx, uC: { value: C(color) } },
    vertexShader: `attribute vec4 q; uniform float uTime, uPx; varying float vA, vR; void main(){ float k = fract(uTime * (.12 + .1 * q.z) + q.z * 9.); vec3 p = position + vec3(sin(uTime * .15 + q.z * 40.) * .25 * q.x, (sin(uTime * .2 + q.z * 20.) * .06 + q.w * k) * q.x, 0.); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; float s = q.x * (q.w > 0. ? .5 + .8 * k : 1.); gl_PointSize = min(700., s * 2. * uPx * projectionMatrix[1][1] / max(.1, -mv.z)); vA = q.y * (q.w > 0. ? smoothstep(0., .2, k) * smoothstep(1., .4, k) : 1.) * smoothstep(1.5, 9., -mv.z); vR = q.z * 6.; }`,
    fragmentShader: 'varying float vA, vR; uniform vec3 uC; void main(){ vec2 u = gl_PointCoord * 2. - 1.; float d = length(u * vec2(1., 1.25)); float a = vA * smoothstep(1., 0., d); a *= .8 + .2 * sin(u.x * 5. + vR) * sin(u.y * 4. + vR); if (a < .004) discard; gl_FragColor = vec4(uC, a); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return o;
}
/** fountains: drops (or stars) thrown from emitters again and again. list: [[x,y,z, vx,vy,vz, spread], ...]; uOn fades them in */
export function fountain(list, { per = 60, life = 1.6, grav = 9, size = 0.16, colors = ['#ffffff', '#8ff0ff', '#4fd0f0'], star = false, floor = -99 } = {}) {
  const r = rng(9), P = [], W = [], Q = [], K = []; list.forEach(([x, y, z, a, b, c, s], e) => { for (let i = 0; i < per; i++) { P.push(x, y, z); W.push(a + r.range(-1, 1) * s, b * r.range(0.8, 1.1), c + r.range(-1, 1) * s); Q.push(r(), r(), e); const q = C(colors[Math.floor(r() * colors.length)]); K.push(q.r, q.g, q.b); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('vel', new THREE.Float32BufferAttribute(W, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  const u = { uTime: shared.uTime, uPx: motePx, uOn: { value: 1 }, uB: { value: new THREE.Vector4(life, grav, size, floor) } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, uniforms: u,
    vertexShader: `attribute vec3 vel, q; uniform float uTime, uPx, uOn; uniform vec4 uB; varying vec3 vC; varying float vA, vR; void main(){ float t = fract(uTime / uB.x + q.x) * uB.x; vec3 p = position + vel * t; p.y = max(uB.w, p.y - .5 * uB.y * t * t); vec4 mv = modelViewMatrix * vec4(p, 1.); vA = uOn * smoothstep(uB.x, uB.x * .75, t); vC = color; vR = q.y * 6. + uTime * 3.; gl_Position = vA < .01 ? vec4(2.) : projectionMatrix * mv; gl_PointSize = clamp(uB.z * (.6 + .8 * q.y) * uPx * projectionMatrix[1][1] / max(.2, -mv.z), 1.5, 60.); }`,
    fragmentShader: star ? 'varying vec3 vC; varying float vA, vR; void main(){ vec2 u = gl_PointCoord * 2. - 1.; float c = cos(vR), s = sin(vR); u = mat2(c, s, -s, c) * u; float a = atan(u.x, u.y); if (length(u) > .62 + .3 * cos(a * 5.) || vA < .05) discard; gl_FragColor = vec4(vC * 1.15, vA); }' : 'varying vec3 vC; varying float vA, vR; void main(){ float d = length(gl_PointCoord * 2. - 1.); if (d > 1.) discard; gl_FragColor = vec4(mix(vC, vec3(1.), smoothstep(.5, .1, length(gl_PointCoord - vec2(.38, .35)))), vA * smoothstep(1., .7, d) * .92); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.userData.u = u; return o;
}
/** pool of flying planks, coins and bananas for bursting crates; one instanced mesh per shape. */
export class Debris {
  constructor(geo, mat, n, per) { this.im = new THREE.InstancedMesh(geo, mat, n * per); this.im.frustumCulled = false; this.im.castShadow = true; this.n = n; this.per = per; this.b = Array.from({ length: n }, () => ({ t: -99, p: V(), dir: V(), k: 1 })); this.i = 0; const r = rng(17); this.r = Array.from({ length: per }, () => [r(), r(), r(), r(), r()]); this.o = new THREE.Object3D(); this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < n * per; i++) this.im.setMatrixAt(i, this.o.matrix); this.live = false; }
  fire(t, x, y, z, dx = 0, dz = -3, k = 1) { const b = this.b[this.i]; this.i = (this.i + 1) % this.n; b.t = t; b.p.set(x, y, z); b.dir.set(dx, 0, dz); b.k = k; this.live = true; }
  /** up: launch speed, spreads sideways, floorAt(x,z) */
  update(t, { up = 7, side = 4, grav = 16, life = 1.7, s = 1, floor = 0.1 } = {}) {
    if (!this.live) return; let any = false; const { o, im } = this;
    this.b.forEach((b, i) => { const a = t - b.t, on = a >= 0 && a < life; any ||= on; for (let j = 0; j < this.per; j++) { const q = this.r[j]; if (on) { const an = (j / this.per + q[0] * 0.1) * TAU, sp = side * (0.5 + 0.6 * q[1]); let y = b.p.y + (q[4] - 0.3) * 0.8 + up * (0.55 + 0.6 * q[2]) * a - grav / 2 * a * a; const gy = b.p.y - 0.5 + floor; if (y < gy) y = gy + Math.abs(Math.sin((a - 0.8) * 7)) * 0.4 * Math.max(0, 1.3 - a); o.position.set(b.p.x + (Math.cos(an) * sp + b.dir.x) * a, y, b.p.z + (Math.sin(an) * sp + b.dir.z) * a); o.rotation.set(q[3] * 6 + a * (6 + 8 * q[0]), q[1] * 6 + a * 7, q[2] * 6 + a * 5); o.scale.setScalar(s * b.k * clamp((life - a) * 3)); } else o.scale.setScalar(0); o.updateMatrix(); im.setMatrixAt(i * this.per + j, o.matrix); } });
    im.instanceMatrix.needsUpdate = true; this.live = any;
  }
}
