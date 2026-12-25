// The lie of the land: two valleys joined by a crystal tunnel, plus ground, river, lake, cave and sky shaders.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, rng, noise2, noise3, fbm2, clay, shared, motePx, part, blob, terrain, matrix } from '../../kit.js';
import { fuse, lampLit, sweep, curve, lightsOn } from './bits.js';

/* ---------- plan (camera flies towards -z) ---------- */
export const LAKE = { x: 0.5, z: 9, rx: 13.5, rz: 10.5 }, POND = { x: -7, z: -99, rx: 4.6, rz: 3.6 }, PLAZA = [0, -108];
export const lakeD = (x, z, L = LAKE) => { const a = Math.atan2((z - L.z) / L.rz, (x - L.x) / L.rx); return Math.hypot((x - L.x) / L.rx, (z - L.z) / L.rz) / (1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5)); };
export const riverZ = (x) => -9.5 + 2.4 * Math.sin(x * 0.13 + 0.4) + 0.6 * Math.sin(x * 0.31);
export const Z0 = -46, Z1 = -76; // tunnel mouths
const tu = (z) => clamp((z - Z0) / (Z1 - Z0));
export const caveX = (z) => -4 * Math.sin(Math.PI * tu(z)), caveY = (z) => lerp(10.5, 9, tu(z)), caveR = (z) => 4.6 + 2.6 * Math.pow(Math.sin(Math.PI * tu(z)), 2);
const caveGLSL = `float tu(float z){ return clamp((z - (${Z0.toFixed(1)})) / (${(Z1 - Z0).toFixed(1)}), 0., 1.); }
  float caveD(vec3 w){ float u = tu(w.z), s = sin(3.14159 * u), R = 4.6 + 2.6 * s * s; return length(vec2(w.x + 4. * s, w.y - (mix(10.5, 9., u) + R * .55))) - R; }`;
export const rampY = (z) => 10.5 * smooth(-19, -43, z);
export function height(x, z) {
  const far = z < -61, n = fbm2(x * 0.045 + 3, z * 0.045, 3), n2 = noise2(x * 0.16, z * 0.16 + 7);
  let y = far ? lerp(9, 0.6, smooth(-77, -85, z)) : rampY(z);
  const cx = far ? 0 : 2 * smooth(-10, -40, z) * 0, ax = Math.abs(x - cx), flat = far ? smooth(9, 17, Math.hypot(x, z + 108)) : 1;
  y += (n * 1.5 + n2 * 0.28) * flat * smooth(1.5, 10, ax + (z > -20 && !far ? 6 : 0));
  y += smooth(far ? 24 : 19, 58, ax) * (far ? 15 : 13) * (1 + 0.4 * n);                                  // valley sides
  if (!far) { const d = lakeD(x, z); y = lerp(-0.45, y + 0.35, smooth(0.97, 1.35, d)); const r = Math.abs(z - riverZ(x)); y = lerp(-0.75, y, smooth(1.35, 3.0, r)); y += 0.25 * smooth(4.2, 3, r) * smooth(2, 3, r);
    y = lerp(y, 0.75, 0.0); }
  else { const d = lakeD(x, z, POND); y = lerp(0.05, y, smooth(0.95, 1.4, d)); }
  const rid = smooth(-45, -53, z + 1.5 * n2) * (1 - smooth(-67, -77, z + 1.2 * n2)); // blueberry ridge
  const crest = 13 + ax * 0.16 + 2.2 * Math.sin(x * 0.23 + 1) + 5 * n + 2.4 * Math.abs(Math.sin(x * 0.19 + 0.6 * n2)) * smooth(4, 14, ax) - 2.2 * smooth(16, 5, Math.abs(x - 5));
  return y + rid * crest;
}

const SNOW = { a: new THREE.Color('#f3d0ea'), b: new THREE.Color('#fff2e6'), c: new THREE.Color('#b9b6fa'), d: new THREE.Color('#b4eef0'), e: new THREE.Color('#ffd9b8'), path: new THREE.Color('#d98f4e'), edge: new THREE.Color('#fff8f2') }, _k = new THREE.Color();
export const PATHS = [curve([[4.5, 0, 24], [16.5, 0, 14], [17, 0, 3], [8, 0, -3.5], [2.2, 0, -7], [2, 0, -12], [1.5, 0, -20]]), curve([[-4, 0, -92], [2, 0, -98], [6, 0, -104], [5, 0, -112], [-3, 0, -115], [-6, 0, -109], [-3, 0, -102], [2, 0, -98]])];
const pathPts = PATHS.map((c) => c.getSpacedPoints(60));
const pathDist = (x, z) => { let m = 99; for (const L of pathPts) for (const p of L) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
export function snowColor(x, z, y, slope) {
  const n = fbm2(x * 0.06 + 11, z * 0.06, 3), m = noise2(x * 0.11 + 5, z * 0.11 - 3);
  _k.copy(SNOW.a).lerp(SNOW.b, smooth(-0.25, 0.45, n)).lerp(SNOW.c, 0.75 * smooth(0.1, 0.6, -n + slope)).lerp(SNOW.d, 0.6 * smooth(0.25, 0.7, m)).lerp(SNOW.e, 0.6 * smooth(0.3, 0.75, -m));
  if (z < -45 && z > -78.5) _k.lerp(new THREE.Color(y > 21 ? '#fff0ea' : '#d9c6fa'), 0.35 * smooth(0.02, 0.2, slope));
  return _k;
}
const _p2 = new THREE.Color('#e8c4a4');
export function groundMaterial() {
  return lampLit(clay(null, { rim: 0.14, rough: 0.92 }), (s) => {
    s.uniforms.uTime = shared.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute float path; varying float vPath;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPath = path;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n varying float vPath; uniform float uTime; ${caveGLSL}
      float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      vec2 h22(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vWp.z < -45.6 && vWp.z > -76.4 && caveD(vWp) < 0.) discard;
        float ridge = smoothstep(-45.5, -48., vWp.z) * smoothstep(-79., -76., vWp.z);
        if (ridge > .01) { float line = 19.4 + 1.3 * sin(vWp.x * .62) + .9 * sin(vWp.x * 1.27 + 1.) + .6 * sin(vWp.x * 2.6) + .05 * abs(vWp.x); float g = clamp((vWp.y - 9.) / 11., 0., 1.);
          vec3 berry = mix(vec3(.16, .13, .62), vec3(.42, .38, .95), g) * (.93 + .09 * sin(vWp.y * 5. + 1.5 * sin(vWp.x * .5)));
          float k = smoothstep(-.09, .09, vWp.y - line), lip = smoothstep(.75, 0., abs(vWp.y - line - .4)) * k; diffuseColor.rgb = mix(diffuseColor.rgb, mix(berry, mix(diffuseColor.rgb, vec3(1., .93, .9), .5) * (1. - .16 * lip), k), ridge); }
        { // gingerbread crazy paving with icing between the biscuits
          float e = vPath + .12 * sin(vWp.x * 3.) * cos(vWp.z * 2.7); if (e < 1.45) { vec2 q = vWp.xz * 1.05, n = floor(q), f = fract(q); float a = 8., b = 8.; vec2 id; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), o = .5 + .34 * (h22(n + g) * 2. - 1.), r = g + o - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = n + g; } else if (d < b) b = d; }
            float c = sqrt(b) - sqrt(a), tile = smoothstep(.1, .15, c), h = hh(id); vec3 bis = mix(vec3(.62, .27, .1), vec3(.93, .55, .24), h) * (.86 + .3 * smoothstep(.1, .5, c)); if (h > .82) bis = vec3(.95, .33, .5); else if (h < .1) bis = vec3(.36, .8, .68);
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1., .9, .92), bis, tile), smoothstep(1.4, 1.25, e)); } }
        { vec2 q = vWp.xz * 5.5, id = floor(q); float r = hh(id); vec2 o = h22(id) * .6 + .2; float sp = step(.9, r) * smoothstep(.16, .04, length(fract(q) - o)); float dd = length(vViewPosition);
          float tw = pow(.5 + .5 * sin(uTime * 1.6 + r * 700. + dot(normalize(vViewPosition), vec3(37., 21., 13.))), 6.); totalEmissiveRadiance_ = sp * tw * smoothstep(38., 8., dd); }`)
      .replace('void main() {', 'float totalEmissiveRadiance_ = 0.;\nvoid main() {')
      .replace('outgoingLight += diffuseColor.rgb * vLamp;', 'outgoingLight += diffuseColor.rgb * vLamp + totalEmissiveRadiance_ * vec3(1.3, 1.15, 1.25);');
  }, 'ground');
}
export function buildGround(part2, mat) {
  const zc = part2 ? -108 : -3.5, d = part2 ? 93 : 116; // seam on the ridge crest
  const m = terrain({ w: 132, d, seg: 132, segD: Math.round(d * 1.06), cz: part2 ? -61.5 - d / 2 : -61.5 + d / 2, height, color: snowColor, mat });
  const p = m.geometry.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); a[i] = Math.abs(x) < 22 && (z > -24 ? z < 28 : z < -88 && z > -120) ? Math.min(3, pathDist(x, z)) : 3; }
  m.geometry.setAttribute('path', new THREE.BufferAttribute(a, 1)); m.userData.noHit = false; m.name = 'ground'; return m;
}
/** ribbon lying on the ground: ski tracks, sauce swirls */
export function ribbon(pts, w, color, { off = 0.05, seg = 60, fade = true } = {}) {
  const c = curve(pts), pos = [], col = [], idx = [], p = new THREE.Vector3(), t = new THREE.Vector3(), k = new THREE.Color(color), g0 = new THREE.Color('#f3cfe6');
  for (let i = 0; i <= seg; i++) { const u = i / seg; c.getPointAt(u, p); c.getTangentAt(u, t); const l = Math.hypot(t.x, t.z), nx = -t.z / l, nz = t.x / l; for (const s of [-1, 0, 1]) { const x = p.x + nx * s * w / 2, z = p.z + nz * s * w / 2; pos.push(x, height(x, z) + off + (s ? 0 : off * 0.6), z); const q = fade ? smooth(0, 0.08, u) * smooth(1, 0.92, u) : 1; const cc = g0.clone().lerp(k, q); col.push(cc.r, cc.g, cc.b); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(4) < 0) { for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; } g.setIndex(idx); g.computeVertexNormals(); } return g;
}

/* ---------- lake ice ---------- */
const FOGV = '#include <fog_pars_vertex>', FOGF = '#include <fog_pars_fragment>';
export function iceMaterial() {
  return new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: shared.uTime, uSky: { value: new THREE.Color('#ff9ec7') }, uTop: { value: new THREE.Color('#6d5be0') }, uGlow: { value: new THREE.Color(0, 0, 0) } },
    vertexShader: `varying vec3 vW;\n${FOGV}\nvoid main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `varying vec3 vW; uniform vec3 uSky, uTop, uGlow; uniform float uTime;
#include <common>
${FOGF}
      float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
      float ringL(vec2 p, vec2 c, float r, float w){ return smoothstep(w, w * .3, abs(length(p - c) - r)); }
      void main(){ vec2 p = vW.xz; float n = n2(p * .22) * .6 + n2(p * .6) * .4; vec3 col = mix(vec3(.16, .62, .86), vec3(.42, .9, .93), smoothstep(.25, .75, n)); col = mix(col, vec3(.55, .45, .95), .55 * smoothstep(.5, .85, n2(p * .17 + 9.)));
        // skating curls
        float l = 0.; vec2 q = p; for (int i = 0; i < 4; i++) { float f = float(i); vec2 id = floor(q / 5.2), c = (id + .5 + .25 * (vec2(h1(id + f), h1(id + 7. + f)) - .5)) * 5.2; float r = 1. + 1.2 * h1(id + 3. + f); l = max(l, ringL(q, c, r, .055)); l = max(l, .7 * ringL(q, c + .16, r + .22, .04)); q = mat2(.8, .6, -.6, .8) * q + 2.7; }
        l = max(l, .8 * smoothstep(.05, .015, abs(p.y - 9. - 5.2 * sin(p.x * .42 + .5)))); l = max(l, .8 * smoothstep(.05, .015, abs(p.x + 5. * sin(p.y * .5 + 1.))));
        { // a big snowflake painted on the rink
          vec2 c = p - vec2(1.2, 8.); float R = length(c), an = abs(mod(atan(c.y, c.x) + .5236, 1.0472) - .5236); vec2 k = R * vec2(cos(an), sin(an)); float s = 9.; s = min(s, abs(k.y) - .13 + step(4.6, k.x) * 9.);
          for (int i = 0; i < 3; i++) { float x0 = 1.5 + float(i) * 1.1, u = k.x - x0; s = min(s, max(abs(k.y - u * 1.1) * .67 - .1, max(-u, u - .95 + .18 * float(i)))); } s = min(s, abs(R - 1.05) - .1); s = min(s, length(k - vec2(4.75, 0.)) - .3); float rr = abs(R - 5.5) - .11;
          col = mix(col, vec3(1., .72, .88), .8 * smoothstep(.05, -.03, rr)); col = mix(col, vec3(.96, .98, 1.), .85 * smoothstep(.05, -.03, s)); }
        col = mix(col, vec3(.93, 1., 1.), l * .6);
        vec3 V = normalize(cameraPosition - vW); float fr = pow(1. - clamp(V.y, 0., 1.), 2.2); vec3 R = mix(uSky, uTop, clamp(V.y * 1.6 + .12 * sin(p.x * .7 + n * 5.), 0., 1.)); col = mix(col, R, .12 + .55 * fr);
        vec2 g = p * 3.; float s = h1(floor(g)); col += step(.965, s) * smoothstep(.3, .05, length(fract(g) - .5)) * pow(.5 + .5 * sin(uTime * 2. + s * 900.), 4.) * .8; col += uGlow * (.4 + .6 * fr) * smoothstep(.2, .8, n2(p * vec2(1.4, .25) + 3.));
        gl_FragColor = vec4(col, 1.);\n #include <fog_fragment>\n }` });
}
export function iceDisc(L, y) { const pos = [L.x, y, L.z], idx = []; const n = 72; for (let i = 0; i <= n; i++) { const a = i / n * TAU, m = 1.13 * (1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5)); pos.push(L.x + Math.cos(a) * L.rx * m, y, L.z + Math.sin(a) * L.rz * m); if (i < n) idx.push(0, i + 2, i + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }

/* ---------- chocolate river ---------- */
export function chocolate(points, w, seg) {
  const c = curve(points), g = sweep(c, [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((k) => [k * w, 0.3 * (1 - k * k)]), seg, () => '#ffffff'), L = c.getLength(), uv = []; for (let i = 0; i <= seg; i++) for (let k = 0; k < 7; k++) uv.push(k / 6, i / seg * L); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.ShaderMaterial({ fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: shared.uTime, uSky: { value: new THREE.Color('#ffb0a0') } },
    vertexShader: `varying vec2 vU; varying vec3 vW, vN;\n${FOGV}\nvoid main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normal; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `varying vec2 vU; varying vec3 vW, vN; uniform float uTime; uniform vec3 uSky;\n#include <common>\n${FOGF}\n
      void main(){ float x = vU.x * 2. - 1., y = vU.y - uTime * 1.5; float a = sin(x * 7. + .9 * sin(y * .7) + .5 * sin(y * 1.9)); float b = sin(x * 4. - 1.2 * sin(y * .45 + 2.) + y * .25);
        vec3 col = mix(vec3(.17, .055, .03), vec3(.25, .09, .045), .5 + .5 * a); col = mix(col, vec3(.95, .74, .56), .8 * smoothstep(.93, .985, b)); vec3 n = normalize(vN + vec3(.22 * cos(y * 1.7 + x * 4.), 0., .22 * cos(y * 1.1 - x * 5.)));
        vec3 V = normalize(cameraPosition - vW); vec3 H = normalize(V + normalize(vec3(-.6, .5, -.3))); col += pow(max(0., dot(n, H)), 38.) * vec3(1., .8, .7) * .7; col = mix(col, uSky, .3 * pow(1. - max(0., dot(n, V)), 3.)); col = mix(col, vec3(.7, .4, .24), smoothstep(.86, .97, abs(x)));
        gl_FragColor = vec4(col, 1.);\n#include <fog_fragment>\n}` });
  return new THREE.Mesh(g, m);
}

/* ---------- crystal cave ---------- */
/** Inside of the tunnel with light from the crystals baked into the vertex colours. glows: [{p,c,r}] */
export function caveShell(glows) {
  const rows = 40, seg = 36, pos = [], col = [], idx = [], lo = new THREE.Color('#1f1a78'), hi = new THREE.Color('#5a35c0'), k = new THREE.Color(), G = glows.map((g) => ({ ...g, k: new THREE.Color(g.c) }));
  const outer = [];
  for (let i = 0; i <= rows; i++) { const z = lerp(Z0 + 1.2, Z1 - 1.2, i / rows), R = caveR(z), cx = caveX(z), fy = caveY(z), cy = fy + R * 0.55; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU - Math.PI / 2, m = 1 + (0.1 * noise3(Math.cos(a) * 2.2, Math.sin(a) * 2.2, z * 0.35) + 0.09 * noise3(Math.cos(a) * 7, Math.sin(a) * 7, z * 1.7)) * smooth(0, 0.1, i / rows) * smooth(1, 0.9, i / rows); const x = cx + Math.cos(a) * R * m, yy = cy + Math.sin(a) * R * m, y = Math.max(yy, fy + 0.12 * noise2(x * 0.6, z * 0.6)); pos.push(x, y, z); outer.push(cx + Math.cos(a) * (R + 0.9), cy + Math.sin(a) * (R + 0.9), z);
      k.copy(lo).lerp(hi, 0.5 + 0.5 * noise3(x * 0.4, y * 0.4, z * 0.4)); if (yy < fy) k.lerp(new THREE.Color('#5a62d8'), 0.6); const band = 0.86 + 0.14 * Math.sin(y * 3.2 + 2 * noise2(x * 0.3, z * 0.3)); k.multiplyScalar(band * 0.75); for (const g of G) { const d2 = (g.p[0] - x) ** 2 + (g.p[1] - y) ** 2 + (g.p[2] - z) ** 2, f = 1.15 * Math.pow(g.r * g.r / (g.r * g.r * 0.8 + d2), 1.35); k.r += g.k.r * f * 0.6; k.g += g.k.g * f * 0.6; k.b += g.k.b * f * 0.6; } col.push(k.r, k.g, k.b); } }
  // every facet gets one flat tone, like the inside of a geode; the floor stays smooth ice
  const P3 = [], C3 = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), r = rng(31);
  const tri = (a, b, c) => { const T = [a, b, c]; A.fromArray(pos, a * 3); B.fromArray(pos, b * 3); C.fromArray(pos, c * 3); N.copy(B).sub(A).cross(C.clone().sub(A)).normalize(); const floor = Math.abs(N.y) > 0.8 && A.y < caveY(A.z) + 1, sh = floor ? 1 : 0.62 + 0.62 * r() * r() + 0.35 * Math.max(0, N.z) + (r() > 0.955 ? 0.9 : 0); for (const i of T) P3.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); if (floor) for (const i of T) C3.push(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); else { const q = [0, 1, 2].map((d) => (col[a * 3 + d] + col[b * 3 + d] + col[c * 3 + d]) / 3 * sh); C3.push(...q, ...q, ...q); } };
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; if ((i + j) % 2) { tri(a, b, a + 1); tri(a + 1, b, b + 1); } else { tri(a, b, b + 1); tri(a, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.name = 'cave';
  return m;
}

/* ---------- aurora ---------- */
export function aurora({ z = -235, y = 40, w = 330, h = 95, bend = 60, seed = 0 }) {
  const S = 90, V = 8, pos = [], uv = [], idx = []; for (let i = 0; i <= S; i++) { const u = i / S, x = (u - 0.5) * w, zz = z + bend * Math.pow((u - 0.5) * 2, 2) + 9 * Math.sin(u * 14 + seed) + 5 * Math.sin(u * 27 + seed * 2); for (let j = 0; j <= V; j++) { pos.push(x + j / V * 10 * Math.sin(u * 9), y + h * j / V + 8 * Math.sin(u * 7 + seed), zz - j / V * 14); uv.push(u, j / V); } }
  for (let i = 0; i < S; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j; idx.push(a, a + V + 1, a + 1, a + 1, a + V + 1, a + V + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const u = { uTime: shared.uTime, uK: { value: 0 }, uSeed: { value: seed } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: `varying vec2 vU; uniform float uTime, uK, uSeed; void main(){ vU = uv; vec3 p = position; p.y = mix(${y.toFixed(1)} + 6., p.y, .15 + .85 * uK); p.z += 7. * sin(uv.x * 11. + uTime * .35 + uSeed) ; p.x += 5. * sin(uv.x * 8. - uTime * .25); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 vU; uniform float uTime, uK, uSeed; float h(float p){ return fract(sin(p * 91.7 + uSeed) * 43758.5); } float n(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(i), h(i + 1.), f); }
      void main(){ float open = smoothstep(0., .12, uK * 1.15 - abs(vU.x - .5) * 2.); float x = vU.x * 60. + 2. * sin(uTime * .22 + vU.x * 9.); float ray = .35 + .65 * n(x * .9 + uTime * .5) * n(x * 2.3 - uTime * .35) * 2.2 + .25 * n(x * .25 + uTime * .2);
        float foot = smoothstep(0., .1, vU.y), fade = pow(max(0., 1. - vU.y), 1.5); float lo = exp(-vU.y * 9.) * .7; vec3 c = mix(vec3(.15, 1., .62), vec3(.25, .75, 1.), smoothstep(.05, .4, vU.y)); c = mix(c, vec3(1., .35, .9), smoothstep(.3, .75, vU.y + .25 * n(vU.x * 7. + uTime * .1) - .1));
        float e = smoothstep(0., .08, vU.x) * smoothstep(1., .92, vU.x); gl_FragColor = vec4(c * (ray * fade + lo) * foot * open * e * .85, 1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -5; o.userData.noHit = true; o.uK = u.uK; return o;
}
/** Sprinkle fireworks. bursts: [{p,c,t0}] cycle on their own clock; uK opens the show */
export function fireworks(list, n = 90, period = 5) {
  const pos = [], dir = [], col = [], tt = [], r = rng(12), c = new THREE.Color(), hues = ['#ff5d8f', '#ffd04f', '#6fe6ff', '#b58cff', '#7dffb0', '#fff2d0'];
  list.forEach((b, i) => { for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + 0.5) / n, s = Math.sqrt(1 - y * y), a = k * 2.39996, v = b.r * (k % 3 ? 1 : 0.6) * r.range(0.92, 1.05); pos.push(...b.p); dir.push(Math.cos(a) * s * v, y * v, Math.sin(a) * s * v); c.set(k % 3 ? hues[(i * 2) % 6] : hues[(i * 2 + 1) % 6]); col.push(c.r, c.g, c.b); tt.push(b.t0); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dir', new THREE.Float32BufferAttribute(dir, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('tt', new THREE.Float32BufferAttribute(tt, 1));
  const uK = { value: 0 }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { uTime: shared.uTime, uK, uPx: motePx },
    vertexShader: `attribute vec3 dir; attribute float tt; uniform float uTime, uK, uPx; varying vec3 vC; void main(){ float a = fract(uTime / ${period.toFixed(1)} + tt) * ${period.toFixed(1)} / 2.6; float e = 1. - exp(-a * 4.); vec3 p = position + dir * e - vec3(0., a * a * 2.6, 0.); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; float life = step(a, 1.) * smoothstep(0., .03, a) * pow(max(0., 1. - a), 1.2) * uK; vC = color * life * 3.4; gl_PointSize = life > .001 ? min(48., .95 * uPx * projectionMatrix[1][1] / -mv.z) : 0.; }`,
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * smoothstep(1., .2, d), 1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.userData.noHit = true; o.uK = uK; return o;
}

/** Ripple-ice-cream shading for the mountains: soft folded layers and tiny specks. */
export function gelatoMaterial() {
  return lampLit(clay(null, { rim: 0.35 }), (s) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      float gh(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); } float gn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y), mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + 1.), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      { float n = gn(vWp * .11), y = vWp.y * .5 + 5. * n + .8 * gn(vWp * .5); float b = sin(y), w = fwidth(y) + .12; float k = smoothstep(.35 - w, .35 + w, b), k2 = smoothstep(.88 - w, .88 + w, b); diffuseColor.rgb = mix(diffuseColor.rgb * .9, diffuseColor.rgb * 1.06 + .035, k); diffuseColor.rgb = mix(diffuseColor.rgb, min(vec3(1.), diffuseColor.rgb * 1.2 + .16), k2 * .75); }`); }, 'gelato');
}
