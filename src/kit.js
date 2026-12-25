// Modelling kit shared by every world, so that all five read as one toy-like set.
// Look: soft "vinyl toy / clay": rounded forms, vertex-colour gradients, rim light.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Seeded random. const r = rng(7); r() -> 0..1; r.range(a,b); r.pick(arr) */
export function rng(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const f = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(f.range(a, b + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}

/* ---------- noise ---------- */
const hash3 = (x, y, z) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const q = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** Smooth value noise, -1..1 */
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = q(x - xi), v = q(y - yi), w = q(z - zi);
  const g = (a, b, c) => hash3(xi + a, yi + b, zi + c);
  return 2 * lerp(
    lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v),
    lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), w) - 1;
}
export const noise2 = (x, y) => noise3(x, y, 0.5);
export function fbm2(x, y, oct = 4) {
  let a = 0.5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise2(x, y + i * 17.3); n += a; a *= 0.5; x *= 2; y *= 2; }
  return s / n;
}

/* ---------- materials ---------- */
/** Uniforms the engine updates each frame. Use them in your own shaders for time. */
export const shared = { uTime: { value: 0 }, uWind: { value: new THREE.Vector3(1, 0, 0.35) } };

const matCache = new Map();
/**
 * The house material: matte clay with a soft rim light.
 * clay('#ff8855') or, for geometry with baked vertex colours (part/paint/merge): clay().
 * opts: rough=.8, metal=0, rim=.35, rimColor='#fff', sway=0 (world units of wind sway at swayHeight),
 *       swayHeight=2, swaySpeed=1.2, emissive, emissiveIntensity, flat, side, opacity, doubleSide, envIntensity
 * Same arguments return the same cached material (keep it shared: fewer shader switches).
 */
export function clay(color, opts = {}) {
  const key = JSON.stringify([color ?? null, opts]);
  if (matCache.has(key)) return matCache.get(key);
  const o = { rough: 0.8, metal: 0, rim: 0.35, rimColor: '#ffffff', sway: 0, swayHeight: 2, swaySpeed: 1.2, ...opts };
  const m = new THREE.MeshStandardMaterial({
    color: color ?? '#ffffff', vertexColors: color == null || !!o.vertexColors,
    roughness: o.rough, metalness: o.metal, flatShading: !!o.flat,
    side: o.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    transparent: o.opacity != null && o.opacity < 1, opacity: o.opacity ?? 1,
    emissive: o.emissive ?? '#000000', emissiveIntensity: o.emissiveIntensity ?? 1,
  });
  if (o.envIntensity != null) m.envMapIntensity = o.envIntensity;
  const rim = { value: o.rim }, rimColor = { value: new THREE.Color(o.rimColor) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uRim = rim; s.uniforms.uRimColor = rimColor;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRim; uniform vec3 uRimColor;')
      .replace('#include <opaque_fragment>', `
        { float f = 1.0 - saturate(dot(normalize(normal), normalize(vViewPosition)));
          float up = 0.45 + 0.55 * saturate(dot(normal, (viewMatrix * vec4(0.,1.,0.,0.)).xyz) * .5 + .5);
          outgoingLight += (diffuseColor.rgb * .75 + .25 * uRimColor) * uRimColor * pow(f, 3.0) * uRim * up; }
        #include <opaque_fragment>`);
    if (o.sway) {
      s.uniforms.uTime = shared.uTime; s.uniforms.uWind = shared.uWind;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uWind;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { mat4 M = modelMatrix;
            #ifdef USE_INSTANCING
              M = modelMatrix * instanceMatrix;
            #endif
            vec3 o = M[3].xyz; float h = max(0., position.y) / ${o.swayHeight.toFixed(3)};
            float ph = dot(o, vec3(.31,.17,.23));
            float w = sin(uTime * ${o.swaySpeed.toFixed(3)} + ph) + .4 * sin(uTime * ${(o.swaySpeed * 2.3).toFixed(3)} + ph * 2. + position.x);
            vec3 d = (vec4(uWind, 0.) * M).xyz / max(1e-4, dot(M[1].xyz, M[1].xyz));
            transformed += d * w * h * h * ${o.sway.toFixed(4)}; }`);
    }
  };
  m.customProgramCacheKey = () => `clay${o.sway}|${o.swayHeight}|${o.swaySpeed}`;
  m.userData.shared = true;
  matCache.set(key, m);
  return m;
}
/** Glossy toy plastic / candy / wet look. */
export const shiny = (color, opts = {}) => clay(color, { rough: 0.22, rim: 0.5, envIntensity: 1.6, ...opts });
/** Unlit glowing colour; intensity > 1 blooms. */
export function glow(color, intensity = 1.6, opts = {}) {
  const key = 'glow' + JSON.stringify([color, intensity, opts]);
  if (!matCache.has(key)) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), ...opts });
    m.userData.shared = true; matCache.set(key, m);
  }
  return matCache.get(key);
}

/* ---------- geometry ---------- */
const _c = new THREE.Color(), _c2 = new THREE.Color(), _c3 = new THREE.Color();
/**
 * Bake vertex colours. paint(geo, '#base') | paint(geo, '#bottom', '#top') | paint(geo, (x,y,z,nx,ny,nz)=>THREE.Color|'#hex')
 * jitter adds subtle per-area variation so surfaces never look flat.
 */
export function paint(geo, bottom, top, { jitter = 0.04, freq = 1.3 } = {}) {
  const p = geo.attributes.position, n = geo.attributes.normal, col = new Float32Array(p.count * 3);
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox, h = Math.max(1e-6, max.y - min.y);
  const fn = typeof bottom === 'function' ? bottom : null;
  if (!fn) { _c.set(bottom); _c2.set(top ?? bottom); }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (fn) _c3.set(fn(x, y, z, n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0));
    else _c3.copy(_c).lerp(_c2, smooth(0, 1, (y - min.y) / h));
    const j = 1 + jitter * noise3(x * freq + 9, y * freq, z * freq);
    col[i * 3] = _c3.r * j; col[i * 3 + 1] = _c3.g * j; col[i * 3 + 2] = _c3.b * j;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const v3 = (a, d = 0) => a == null ? [d, d, d] : typeof a === 'number' ? [a, a, a] : a.isVector3 ? a.toArray() : a;
export function matrix(p, r, s = 1) {
  return new THREE.Matrix4().compose(_p.set(...v3(p)), _q.setFromEuler(_e.set(...v3(r))), _s.set(...v3(s, 1)));
}
/** One coloured, placed piece of a model: part(geo,{p:[x,y,z], r:[x,y,z], s:1|[x,y,z], c:'#hex'|fn, top:'#hex', jitter}) */
export function part(geo, { p, r, s = 1, c = '#ffffff', top, jitter } = {}) {
  let g = geo.clone();
  if (!g.attributes.color || c !== '#ffffff') paint(g, c, top, { jitter });
  const m = matrix(p, r, s);
  g.applyMatrix4(m);
  if (m.determinant() < 0) { // mirrored: flip winding
    g = g.index ? g.toNonIndexed() : g;
    for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) {
      const x = a.array[(i + 1) * a.itemSize + k]; a.array[(i + 1) * a.itemSize + k] = a.array[(i + 2) * a.itemSize + k]; a.array[(i + 2) * a.itemSize + k] = x;
    }
  }
  return g;
}
/** Merge parts into ONE geometry (one draw call). Render with clay(). */
export function merge(parts) {
  const list = parts.flat(9).filter(Boolean).map((g) => {
    const o = g.index ? g.toNonIndexed() : g.clone();
    if (!o.attributes.color) paint(o, '#ffffff');
    for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(k)) o.deleteAttribute(k);
    o.morphAttributes = {};
    return o;
  });
  return mergeVertices(mergeGeometries(list, false), 1e-4);
}
/** merge + mesh with shadows. model([part(...), part(...)]) */
export const model = (parts, mat = clay()) => mesh(merge(parts), mat);
export function mesh(geo, mat, { p, r, s, cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  if (p) m.position.set(...v3(p)); if (r) m.rotation.set(...v3(r)); if (s != null) m.scale.set(...v3(s, 1));
  return m;
}
/** Lumpy organic ball: foliage, rocks, clouds, bodies. */
export function blob(r = 1, { detail = 4, lumps = 0.15, freq = 1.6, seed = 0, squash = 1 } = {}) {
  let g = new THREE.IcosahedronGeometry(r, detail);
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    _p.fromBufferAttribute(p, i).divideScalar(r);
    const k = 1 + lumps * noise3(_p.x * freq + seed * 13.7, _p.y * freq + seed, _p.z * freq - seed * 3.1);
    p.setXYZ(i, _p.x * r * k, _p.y * r * k * squash, _p.z * r * k);
  }
  g.computeVertexNormals();
  return g;
}
export const ball = (r = 1, seg = 24) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));
/** Rounded box, centred. */
export const rbox = (w, h, d, r = 0.1, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const capsule = (r, len, seg = 16) => new THREE.CapsuleGeometry(r, len, 8, seg);
export const cyl = (rTop, rBot, h, seg = 20) => new THREE.CylinderGeometry(rTop, rBot, h, seg);
/** Surface of revolution through a smooth curve. profile: [[radius,y],...] bottom to top. */
export function lathe(profile, { seg = 28, steps = 28, sharp = false } = {}) {
  let pts = profile.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y));
  if (!sharp) pts = new THREE.SplineCurve(pts).getPoints(steps).map((v) => (v.x = Math.max(0, v.x), v));
  return new THREE.LatheGeometry(pts, seg);
}
/** Tapered smooth tube with round ends: trunks, tails, tentacles, horns. radius: number | (t 0..1)=>number */
export function tube(points, radius = 0.1, { seg = 32, sides = 12 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...v3(p))), false, 'centripetal');
  const rf = typeof radius === 'function' ? radius : () => radius;
  const fr = curve.computeFrenetFrames(seg, false), pos = [], idx = [];
  const ring = (c, i, r) => { for (let j = 0; j < sides; j++) { const a = j / sides * TAU; pos.push(
    c.x + r * (Math.cos(a) * fr.normals[i].x + Math.sin(a) * fr.binormals[i].x),
    c.y + r * (Math.cos(a) * fr.normals[i].y + Math.sin(a) * fr.binormals[i].y),
    c.z + r * (Math.cos(a) * fr.normals[i].z + Math.sin(a) * fr.binormals[i].z)); } };
  let rings = 0;
  const cap = (i, sgn) => { const c = curve.getPointAt(i / seg), T = fr.tangents[i], R = rf(i / seg);
    const a = [0, 0.35, 0.7, 0.92]; for (const k of sgn < 0 ? a.slice().reverse() : a.slice(1)) { const e = Math.sqrt(1 - k * k);
      const at = c.clone().addScaledVector(T, sgn * R * k); if (sgn < 0 && k === 0) continue; ring(at, i, R * e); rings++; } };
  cap(0, -1);
  for (let i = 0; i <= seg; i++) { ring(curve.getPointAt(i / seg), i, rf(i / seg)); rings++; }
  cap(seg, 1);
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides; idx.push(a, b, c, b, d, c); }
  const s0 = pos.length / 3; const c0 = curve.getPointAt(0).addScaledVector(fr.tangents[0], -rf(0)), c1 = curve.getPointAt(1).addScaledVector(fr.tangents[seg], rf(1));
  pos.push(c0.x, c0.y, c0.z, c1.x, c1.y, c1.z);
  for (let j = 0; j < sides; j++) { idx.push(s0, (j + 1) % sides, j); const o = (rings - 1) * sides; idx.push(s0 + 1, o + j, o + (j + 1) % sides); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** Puffy extrusion of a 2D outline ([[x,y],...] closed, smoothed): leaves, petals, stars, fins, wings, signs. Lies in XY, thickness on Z. */
export function puffy(outline, { depth = 0.08, bevel = 0.05, round = true, bevelSegments = 3, curveSegments = 40 } = {}) {
  let pts = outline.map(([x, y]) => new THREE.Vector2(x, y));
  if (round) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, 0)), true, 'centripetal'); pts = c.getPoints(curveSegments).slice(0, -1).map((p) => new THREE.Vector2(p.x, p.y)); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments, steps: 1 });
  g.translate(0, 0, -depth / 2); g.deleteAttribute('uv');
  return g;
}
/** Bend/warp any geometry: deform(geo, (v)=>{ v.y += ... }) then normals are rebuilt. */
export function deform(geo, fn) {
  let g = geo; for (const k of ['uv', 'normal']) if (g.attributes[k]) g.deleteAttribute(k);
  g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { _p.fromBufferAttribute(p, i); fn(_p); p.setXYZ(i, _p.x, _p.y, _p.z); }
  g.computeVertexNormals(); return g;
}
/** Ground patch. height(x,z)->y, color(x,z,y,slope 0..1)->'#hex'|Color. Returns a mesh with .heightAt. */
export function terrain({ w = 120, d = 120, seg = 160, segD, cx = 0, cz = 0, height, color, mat = clay(null, { rim: 0.12, rough: 0.95 }) }) {
  const g = new THREE.PlaneGeometry(w, d, seg, segD ?? Math.round(seg * d / w)).rotateX(-Math.PI / 2).translate(cx, 0, cz);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  g.deleteAttribute('uv'); g.computeVertexNormals();
  paint(g, (x, y, z, nx, ny) => color(x, z, y, 1 - ny), null, { jitter: 0.07, freq: 0.35 });
  const m = mesh(g, mat, { cast: false }); m.heightAt = height; return m;
}
/** One draw call for many copies. list: [{p, r, s, c}] (c tints the baked colours). */
export function instances(geo, mat, list, { cast = true, receive = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((o, i) => { im.setMatrixAt(i, matrix(o.p, o.r, o.s ?? 1)); if (o.c) im.setColorAt(i, _c.set(o.c)); });
  im.castShadow = cast; im.receiveShadow = receive; im.computeBoundingSphere();
  return im;
}
/** Poisson-ish scatter. pick() -> [x,z] | null ; keeps `gap` between points. */
export function scatter(count, gap, pick, tries = 12) {
  const out = [], cell = new Map(), k = (x, z) => Math.floor(x / gap) + ',' + Math.floor(z / gap);
  for (let i = 0; i < count * tries && out.length < count; i++) {
    const pt = pick(); if (!pt) continue;
    const [x, z] = pt; let ok = true;
    for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) for (const o of cell.get(k(x + a * gap, z + b * gap)) ?? []) if ((o[0] - x) ** 2 + (o[1] - z) ** 2 < gap * gap) { ok = false; break; }
    if (!ok) continue; out.push(pt); const kk = k(x, z); cell.has(kk) ? cell.get(kk).push(pt) : cell.set(kk, [pt]);
  }
  return out;
}

/* ---------- characters ---------- */
/**
 * Friendly eyes that blink; faces +Z. eyes({r:.12, gap:.3, iris:'#4a2b18'})
 * Returns a Group; call group.blink(t) in update. style 'big' (white+iris) or 'bead' (glossy dark dots).
 */
export function eyes({ r = 0.12, gap = 0.3, iris = '#3b2314', style = 'big', seed = 0, turn = 0.25, lookX = 0, lookY = 0 } = {}) {
  const g = new THREE.Group(), lids = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    const parts = style === 'big'
      ? [part(ball(r, 20), { s: [0.92, 1.08, 0.55], c: '#ffffff' }),
         part(ball(r * 0.66, 18), { p: [r * (-s * 0.12 + lookX), r * lookY, r * 0.3], s: [1, 1.12, 0.5], c: iris }),
         part(ball(r * 0.4, 14), { p: [r * (-s * 0.12 + lookX), r * lookY, r * 0.47], s: [1, 1.15, 0.5], c: '#0d0a12' })]
      : [part(ball(r, 20), { s: [0.9, 1.15, 0.6], c: '#17101c' })];
    const z = style === 'big' ? 0.63 : 0.5;
    parts.push(part(ball(r * 0.2, 10), { p: [r * 0.22 + r * lookX, r * 0.34 + r * lookY, r * z], c: '#ffffff' }), part(ball(r * 0.1, 8), { p: [-r * 0.2 + r * lookX, -r * 0.22 + r * lookY, r * z], c: '#ffffff' }));
    e.add(mesh(merge(parts), shiny(null, { rim: 0 }), { cast: false, receive: false }));
    e.position.x = s * gap / 2; e.rotation.y = s * turn; g.add(e); lids.push(e);
  }
  g.blink = (t) => { const c = (t + seed * 1.7) % (3.1 + (seed % 3) * 0.7); const k = c < 0.16 ? Math.abs(c - 0.08) / 0.08 : 1; for (const e of lids) e.scale.y = Math.max(0.08, k); };
  return g;
}
/**
 * Tap reaction for anything. const a = reaction(obj,{kind:'hop'|'spin'|'wiggle'|'squash'|'flip', height:1});
 * a.trigger(); a.update(t) every frame. It animates an inserted inner group, so your own animation on obj is safe.
 */
export function reaction(obj, { kind = 'hop', height = 1, time = 0.9 } = {}) {
  const inner = new THREE.Group(); while (obj.children.length) inner.add(obj.children[0]); obj.add(inner);
  let t0 = -99, now = 0;
  return {
    inner, trigger() { if (now - t0 > time * 0.7) t0 = now; }, get active() { return now - t0 < time; },
    update(t) {
      now = t; const k = (t - t0) / time; inner.position.y = 0; inner.rotation.set(0, 0, 0); inner.scale.setScalar(1);
      if (k < 0 || k >= 1) return;
      const arc = Math.sin(Math.min(1, k / 0.8) * Math.PI), sq = Math.sin(k * Math.PI * 4) * (1 - k) * 0.22;
      if (kind === 'hop' || kind === 'flip' || kind === 'spin') inner.position.y = arc * height;
      if (kind === 'spin') inner.rotation.y = smooth(0, 1, k) * TAU;
      if (kind === 'flip') inner.rotation.x = -smooth(0, 1, k) * TAU;
      if (kind === 'wiggle') inner.rotation.z = Math.sin(k * Math.PI * 6) * (1 - k) * 0.3;
      inner.scale.set(1 + sq, 1 - sq, 1 + sq);
    },
  };
}

/* ---------- atmosphere ---------- */
/** Drifting, twinkling particles (pollen, fireflies, snow, bubbles, plankton). box:[w,h,d], vel:[x,y,z] units/s */
export function motes({ count = 300, box = [40, 12, 40], p = [0, 6, 0], color = '#fff6c8', color2, size = 0.12, vel = [0.15, 0.1, 0], wobble = 0.6, twinkle = 0.7, intensity = 1.4, seed = 1, additive = true, ring = false } = {}) {
  const r = rng(seed), pos = [], rnd = [], col = [], a = new THREE.Color(color), b = new THREE.Color(color2 ?? color);
  for (let i = 0; i < count; i++) { pos.push(r() * box[0], r() * box[1], r() * box[2]); rnd.push(r(), r(), r()); const c = a.clone().lerp(b, r()); col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('rnd', new THREE.Float32BufferAttribute(rnd, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, vertexColors: true,
    uniforms: { uTime: shared.uTime, uBox: { value: new THREE.Vector3(...box) }, uVel: { value: new THREE.Vector3(...vel) }, uSize: { value: size }, uK: { value: new THREE.Vector4(wobble, twinkle, intensity, ring ? 1 : 0) }, uPx: motePx },
    vertexShader: `attribute vec3 rnd; uniform float uTime, uSize, uPx; uniform vec3 uBox, uVel; uniform vec4 uK; varying vec3 vC; varying float vA;
      void main(){ vec3 q = position + uVel * uTime * (.6 + .8 * rnd.x) + uK.x * vec3(sin(uTime*.7+rnd.y*40.), sin(uTime*.9+rnd.z*40.)*.6, cos(uTime*.6+rnd.x*40.));
        q = mod(q, uBox) - .5 * uBox; vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = min(64., uSize * (.5 + rnd.y) * uPx * projectionMatrix[1][1] / -mv.z);
        vA = mix(1., .5 + .5 * sin(uTime * (1. + 2. * rnd.z) + rnd.x * 50.), uK.y) * smoothstep(.3, 1.5, -mv.z);
        vec3 e = abs(q) / (.5 * uBox); vA *= smoothstep(1., .8, max(e.x, max(e.y, e.z))); vC = color * uK.z; }`,
    fragmentShader: `uniform vec4 uK; varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.;
        float a = uK.w > .5 ? smoothstep(1., .9, d) * (.25 + .75 * smoothstep(.55, .95, d)) + .8 * smoothstep(.28, .1, length(gl_PointCoord - vec2(.35, .32))) : smoothstep(1., .1, d);
        gl_FragColor = vec4(vC, a * vA); if (gl_FragColor.a < .01) discard; }`,
  });
  const pts = new THREE.Points(g, m); pts.position.set(...p); pts.frustumCulled = false; return pts;
}
export const motePx = { value: 800 }; // half drawing-buffer height, set by the engine

/** Soft toy cloud geometry (merged puffs), about `w` wide. Render with clay('#fff',{rim:.6}) or part it. */
export function cloudGeo(w = 6, seed = 1, puffs = 7) {
  const r = rng(seed), list = [];
  for (let i = 0; i < puffs; i++) {
    const u = puffs === 1 ? 0 : i / (puffs - 1) * 2 - 1, s = w * (0.13 + 0.15 * (1 - u * u)) * r.range(0.85, 1.15);
    list.push(part(blob(s, { detail: 3, lumps: 0.08, seed: seed + i }), { p: [u * w * 0.38, s * 0.62 + r.range(-0.1, 0.1) * s, r.range(-0.1, 0.1) * w], c: '#dfe9fb', top: '#ffffff', jitter: 0 }));
  }
  return paintedCloud(list);
}
function paintedCloud(list) {
  const g = merge(list), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.3);
  g.computeVertexNormals(); return g;
}

/** Stylised animated water (fogged). water({w,d,shallow,deep,foam,opacity,scale,shore:(x,z)=>depth>=0}) */
export function water({ w = 40, d = 40, seg = 80, shallow = '#5fe0e0', deep = '#1d8fd0', foam = '#ffffff', opacity = 0.88, scale = 1, amp = 0.06, shore, cx = 0, cz = 0, y = 0 } = {}) {
  const g = new THREE.PlaneGeometry(w, d, seg, Math.round(seg * d / w)).rotateX(-Math.PI / 2).translate(cx, 0, cz);
  const p = g.attributes.position, dep = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) dep[i] = shore ? shore(p.getX(i), p.getZ(i)) : 5;
  g.setAttribute('depthW', new THREE.BufferAttribute(dep, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uA: { value: new THREE.Color(shallow) }, uB: { value: new THREE.Color(deep) }, uF: { value: new THREE.Color(foam) }, uS: { value: new THREE.Vector3(scale, amp, opacity) } }]),
    vertexShader: `attribute float depthW; varying float vD; varying vec3 vW; uniform float uTime; uniform vec3 uS;
      #include <fog_pars_vertex>
      void main(){ vec3 q = position; vec4 w = modelMatrix * vec4(q,1.); w.y += uS.y * (sin(w.x*.9*uS.x+uTime*1.3)+sin(w.z*1.1*uS.x+uTime*1.1+w.x*.4)); vW = w.xyz; vD = depthW;
        vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying float vD; varying vec3 vW; uniform vec3 uA, uB, uF, uS; uniform float uTime;
      #include <common>
      #include <fog_pars_fragment>
      vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
      float cell(vec2 x){ vec2 n=floor(x), f=fract(x); float a=8., b=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec2 o=.5+.45*sin(uTime*.8+6.283*h2(n+g)); vec2 r=g+o-f; float d=dot(r,r); if(d<a){b=a;a=d;} else if(d<b) b=d; } return sqrt(b)-sqrt(a); }
      void main(){ vec2 u = vW.xz * .7 * uS.x + .15*sin(vW.zx*.8+uTime*.5); float c = cell(u);
        float line = smoothstep(.09,.02,c); float k = smoothstep(0., 3.5, vD); vec3 col = mix(uA, uB, k);
        col = mix(col, uF, line * mix(.55,.22,k)); float s = vD + .12*sin(uTime*1.4+vW.x*1.7+vW.z*1.3); col = mix(col, uF, smoothstep(.34,.24,s)*.9);
        vec3 V = normalize(cameraPosition - vW); float fr = pow(1.-saturate(V.y),4.); col = mix(col, uF, fr*.35);
        gl_FragColor = vec4(col, mix(uS.z, 1., max(line*.5, fr)));
        #include <fog_fragment>
      }`,
  });
  m.uniforms.uTime = shared.uTime;
  const o = new THREE.Mesh(g, m); o.position.y = y; o.receiveShadow = false; return o;
}
