// Renderer, post-processing, per-world scene (sky, sun, fog, shadows) and world loading.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { shared, motePx } from '../kit.js';
import { makePath } from './path.js';

export const PICTURE_ASPECT = 1.6; // 8 x 5 square cells

export class Stage {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false; r.setClearColor('#000');
    this.camera = new THREE.PerspectiveCamera(50, PICTURE_ASPECT, 0.1, 900);
    this.scene = new THREE.Scene();
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.renderToScreen = false;
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.6, 0.95);
    this.output = new OutputPass();
    for (const p of [this.renderPass, this.bloom, this.output]) this.composer.addPass(p);
    // final grade + themed wipe, writes display-ready colour
    this.grade = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { t: { value: null }, sat: { value: 1.08 }, vig: { value: 0.16 }, asp: { value: 1.6 }, wipe: { value: 0 }, wa: { value: new THREE.Color('#fff') }, wb: { value: new THREE.Color('#cfe8ff') }, time: shared.uTime },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float sat, vig, asp, wipe, time; uniform vec3 wa, wb;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main(){ vec3 c = texture2D(t, v).rgb; float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
          vec2 q = (v - .5) * vec2(min(asp, 1.8), 1.); c *= 1. - vig * smoothstep(.45, 1.05, length(q));
          if (wipe > .001) { // puffs grow from the edges to the middle, overlapping like a heap of clouds
            vec2 g = (v - .5) * vec2(asp, 1.) * 4.6; float best = -1.; float a = 0.; float shade = .75; float span = length(vec2(asp, 1.)) * 2.3;
            for (int L = 0; L < 2; L++) { vec2 off = vec2(float(L) * 7.31, float(L) * 3.17); vec2 n = floor(g + off);
              for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 id = n + vec2(i, j); vec2 ctr = id + vec2(h(id), h(id + 9.)) - off;
                float far = clamp(length(ctr) / span, 0., 1.); float grow = smoothstep(0., 1., clamp(wipe * 2.2 - (1. - far) * 1.0 - h(id + 3.) * .2, 0., 1.));
                float R = (1.05 + .5 * h(id + 6.)) * grow; vec2 dd = (g - ctr) / max(R, .001); float r = length(dd); float in_ = smoothstep(1., 1. - .03 / max(R, .05), r) * step(.02, grow); float ord = h(id + 5.) + float(L);
                if (in_ > .5 && ord > best) { best = ord; shade = .5 + .42 * dd.y - .1 * dd.x - .25 * smoothstep(.6, 1., r) * smoothstep(.3, -.8, dd.y); } a = max(a, in_); } }
            a = max(a, smoothstep(.93, 1., wipe)); c = mix(c, mix(wb, wa, clamp(shade, 0., 1.)), a); }
          gl_FragColor = vec4(c, 1.); }`,
    });
    this.quad = new FullScreenQuad(this.grade);
    this.pmrem = new THREE.PMREMGenerator(r);
    this.world = null; this.width = this.height = 4; this.ratio = 1;
  }
  /** css size of the picture being rendered and device pixels per css pixel */
  setSize(w, h, ratio = this.ratio) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === this.width && h === this.height && ratio === this.ratio) return;
    this.width = w; this.height = h; this.ratio = ratio;
    this.composer.setPixelRatio(1); this.composer.setSize(Math.round(w * ratio), Math.round(h * ratio));
  }
  setCanvasSize(w, h, ratio = this.ratio) { this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false); }
  /** The 1.6 picture always COVERS the view, so a solved puzzle and the live world line up exactly. */
  fitCamera() {
    const c = this.camera, s = this.width / this.height, F = (this.world?.def.fov ?? 50) * Math.PI / 180;
    c.aspect = s; c.fov = (s > PICTURE_ASPECT ? 2 * Math.atan(Math.tan(F / 2) * PICTURE_ASPECT / s) : F) * 180 / Math.PI;
    c.updateProjectionMatrix();
  }
  use(world) {
    this.world = world; this.scene = world.scene; this.renderPass.scene = world.scene;
    this.bloom.strength = world.env.bloom ?? 0.3; this.bloom.threshold = world.env.bloomThreshold ?? 0.95; this.bloom.radius = 0.6;
    this.renderer.toneMappingExposure = world.env.exposure ?? 1; this.grade.uniforms.sat.value = world.env.saturation ?? 1.08; this.grade.uniforms.vig.value = world.env.vignette ?? 0.09;
    this.renderer.shadowMap.needsUpdate = true;
  }
  /** Renders the current world into target (null = screen) */
  render(target = null) {
    this.fitCamera(); motePx.value = this.height * this.ratio / 2;
    this.world.followCamera(this.camera);
    this.renderer.info.reset();
    this.composer.render(0.016);
    this.grade.uniforms.t.value = this.composer.readBuffer.texture; this.grade.uniforms.asp.value = this.width / this.height;
    this.renderer.setRenderTarget(target); this.quad.render(this.renderer); this.renderer.setRenderTarget(null);
  }
  async load(def, services = {}) {
    const world = await createWorld(def, services, this);
    return world;
  }
  /**
   * Compile every shader and upload every buffer of a world ahead of time, also of things that are still hidden, a few objects
   * per frame. It runs while the child does the previous puzzle, so neither the puzzle nor the next flight stutters.
   */
  async warm(world) {
    const r = this.renderer, cam = this.camera.clone(), L = 31, items = [], lights = [], small = this.warmTarget ??= new THREE.WebGLRenderTarget(16, 10, { type: THREE.HalfFloatType, samples: 4 }); world.path.apply(cam, 0); world.followCamera(cam); cam.layers.set(L);
    world.scene.traverse((o) => { if (o.isLight) lights.push(o); else if (o.isMesh || o.isPoints || o.isLine || o.isSprite) items.push(o); }); for (const l of lights) l.layers.enable(L);
    const pause = () => new Promise((ok) => setTimeout(ok, 24)), old = r.getRenderTarget(); r.setRenderTarget(small); const ready = r.compileAsync(world.scene, cam).catch(() => {}); r.setRenderTarget(old); await Promise.race([ready, new Promise((ok) => setTimeout(ok, 4000))]);
    for (let i = 0; i < items.length && !world.disposed;) {
      let verts = 0; const part = []; while (i < items.length && part.length < 10 && verts < 60000) { const o = items[i++]; part.push(o); verts += o.geometry?.attributes.position?.count ?? 0; }
      const was = []; world.scene.traverse((o) => { if (!o.visible) { was.push(o); o.visible = true; } }); for (const o of part) { o.layers.enable(L); o.userData.fc = o.frustumCulled; o.frustumCulled = false; }
      const target = r.getRenderTarget(), tone = r.toneMappingExposure; r.setRenderTarget(small); r.render(world.scene, cam); r.setRenderTarget(target); r.toneMappingExposure = tone;
      for (const o of part) { o.layers.disable(L); o.frustumCulled = o.userData.fc; } for (const o of was) o.visible = false; await pause();
    }
  }
}

function skyDome(sky) {
  const C = (c) => ({ value: new THREE.Color(c) });
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: C(sky.top), mid: C(sky.mid ?? sky.horizon), hor: C(sky.horizon), bot: C(sky.bottom ?? sky.horizon), sunC: C(sky.sunColor ?? '#fff3c4'), sunD: { value: new THREE.Vector3(...(sky.sunDir ?? [0.4, 0.5, -0.7])).normalize() }, k: { value: new THREE.Vector4(sky.sunSize ?? 0.03, sky.glow ?? 0.5, sky.stars ?? 0, 0) }, uTime: shared.uTime },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, hor, bot, sunC, sunD; uniform vec4 k; uniform float uTime;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
      void main(){ vec3 n = normalize(d); vec3 c = n.y > 0. ? mix(mix(hor, mid, smoothstep(0., .28, n.y)), top, smoothstep(.2, .85, n.y)) : mix(hor, bot, smoothstep(0., -.35, n.y));
        float s = max(0., dot(n, sunD)); c += sunC * (pow(s, 6.) * .18 + pow(s, 40.) * .35) * k.y; c = mix(c, sunC * 1.6, k.x > 0. ? smoothstep(1. - k.x * k.x * .5 - .0006, 1. - k.x * k.x * .5 + .0002, s) : 0.);
        if (k.z > 0.) { vec3 g = n * 90.; vec3 id = floor(g); float r = h(id); float tw = .6 + .4 * sin(uTime * 2. + r * 90.); c += k.z * step(.985, r) * smoothstep(.45, .1, length(fract(g) - .5)) * tw * smoothstep(0., .3, n.y); }
        gl_FragColor = vec4(c, 1.); }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; o.name = 'sky'; o.userData.noHit = true; return o;
}

export async function createWorld(def, services, stage) {
  const env = def.env, scene = new THREE.Scene(), sky = skyDome(env.sky); scene.add(sky);
  scene.fog = new THREE.Fog(env.fog?.color ?? env.sky.horizon, env.fog?.near ?? 30, env.fog?.far ?? 160);
  const envScene = new THREE.Scene(), es = skyDome({ ...env.sky, stars: 0, sunSize: 0.12 }); envScene.add(es);
  const rt = stage.pmrem.fromScene(envScene, 0.03, 0.1, 10); scene.environment = rt.texture; scene.environmentIntensity = env.envIntensity ?? 0.45; es.geometry.dispose(); es.material.dispose();
  const hemi = new THREE.HemisphereLight(env.hemi?.sky ?? '#cfeaff', env.hemi?.ground ?? '#b8d98a', env.hemi?.intensity ?? 1.3); scene.add(hemi);
  const sun = new THREE.DirectionalLight(env.sun?.color ?? '#fff1d0', env.sun?.intensity ?? 2.8); scene.add(sun, sun.target);
  const sd = new THREE.Vector3(...(env.sun?.dir ?? env.sky.sunDir ?? [0.4, 0.8, 0.3])).normalize();
  const S = env.shadow?.size ?? 38, ahead = env.shadow?.ahead ?? S * 0.7;
  sun.castShadow = env.shadow !== false; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = env.shadow?.radius ?? 3; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.intensity = env.shadow?.intensity ?? 0.85;
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 260 });
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), c = new THREE.Vector3(), f = new THREE.Vector3(), rm = new THREE.Matrix4().lookAt(sd, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); rm.extractBasis(X, Y, f);
  let last = performance.now();
  const ctx = { scene, sun, hemi, sky: sky.material.uniforms, fog: scene.fog, sfx: services.sfx ?? (() => {}), renderer: stage.renderer,
    /** await ctx.tick() between heavy build steps: keeps the game responsive while the next world loads. */
    async tick() { if (performance.now() - last > 10) { await new Promise((r) => setTimeout(r)); last = performance.now(); } } };
  const built = await def.build(ctx) ?? {};
  const path = makePath(def.flight.keys, def.flight.duration, { easeIn: 2.8, easeOut: def.flight.easeOut ?? 0, bank: def.flight.bank ?? 1 });
  const arrive = def.arrive?.keys?.length > 1 ? makePath(def.arrive.keys, def.arrive.duration ?? 5, { easeIn: 0, easeOut: 3 }) : null;
  const tappables = (built.tappables ?? []).map((t) => ({ radius: 1, ...t }));
  const wp = new THREE.Vector3(), cp = new THREE.Vector3();
  return {
    def, env, scene, path, arrive, tappables, sun,
    update(t, dt, camera) { shared.uTime.value = t; built.update?.(t, dt, camera); },
    followCamera(cam) {
      cam.getWorldDirection(f); f.y *= 0.4; f.normalize(); c.copy(cam.position).addScaledVector(f, ahead);
      const tx = 2 * S / 2048, a = Math.round(c.dot(X) / tx) * tx, b = Math.round(c.dot(Y) / tx) * tx, d = c.dot(sd);
      c.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(sd, d); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(sd, 130); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    },
    /** Nearest tappable under a screen point (ndc). Generous for small fingers. */
    pick(ndc, camera, slack = 0.05) {
      let best = null, bs = Infinity;
      for (const t of tappables) {
        t.object.getWorldPosition(wp); if (t.offset) wp.add(cp.set(...t.offset)); const dist = wp.distanceTo(camera.position); if (dist > (t.maxDist ?? 90)) continue;
        const r = t.radius / (dist * Math.tan(camera.fov * Math.PI / 360)); wp.project(camera); if (wp.z > 1) continue;
        const d = Math.hypot((wp.x - ndc.x) * camera.aspect, wp.y - ndc.y) - r; if (d < slack && d + dist * 0.001 < bs) { bs = d + dist * 0.001; best = t; }
      }
      return best;
    },
    dispose() {
      this.disposed = true; built.dispose?.(); rt.dispose(); sun.shadow.dispose?.();
      scene.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [o.material].flat()) if (m && !m.userData.shared) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } }); scene.clear();
    },
  };
}
