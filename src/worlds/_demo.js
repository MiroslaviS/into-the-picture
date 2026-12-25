// Smallest complete world. Shows the contract; not in the game.
import * as THREE from 'three';
import { clay, shiny, glow, part, merge, model, mesh, ball, blob, tube, lathe, rbox, puffy, terrain, instances, scatter, rng, fbm2, eyes, reaction, motes, cloudGeo, water, noise2 } from '../kit.js';
const height = (x, z) => fbm2(x * 0.04, z * 0.04) * 2.5 * Math.min(1, Math.hypot(x, z) / 14);
export default {
  id: '_demo', name: 'Demo', theme: { felt: '#7fcf8a', accent: '#ff7a59' }, wipe: ['#ffffff', '#cfe8ff'], fov: 50,
  env: { sky: { top: '#3f9ef5', mid: '#8fd0ff', horizon: '#e6f7ff', sunDir: [0.5, 0.5, -0.7] }, fog: { color: '#d8f0ff', near: 40, far: 150 }, sun: { color: '#fff0cc', intensity: 3, dir: [0.6, 0.8, 0.4] }, hemi: { sky: '#cfeaff', ground: '#a8d070', intensity: 1.2 } },
  arrive: { duration: 5, keys: [{ p: [-8, 9, 24], look: [0, 1, 0] }, { p: [0, 4, 14], look: [0, 1.5, 0] }] },
  flight: { duration: 14, keys: [{ p: [0, 4, 14], look: [0, 1.5, 0] }, { p: [6, 3, 6], look: [0, 1.2, 0], speed: 0.6 }, { p: [4, 4, -8], look: [-6, 2, -20] }, { p: [-6, 6, -24], look: [-10, 8, -60] }] },
  async build(ctx) {
    const r = rng(3), S = ctx.scene;
    S.add(terrain({ height, color: (x, z, y) => (y > 0.4 ? '#9ade5a' : '#6cc653') })); await ctx.tick();
    const tree = merge([part(tube([[0, 0, 0], [0.1, 1, 0], [0, 2, 0]], (t) => 0.28 - 0.12 * t), { c: '#7a4a2b', top: '#a86b3d' }), part(blob(1.2, { seed: 1 }), { p: [0, 2.7, 0], c: '#2f9e4f', top: '#8fe06a' }), part(blob(0.8, { seed: 2 }), { p: [0.7, 2.2, 0.3], c: '#2f9e4f', top: '#7ad65c' })]);
    S.add(instances(tree, clay(null, { sway: 0.06, swayHeight: 3 }), scatter(60, 3, () => { const x = r.range(-40, 40), z = r.range(-50, 20); return Math.hypot(x, z) < 9 || Math.abs(x) < 7 ? null : [x, z]; }).map(([x, z]) => ({ p: [x, height(x, z), z], r: [0, r() * 6, 0], s: r.range(0.8, 1.5) }))));
    const pal = new THREE.Group(); pal.add(model([part(blob(0.8, { lumps: 0.04 }), { p: [0, 0.8, 0], c: '#ff8a5c', top: '#ffc07a' })])); const e = eyes({ r: 0.16, gap: 0.45 }); e.position.set(0, 1.05, 0.7); pal.add(e); S.add(pal);
    const re = reaction(pal, { kind: 'spin', height: 1.4 });
    const cl = mesh(cloudGeo(9, 4), clay(null, { rim: 0.6 }), { p: [-8, 14, -30], cast: false }); S.add(cl, motes({ count: 120 }));
    return { tappables: [{ object: pal, radius: 1, offset: [0, 0.8, 0], onTap: () => { re.trigger(); ctx.sfx('boing'); } }], update(t) { re.update(t); e.blink(t); cl.position.x = -8 + Math.sin(t * 0.1) * 3; } };
  },
};
