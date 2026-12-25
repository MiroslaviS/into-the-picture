// The inhabitants. All face +Z.
import * as THREE from 'three';
import { clay, shiny, glow, part, mesh, ball, blob, lathe, puffy, deform, tube, paint, eyes, rng, smooth, lerp, noise3, cyl, TAU } from '../../kit.js';
import { V, join, pipe, loft, smile, cheek, sea, seaShiny, SIDE } from './util.js';
import { anemone, shell } from './corals.js';

const C = (c) => new THREE.Color(c), mix = (a, b, t) => C(a).lerp(C(b), t);
const G = () => new THREE.Group();

export function turtle() {
  const g = G(), out = [];
  // shell with hexagon plates
  const seeds = [[0, 0]]; for (let i = 0; i < 6; i++) seeds.push([Math.cos(i / 6 * TAU + 0.52) * 0.56, Math.sin(i / 6 * TAU + 0.52) * 0.62]); for (let i = 0; i < 12; i++) seeds.push([Math.cos(i / 12 * TAU) * 1.02, Math.sin(i / 12 * TAU) * 1.08]);
  const sh = new THREE.SphereGeometry(1, 72, 40, 0, TAU, 0, Math.PI * 0.56), p = sh.attributes.position, col = new Float32Array(p.count * 3), c = C('#fff');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ang = Math.acos(Math.min(1, y)) / (Math.PI * 0.5), h = Math.hypot(x, z) || 1, u = x / h * ang, v = z / h * ang; let a = 9, b = 9; for (const [sx, sz] of seeds) { const d = Math.hypot(u - sx, v - sz); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const e = smooth(0.015, 0.1, b - a), rim = smooth(0.93, 1.0, ang); const k = 1 + 0.045 * e * (1 - rim) + 0.07 * rim; p.setXYZ(i, x * 0.98 * k, y * 0.56 * (1 + 0.06 * e), z * 1.16 * k); c.set('#f2e08a').lerp(mix('#1c9a7e', '#8be08a', smooth(0.5, 0, a) * 0.9 + 0.1 * y), e).lerp(C('#ffd98a'), rim); col.set([c.r, c.g, c.b], i * 3); }
  sh.computeVertexNormals(); sh.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.push(sh);
  out.push(part(ball(1, 28), { p: [0, -0.06, 0], s: [0.95, 0.25, 1.12], c: '#e8b765', top: '#ffeab0' }));
  // head
  const hd = loft([[-0.55, 0, 0, -0.12], [-0.45, 0.2, 0.18, -0.12], [-0.1, 0.24, 0.23, -0.03], [0.3, 0.37, 0.36, 0.06], [0.62, 0.32, 0.29, 0.04], [0.8, 0, 0, -0.02]], { seg: 24, sides: 22 });
  const spots = (x, y, z) => noise3(x * 5.5 + 3, y * 5.5, z * 5.5) > 0.32 && y > -0.02; paint(hd, (x, y, z) => spots(x, y, z) ? '#3aa878' : y < -0.1 ? '#fff0b8' : mix('#79d08a', '#b9ee9a', smooth(-0.1, 0.4, y)));
  const head = G(); head.position.set(0, 0.08, 1.35); head.add(mesh(join([hd, smile(0.2, { p: [0, -0.04, 0.755], th: 0.022, drop: 0.5, back: 0.65 }), cheek(0.09, [-0.3, -0.03, 0.56], '#ff9da6', [0, -0.95, 0]), cheek(0.09, [0.3, -0.03, 0.56], '#ff9da6', [0, 0.95, 0])]), seaShiny(null, { rough: 0.5 })));
  const e = eyes({ r: 0.155, gap: 0.56, iris: '#2b3f2a', turn: 0.85 }); e.position.set(0, 0.2, 0.47); head.add(e); g.add(head);
  out.push(part(new THREE.ConeGeometry(0.13, 0.42, 10), { p: [0, -0.08, -1.25], r: [-Math.PI / 2, 0, 0], c: '#8bd88f' })); g.add(mesh(join(out), sea(null, { rough: 0.45, rim: 0.4 })));
  const fl = (big) => { const L = big ? 1.5 : 0.72, o = deform(puffy([[0, 0.2], [L * 0.45, 0.34], [L, -0.12], [L * 1.02, -0.32], [L * 0.7, -0.3], [L * 0.3, -0.2], [0, -0.18]], { depth: 0.06, bevel: 0.06, curveSegments: 40 }), (v) => { v.z *= 1 - 0.45 * v.x / L; }); return paint(o, (x, y) => noise3(x * 4.2, y * 4.2, big ? 1 : 5) > 0.28 ? '#3aa878' : mix('#79d08a', '#c8f2a2', x / L)); };
  const flips = []; for (const [s, z, big] of [[-1, 0.72, 1], [1, 0.72, 1], [-1, -0.85, 0], [1, -0.85, 0]]) { const q = G(); q.position.set(s * 0.72, -0.04, z); q.add(mesh(part(fl(big), { r: [-Math.PI / 2, 0, 0], s: [s, 1, 1] }), seaShiny(null, { rough: 0.5 }))); q.userData = { s, big }; g.add(q); flips.push(q); }
  return { g, head, e, flips, swim(t, k = 1) { for (const q of flips) { const { s, big } = q.userData, w = Math.sin(t * 1.9 * k - (big ? 0 : 1.2)); q.rotation.z = s * (big ? 0.5 * w + 0.06 : 0.25 * w); q.rotation.y = s * (big ? 0.28 * Math.cos(t * 1.9 * k) + 0.25 : 0.55 + 0.15 * w); q.rotation.x = big ? -0.25 * Math.cos(t * 1.9 * k) : 0; } head.rotation.x = 0.06 * Math.sin(t * 1.9 * k + 0.6); e.blink(t); } };
}

/** fish: opts len, w, h, col(x,y,z), fin, tail colour; hi = detail */
export function fishGeo({ len = 1, w = 0.12, h = 0.26, col = () => '#ff8a3a', fin = '#ffd23f', tail = fin, eye = 0.07, hi = false, dorsal = 1, long = 0, mouth = hi, seg = 9 } = {}) {
  const b = loft([[-len * 0.42, w * 0.18, h * 0.2], [-len * 0.26, w * 0.55, h * 0.6], [0, w, h], [len * 0.24, w * 0.92, h * 0.82], [len * 0.42, w * 0.5, h * 0.42], [len * 0.5, 0, 0]], { seg: hi ? 26 : seg, sides: hi ? 20 : 8 }); paint(b, (x, y, z) => col(x, y / h, z / len), null, { jitter: 0 });
  const o = { depth: 0.015 * len, bevel: 0.022 * len, bevelSegments: hi ? 2 : 1, curveSegments: hi ? 26 : 9 }, out = [b];
  out.push(part(puffy([[0.04, 0], [-0.12, 0.1], [-0.3 - long, 0.27], [-0.22, 0.04], [-0.22, -0.04], [-0.3 - long, -0.27], [-0.12, -0.1]].map(([a, c]) => [a * len, c * len]), o), { p: [0, 0, -len * 0.41], r: SIDE, c: tail, jitter: 0 }));
  if (dorsal) out.push(part(puffy([[0.24, 0], [0.1, 0.13 * dorsal], [-0.16, 0.15 * dorsal], [-0.32 - long * 0.6, 0.12 * dorsal], [-0.24, -0.02]].map(([a, c]) => [a * len, c * len]), o), { p: [0, h * 0.8, 0], r: SIDE, c: fin, jitter: 0 }), part(puffy([[0.02, 0], [-0.1, -0.12 * dorsal], [-0.26, -0.13 * dorsal], [-0.22, 0.02]].map(([a, c]) => [a * len, c * len]), o), { p: [0, -h * 0.76, 0], r: SIDE, c: fin, jitter: 0 }));
  for (const s of [-1, 1]) { out.push(part(puffy([[0, 0.05], [-0.16, 0.1], [-0.22, -0.02], [-0.1, -0.07]].map(([a, c]) => [a * len, c * len]), o), { p: [s * w * 0.95, -h * 0.2, len * 0.14], r: [0, -Math.PI / 2 + s * -0.55, 0], c: fin, jitter: 0 }));
    if (eye) out.push(part(ball(eye * len, hi ? 14 : 6), { p: [s * w * 0.66, h * 0.22, len * 0.31], s: [0.6, 1, 1], c: '#ffffff', jitter: 0 }), part(ball(eye * len * 0.62, hi ? 12 : 6), { p: [s * (w * 0.66 + eye * len * 0.36), h * 0.22, len * 0.325], s: [0.5, 1, 1], c: '#17101c', jitter: 0 })); if (hi && eye) out.push(part(ball(eye * len * 0.2, 8), { p: [s * (w * 0.66 + eye * len * 0.62), h * 0.22 + eye * len * 0.25, len * 0.345], c: '#ffffff' })); }
  if (mouth) out.push(smile(w * 0.62, { p: [0, -h * 0.16, len * 0.465], th: 0.012 * len, drop: 0.5, back: 0.9 }));
  return join(out);
}
export const clownGeo = () => fishGeo({ len: 1.15, w: 0.23, h: 0.36, hi: true, eye: 0.085, fin: '#ff7a1f', dorsal: 1, col: (x, y, z) => { const q = z + 0.04 * y * y, band = (c, w) => Math.abs(q - c) / w; const d = Math.min(band(0.2, 0.055), band(-0.06, 0.062), band(-0.33, 0.04)); return d < 1 ? '#ffffff' : d < 1.35 ? '#2a1a2e' : mix('#ff6a13', '#ffa23f', y * 0.5 + 0.5); } });

export function octopus() {
  const g = G(), pur = { c: '#c93f8e', top: '#ff8fc0' }, out = [];
  const md = deform(ball(1, 40), (v) => { const y = v.y; v.x *= 0.92 + 0.12 * smooth(-0.2, 0.8, y); v.z *= 0.9 + 0.1 * smooth(-0.2, 0.8, y); v.y = y * 1.12; v.z -= 0.28 * smooth(0, 1, y); if (y < -0.35) { v.x *= 0.9; v.z *= 0.92; } });
  paint(md, (x, y, z) => { const s = noise3(x * 3.2 + 5, y * 3.2, z * 3.2); return s > 0.42 && y > 0.1 ? '#ffc2dd' : mix('#c93f8e', '#ff86b8', smooth(-0.9, 1, y)); }); out.push(part(md, { p: [0, 1.35, 0] }));
  out.push(smile(0.24, { p: [0, 0.98, 0.93], th: 0.035, drop: 0.6, back: 0.35 }), cheek(0.15, [-0.56, 1.02, 0.74], '#ffb3a6', [0, -0.6, 0]), cheek(0.15, [0.56, 1.02, 0.74], '#ffb3a6', [0, 0.6, 0])); g.add(mesh(join(out), seaShiny(null, { rough: 0.42 })));
  const arms = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, c = Math.sin(a), s = Math.cos(a), side = i % 2 ? 1 : -1, P = [], n = 8; for (let k = 0; k <= n; k++) { const u = k / n, r = 0.42 + u * 1.75 - 0.35 * u * u * u, tw = side * 0.42 * Math.sin(u * 3.2) * u, y = 0.62 - 0.62 * smooth(0, 0.42, u) + 0.12 + 0.5 * smooth(0.72, 1, u); P.push([Math.sin(a + tw) * r, y, Math.cos(a + tw) * r]); }
    const rad = (u) => 0.27 - 0.2 * u; arms.push(part(tube(P, rad, { seg: 30, sides: 10 }), pur)); for (let k = 2; k < 8; k++) { const q = P[k], u = k / n; arms.push(part(ball(0.075 * (1.3 - u * 0.7), 7), { p: [q[0] * 1.0 + 0.8 * rad(u) * c * (k > 6 ? 1 : 0.15) + Math.cos(a) * side * rad(u) * 0.8, q[1] + 0.02, q[2] - Math.sin(a) * side * rad(u) * 0.8], c: '#ffe0ee', jitter: 0 })); } }
  g.add(mesh(join(arms), seaShiny(null, { rough: 0.42, arms: [0.16, 1.6] })));
  // two free arms juggle
  const e = eyes({ r: 0.27, gap: 0.68, iris: '#4a1f5e', turn: 0.3 }); e.position.set(0, 1.45, 0.86); g.add(e);
  // pirate hat found in the wreck
  const hat = [part(lathe([[0.72, 0.02], [0.6, 0.0], [0.52, 0.1], [0.5, 0.42], [0.3, 0.62], [0, 0.66]], { seg: 28 }), { c: '#2a2f6e', top: '#4650a8' })]; const br = deform(new THREE.TorusGeometry(0.72, 0.13, 10, 36).rotateX(Math.PI / 2), (v) => { const a = Math.atan2(v.z, v.x); v.y += 0.3 * Math.abs(Math.cos(a)) ** 1.5; v.z *= 0.85; }); hat.push(part(br, { c: '#ffc73a', top: '#ffe58a' }), part(ball(0.15, 12), { p: [0, 0.32, 0.5], s: [1, 1, 0.5], c: '#ffffff' }), part(puffy([[0, 0.02], [0.09, 0.09], [0.1, 0.0], [0, -0.12], [-0.1, 0], [-0.09, 0.09]], { depth: 0.02, bevel: 0.03 }), { p: [0, 0.32, 0.6], c: '#ff4f6e' }));
  const H = G(); H.add(mesh(join(hat), sea())); H.position.set(0.1, 2.18, -0.22); H.rotation.set(-0.22, 0, -0.16); g.add(H);
  const pearls = [0, 1, 2].map((i) => { const m = mesh(i === 1 ? join([part(cyl(0.2, 0.2, 0.07, 20), { r: [Math.PI / 2, 0, 0], c: '#ffc021', top: '#ffe574' }), part(cyl(0.13, 0.13, 0.1, 16), { r: [Math.PI / 2, 0, 0], c: '#ffd84d' })]) : part(ball(0.19, 18), { c: i ? '#ffc9e4' : '#dff6ff', top: '#ffffff' }), shiny(null, { rough: 0.12, emissive: '#7a6a50', emissiveIntensity: 0.5 }), { cast: false }); g.add(m); return m; });
  return { g, e, hat: H, update(t, fast = 1) { pearls.forEach((m, i) => { const k = (t * 0.55 * fast + i / 3) % 1, a = k * TAU; m.position.set(Math.cos(a) * 1.25, 2.55 + Math.sin(a) * 1.15 + 0.3 * Math.sin(a), 0.75); m.rotation.y = t * 3 + i; }); H.position.y = 2.18 + 0.03 * Math.sin(t * 2.2); g.children[0].scale.set(1 + 0.02 * Math.sin(t * 2), 1 - 0.02 * Math.sin(t * 2), 1 + 0.02 * Math.sin(t * 2)); e.blink(t); } };
}

export function puffer() {
  const g = G(), inner = G(), b = deform(ball(0.62, 36), (v) => { v.z *= 1.18; v.x *= 0.95; }); paint(b, (x, y, z) => y < -0.12 + 0.05 * Math.sin(z * 9) ? '#fff6df' : noise3(x * 5, y * 5, z * 5) > 0.35 ? '#c97a1f' : mix('#ffb52e', '#ffe06a', smooth(-0.1, 0.6, y)));
  const out = [b, part(new THREE.TorusGeometry(0.1, 0.045, 8, 18), { p: [0, -0.08, 0.72], c: '#ff8f7d' }), cheek(0.1, [-0.34, -0.08, 0.6], '#ff9da6', [0, -0.55, 0]), cheek(0.1, [0.34, -0.08, 0.6], '#ff9da6', [0, 0.55, 0])]; inner.add(mesh(join(out), seaShiny(null, { rough: 0.45 })));
  const sp = [], v = V(); for (let i = 0; i < 70; i++) { const y = 1 - (i + 0.5) / 70 * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996; v.set(Math.cos(a) * q, y, Math.sin(a) * q); if (v.z > 0.72) continue; const p0 = v.clone().multiply(V(0.57, 0.6, 0.71)); sp.push(paint(pipe([p0, p0.clone().addScaledVector(v, 0.2)], [0.055, 0.012], 5), '#ffcf5a', '#fff3cf')); }
  const spikes = mesh(join(sp), sea(), { cast: false }); inner.add(spikes);
  const fin = puffy([[0, 0.12], [0.26, 0.2], [0.34, 0], [0.24, -0.18], [0, -0.1]], { depth: 0.03, bevel: 0.035, curveSegments: 20 }), fins = [-1, 1].map((s) => { const q = G(); q.position.set(s * 0.56, -0.05, 0.12); q.add(mesh(part(fin, { s: [s, 1, 1], c: '#ff9a2e', top: '#ffd06a' }), sea(), { cast: false })); inner.add(q); return q; });
  const tail = G(); tail.position.set(0, 0, -0.68); tail.add(mesh(part(fin, { r: [0, Math.PI / 2, 0], s: 1.15, c: '#ff9a2e', top: '#ffd06a' }), sea(), { cast: false })); inner.add(tail);
  const e = eyes({ r: 0.2, gap: 0.62, iris: '#1f6f8f', turn: 0.55 }); e.position.set(0, 0.22, 0.5); inner.add(e); g.add(inner);
  return { g, e, set(t, k) { const s = 1 + 0.95 * k; inner.scale.set(s, s, s * (1 - 0.1 * k)); spikes.scale.setScalar(0.86 + 0.2 * k); for (const [i, f] of fins.entries()) f.rotation.y = (i ? -1 : 1) * (0.4 + 0.4 * Math.sin(t * (9 + 8 * k))); tail.rotation.y = 0.4 * Math.sin(t * 7); inner.rotation.z = 0.25 * k * Math.sin(t * 5); e.blink(t); } };
}

export function seahorse(c1 = '#ff8f3f', c2 = '#ffd76a') {
  const g = G(), out = [], P = [[0, 1.05, 0.02], [0, 0.72, -0.16], [0, 0.3, -0.05], [0, -0.1, 0.1], [0, -0.55, 0.02], [0, -0.98, -0.12], [0, -1.28, 0.06], [0, -1.2, 0.3], [0, -1.0, 0.27], [0, -1.02, 0.14]];
  const b = tube(P, (u) => (u < 0.42 ? 0.17 + 0.17 * Math.sin(Math.min(1, u / 0.42) * Math.PI) ** 1.2 + 0.03 : 0.2 * (1 - (u - 0.42) / 0.58) + 0.045) * (1 + 0.09 * Math.sin(u * 95)), { seg: 90, sides: 14 }); paint(b, (x, y, z) => z > 0.18 && y > -0.5 && y < 0.8 ? '#fff0c4' : mix(c1, c2, smooth(-1.2, 1, y))); out.push(b);
  out.push(part(ball(0.31, 22), { p: [0, 1.2, 0.1], s: [0.85, 0.95, 1.1], c: c1, top: c2 }), part(tube([[0, 1.14, 0.3], [0, 1.08, 0.55], [0, 1.08, 0.78]], (u) => 0.13 - 0.05 * Math.sin(u * Math.PI), { seg: 10, sides: 10 }), { c: c1, top: c2 }));
  for (let i = 0; i < 6; i++) out.push(part(new THREE.ConeGeometry(0.075, 0.26 - 0.02 * i, 8), { p: [0, 1.52 - 0.17 * i * (0.6 + 0.12 * i), 0.1 - 0.13 * i], r: [-0.45 * i * 0.6, 0, 0], c: '#ff5f8a', top: '#ffb0c4' })); out.push(cheek(0.075, [-0.22, 1.1, 0.27], '#ff8f9f', [0, -1, 0]), cheek(0.075, [0.22, 1.1, 0.27], '#ff8f9f', [0, 1, 0]));
  g.add(mesh(join(out), sea(null, { rough: 0.55 }))); const f = mesh(part(puffy([[0, 0.25], [-0.3, 0.3], [-0.36, 0], [-0.26, -0.25], [0, -0.2]], { depth: 0.02, bevel: 0.03, curveSegments: 18 }), { r: SIDE, c: '#ff5f8a', top: '#ffc4d4' }), sea(), { p: [0, 0.38, -0.3], cast: false }); g.add(f);
  const e = eyes({ r: 0.115, gap: 0.45, iris: '#3b2314', turn: 0.95 }); e.position.set(0, 1.27, 0.22); g.add(e);
  return { g, update(t) { f.rotation.y = 0.5 * Math.sin(t * 13); e.blink(t); } };
}

export function dolphinGeo() {
  const b = loft([[-1.75, 0.03, 0.06, 0.05], [-1.35, 0.13, 0.17, 0.03], [-0.7, 0.33, 0.38, 0], [0.1, 0.47, 0.5, 0], [0.75, 0.42, 0.45, 0.02], [1.15, 0.33, 0.36, 0.0], [1.35, 0.16, 0.13, -0.1], [1.7, 0.1, 0.07, -0.11], [1.8, 0, 0, -0.11]], { seg: 46, sides: 26 });
  paint(b, (x, y, z) => { const l = -0.12 + 0.1 * Math.sin(z * 1.6 + 0.6); return y < l ? '#f2fbff' : y < l + 0.07 ? '#9fd6f5' : mix('#2f7fd6', '#6cc0ff', smooth(0, 0.5, y)); }, null, { jitter: 0.02 });
  const o = { depth: 0.04, bevel: 0.05, curveSegments: 26 }, out = [b, part(puffy([[0.35, 0], [0.05, 0.42], [-0.28, 0.6], [-0.16, 0.25], [-0.22, 0]], o), { p: [0, 0.42, -0.15], r: SIDE, c: '#2f7fd6', top: '#58aef2' })];
  for (const s of [-1, 1]) { out.push(part(puffy([[0, 0.18], [0.45, 0.02], [0.85, -0.32], [0.45, -0.24], [0, -0.16]], o), { p: [s * 0.32, -0.24, 0.55], r: [-Math.PI / 2 + 0.1, 0, s * -0.35, 'XYZ'], s: [s, 1, 1], c: '#2f7fd6', top: '#4b9ee8' }), part(puffy([[0, 0.16], [0.35, 0.02], [0.72, -0.32], [0.3, -0.2], [0, -0.12]], o), { p: [s * 0.02, 0.05, -1.72], r: [-Math.PI / 2, 0, 0], s: [s, 1, 1], c: '#2f7fd6', top: '#4b9ee8' }));
    out.push(part(ball(0.105, 14), { p: [s * 0.335, 0.07, 0.99], s: [0.5, 1.1, 1], c: '#17101c', jitter: 0 }), part(ball(0.035, 8), { p: [s * 0.385, 0.115, 1.02], c: '#ffffff' }), cheek(0.09, [s * 0.36, -0.1, 0.92], '#ff9db5', [0, s * 1.35, 0]), part(tube([[s * 0.125, -0.13, 1.62], [s * 0.2, -0.14, 1.35], [s * 0.31, -0.02, 1.12]], 0.016, { seg: 10, sides: 5 }), { c: '#1f4f8f' })); }
  return join(out);
}

export function jellyGeo() {
  const bell = lathe([[0.82, -0.12], [0.93, -0.06], [0.97, 0.12], [0.84, 0.5], [0.5, 0.82], [0, 0.92]], { seg: 30, steps: 16 }); bell.deleteAttribute('uv'); const b = deform(bell, (v) => { const a = Math.atan2(v.z, v.x), d = Math.hypot(v.x, v.z); if (v.y < 0.1) v.y -= 0.07 * (1 + Math.sin(a * 8)) * smooth(0.6, 0.95, d); });
  paint(b, (x, y, z) => { const a = Math.atan2(z, x), s = Math.max(0, Math.sin(a * 8)) * smooth(0.85, 0.35, y); return mix('#e6b0f5', '#ffffff', 0.2 + 0.6 * smooth(-0.1, 0.9, y)).lerp(C('#ffffff'), s * 0.55); }, null, { jitter: 0 });
  const out = [b, part(ball(0.86, 20), { p: [0, 0.02, 0], s: [1, 0.22, 1], c: '#d99be8' })]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, L = 1.7 + 0.5 * (i % 3), P = []; for (let k = 0; k <= 6; k++) P.push(V(Math.cos(a) * (0.8 - 0.05 * k), -0.05 - k / 6 * L, Math.sin(a) * (0.8 - 0.05 * k))); out.push(paint(pipe(P, P.map((_, k) => 0.045 - 0.005 * k), 5), '#ffffff', '#f0c0ff')); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, P = []; for (let k = 0; k <= 8; k++) P.push(V(Math.cos(a) * 0.3, -0.1 - k / 8 * 1.5, Math.sin(a) * 0.3)); out.push(paint(pipe(P, P.map((_, k) => 0.13 * (1 - k * 0.09) * (1 + 0.3 * Math.sin(k * 2.2 + i))), 7), '#fff0ff', '#ff9ee8')); }
  for (const s of [-1, 1]) out.push(part(ball(0.095, 12), { p: [s * 0.27, 0.28, 0.87], s: [0.9, 1.2, 0.5], r: [-0.2, s * 0.3, 0], c: '#2a1440', jitter: 0 }), part(ball(0.03, 6), { p: [s * 0.27 + 0.03, 0.33, 0.93], c: '#ffffff' }), cheek(0.09, [s * 0.45, 0.14, 0.83], '#ff7fb5', [0, s * 0.5, 0])); out.push(smile(0.13, { p: [0, 0.17, 0.985], th: 0.024, drop: 0.7, back: 0.12, c: '#2a1440' }));
  return join(out);
}

export function whale(small = false) {
  const g = G(), L = 1; // modelled about 12 long
  const b = loft([[-5.6, 0.12, 0.2, 0.55], [-4.6, 0.38, 0.5, 0.45], [-3, 0.95, 1.05, 0.2], [-1, 1.75, 1.7, 0], [1.2, 2.15, 1.95, 0], [3.2, 2.05, 1.8, 0], [4.7, 1.6, 1.4, -0.05], [5.6, 0.95, 0.85, -0.12], [5.95, 0, 0, -0.15]], { seg: small ? 44 : 84, sides: small ? 40 : 72 });
  const lip = (z) => -0.42 + 1.0 * smooth(4.35, 2.75, z) * smooth(0.4, 2.6, z) + 0.24 * smooth(4.7, 5.9, z), p = b.attributes.position, belly = (y, z) => y < lip(z) - 0.35 * smooth(1, -4, z);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (belly(y, z) && z > -2.6) { const a = Math.atan2(x, -(y - 0.2)), k = 0.055 * Math.sin(a * 26) * smooth(-2.6, -0.5, z) * smooth(5.8, 4.8, z); const r = Math.hypot(x, y); p.setXY(i, x * (1 + k / Math.max(0.5, r)), y * (1 + k / Math.max(0.5, r))); } }
  b.computeVertexNormals();
  paint(b, (x, y, z) => { const e = lip(z) - 0.35 * smooth(1, -4, z), an = Math.atan2(x, -(y - 0.2)), gr = z > -2.6 ? lerp(1, smooth(-0.9, 0.2, Math.sin(an * 26)), smooth(-2.6, -1.2, z)) : 1, n = noise3(x * 1.5 + 4, y * 1.5, z * 1.1);
    return mix('#9fcbe8', '#f7fdff', 0.25 + 0.75 * gr).lerp(mix('#2a69c4', '#5fb0f5', smooth(-0.3, 1.9, y)).lerp(C('#a6dcff'), 0.8 * smooth(0.36, 0.5, n) * smooth(0.1, 0.5, y)), smooth(e - 0.1, e + 0.12, y)); }, null, { jitter: 0.05, freq: 0.8 });
  // the mouth follows the skin: find where each body ring crosses the lip line
  const nS = small ? 40 : 72, lipLine = []; for (let i = p.count / nS - 1; i >= 0; i--) { const z = p.getZ(i * nS); if (z > 5.94 || z < 2.9) continue; const j0 = Math.round(nS * 0.75); for (let j = 0; j < nS / 2; j++) { const a = i * nS + (j0 + j) % nS, c = i * nS + (j0 + j + 1) % nS, l = lip(z); if (p.getY(a) <= l && p.getY(c) > l) { const u = (l - p.getY(a)) / (p.getY(c) - p.getY(a)); lipLine.push([(p.getX(a) + (p.getX(c) - p.getX(a)) * u) * 1.012, l, z + 0.015]); break; } } }
  lipLine.unshift([0, -0.17, 5.96]);
  const out = [b], o = { depth: 0.12, bevel: 0.13, curveSegments: 34 };
  for (const s of [-1, 1]) { out.push(part(deform(puffy([[0, 0.3], [0.9, 0.42], [1.9, 0.02], [2.5, -0.75], [1.9, -0.7], [0.9, -0.42], [0, -0.35]], o), () => {}), { p: [s * 0.05, 0.6, -5.35], r: [-Math.PI / 2 + 0.05, 0, 0], s: [s, 1, 1], c: '#2a69c4', top: '#4b97e6' }));
    out.push(cheek(0.36, [s * 1.62, -0.12, 4.15], '#ff9fb8', [0, s * 1.12, 0]), part(tube(lipLine.map(([x, y, z]) => [s * x, y, z]), 0.05, { seg: 34, sides: 6 }), { c: '#1f4f92', jitter: 0 })); }
  out.push(part(puffy([[0.6, 0], [0, 0.42], [-0.55, 0.6], [-0.4, 0.2], [-0.5, 0]], o), { p: [0, 1.25, -2.2], r: SIDE, c: '#2a69c4', top: '#4b97e6' }), part(new THREE.TorusGeometry(0.17, 0.07, 8, 18), { p: [0, 1.88, 2.6], r: [Math.PI / 2 - 0.05, 0, 0], s: [1, 1.3, 1], c: '#3b7fd4' }));
  // barnacle freckles on the nose
  const r = rng(6); if (!small) for (let i = 0; i < 12; i++) { const a = r.range(-0.8, 0.8), z = r.range(4.5, 5.6), q = Math.sqrt(1 - ((z - 1) / 5) ** 2); out.push(part(lathe([[0.13, 0], [0.09, 0.08], [0.05, 0.1], [0.04, 0.05]], { seg: 10, steps: 6 }), { p: [Math.sin(a) * 1.9 * q, Math.cos(a) * 1.72 * q - 0.05, z], r: [0.5, 0, -a], s: r.range(0.8, 1.5), c: '#ffe6d0', top: '#ffffff' })); }
  g.add(mesh(join(out), sea(null, { rough: 0.5, rim: 0.5, swim: [0.55, 0.35, 1.1, 0.5, -5.6, true] })));
  const fl = deform(puffy([[0, 0.42], [1.1, 0.4], [2.5, -0.25], [3.2, -1.05], [2.3, -0.95], [1.1, -0.5], [0, -0.45]], o), (v) => { v.z -= 0.05 * v.x * v.x; }), fins = [-1, 1].map((s) => { const q = G(); q.position.set(s * 1.8, -0.75, 1.9); q.add(mesh(part(fl, { r: [-Math.PI / 2 + 0.15, 0, 0], s: [s, 1, 1], c: '#2f74cf', top: '#6ab6f7' }), sea(null, { rough: 0.5 }))); g.add(q); return q; });
  const e = eyes({ r: small ? 0.42 : 0.34, gap: 3.62, iris: '#24508f', turn: 1.12 }); e.position.set(0, 0.36, 4.0); g.add(e);
  return { g, e, update(t) { for (const [i, q] of fins.entries()) { const s = i ? 1 : -1; q.rotation.z = s * (-0.28 + 0.22 * Math.sin(t * 0.9)); q.rotation.y = s * (0.12 + 0.1 * Math.cos(t * 0.9)); } e.blink(t * 0.6); } };
}

export function clam() {
  const g = G(), half = (up) => { // ribbed fluted shell
    const s = new THREE.SphereGeometry(1, 80, 22, 0, TAU, 0, Math.PI / 2), h = deform(s, (v) => { const a = Math.atan2(v.z, v.x), q = Math.hypot(v.x, v.z), fr = smooth(-0.9, 0.4, Math.sin(a)); const w = Math.sin(a * 11), k = 1 + 0.12 * w * q * fr; v.x *= 1.35 * k; v.z *= (1.0 + 0.12 * fr) * k; v.y *= 0.62; if (q > 0.96) v.y += 0; v.y += 0.17 * w * q ** 6 * fr; });
    return paint(h, (x, y, z) => { const a = Math.atan2(z, x); return mix('#7e63c9', '#e6b8ff', 0.5 + 0.5 * Math.sin(a * 11)).lerp(C('#ffe9f4'), smooth(0.75, 1.3, Math.hypot(x, z)) * 0.6); }); };
  const lin = deform(new THREE.SphereGeometry(1, 60, 14, 0, TAU, 0, Math.PI / 2), (v) => { v.x *= 1.2; v.z *= 0.98; v.y *= 0.42; }); paint(lin, '#ff9ecb', '#c94f9e');
  const man = deform(new THREE.TorusGeometry(1, 0.12, 8, 90).rotateX(Math.PI / 2), (v) => { const a = Math.atan2(v.z, v.x), fr = smooth(-0.9, 0.4, Math.sin(a)); v.x *= 1.22 * (1 + 0.1 * Math.sin(a * 11) * fr); v.z *= 1.02 * (1 + 0.1 * Math.sin(a * 11) * fr); v.y += 0.13 * Math.sin(a * 11) * fr; }); paint(man, (x, y, z) => Math.sin(Math.atan2(z, x) * 22) > 0.2 ? '#27d3c3' : '#2f7ff0');
  const mat = sea(null, { doubleSide: true, rough: 0.5 }), low = mesh(join([part(half(), { r: [Math.PI, 0, 0], s: [1, 1, -1] }), part(ball(1, 30), { p: [0, -0.14, 0], s: [1.2, 0.2, 0.98], c: '#e86fae', top: '#ffb3d9' }), part(man, { p: [0, 0.02, 0] })]), mat); g.add(low);
  const top = G(); top.position.set(0, 0.05, -0.95); top.add(mesh(join([part(half(), { p: [0, 0, 0.95] }), part(lin, { p: [0, -0.01, 0.95], s: [1, 0.9, 1] })]), mat)); g.add(top);
  const pearl = mesh(ball(0.36, 26), new THREE.MeshPhysicalMaterial({ color: '#fff4fb', roughness: 0.15, iridescence: 1, iridescenceIOR: 1.6, emissive: '#ffd9ee', emissiveIntensity: 0.4 }), { p: [0, 0.32, 0.12] }); g.add(pearl);
  const e = eyes({ r: 0.2, gap: 0.62, iris: '#6a2f8a', turn: 0.15 }); e.position.set(0, 0.62, 0.72); top.add(e); e.position.set(0, 0.34, 1.98); e.rotation.x = -0.15;
  return { g, top, pearl, e };
}
