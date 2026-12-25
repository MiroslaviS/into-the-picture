// Everything above the water: palms, sandcastle, parasol, lighthouse, huts, sail boat, islands, clouds.
import * as THREE from 'three';
import { clay, shiny, glow, part, model, mesh, ball, blob, lathe, rbox, cyl, puffy, deform, tube, paint, instances, cloudGeo, eyes, rng, smooth, noise3, TAU } from '../../kit.js';
import { V, join, pipe, smile, cheek, sea, seaShiny, SIDE } from './util.js';
import { height } from './layout.js';
import { shell, star } from './corals.js';

const C = (c) => new THREE.Color(c);
const on = (x, z, dy = 0) => [x, height(x, z) + dy, z];

export function palmGeo(seed = 1, h = 7.4, lean = 2.4) {
  const r = rng(seed), out = [], top = V(lean, h, 0.3);
  const P = [[0, -0.5, 0], [lean * 0.1, h * 0.25, 0.05], [lean * 0.38, h * 0.62, 0.15], [lean, h, 0.3]];
  const trunk = tube(P, (t) => (0.36 - 0.17 * t) * (1 + 0.13 * Math.abs(Math.sin(t * 34))) + 0.12 * Math.exp(-t * 12), { seg: 44, sides: 9 });
  out.push(paint(trunk, (x, y, z) => C('#a5683f').lerp(C('#e2b27a'), smooth(-1, h, y)).multiplyScalar(0.92 + 0.1 * noise3(x, y * 3, z))));
  const pts = [], n = 10, L = 3.5, w = (u) => 0.72 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.05)), 0.7);
  for (let i = 0; i < n; i++) { const u = i / n; pts.push([u * L, w(u) * 0.42], [(u + 0.095) * L, w(u + 0.03)]); }
  pts.push([L * 1.05, 0.02]); for (let i = n - 1; i >= 0; i--) { const u = i / n; pts.push([(u + 0.095) * L, -w(u + 0.03)], [u * L, -w(u) * 0.42]); }
  const flat = puffy(pts, { round: false, depth: 0.03, bevel: 0.045, bevelSegments: 1 });
  for (let i = 0; i < 11; i++) {
    const up = i < 5, bend = up ? r.range(0.5, 0.75) : r.range(0.85, 1.1), lift = up ? r.range(0.65, 1.0) : r.range(0.15, 0.4);
    const g = deform(flat.clone(), (v) => { const y = v.y, z = v.z; v.z = -y; v.y = z - Math.abs(y) * 0.5; const u = v.x / L, a = lift - bend * u * 1.5, s = v.x; v.y += Math.sin(lift) * s - bend * 0.33 * s * u * 2.1; v.x = s * Math.cos(a * 0.75) * 0.97; });
    paint(g, (x, y, z) => C('#1f9a57').lerp(C('#a8e04f'), smooth(0.2, 3.4, x) * 0.8 + 0.25 * smooth(0.3, 0, Math.abs(z))));
    out.push(part(g, { p: [top.x, top.y - 0.05, top.z], r: [0, i * 2.4 + r.range(-0.15, 0.15), 0], s: r.range(0.88, 1.08) }));
  }
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.5; out.push(part(ball(0.27, 12), { p: [top.x + Math.cos(a) * 0.3, top.y - 0.32, top.z + Math.sin(a) * 0.3], s: [1, 1.1, 1], c: '#6b3b22', top: '#a8683a' })); }
  return join(out);
}

function sandcastle() {
  const out = [], sand = (g, o) => part(g, { c: '#d99a55', top: '#ffe0a0', jitter: 0.09, ...o });
  const tower = (x, z, R, y0, h, roof) => {
    out.push(sand(lathe([[R * 1.12, 0], [R * 1.05, 0.05], [R * 0.92, h]], { sharp: true, seg: 24 }), { p: [x, y0, z] }), sand(cyl(R * 1.08, R * 0.95, 0.16, 24), { p: [x, y0 + h, z] }));
    if (roof) out.push(part(lathe([[R * 1.15, 0], [R * 0.6, R * 0.95], [0, R * 2.1]], { seg: 22, steps: 12 }), { p: [x, y0 + h + 0.08, z], c: '#e8a65e', top: '#fff0bd' }));
    else { const n = 7; out.push(sand(cyl(R * 0.95, R * 0.95, 0.1, 20), { p: [x, y0 + h + 0.1, z] })); for (let i = 0; i < n; i++) { const a = i / n * TAU; out.push(sand(rbox(R * 0.42, 0.26, R * 0.32, 0.06, 2), { p: [x + Math.sin(a) * R * 0.92, y0 + h + 0.2, z + Math.cos(a) * R * 0.92], r: [0, a, 0] })); } }
  };
  const door = (x, y, z, s, ry = 0) => out.push(part(puffy([[-0.2, 0], [-0.2, 0.3], [0, 0.55], [0.2, 0.3], [0.2, 0]], { round: false, depth: 0.05, bevel: 0.03, bevelSegments: 2 }), { p: [x, y, z], r: [0, ry, 0], s, c: '#8a4b34', top: '#b06a44' }));
  out.push(sand(blob(2.35, { detail: 7, lumps: 0.1, squash: 0.22, seed: 4 }), { p: [0, 0.08, 0] }));
  out.push(sand(rbox(3, 1.0, 2.2, 0.12), { p: [0, 0.75, 0] })); for (let i = 0; i < 6; i++) out.push(sand(rbox(0.26, 0.26, 0.24, 0.06, 2), { p: [-1.05 + i * 0.42, 1.36, 1.02] }));
  for (const [x, z] of [[-1.45, 1.05], [1.45, 1.05], [-1.45, -1.05], [1.45, -1.05]]) tower(x, z, 0.52, 0.3, 1.35, x * z > 0);
  tower(0, -0.15, 0.95, 1.0, 1.25, false); tower(0, -0.15, 0.56, 2.25, 0.95, true);
  door(0, 0.32, 1.12, 1.5); door(0, 1.55, 0.78, 0.8); door(-0.05, 2.55, 0.4, 0.7); door(-1.45, 0.95, 1.56, 0.6); door(1.45, 0.95, 1.56, 0.6);
  const sh = ['#ff9db5', '#fff2dc', '#ffb36b', '#b99cf0']; for (let i = 0; i < 11; i++) { const a = -0.3 + i / 10 * (Math.PI + 0.6); out.push(part(shell(sh[i % 4]), { p: [Math.cos(a) * 2.25, 0.32, Math.sin(a) * 2.0 + 0.1], r: [-0.7, Math.PI / 2 - a, 0], s: 0.2 })); }
  out.push(part(star('#ff6f61', '#ffb08a'), { p: [0.62, 0.95, 1.13], r: [0, 0, 0.3], s: 0.25 }), part(shell('#ff9db5'), { p: [-0.65, 0.9, 1.12], s: 0.2 }), part(cyl(0.03, 0.03, 1.1, 8), { p: [0, 4.75, -0.15], c: '#b5723f' }));
  return join(out);
}

function parasol() {
  const out = [], cols = ['#ff5a5f', '#fff6e8', '#ffb400', '#fff6e8', '#18b7be', '#fff6e8', '#ff7ab8', '#fff6e8', '#ff5a5f', '#fff6e8', '#ffb400', '#fff6e8', '#18b7be', '#fff6e8', '#ff7ab8', '#fff6e8'].slice(0, 12), n = 12;
  for (let i = 0; i < n; i++) {
    const g = new THREE.SphereGeometry(2.7, 6, 10, i / n * TAU, TAU / n, 0, 1.12), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k), th = Math.acos(Math.min(1, y / 2.7)) / 1.12, a = (Math.atan2(p.getZ(k), -p.getX(k)) + TAU) % (TAU / n) / (TAU / n), b = Math.sin(a * Math.PI); const s = 1 + 0.03 * b * th, dy = -0.16 * b * th * th * th; p.setXYZ(k, p.getX(k) * s, y * 0.85 + dy, p.getZ(k) * s); }
    g.computeVertexNormals(); g.deleteAttribute('uv'); out.push(paint(g, cols[i], cols[i], { jitter: 0.02 }));
  }
  out.push(part(ball(0.14, 12), { p: [0, 2.36, 0], c: '#ffb400' }), part(cyl(0.07, 0.07, 4.6, 10), { p: [0, 0.1, 0], c: '#fff6e8' }));
  return join(out);
}

function beachToys() {
  const out = [], r = rng(8);
  // striped towel
  const tw = deform(new THREE.BoxGeometry(1.7, 0.07, 3.1, 14, 1, 30), (v) => { v.y += 0.05 * Math.sin(v.x * 3 + v.z * 1.4) + 0.03 * Math.sin(v.z * 4); });
  paint(tw, (x, y, z) => ['#ff7ab8', '#fff3f8', '#7a5cf0', '#fff3f8'][Math.floor((z + 1.6) * 2.6) % 4], null, { jitter: 0.02 }); out.push(part(tw, { p: on(5.6, 8.3, 0.12), r: [0.05, 0.5, 0.02] }));
  // beach ball
  const bb = new THREE.SphereGeometry(0.62, 36, 20); paint(bb, (x, y, z) => Math.abs(y) > 0.57 ? '#ffffff' : ['#ff4f5e', '#ffffff', '#ffc21f', '#ffffff', '#1aa7ec', '#ffffff'][Math.floor((Math.atan2(z, x) / TAU + 1.0139) * 6) % 6], null, { jitter: 0 }); out.push(part(bb, { p: on(3.9, 6.4, 0.55), r: [0.6, 0.2, 0.5] }));
  // bucket and spade
  const [bx, by, bz] = on(0.75, 5.5); out.push(part(lathe([[0.34, 0], [0.36, 0.02], [0.5, 0.78], [0.56, 0.8], [0.54, 0.86], [0.46, 0.84], [0.42, 0.6]], { seg: 22 }), { p: [bx, by, bz], r: [0, 0, 0.08], c: '#1390dc', top: '#5cc8ff' }), part(ball(0.44, 16), { p: [bx - 0.05, by + 0.74, bz], s: [1, 0.5, 1], c: '#e8b468', top: '#ffe2a4' }), part(new THREE.TorusGeometry(0.5, 0.035, 8, 20, Math.PI), { p: [bx - 0.07, by + 0.82, bz], r: [0.7, 0.2, 0.08], c: '#ffd23f' }));
  out.push(part(rbox(0.36, 0.5, 0.06, 0.05), { p: [bx + 0.95, by + 0.12, bz + 0.2], r: [-0.25, -0.3, 0.1], c: '#ff5a5f' }), part(capsule2(0.045, 0.75), { p: [bx + 0.92, by + 0.65, bz + 0.07], r: [-0.25, -0.3, 0.1], c: '#ffd23f' }), part(capsule2(0.055, 0.22), { p: [bx + 0.88, by + 1.05, bz - 0.04], r: [-0.25, -0.3, Math.PI / 2 + 0.1], c: '#ff5a5f' }));
  // coconut drink
  const [cx, cy, cz] = on(6.9, 9.0); out.push(part(ball(0.36, 16), { p: [cx, cy + 0.3, cz], c: '#5c3320', top: '#9a5f38' }), part(cyl(0.27, 0.27, 0.06, 18), { p: [cx, cy + 0.6, cz], c: '#fffaf0' }), part(cyl(0.035, 0.035, 0.7, 8), { p: [cx + 0.12, cy + 0.85, cz], r: [0, 0, -0.3], c: '#ff5a8a' }), part(new THREE.ConeGeometry(0.3, 0.16, 8), { p: [cx - 0.18, cy + 1.0, cz], r: [0.2, 0, 0.35], c: '#ffb400', top: '#ff7a3d' }), part(cyl(0.015, 0.015, 0.5, 5), { p: [cx - 0.1, cy + 0.78, cz], r: [0, 0, 0.35], c: '#e8c08a' }));
  // surfboards standing in the sand
  const bd = (x, z, a, b, c, ry, rz) => { const g = puffy([[0, -1.7], [-0.42, -1.1], [-0.52, 0], [-0.4, 1.1], [0, 1.9], [0.4, 1.1], [0.52, 0], [0.42, -1.1]], { depth: 0.05, bevel: 0.06 }); paint(g, (x, y) => Math.abs(x) < 0.07 ? c : Math.abs(y - 0.25 - Math.abs(x) * 0.8) < 0.24 ? b : a, null, { jitter: 0 }); out.push(part(g, { p: on(x, z, 1.45), r: [-0.12, ry, rz], s: 1.15 })); };
  bd(8.6, 4.6, '#19c1c9', '#fff4d6', '#ff6b5e', -0.35, 0.08); bd(9.75, 4.9, '#ffb21f', '#ff5f8f', '#fff4d6', -0.5, -0.06);
  // a trail of little footprints up to the sandcastle, and more finds behind the picture
  for (let i = 0; i < 26; i++) { const u = i / 25, x = 5.5 - 6.5 * u + 1.3 * Math.sin(u * 5) + (i % 2 ? 0.28 : -0.28), z = 33 - 21 * u; out.push(part(ball(0.24, 8), { p: on(x, z, 0.0), r: [0, 0.25, 0], s: [0.62, 0.12, 1.15], c: '#c98f4e' })); }
  for (let i = 0; i < 26; i++) { const x = r.range(-13, 14), z = r.range(17.5, 34); out.push(part(i % 3 ? shell(r.pick(['#ff9db5', '#fff2dc', '#ffb36b', '#b99cf0'])) : star(r.pick(['#ff8f5a', '#e85d8a', '#f2b632'])), { p: on(x, z, 0.04), r: [-1.3, 0, r() * 6], s: r.range(0.25, 0.42) })); }
  // scattered shells, stars, pebbles
  for (let i = 0; i < 34; i++) { const x = r.range(-10, 11), z = r.range(3.6, 13); if (Math.hypot(x + 4.2, z - 6) < 3 || Math.hypot(x - 5.6, z - 8.3) < 2) continue; const k = r(); out.push(k < 0.5 ? part(shell(r.pick(['#ff9db5', '#fff2dc', '#ffb36b', '#b99cf0'])), { p: on(x, z, 0.03), r: [-1.2, 0, r() * 6], s: r.range(0.14, 0.24) }) : k < 0.7 ? part(star(r.pick(['#ff8f5a', '#e85d8a', '#f2b632'])), { p: on(x, z, 0.04), r: [-1.5, 0, r() * 6], s: r.range(0.2, 0.32) }) : part(blob(0.16, { detail: 2, seed: i, squash: 0.6 }), { p: on(x, z, 0.03), c: r.pick(['#c98f63', '#e9c59a', '#a98cc0']) })); }
  return join(out);
}
function capsule2(r, l) { return new THREE.CapsuleGeometry(r, l, 4, 10); }

function lighthouse() {
  const out = [], tw = lathe([[1.75, 0], [1.6, 0.4], [1.3, 4], [1.05, 8]], { seg: 30, steps: 60 }); tw.deleteAttribute('uv');
  paint(tw, (x, y, z) => Math.floor((y + 0.0) / 1.6 + 0.001) % 2 ? '#fff7ee' : '#ff4d55', null, { jitter: 0.02 }); out.push(tw);
  out.push(part(cyl(1.5, 1.15, 0.35, 28), { p: [0, 8.1, 0], c: '#2b5f93', top: '#4f93cf' }), part(cyl(0.78, 0.78, 1.3, 20), { p: [0, 8.9, 0], c: '#ffe9a0', top: '#fff6cf' }), part(lathe([[1.15, 0], [1.05, 0.3], [0.6, 0.8], [0.12, 1.05], [0.1, 1.4], [0, 1.5]], { seg: 24 }), { p: [0, 9.5, 0], c: '#e23b48', top: '#ff7a6b' }), part(new THREE.TorusGeometry(1.42, 0.05, 6, 28), { p: [0, 8.75, 0], r: [Math.PI / 2, 0, 0], c: '#ffffff' }));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; out.push(part(cyl(0.035, 0.035, 0.55, 5), { p: [Math.cos(a) * 1.42, 8.5, Math.sin(a) * 1.42], c: '#ffffff' })); if (i % 2) out.push(part(cyl(0.05, 0.05, 1.35, 5), { p: [Math.cos(a) * 0.82, 8.9, Math.sin(a) * 0.82], c: '#2b5f93' })); }
  const win = (y, a, R) => { const p = [Math.sin(a) * R, y, Math.cos(a) * R]; out.push(part(puffy([[-0.22, -0.3], [-0.22, 0.15], [0, 0.4], [0.22, 0.15], [0.22, -0.3]], { round: false, depth: 0.1, bevel: 0.05 }), { p, r: [0, a, 0], c: '#2b5f93', top: '#5db4ee' })); };
  win(2.6, -0.5, 1.42); win(4.6, -0.1, 1.24); win(6.5, -0.6, 1.12); out.push(part(puffy([[-0.45, 0], [-0.45, 0.8], [0, 1.25], [0.45, 0.8], [0.45, 0]], { round: false, depth: 0.12, bevel: 0.07 }), { p: [-0.55, 0.15, 1.6], r: [0, -0.35, 0], c: '#2a9d8f', top: '#5fd4b9' }));
  // cottage
  out.push(part(rbox(2.6, 1.7, 2, 0.15), { p: [2.9, 0.75, 0.5], c: '#ffe3c2', top: '#fff8ea' }), part(new THREE.CylinderGeometry(0.02, 1.75, 1.3, 4, 1).rotateY(Math.PI / 4), { p: [2.9, 2.2, 0.5], s: [1.25, 1, 1], c: '#ff8b3d', top: '#ffc05c' }), part(rbox(0.5, 0.6, 0.1, 0.04), { p: [2.3, 0.9, 1.52], c: '#4aa3df' }), part(rbox(0.6, 1.1, 0.1, 0.05), { p: [3.3, 0.5, 1.52], c: '#2a9d8f' }));
  return join(out);
}
function hut() {
  const out = [], r = rng(3); for (const x of [-1.1, 1.1]) for (const z of [-0.9, 0.9]) out.push(part(cyl(0.11, 0.13, 4, 8), { p: [x, -0.6, z], c: '#7a4a35', top: '#b27a4d' }));
  out.push(part(rbox(3.1, 0.2, 2.7, 0.06), { p: [0, 1.35, 0], c: '#c98a55', top: '#e8b57c' }), part(rbox(2.2, 1.6, 1.8, 0.12), { p: [0, 2.15, -0.15], c: '#ffb98a', top: '#ffe0b5' }));
  for (let k = 0; k < 3; k++) { const g = deform(new THREE.ConeGeometry(2.15 - k * 0.5, 1.15, 26, 4, true), (v) => { const a = Math.atan2(v.z, v.x); v.y += 0.09 * Math.sin(a * 13 + k) * (0.6 - v.y); }); out.push(part(g, { p: [0, 3.15 + k * 0.55, 0], c: '#c77f3a', top: '#ffd578' })); }
  out.push(part(rbox(0.62, 1.05, 0.1, 0.05), { p: [0.4, 1.95, 0.78], c: '#1ba6a6' }), part(ball(0.28, 14), { p: [-0.5, 2.3, 0.75], s: [1, 1, 0.3], c: '#2f7fc4' }), part(ball(0.12, 8), { p: [-0.98, 2.85, 1.2], c: '#fff0a0' }));
  return join(out);
}

export function boat() {
  const g = new THREE.Group(), out = [];
  const L = 2.5, hull = new THREE.PlaneGeometry(1, 1, 30, 16), p = hull.attributes.position;
  const sec = (u, v, k = 1) => { const w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u) * (u > 0 ? 1 : 0.86), 2.6)), 0.6) * 0.95 * k, a = v * Math.PI / 2, top = 0.75 + 0.42 * u * u * (u > 0 ? 1.2 : 0.8); return [u * L * (1 + (Math.cos(a) < 0 ? 0 : 0) + 0.06 * (1 - Math.cos(a)) * Math.sign(u)), top - (top + 0.42 * k) * Math.pow(Math.max(0, Math.cos(a)), 0.7), Math.sin(a) * w]; };
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...sec(p.getX(i) * 2, p.getY(i) * 2)); hull.computeVertexNormals();
  paint(hull, (x, y) => y > 0.72 ? '#fff7ea' : y > 0.42 ? '#ffd23f' : y > 0.1 ? '#ff4d55' : '#c22b48', null, { jitter: 0.02 }); out.push(hull);
  out.push(part(ball(1, 24), { p: [0, 0.52, 0], s: [2.15, 0.12, 0.85], c: '#c98a55', top: '#eab87f' }));
  for (const s of [-1, 1]) out.push(part(tube([...Array(13)].map((_, i) => { const q = sec(-1 + i / 6, s); return [q[0], q[1], q[2]]; }), 0.075, { seg: 30, sides: 7 }), { c: '#1c8fd6', top: '#4fc0ff' }));
  out.push(part(cyl(0.07, 0.1, 6, 10), { p: [0.35, 3.4, 0], c: '#a8683a', top: '#e0a865' }), part(cyl(0.05, 0.05, 3.1, 8), { p: [-1.05, 1.35, 0], r: [0, 0, Math.PI / 2], c: '#c98a55' }), part(ball(0.12, 10), { p: [0.35, 6.45, 0], c: '#ffd23f' }));
  // life ring
  const ring = new THREE.TorusGeometry(0.34, 0.11, 10, 24); paint(ring, (x, y) => Math.floor((Math.atan2(y, x) / TAU + 1.06) * 8) % 2 ? '#ff4d55' : '#ffffff', null, { jitter: 0 }); out.push(part(ring, { p: [-0.9, 0.55, 0.98] }));
  g.add(mesh(join(out), clay(null, { doubleSide: true, rim: 0.4 })));
  const mk = (x0, x1, y0, y1, cols, dir) => { // curved triangular sail as a grid
    const s = new THREE.PlaneGeometry(1, 1, 14, 20), q = s.attributes.position; for (let i = 0; i < q.count; i++) { const v = q.getY(i) + 0.5, u = (q.getX(i) + 0.5) * (1 - v * 0.97); q.setXYZ(i, x0 + (x1 - x0) * u, y0 + (y1 - y0) * v + 0.12 * u * (1 - v), -0.5 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.1)) * (1 - v * 0.6) - 0.08); }
    s.computeVertexNormals(); paint(s, (x, y) => cols[Math.floor((y - y0) / (y1 - y0) * 7) % cols.length], null, { jitter: 0 }); return s; };
  g.add(mesh(join([mk(0.22, -2.5, 1.45, 6.2, ['#ff6b5e', '#fff7ea'], 1), mk(0.5, 2.55, 1.25, 5.4, ['#fff7ea', '#ffc531'], 1)]), clay(null, { doubleSide: true, rim: 0.3 })));
  const flag = mesh(join([part(puffy([[0, 0], [0.9, 0.28], [0, 0.55]], { round: false, depth: 0.02, bevel: 0.03, bevelSegments: 1 }), { c: '#1c8fd6' })]), clay(null, {}), { p: [0.4, 5.85, 0], cast: false }); g.add(flag); g.userData.flag = flag;
  return g;
}

/** Red parrot sea captain. Faces +Z, feet at y=0, about 1.5 tall. */
export function parrot() {
  const g = new THREE.Group(), out = [];
  const body = lathe([[0, 0.05], [0.34, 0.16], [0.46, 0.5], [0.4, 0.85], [0.36, 1.05], [0.34, 1.25], [0.2, 1.46], [0, 1.52]], { seg: 26, steps: 26 }); body.deleteAttribute('uv');
  paint(body, (x, y, z) => z > 0.12 && y < 0.82 && Math.abs(x) < 0.3 * smooth(0.9, 0.6, y) + 0.03 ? '#ffcf3d' : C('#d8203f').lerp(C('#ff5b52'), smooth(0, 1.4, y))); out.push(body);
  for (const s of [-1, 1]) out.push(part(ball(0.17, 14), { p: [s * 0.17, 1.2, 0.24], s: [1, 1.15, 0.5], c: '#fff4e6' }), part(capsule2(0.06, 0.1), { p: [s * 0.15, 0.04, 0.12], r: [1.3, 0, 0], c: '#ff9a2e' }));
  out.push(part(lathe([[0.15, 0], [0.13, 0.14], [0.05, 0.3], [0, 0.34]], { seg: 14, steps: 10 }), { p: [0, 1.2, 0.32], r: [2.15, 0, 0], c: '#ff9a2e', top: '#ffcf52' }), cheek(0.07, [-0.27, 1.06, 0.26], '#ff9db0', [0, -0.6, 0]), cheek(0.07, [0.27, 1.06, 0.26], '#ff9db0', [0, 0.6, 0]));
  for (const [x, c] of [[-0.1, '#1a8fe0'], [0, '#ffcf3d'], [0.1, '#17b58a']]) out.push(part(capsule2(0.075, 0.6), { p: [x, 0.05, -0.5], r: [1.05, 0, x], c }));
  // captain's hat
  out.push(part(lathe([[0.3, 0], [0.33, 0.1], [0.46, 0.22], [0.42, 0.32], [0, 0.36]], { seg: 24 }), { p: [0, 1.42, -0.03], r: [-0.08, 0, 0], c: '#ffffff', top: '#f4f8ff' }), part(cyl(0.325, 0.31, 0.13, 24), { p: [0, 1.47, -0.03], r: [-0.08, 0, 0], c: '#24439c' }), part(ball(0.3, 16), { p: [0, 1.42, 0.2], s: [0.85, 0.14, 0.7], c: '#1b2f6e' }), part(ball(0.07, 10), { p: [0, 1.55, 0.3], c: '#ffd23f' }));
  g.add(mesh(join(out), clay(null, { rim: 0.45 })));
  const wing = puffy([[0, 0], [0.16, -0.12], [0.2, -0.42], [0.05, -0.72], [-0.12, -0.45], [-0.13, -0.12]], { depth: 0.05, bevel: 0.05 }); paint(wing, (x, y) => y < -0.5 ? '#1a8fe0' : y < -0.28 ? '#ffcf3d' : '#e8334a', null, { jitter: 0 });
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.4, 0.95, 0); w.add(mesh(part(wing, { r: [0, s * 1.35, 0] }), clay())); g.add(w); return w; });
  const e = eyes({ r: 0.095, gap: 0.32, style: 'big', iris: '#35220f', turn: 0.3 }); e.position.set(0, 1.25, 0.31); g.add(e);
  return { g, wings, e };
}
/** friendly crab, faces +Z, about 1.7 wide */
export function crab() {
  const g = new THREE.Group(), out = [], red = { c: '#e0362f', top: '#ff8a55' };
  const b = deform(ball(0.62, 32), (v) => { v.y *= 0.68; v.x *= 1.22; v.z *= 0.92; if (v.y < 0) v.y *= 0.7; }); paint(b, (x, y, z) => y < -0.12 ? '#ffd9a8' : C('#e0362f').lerp(C('#ff8f58'), smooth(-0.1, 0.45, y))); out.push(part(b, { p: [0, 0.62, 0] }));
  for (const [x, z, r] of [[-0.35, -0.1, 0.09], [0.3, -0.2, 0.11], [0.02, -0.3, 0.07], [0.48, 0.08, 0.06], [-0.12, 0.08, 0.05]]) out.push(part(ball(r, 10), { p: [x, 0.62 + 0.4 * Math.sqrt(Math.max(0, 1 - (x / 0.76) ** 2 - (z / 0.57) ** 2)), z], s: [1, 0.35, 1], c: '#ffb37a' }));
  for (const s of [-1, 1]) { out.push(part(tube([[s * 0.2, 0.9, 0.25], [s * 0.23, 1.15, 0.32]], 0.06, { seg: 6, sides: 8 }), red), cheek(0.12, [s * 0.42, 0.62, 0.46], '#ff9db0', [0, s * 0.6, 0])); }
  out.push(smile(0.21, { p: [0, 0.7, 0.575], th: 0.03, drop: 0.55 })); g.add(mesh(join(out), shiny(null, { rough: 0.45 })));
  const legs = [-1, 1].map((s) => { const L = []; for (let i = 0; i < 3; i++) { const a = -0.75 + i * 0.5; const c = Math.cos(a), d = Math.sin(a); L.push(part(tube([[s * 0.5 * c, 0.5, d * 0.4], [s * 0.98 * c, 0.62, d * 0.85], [s * 1.12 * c, 0.03, d * 1.05]], (t) => 0.085 - 0.045 * t, { seg: 12, sides: 7 }), red)); } const m = mesh(join(L), shiny(null, { rough: 0.45 }), { cast: false }); g.add(m); return m; });
  const claws = [-1, 1].map((s) => {
    const q = new THREE.Group(); q.position.set(s * 0.62, 0.66, 0.3); const k = s < 0 ? 1.25 : 1;
    const c = puffy([[0, -0.08], [-0.2, 0.12], [-0.2, 0.42], [-0.02, 0.66], [-0.03, 0.4], [0.05, 0.36], [0.14, 0.6], [0.25, 0.34], [0.18, 0.06]], { depth: 0.1, bevel: 0.08, curveSegments: 36 });
    q.add(mesh(join([part(tube([[0, 0, 0], [s * 0.32, 0.02, 0.12], [s * 0.42, 0.3, 0.16]], 0.09, { seg: 12, sides: 8 }), red), part(c, { p: [s * 0.42, 0.34, 0.18], s: [s * k, k, k], c: '#e0362f', top: '#ff9a62' })]), shiny(null, { rough: 0.45 }))); g.add(q); return q; });
  const e = eyes({ r: 0.17, gap: 0.46, iris: '#2a1a3a', turn: 0.1 }); e.position.set(0, 1.27, 0.33); g.add(e);
  return { g, legs, claws, e };
}
export function gull() {
  const out = [part(ball(0.4, 14), { s: [0.75, 0.7, 1.5], c: '#dfe9f5', top: '#ffffff' }), part(ball(0.25, 14), { p: [0, 0.18, 0.6], c: '#ffffff' }), part(new THREE.ConeGeometry(0.08, 0.28, 8), { p: [0, 0.14, 0.9], r: [Math.PI / 2, 0, 0], c: '#ffb02e' }), part(ball(0.045, 6), { p: [-0.17, 0.25, 0.76], c: '#1c1626' }), part(ball(0.045, 6), { p: [0.17, 0.25, 0.76], c: '#1c1626' }), part(ball(0.22, 8), { p: [0, 0.05, -0.7], s: [1, 0.25, 1.2], c: '#c6d6ea' })];
  for (const s of [-1, 1]) { const w = new THREE.BoxGeometry(1.7, 0.07, 0.6, 12, 1, 2).translate(s * 0.95, 0, 0), g = deform(w, (v) => { const k = Math.abs(v.x) / 1.8; v.z = v.z * (1 - k * k * 0.75) - 0.45 * k * k; v.y += 0.28 * Math.sin(k * 2.6); }); paint(g, (x) => Math.abs(x) > 1.4 ? '#4a5a78' : '#f3f8ff', null, { jitter: 0 }); out.push(g); }
  return join(out);
}

export function kite() {
  const g = new THREE.Group(), q = [[0, 1.25], [0.95, 0.2], [0, -1.35], [-0.95, 0.2]], tri = (a, b, c) => { const h = puffy([a, b, c], { round: false, depth: 0.03, bevel: 0.03, bevelSegments: 1 }); return part(h, { c, jitter: 0 }); }, out = [], o = [0, 0.2];
  [['#ff4f6e', 0, 1], ['#ffc531', 1, 2], ['#18b7c9', 2, 3], ['#8a5cf6', 3, 0]].forEach(([c, a, b]) => { const h = puffy([q[a], q[b], o], { round: false, depth: 0.03, bevel: 0.03, bevelSegments: 1 }); out.push(part(h, { c, jitter: 0 })); });
  for (const s of [-1, 1]) out.push(part(ball(0.11, 10), { p: [s * 0.24, 0.3, 0.07], s: [1, 1.2, 0.4], c: '#ffffff' }), part(ball(0.06, 8), { p: [s * 0.23, 0.29, 0.11], s: [1, 1.2, 0.4], c: '#1b1220' })); out.push(smile(0.18, { p: [0, 0.02, 0.08], th: 0.03 })); g.add(mesh(join(out), clay(), { cast: false }));
  const tl = [paint(pipe([...Array(12)].map((_, i) => V(0.3 * Math.sin(i * 0.9), i * 0.3, 0)), Array(12).fill(0.025), 4), '#ffffff')]; for (let i = 1; i < 6; i++) for (const s of [-1, 1]) tl.push(part(ball(0.16, 7), { p: [0.3 * Math.sin(i * 1.9) + s * 0.15, i * 0.63, 0], s: [1.1, 0.7, 0.4], c: ['#ff4f6e', '#ffc531', '#18b7c9', '#8a5cf6', '#ff8a3d'][i - 1] }));
  g.add(mesh(join(tl), sea(null, { caus: 0, wave: [0.6, 3.4, 2.2, 1.4] }), { p: [0, -1.35, 0], r: [Math.PI, 0, 0], cast: false })); return g;
}
export function babyTurtle() {
  const out = [part(ball(0.4, 16), { p: [0, 0.2, 0], s: [0.95, 0.6, 1.15], c: '#1f8f6f', top: '#a6e87a' }), part(ball(0.4, 14), { p: [0, 0.15, 0], s: [1.02, 0.25, 1.22], c: '#ffe0a0' }), part(ball(0.2, 14), { p: [0, 0.28, 0.58], c: '#6fcf80', top: '#b4ee90' })];
  for (const s of [-1, 1]) out.push(part(ball(0.07, 8), { p: [s * 0.13, 0.36, 0.7], s: [0.8, 1.1, 0.7], c: '#1b1220' }), part(ball(0.025, 6), { p: [s * 0.13 + 0.02, 0.39, 0.76], c: '#ffffff' }), part(ball(0.3, 10), { p: [s * 0.48, 0.1, 0.28], r: [0, s * 0.6, s * -0.2], s: [1, 0.22, 0.5], c: '#6fcf80', top: '#a6e88a' }), part(ball(0.17, 8), { p: [s * 0.36, 0.07, -0.36], s: [1, 0.25, 0.8], c: '#6fcf80' }));
  return join(out);
}
export async function buildBeach(ctx, S) {
  const r = rng(21), mats = clay(null, { rim: 0.25 }), out = {}, near = out.near = new THREE.Group(), palms = out.palms = new THREE.Group(); S.add(near, palms);
  const leaf = sea(null, { caus: 0, wave: [0.32, 7, 0.9, 0.12], rim: 0.45, rough: 0.6, doubleSide: true });
  const pa = palmGeo(3), pb = palmGeo(11, 6, 1.5); await ctx.tick();
  palms.add(instances(pa, leaf, [{ p: on(-9.6, 7.2), r: [0, -0.15, 0], s: 1.0 }, { p: on(12.4, 5.6), r: [0, 2.75, 0], s: 0.98 }, { p: on(-15.5, 1), r: [0, 0.3, 0], s: 1.12 }, { p: on(-23, -8), r: [0, 1.4, 0], s: 1.05 }, { p: on(18.5, 5), r: [0, 4, 0], s: 1.2 }]));
  palms.add(instances(pb, leaf, [{ p: on(-11.5, 4.4), r: [0, 2.3, 0], s: 1 }, { p: on(-19, -5), r: [0, 3.4, 0], s: 1.1 }, { p: on(-26, -3), r: [0, 5, 0], s: 1.3 }, { p: on(15.5, 3.4), r: [0, 0.9, 0], s: 0.95 }, { p: on(24, 7), r: [0, 2, 0], s: 1.3 }])); await ctx.tick();
  const castle = mesh(sandcastle(), clay(null, { rough: 0.95, rim: 0.2 }), { p: on(-4.3, 5.8, -0.12), r: [0, 0.28, 0], s: 0.98 }); near.add(castle); await ctx.tick();
  const fg = deform(new THREE.BoxGeometry(0.85, 0.5, 0.04, 12, 3, 1).translate(0.42, 0, 0), (v) => { v.y *= 1 - v.x * 0.15; }); paint(fg, (x, y) => Math.hypot(x - 0.42, y) < 0.14 ? '#fff6d8' : '#ff3f6e', null, { jitter: 0 });
  const flag = mesh(fg, clay(), { p: [-4.34, castle.position.y + 5.0, 5.66], cast: false }); S.add(flag); out.flag = flag;
  const para = new THREE.Group(); para.add(mesh(parasol(), clay(null, { doubleSide: true, rim: 0.4, rough: 0.7 }), { p: [0, 2.3, 0] })); para.position.set(...on(6.9, 6.2)); para.rotation.set(0.12, 0.2, 0.17); near.add(para); out.para = para; await ctx.tick();
  near.add(mesh(beachToys(), clay(null, { rough: 0.6, rim: 0.3 }))); await ctx.tick();
  // tropical bushes with flowers close the sides
  const leafy = puffy([[0, 0], [0.32, 0.35], [0.3, 0.9], [0, 1.35], [-0.3, 0.9], [-0.32, 0.35]], { depth: 0.03, bevel: 0.05, bevelSegments: 1, curveSegments: 10 });
  const bent = Array.from({ length: 17 }, (_, i) => { const a = i * 2.4, t = 0.25 + 0.055 * i, q = new THREE.Matrix4().makeRotationY(Math.PI / 2 - a).multiply(new THREE.Matrix4().makeRotationX(t)); const o = part(leafy, { s: 0.95 + 0.25 * r(), c: '#16814f', top: '#8fe05a' }); o.applyMatrix4(q); return o; });
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4, h = 0.85 + 0.15 * i; for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; bent.push(part(ball(0.17, 6), { p: [Math.cos(a) * 0.45 + Math.cos(b) * 0.17, h + Math.sin(b) * 0.13, Math.sin(a) * 0.45 + 0.25], s: [1, 1, 0.45], c: '#ff4f9a', top: '#ffa3cf' })); } bent.push(part(ball(0.1, 8), { p: [Math.cos(a) * 0.45, h, Math.sin(a) * 0.45 + 0.32], c: '#ffd84a' })); }
  const bl = [[-7.6, 10.6, 1.0], [-9.2, 9.2, 1.2], [-11.5, 7.6, 1.4], [-14.5, 4, 1.5], [9.6, 9.8, 1.0], [11.3, 8, 1.35], [14, 6, 1.5], [-18, -3, 1.6], [-21, -9, 1.7], [-16.5, 0.5, 1.3], [-25, -7, 2], [17, 6, 1.7], [21, 4.5, 1.8], [-8.5, 18.5, 1.5], [-12, 23, 1.8], [-16, 17, 1.9], [13.5, 17, 1.4], [-20, 27, 2.1], [21, 21, 1.8]];
  palms.add(instances(join(bent), sea(null, { caus: 0, wave: [0.06, 1.2, 1.1, 0.8], rim: 0.4, rough: 0.55 }), bl.map(([x, z, s]) => ({ p: on(x, z, -0.1), r: [0, r() * 6, 0], s })), { cast: false })); await ctx.tick();
  // lighthouse on its rock
  const lh = new THREE.Group(); lh.position.set(21, 1.7, -33); lh.scale.setScalar(1.35); const L = mesh(lighthouse(), clay(null, { rim: 0.3, rough: 0.6 })); lh.add(L); out.lamp = mesh(ball(0.55, 14), glow('#fff0a0', 1.5).clone(), { p: [0, 8.95, 0], s: [1.3, 1, 1.3], cast: false }); lh.add(out.lamp); S.add(lh); out.lighthouse = lh;
  const rocks = []; for (let i = 0; i < 13; i++) { const a = i * 2.4, d = i ? 2.2 + 0.42 * i : 0; rocks.push(part(blob(i ? 2.5 - 0.09 * i : 5.2, { detail: 5, lumps: 0.3, freq: 1.4, seed: i, squash: i ? 0.75 : 0.42 }), { p: [21 + Math.cos(a) * d, i ? -0.2 : 0, -33 + Math.sin(a) * d], c: '#75609c', top: i % 3 ? '#e0a98e' : '#8fd66a' })); } S.add(mesh(join(rocks), sea(null, { rough: 0.9 }))); await ctx.tick();
  // stilt huts with a little pier, on the left headland
  const huts = instances(hut(), mats, [{ p: [-13.6, 0.4, -15.5], r: [0, 0.7, 0], s: 1.05 }, { p: [-19, 0.4, -20.5], r: [0, 0.5, 0], s: 1.15 }]); S.add(huts);
  const pier = []; for (let i = 0; i < 16; i++) { const u = i / 15, x = -20.2 + u * 5.2 + (u > 0.5 ? 0 : 0), z = -14.6 - u * 3.5; pier.push(part(rbox(0.42, 0.12, 1.3, 0.04, 2), { p: [x, 1.75, z], r: [0, 0.6 + r.range(-0.05, 0.05), 0], c: i % 3 ? '#d39a62' : '#eab87f' })); if (i % 4 === 0) for (const s of [-0.5, 0.5]) pier.push(part(cyl(0.09, 0.1, 3.2, 7), { p: [x + s * 0.55, 0.5, z + s * 0.9], c: '#8a5a3c' })); } S.add(mesh(join(pier), mats)); await ctx.tick();
  // far islands, layered into the haze
  const isl = [], I = (x, z, w, h, c, t, seed) => isl.push(part(blob(1, { detail: 9, lumps: 0.5, freq: 1.7, seed }), { p: [x, -h * 0.25, z], s: [w, h * 1.2, w * 0.5], c, top: t, jitter: 0.1 }));
  I(-46, -95, 17, 11, '#2ba57e', '#a6e66a', 2); I(-30, -112, 12, 7, '#36ae92', '#8fdf7f', 5); I(48, -105, 17, 9, '#2fa88a', '#a0e27a', 7); I(70, -120, 18, 15, '#3aa6a0', '#8ed89a', 9); I(-75, -110, 20, 16, '#3d9fae', '#8ad6a5', 12);
  const vol = lathe([[17, 0], [12.5, 3], [7, 9.5], [3.4, 15.5], [2.6, 16.2], [1.6, 15.2], [0, 14.8]], { seg: 40, steps: 40 }); const vg = deform(vol, (v) => { const a = Math.atan2(v.z, v.x), q = Math.hypot(v.x, v.z); const k = 1 + 0.09 * Math.sin(a * 7 + v.y * 0.3) + 0.05 * Math.sin(a * 13); if (q > 3) { v.x *= k; v.z *= k; } });
  isl.push(part(paint(vg, (x, y, z) => { const w = y + 1.4 * Math.sin(Math.atan2(z, x) * 7); return w > 12.6 ? '#ff8f7a' : w > 6 ? C('#7a6fc0').lerp(C('#b38fd6'), smooth(6, 12, w)) : C('#2ba57e').lerp(C('#8edc74'), smooth(0, 6, w)); }), { p: [4, -0.5, -135] }));
  S.add(mesh(join(isl), clay(null, { rim: 0.4, rough: 0.9 }), { cast: false, receive: false })); await ctx.tick();
  const puffs = [part(cloudGeo(7, 5, 6), { p: [4, 16.5, -135], s: [0.9, 1, 0.9] }), part(cloudGeo(9, 8, 6), { p: [7.5, 21, -136] }), part(cloudGeo(6, 9, 5), { p: [12.5, 25.5, -137] })];
  const cm = clay(null, { rim: 0.6, emissive: '#a8c4ea', emissiveIntensity: 0.32 }); out.smoke = mesh(join(puffs), cm, { cast: false, receive: false }); S.add(out.smoke); await ctx.tick();
  const cg = cloudGeo(16, 4, 8), cl = [[-30, 30, -120, 1.5], [40, 31, -125, 1.45], [-62, 21, -140, 1.8], [66, 38, -150, 1.7], [-12, 41, -140, 1.35], [22, 47, -150, 1.2], [84, 22, -150, 1.5], [-48, 48, -150, 1.4]]; out.cloudList = cl; out.clouds = instances(cg, cm, cl.map(([x, y, z, s]) => ({ p: [x, y, z], s })), { cast: false, receive: false }); out.clouds.frustumCulled = false; S.add(out.clouds);
  return out;
}
