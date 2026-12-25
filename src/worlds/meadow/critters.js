// The farm family. Every animal is one sculpted, skinned mesh. All face +Z, feet at y = 0.
import * as THREE from 'three';
import { blob, tube, lathe, puffy, noise3, smooth, rng } from '../../kit.js';
import { col, part, ball, cyl, rbox, critter, sculpt, mir, eyeParts, beadEye, join, petal } from './sculpt.js';

const J0 = { jitter: 0 };
const legs4 = (x, zf, zb, top, r, c, hoof, hr = r * 1.12) => [['FL', -x, zf], ['FR', x, zf], ['BL', -x, zb], ['BR', x, zb]].flatMap(([n, lx, lz]) => [{ a: [lx, top, lz], z: [lx, r * 1.2, lz], r: [r * 1.25, r], c, b: 'leg' + n }, { a: [lx, hr * 0.8, lz + 0.02], z: [lx, hr * 0.55, lz + 0.05], r: [hr, hr * 0.98], c: hoof, b: 'leg' + n, k: 0.05 }]);
const legBones = (x, zf, zb, top) => ({ legFL: ['body', -x, top, zf], legFR: ['body', x, top, zf], legBL: ['body', -x, top, zb], legBR: ['body', x, top, zb] });
const cheek = (x, y, z, r, c = '#ff9a8f', turn = 0.7) => part(ball(r, 10), { p: [x, y, z], r: [0, Math.sign(x) * turn, 0], s: [1, 0.75, 0.28], c, jitter: 0 });
const smile = (y, z, w, r = 0.02, c = '#5a2a2a', drop = 0.35) => part(tube([[-w, y, z - w * 0.35], [-w * 0.5, y - w * drop * 0.8, z], [0, y - w * drop, z + 0.01], [w * 0.5, y - w * drop * 0.8, z], [w, y, z - w * 0.35]], r, { seg: 10, sides: 6 }), { c, jitter: 0 });
const daisy = (p, s, c = '#ffffff', r = [0, 0, 0]) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(s, s, s)); return [...Array(8)].map((_, i) => part(petal(0.5, 0.3, { seg: 2, curl: 0.1, width: (u) => Math.sin(Math.PI * (0.12 + 0.76 * u)) }), { c, jitter: 0 }).applyMatrix4(new THREE.Matrix4().makeRotationZ(i * 0.785))).concat(part(ball(0.17, 10), { s: [1, 1, 0.6], c: '#ffb52e', top: '#ffdc52', jitter: 0 })).map((g) => g.applyMatrix4(m)); };

export function cow() {
  const spot = (x, y, z, c) => { const n = noise3(x * 1.25 + 4.2, y * 1.3 + 1.1, z * 1.15 + 2.3), m = smooth(0.2, 0.27, n) * smooth(0.75, 0.95, y); return c.lerp(col('#8a4b2c'), z > 1.5 ? 0 : m); };
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 1.5, 0], ...legBones(0.48, 0.78, -0.8, 1.15), neck: ['body', 0, 1.85, 0.95], head: ['neck', 0, 2.3, 1.45], jaw: ['head', 0, 2.02, 1.7], earL: ['head', -0.42, 2.62, 1.45], earR: ['head', 0.42, 2.62, 1.45], eyeL: ['head', -0.25, 2.62, 1.9], eyeR: ['head', 0.25, 2.62, 1.9], tail: ['body', 0, 1.95, -1.25], tail2: ['tail', 0.1, 1.25, -1.55] },
    clay: [
      { e: [0, 1.5, 0.1], r: [0.86, 0.8, 1.05], c: '#fff3e4', top: '#ffffff', b: 'body', k: 0.35 }, { e: [0, 1.52, -0.65], r: [0.82, 0.8, 0.8], c: '#fff3e4', top: '#ffffff', b: 'body', k: 0.35 }, { e: [0, 1.55, 0.75], r: [0.74, 0.76, 0.66], c: '#fff3e4', top: '#ffffff', b: 'body', k: 0.35 },
      { a: [0, 1.75, 0.95], z: [0, 2.3, 1.4], r: [0.52, 0.42], c: '#fff3e4', top: '#fff', b: 'neck', k: 0.25 },
      ...legs4(0.48, 0.78, -0.8, 1.0, 0.24, '#fff3e4', '#5b3a2e'),
      { e: [0, 2.45, 1.52], r: [0.5, 0.5, 0.48], c: '#fff6ea', top: '#fff', b: 'head', k: 0.2 }, { e: [0, 2.14, 1.98], r: [0.45, 0.32, 0.34], c: '#ff9fa5', top: '#ffc2bd', b: 'head', k: 0.14 }, { e: [0, 1.98, 1.93], r: [0.34, 0.2, 0.28], c: '#ff9fa5', top: '#ffb3b0', b: 'jaw', k: 0.05 },
      ...mir((s) => [{ e: [s * 0.68, 2.6, 1.42], r: [0.32, 0.16, 0.09], rot: [0.2, 0, -s * 0.35], c: '#8a4b2c', top: '#a5603a', b: s < 0 ? 'earL' : 'earR', k: 0.08 }, { a: [s * 0.24, 2.9, 1.42], z: [s * 0.4, 3.12, 1.44], r: [0.1, 0.055], c: '#e8c48c', top: '#fff0cf', b: 'head', k: 0.05 }]),
      { e: [0, 0.78, -0.45], r: [0.36, 0.25, 0.36], c: '#ff9fa5', top: '#ffb8b4', b: 'body', k: 0.12 }, ...mir((s) => [0.16, -0.16].map((z) => ({ a: [s * 0.14, 0.62, -0.45 + z], z: [s * 0.15, 0.5, -0.45 + z], r: [0.07, 0.055], c: '#ff8d97', b: 'body', k: 0.05 }))),
      { a: [0, 1.98, -1.32], z: [0.1, 1.25, -1.58], r: [0.09, 0.06], c: '#fff3e4', b: 'tail', k: 0.08 }, { e: [0.12, 1.02, -1.62], r: [0.14, 0.24, 0.14], c: '#6e3a24', top: '#8a4b2c', b: 'tail2', k: 0.06 },
      { e: [0, 2.93, 1.5], r: [0.22, 0.14, 0.2], c: '#8a4b2c', top: '#b06a3f', b: 'head', k: 0.1 }, { e: [0.12, 2.86, 1.7], r: [0.12, 0.1, 0.1], c: '#8a4b2c', top: '#a5603a', b: 'head', k: 0.1 },
    ],
    res: 0.075, k: 0.16, paint: spot,
    parts: [['eyeL', eyeParts([-0.25, 2.62, 1.9], 0.155, { side: -1, lash: true })], ['eyeR', eyeParts([0.25, 2.62, 1.9], 0.155, { side: 1, lash: true })],
      ['head', mir((s) => [part(ball(0.06, 10), { p: [s * 0.17, 2.24, 2.27], s: [0.8, 1.1, 0.6], c: '#8e3b47', ...J0 }), cheek(s * 0.4, 2.38, 1.86, 0.11, '#ffab9f')]), daisy([0.42, 2.9, 1.66], 0.34, '#ffffff', [-0.2, 0.5, 0])],
      ['jaw', part(tube([[0.18, 1.98, 2.17], [0.42, 1.95, 2.3], [0.66, 2.08, 2.34]], 0.018, { seg: 6, sides: 5 }), { c: '#4a9a3a', ...J0 }), daisy([0.7, 2.12, 2.36], 0.3, '#ff7fb2', [0, 0.4, 0])],
      ['neck', part(tube([...Array(13)].map((_, i) => { const a = i / 12 * 6.283; return [Math.sin(a) * 0.53, 1.93 + Math.cos(a) * 0.22, 1.24 - Math.cos(a) * 0.42]; }), 0.055, { seg: 28, sides: 7 }), { c: '#d8322f', top: '#ff5a48', ...J0 }), part(lathe([[0.02, 0], [0.19, 0.0], [0.2, 0.06], [0.13, 0.2], [0.09, 0.3], [0, 0.33]], { seg: 14, steps: 12 }), { p: [0, 1.36, 1.72], c: '#e09a1c', top: '#ffd95a', ...J0 }), part(ball(0.055, 8), { p: [0, 1.35, 1.72], c: '#8a5a10', ...J0 })]],
  });
}

export function sheep(seed = 1, lod = 1) {
  const r = rng(seed), wool = []; for (let i = 0; i < 34; i++) { const y = 1 - 2 * (i + 0.5) / 34, a = i * 2.39996, q = Math.sqrt(1 - y * y); wool.push({ e: [Math.cos(a) * q * 0.6, 1.12 + y * 0.52, Math.sin(a) * q * 0.82 - 0.05], r: r.range(0.27, 0.34), c: '#f3e3d3', top: '#fffdf6', b: 'body', k: 0.07 }); }
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 1.1, 0], ...legBones(0.33, 0.45, -0.5, 0.75), head: ['body', 0, 1.42, 0.85], earL: ['head', -0.3, 1.55, 1.0], earR: ['head', 0.3, 1.55, 1.0], eyeL: ['head', -0.17, 1.56, 1.33], eyeR: ['head', 0.17, 1.56, 1.33], tail: ['body', 0, 1.2, -0.95] },
    clay: [{ e: [0, 1.1, 0], r: [0.68, 0.6, 0.85], c: '#f3e3d3', b: 'body' }, ...wool, ...legs4(0.33, 0.45, -0.5, 0.7, 0.13, '#6b4a48', '#3d2a2e'),
      { e: [0, 1.42, 1.05], r: [0.33, 0.38, 0.36], c: '#6b4a48', top: '#8a6460', b: 'head', k: 0.1 }, { e: [0, 1.24, 1.3], r: [0.24, 0.2, 0.2], c: '#7d5854', top: '#96706a', b: 'head', k: 0.12 },
      ...mir((s) => ({ e: [s * 0.48, 1.5, 0.98], r: [0.24, 0.11, 0.08], rot: [0.2, 0, -s * 0.45], c: '#6b4a48', top: '#8a6460', b: s < 0 ? 'earL' : 'earR', k: 0.06 })),
      ...[[0, 1.86, 1.0], [-0.2, 1.8, 0.95], [0.2, 1.8, 0.95], [0, 1.9, 1.14]].map((e) => ({ e, r: 0.17, c: '#f6e8da', top: '#fffdf6', b: 'head', k: 0.06 })), { e: [0, 1.2, -0.98], r: [0.17, 0.2, 0.17], c: '#f3e3d3', top: '#fffdf6', b: 'tail', k: 0.05 }],
    res: 0.075 * lod, k: 0.1,
    parts: [['eyeL', eyeParts([-0.17, 1.55, 1.31], 0.12, { side: -1, iris: '#3f7a4a' })], ['eyeR', eyeParts([0.17, 1.55, 1.31], 0.12, { side: 1, iris: '#3f7a4a' })], ['head', part(ball(0.075, 10), { p: [0, 1.32, 1.49], s: [1.2, 0.75, 0.7], c: '#ff9a9a', ...J0 }), smile(1.2, 1.5, 0.1, 0.014, '#3d2226'), mir((s) => cheek(s * 0.27, 1.36, 1.3, 0.07, '#ff9f97'))]],
  });
}

export function pig() {
  const mud = (x, y, z, c) => c.lerp(col('#7a4a30'), smooth(0.05, 0.16, noise3(x * 1.7 + 1, y * 1.7, z * 1.7 + 6) - smooth(0.25, 1.15, y) * 0.62 + 0.12));
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 0.85, 0], ...legBones(0.38, 0.5, -0.5, 0.55), head: ['body', 0, 1.1, 0.75], snout: ['head', 0, 1.05, 1.35], earL: ['head', -0.28, 1.55, 0.95], earR: ['head', 0.28, 1.55, 0.95], eyeL: ['head', -0.22, 1.32, 1.3], eyeR: ['head', 0.22, 1.32, 1.3], tail: ['body', 0, 1.1, -1.05] },
    clay: [{ e: [0, 0.88, -0.1], r: [0.74, 0.7, 0.98], c: '#f58a9b', top: '#ffb9bd', b: 'body', k: 0.2 }, ...legs4(0.38, 0.5, -0.5, 0.5, 0.17, '#f58a9b', '#a8505f'),
      { e: [0, 1.14, 0.88], r: [0.55, 0.52, 0.5], c: '#f58a9b', top: '#ffbdc0', b: 'head', k: 0.22 }, { a: [0, 1.04, 1.25], z: [0, 1.04, 1.46], r: [0.25, 0.235], c: '#ff9fa9', top: '#ffb7bb', b: 'snout', k: 0.08 },
      ...mir((s) => [{ e: [s * 0.36, 1.62, 0.98], r: [0.19, 0.25, 0.07], rot: [0.55, s * 0.25, -s * 0.5], c: '#ef7288', top: '#ffa3ac', b: s < 0 ? 'earL' : 'earR', k: 0.06 }])],
    res: 0.07, k: 0.12, paint: mud,
    parts: [['eyeL', eyeParts([-0.21, 1.34, 1.27], 0.12, { side: -1, iris: '#3a6ea8' })], ['eyeR', eyeParts([0.21, 1.34, 1.27], 0.12, { side: 1, iris: '#3a6ea8' })],
      ['snout', mir((s) => part(ball(0.055, 10), { p: [s * 0.09, 1.06, 1.68], s: [0.8, 1.25, 0.4], c: '#a83e55', ...J0 }))], ['head', smile(0.84, 1.3, 0.2, 0.022, '#9c3a4c'), mir((s) => cheek(s * 0.4, 1.12, 1.2, 0.1, '#ff6f85'))],
      ['tail', part(tube([...Array(16)].map((_, i) => [Math.sin(i * 0.85) * 0.11, 1.12 + Math.cos(i * 0.85) * 0.11, -1.03 - i * 0.021]), (t) => 0.05 - 0.02 * t, { seg: 36, sides: 7 }), { c: '#f58a9b', top: '#ffb0b6', ...J0 })]],
  });
}

export function hen() {
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 0.62, 0], legL: ['root', -0.16, 0.4, 0], legR: ['root', 0.16, 0.4, 0], neck: ['body', 0, 0.85, 0.3], head: ['neck', 0, 1.22, 0.42], eyeL: ['head', -0.14, 1.28, 0.55], eyeR: ['head', 0.14, 1.28, 0.55], wingL: ['body', -0.4, 0.85, 0.1], wingR: ['body', 0.4, 0.85, 0.1], tail: ['body', 0, 0.85, -0.4] },
    clay: [{ e: [0, 0.66, 0], r: [0.44, 0.4, 0.52], c: '#e0803c', top: '#ffb35c', b: 'body', k: 0.15 }, { a: [0, 0.8, 0.2], z: [0, 1.2, 0.4], r: [0.34, 0.22], c: '#f0a050', top: '#ffd28a', b: 'neck', k: 0.15 }, { e: [0, 1.25, 0.42], r: [0.24, 0.24, 0.23], c: '#ffc678', top: '#ffe0a8', b: 'head', k: 0.1 },
      ...[[-0.14, 1.12, -0.62], [0, 1.25, -0.62], [0.14, 1.12, -0.62]].map((z, i) => ({ a: [0, 0.72, -0.35], z, r: [0.2, 0.13], c: ['#8a3f2a', '#a84f2e', '#8a3f2a'][i], top: '#c96a38', b: 'tail', k: 0.05 })),
      ...mir((s) => ({ e: [s * 0.42, 0.7, -0.02], r: [0.1, 0.25, 0.36], rot: [0.25, 0, s * 0.12], c: '#c4602c', top: '#ee9246', b: s < 0 ? 'wingL' : 'wingR', k: 0.04 })),
      ...[[0, 1.56, 0.42, 0.1], [0, 1.52, 0.55, 0.08], [0, 1.5, 0.29, 0.085]].map(([x, y, z, r]) => ({ e: [x, y, z], r: [0.055, r * 1.2, r], c: '#d81f2f', top: '#ff4a48', b: 'head', k: 0.04 })), ...mir((s) => ({ e: [s * 0.05, 1.03, 0.62], r: [0.045, 0.09, 0.05], c: '#d81f2f', b: 'head', k: 0.03 }))],
    res: 0.05, k: 0.08,
    parts: [['eyeL', eyeParts([-0.14, 1.3, 0.56], 0.075, { side: -1, turn: 0.6 })], ['eyeR', eyeParts([0.14, 1.3, 0.56], 0.075, { side: 1, turn: 0.6 })], ['head', part(new THREE.ConeGeometry(0.09, 0.2, 10), { p: [0, 1.21, 0.74], r: [Math.PI / 2 + 0.15, 0, 0], s: [1.1, 1, 0.8], c: '#f59a1a', top: '#ffc23e', ...J0 })],
      ...['L', 'R'].map((n, i) => { const x = i ? 0.16 : -0.16; return ['leg' + n, part(cyl(0.035, 0.035, 0.36, 7), { p: [x, 0.22, 0], c: '#f0921e', ...J0 }), [-0.5, 0, 0.5].map((a) => part(ball(0.05, 7), { p: [x + Math.sin(a) * 0.1, 0.035, 0.03 + Math.cos(a) * 0.1], r: [0, a, 0], s: [0.7, 0.6, 2], c: '#f0921e', ...J0 }))]; })],
  });
}
const mapEyes = (z, y, x, r, t = 0.5) => mir((s) => beadEye([s * x, y, z], r, s, t));
/** Small ones, unskinned, for instancing. */
export const chickGeo = () => join([sculpt([{ e: [0, 0.27, 0], r: [0.24, 0.23, 0.25], c: '#ffc62e', top: '#ffe66a' }, { e: [0, 0.52, 0.07], r: 0.18, c: '#ffd23e', top: '#fff08a' }, { a: [0, 0.32, -0.2], z: [0, 0.4, -0.32], r: [0.09, 0.03], c: '#ffc62e' }, ...mir((s) => ({ e: [s * 0.22, 0.29, -0.02], r: [0.05, 0.11, 0.14], rot: [0.3, 0, s * 0.3], c: '#f7b21c', top: '#ffd84a', k: 0.03 })), { a: [0, 0.68, 0.07], z: [0.02, 0.76, 0.03], r: [0.035, 0.015], c: '#ffe66a', k: 0.03 }], { res: 0.08, k: 0.06 }),
  mapEyes(0.2, 0.56, 0.09, 0.034), part(new THREE.ConeGeometry(0.045, 0.1, 8), { p: [0, 0.49, 0.27], r: [Math.PI / 2, 0, 0], c: '#ff8a1e', ...J0 }), mir((s) => part(ball(0.05, 6), { p: [s * 0.09, 0.025, 0.05], s: [0.8, 0.5, 1.5], c: '#ff8a1e', ...J0 }))]);
export const duckGeo = (baby) => { const a = baby ? '#ffcf3a' : '#fff6ea', t = baby ? '#fff08a' : '#ffffff';
  return join([sculpt([{ e: [0, 0.22, 0], r: [0.42, 0.32, 0.62], c: a, top: t, k: 0.12 }, { a: [0, 0.34, -0.45], z: [0, 0.6, -0.72], r: [0.22, 0.05], c: a, top: t, k: 0.12 }, { a: [0, 0.35, 0.34], z: [0, 0.82, 0.42], r: [0.22, 0.17], c: a, top: t, k: 0.12 }, { e: [0, 0.95, 0.46], r: baby ? [0.3, 0.29, 0.29] : [0.25, 0.25, 0.27], c: a, top: t, k: 0.08 },
    ...mir((s) => ({ e: [s * 0.38, 0.36, -0.1], r: [0.09, 0.2, 0.42], rot: [0.22, 0, s * 0.15], c: baby ? '#f5b52a' : '#e6dccb', top: t, k: 0.03 }))], { res: baby ? 0.112 : 0.08, k: 0.08 }), mapEyes(baby ? 0.7 : 0.66, 1.03, baby ? 0.155 : 0.14, baby ? 0.062 : 0.058), part(ball(0.13, 10), { p: [0, 0.9, 0.76], s: [1, 0.42, 1.25], c: '#ff8414', top: '#ffa938', ...J0 }), !baby && part(tube([...Array(9)].map((_, i) => [Math.sin(i * 0.785) * 0.2, 0.68, 0.4 + Math.cos(i * 0.785) * 0.2]), 0.045, { seg: 16, sides: 6 }), { c: '#3c8fe0', top: '#66b6ff', ...J0 })]); };
export const frogGeo = () => join([sculpt([{ e: [0, 0.24, 0], r: [0.3, 0.22, 0.32], c: '#3fa83e', top: '#8fe04e' }, { e: [0, 0.4, 0.14], r: [0.27, 0.17, 0.22], c: '#4fb844', top: '#9be85a' }, ...mir((s) => [{ e: [s * 0.15, 0.56, 0.16], r: 0.105, c: '#5cc64a', top: '#9be85a', k: 0.05 }, { e: [s * 0.32, 0.12, -0.08], r: [0.14, 0.11, 0.24], rot: [0, s * 0.5, 0], c: '#3fa83e', top: '#7ed64a' }, { a: [s * 0.2, 0.2, 0.22], z: [s * 0.25, 0.04, 0.34], r: [0.06, 0.055], c: '#4fb844' }]), { e: [0, 0.2, 0.16], r: [0.21, 0.17, 0.19], c: '#fff3b8', k: 0.03 }], { res: 0.05, k: 0.07 }), mapEyes(0.24, 0.59, 0.15, 0.065, 0.3), smile(0.41, 0.365, 0.16, 0.012, '#256b2e', 0.3)]);
export const owlGeo = () => join([sculpt([{ e: [0, 0.5, 0], r: [0.4, 0.5, 0.36], c: '#8a5a3a', top: '#b98452' }, { e: [0, 0.95, 0.03], r: [0.42, 0.34, 0.34], c: '#a06c44', top: '#c8935c' }, ...mir((s) => [{ e: [s * 0.18, 0.96, 0.24], r: [0.2, 0.21, 0.12], c: '#ffe9c4', k: 0.04 }, { a: [s * 0.24, 1.18, 0.05], z: [s * 0.33, 1.38, 0.05], r: [0.1, 0.03], c: '#8a5a3a' }, { e: [s * 0.38, 0.52, -0.02], r: [0.1, 0.34, 0.25], rot: [0, 0, s * 0.12], c: '#6e452c', top: '#8f6040', k: 0.03 }]), { e: [0, 0.45, 0.2], r: [0.27, 0.34, 0.2], c: '#ffe0ae', top: '#fff0cf', k: 0.05 }], { res: 0.07, k: 0.09 }), mir((s) => eyeParts([s * 0.18, 0.98, 0.33], 0.125, { side: s, turn: 0.15, iris: '#e8941a' })), part(new THREE.ConeGeometry(0.06, 0.16, 8), { p: [0, 0.86, 0.4], r: [2.6, 0, 0], c: '#f59a1a', ...J0 })]);

const snoutDog = (main, light, dark, extra = {}) => ({ main, light, dark, ...extra });
export const DOG = snoutDog('#c9793a', '#fff4e4', '#8a4a26', { floppy: true, scarf: '#2f86d8' }), FOX = snoutDog('#f0742a', '#fff4e4', '#5a2c22', { scarf: '#38b28a' });
/** Dog or fox, sitting upright: front paws free to steer or hold a string. */
export function pup({ main, light, dark, floppy, scarf }) {
  const M = col(main).offsetHSL(0.01, 0, 0.07);
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 0.45, 0], head: ['body', 0, 1.22, 0.05], earL: ['head', -0.3, 1.75, 0], earR: ['head', 0.3, 1.75, 0], eyeL: ['head', -0.17, 1.56, 0.42], eyeR: ['head', 0.17, 1.56, 0.42], armL: ['body', -0.3, 0.98, 0.1], armR: ['body', 0.3, 0.98, 0.1], tail: ['root', 0, 0.3, -0.35], tail2: ['tail', 0, 0.55, -0.85] },
    clay: [{ e: [0, 0.55, 0], r: [0.42, 0.55, 0.4], c: main, top: M, b: 'body', k: 0.15 }, { e: [0, 0.62, 0.2], r: [0.28, 0.42, 0.25], c: light, b: 'body', k: 0.05 }, { e: [0, 1.5, 0.05], r: [0.46, 0.42, 0.4], c: main, top: M, b: 'head', k: 0.1 },
      { e: [0, 1.35, 0.36], r: [0.25, 0.19, 0.3], c: light, b: 'head', k: 0.09 }, ...mir((s) => [{ e: [s * 0.27, 1.33, 0.2], r: [0.2, 0.18, 0.2], c: light, b: 'head', k: 0.06 }, { e: [s * 0.3, 0.2, 0.22], r: [0.19, 0.18, 0.36], c: main, top: M, b: 'root', k: 0.08 }, { e: [s * 0.32, 0.12, 0.52], r: [0.13, 0.11, 0.17], c: light, b: 'root', k: 0.05 },
        { a: [s * 0.33, 0.95, 0.12], z: [s * 0.36, 0.66, 0.5], r: [0.13, 0.11], c: main, b: s < 0 ? 'armL' : 'armR', k: 0.08 }, { e: [s * 0.36, 0.64, 0.56], r: 0.13, c: floppy ? light : dark, b: s < 0 ? 'armL' : 'armR', k: 0.05 },
        floppy ? { e: [s * 0.45, 1.5, 0.02], r: [0.1, 0.32, 0.19], rot: [0, 0, s * 0.28], c: dark, top: '#a35c32', b: s < 0 ? 'earL' : 'earR', k: 0.06 } : { a: [s * 0.27, 1.78, 0.02], z: [s * 0.36, 2.12, 0], r: [0.17, 0.05], c: main, top: dark, b: s < 0 ? 'earL' : 'earR', k: 0.07 }]),
      floppy ? { a: [0, 0.25, -0.35], z: [0, 0.75, -0.75], r: [0.12, 0.07], c: main, b: 'tail' } : { a: [0, 0.25, -0.35], z: [0, 0.5, -0.8], r: [0.16, 0.24], c: main, top: M, b: 'tail' }, !floppy && { a: [0, 0.55, -0.85], z: [0, 0.95, -1.0], r: [0.24, 0.07], c: main, top: light, b: 'tail2', k: 0.1 }],
    res: 0.062, k: 0.1, paint: floppy ? (x, y, z, c) => c.lerp(col(dark), smooth(0.02, 0.08, 0.2 - Math.hypot(x - 0.17, y - 1.58, (z - 0.35) * 0.7)) * 0.9) : null,
    parts: [['eyeL', eyeParts([-0.17, 1.57, 0.41], 0.11, { side: -1 })], ['eyeR', eyeParts([0.17, 1.57, 0.41], 0.11, { side: 1 })], ['head', part(ball(0.085, 12), { p: [0, 1.44, 0.65], s: [1.15, 0.85, 0.8], c: '#0b070b', ...J0 }), smile(1.27, 0.62, 0.13, 0.016, '#5a2a2a', 0.5), part(ball(0.075, 10), { p: [0.02, 1.19, 0.58], s: [1, 1.2, 0.5], c: '#ff7f8c', ...J0 }), mir((s) => cheek(s * 0.36, 1.38, 0.36, 0.075, '#ff9a80'))],
      ['body', part(tube([...Array(11)].map((_, i) => [Math.sin(i * 0.628) * 0.32, 1.08, 0.03 + Math.cos(i * 0.628) * 0.3]), 0.085, { seg: 24, sides: 8 }), { c: scarf, top: scarf, ...J0 }), part(puffy([[-0.17, 0.05], [0.17, 0.05], [0.02, -0.3]], { depth: 0.05, bevel: 0.03, curveSegments: 14 }), { p: [0, 1.02, 0.4], r: [0.25, 0, 0], c: scarf, ...J0 })]],
  });
}

export function bunny(c = '#d9b48a', t = '#f2d8b4') {
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 0.35, 0], head: ['body', 0, 0.85, 0.05], earL: ['head', -0.13, 1.18, 0], earR: ['head', 0.13, 1.18, 0], eyeL: ['head', -0.15, 1.02, 0.28], eyeR: ['head', 0.15, 1.02, 0.28], armL: ['body', -0.22, 0.62, 0.15], armR: ['body', 0.22, 0.62, 0.15] },
    clay: [{ e: [0, 0.4, 0], r: [0.32, 0.42, 0.3], c, top: t, b: 'body', k: 0.12 }, { e: [0, 0.42, 0.14], r: [0.21, 0.3, 0.2], c: '#fff6e8', b: 'body', k: 0.05 }, { e: [0, 0.97, 0.05], r: [0.35, 0.32, 0.31], c, top: t, b: 'head', k: 0.08 }, { e: [0, 0.87, 0.29], r: [0.17, 0.11, 0.1], c: '#fff6e8', b: 'head', k: 0.05 },
      ...mir((s) => [{ a: [s * 0.13, 1.2, 0], z: [s * 0.22, 1.72, -0.05], r: [0.09, 0.115], c, top: t, b: s < 0 ? 'earL' : 'earR', k: 0.06 }, { e: [s * 0.195, 1.55, 0.05], r: [0.055, 0.23, 0.05], rot: [0.08, 0, -s * 0.16], c: '#ff9fae', b: s < 0 ? 'earL' : 'earR', k: 0.03 }, { a: [s * 0.25, 0.62, 0.15], z: [s * 0.19, 0.48, 0.34], r: [0.095, 0.085], c, top: t, b: s < 0 ? 'armL' : 'armR', k: 0.05 }, { e: [s * 0.2, 0.08, 0.2], r: [0.13, 0.09, 0.24], c: t, b: 'root', k: 0.05 }]), { e: [0, 0.25, -0.33], r: 0.13, c: '#ffffff', b: 'body', k: 0.03 }],
    res: 0.055, k: 0.08,
    parts: [['eyeL', eyeParts([-0.15, 1.02, 0.29], 0.095, { side: -1, turn: 0.4 })], ['eyeR', eyeParts([0.15, 1.02, 0.29], 0.095, { side: 1, turn: 0.4 })], ['head', part(ball(0.045, 9), { p: [0, 0.945, 0.38], s: [1.2, 0.8, 0.7], c: '#ff7f95', ...J0 }), mir((s) => part(rbox(0.05, 0.08, 0.03, 0.01, 1), { p: [s * 0.027, 0.79, 0.375], c: '#ffffff', ...J0 })), mir((s) => cheek(s * 0.27, 0.9, 0.27, 0.055, '#ff9fa5'))]],
  });
}

/** Horse, front half only: he looks out of his stall. */
export function horse() {
  const c = '#a8683c', t = '#c98a55';
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 1.6, 0], neck: ['body', 0, 1.9, 0.4], head: ['neck', 0, 2.9, 0.95], earL: ['head', -0.18, 3.3, 0.85], earR: ['head', 0.18, 3.3, 0.85], eyeL: ['head', -0.27, 3.02, 1.12], eyeR: ['head', 0.27, 3.02, 1.12] },
    clay: [{ e: [0, 1.3, -0.4], r: [0.72, 0.85, 1.0], c, top: t, b: 'body', k: 0.3 }, { a: [0, 1.7, 0.15], z: [0, 2.8, 0.85], r: [0.55, 0.34], c, top: t, b: 'neck', k: 0.25 }, { e: [0, 2.95, 1.0], r: [0.34, 0.38, 0.42], c, top: t, b: 'head', k: 0.15 }, { a: [0, 2.8, 1.25], z: [0, 2.5, 1.62], r: [0.27, 0.27], c: '#ffe9d2', top: '#fff5e6', b: 'head', k: 0.14 }, { e: [0, 3.03, 1.36], r: [0.11, 0.3, 0.12], rot: [-0.5, 0, 0], c: '#fff5e6', b: 'head', k: 0.05 },
      ...mir((s) => ({ a: [s * 0.18, 3.28, 0.86], z: [s * 0.24, 3.55, 0.84], r: [0.1, 0.035], c, top: t, b: s < 0 ? 'earL' : 'earR', k: 0.05 })), ...[[3.38, 0.95], [3.3, 0.72], [3.08, 0.52], [2.8, 0.34], [2.5, 0.14], [2.2, -0.08]].map(([y, z], i) => ({ e: [i % 2 ? 0.05 : -0.05, y, z], r: [0.13, 0.24, 0.2], c: '#ffd98a', top: '#fff0bf', b: i < 2 ? 'head' : 'neck', k: 0.06 })), { e: [0.05, 3.32, 1.22], r: [0.13, 0.17, 0.12], c: '#ffd98a', top: '#fff0bf', b: 'head', k: 0.06 }],
    res: 0.09, k: 0.14,
    parts: [['eyeL', eyeParts([-0.27, 3.04, 1.17], 0.12, { side: -1, turn: 0.75, lash: true })], ['eyeR', eyeParts([0.27, 3.04, 1.17], 0.12, { side: 1, turn: 0.75, lash: true })], ['head', mir((s) => part(ball(0.05, 8), { p: [s * 0.12, 2.6, 1.87], s: [0.8, 1.2, 0.6], c: '#8a5548', ...J0 })), smile(2.36, 1.83, 0.14, 0.018, '#7a4538')]],
  });
}
export const catGeo = () => join([sculpt([...[...Array(9)].map((_, i) => { const a = -0.4 + i * 0.5; return { e: [Math.sin(a) * 0.34, 0.24, Math.cos(a) * 0.3], r: 0.27, c: '#ff9a3c', top: '#ffc06a' }; }), { e: [0.12, 0.36, 0.5], r: [0.3, 0.26, 0.26], c: '#ffa648', top: '#ffc878', k: 0.06 }, { e: [0.12, 0.27, 0.7], r: [0.15, 0.1, 0.1], c: '#fff4e4', k: 0.05 }, ...mir((s) => ({ a: [0.12 + s * 0.17, 0.52, 0.48], z: [0.12 + s * 0.23, 0.7, 0.46], r: [0.1, 0.025], c: '#ff9a3c', k: 0.05 })), { a: [-0.45, 0.14, 0.1], z: [-0.2, 0.12, 0.66], r: [0.1, 0.08], c: '#ff9a3c', top: '#fff4e4', k: 0.04 }], { res: 0.065, k: 0.1, paint: (x, y, z, c) => c.lerp(col('#e0701e'), smooth(0.2, 0.7, Math.sin(Math.atan2(x, z) * 9)) * smooth(0.2, 0.4, y) * 0.8) }),
  mir((s) => part(tube([[0.12 + s * 0.2, 0.4, 0.7], [0.12 + s * 0.13, 0.36, 0.755], [0.12 + s * 0.06, 0.4, 0.76]], 0.014, { seg: 8, sides: 5 }), { c: '#4a2316', ...J0 })), part(ball(0.035, 8), { p: [0.12, 0.31, 0.79], c: '#ff7f95', ...J0 })]);

/** Pig aviator: waist up, stands in a balloon basket. */
export function pilot() {
  return critter({
    bones: { root: [null, 0, 0, 0], body: ['root', 0, 0.5, 0], head: ['body', 0, 1.1, 0], earL: ['head', -0.35, 1.8, 0], earR: ['head', 0.35, 1.8, 0], eyeL: ['head', -0.22, 1.5, 0.5], eyeR: ['head', 0.22, 1.5, 0.5], armL: ['body', -0.5, 0.9, 0.1], armR: ['body', 0.5, 0.9, 0.1], scarf: ['body', 0.3, 1.0, -0.3] },
    clay: [{ e: [0, 0.45, 0], r: [0.58, 0.62, 0.5], c: '#c98644', top: '#e8a95c', b: 'body', k: 0.1 }, { e: [0, 1.45, 0], r: [0.6, 0.55, 0.54], c: '#f7909f', top: '#ffc0c2', b: 'head', k: 0.1 }, { e: [0, 1.62, -0.06], r: [0.625, 0.47, 0.56], c: '#8a4a2a', top: '#b06a3c', b: 'head', k: 0.03 }, { a: [0, 1.33, 0.45], z: [0, 1.33, 0.66], r: [0.25, 0.235], c: '#ff9fa9', top: '#ffb7bb', b: 'head', k: 0.08 },
      ...mir((s) => [{ e: [s * 0.45, 1.98, 0], r: [0.17, 0.22, 0.08], rot: [0.2, 0, -s * 0.6], c: '#ef7288', top: '#ffa3ac', b: s < 0 ? 'earL' : 'earR', k: 0.06 }, { a: [s * 0.5, 0.86, 0.1], z: s > 0 ? [0.95, 1.35, 0.2] : [-0.62, 0.62, 0.55], r: [0.18, 0.14], c: '#c98644', top: '#e8a95c', b: s < 0 ? 'armL' : 'armR', k: 0.08 }, { e: s > 0 ? [1.02, 1.5, 0.22] : [-0.62, 0.6, 0.62], r: 0.17, c: '#f7909f', top: '#ffb0b6', b: s < 0 ? 'armL' : 'armR', k: 0.05 }])],
    res: 0.07, k: 0.1,
    parts: [['eyeL', eyeParts([-0.22, 1.56, 0.47], 0.13, { side: -1, iris: '#3a6ea8' })], ['eyeR', eyeParts([0.22, 1.56, 0.47], 0.13, { side: 1, iris: '#3a6ea8' })],
      ['head', mir((s) => part(new THREE.TorusGeometry(0.17, 0.05, 8, 20), { p: [s * 0.2, 1.93, 0.4], r: [-0.75, s * 0.2, 0], c: '#ffd04a', ...J0 })), mir((s) => part(ball(0.155, 12), { p: [s * 0.2, 1.93, 0.4], r: [-0.75, s * 0.2, 0], s: [1, 1, 0.4], c: '#8fe3ff', top: '#d8f7ff', ...J0 })), mir((s) => part(ball(0.055, 8), { p: [s * 0.09, 1.35, 0.88], s: [0.8, 1.25, 0.4], c: '#a83e55', ...J0 })), smile(1.1, 0.5, 0.2, 0.024, '#9c3a4c'), mir((s) => cheek(s * 0.43, 1.32, 0.38, 0.1, '#ff6f85'))],
      ['body', part(new THREE.TorusGeometry(0.4, 0.13, 10, 24), { p: [0, 0.98, 0], r: [Math.PI / 2, 0, 0], c: '#e0302e', top: '#ff5a48', ...J0 })], ['scarf', part(tube([[0.25, 0.98, -0.35], [0.5, 1.02, -0.75], [0.6, 0.96, -1.2], [0.75, 1.05, -1.6]], 0.13, { seg: 16, sides: 8 }), { s: [1, 1, 1], c: '#e0302e', top: '#ff5a48', ...J0 })]],
  });
}
export { daisy, mapEyes, smile, cheek };
