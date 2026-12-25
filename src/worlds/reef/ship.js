// Sunken toy pirate ship, broken in two so that the camera can glide between the halves, with a treasure chest.
import * as THREE from 'three';
import { part, mesh, ball, lathe, rbox, cyl, puffy, tube, paint, clay, glow, shiny, rng, smooth, TAU } from '../../kit.js';
import { join, sea, seaShiny, smile } from './util.js';
const C = (c) => new THREE.Color(c), G = () => new THREE.Group();

/** half a hull; the broken end is at x=0 and the ship runs to x=+L. kind: 'bow' | 'stern' */
function half(kind) {
  const L = kind === 'bow' ? 7.5 : 6.5, W = 2.35, out = [], bow = kind === 'bow';
  const sec = (u, v, k = 1) => { const w = W * (bow ? Math.pow(Math.max(0.0001, 1 - Math.pow(Math.max(0, u), 2.4)), 0.65) : 1 - 0.18 * u * u) * k, a = v * Math.PI / 2, top = 2.6 + (bow ? 1.5 * u * u : 1.3 * smooth(0.45, 0.62, u) + 0.3 * u), bot = bow ? 1.1 * u ** 3 : 0.35 * u * u; const s = Math.sin(a), c = Math.cos(a); return [u * L + (bow ? 0.7 * u * (1 - c) : 0.5 * u * (1 - c)), top - (top - bot - (1 - k) * 1.5) * Math.pow(Math.max(0, c), 0.62), s * w]; };
  const jag = (v) => 0.05 + 0.07 * Math.sin(v * 23) + 0.05 * Math.sin(v * 51 + 1);
  const wall = (k, inner) => { const g = new THREE.PlaneGeometry(1, 1, 30, 40), p = g.attributes.position, idx = []; for (let i = 0; i < p.count; i++) { const v = p.getY(i) * 2, uu = p.getX(i) + 0.5, u = uu + (1 - uu) * jag(v); p.setXYZ(i, ...sec(u, v, k)); } if (inner) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const x = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = x; } }
    g.computeVertexNormals(); g.deleteAttribute('uv'); return paint(g, (x, y, z) => { const pl = Math.floor(y / 0.42 + 0.4 * x / L), sh = (pl % 3) * 0.12, gap = Math.abs((y / 0.42 + 0.4 * x / L) % 1 - 0.5) > 0.42; if (!inner && y > 2.05 + (bow ? 1.35 * (x / L) ** 2 : 0) && y < 2.42 + (bow ? 1.35 * (x / L) ** 2 : 0)) return '#ffc23d'; return gap ? '#6b3a35' : C(inner ? '#8a5240' : '#b8653e').lerp(C(inner ? '#c08560' : '#efa866'), sh + 0.55 * smooth(0, 4, y)); }, null, { jitter: 0.1, freq: 1.1 }); };
  // PlaneGeometry(x,y) faces +z; on our surface that is the inside or outside depending on winding, so the material is double sided
  out.push(wall(1, false), wall(0.9, true));
  for (const s of [-1, 1]) out.push(part(tube([...Array(11)].map((_, i) => { const q = sec(0.05 + 0.95 * i / 10, s, 0.96); return [q[0], q[1] + 0.05, q[2]]; }), 0.17, { seg: 26, sides: 8 }), { c: '#e07a35', top: '#ffc06a' }));
  // ribs showing at the break, deck beams, deck
  for (let i = 0; i < (bow ? 5 : 6); i++) { const u = 0.03 + i * 0.13; out.push(part(tube([...Array(13)].map((_, k) => sec(u, -1 + k / 6, 0.9)), 0.13, { seg: 26, sides: 6 }), { c: '#8a4f38', top: '#dba06a' })); }
  const dk = new THREE.BoxGeometry(L * 0.8, 0.16, W * 1.62, 16, 1, 12), dp = dk.attributes.position; for (let i = 0; i < dp.count; i++) { const x = dp.getX(i) + L * 0.4 + L * 0.12, u = x / L; const w = sec(Math.min(0.97, u), 0.72)[2] / W; dp.setXYZ(i, x + (u < 0.2 ? 0.3 * Math.sin(dp.getZ(i) * 7) : 0), dp.getY(i) + 1.72 + (bow ? 0.9 * u * u : 0), dp.getZ(i) * Math.max(0.05, w) * 1.12); } dk.computeVertexNormals(); paint(dk, (x, y, z) => Math.abs((z * 2.2) % 1) < 0.12 ? '#8a5240' : '#e0a56c'); out.push(dk);
  // gun ports with round windows
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const u = 0.2 + i * 0.22, v = s * 0.8, P = (a, b) => new THREE.Vector3(...sec(a, b, 1)), q = P(u, v), n = P(u + 0.02, v).sub(P(u - 0.02, v)).cross(P(u, v + 0.02).sub(P(u, v - 0.02))).normalize(); if (n.z * s < 0) n.negate(); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)), r = [e.x, e.y, e.z]; q.addScaledVector(n, 0.03); out.push(part(new THREE.TorusGeometry(0.36, 0.1, 8, 20), { p: q.toArray(), r, c: '#ffb52e', top: '#ffe28a' }), part(ball(0.34, 16), { p: q.toArray(), s: [1, 1, 0.3], r, c: '#214a7a', top: '#5fb0ea' })); }
  if (bow) {
    out.push(part(tube([[L * 0.9, 3.7, 0], [L + 1.4, 5.0, 0], [L + 3.4, 6.1, 0]], (t) => 0.22 - 0.1 * t, { seg: 14, sides: 8 }), { c: '#a55a38', top: '#e8a566' }));
    // smiling duck figurehead
    out.push(part(ball(0.62, 20), { p: [L + 0.75, 3.0, 0], s: [1.1, 0.9, 0.85], c: '#ffb01f', top: '#ffe066' }), part(ball(0.46, 20), { p: [L + 1.15, 3.75, 0], c: '#ffc52f', top: '#ffe98a' }), part(ball(0.24, 14), { p: [L + 1.6, 3.68, 0], s: [1.1, 0.4, 0.9], c: '#ff7a2e' }), part(ball(0.08, 10), { p: [L + 1.48, 3.92, 0.24], c: '#1b1220' }), part(ball(0.08, 10), { p: [L + 1.48, 3.92, -0.24], c: '#1b1220' }));
  } else {
    out.push(part(rbox(2.5, 2.1, 3.9, 0.18), { p: [L - 1.5, 3.2, 0], c: '#a5573a', top: '#e89a5e' }), part(rbox(2.9, 0.25, 4.3, 0.1), { p: [L - 1.5, 4.35, 0], c: '#ffb52e', top: '#ffd97a' }));
    for (const z of [-1.25, 0, 1.25]) out.push(part(rbox(0.12, 1.0, 0.8, 0.1), { p: [L - 2.8, 3.25, z], c: '#ffc23d' }));
    for (const z of [-1.6, -0.8, 0, 0.8, 1.6]) for (const x of [L - 2.8, L - 0.2]) out.push(part(lathe([[0.1, 0], [0.13, 0.15], [0.06, 0.35], [0.1, 0.6]], { seg: 8, steps: 8 }), { p: [x, 4.45, z], c: '#ffe3b0' })); for (const x of [L - 2.8, L - 0.2]) out.push(part(rbox(0.2, 0.16, 4.0, 0.06), { p: [x, 5.1, 0], c: '#e07a35' }));
    out.push(part(new THREE.TorusGeometry(0.62, 0.09, 8, 26), { p: [L - 3.2, 3.0, 0], r: [0, Math.PI / 2, 0], c: '#c96a3a', top: '#ffb870' })); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; out.push(part(cyl(0.045, 0.045, 0.95, 6), { p: [L - 3.2, 3.0 + Math.cos(a) * 0.42, Math.sin(a) * 0.42], r: [a, 0, 0], c: '#ffcf8a' })); }
  }
  return join(out);
}
export function ship() {
  const g = G(), wood = sea(null, { doubleSide: true, rough: 0.85, rim: 0.3 });
  const bow = G(), stern = G(); bow.add(mesh(half('bow'), wood)); stern.add(mesh(half('stern'), wood));
  const win = glow('#ffd36a', 1.35); const panes = []; for (const z of [-1.25, 0, 1.25]) panes.push(part(rbox(0.1, 0.76, 0.56, 0.08), { p: [6.5 - 2.86, 3.25, z], c: '#ffffff', jitter: 0 })); for (const z of [-1.96, 1.96]) panes.push(part(rbox(0.7, 0.7, 0.1, 0.1), { p: [6.5 - 1.5, 3.25, z], c: '#ffffff', jitter: 0 })); stern.add(mesh(join(panes), win, { cast: false, receive: false }));
  // mast leaning over the gap with a striped sail and a happy flag
  const mast = G(), mp = [part(tube([[0, 0, 0], [0.1, 4, 0], [0, 9.2, 0]], (t) => 0.26 - 0.12 * t, { seg: 20, sides: 10 }), { c: '#9a5638', top: '#eaa868' }), part(cyl(0.1, 0.1, 5.6, 8), { p: [0, 7.4, 0.1], r: [Math.PI / 2, 0, 0], c: '#c07a48' }), part(cyl(0.1, 0.1, 6.2, 8), { p: [0, 3.7, 0.1], r: [Math.PI / 2, 0, 0], c: '#c07a48' }), part(lathe([[0.35, 0], [0.62, 0.1], [0.72, 0.7], [0.62, 0.72], [0.4, 0.25]], { seg: 16, sharp: true }), { p: [0, 7.9, 0], c: '#a55a38', top: '#efb070' })]; mast.add(mesh(join(mp), wood));
  const sl = new THREE.PlaneGeometry(1, 1, 22, 16), q = sl.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = q.getY(i) + 0.5; const w = 5.0 + 0.6 * (1 - v), tear = v < 0.16 ? 0.3 * Math.sin(u * 40) : 0; q.setXYZ(i, 0.95 * Math.sin(v * Math.PI) * Math.cos(u * 2.4), 3.8 + (v * 3.5) + tear * (0.16 - v) * 4, u * w); } sl.computeVertexNormals(); paint(sl, (x, y, z) => Math.floor(z / 0.72 + 50) % 2 ? '#ff5a63' : '#fff4e2', null, { jitter: 0.05 });
  // friendly skull-cat? no: a big smiling heart on the sail
  const emb = [part(puffy([[0, 0.25], [0.35, 0.62], [0.8, 0.45], [0.8, 0], [0, -0.8], [-0.8, 0], [-0.8, 0.45], [-0.35, 0.62]], { depth: 0.04, bevel: 0.05 }), { p: [1.02, 5.7, 0], r: [0, Math.PI / 2, 0], c: '#3f58c9', top: '#7b93ff' })]; for (const s of [-1, 1]) emb.push(part(ball(0.11, 10), { p: [1.13, 5.85, s * 0.3], c: '#ffffff' })); emb.push(smile(0.22, { p: [1.13, 5.55, 0], r: [0, Math.PI / 2, 0], th: 0.05, c: '#ffffff', drop: 0.7 }));
  mast.add(mesh(sl, sea(null, { doubleSide: true, wave: [0.05, 5, 1.1, 1.2] })), mesh(join(emb), sea(), { cast: false }));
  return { g, bow, stern, mast };
}
export function chest() {
  const g = G(), base = [part(rbox(2.1, 1.0, 1.35, 0.12), { p: [0, 0.5, 0], c: '#9a4a34', top: '#d98450' })]; for (const x of [-0.75, 0.75]) base.push(part(rbox(0.22, 1.06, 1.43, 0.06), { p: [x, 0.5, 0], c: '#e89a1f', top: '#ffd45a' })); base.push(part(rbox(2.18, 0.16, 1.43, 0.06), { p: [0, 0.96, 0], c: '#e89a1f', top: '#ffd45a' }), part(rbox(0.42, 0.45, 0.14, 0.08), { p: [0, 0.75, 0.72], c: '#ffc52f', top: '#ffeb9a' }), part(ball(0.07, 8), { p: [0, 0.75, 0.8], c: '#5b2a20' }));
  g.add(mesh(join(base), seaShiny(null, { rough: 0.5 })));
  const lid = G(); lid.position.set(0, 1.02, -0.68); const half = new THREE.CylinderGeometry(0.7, 0.7, 2.1, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2); const lp = [part(half, { p: [0, 0, 0.68], c: '#a5503a', top: '#e0905a' })]; for (const x of [-0.75, 0.75]) lp.push(part(half, { p: [x, 0, 0.68], s: [0.1, 1.06, 1.06], c: '#e89a1f', top: '#ffd45a' })); lid.add(mesh(join(lp), sea(null, { doubleSide: true, rough: 0.5 }))); g.add(lid);
  const r = rng(4), gold = [part(ball(1, 22), { p: [0, 0.98, 0], s: [0.95, 0.34, 0.6], c: '#f08c00', top: '#ffc530' })]; const coin = cyl(0.17, 0.17, 0.05, 14);
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = Math.sqrt(r()); gold.push(part(coin, { p: [Math.cos(a) * d * 0.88, 1.0 + 0.32 * Math.sqrt(1 - d * d), Math.sin(a) * d * 0.55], r: [r.range(-0.9, 0.9), 0, r.range(-0.9, 0.9)], c: '#ff9d00', top: '#ffd74a' })); } for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r.range(1.3, 2.7); gold.push(part(coin, { p: [Math.cos(a) * d, 0.06, Math.sin(a) * d * 0.8 + 0.3], r: [r.range(-0.4, 0.4), 0, r.range(-0.4, 0.4)], c: '#ff9d00', top: '#ffd24a' })); }
  for (const [x, y, z, c, t] of [[-0.45, 1.36, 0.25, '#e8245e', '#ff8fb0'], [0.42, 1.38, 0.2, '#18a878', '#8ff5c8'], [0.05, 1.45, -0.1, '#2f6ff0', '#a8d0ff'], [1.7, 0.18, 0.9, '#e8245e', '#ff8fb0'], [-1.6, 0.18, 1.0, '#8a4ff0', '#d8b8ff']]) gold.push(part(new THREE.OctahedronGeometry(0.2, 0), { p: [x, y, z], r: [0.3, 0.4, 0.2], c, top: t }));
  g.add(mesh(join(gold), shiny(null, { rough: 0.18, metal: 0.25, emissive: '#8a3c00', emissiveIntensity: 0.6 })));
  return { g, lid };
}
