// Forest toolkit: geometry with a baked "lit" attribute (self glow + fake local lights), one material that shows it,
// and a light wave that switches the cathedral clearing on. Everything static ends up in very few draw calls.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { clay, matrix, noise3, smooth, shared, lerp, TAU } from '../../kit.js';

export const GATE = [-50, -56]; // z where the clearing (dark until the wave) begins
export const wave = { value: new THREE.Vector4(1, -54, 0, 0) }; // x, z, radius, front strength

/* ---------- material ---------- */
const cache = new Map();
/** opts: sway (via kit), hang (pendulum around local origin), open (flowers that open near the camera), rough, rim */
export function lume({ hang = 0, open = false, ...opts } = {}) {
  const key = JSON.stringify([hang, open, opts]);
  if (cache.has(key)) return cache.get(key);
  const m = clay(null, { rough: 0.82, rim: 0.4, rimColor: '#e6d8ff', ...opts, lumeTag: key });
  const base = m.onBeforeCompile, baseKey = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    s.uniforms.uT = shared.uTime; s.uniforms.uWave = wave;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 lit; ${open ? 'attribute float petal;' : ''}
        #ifdef USE_INSTANCING
          attribute vec3 ilit;
        #endif
        varying vec3 vLit; uniform float uT; uniform vec4 uWave;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { mat4 LM = modelMatrix; vec3 L = lit;
          #ifdef USE_INSTANCING
            LM = modelMatrix * instanceMatrix; L += ilit * (color.rgb * .8 + .2);
          #endif
          vec3 lo = LM[3].xyz;
          ${open ? `{ float dc = distance(cameraPosition, lo); float k = 1. - smoothstep(8., 17., dc + 2. * sin(lo.x * 3.1 + lo.z)); k = k + .10 * sin(k * 3.14159) ;
              float rr = length(position.xz); vec3 shut = vec3(position.x * .24, position.y + rr * 1.15, position.z * .24);
              transformed = mix(transformed, mix(shut, transformed, k), petal); L *= mix(1., .35 + .85 * k, petal); }` : ''}
          ${hang ? `{ float a = ${hang.toFixed(3)} * sin(uT * 1.25 + lo.x * .7 + lo.z * .4); float b = ${hang.toFixed(3)} * .6 * sin(uT * .93 + lo.z);
              transformed.x -= position.y * a; transformed.z -= position.y * b; }` : ''}
          vec3 w = (LM * vec4(transformed, 1.)).xyz;
          float g = smoothstep(${GATE[0].toFixed(1)}, ${GATE[1].toFixed(1)}, w.z), d = distance(w.xz, uWave.xy);
          float on = uWave.w < 0. ? 1. : 1. - smoothstep(uWave.z - 7., uWave.z, d), ring = exp(-pow((d - uWave.z + 3.) / 2.6, 2.)) * abs(uWave.w); // w < 0: all lit, extra ring
          transformed.y += min(max(position.y, 0.), 14.) * ring * g * .07; // everything stretches as the wave rolls by
          vLit = (color.rgb * .7 + .1) * ring * g * .4 + L * mix(1., .24 + .76 * on + 1.1 * ring, g) * (.93 + .07 * sin(uT * 1.4 + w.x * .35 + w.z * .27)); }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLit;')
      .replace('#include <opaque_fragment>', 'outgoingLight += vLit;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `${baseKey}|lume${hang}|${open}`;
  cache.set(key, m);
  return m;
}

/* ---------- geometry ---------- */
const _a = new THREE.Color(), _b = new THREE.Color(), _c = new THREE.Color(), CREV = new THREE.Color('#2a1a70');
/**
 * One coloured placed piece. P(geo,{p,r,s,c,top,jitter,lit,litc})
 * c: '#hex' | (x,y,z,nx,ny,nz)=>'#hex'|Color ; top: gradient end. lit: number | (x,y,z)=>number  (glow strength, local coords)
 * litc: glow colour (default = own colour). Geometry attribute `ao` (0..1) darkens crevices.
 */
export function P(geo, { p, r, s = 1, c, top, jitter = 0.05, freq = 1.3, lit = 0, litc } = {}) {
  const g = geo.clone(), pos = g.attributes.position, nor = g.attributes.normal, n = pos.count, ao = g.attributes.ao;
  const had = g.attributes.color && c == null, hadLit = g.attributes.lit && !lit;
  const col = had ? g.attributes.color.array : new Float32Array(n * 3);
  const L = hadLit ? g.attributes.lit.array : new Float32Array(n * 3);
  if (!had) {
    const fn = typeof c === 'function' ? c : null; let y0 = 0, h = 1;
    if (!fn) { _a.set(c ?? '#ffffff'); _b.set(top ?? c ?? '#ffffff'); g.computeBoundingBox(); y0 = g.boundingBox.min.y; h = Math.max(1e-6, g.boundingBox.max.y - y0); }
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (fn) _c.set(fn(x, y, z, nor.getX(i), nor.getY(i), nor.getZ(i))); else _c.copy(_a).lerp(_b, smooth(0, 1, (y - y0) / h));
      if (ao) _c.lerp(CREV, 0.5 * (1 - ao.getX(i)));
      const j = jitter ? 1 + jitter * noise3(x * freq + 9, y * freq, z * freq) : 1;
      col[i * 3] = _c.r * j; col[i * 3 + 1] = _c.g * j; col[i * 3 + 2] = _c.b * j;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  if (!hadLit) {
    if (lit) { const f = typeof lit === 'function' ? lit : null; if (litc) _a.set(litc);
      for (let i = 0; i < n; i++) { const k = f ? f(pos.getX(i), pos.getY(i), pos.getZ(i)) : lit;
        L[i * 3] = k * (litc ? _a.r : col[i * 3]); L[i * 3 + 1] = k * (litc ? _a.g : col[i * 3 + 1]); L[i * 3 + 2] = k * (litc ? _a.b : col[i * 3 + 2]); } }
    g.setAttribute('lit', new THREE.BufferAttribute(L, 3));
  }
  if (p || r || s !== 1) {
    const m = matrix(p, r, s); g.applyMatrix4(m);
    if (m.determinant() < 0) { if (!g.index) g.setIndex([...Array(n).keys()]); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  }
  return g;
}
/** Fast concat (keeps indices): list of P() results / fused geometries -> one geometry. */
export function fuse(...parts) {
  const list = parts.flat(9).filter(Boolean); let nv = 0, ni = 0, aux = false;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; if (g.attributes.petal) aux = true; }
  const A = { position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), color: new Float32Array(nv * 3), lit: new Float32Array(nv * 3) };
  const ix = new Uint32Array(ni), pet = aux ? new Float32Array(nv) : null; let v = 0, k = 0;
  for (const g of list) {
    for (const n in A) { const a = g.attributes[n]; if (a) A[n].set(a.array, v * 3); else if (n === 'color') A[n].fill(1, v * 3, (v + g.attributes.position.count) * 3); }
    if (pet && g.attributes.petal) pet.set(g.attributes.petal.array, v);
    if (g.index) { const s = g.index.array; for (let i = 0; i < s.length; i++) ix[k++] = s[i] + v; } else for (let i = 0; i < g.attributes.position.count; i++) ix[k++] = v + i;
    v += g.attributes.position.count;
  }
  const o = new THREE.BufferGeometry(); for (const n in A) o.setAttribute(n, new THREE.BufferAttribute(A[n], 3));
  if (pet) o.setAttribute('petal', new THREE.BufferAttribute(pet, 1));
  o.setIndex(new THREE.BufferAttribute(ix, 1)); return o;
}
export const petal = (g, v = 1) => { g.setAttribute('petal', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
/** Smooth-shaded version of a faceted geometry (puffy extrusions). */
export function soft(geo) { const g = geo.clone(); for (const k of ['uv', 'normal']) if (g.attributes[k]) g.deleteAttribute(k); const o = mergeVertices(g, 1e-3); o.computeVertexNormals(); return o; }

/** Adds local coloured lights to the baked lit attribute (world-space geometry). lights: [{p:[x,y,z], c, r, k}] */
export function bake(g, lights) {
  g.computeBoundingSphere(); const bs = g.boundingSphere;
  const near = lights.filter((l) => Math.hypot(l.p[0] - bs.center.x, l.p[1] - bs.center.y, l.p[2] - bs.center.z) < bs.radius + l.r)
    .map((l) => { _a.set(l.c); return [l.p[0], l.p[1], l.p[2], l.r * l.r, _a.r * l.k, _a.g * l.k, _a.b * l.k, l.r]; });
  const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array;
  let L = g.attributes.lit; if (!L) { L = new THREE.BufferAttribute(new Float32Array(p.length), 3); g.setAttribute('lit', L); } L = L.array;
  for (const l of near) for (let i = 0; i < p.length; i += 3) {
    const dx = l[0] - p[i], dz = l[2] - p[i + 2]; if (dx > l[7] || dx < -l[7] || dz > l[7] || dz < -l[7]) continue;
    const dy = l[1] - p[i + 1], d2 = dx * dx + dy * dy + dz * dz; if (d2 > l[3]) continue;
    const nd = (dx * n[i] + dy * n[i + 1] + dz * n[i + 2]) / Math.sqrt(d2 + 1e-4), f = 1 - d2 / l[3], k = f * f * Math.max(0, nd * 0.7 + 0.3);
    L[i] += l[4] * k * (c[i] * 0.85 + 0.15); L[i + 1] += l[5] * k * (c[i + 1] * 0.85 + 0.15); L[i + 2] += l[6] * k * (c[i + 2] * 0.85 + 0.15);
  }
  return g;
}
export const still = (geo, { mat = lume(), cast = true, receive = true, name = '' } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; m.name = name; m.matrixAutoUpdate = false; return m; };
/** Instances with per-copy baked light. list: [{p,r,s,c}] */
export function many(geo, list, { mat = lume(), lights = [], cast = false, receive = true, name = '' } = {}) {
  const g = geo.clone(), im = new THREE.InstancedMesh(g, mat, list.length), il = new Float32Array(list.length * 3), any = list.some((o) => o.c);
  list.forEach((o, i) => {
    im.setMatrixAt(i, matrix(o.p, o.r, o.s ?? 1)); if (any) im.setColorAt(i, _c.set(o.c ?? '#ffffff'));
    for (const l of lights) { const d2 = (l.p[0] - o.p[0]) ** 2 + (l.p[1] - o.p[1] - 0.5) ** 2 + (l.p[2] - o.p[2]) ** 2, R = l.r * l.r; if (d2 > R) continue;
      const k = (1 - d2 / R) ** 2 * 0.7 * l.k; _a.set(l.c); il[i * 3] += _a.r * k; il[i * 3 + 1] += _a.g * k; il[i * 3 + 2] += _a.b * k; }
  });
  g.setAttribute('ilit', new THREE.InstancedBufferAttribute(il, 3));
  im.castShadow = cast; im.receiveShadow = receive; im.computeBoundingSphere(); im.name = name; return im;
}

/** Grid surface. fn(u around 0..1, v along 0..1, out Vector3). Outside faces out when v goes up. wrap=false: open sheet. */
export function surf(nu, nv, fn, { wrap = true, flip = false } = {}) {
  const cu = wrap ? nu : nu + 1, pos = new Float32Array(cu * (nv + 1) * 3), idx = [], o = new THREE.Vector3();
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i < cu; i++) { fn(i / nu, j / nv, o); pos[k++] = o.x; pos[k++] = o.y; pos[k++] = o.z; }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * cu + i, b = j * cu + (i + 1) % (wrap ? nu : 1e9), c = a + cu, d = b + cu; flip ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Organic limb along points; radius(t, angle) may vary around (ridges, buttress roots, knots). */
export function limb(points, rad, { seg = 24, sides = 12, cap = true } = {}) {
  const radius = typeof rad === 'function' ? rad : () => rad;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), fr = curve.computeFrenetFrames(seg, false), C = curve.getSpacedPoints(seg);
  const N = seg + (cap ? 3 : 0);
  return surf(sides, N, (u, v, o) => {
    let k = Math.round(v * N), sh = 1, push = 0; if (k > seg) { const e = (k - seg) / 3; sh = Math.sqrt(Math.max(0, 1 - e * e)); push = e; k = seg; }
    const a = u * TAU, r = radius(k / seg, a); const nn = fr.normals[k], bb = fr.binormals[k];
    o.copy(C[k]).addScaledVector(nn, Math.cos(a) * r * sh).addScaledVector(bb, Math.sin(a) * r * sh).addScaledVector(fr.tangents[k], push * r * 0.7);
  }, { flip: true });
}

/** Cauliflower-like clay foliage ball with an `ao` attribute for its crevices. */
export function puff(seed = 1, { detail = 9, n = 34, amp = 0.2, squash = 0.85 } = {}) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
  const pts = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + seed, r = Math.sqrt(1 - y * y), j = 0.16 * Math.sin(i * 7.3 + seed * 3); pts.push([Math.cos(a + j) * r, y + j * 0.5, Math.sin(a + j) * r, 0.75 + 0.5 * Math.abs(Math.sin(i * 3.7 + seed))]); }
  const p = g.attributes.position, ao = new Float32Array(p.count), R = 6.2 / n;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let b = 0;
    for (const q of pts) { const d = (x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2, k = (1 - d / (R * q[3])) * (0.7 + 0.3 * q[3]); if (k > b) b = k; }
    b = Math.sqrt(Math.max(0, b)); ao[i] = Math.min(1, b * 1.25); const k = (1 - amp * 0.75) + amp * b + 0.1 * noise3(x * 1.3 + seed * 5, y * 1.3, z * 1.3);
    p.setXYZ(i, x * k, y * k * squash, z * k);
  }
  g.setAttribute('ao', new THREE.BufferAttribute(ao, 1)); g.computeVertexNormals(); return g;
}

/* ---------- light effects ---------- */
/** Soft additive glow sprites, one draw call. list: [{p,c,size,k}] ; they obey the light wave and breathe. */
export function halos(list, px) {
  const pos = [], col = [], dat = [];
  for (const h of list) { _a.set(h.c); pos.push(...h.p); col.push(_a.r * h.k, _a.g * h.k, _a.b * h.k); dat.push(h.size); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(dat, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { uT: shared.uTime, uPx: px, uWave: wave },
    vertexShader: `attribute float size; uniform float uT, uPx; uniform vec4 uWave; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); float dist = -mv.z; mv.xyz *= 1. - min(.4, size * .35 / max(.1, dist)); gl_Position = projectionMatrix * mv;
        gl_PointSize = min(420., size * uPx * projectionMatrix[1][1] / max(.1, dist));
        float g = smoothstep(${GATE[0].toFixed(1)}, ${GATE[1].toFixed(1)}, position.z), d = distance(position.xz, uWave.xy), on = uWave.w < 0. ? 1. : 1. - smoothstep(uWave.z - 7., uWave.z, d);
        vC = color * mix(1., .05 + .95 * on + 1.4 * abs(uWave.w) * exp(-pow((d - uWave.z + 3.) / 2.6, 2.)), g) * (.9 + .1 * sin(uT * 2.1 + position.x * 2.)) * smoothstep(1.2, 5., dist) * (1. - smoothstep(40., 120., dist)); }`,
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 2.2); gl_FragColor = vec4(vC * a, 1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; o.name = 'halos'; o.userData.noHit = true; return o;
}
/** Light shafts: soft cones from `a` (source) to `b`. list: [{a,b,ra,rb,c,k}] one draw call, no depth write. */
export function beams(list) {
  const pos = [], col = [], dat = [], ax = [], idx = [], A = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Vector3(), S = 20; let base = 0;
  for (const b of list) { A.set(...b.a); B.set(...b.b); T.copy(B).sub(A).normalize(); N.set(T.z, 0, -T.x); if (N.lengthSq() < 1e-4) N.set(1, 0, 0); N.normalize(); M.crossVectors(T, N); _a.set(b.c);
    for (let j = 0; j <= 6; j++) for (let i = 0; i <= S; i++) { const a = i / S * TAU, r = lerp(b.ra, b.rb, j / 6), x = Math.cos(a), y = Math.sin(a);
      pos.push(lerp(A.x, B.x, j / 6) + (N.x * x + M.x * y) * r, lerp(A.y, B.y, j / 6) + (N.y * x + M.y * y) * r, lerp(A.z, B.z, j / 6) + (N.z * x + M.z * y) * r);
      ax.push(N.x * x + M.x * y, N.y * x + M.y * y, N.z * x + M.z * y); col.push(_a.r * b.k, _a.g * b.k, _a.b * b.k); dat.push(j / 6, i / S * 6.283 + base); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < S; i++) { const o = base + j * (S + 1) + i; idx.push(o, o + 1, o + S + 1, o + 1, o + S + 2, o + S + 1); } base += 7 * (S + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(ax, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uvw', new THREE.Float32BufferAttribute(dat, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { uT: shared.uTime },
    vertexShader: 'attribute vec2 uvw; varying vec3 vC, vN, vV; varying vec2 vU; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; vC = color; vU = uvw; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying vec3 vC, vN, vV; varying vec2 vU; uniform float uT; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = f * f * smoothstep(0., .12, vU.x) * (1. - smoothstep(.35, 1., vU.x));
      a *= .72 + .28 * sin(vU.y * 5. + uT * .35) * sin(vU.y * 9. - uT * .22); a *= smoothstep(.5, 6., length(vV)); gl_FragColor = vec4(vC * a, 1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.name = 'beams'; o.userData.noHit = true; return o;
}
/** Animated waterfall sheet along points, width w. */
export function fall(points, w, { a = '#eafffb', b = '#3fd0e0', c = '#7a6ff0' } = {}) {
  const cv = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), side = new THREE.Vector3(points.at(-1)[2] - points[0][2], 0, -(points.at(-1)[0] - points[0][0])).normalize(), C = cv.getSpacedPoints(24);
  const uv = [], g = surf(12, 24, (u, v, o) => { const p = C[Math.round(v * 24)], k = (u - 0.5) * 2; o.copy(p).addScaledVector(side, k * w * 0.5 * (1 + 0.12 * v)); o.y -= k * k * 0.12; uv.push(u, v); }, { wrap: false });
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { A: { value: new THREE.Color(a) }, B: { value: new THREE.Color(b) }, C: { value: new THREE.Color(c) } }]),
    vertexShader: `varying vec2 vU;
      #include <fog_pars_vertex>
      void main(){ vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vU; uniform vec3 A, B, C; uniform float uT;
      #include <common>
      #include <fog_pars_fragment>
      float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(fract(sin(i*91.7)*437.5), fract(sin((i+1.)*91.7)*437.5), f); }
      void main(){ float x = vU.x * 9.; float s = n1(x * 1.7 + 3.) * .6 + n1(x * 3.9) * .4; float y = vU.y * 2.2 - uT * (1.0 + .5 * n1(x * 1.2)); float st = smoothstep(.45, .75, n1(y * 3. + s * 9.) * .6 + s * .5);
        vec3 c = mix(B, C, smoothstep(.1, .9, n1(x * .8 + 7.)) * .5 * (1. - vU.y)); c = mix(c, A, st * .85); c = mix(c, A, smoothstep(.82, 1., vU.y + .06 * sin(x * 4. + uT * 5.))); float e = min(vU.x, 1. - vU.x);
        gl_FragColor = vec4(c * 1.08, smoothstep(0., .07, e + .025 * sin(vU.y * 22. - uT * 6.)));
        #include <fog_fragment>
      }` });
  m.uniforms.uT = shared.uTime; const o = new THREE.Mesh(g, m); o.name = 'waterfall'; return o;
}
