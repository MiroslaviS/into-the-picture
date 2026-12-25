// The children of Rhyme Town: big heads, big eyes, simple clothes. All face +Z, feet at y = 0, about 2 units tall.
import * as THREE from 'three';
import { tube, smooth, noise3, TAU } from '../../kit.js';
import { part, ball, rbox, cyl, col, mir, eyeParts, sculpt, join, proto, cheek, smile, grin, J0, cone, torus, star, heart, petal } from './clay.js';

const side = (s, n) => n + (s < 0 ? 'L' : 'R');
/** fur, light, dark, inner ear, clothes: shirt, pants (dungarees) or dress; hat */
const KINDS = {
  bear: { fur: ['#a4602e', '#cf8a4a'], light: '#ffe2b8', inner: '#ff9f86', shirt: ['#ffffff', '#ffffff'], pants: ['#2f7fe8', '#6fb4ff'], ear: 'round', btn: '#ffd23f', iris: '#5a2f16' },
  bunny: { fur: ['#f0dfe6', '#ffffff'], light: '#ffffff', inner: '#ff9fc0', dress: ['#f2458c', '#ff8fbd'], shirt: ['#ffe14d', '#fff08a'], ear: 'long', iris: '#8a4fd0', lash: true, dots: '#ffffff' },
  elephant: { fur: ['#6f9fe0', '#a8d0ff'], light: '#c8e4ff', inner: '#ffa8c4', shirt: ['#ffb400', '#ffe04a'], pants: ['#e8324a', '#ff7466'], ear: 'fan', btn: '#ffffff', iris: '#2f4f9a' },
  tiger: { fur: ['#ff8a1c', '#ffb84a'], light: '#fff6e4', inner: '#ffb0a0', shirt: ['#ffffff', '#ffffff'], pants: ['#28a85a', '#7fe07a'], ear: 'round', btn: '#ffd23f', iris: '#2f8a4a', stripes: '#5a2a18' },
  panda: { fur: ['#efe9f2', '#ffffff'], light: '#ffffff', dark: '#33284a', inner: '#6a5a8a', shirt: ['#e8324a', '#ff6a5a'], ear: 'round', hoop: '#ffffff', iris: '#3a2a5a' },
  koala: { fur: ['#8f86c8', '#c4bdf0'], light: '#e8e2ff', inner: '#ffc4da', dress: ['#12a898', '#6fe8cc'], shirt: ['#ffffff', '#ffffff'], ear: 'fluff', iris: '#5a3a7a', lash: true },
  lion: { fur: ['#f5a92c', '#ffd66a'], light: '#fff0cc', inner: '#ff9f6a', shirt: ['#7a4fe0', '#b48cff'], pants: ['#1fa8d8', '#7fe0ff'], ear: 'round', mane: ['#c4501c', '#f58a34'], btn: '#ffffff', iris: '#7a3a14' },
  kitty: { fur: ['#ffb27a', '#ffd9ae'], light: '#fff6ea', inner: '#ff9fb0', dress: ['#7a4fe0', '#b894ff'], shirt: ['#ffffff', '#ffffff'], ear: 'point', iris: '#2f9a6a', lash: true, whisk: true },
  kitty2: { fur: ['#8fa4d8', '#c8d8ff'], light: '#f4f8ff', inner: '#ff9fc0', shirt: ['#ffffff', '#ffffff'], pants: ['#e8324a', '#ff7466'], ear: 'point', btn: '#ffd23f', iris: '#3a7ae0', whisk: true },
  kitty3: { fur: ['#fff0d8', '#ffffff'], light: '#ffffff', inner: '#ff9fb0', dress: ['#ff7a1c', '#ffc04a'], shirt: ['#ffffff', '#ffffff'], ear: 'point', iris: '#8a5ad0', lash: true, whisk: true },
  mouse: { fur: ['#b98a9a', '#e4bcc6'], light: '#ffe8ea', inner: '#ff9fb8', shirt: ['#2fbf9f', '#8ff0cc'], pants: ['#f57a1c', '#ffb14a'], ear: 'disc', btn: '#fff', iris: '#4a2a3a' },
  piggy: { fur: ['#ff8fa8', '#ffc0cc'], light: '#ffb0c0', inner: '#ff6f90', shirt: ['#ffffff', '#ffffff'], pants: ['#2fb0a0', '#80e8c8'], ear: 'flop', snout: true, btn: '#ffd23f', iris: '#4a5fa8' },
  hippo: { fur: ['#9a7ad8', '#cdb4ff'], light: '#e2d2ff', inner: '#ff9fc8', shirt: ['#ffffff', '#ffffff'], pants: ['#2458c8', '#5a94f8'], ear: 'tiny', big: true, cap: true, iris: '#3a2a7a', lash: true },
  farmer: { fur: ['#8a5a3a', '#b8845a'], light: '#ffe6c4', inner: '#e89a80', shirt: ['#e8324a', '#ff8066'], hoop: '#ffd6b0', pants: ['#2f6fd0', '#6aa8f0'], ear: 'round', straw: true, tache: true, btn: '#ffd23f', iris: '#3a2416' },
  lamb: { fur: ['#ffd9c4', '#fff0e2'], light: '#fff6ee', inner: '#ff9fa8', shirt: ['#fff4e8', '#ffffff'], ear: 'flop', wool: true, iris: '#4a3a7a', lash: true },
  teddyA: { fur: ['#c88a44', '#eebc74'], light: '#ffe8c0', inner: '#f5c890', ear: 'round', teddy: '#e8324a', iris: '#000' },
  teddyB: { fur: ['#e87a9a', '#ffb6c8'], light: '#ffe8ee', inner: '#ffd6e0', ear: 'round', teddy: '#2f7fe8', iris: '#000' },
  teddyC: { fur: ['#5fb0a8', '#a4e8dc'], light: '#e8fff8', inner: '#d0fff2', ear: 'round', teddy: '#ffb400', iris: '#000' },
};
export const KID_NAMES = Object.keys(KINDS);

export function kid(name, { res = 0.066 } = {}) {
  const K = KINDS[name], [f, t] = K.fur, L = K.light, limb = K.dark ?? f, limbT = K.dark ?? t, sh = K.shirt ?? K.fur, pt = K.pants ?? K.dress ?? sh, J = [], ex = [];
  const X = (o) => J.push(o), hy = 1.42;
  // body and clothes
  X({ e: [0, 0.78, 0], r: [0.33, 0.33, 0.3], c: sh[0], top: sh[1], b: 'body', k: 0.08 });
  if (K.dress) X({ e: [0, 0.5, 0], r: [0.47, 0.2, 0.44], c: pt[0], top: pt[1], b: 'body', k: 0.14 }), X({ e: [0, 0.72, 0.01], r: [0.355, 0.24, 0.325], c: pt[0], top: pt[1], b: 'body', k: 0.06 });
  else X({ e: [0, 0.52, 0], r: [0.39, 0.27, 0.35], c: pt[0], top: pt[1], b: 'body', k: 0.07 });
  if (K.teddy) X({ e: [0, 0.62, 0.16], r: [0.26, 0.3, 0.22], c: L, b: 'body', k: 0.05 });
  if (K.wool) for (let i = 0; i < 9; i++) X({ e: [Math.sin(i * 0.7) * 0.3, 0.62 + (i % 3) * 0.12, Math.cos(i * 0.7) * 0.27], r: 0.17, c: '#fff0e4', top: '#ffffff', b: 'body', k: 0.04 });
  // head
  const wide = K.big ? 1.06 : 1;
  X({ e: [0, hy, 0], r: [0.53 * wide, 0.48, 0.47], c: f, top: t, b: 'head', k: 0.06 }); X({ e: [0, hy - 0.16, 0.05], r: [0.5 * wide, 0.34, 0.42], c: f, top: t, b: 'head', k: 0.12 });
  if (K.big) X({ e: [0, hy - 0.2, 0.42], r: [0.46, 0.3, 0.32], c: L, b: 'head', k: 0.1 });
  else if (K.snout) X({ a: [0, hy - 0.1, 0.4], z: [0, hy - 0.1, 0.6], r: [0.2, 0.185], c: '#ff7f9c', top: '#ffa8ba', b: 'head', k: 0.05 });
  else if (K.ear !== 'fan') X({ e: [0, hy - 0.17, 0.36], r: [0.25, 0.185, 0.2], c: L, b: 'head', k: 0.06 });
  else { const T = [[0, hy - 0.06, 0.42], [0, hy - 0.2, 0.68], [0.03, hy - 0.42, 0.78], [0.08, hy - 0.5, 0.98], [0.1, hy - 0.36, 1.1]]; for (let i = 0; i < 4; i++) X({ a: T[i], z: T[i + 1], r: [0.17 - i * 0.022, 0.15 - i * 0.022], c: f, top: t, b: i < 1 ? 'head' : 'trunk', k: 0.05 }); }
  if (K.mane) for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; X({ e: [Math.sin(a) * 0.54, hy + 0.0 + Math.cos(a) * 0.5, -0.1], r: [0.2, 0.2, 0.19], c: K.mane[0], top: K.mane[1], b: 'head', k: 0.05 }); }
  if (K.wool) for (const [x, y, z, r] of [[0, 0.46, 0.1, 0.24], [-0.26, 0.4, 0.06, 0.2], [0.26, 0.4, 0.06, 0.2], [0, 0.4, -0.22, 0.26], [-0.32, 0.16, -0.18, 0.24], [0.32, 0.16, -0.18, 0.24], [0, 0.06, -0.36, 0.28]]) X({ e: [x, hy + y, z], r, c: '#fff0e4', top: '#ffffff', b: 'head', k: 0.05 });
  // limbs
  mir((s) => { const b = side(s, 'arm'), l = side(s, 'leg');
    X({ a: [s * 0.29, 0.93, 0.02], z: [s * 0.44, 0.72, 0.06], r: [0.13, 0.125], c: K.teddy || K.wool ? limb : sh[0], top: K.teddy || K.wool ? limbT : sh[1], b, k: 0.05 }); X({ a: [s * 0.44, 0.72, 0.06], z: [s * 0.55, 0.55, 0.12], r: [0.098, 0.1], c: limb, top: limbT, b, k: 0.03 }); X({ e: [s * 0.565, 0.52, 0.13], r: 0.125, c: limb, top: limbT, b, k: 0.04 });
    X({ a: [s * 0.18, 0.42, 0], z: [s * 0.19, 0.2, 0.02], r: [0.165, 0.14], c: K.dress || K.teddy || K.wool || !K.pants ? limb : pt[0], top: K.dress || K.teddy || K.wool || !K.pants ? limbT : pt[1], b: l, k: 0.05 }); X({ e: [s * 0.2, 0.1, 0.08], r: [0.155, 0.11, 0.22], c: K.teddy || K.wool ? limb : name === 'panda' ? K.dark : K.dress ? '#ffffff' : L, b: l, k: 0.03 });
    // ears
    const e = side(s, 'ear');
    if (K.ear === 'round') { X({ e: [s * 0.38, hy + 0.4, -0.02], r: [0.19, 0.19, 0.12], c: K.dark ?? f, top: K.dark ?? t, b: e, k: 0.05 }); X({ e: [s * 0.385, hy + 0.4, 0.075], r: [0.115, 0.115, 0.06], c: K.inner, b: e, k: 0.02 }); }
    if (K.ear === 'disc') { X({ e: [s * 0.46, hy + 0.42, -0.05], r: [0.31, 0.31, 0.09], rot: [0, -s * 0.2, 0], c: f, top: t, b: e, k: 0.05 }); X({ e: [s * 0.47, hy + 0.42, 0.025], r: [0.22, 0.22, 0.05], rot: [0, -s * 0.2, 0], c: K.inner, b: e, k: 0.02 }); }
    if (K.ear === 'fluff') { for (const [x, y, r] of [[0.52, 0.28, 0.22], [0.64, 0.36, 0.15], [0.6, 0.14, 0.15], [0.46, 0.45, 0.14]]) X({ e: [s * x, hy + y, -0.04], r: [r, r, r * 0.65], c: f, top: '#efeaff', b: e, k: 0.06 }); X({ e: [s * 0.54, hy + 0.27, 0.08], r: [0.13, 0.14, 0.06], c: K.inner, b: e, k: 0.03 }); }
    if (K.ear === 'long') { X({ a: [s * 0.18, hy + 0.4, -0.02], z: [s * 0.3, hy + 1.02, -0.06], r: [0.11, 0.135], c: f, top: t, b: e, k: 0.06 }); X({ e: [s * 0.255, hy + 0.79, 0.055], r: [0.065, 0.26, 0.05], rot: [0.05, 0, -s * 0.18], c: K.inner, b: e, k: 0.02 }); }
    if (K.ear === 'point') { X({ a: [s * 0.32, hy + 0.32, 0], z: [s * 0.44, hy + 0.64, -0.02], r: [0.18, 0.035], c: f, top: t, b: e, k: 0.05 }); X({ a: [s * 0.33, hy + 0.36, 0.1], z: [s * 0.415, hy + 0.54, 0.05], r: [0.085, 0.02], c: K.inner, b: e, k: 0.02 }); }
    if (K.ear === 'fan') { X({ e: [s * 0.72, hy + 0.08, -0.1], r: [0.36, 0.42, 0.08], rot: [0, s * 0.35, s * -0.15], c: f, top: t, b: e, k: 0.07 }); X({ e: [s * 0.735, hy + 0.06, -0.025], r: [0.26, 0.31, 0.05], rot: [0, s * 0.35, s * -0.15], c: K.inner, b: e, k: 0.02 }); }
    if (K.ear === 'flop') X({ a: [s * 0.4, hy + 0.34, 0.02], z: [s * 0.62, hy + 0.14, 0.1], r: [0.12, K.wool ? 0.09 : 0.05], c: K.wool ? '#ffc8b0' : K.inner, top: t, b: e, k: 0.05 });
    if (K.ear === 'tiny') X({ e: [s * 0.36, hy + 0.44, -0.04], r: [0.1, 0.12, 0.08], c: f, top: K.inner, b: e, k: 0.05 });
    if (K.big) X({ e: [s * 0.2, hy - 0.02, 0.62], r: [0.12, 0.09, 0.1], c: L, b: 'head', k: 0.08 });
  });
  // tails
  if (K.ear === 'long' || K.wool) X({ e: [0, 0.5, -0.42], r: 0.15, c: '#ffffff', b: 'tail', k: 0.03 });
  else if (['tiger', 'lion', 'mouse'].includes(name) || K.whisk) { X({ a: [0, 0.42, -0.3], z: [0.1, 0.5, -0.66], r: [0.075, 0.065], c: f, top: t, b: 'tail', k: 0.05 }); X({ a: [0.1, 0.5, -0.66], z: [0.18, 0.86, -0.78], r: [0.065, name === 'lion' ? 0.13 : 0.06], c: K.mane?.[1] ?? t, b: 'tail', k: 0.04 }); }
  else X({ e: [0, 0.5, -0.36], r: 0.11, c: limb, top: limbT, b: 'tail', k: 0.03 });

  // colour work that needs a brush
  const st = K.stripes && col(K.stripes), hoop = K.hoop && col(K.hoop), dk = K.dark && col(K.dark), dot = K.dots && col(K.dots);
  const brush = (x, y, z, c) => {
    if (st && y > 1.05) { const a = Math.atan2(x, z), v = Math.sin(y * 21 + Math.abs(x) * 5); if (y > hy + 0.18 && Math.abs(x) < 0.2 && z > 0.1) c.lerp(st, smooth(0.55, 0.85, Math.sin((y - hy) * 30)) * smooth(0.2, 0.13, Math.abs(x))); else if (Math.abs(a) > 0.95 && y < hy + 0.3) c.lerp(st, smooth(0.5, 0.8, v) * smooth(0.95, 1.15, Math.abs(a))); }
    if (st && y < 0.9 && z < -0.4) c.lerp(st, smooth(0.2, 0.6, Math.sin((y - z) * 22)));
    if (hoop && y > 0.45 && y < 1.02 && Math.abs(x) < 0.5 && (name !== 'panda' || Math.hypot(x, z) < 0.42)) c.lerp(hoop, smooth(-0.1, 0.25, Math.sin(y * 34)) * (name === 'farmer' && y < 0.72 ? 0 : 1));
    if (dk && y > 1.2) for (const s of [-1, 1]) c.lerp(dk, smooth(0.03, -0.02, Math.hypot((x - s * 0.215) + s * (y - hy) * 0.35, (y - hy - 0.0) * 0.82) - 0.165) * (z > 0.15 ? 1 : 0));
    if (dot && y < 0.68 && y > 0.32 && Math.hypot(x, z) > 0.26) { const a = Math.atan2(x, z) * 11 / TAU, r = Math.round(y / 0.14), u = a + (r % 2) * 0.5; c.lerp(dot, smooth(0.052, 0.036, Math.hypot((u - Math.round(u)) * 0.24, y - r * 0.14))); }
    if (K.big && y > 1.1 && z > 0.5) c.lerp(col('#ffb8d8'), 0.25);
    return c; };

  const ez = K.big ? 0.4 : 0.405, ey = hy + (K.big ? 0.16 : 0.03), er = K.teddy ? 0.075 : 0.14, eg = K.big ? 0.2 : 0.205, eyeAt = (s) => [s * eg, ey, ez];
  const H = []; // things on the head
  if (K.teddy) mir((s) => 0);
  if (K.snout) H.push(mir((s) => part(ball(0.04, 8), { p: [s * 0.075, hy - 0.09, 0.785], s: [0.8, 1.3, 0.5], c: '#b8345a', ...J0 })), grin(hy - 0.3, 0.42, 0.12, 0.8, 0.35));
  else if (K.big) H.push(mir((s) => part(ball(0.045, 8), { p: [s * 0.2, hy + 0.0, 0.725], s: [1, 0.8, 0.5], c: '#6a4aa8', ...J0 })), grin(hy - 0.19, 0.735, 0.19, 0.6, 0.1), mir((s) => part(rbox(0.07, 0.08, 0.05, 0.02, 2), { p: [s * 0.07, hy - 0.225, 0.755], c: '#ffffff', ...J0 })));
  else if (K.ear === 'fan') H.push(mir((s) => smile(0, 0, 0.001)).slice(0, 0), part(tube([[-0.3, hy - 0.2, 0.36], [-0.22, hy - 0.31, 0.39], [-0.1, hy - 0.34, 0.41]], 0.022, { seg: 8, sides: 6 }), { c: '#3a4a8a', ...J0 }), part(tube([[0.3, hy - 0.2, 0.36], [0.24, hy - 0.31, 0.39], [0.14, hy - 0.34, 0.41]], 0.022, { seg: 8, sides: 6 }), { c: '#3a4a8a', ...J0 }));
  else { const ko = K.ear === 'fluff'; H.push(part(ball(ko ? 0.115 : 0.075, 12), { p: [0, hy - (ko ? 0.06 : 0.085), 0.545], s: [ko ? 0.8 : 1.25, ko ? 1.25 : 0.85, 0.7], c: ko ? '#3a2f5a' : K.whisk || ['bunny', 'mouse', 'lamb'].includes(name) ? '#ff5f8a' : '#2a1820', ...J0 }));
    if (K.teddy) H.push(smile(hy - 0.19, 0.55, 0.09, 0.016)); else if (K.tache) H.push(mir((s) => part(ball(0.13, 10), { p: [s * 0.12, hy - 0.2, 0.54], r: [0, 0, -s * 0.35], s: [1.2, 0.6, 0.5], c: '#fff2de', ...J0 })), grin(hy - 0.27, 0.51, 0.08, 0.8, 0.3)); else H.push(grin(hy - 0.195, 0.525, 0.115, 0.95, 0.28)); }
  H.push(mir((s) => cheek(s * 0.36, hy - 0.14, K.big ? 0.36 : 0.325, 0.085, K.dark ? '#ff9fb0' : K.snout ? '#ff5f86' : '#ff8a86', 0.85)));
  if (K.whisk) H.push(mir((s) => [0, 1].map((i) => part(tube([[s * 0.3, hy - 0.16 - i * 0.07, 0.42], [s * 0.6, hy - 0.12 - i * 0.12, 0.36]], 0.012, { seg: 2, sides: 5 }), { c: '#ffffff', ...J0 }))));
  if (K.lash && name === 'bunny') H.push([-1, 1].map((s) => part(ball(0.15, 12), { p: [0.34 + s * 0.13, hy + 0.36, 0.2], r: [0.2, 0, s * 0.35], s: [1, 0.75, 0.45], c: '#ffd23f', top: '#fff08a', ...J0 })), part(ball(0.075, 10), { p: [0.34, hy + 0.36, 0.25], c: '#ff9f1c', ...J0 }));
  if (name === 'koala') H.push([0, 1, 2, 3, 4].map((i) => part(ball(0.08, 8), { p: [-0.26 + Math.cos(i * 1.257) * 0.1, hy + 0.4 + Math.sin(i * 1.257) * 0.1, 0.23], s: [1, 1, 0.5], c: '#ff6fa5', ...J0 })), part(ball(0.06, 8), { p: [-0.26, hy + 0.4, 0.27], c: '#ffe14d', ...J0 }));
  if (K.cap) H.push(part(ball(0.44, 20), { p: [0, hy + 0.4, -0.05], s: [1, 0.55, 1], c: '#1f4fc0', top: '#4a86f0', ...J0 }), part(cyl(0.455, 0.455, 0.12, 24), { p: [0, hy + 0.35, -0.05], c: '#173c9a', ...J0 }), part(ball(0.4, 16), { p: [0, hy + 0.31, 0.3], s: [0.85, 0.12, 0.6], c: '#173c9a', ...J0 }), part(star(0.12), { p: [0, hy + 0.47, 0.36], r: [-0.35, 0, 0], c: '#ffd23f', ...J0 }));
  if (K.straw) H.push(part(cyl(0.72, 0.76, 0.07, 26), { p: [0, hy + 0.34, -0.02], r: [-0.12, 0, 0.04], c: '#e8a83c', top: '#ffdc7a' }), part(ball(0.42, 18), { p: [0, hy + 0.36, -0.03], s: [1, 0.78, 1], c: '#f0b448', top: '#ffe490' }), part(torus(0.415, 0.055, 6, 24), { p: [0, hy + 0.41, -0.03], r: [Math.PI / 2 - 0.12, 0, 0], c: '#e8324a', ...J0 }), part(ball(0.1, 8), { p: [0.3, hy + 0.5, 0.28], c: '#ffffff', ...J0 }));
  const B = [];
  if (K.pants && !K.teddy) B.push(part(rbox(0.36, 0.3, 0.1, 0.05, 3), { p: [0, 0.76, 0.27], r: [-0.12, 0, 0], c: pt[0], top: pt[1], ...J0 }), part(rbox(0.19, 0.12, 0.05, 0.03, 2), { p: [0, 0.74, 0.325], r: [-0.12, 0, 0], c: pt[1], top: '#ffffff', ...J0 }), mir((s) => [part(tube([[s * 0.15, 0.88, 0.28], [s * 0.21, 1.02, 0.18], [s * 0.2, 1.04, -0.05]], 0.042, { seg: 6, sides: 6 }), { c: pt[0], top: pt[1], ...J0 }), part(ball(0.042, 8), { p: [s * 0.14, 0.86, 0.325], s: [1, 1, 0.6], c: K.btn ?? '#ffd23f', ...J0 })]));
  if (K.teddy) B.push(mir((s) => part(ball(0.13, 12), { p: [s * 0.13, 0.98, 0.3], r: [0, 0, s * 0.3], s: [1.05, 0.72, 0.45], c: K.teddy, ...J0 })), part(ball(0.065, 8), { p: [0, 0.98, 0.33], c: K.teddy, ...J0 }), part(rbox(0.16, 0.16, 0.03, 0.02, 2), { p: [0.17, 0.58, 0.375], r: [0, 0.4, 0.2], c: K.teddy, ...J0 }));
  if (name === 'panda') B.push(part(rbox(0.6, 0.1, 0.56, 0.04, 2), { p: [0, 0.42, 0], c: '#2f7fe8', ...J0 }));
  if (K.wool) B.push(part(ball(0.09, 10), { p: [0, 0.93, 0.36], c: '#ffc020', top: '#ffe87a', ...J0 }), part(torus(0.3, 0.05, 6, 20), { p: [0, 1.0, 0.02], r: [Math.PI / 2 + 0.2, 0, 0], c: '#2f7fe8', ...J0 }));
  const bones = { root: [null, 0, 0, 0], body: ['root', 0, 0.42, 0], head: ['body', 0, 1.06, 0], earL: ['head', -0.36, hy + 0.3, 0], earR: ['head', 0.36, hy + 0.3, 0], eyeL: ['head', ...eyeAt(-1)], eyeR: ['head', ...eyeAt(1)], armL: ['body', -0.29, 0.93, 0.02], armR: ['body', 0.29, 0.93, 0.02], legL: ['root', -0.18, 0.44, 0], legR: ['root', 0.18, 0.44, 0], tail: ['body', 0, 0.46, -0.3] };
  if (K.ear === 'fan') bones.trunk = ['head', 0, hy - 0.16, 0.6];
  const eyeP = (s) => K.teddy ? [part(ball(0.085, 12), { p: eyeAt(s), s: [1, 1, 0.55], c: '#0a060c', ...J0 }), part(ball(0.028, 6), { p: [s * eg + 0.025, ey + 0.035, ez + 0.05], c: '#ffffff', ...J0 })] : eyeParts(eyeAt(s), er, { side: s, turn: 0.32, iris: K.iris, lash: !!K.lash });
  return proto({ bones, clay: J, res, k: 0.08, colorK: 0.018, paint: brush, parts: [['eyeL', eyeP(-1)], ['eyeR', eyeP(1)], ['head', H], ['body', B]] });
}
/** One rigid copy (for far crowds): arms up, cheering. */
export function crowdGeo(name) {
  const k = kid(name, { res: 0.15 }), a = k.geo.attributes, g = new THREE.BufferGeometry(), P = a.position.array.slice(), N = a.normal.array.slice(), names = Object.keys(k.bones);
  const rot = (bn, ang) => { const i = names.indexOf(bn), [, bx, by] = k.bones[bn], c = Math.cos(ang), s = Math.sin(ang); for (let v = 0; v < a.position.count; v++) { let w = 0; for (let q = 0; q < 4; q++) if (a.skinIndex.array[v * 4 + q] === i) w += a.skinWeight.array[v * 4 + q]; if (w < 0.5) continue; const x = P[v * 3] - bx, y = P[v * 3 + 1] - by; P[v * 3] = bx + x * c - y * s; P[v * 3 + 1] = by + x * s + y * c; const nx = N[v * 3], ny = N[v * 3 + 1]; N[v * 3] = nx * c - ny * s; N[v * 3 + 1] = nx * s + ny * c; } };
  rot('armL', -2.1); rot('armR', 2.1); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', a.color.clone()); g.setIndex(k.geo.index); return g;
}
