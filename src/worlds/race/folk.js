// Animals: drivers, the starter, pit crew, elephant of the car wash, crowd. All face +Z, feet at y = 0.
import * as THREE from 'three';
import { clamp, TAU } from '../../kit.js';
import { P, ball, rbox, cyl, tube, mir, eyeParts, rig, tag, smile, sculpt, pack, flat, chequer, put } from './util.js';

const smallEye = ([x, y, z], r, side, iris, turn) => { const m = new THREE.Matrix4().makeRotationY(side * turn).setPosition(x, y, z), o = -side * 0.1 * r; return [P(ball(r, 12), { s: [0.94, 1.1, 0.55], c: '#ffffff', jitter: 0 }), P(ball(r * 0.7, 9), { p: [o, 0, r * 0.27], s: [1, 1.14, 0.5], c: iris, jitter: 0 }), P(ball(r * 0.46, 8), { p: [o, 0, r * 0.43], s: [1, 1.18, 0.5], c: '#060408', jitter: 0 }), P(ball(r * 0.23, 5), { p: [r * 0.2 + o, r * 0.36, r * 0.58], c: '#ffffff', jitter: 0 })].map((g) => g.applyMatrix4(m)); };
const KIND = {
  lion: { main: '#f7a93b', top: '#ffd075', light: '#fff1d6', dark: '#7a3b22', ear: 'round', mane: '#c4531f', iris: '#7a4a12' },
  bear: { main: '#95583a', top: '#bd7d50', light: '#f0c99c', dark: '#4a2620', ear: 'round', iris: '#5a3216' },
  frog: { main: '#3fb14c', top: '#90e058', light: '#fff4b8', dark: '#1d6a38', ear: 'none', iris: '#c8641a' },
  dog: { main: '#f4eee9', top: '#ffffff', light: '#ffffff', dark: '#3a3050', ear: 'floppy', earC: '#3a3050', iris: '#3a6ea8', spots: '#3a3050' },
  coon: { main: '#8a90bd', top: '#b7bde0', light: '#ffffff', dark: '#373257', ear: 'point', iris: '#3f7a4a', mask: '#373257' },
  monkey: { main: '#8d4f2c', top: '#b87141', light: '#ffd3a1', dark: '#5a2c1c', ear: 'side', iris: '#4a2b18' },
  bunny: { main: '#f3e2ea', top: '#ffffff', light: '#ffffff', dark: '#e0708c', ear: 'long', iris: '#7a4ac0' },
  cat: { main: '#ff9a4d', top: '#ffc27a', light: '#fff3e0', dark: '#c04f28', ear: 'point', iris: '#2f9a6a' },
  pig: { main: '#f58a9b', top: '#ffc0c4', light: '#ffb0b8', dark: '#a83e55', ear: 'point', iris: '#3a6ea8' },
  duck: { main: '#ffc62e', top: '#fff08a', light: '#fff3b8', dark: '#ff8414', ear: 'none', iris: '#3a2a18' },
  hippo: { main: '#7f8ff0', top: '#b0bcff', light: '#ffc4d6', dark: '#4a4fa8', ear: 'round', iris: '#3a2a68' },
};
/**
 * A chunky animal about 1.9 tall. o: p, s, base (bone it hangs on), arms 'wheel'|'up'|'down'|'wave', legs, helmet colour, cap colour, scarf
 * returns {bones, prims, parts} to spread into a rig()
 */
export function beast(kind, { p = [0, 0, 0], s = 1, base = 'body', own = false, arms = 'wheel', legs = false, helmet, cap, scarf, suit, bead = false, n = '' } = {}) {
  const K = KIND[kind], y0 = legs ? 0.28 : 0, q = ([x, y, z]) => [p[0] + x * s, p[1] + (y + y0) * s, p[2] + z * s], N = (b) => b + n, froggy = kind === 'frog';
  const bones = own ? { root: [null, 0, 0, 0], body: ['root', ...q([0, 0.35, 0])] } : {}, B = own ? 'body' : base;
  bones[N('head')] = [B, ...q([0, 1.05, 0])]; for (const [k, x] of [['L', -1], ['R', 1]]) { bones[N('arm' + k)] = [B, ...q([x * 0.36, 0.92, 0.04])]; bones[N('ear' + k)] = [N('head'), ...q(K.ear === 'long' ? [x * 0.2, 1.8, -0.05] : K.ear === 'floppy' ? [x * 0.42, 1.72, 0] : [x * 0.36, 1.8, 0])]; bones[N('eye' + k)] = [N('head'), ...q(froggy ? [x * 0.29, 1.86, 0.22] : [x * 0.2, 1.52, 0.42])]; if (legs) bones[N('leg' + k)] = [own ? 'root' : base, ...q([x * 0.2, 0.3, 0])]; }
  const E = (e, r, c, b, o = {}) => ({ e: q(e), r: Array.isArray(r) ? r.map((v) => v * s) : r * s, c, b, ...o, k: (o.k ?? 0.1) * s }), A = (a, z, r, c, b, o = {}) => ({ a: q(a), z: q(z), r: r.map((v) => v * s), c, b, ...o, k: (o.k ?? 0.1) * s });
  const shirt = suit ?? K.main, hd = N('head');
  const hand = { wheel: (x) => [x * 0.24, 0.82, 0.62], up: (x) => [x * 0.78, 1.62, 0.12], down: (x) => [x * 0.66, 0.42, 0.14], wave: (x) => (x > 0 ? [0.82, 1.58, 0.14] : [-0.66, 0.42, 0.14]) }[arms];
  const prims = [E([0, 0.58, 0], [0.42, 0.5, 0.37], shirt, B, { top: suit ?? K.top, k: 0.14 }), !suit && E([0, 0.54, 0.17], [0.29, 0.37, 0.25], K.light, B, { k: 0.04 }),
    E([0, 1.42, 0.02], froggy ? [0.56, 0.4, 0.46] : [0.53, 0.48, 0.46], K.main, hd, { top: K.top, k: 0.1 }),
    ...mir((x) => { const Lr = x < 0 ? 'L' : 'R', h = hand(x); return [A([x * 0.36, 0.9, 0.04], h, [0.15, 0.13], shirt, N('arm' + Lr), { top: suit ?? K.top, k: 0.08 }), E(h, 0.165, suit ? '#ffffff' : K.main, N('arm' + Lr), { top: suit ? '#fff' : K.top, k: 0.04 }),
      ...(legs ? [A([x * 0.2, 0.3, 0], [x * 0.22, -0.1, 0.02], [0.19, 0.17], shirt, N('leg' + Lr), { k: 0.08 }), E([x * 0.23, -0.17, 0.1], [0.17, 0.115, 0.25], suit ? '#ffffff' : K.dark, N('leg' + Lr), { k: 0.05 })] : [])]; })];
  const ex = [];
  if (K.ear === 'round') mir((x) => prims.push(E([x * 0.4, 1.83, -0.02], [0.18, 0.18, 0.1], K.main, N(x < 0 ? 'earL' : 'earR'), { top: K.top, k: 0.05 }), E([x * 0.4, 1.83, 0.06], [0.1, 0.1, 0.06], K.light, N(x < 0 ? 'earL' : 'earR'), { k: 0.02 })));
  if (K.ear === 'side') mir((x) => prims.push(E([x * 0.6, 1.46, -0.02], [0.17, 0.2, 0.09], K.main, N(x < 0 ? 'earL' : 'earR'), { top: K.top, k: 0.05 }), E([x * 0.62, 1.46, 0.05], [0.1, 0.13, 0.05], K.light, N(x < 0 ? 'earL' : 'earR'), { k: 0.02 })));
  if (K.ear === 'point') mir((x) => prims.push(A([x * 0.33, 1.72, 0], [x * 0.44, 2.05, 0], [0.18, 0.06], K.main, N(x < 0 ? 'earL' : 'earR'), { top: K.mask ?? K.top, k: 0.05 })));
  if (K.ear === 'floppy') mir((x) => prims.push(A([x * 0.42, 1.74, 0], [x * 0.68, 1.36, 0.04], [0.13, 0.19], K.earC, N(x < 0 ? 'earL' : 'earR'), { k: 0.05 })));
  if (K.ear === 'long') mir((x) => prims.push(A([x * 0.18, 1.78, -0.04], [x * 0.3, 2.42, -0.18], [0.12, 0.15], K.main, N(x < 0 ? 'earL' : 'earR'), { top: K.top, k: 0.05 }), A([x * 0.19, 1.9, 0.05], [x * 0.3, 2.38, -0.06], [0.05, 0.08], '#ff9db5', N(x < 0 ? 'earL' : 'earR'), { k: 0.02 })));
  if (K.mane) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; prims.push(E([Math.sin(a) * 0.56, 1.42 + Math.cos(a) * 0.53, -0.12], [0.24, 0.24, 0.24], K.mane, hd, { top: '#e87a30', k: 0.05 })); }
  if (K.mask) mir((x) => prims.push(E([x * 0.27, 1.49, 0.3], [0.21, 0.14, 0.17], K.mask, hd, { rot: [0, 0, -x * 0.35], k: 0.03 })));
  if (froggy) mir((x) => prims.push(E([x * 0.29, 1.84, 0.1], 0.21, K.main, hd, { top: K.top, k: 0.06 })));
  if (kind === 'monkey') prims.push(E([0, 1.48, 0.26], [0.4, 0.3, 0.24], K.light, hd, { k: 0.04 }));
  if (kind === 'duck') ex.push([hd, P(ball(0.2, 12), { p: q([0, 1.34, 0.52]), s: [1.25 * s, 0.4 * s, 1.1 * s], c: '#ff8414', top: '#ffb03a', g: 0.4 })]);
  else if (kind === 'pig') prims.push(A([0, 1.36, 0.4], [0, 1.36, 0.58], [0.2, 0.19], '#ff9fa9', hd, { k: 0.05 }));
  else if (kind === 'hippo') prims.push(E([0, 1.26, 0.42], [0.42, 0.28, 0.3], K.main, hd, { top: K.top, k: 0.1 }));
  else if (!froggy) prims.push(E([0, 1.29, 0.36], [0.26, 0.19, 0.22], K.light, hd, { k: 0.05 }));
  if (kind === 'coon' && legs) prims.push(...[0, 1, 2, 3, 4].map((i) => E([Math.sin(i * 0.5) * 0.12, 0.3 + i * i * 0.05, -0.4 - i * 0.16], 0.18 - Math.abs(i - 2) * 0.012, i % 2 ? K.dark : K.main, B, { k: 0.02 })));
  const J = { jitter: 0 }, eyeAt = (x) => froggy ? q([x * 0.29, 1.86, 0.24]) : q([x * 0.21, 1.51, 0.4]);
  for (const x of [-1, 1]) { ex.push([bead ? hd : N(x < 0 ? 'eyeL' : 'eyeR'), (bead ? [P(ball(0.1 * s, 7), { p: eyeAt(x), s: [0.9, 1.2, 0.6], c: '#120a18', g: 1, ...J }), P(ball(0.035 * s, 5), { p: [eyeAt(x)[0] + 0.03, eyeAt(x)[1] + 0.045, eyeAt(x)[2] + 0.055], c: '#ffffff', ...J })] : smallEye(eyeAt(x), (froggy ? 0.17 : 0.145) * s, x, K.iris, froggy ? 0.2 : 0.28)).map((g) => tag(g, 1))]); ex.push([hd, P(ball(0.1 * s, 8), { p: q([x * 0.4, 1.32, 0.3]), r: [0, x * 0.8, 0], s: [1, 0.7, 0.4], c: '#ff8f84', ...J })]); }
  if (!['duck', 'pig', 'frog', 'hippo'].includes(kind)) ex.push([hd, P(ball(0.08 * s, 10), { p: q([0, 1.4, 0.56]), s: [1.3, 0.85, 0.8], c: '#2a1626', g: 1, ...J })]);
  if (kind === 'pig' || kind === 'hippo') mir((x) => ex.push([hd, P(ball(0.05 * s, 7), { p: q(kind === 'pig' ? [x * 0.08, 1.36, 0.77] : [x * 0.2, 1.42, 0.64]), s: [0.8, 1.2, 0.5], c: K.dark, ...J })]));
  if (kind !== 'duck') ex.push([hd, smile((froggy ? 0.3 : 0.14) * s, q(froggy ? [0, 1.36, 0.45] : kind === 'hippo' ? [0, 1.2, 0.71] : kind === 'pig' ? [0, 1.14, 0.46] : [0, 1.27, 0.565]), { r: 0.022 * s, d: 0.5 })]);
  if (helmet) { const h = new THREE.SphereGeometry(0.58, 20, 9, 0, TAU, 0, Math.PI * 0.44); ex.push([hd, P(h, { p: q([0, 1.42, -0.05]), r: [-0.2, 0, 0], s: [s, 1.02 * s, 0.97 * s], c: helmet, g: 1, ...J }), P(new THREE.TorusGeometry(0.575, 0.05, 6, 26), { p: q([0, 1.52, -0.07]), r: [Math.PI / 2 - 0.2, 0, 0], s: [s, 0.97 * s, s], c: '#ffffff', g: 1, ...J }), P(rbox(0.2, 0.05, 1.0, 0.02, 1), { p: q([0, 1.985, -0.09]), r: [-0.2, 0, 0], s, c: '#ffffff', g: 1, ...J }),
    mir((x) => [P(ball(0.17, 12), { p: q([x * 0.19, 1.83, 0.33]), r: [-0.75, x * 0.3, 0], s: [1.05 * s, 0.85 * s, 0.4 * s], c: '#4ad2ff', top: '#d6fbff', g: 1, ...J }), P(new THREE.TorusGeometry(0.165, 0.04, 6, 16), { p: q([x * 0.19, 1.84, 0.34]), r: [-0.75, x * 0.3, 0], s: [1.05 * s, 0.85 * s, s], c: '#ffc83a', g: 1, ...J })])]); }
  if (cap) ex.push([hd, P(new THREE.SphereGeometry(0.5, 18, 8, 0, TAU, 0, Math.PI * 0.42), { p: q([0, 1.5, -0.04]), r: [-0.16, 0, 0], s: [s, 0.95 * s, s], c: cap, g: 0.3, ...J }), P(ball(0.36, 14), { p: q([0, 1.68, 0.46]), r: [0.12, 0, 0], s: [s, 0.13 * s, 0.85 * s], c: cap, g: 0.3, ...J }), P(ball(0.07, 8), { p: q([0, 1.98, -0.1]), s, c: '#ffffff', ...J })]);
  if (scarf) { ex.push([B, P(new THREE.TorusGeometry(0.3, 0.1, 8, 20), { p: q([0, 1.02, 0.02]), r: [Math.PI / 2 - 0.1, 0, 0], s: [1.1 * s, 1.05 * s, s], c: scarf, ...J })]); }
  const spots = K.spots && [[0.3, 1.7, 0.2, 0.13], [-0.33, 1.4, 0.35, 0.09], [0.1, 1.86, 0.1, 0.12], [-0.2, 0.8, 0.33, 0.1], [0.25, 0.5, 0.3, 0.12], [-0.1, 0.35, 0.36, 0.09], [0.5, 1.25, 0, 0.12], [-0.4, 1.7, -0.2, 0.16], [0.2, 1.6, -0.42, 0.16], [0.3, 0.8, -0.25, 0.14], [-0.2, 0.6, -0.33, 0.15]].map(([x, y, z, r]) => [...q([x, y, z]), r * s]), sc = new THREE.Color(K.spots ?? '#000');
  const paint = spots && ((x, y, z, c) => { for (const [a, b, d, r] of spots) if (Math.hypot(x - a, y - b, z - d) < r) return c.copy(sc); return c; });
  return { bones, prims: prims.flat(9).filter(Boolean), parts: ex, paint };
}
export const actor = (kind, o = {}, { res = 0.105, extra = [], bones = {} } = {}) => { const a = beast(kind, { own: true, legs: true, ...o }); return rig({ bones: { ...a.bones, ...bones }, prims: a.prims, parts: [...a.parts, ...extra], paint: a.paint, res, k: 0.1 }); };

/** cheering spectators as one static low-poly geometry each (instanced, they hop in the shader) */
export function fan(kind, hat) { const a = beast(kind, { own: true, arms: 'up', legs: true, bead: true, scarf: hat }); const g = pack(sculpt(a.prims, { res: 0.255, k: 0.1, paint: a.paint }), a.parts.map(([, ...l]) => l)); return g; }

/** The tortoise who starts the race: slow and proud, with a chequered flag. */
export function tortoise() {
  const bones = { root: [null, 0, 0, 0], body: ['root', 0, 0.6, 0], neck: ['body', 0, 1.55, 0.2], head: ['neck', 0, 2.2, 0.36], armL: ['body', -0.62, 1.4, 0.22], armR: ['body', 0.62, 1.4, 0.22], legL: ['root', -0.35, 0.5, 0], legR: ['root', 0.35, 0.5, 0], eyeL: ['head', -0.23, 2.5, 0.72], eyeR: ['head', 0.23, 2.5, 0.72], flag: ['armR', 1.12, 2.02, 0.5], flag2: ['flag', 1.3, 3.4, 0.5] };
  const g = '#7cc04c', gt = '#b4e36c', sh = '#c2662c', sht = '#f0a04c';
  const prims = [{ e: [0, 1.12, -0.24], r: [0.86, 0.96, 0.6], c: sh, top: sht, b: 'body', k: 0.06 }, { e: [0, 1.06, 0.12], r: [0.66, 0.8, 0.42], c: '#ffe3a0', top: '#fff4cc', b: 'body', k: 0.05 }, { a: [0, 1.5, 0.12], z: [0, 2.2, 0.34], r: [0.3, 0.26], c: g, top: gt, b: 'neck', k: 0.12 },
    { e: [0, 2.44, 0.42], r: [0.46, 0.43, 0.46], c: g, top: gt, b: 'head', k: 0.1 }, { e: [0, 2.28, 0.72], r: [0.33, 0.24, 0.26], c: '#a4d863', top: gt, b: 'head', k: 0.1 },
    ...mir((x) => [{ a: [x * 0.6, 1.42, 0.2], z: x > 0 ? [1.1, 1.98, 0.5] : [-0.92, 0.86, 0.42], r: [0.2, 0.17], c: g, top: gt, b: x < 0 ? 'armL' : 'armR', k: 0.1 }, { e: x > 0 ? [1.12, 2.02, 0.5] : [-0.96, 0.8, 0.44], r: 0.22, c: g, top: gt, b: x < 0 ? 'armL' : 'armR', k: 0.06 }, { a: [x * 0.36, 0.55, 0.05], z: [x * 0.4, 0.2, 0.12], r: [0.28, 0.24], c: g, top: gt, b: x < 0 ? 'legL' : 'legR', k: 0.12 }, { e: [x * 0.42, 0.13, 0.26], r: [0.24, 0.13, 0.32], c: g, top: gt, b: x < 0 ? 'legL' : 'legR', k: 0.08 }])];
  const paint = (x, y, z, c) => { if (z < -0.2 && y > 0.2) { const u = Math.sin(x * 6) * Math.sin(y * 6); if (Math.abs(u) < 0.13) c.multiplyScalar(0.6); } else if (z > 0.3 && y < 1.75 && Math.abs(x) < 0.6 && Math.abs(((y * 3.6) % 1) - 0.5) < 0.09) c.multiplyScalar(0.8); return c; };
  const wave = (x) => Math.sin(x * 4.2) * 0.1;
  return rig({ bones, prims, paint, res: 0.085, k: 0.1, parts: [['eyeL', eyeParts([-0.21, 2.54, 0.76], 0.155, { side: -1, iris: '#7a4a12' }).map((q) => tag(q, 1))], ['eyeR', eyeParts([0.21, 2.54, 0.76], 0.155, { side: 1, iris: '#7a4a12' }).map((q) => tag(q, 1))],
    ['head', smile(0.2, [0, 2.24, 0.965], { r: 0.024, d: 0.45 }), mir((x) => [P(ball(0.1, 8), { p: [x * 0.36, 2.3, 0.72], r: [0, x * 0.7, 0], s: [1, 0.7, 0.4], c: '#ff9a78' }), P(ball(0.028, 6), { p: [x * 0.07, 2.4, 0.965], c: '#3f7a34' })]), // cap and headphones
      P(new THREE.SphereGeometry(0.47, 18, 8, 0, TAU, 0, Math.PI * 0.42), { p: [0, 2.6, 0.34], r: [-0.3, 0, 0], c: '#e8283c', top: '#ff5a50', g: 0.4 }), P(ball(0.34, 14), { p: [0, 2.84, 0.74], r: [-0.12, 0, 0], s: [1, 0.13, 0.85], c: '#ffffff', g: 0.4 }), mir((x) => P(cyl(0.19, 0.19, 0.16, 16), { p: [x * 0.5, 2.46, 0.38], r: [0, 0, Math.PI / 2], c: '#3a7bff', top: '#3a7bff', g: 0.8 }))],
    ['body', P(new THREE.TorusGeometry(0.3, 0.12, 8, 22), { p: [0, 1.72, 0.2], r: [Math.PI / 2 + 0.25, 0, 0], s: [1.15, 1.1, 1], c: '#ffcf33', top: '#ffe37a' }), P(cyl(0.2, 0.2, 0.08, 18), { p: [0.24, 1.36, 0.55], r: [Math.PI / 2 - 0.2, 0, 0], c: '#ffcf33', g: 1 })],
    ['flag', P(cyl(0.05, 0.05, 2.7, 8), { p: [1.12, 2.5, 0.5], c: '#ffffff', g: 0.6 }), P(ball(0.1, 10), { p: [1.12, 3.9, 0.5], c: '#ffcf33', g: 1 })], ['flag2', put(chequer(1.9, 1.3, 6, 4, { bend: (x) => wave(x) }), [2.1, 3.18, 0.5])]] });
}

/** Elephant shower of the car wash. trunk bones t1..t4 */
export function elephant() {
  const c = '#6f9be8', t = '#a9c8ff', pk = '#ffb0c4', T = [[0, 2.0, 1.35], [0, 1.5, 1.95], [0, 1.45, 2.5], [0, 1.85, 2.95], [0, 2.4, 3.1]], bones = { root: [null, 0, 0, 0], body: ['root', 0, 1.2, 0], head: ['body', 0, 2.1, 0.6], earL: ['head', -0.75, 2.5, 0.6], earR: ['head', 0.75, 2.5, 0.6], eyeL: ['head', -0.42, 2.5, 1.36], eyeR: ['head', 0.42, 2.5, 1.36], t1: ['head', ...T[0]], t2: ['t1', ...T[1]], t3: ['t2', ...T[2]], t4: ['t3', ...T[3]], armL: ['body', -0.7, 1.5, 0.35], armR: ['body', 0.7, 1.5, 0.35] };
  const prims = [{ e: [0, 1.15, 0], r: [0.98, 1.0, 0.85], c, top: t, b: 'body', k: 0.2 }, { e: [0, 1.05, 0.36], r: [0.66, 0.72, 0.56], c: '#dbe8ff', top: '#fff', b: 'body', k: 0.08 }, { e: [0, 2.35, 0.62], r: [0.86, 0.78, 0.76], c, top: t, b: 'head', k: 0.18 },
    ...[0, 1, 2, 3].map((i) => ({ a: T[i], z: T[i + 1], r: [0.34 - i * 0.045, 0.3 - i * 0.045], c, top: t, b: 't' + (i + 1), k: 0.14 })), { e: [0, 2.5, 3.12], r: [0.24, 0.12, 0.24], c: pk, b: 't4', k: 0.05 },
    ...mir((x) => [{ e: [x * 1.12, 2.4, 0.42], r: [0.62, 0.72, 0.12], rot: [0, -x * 0.35, 0], c, top: t, b: x < 0 ? 'earL' : 'earR', k: 0.1 }, { e: [x * 1.14, 2.38, 0.53], r: [0.42, 0.52, 0.08], rot: [0, -x * 0.35, 0], c: pk, top: '#ffd0da', b: x < 0 ? 'earL' : 'earR', k: 0.03 }, { a: [x * 0.5, 0.6, 0.15], z: [x * 0.55, 0.3, 0.2], r: [0.4, 0.38], c, top: t, b: 'root', k: 0.12 }, { a: [x * 0.8, 1.5, 0.4], z: [x * 1.12, 0.95, 0.85], r: [0.27, 0.23], c, top: t, b: x < 0 ? 'armL' : 'armR', k: 0.12 }, { a: [x * 0.34, 1.98, 1.24], z: [x * 0.42, 1.78, 1.62], r: [0.11, 0.05], c: '#fff6e0', b: 'head', k: 0.03 }])];
  return rig({ bones, prims, res: 0.115, k: 0.14, parts: [['eyeL', eyeParts([-0.4, 2.56, 1.26], 0.2, { side: -1, iris: '#5a3a9a' }).map((q) => tag(q, 1))], ['eyeR', eyeParts([0.4, 2.56, 1.26], 0.2, { side: 1, iris: '#5a3a9a' }).map((q) => tag(q, 1))],
    ['head', mir((x) => P(ball(0.17, 10), { p: [x * 0.62, 2.18, 1.14], r: [0, x * 0.7, 0], s: [1, 0.7, 0.4], c: '#ff9fc0' })), P(new THREE.SphereGeometry(0.78, 22, 10, 0, TAU, 0, Math.PI * 0.36), { p: [0, 2.46, 0.56], r: [-0.1, 0, 0], c: '#ff5fa0', top: '#ff9ac8', g: 0.7 }), [...Array(12)].map((_, i) => P(ball(0.13, 8), { p: [Math.sin(i / 12 * TAU) * 0.7, 2.8 + Math.cos(i / 12 * TAU) * 0.07, 0.52 + Math.cos(i / 12 * TAU) * 0.68], c: '#ffffff', top: '#ffd8ec' }))],
    ['root', mir((x) => [-0.16, 0, 0.16].map((a) => P(ball(0.1, 8), { p: [x * 0.55 + a, 0.12, 0.56], c: '#fff6e0' })))], ['body', P(rbox(1.2, 1.1, 0.1, 0.05, 2), { p: [0, 0.98, 0.88], r: [-0.05, 0, 0], c: '#ffcf33', top: '#ffe37a', g: 0.5 }), P(ball(0.2, 12), { p: [0, 1.05, 0.95], s: [1, 1.2, 0.3], c: '#3fc4ff', g: 1 })]] });
}

/* ---------- shared idle life ---------- */
export function alive(b, t, seed, look = 0, n = '') {
  const c = (t + seed * 1.9 + 0.7) % 3.6, k = c < 0.17 ? Math.max(0.08, Math.abs(c - 0.085) / 0.085) : 1, h = b['head' + n]; if (b['eyeL' + n]) b['eyeL' + n].scale.y = b['eyeR' + n].scale.y = k;
  h.rotation.y = clamp(look, -1.15, 1.15) + Math.sin(t * 0.8 + seed) * 0.08; h.rotation.z = Math.sin(t * 1.3 + seed * 2) * 0.07; h.rotation.x = Math.sin(t * 1.9 + seed) * 0.04;
}
export { flat };
