// Poses and moves for the two-legged friends (and a few helpers). Everything is set from phase numbers, nothing accumulates.
import { clamp, lerp } from '../../kit.js';
const R = (b, n, x, y, z, k) => { const o = b[n]; if (!o) return; o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; };
const hipY = (b, dy, k) => { const h = b.hips; h.position.y += (h.rest.y + dy - h.position.y) * k; };
const reach = (b, v, k) => { for (const n of ['armL', 'armR']) { const o = b[n]; o.scale.setScalar(o.scale.x + (v - o.scale.x) * k); } }; // arms stretch like rubber when they go up
/** big cartoon sprint. ph: radians, two steps per turn. k: blend towards the pose */
export function run(b, ph, k = 1) {
  const s = Math.sin(ph), c = Math.cos(ph), up = Math.abs(Math.cos(ph)); reach(b, 1, k);
  R(b, 'legL', -0.15 - 1.05 * s, 0, 0, k); R(b, 'legR', -0.15 + 1.05 * s, 0, 0, k); R(b, 'shinL', 0.25 + 1.25 * Math.max(0, c), 0, 0, k); R(b, 'shinR', 0.25 + 1.25 * Math.max(0, -c), 0, 0, k);
  R(b, 'armL', 0.15 + 1.1 * s, 0, 0.45, k); R(b, 'armR', 0.15 - 1.1 * s, 0, -0.45, k); R(b, 'foreL', -1.25 + 0.3 * s, 0, 0.25, k); R(b, 'foreR', -1.25 - 0.3 * s, 0, -0.25, k);
  R(b, 'hips', 0.16, 0.22 * s, 0.05 * c, k); R(b, 'chest', 0.2, -0.42 * s, 0, k); R(b, 'head', -0.24, 0.2 * s, -0.04 * c, k); hipY(b, -0.03 + 0.13 * up, k);
}
/** relaxed standing with a slow breath */
export function idle(b, t, k = 1) {
  const q = Math.sin(t * 2); reach(b, 1, k);
  R(b, 'legL', 0, 0, 0, k); R(b, 'legR', 0, 0, 0, k); R(b, 'shinL', 0, 0, 0, k); R(b, 'shinR', 0, 0, 0, k); R(b, 'armL', 0, 0, 0.35 + 0.05 * q, k); R(b, 'armR', 0, 0, -0.35 - 0.05 * q, k); R(b, 'foreL', -0.3, 0, 0, k); R(b, 'foreR', -0.3, 0, 0, k);
  R(b, 'hips', 0, 0, 0.03 * Math.sin(t), k); R(b, 'chest', 0.02 * q, 0, 0, k); R(b, 'head', 0.03 * q, 0.1 * Math.sin(t * 0.7), -0.03 * Math.sin(t), k); hipY(b, 0.01 * q, k);
}
/** one hand on the hip, the other waving high */
export function wave(b, t, k = 1) { idle(b, t, k); reach(b, 1.15, k); const w = Math.sin(t * 8.5); R(b, 'armR', 0, 0, 2.15 + 0.1 * w, k); R(b, 'foreR', 0, 0, 0.25 + 0.5 * w, k); R(b, 'armL', 0.1, 0, 0.15, k); R(b, 'foreL', -0.2, 0, 1.35, k); R(b, 'chest', 0, 0, 0.07 * w, k); R(b, 'head', -0.05, 0, 0.12, k); hipY(b, 0.03 * Math.abs(Math.sin(t * 4.2)), k); }
/** star jump: arms and legs flung out. a 0 (take-off) .. 1 (landing) */
export function leap(b, a, k = 1) { const o = Math.sin(clamp(a) * Math.PI); reach(b, 1 + 0.2 * o, k); R(b, 'legL', -0.9 * o, 0, -0.35 * o, k); R(b, 'legR', 0.75 * o, 0, 0.35 * o, k); R(b, 'shinL', 0.7 * o, 0, 0, k); R(b, 'shinR', 1.0 * o, 0, 0, k); R(b, 'armL', -0.3, 0, -1.9 * o, k); R(b, 'armR', -0.3, 0, 1.9 * o, k); R(b, 'foreL', -0.2, 0, -0.2, k); R(b, 'foreR', -0.2, 0, 0.2, k); R(b, 'hips', 0.05, 0, 0, k); R(b, 'chest', 0.1, 0, 0, k); R(b, 'head', -0.2, 0, 0, k); hipY(b, 0, k); }
/** arms out like a spinning top (turn the whole body yourself) */
export function spin(b, k = 1) { reach(b, 1.15, k); R(b, 'legL', -0.5, 0, -0.1, k); R(b, 'legR', 0.1, 0, 0.1, k); R(b, 'shinL', 1.1, 0, 0, k); R(b, 'shinR', 0, 0, 0, k); R(b, 'armL', 0, 0, -0.75, k); R(b, 'armR', 0, 0, 0.75, k); R(b, 'foreL', 0, 0, 0, k); R(b, 'foreR', 0, 0, 0, k); R(b, 'hips', 0, 0, 0, k); R(b, 'chest', 0, 0, 0, k); R(b, 'head', 0, 0, 0, k); hipY(b, 0.08, k); }
/** sitting in the mine cart with both arms in the air */
export function ride(b, t, k = 1) { reach(b, 1.3, k); const w = Math.sin(t * 7); R(b, 'legL', -1.4, 0, 0, k); R(b, 'legR', -1.4, 0, 0, k); R(b, 'shinL', 1.2, 0, 0, k); R(b, 'shinR', 1.2, 0, 0, k); R(b, 'armL', -0.2, 0, -2.0 - 0.15 * w, k); R(b, 'armR', -0.2, 0, 2.0 - 0.15 * w, k); R(b, 'foreL', 0, 0, -0.3 - 0.2 * w, k); R(b, 'foreR', 0, 0, 0.3 - 0.2 * w, k); R(b, 'hips', 0, 0, 0.05 * w, k); R(b, 'chest', 0.05, 0, 0.05 * w, k); R(b, 'head', -0.12, 0, -0.06 * w, k); hipY(b, 0, k); }
/** hanging from a bar with both hands above the head */
export function hang(b, t, k = 1) { reach(b, 1.6, k); const w = Math.sin(t * 2.2); R(b, 'legL', -0.35 + 0.25 * w, 0, -0.08, k); R(b, 'legR', -0.35 + 0.25 * Math.sin(t * 2.2 - 0.6), 0, 0.08, k); R(b, 'shinL', 0.7 + 0.2 * w, 0, 0, k); R(b, 'shinR', 0.7 - 0.2 * w, 0, 0, k); R(b, 'armL', 0, 0, -2.15, k); R(b, 'armR', 0, 0, 2.15, k); R(b, 'foreL', 0, 0, -0.45, k); R(b, 'foreR', 0, 0, 0.45, k); R(b, 'hips', 0.1 * w, 0, 0, k); R(b, 'chest', 0, 0, 0, k); R(b, 'head', 0.1, 0.15 * Math.sin(t), 0.08 * w, k); hipY(b, 0, k); }
/** throwing with the right arm: a 0..1 is one throw */
export function toss(b, t, a, k = 1) { idle(b, t, k); const up = clamp(a * 3), go = clamp((a - 0.4) * 6); R(b, 'armR', lerp(0.6 * up, -1.5, go), 0, lerp(2.2 * up, 0.3, go), k); R(b, 'foreR', lerp(-0.8 * up, -0.1, go), 0, 0.2, k); R(b, 'chest', lerp(-0.2 * up, 0.25, go) * (a < 0.8 ? 1 : 0.3), lerp(-0.4 * up, 0.35, go), 0, k); }
/** beating a drum with both hands */
export function drum(b, t, k = 1) { const w = Math.sin(t * 9); idle(b, t, k); R(b, 'armL', -0.7 - 0.45 * w, 0, 0.5, k); R(b, 'armR', -0.7 + 0.45 * w, 0, -0.5, k); R(b, 'foreL', -0.6 - 0.35 * w, 0, 0, k); R(b, 'foreR', -0.6 + 0.35 * w, 0, 0, k); R(b, 'head', 0.12 * Math.sin(t * 9), 0, 0.12 * Math.sin(t * 4.5), k); hipY(b, 0.04 * Math.abs(Math.sin(t * 4.5)), k); }
/** four dances on the same beat (2.2 beats a second) */
export function dance(b, t, kind = 0, k = 1) {
  const p = t * Math.PI * 2.2, s = Math.sin(p), c = Math.cos(p), h = Math.abs(s), s2 = Math.sin(p / 2); reach(b, 1.2, k);
  R(b, 'foreL', -0.2, 0, 0, k); R(b, 'foreR', -0.2, 0, 0, k);
  if (kind === 0) { R(b, 'armL', 0, 0, -1.75 - 0.4 * s, k); R(b, 'armR', 0, 0, 1.75 - 0.4 * s, k); R(b, 'hips', 0, 0, 0.16 * s, k); R(b, 'chest', 0, 0.2 * s2, -0.2 * s, k); R(b, 'head', 0, 0, 0.14 * s, k); R(b, 'legL', 0, 0, -0.16 * s, k); R(b, 'legR', 0, 0, -0.16 * s, k); R(b, 'shinL', 0, 0, 0, k); R(b, 'shinR', 0, 0, 0, k); hipY(b, 0, k); }
  else if (kind === 1) { R(b, 'armL', -1.3 * Math.max(0, s), 0, -0.3 - 0.9 * Math.max(0, s), k); R(b, 'armR', -1.3 * Math.max(0, -s), 0, 0.3 + 0.9 * Math.max(0, -s), k); R(b, 'legL', -1.0 * Math.max(0, -s), 0, 0, k); R(b, 'legR', -1.0 * Math.max(0, s), 0, 0, k); R(b, 'shinL', 1.1 * Math.max(0, -s), 0, 0, k); R(b, 'shinR', 1.1 * Math.max(0, s), 0, 0, k); R(b, 'hips', 0, 0.25 * s, 0, k); R(b, 'chest', 0.05, -0.3 * s, 0, k); R(b, 'head', -0.08 + 0.1 * h, 0.2 * s, 0, k); hipY(b, 0, k); }
  else if (kind === 2) { R(b, 'armL', 0, 0, -2.1 + 0.35 * c, k); R(b, 'armR', 0, 0, 2.1 + 0.35 * c, k); R(b, 'legL', -0.25 * h, 0, -0.18 * h, k); R(b, 'legR', -0.25 * h, 0, 0.18 * h, k); R(b, 'shinL', 0.5 * (1 - h), 0, 0, k); R(b, 'shinR', 0.5 * (1 - h), 0, 0, k); R(b, 'hips', 0, 0, 0, k); R(b, 'chest', 0, 0.25 * s2, 0, k); R(b, 'head', -0.1, 0.2 * s2, 0.1 * c, k); hipY(b, -0.03 + 0.03 * h, k); }
  else { const o = s2 > 0 ? 1 : -1, w = Math.abs(s2); R(b, 'armL', 0, 0, o > 0 ? -2.2 * w : 0.1, k); R(b, 'armR', 0, 0, o > 0 ? -0.1 : 2.2 * w, k); R(b, 'hips', 0, 0.3 * s2, 0.12 * s2, k); R(b, 'chest', 0, 0.2 * s2, -0.12 * s2, k); R(b, 'head', -0.08, 0.35 * s2, 0.1 * s, k); R(b, 'legL', 0, 0, -0.1 * s2, k); R(b, 'legR', 0, 0, -0.1 * s2, k); R(b, 'shinL', 0, 0, 0, k); R(b, 'shinR', 0, 0, 0, k); hipY(b, 0, k); }
}
/** hero with the trophy held high */
export function champion(b, t, k = 1) { const p = t * Math.PI * 2.2, s = Math.sin(p), s2 = Math.sin(p / 2); reach(b, 1.55, k); R(b, 'armL', -0.1, 0, -2.0, k); R(b, 'armR', -0.1, 0, 2.0, k); R(b, 'foreL', 0, 0, -0.45, k); R(b, 'foreR', 0, 0, 0.45, k); R(b, 'hips', 0, 0.12 * s2, 0.08 * s, k); R(b, 'chest', -0.04, 0.05 * s2, -0.08 * s, k); R(b, 'head', -0.08, 0.28 * Math.sin(t * 0.9), 0.07 * s, k); R(b, 'legL', 0, 0, -0.14 + 0.05 * s, k); R(b, 'legR', 0, 0, 0.14 + 0.05 * s, k); R(b, 'shinL', 0, 0, 0, k); R(b, 'shinR', 0, 0, 0, k); hipY(b, 0, k); }
/** swinging tail, any number of joints */
export function tail(b, t, { up = 0, amp = 0.25, sp = 3, lag = 0.7 } = {}) { for (let i = 1; b['tail' + i]; i++) { const o = b['tail' + i]; o.rotation.y = Math.sin(t * sp - i * lag) * amp; o.rotation.x = up + Math.sin(t * sp * 0.7 - i * lag) * amp * 0.4; } }
export function scarf(b, t, wind = 1) { if (!b.scarf1) return; b.scarf1.rotation.set(-0.1 + (1 - wind) * -0.9 + Math.sin(t * 11) * 0.16 * wind, Math.sin(t * 7) * 0.14, 0); b.scarf2.rotation.set(Math.sin(t * 11 - 1.1) * 0.35 * wind - (1 - wind) * 0.25, Math.sin(t * 7 - 1) * 0.2 * wind, 0); }
export function blink(b, t, seed = 0, wink = 0) { const c = (t + seed * 1.9 + 1.1) % 3.7, k = c < 0.18 ? Math.max(0.08, Math.abs(c - 0.09) / 0.09) : 1; b.eyeL.scale.y = k; b.eyeR.scale.y = Math.min(k, 1 - 0.9 * wink); }
export const ears = (b, t, seed = 0) => { const f = Math.pow(Math.max(0, Math.sin(t * 0.9 + seed * 3)), 12) * Math.sin(t * 22) * 0.35; b.earL.rotation.z = f; b.earR.rotation.z = -f * 0.6; };
