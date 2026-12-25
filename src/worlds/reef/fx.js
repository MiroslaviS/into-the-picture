// Water surface (from above and from below), light shafts, bubbles, the splash at the crossing.
import * as THREE from 'three';
import { shared, motePx, rng } from '../../kit.js';
import { U } from './util.js';
import { height } from './layout.js';

const col = (c) => ({ value: new THREE.Color(c) });
function depthTexture(N = 160) { // sea depth around the beach, for soft shores
  const d = new Uint16Array(N * N), h = THREE.DataUtils.toHalfFloat; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) d[j * N + i] = h(-height(-64 + (i + 0.5) / N * 128, -84 + (j + 0.5) / N * 128));
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export function surfaces(sunDir) {
  const g = new THREE.PlaneGeometry(700, 620, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -270);
  const vs = `varying vec3 vW; #include <fog_pars_vertex>
    void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
    }`.replace('; #include', ';\n#include');
  const top = new THREE.ShaderMaterial({ transparent: true, fog: true, depthWrite: false,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uD: { value: depthTexture() }, uCaus: U.uCaus, uT: shared.uTime, uS: { value: new THREE.Vector3(...sunDir).normalize() }, a: col('#a6f5e4'), b: col('#2fdcd6'), c: col('#12a9d8'), d: col('#1a7fd0'), sky: col('#9fe2ff') }, vertexShader: vs,
    fragmentShader: `varying vec3 vW; uniform sampler2D uD, uCaus; uniform float uT; uniform vec3 uS, a, b, c, d, sky;
      #include <common>
      #include <fog_pars_fragment>
      float n(vec2 p){ return texture2D(uCaus, p).r; }
      void main(){ vec2 q = vW.xz; float dist = length(cameraPosition - vW); vec2 uv = (q + vec2(64., 84.)) / 128.; vec2 e = abs(uv - .5) * 2.; float inside = smoothstep(1., .9, max(e.x, e.y));
        float dep = mix(12., texture2D(uD, clamp(uv, 0.003, .997)).r, inside);
        float w = sin(q.x * .55 + uT * .9 + sin(q.y * .4 + uT * .5)) + sin(q.y * .8 - uT * 1.1 + q.x * .25); dep += .035 * w;
        vec3 col = mix(a, b, smoothstep(0., 1.5, dep)); col = mix(col, c, smoothstep(1.2, 6.5, dep)); col = mix(col, d, smoothstep(6., 13., dep) * smoothstep(30., 130., dist) * .85);
        vec2 r = q + .35 * vec2(sin(q.y * .9 + uT), cos(q.x * .8 + uT * .8));
        float net = min(n(r * .055 + uT * .008), n(vec2(r.y, -r.x) * .043 - uT * .007)); float big = n(r * vec2(.006, .016) + uT * .003);
        float lod = 1. - smoothstep(22., 95., dist); net = net * net * 2.2;
        col += vec3(.75, .95, .85) * net * mix(.12, .62, lod) * (1. - .55 * smoothstep(1., 9., dep)); col += vec3(.12, .3, .28) * smoothstep(.25, .8, big) * .55;
        // rolling foam: a lip that breathes on the sand and two soft wave lines behind it
        float s = dep + .06 * sin(q.x * 1.7 + uT * .7) + .05 * sin(q.x * 3.9 - uT * .9), foam = smoothstep(.17, .1, s + .05 * sin(uT * .9));
        for (int i = 0; i < 2; i++) { float ph = fract(uT * .055 + float(i) * .5), at = mix(1.5, .1, ph); float ln = smoothstep(.10, .02, abs(s - at)) * smoothstep(0., .25, ph) * (.35 + .65 * smoothstep(.25, .5, n(q * .09 + float(i) * .3))); foam = max(foam, ln * .8); }
        vec3 Vv = normalize(cameraPosition - vW); float fr = pow(1. - saturate(Vv.y), 4.);
        // sun glitter
        vec3 N = normalize(vec3(.16 * sin(q.x * 1.3 + uT * 1.4 + q.y * .7) + .12 * sin(q.x * 3.1 - uT * 2.), 1., .16 * cos(q.y * 1.5 + uT * 1.2) + .12 * sin(q.y * 3.7 + uT * 1.7 + q.x)));
        float sp = pow(max(0., dot(reflect(-Vv, N), uS)), 90.); 
        col = mix(col, sky, fr * .5); col = mix(col, vec3(1.), foam) + vec3(1., .95, .8) * sp * .9 * lod;
        float al = mix(.3, .7, smoothstep(.2, 3.5, dep)); al = mix(al, .9, smoothstep(4., 11., dep)); al = max(max(al, fr), max(foam, net * .5 * lod)); al *= smoothstep(-.02, .06, s + .1);
        gl_FragColor = vec4(col, al);
        #include <fog_fragment>
      }` });
  const under = new THREE.ShaderMaterial({ fog: true, side: THREE.BackSide,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uCaus: U.uCaus, uT: shared.uTime, uS: { value: new THREE.Vector3(...sunDir).normalize() }, uGlow: { value: 1 }, a: col('#39c9e6'), b: col('#d9fff6') }, vertexShader: vs,
    fragmentShader: `varying vec3 vW; uniform sampler2D uCaus; uniform float uT, uGlow; uniform vec3 uS, a, b;
      #include <common>
      #include <fog_pars_fragment>
      float n(vec2 p){ return texture2D(uCaus, p).r; }
      void main(){ vec2 q = vW.xz; q += .5 * vec2(sin(q.y * .5 + uT * .9), cos(q.x * .45 + uT * .8)); vec3 D = normalize(vW - cameraPosition);
        float w1 = min(n(q * .034 + uT * .012), n(vec2(q.y, -q.x) * .027 - uT * .010)), w2 = min(n(q * .085 - uT * .016), n(vec2(-q.y, q.x) * .07 + uT * .013));
        float sun = max(0., dot(D, uS)), win = smoothstep(.25, .8, D.y); vec3 col = mix(a, b, clamp(w1 * 1.1 + w2 * .55, 0., 1.) * (.55 + .45 * win));
        col = mix(col * mix(.62, 1., uGlow), vec3(.62, .95, 1.), win * .3 * uGlow); col += vec3(.93, 1., .98) * (pow(sun, 7.) * .55 + pow(sun, 60.) * 1.3) * (.6 + 1.1 * w1) * uGlow;
        gl_FragColor = vec4(col, 1.);
        #include <fog_fragment>
      }` });
  const mk = (m, o) => { const x = new THREE.Mesh(g, m); x.userData.noHit = true; x.frustumCulled = false; x.renderOrder = o; return x; };
  return { top: mk(top, 1), under: mk(under, 0) };
}

/** Slanted sun beams. list: [x, z, width, length, strength] */
export function shafts(list, sunDir) {
  const q = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position);
  const r = rng(5), A = [], B = []; for (const [x, z, w, l, s] of list) { A.push(x, z, w, l); B.push(s ?? 1, r()); }
  g.setAttribute('sA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('sB', new THREE.InstancedBufferAttribute(new Float32Array(B), 2)); g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: shared.uTime, uCaus: U.uCaus, uK: { value: 1 }, uAx: { value: new THREE.Vector3(...sunDir).normalize() }, c: col('#a8f6ff') },
    vertexShader: `attribute vec4 sA; attribute vec2 sB; uniform vec3 uAx; varying vec2 v; varying vec3 k; void main(){ v = vec2(position.x + .5, position.y); vec3 T = vec3(sA.x, 0., sA.y), P = T - uAx * sA.w * (1. - position.y);
      vec3 mid = T - uAx * sA.w * .5, side = normalize(cross(uAx, cameraPosition - mid)); P += side * position.x * sA.z * (1.6 - .6 * position.y); float d = length(cross(uAx, cameraPosition - mid)); vec4 mv = viewMatrix * vec4(P, 1.);
      k = vec3(sB.x * smoothstep(1.5, 7., d) * smoothstep(75., 35., d), sB.y, sA.x); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uCaus; uniform float uT, uK; uniform vec3 c; varying vec2 v; varying vec3 k; void main(){ float x = smoothstep(0., .4, v.x) * smoothstep(1., .6, v.x); float y = smoothstep(0., .75, v.y) * smoothstep(1.02, .9, v.y);
      float s = texture2D(uCaus, vec2(v.x * .22 + k.y, uT * .012 + k.y * 7.)).r * .7 + texture2D(uCaus, vec2(v.x * .5 - k.y, .3 - uT * .017)).r * .5 + .22; float f = .7 + .3 * sin(uT * .6 + k.y * 40.);
      gl_FragColor = vec4(c, x * y * s * f * k.x * uK * .42); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.userData.noHit = true; return o;
}

const bubbleFrag = `varying float vA; varying vec3 vC; void main(){ vec2 p = gl_PointCoord - .5; float d = length(p) * 2.; if (d > 1.) discard; float edge = smoothstep(.55, .95, d) * smoothstep(1., .93, d);
  float hi = smoothstep(.2, .08, length(p - vec2(-.16, -.18))), lo = smoothstep(.34, .2, length(p - vec2(.1, .14))) * .22; float a = .10 + .75 * edge + hi + lo; gl_FragColor = vec4(mix(vC, vec3(1.25), hi), min(1., a) * vA); }`;
/** Rising bubbles. emitters: [x, y, z, radius, riseHeight, count, size] ; one draw call for all */
export function bubbles(emitters, { seed = 3, speed = 1.6 } = {}) {
  const r = rng(seed), P = [], A = [], B = []; for (const [x, y, z, R, h, n, s = 0.12] of emitters) for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R; P.push(x + Math.cos(a) * d, y, z + Math.sin(a) * d); A.push(r(), r(), r(), h); B.push(s * (0.35 + 1.3 * r() ** 2.2)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rnd', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('sz', new THREE.Float32BufferAttribute(B, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: shared.uTime, uPx: motePx, uSp: { value: speed }, uK: { value: 1 } },
    vertexShader: `attribute vec4 rnd; attribute float sz; uniform float uT, uPx, uSp, uK; varying float vA; varying vec3 vC; void main(){ float k = fract(rnd.x + uT * uSp * (.7 + .6 * rnd.y) / rnd.w); vec3 p = position; p.y += k * rnd.w; float sw = .12 + .25 * k;
      p.x += sw * sin(uT * 1.7 + rnd.z * 40. + k * 9.); p.z += sw * cos(uT * 1.4 + rnd.y * 40. + k * 8.); vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; float s = sz * (.6 + .6 * k);
      gl_PointSize = clamp(2. * s * uPx * projectionMatrix[1][1] / -mv.z, 1.5, 190.); vA = uK * smoothstep(0., .04, k) * smoothstep(1., .93, k) * smoothstep(.5, 1.4, -mv.z) * smoothstep(60., 25., -mv.z) * step(p.y, -.02); vC = mix(vec3(.80, 1., 1.05), .82 + .3 * cos(6.283 * (rnd.z + vec3(0., .33, .67))), .45); }`, fragmentShader: bubbleFrag });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; return o;
}
/** Bubble burst along the dive. uS = seconds since the crossing. */
export function diveBurst(at, dir, { n = 420 } = {}) {
  const r = rng(77), P = [], A = [], d = new THREE.Vector3(...dir).normalize(), x = new THREE.Vector3(0, 1, 0).cross(d).normalize(), y = d.clone().cross(x);
  for (let i = 0; i < n; i++) { const l = r() * 17, a = r() * 6.283, q = 0.7 + 3.4 * Math.sqrt(r()) + l * 0.12, v = new THREE.Vector3(...at).addScaledVector(d, l + 1.5).addScaledVector(x, Math.cos(a) * q).addScaledVector(y, Math.sin(a) * q); P.push(...v.toArray()); A.push(r(), r(), r(), l / 17); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rnd', new THREE.Float32BufferAttribute(A, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: -9 }, uPx: motePx },
    vertexShader: `attribute vec4 rnd; uniform float uS, uPx; varying float vA; varying vec3 vC; void main(){ float t = uS - rnd.w * .9 + .15; vec3 p = position; p.y += max(0., t) * (.9 + 1.8 * rnd.x) - .8; p.x += .3 * sin(t * 3. + rnd.y * 30.); p.z += .3 * cos(t * 2.6 + rnd.z * 30.);
      vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = clamp((.05 + .36 * rnd.z * rnd.z * rnd.z) * 2. * uPx * projectionMatrix[1][1] / -mv.z, 1.5, 170.); vA = smoothstep(0., .15, t) * smoothstep(4.2, 1.5, t) * smoothstep(.4, 1.2, -mv.z) * step(p.y, -.02); vC = vec3(.88, 1.02, 1.06); }`, fragmentShader: bubbleFrag });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}
/** Full-screen water line with froth. uL: -1.4 (dry) .. 1.4 (under), uA overall strength */
export function lens() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: shared.uTime, uL: { value: -2 }, uA: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = position.xy * 2.; gl_Position = vec4(position.xy * 2., 0., 1.); }',
    fragmentShader: `varying vec2 v; uniform float uT, uL, uA;
      vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      float froth(vec2 p){ vec2 n = floor(p); float s = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = n + vec2(i, j), o = h2(g); float r = .35 + .4 * o.x; s = max(s, smoothstep(r, r * .25, length(p - g - o))); } return s; }
      void main(){ vec2 q = v * vec2(1.6, 1.); float ln = uL + .10 * sin(q.x * 2.6 + uT * 2.2) + .05 * sin(q.x * 6.1 - uT * 3.); float d = ln - v.y;
      float f = froth(q * 3.2 + vec2(0., -uT * 1.3)) * .6 + froth(q * 7. + vec2(3., -uT * 2.4)) * .4; float below = smoothstep(-.02, .06, d);
      float band = smoothstep(-.03, .03, d) * smoothstep(.75, .0, d - .3 * f); float a = max(band, below * (.62 + .3 * f)) * uA; vec3 c = mix(vec3(.38, .86, .95), vec3(1.), clamp(band * .9 + f * .45 - .1, 0., 1.)); gl_FragColor = vec4(c, clamp(a, 0., 1.)); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); o.frustumCulled = false; o.renderOrder = 50; o.userData.noHit = true; o.visible = false; return o;
}
