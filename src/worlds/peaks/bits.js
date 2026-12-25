// Small building helpers for Candy Peaks: fast merging, crisp candy stripes, swept shapes,
// batches of moving parts (one draw call each) and per-vertex lamp light.
import * as THREE from 'three';
import { TAU, clamp, smooth, clay, shiny, part, ball, motePx, shared, mesh, noise3 } from '../../kit.js';

export const P = { cream: '#fff3ea', lilac: '#cdb4f3', straw: '#ff86ab', strawD: '#e8507f', mint: '#8ff0d0', mintD: '#3fbfa6', blue: '#8e97ff', blueD: '#5a55d6', choc: '#5b2a1a', chocL: '#8a4a2c', ginger: '#b5652f', gingerL: '#e6a05c', red: '#ff3f62', yel: '#ffd04f', peach: '#ffb58a', white: '#fffaf6', orange: '#ff9a3d', dark: '#2a1a2e' };

/** Concatenate parts without vertex welding (much faster than kit.merge). */
export function fuse(...parts) {
  const L = parts.flat(9).filter(Boolean); let nv = 0, ni = 0;
  for (const g of L) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3).fill(1), idx = new Uint32Array(ni); let v = 0, k = 0;
  for (const g of L) {
    const a = g.attributes; pos.set(a.position.array, v * 3); nor.set(a.normal.array, v * 3); if (a.color) col.set(a.color.array, v * 3);
    if (g.index) { const s = g.index.array; for (let i = 0; i < s.length; i++) idx[k++] = s[i] + v; } else for (let i = 0; i < a.position.count; i++) idx[k++] = v + i;
    v += a.position.count;
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setIndex(new THREE.BufferAttribute(idx, 1));
  return o;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const cols = (list) => list.map((c) => new THREE.Color(c));
/** Grid of vertices whose columns each own a colour, so candy stripes stay razor sharp. at(i,j,out) fills a position. */
function striped(rows, colors, at, closedN = true) {
  const n = colors.length, C = cols(colors), pos = [], nor = [], col = [], idx = [], o = new THREE.Vector3(), g = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= n; j++) { at(i, j, o); g.push(o.x, o.y, o.z); }
  const w = n + 1, G = (i, j, out) => out.fromArray(g, (i * w + j) * 3), N = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= n; j++) {
    const jl = j === 0 ? (closedN ? n - 1 : 0) : j - 1, jr = j === n ? (closedN ? 1 : n) : j + 1;
    G(Math.min(rows, i + 1), j, _a).sub(G(Math.max(0, i - 1), j, _b)); _t.copy(_a); G(i, jr, _a).sub(G(i, jl, _b)); _n.crossVectors(_a, _t).normalize(); N.push(_n.x, _n.y, _n.z);
  }
  for (let j = 0; j < n; j++) { const b = pos.length / 3; for (let i = 0; i <= rows; i++) for (const q of [j, j + 1]) { const s = (i * w + q) * 3; pos.push(g[s], g[s + 1], g[s + 2]); nor.push(N[s], N[s + 1], N[s + 2]); col.push(C[j].r, C[j].g, C[j].b); }
    for (let i = 0; i < rows; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const o2 = new THREE.BufferGeometry(); o2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o2.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o2.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o2.setIndex(idx); return o2;
}
export const RW = ['#ff3f62', '#ff3f62', '#ff3f62', '#fff6f0', '#fff6f0', '#fff6f0', '#ff3f62', '#ff3f62', '#ff3f62', '#fff6f0', '#fff6f0', '#fff6f0'];
export const stripes = (...c) => Array.from({ length: 12 }, (_, i) => c[Math.floor(i / 12 * c.length * (c.length > 2 ? 1 : 2)) % c.length]);
/** Candy-cane tube along points with helical stripes. */
export function candyTube(points, r = 0.12, { colors = RW, twist = 1.6, seg = 24 } = {}) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), f = c.computeFrenetFrames(seg, false), L = c.getLength(), n = colors.length, q = new THREE.Vector3();
  return striped(seg + 4, colors, (i, j, o) => { // two extra rows at each end round the tips
    const k = clamp(i - 2, 0, seg), e = i < 2 ? [0.02, 0.75][i] : i > seg + 2 ? [0.75, 0.02][i - seg - 3] : 1, off = i < 2 ? -[1, 0.66][i] : i > seg + 2 ? [0.66, 1][i - seg - 3] : 0;
    const a = j / n * TAU + k / seg * L * twist; c.getPointAt(k / seg, q);
    o.copy(q).addScaledVector(f.normals[k], Math.cos(a) * r * e).addScaledVector(f.binormals[k], Math.sin(a) * r * e).addScaledVector(f.tangents[k], off * r);
  });
}
/** Swirly lollipop / peppermint disc facing +Z. */
export function swirl(r, th, colors = RW, twist = 2.2, rows = 14) {
  if (r > 0.5) colors = Array.from({ length: 24 }, (_, i) => colors[(i * 2) % 12]);
  const n = colors.length;
  return striped(rows, colors, (i, j, o) => { const ph = Math.PI * (1 - i / rows), s = Math.pow(Math.sin(ph), 0.7), a = j / n * TAU + twist * s; const c = Math.cos(ph); o.set(Math.cos(a) * s * r, Math.sin(a) * s * r, Math.sign(c) * Math.pow(Math.abs(c), 0.8) * th); });
}
/** Surface of revolution with striped columns. prof: [[r,y]...] bottom to top */
export const stripedLathe = (prof, colors, twist = 0, rows = 18) => { const c = new THREE.SplineCurve(prof.map(([x, y]) => new THREE.Vector2(x, y))), n = colors.length, v = new THREE.Vector2(); return striped(rows, colors, (i, j, o) => { c.getPoint(i / rows, v); const a = -j / n * TAU + twist * i / rows; o.set(Math.cos(a) * Math.max(0, v.x), v.y, Math.sin(a) * Math.max(0, v.x)); }); };

/** Sweep a 2D profile ([[x,y],...], x = right, y = up) along a curve, keeping it upright. color(u, k, x, y) */
export function sweep(curve, profile, seg, color, { closed = false } = {}) {
  const pos = [], col = [], idx = [], n = profile.length, c = new THREE.Color(), p = new THREE.Vector3(), t = new THREE.Vector3(), r = new THREE.Vector3(), u2 = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const u = i / seg; curve.getPointAt(u, p); curve.getTangentAt(u, t); r.crossVectors(t, UP).normalize(); u2.crossVectors(r, t).normalize();
    profile.forEach(([x, y], k) => { pos.push(p.x + r.x * x + u2.x * y, p.y + r.y * x + u2.y * y, p.z + r.z * x + u2.z * y); c.set(color(u, k, x, y)); col.push(c.r, c.g, c.b); }); }
  const m = closed ? n : n - 1; for (let i = 0; i < seg; i++) for (let k = 0; k < m; k++) { const a = i * n + k, b = i * n + (k + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const curve = (pts, closed = false) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');

/* ---------- light from lamps, computed per vertex: glowing pools without real lights ---------- */
const NL = 26; const _lc = new THREE.Color();
export const lamps = { pos: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -999, 0, 1)) }, col: { value: Array.from({ length: NL }, () => new THREE.Vector3()) }, list: [],
  reset() { this.list.length = 0; for (let i = 0; i < NL; i++) { this.pos.value[i].set(0, -999, 0, 1); this.col.value[i].set(0, 0, 0); } },
  add(p, color, range, group, power = 1) { const i = this.list.length; if (i >= NL) return; this.pos.value[i].set(p[0], p[1], p[2], range); _lc.set(color); this.list.push({ c: new THREE.Vector3(_lc.r, _lc.g, _lc.b).multiplyScalar(power), group, p }); },
  set(i, k) { this.col.value[i].copy(this.list[i].c).multiplyScalar(k); } };
/** Wrap a kit material so that it also receives lamp light. extra(shader) can patch further. */
export function lampLit(base, extra, tag = '') {
  const m = new THREE.MeshStandardMaterial(); m.copy(base); m.userData = {};
  m.onBeforeCompile = (s) => {
    base.onBeforeCompile(s); s.uniforms.uLP = lamps.pos; s.uniforms.uLC = lamps.col;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n uniform vec4 uLP[${NL}]; uniform vec3 uLC[${NL}]; varying vec3 vLamp; varying vec3 vWp;`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        { vec4 wq = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            wq = instanceMatrix * wq;
          #endif
          wq = modelMatrix * wq; vWp = wq.xyz; vec3 wn = inverseTransformDirection(normalize(transformedNormal), viewMatrix); vLamp = vec3(0.);
          for (int i = 0; i < ${NL}; i++) { vec3 L = uLP[i].xyz - wq.xyz; float d = length(L), f = max(0., 1. - d / uLP[i].w); vLamp += uLC[i] * f * f * (.35 + .65 * max(0., dot(wn, L / max(d, .01)))); } }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vLamp; varying vec3 vWp;')
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vLamp;\n#include <opaque_fragment>');
    extra?.(s);
  };
  m.customProgramCacheKey = () => base.customProgramCacheKey() + 'lamp' + tag; return m;
}

/** Things that glow when the evening lights come on. uOn = radius of the "switch on" wave around c. */
export const lightsOn = { uOn: { value: 0 }, uC: { value: new THREE.Vector3(0, 0, -108) }, uBase: { value: 0.45 } };
export function litMaterial(boost = 2.1) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, lightsOn);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying float vOn; uniform float uOn, uBase; uniform vec3 uC;').replace('#include <fog_vertex>', `#include <fog_vertex>
      { vec4 wq = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wq = instanceMatrix * wq;
        #endif
        wq = modelMatrix * wq; float d = distance(wq.xz, uC.xz); vOn = max(step(-70., wq.z) * uBase, smoothstep(d, d + 2.5, uOn)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying float vOn;').replace('#include <opaque_fragment>', `outgoingLight = mix(diffuseColor.rgb * vec3(.42,.36,.5), diffuseColor.rgb * ${boost.toFixed(2)}, vOn);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'lit' + boost; return m;
}
/** Soft round glows. list: {p,c,s,g} g: 0 = always, 1 = village wave, 2 = cave */
export function halos(list) {
  const g = new THREE.BufferGeometry(), c = new THREE.Color(), pos = [], col = [], sz = [];
  for (const h of list) { pos.push(...h.p); c.set(h.c); col.push(c.r, c.g, c.b); sz.push(h.s, h.g ?? 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('sz', new THREE.Float32BufferAttribute(sz, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { uPx: motePx, uTime: shared.uTime, ...lightsOn },
    vertexShader: `attribute vec2 sz; uniform float uPx, uOn, uTime, uBase; uniform vec3 uC; varying vec3 vC; void main(){ vec4 w = modelMatrix * vec4(position, 1.); float d = distance(w.xz, uC.xz);
      float on = sz.y < .5 ? uBase : sz.y < 1.5 ? smoothstep(d, d + 2.5, uOn) : 1.; vC = color * on * (.85 + .15 * sin(uTime * 2.3 + w.x * 3. + w.z));
      vec4 mv = viewMatrix * w; float z = -mv.z; mv.z += sz.x * .4; gl_Position = projectionMatrix * mv; gl_PointSize = min(260., sz.x * uPx * projectionMatrix[1][1] / max(.1, z)); vC *= smoothstep(1.2, 4., z) * exp(-z * .006); }`,
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = max(0., 1. - d); a = a * a * (.35 + .65 * a); gl_FragColor = vec4(vC * a, 1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; return o;
}

/* ---------- batches: many moving parts, one draw call ---------- */
const _s = new THREE.Sphere(), _w = new THREE.Vector3(), _f = new THREE.Vector3();
export class Batches {
  constructor() { this.m = new Map(); }
  define(name, geo, mat, { cast = true, receive = true, far = 150 } = {}) { this.m.set(name, { geo, mat, cast, receive, far, items: [] }); }
  /** attach a copy of part `name` to an Object3D (or a new one placed under parent) */
  put(name, parent, { p, r, s, c } = {}) {
    const o = new THREE.Object3D(); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s != null) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
    parent.add(o); this.m.get(name).items.push({ o, c: c ? new THREE.Color(c) : null }); return o;
  }
  build(scene) {
    const W = new THREE.Color(1, 1, 1);
    for (const [name, b] of this.m) { if (!b.items.length) continue; const im = b.im = new THREE.InstancedMesh(b.geo, b.mat, b.items.length); im.name = name; im.castShadow = b.cast; im.receiveShadow = b.receive; im.frustumCulled = false;
      im.userData.ns = 0; if (b.cast) { im.onBeforeShadow = forShadow; im.onBeforeRender = forView; } b.tint = b.items.some((i) => i.c); if (b.tint) b.items.forEach((it, i) => im.setColorAt(i, it.c ?? W)); im.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); scene.add(im); b.W = W; }
  }
  /** copy world matrices of everything near the camera; the rest is not drawn at all. Shadow casters come first, so the shadow pass can stop early. */
  flush(cam) {
    cam.getWorldDirection(_f);
    for (const b of this.m.values()) { if (!b.im) continue; let n = 0; const M = b.im.instanceMatrix.array;
      for (let pass = b.cast ? 0 : 1; pass < 2; pass++) { for (const it of b.items) { const e = it.o.matrixWorld.elements; _w.set(e[12] - cam.position.x, e[13] - cam.position.y, e[14] - cam.position.z); const d = _w.dot(_f), l = _w.lengthSq(); if (d < -6 || l > b.far * b.far || (d < 0.6 * Math.sqrt(l) - 9) || e[0] * e[0] + e[1] * e[1] + e[2] * e[2] < 1e-6) continue;
        if (b.cast && (l < SHADOW2) !== (pass === 0)) continue;
        for (let k = 0; k < 16; k++) M[n * 16 + k] = e[k]; if (b.tint) b.im.setColorAt(n, it.c ?? b.W); n++; } if (pass === 0) b.im.userData.ns = n; }
      b.im.userData.n = n; b.im.count = n; b.im.visible = n > 0; b.im.instanceMatrix.needsUpdate = true; if (b.tint) b.im.instanceColor.needsUpdate = true; }
  }
}
const SHADOW2 = 38 * 38;
function forShadow() { this.count = this.userData.ns; } function forView() { this.count = this.userData.n; }
/** Merge vertices that share a grid cell: a light stand-in that only throws the shadow of a detailed model. */
export function decimate(geo, cell) {
  const p = geo.attributes.position, c = geo.attributes.color, n = geo.attributes.normal, map = new Map(), id = new Uint32Array(p.count), P2 = [], C2 = [], N2 = [], W2 = [];
  for (let i = 0; i < p.count; i++) { const k = (Math.round(p.getX(i) / cell) + 4096) * 67108864 + (Math.round(p.getY(i) / cell) + 4096) * 8192 + Math.round(p.getZ(i) / cell) + 4096; let q = map.get(k); if (q === undefined) { q = W2.length; map.set(k, q); W2.push(0); P2.push(0, 0, 0); C2.push(0, 0, 0); N2.push(0, 0, 0); } id[i] = q; W2[q]++; for (let d = 0; d < 3; d++) { P2[q * 3 + d] += p.array[i * 3 + d]; C2[q * 3 + d] += c ? c.array[i * 3 + d] : 1; N2[q * 3 + d] += n.array[i * 3 + d]; } }
  for (let q = 0; q < W2.length; q++) { const l = Math.hypot(N2[q * 3], N2[q * 3 + 1], N2[q * 3 + 2]) || 1; for (let d = 0; d < 3; d++) { P2[q * 3 + d] /= W2[q]; C2[q * 3 + d] /= W2[q]; N2[q * 3 + d] /= l; } }
  const ix = geo.index?.array ?? Uint32Array.from({ length: p.count }, (_, i) => i), out = [], seen = new Set(); for (let i = 0; i < ix.length; i += 3) { const a = id[ix[i]], b = id[ix[i + 1]], d = id[ix[i + 2]]; if (a === b || b === d || a === d) continue; const s = [a, b, d].sort((x, y) => x - y), k = s[0] * 1e10 + s[1] * 1e5 + s[2]; if (seen.has(k)) continue; seen.add(k); out.push(a, b, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C2, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); g.setIndex(out); return g;
}
/** mesh whose shadow is cast by a decimated twin (the twin is drawn only in the shadow pass) */
export function shadowed(geo, mat, cell, o = {}) {
  const m = mesh(geo, mat, { ...o, cast: false }), s = new THREE.InstancedMesh(decimate(geo, cell), mat, 1); s.setMatrixAt(0, new THREE.Matrix4()); s.castShadow = true; s.userData = { noHit: true, ns: 1, n: 0 }; s.onBeforeShadow = forShadow; s.onBeforeRender = forView; m.add(s); return m;
}
/** Chamfered box, 44 triangles, shaded so that its edges look rounded. */
export function cbox(w, h, d, r = 0.05) {
  r = Math.min(r, w * 0.45, h * 0.45, d * 0.45); const X = w / 2, Y = h / 2, Z = d / 2, pos = [], nor = [], idx = [], V = {}; const S = [-1, 1];
  for (const x of S) for (const y of S) for (const z of S) for (let a = 0; a < 3; a++) { V[`${x}${y}${z}${a}`] = pos.length / 3; pos.push(x * (a === 0 ? X : X - r), y * (a === 1 ? Y : Y - r), z * (a === 2 ? Z : Z - r)); nor.push(a === 0 ? x : 0, a === 1 ? y : 0, a === 2 ? z : 0); }
  const v = (c, a) => V[`${c[0]}${c[1]}${c[2]}${a}`], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), tri = (a, b, c) => { A.fromArray(pos, a * 3); B.fromArray(pos, b * 3); C.fromArray(pos, c * 3); const cx = A.x + B.x + C.x, cy = A.y + B.y + C.y, cz = A.z + B.z + C.z; B.sub(A); C.sub(A); B.cross(C); (B.x * cx + B.y * cy + B.z * cz) > 0 ? idx.push(a, b, c) : idx.push(a, c, b); }, quad = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); };
  for (let a = 0; a < 3; a++) for (const s of S) { const mk = (p, q) => { const c = [0, 0, 0]; c[a] = s; c[(a + 1) % 3] = p; c[(a + 2) % 3] = q; return c; }; quad(v(mk(-1, -1), a), v(mk(1, -1), a), v(mk(1, 1), a), v(mk(-1, 1), a)); }
  for (let a = 0; a < 3; a++) for (const p of S) for (const q of S) { const b2 = (a + 1) % 3, c2 = (a + 2) % 3, mk = (s) => { const c = [0, 0, 0]; c[a] = s; c[b2] = p; c[c2] = q; return c; }; quad(v(mk(-1), b2), v(mk(1), b2), v(mk(1), c2), v(mk(-1), c2)); }
  for (const x of S) for (const y of S) for (const z of S) tri(v([x, y, z], 0), v([x, y, z], 1), v([x, y, z], 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
/** One friendly eye, radius 1, looking along +Z. */
export function eyeGeo(iris = '#3a2114') {
  return fuse(part(ball(1, 12), { s: [0.94, 1.1, 0.5], c: '#ffffff', jitter: 0 }), part(ball(0.74, 10), { p: [0, 0, 0.24], s: [1, 1.12, 0.46], c: iris, jitter: 0 }), part(ball(0.52, 8), { p: [0, 0.02, 0.4], s: [1, 1.12, 0.46], c: '#120a14', jitter: 0 }),
    part(ball(0.22, 7), { p: [0.24, 0.34, 0.58], c: '#ffffff', jitter: 0 }), part(ball(0.11, 5), { p: [-0.2, -0.26, 0.6], c: '#ffffff', jitter: 0 }));
}
export const blink = (t, seed) => { const c = (t + seed * 1.37) % (3 + (seed % 4) * 0.6); return c < 0.18 ? Math.max(0.08, Math.abs(c - 0.09) / 0.09) : 1; };
