// Pip, the little puzzle piece who hides somewhere in every flight. Feet at y = 0, about 1 unit tall, faces +Z.
import * as THREE from 'three';
import { TAU, smooth, clay, part, model, puffy, ball, capsule, eyes } from './kit.js';

const arc = (cx, cy, r, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const D = Math.PI / 180;
// a real jigsaw outline: knob on top and right, socket on the left
const corner = (x, y, a) => arc(x, y, 0.07, a * D, (a + 90) * D, 5);
const OUTLINE = [...corner(-0.23, 0.31, 180), ...corner(0.23, 0.31, 270), [0.3, 0.5], ...arc(0.37, 0.56, 0.095, -140 * D, 140 * D), [0.3, 0.62], ...corner(0.23, 0.77, 0), [0.06, 0.84], ...arc(0, 0.92, 0.1, -50 * D, 230 * D), [-0.06, 0.84], ...corner(-0.23, 0.77, 90), [-0.3, 0.62], ...arc(-0.24, 0.56, 0.085, 130 * D, -130 * D), [-0.3, 0.5]];

export function makeFriend() {
  const root = new THREE.Group(), body = new THREE.Group(), limb = (len, r, c) => part(capsule(r, len, 10), { p: [0, -len / 2, 0], c }); root.name = 'pip'; root.visible = false; root.userData.noHit = true; root.add(body);
  body.add(model([
    part(puffy(OUTLINE, { depth: 0.08, bevel: 0.095, round: false, bevelSegments: 4 }), { p: [0, 0, -0.05], c: '#ffffff' }), // white rim, like a sticker, so Pip stands out in every world
    part(puffy(OUTLINE, { depth: 0.16, bevel: 0.035, round: false, bevelSegments: 4 }), { p: [0, 0, 0.03], c: '#ff7a1f', top: '#ffb13d' }),
    part(ball(0.055, 12), { p: [-0.2, 0.47, 0.14], s: [1, 0.75, 0.4], c: '#ff5d8f' }), part(ball(0.055, 12), { p: [0.2, 0.47, 0.14], s: [1, 0.75, 0.4], c: '#ff5d8f' }),
    part(puffy([[-0.1, 0.46], ...arc(0, 0.46, 0.1, 180 * D, 360 * D, 14)], { depth: 0.02, bevel: 0.012, round: false }), { p: [0, 0, 0.135], c: '#7a1d3a' }), part(ball(0.05, 12), { p: [0, 0.392, 0.142], s: [1, 0.5, 0.3], c: '#ff8fab' }), // a big open smile
  ], clay(null, { rough: 0.45, rim: 0.5 })));
  const eye = eyes({ r: 0.1, gap: 0.23, iris: '#3a2a8c', turn: 0.08 }); eye.position.set(0, 0.6, 0.135); body.add(eye);
  const arms = [-1, 1].map((s) => { const a = model([limb(0.2, 0.038, '#ff8a2a'), part(ball(0.065, 12), { p: [0, -0.24, 0], c: '#ffffff' })]); a.position.set(s * 0.33, 0.36, s > 0 ? 0.14 : 0.04); body.add(a); return a; });
  const legs = [-1, 1].map((s) => { const l = model([limb(0.14, 0.045, '#ff8a2a'), part(ball(0.085, 12), { p: [0, -0.18, 0.04], s: [1, 0.62, 1.4], c: '#5a3ec8' })]); l.position.set(s * 0.14, 0.23, 0); root.add(l); return l; });
  const c = new THREE.Vector3(), q = new THREE.Vector3(); let size = 1, foundAt = -1, base = new THREE.Vector3(), here = false, now = 0;
  const project = (cam) => { c.copy(base); c.y += size * 0.55; const dist = c.distanceTo(cam.position); c.project(cam); return { dist, r: size * 0.55 / (dist * Math.tan(cam.fov * Math.PI / 360)) }; };
  const F = {
    object: root,
    place(spot) { here = !!spot; foundAt = -1; root.visible = here; if (!here) return; base.set(...spot.p); size = spot.s; root.position.copy(base); root.scale.setScalar(size); },
    get waiting() { return here && foundAt < 0; },
    /** big enough and inside the frame? */
    inView(cam) { if (!F.waiting) return false; const { r } = project(cam); return c.z < 1 && Math.abs(c.x) < 0.95 && Math.abs(c.y) < 0.9 && r > 0.03; },
    /** a generous touch area, at least a child's fingertip */
    hit(ndc, cam) { if (!F.waiting) return false; const { r } = project(cam); return c.z < 1 && Math.hypot((c.x - ndc.x) * cam.aspect, c.y - ndc.y) < Math.max(0.11, r * 1.25); },
    find() { foundAt = now; },
    update(t, cam) {
      now = t; if (!here) return; const k = foundAt < 0 ? 0 : (t - foundAt) / 1.15; if (k >= 1) { root.visible = false; return; }
      q.copy(cam.position).sub(base); const yaw = Math.atan2(q.x, q.z), beat = t % 2.8, hop = foundAt < 0 && beat < 1 ? Math.abs(Math.sin(beat * TAU)) * (1 - beat * 0.4) : 0, up = foundAt < 0 ? hop * 0.22 : Math.sin(Math.min(1, k * 1.2) * Math.PI) * 0.9 + k * 0.4;
      root.rotation.set(0, yaw + smooth(0, 0.8, k) * TAU * 2, foundAt < 0 ? Math.sin(t * 2.2) * 0.07 : 0); root.position.copy(base); root.position.y += up * size; root.scale.setScalar(size * (1 - smooth(0.75, 1, k)));
      const sq = 1 + Math.sin(t * 4.4) * 0.02 - hop * 0.05; body.scale.set(1 / sq, sq, 1); eye.blink(t);
      arms[1].rotation.z = 2.5 + Math.sin(t * 9) * 0.35; arms[0].rotation.z = foundAt < 0 ? -0.45 - hop * 0.9 : -2.5 - Math.sin(t * 9) * 0.35; for (const [i, l] of legs.entries()) l.rotation.x = up > 0.02 ? (i ? 0.5 : -0.5) * Math.min(1, up * 4) : 0;
    },
  };
  return F;
}
