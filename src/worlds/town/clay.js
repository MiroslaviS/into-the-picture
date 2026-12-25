// Rhyme Town: shared helpers. Sculpting comes from the meadow's clay tools; troupes put many skinned friends in one draw call.
import * as THREE from 'three';
import { tube, puffy, TAU, lerp } from '../../kit.js';
import { toy, part, join, sculpt, critter, ball, rbox as box, cyl, col, mir, eyeParts, beadEye, petal } from '../meadow/sculpt.js';
export { toy, part, join, sculpt, ball, cyl, col, mir, eyeParts, beadEye, petal };
/** rounded box; small ones get a cheap chamfer that shades the same */
export const rbox = (w, h, d, r = 0.1, seg = 3) => { const m = Math.max(w, h, d), n = [w, h, d].sort((a, b) => b - a)[1]; return box(w, h, d, r, m < 0.85 || n < 0.3 || r <= 0.1 ? 2 : Math.min(seg, r > 0.4 ? 4 : 3)); };
/** draws nothing, only throws a shadow: cheap stand-ins for detailed things */
export const shadeMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); shadeMat.userData.shared = true;
export const slab = (w, h, d, x = 0, y = h / 2, z = 0, r = [0, 0, 0]) => part(new THREE.BoxGeometry(w, h, d), { p: [x, y, z], r, c: '#fff', ...{ jitter: 0 } }), can = (a, b, h, x = 0, y = h / 2, z = 0) => part(new THREE.CylinderGeometry(a, b, h, 10), { p: [x, y, z], c: '#fff', jitter: 0 });

export const J0 = { jitter: 0 };
export const cone = (r, h, s = 16) => new THREE.ConeGeometry(r, h, s), torus = (R, r, a = 8, b = 24, arc = TAU) => new THREE.TorusGeometry(R, r, a, b, arc);
/** move a finished coloured geometry (mutates and returns it) */
export const put = (g, p = [0, 0, 0], r = [0, 0, 0], s = 1) => part(g, { p, r, s });
/** same, one geometry copied to a place with yaw */
export const at = (g, x, y, z, yaw = 0, s = 1) => part(g, { p: [x, y, z], r: [0, yaw, 0], s });
export const PAL = { red: ['#e8324a', '#ff7466'], orange: ['#f57a1c', '#ffb14a'], yellow: ['#ffb400', '#ffe04a'], green: ['#2fa84f', '#8fe05a'], mint: ['#2fbf9f', '#a4f5d0'], blue: ['#2f7fe8', '#7cc4ff'], aqua: ['#1fa8d8', '#8aeaff'], purple: ['#7a4fe0', '#c09cff'], pink: ['#f2569a', '#ffa8cc'], cream: ['#ffe3bd', '#fffaf0'] };
export const HUES = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.aqua, PAL.blue, PAL.purple, PAL.pink];

export const cheek = (x, y, z, r, c = '#ff8f9a', turn = 0.6) => part(ball(r, 12), { p: [x, y, z], r: [0, Math.sign(x) * turn, 0], s: [1, 0.78, 0.3], c, ...J0 });
export const smile = (y, z, w, r = 0.02, c = '#6a2632', drop = 0.5) => part(tube([[-w, y, z - w * 0.3], [-w * 0.5, y - w * drop * 0.8, z], [0, y - w * drop, z + 0.01], [w * 0.5, y - w * drop * 0.8, z], [w, y, z - w * 0.3]], r, { seg: 10, sides: 6 }), { c, ...J0 });
/** happy open mouth: a D shape with a tongue, facing +Z, w = half width */
export const grin = (y, z, w, h = 0.75, tilt = 0) => { const D = [[-w, 0], [-w * 0.86, -h * w * 0.62], [-w * 0.45, -h * w], [0, -h * w * 1.08], [w * 0.45, -h * w], [w * 0.86, -h * w * 0.62], [w, 0], [0, -w * 0.06]];
  return [part(puffy(D, { depth: 0.02, bevel: 0.022, bevelSegments: 1, curveSegments: 20 }), { p: [0, y, z], r: [tilt, 0, 0], c: '#7d1f33', top: '#a22c3c', ...J0 }), part(ball(w * 0.5, 10), { p: [0, y - h * w * 0.82, z + 0.028], s: [1.05, 0.5, 0.28], r: [tilt, 0, 0], c: '#ff6f86', ...J0 })]; };

/** a critter definition that a Troupe can place many times */
export const proto = (def) => Object.assign(critter(def), { bones: def.bones });
/**
 * Many skinned friends in one mesh. add(proto, {p, yaw, s, parent}) -> actor {g (place), in (hop group), b (bones)}; mesh(name) once at the end.
 * Bones hang anywhere in the scene (also inside a moving bus).
 */
export class Troupe {
  constructor(scene) { this.scene = scene; this.geos = []; this.arr = []; this.inv = []; this.actors = []; }
  add(pr, { p = [0, 0, 0], yaw = 0, s = 1, parent = this.scene, seed = this.actors.length * 1.37 } = {}) {
    const names = Object.keys(pr.bones), g = new THREE.Group(), inner = new THREE.Group(), b = {}, base = this.arr.length;
    g.position.set(...p); g.rotation.y = yaw; g.scale.setScalar(s); g.add(inner); parent.add(g);
    for (const n of names) { const [q, x, y, z] = pr.bones[n], o = b[n] = new THREE.Bone(), w = q ? pr.bones[q] : [0, 0, 0, 0]; o.position.set(x - w[1], y - w[2], z - w[3]); o.rest = o.position.clone(); (q ? b[q] : inner).add(o); this.arr.push(o); this.inv.push(new THREE.Matrix4().makeTranslation(-x, -y, -z)); }
    const si = pr.geo.attributes.skinIndex.array, idx = new Uint16Array(si.length); for (let i = 0; i < si.length; i++) idx[i] = si[i] + base;
    const c = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'skinWeight']) c.setAttribute(k, pr.geo.attributes[k]); c.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4)); c.setIndex(pr.geo.index); this.geos.push(c);
    const a = { g, in: inner, b, seed, t0: -99, base: { y: p[1], yaw, s } }; this.actors.push(a); return a;
  }
  mesh(name = 'troupe', { cast = true, mat = toy() } = {}) {
    const m = new THREE.SkinnedMesh(join(this.geos), mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; this.scene.updateMatrixWorld(true); m.bind(new THREE.Skeleton(this.arr, this.inv), new THREE.Matrix4()); m.userData.noHit = true; this.scene.add(m); this.geos = null; this.m = m; return m;
  }
}

/* ---------- fat balloon letters and numbers: strokes in a 1 x 1.4 box, centred ---------- */
const arc = (cx, cy, rx, ry, a0, a1, n = 8) => [...Array(n + 1)].map((_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }), P2 = Math.PI / 2;
export const GLYPH = {
  A: [[[-0.45, -0.7], [-0.2, 0.05], [0, 0.7]], [[0, 0.7], [0.2, 0.05], [0.45, -0.7]], [[-0.27, -0.16], [0.27, -0.16]]],
  B: [[[-0.35, -0.7], [-0.35, 0.7]], [[-0.35, 0.68], ...arc(0, 0.36, 0.34, 0.32, P2, -P2, 6), [-0.35, 0.04]], [[-0.35, 0.02], ...arc(0.02, -0.34, 0.4, 0.35, P2, -P2, 6), [-0.35, -0.69]]],
  C: [arc(0.05, 0, 0.48, 0.7, 0.9, TAU - 0.9, 14)], D: [[[-0.35, -0.7], [-0.35, 0.7]], [[-0.35, 0.69], ...arc(-0.08, 0, 0.52, 0.69, P2, -P2, 9), [-0.35, -0.69]]],
  E: [[[-0.35, -0.7], [-0.35, 0.7]], [[-0.35, 0.68], [0.38, 0.68]], [[-0.35, 0], [0.28, 0]], [[-0.35, -0.68], [0.38, -0.68]]],
  1: [[[-0.44, 0.24], [-0.18, 0.46], [0.08, 0.7], [0.08, 0.2], [0.08, -0.7]]], 2: [[...arc(0, 0.32, 0.4, 0.38, 2.9, -0.5, 9), [-0.4, -0.68], [0.42, -0.68]]],
  3: [[...arc(-0.02, 0.36, 0.38, 0.34, 2.5, -P2 + 0.15, 7), [-0.12, 0.07]], [[0.02, -0.05], ...arc(-0.02, -0.36, 0.42, 0.34, P2 - 0.45, -2.6, 8)]],
  4: [[[0.18, -0.7], [0.18, 0.7], [-0.42, -0.22], [0.42, -0.22]]], 5: [[[0.34, 0.68], [-0.28, 0.68], [-0.33, 0.1], ...arc(0, -0.26, 0.4, 0.42, 1.9, -2.4, 9)]],
};
export const glyph = (k, r = 0.16, { c = '#fff', top, seg = 1, sides = 9 } = {}) => join(GLYPH[k].map((s) => part(tube(s.map(([x, y]) => [x, y, 0]), r, { seg: Math.max(4, Math.round(s.length * 2.2 * seg)), sides }), { c, top: top ?? c, ...J0 })));
/** five-pointed soft star */
export const star = (R = 1, k = 0.52, o = {}) => puffy([...Array(10)].map((_, i) => { const a = i / 10 * TAU + P2, q = i % 2 ? R * k : R; return [Math.cos(a) * q, Math.sin(a) * q]; }), { depth: R * 0.16, bevel: R * 0.13, bevelSegments: 2, curveSegments: 40, ...o });
export const heart = (R = 1, o = {}) => puffy([[0, -1], [-0.55, -0.45], [-0.98, 0.1], [-0.92, 0.62], [-0.48, 0.86], [-0.12, 0.68], [0, 0.42], [0.12, 0.68], [0.48, 0.86], [0.92, 0.62], [0.98, 0.1], [0.55, -0.45]].map(([x, y]) => [x * R, y * R]), { depth: R * 0.2, bevel: R * 0.12, bevelSegments: 2, curveSegments: 30, ...o });
