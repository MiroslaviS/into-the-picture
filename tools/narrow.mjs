// How long is Pip in view after each stop, on wide and narrow screens?   node tools/narrow.mjs
import * as THREE from '../node_modules/three/build/three.module.js'; import { readFile } from 'node:fs/promises'; import { makePath } from '../src/engine/path.js'; import { SPOTS } from '../src/spots.js';
const STOPS = new Function('return ' + (await readFile(new URL('../src/main.js', import.meta.url), 'utf8')).match(/const STOPS = (\{[\s\S]*?\});/)[1])(), v = new THREE.Vector3();
for (const id in STOPS) { const d = (await import(`../src/worlds/${id}.js`)).default, path = makePath(d.flight.keys, d.flight.duration, { easeIn: 2.8, easeOut: d.flight.easeOut ?? 0, bank: d.flight.bank ?? 1 });
  for (const [name, a] of [['phone upright', 0.5], ['tablet upright', 0.75], ['tablet', 1.33]]) { const cam = new THREE.PerspectiveCamera(d.fov ?? 50, a, 0.1, 500); cam.updateProjectionMatrix();
    const sec = SPOTS[id].map((s) => { const o = []; for (let t = s.from; t <= s.to; t += 0.25) { path.apply(cam, t); v.set(s.p[0], s.p[1] + s.s * 0.55, s.p[2]).project(cam); if (v.z < 1 && Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.9) o.push(t); } return o; });
    console.log(id.padEnd(7), name.padEnd(15), STOPS[id].map((st) => st + ': ' + Math.max(0, ...sec.map((o) => o.filter((t) => t > st + 0.5).length / 4)) + 's').join('  ')); } }
