// Camera rail: turns a handful of keys into a smooth, eased, arc-length-paced flight.
import * as THREE from 'three';

const HZ = 60;
const gauss = (arr, dim, sigma) => { // smooths, keeps both ends exactly in place (odd reflection)
  const n = arr.length / dim, R = Math.ceil(sigma * 3), w = [], out = new Float64Array(arr.length);
  let sum = 0; for (let k = -R; k <= R; k++) { const g = Math.exp(-0.5 * (k / sigma) ** 2); w.push(g); sum += g; }
  const at = (i, d) => i < 0 ? 2 * arr[d] - arr[Math.min(n - 1, -i) * dim + d] : i >= n ? 2 * arr[(n - 1) * dim + d] - arr[Math.max(0, 2 * (n - 1) - i) * dim + d] : arr[i * dim + d];
  for (let i = 0; i < n; i++) for (let d = 0; d < dim; d++) { let s = 0; for (let k = -R; k <= R; k++) s += w[k + R] * at(i + k, d); out[i * dim + d] = s / sum; }
  return out;
};

/**
 * keys: [{p:[x,y,z], look:[x,y,z], speed?:1}], duration in seconds.
 * speed is a relative pace near that key (0.5 = linger, 1.5 = whoosh).
 */
export function makePath(keys, duration, { easeIn = 2.5, easeOut = 0, bank = 1 } = {}) {
  const V = (a) => new THREE.Vector3(...a);
  const pc = new THREE.CatmullRomCurve3(keys.map((k) => V(k.p)), false, 'centripetal');
  const N = 1600, segs = keys.length - 1, pos = [], dir = [], sp = [];
  const a = new THREE.Vector3(), l = new THREE.Vector3(), prev = new THREE.Vector3(), pd = new THREE.Vector3();
  const lc = new THREE.CatmullRomCurve3(keys.map((k) => V(k.look)), false, 'centripetal');
  for (let i = 0; i <= N; i++) {
    const u = i / N; pc.getPoint(u, a); lc.getPoint(u, l);
    const f = u * segs, k = Math.min(segs - 1, Math.floor(f)), t = f - k, e = t * t * (3 - 2 * t);
    pos.push(a.x, a.y, a.z); l.sub(a).normalize(); dir.push(l.x, l.y, l.z);
    sp.push((keys[k].speed ?? 1) * (1 - e) + (keys[k + 1].speed ?? 1) * e);
  }
  const L = pc.getLength(), cost = [0];
  for (let i = 1; i <= N; i++) {
    a.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); prev.set(pos[i * 3 - 3], pos[i * 3 - 2], pos[i * 3 - 1]);
    l.set(dir[i * 3], dir[i * 3 + 1], dir[i * 3 + 2]); pd.set(dir[i * 3 - 3], dir[i * 3 - 2], dir[i * 3 - 1]);
    cost.push(cost[i - 1] + (a.distanceTo(prev) * duration / Math.max(L, 1e-3) + l.angleTo(pd) / 0.9) / sp[i]);
  }
  const total = cost[N], M = Math.max(2, Math.round(duration * HZ));
  let P = new Float64Array((M + 1) * 3), D = new Float64Array((M + 1) * 3);
  // time -> progress with eased ends
  const prog = [0]; for (let i = 1; i <= M; i++) { const t = i / HZ, r = duration - t, s = (x) => x * x * (3 - 2 * x);
    const v = (easeIn ? s(Math.min(1, t / easeIn)) : 1) * (easeOut ? s(Math.min(1, Math.max(0, r) / easeOut)) : 1); prog.push(prog[i - 1] + v); }
  let j = 0;
  for (let i = 0; i <= M; i++) {
    const c = prog[i] / prog[M] * total; while (j < N - 1 && cost[j + 1] < c) j++;
    const f = Math.min(1, Math.max(0, (c - cost[j]) / Math.max(1e-9, cost[j + 1] - cost[j])));
    for (let d = 0; d < 3; d++) { P[i * 3 + d] = pos[j * 3 + d] * (1 - f) + pos[j * 3 + 3 + d] * f; D[i * 3 + d] = dir[j * 3 + d] * (1 - f) + dir[j * 3 + 3 + d] * f; }
  }
  P = gauss(P, 3, HZ * 0.45); D = gauss(D, 3, HZ * 0.55);
  let roll = new Float64Array(M + 1);
  for (let i = 1; i < M; i++) { const y0 = Math.atan2(D[i * 3 - 3], D[i * 3 - 1]), y1 = Math.atan2(D[i * 3 + 3], D[i * 3 + 5]);
    let dy = y1 - y0; if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI; roll[i] = Math.max(-0.07, Math.min(0.07, dy * HZ / 2 * 0.14 * bank)); }
  roll = gauss(roll, 1, HZ * 0.5); const r0 = roll[0], r1 = roll[M];
  for (let i = 0; i <= M; i++) { const t = i / HZ; roll[i] = roll[i] * Math.min(1, t) * (easeOut ? Math.min(1, duration - t) : 1) - 0 * (r0 + r1); }
  const m = new THREE.Matrix4(), eye = new THREE.Vector3(), tgt = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3(0, 0, 1), qr = new THREE.Quaternion();
  const path = {
    duration, length: L,
    /** Places camera at time t (seconds). */
    apply(camera, t) {
      const x = Math.min(M, Math.max(0, t * HZ)), i = Math.min(M - 1, Math.floor(x)), f = x - i, g = (A, d) => A[i * 3 + d] * (1 - f) + A[i * 3 + 3 + d] * f;
      eye.set(g(P, 0), g(P, 1), g(P, 2)); tgt.set(g(D, 0), g(D, 1), g(D, 2)).normalize().add(eye);
      camera.position.copy(eye); m.lookAt(eye, tgt, up); camera.quaternion.setFromRotationMatrix(m);
      camera.quaternion.multiply(qr.setFromAxisAngle(z, roll[i] * (1 - f) + roll[i + 1] * f)); camera.updateMatrixWorld();
    },
    /** Comfort report: top speed (units/s), top turn (deg/s), top turn change (deg/s^2) */
    stats() {
      let v = 0, w = 0, wj = 0, wp = 0, tw = 0; const A = new THREE.Vector3(), B = new THREE.Vector3();
      for (let i = 1; i <= M; i++) { v = Math.max(v, Math.hypot(P[i * 3] - P[i * 3 - 3], P[i * 3 + 1] - P[i * 3 - 2], P[i * 3 + 2] - P[i * 3 - 1]) * HZ);
        A.set(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]); B.set(D[i * 3 - 3], D[i * 3 - 2], D[i * 3 - 1]); const r = A.angleTo(B) * HZ * 57.3; if (r > w) { w = r; tw = i / HZ; } if (i > 1) wj = Math.max(wj, Math.abs(r - wp) * HZ); wp = r; }
      return { length: +L.toFixed(1), maxSpeed: +v.toFixed(2), maxTurnDegPerSec: +w.toFixed(1), atSec: +tw.toFixed(1), maxTurnAccel: +wj.toFixed(0) };
    },
  };
  return path;
}
