// The jigsaw: table, frame, 3D pieces, dragging, snapping, and the moves between "picture" and "pieces".
// Orthographic scene in css pixels with 0,0 in the middle of the screen and y up.
import * as THREE from 'three';
import { cutPieces, inside, BW } from './shapes.js';
import { rng, clamp, smooth, lerp } from '../kit.js';

const PIECE_VS = 'varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const PIECE_FS = `varying vec2 vUv; varying vec3 vN; uniform sampler2D map; uniform float uBevel, uFlash;
  void main(){ vec3 c = texture2D(map, vUv).rgb; vec3 n = normalize(vN); vec3 L = normalize(vec3(-.5, .75, .9));
    float d = dot(n, L) - L.z; float s = pow(max(0., dot(reflect(-L, n), vec3(0., 0., 1.))), 14.) * step(n.z, .985);
    d = n.z > .8 ? clamp(d, -.16, .16) : clamp(d, -.5, .4); vec3 lit = c * (1. + .8 * d) + s * .22; lit = mix(vec3(.80, .70, .58) * (.75 + .4 * n.y), lit, smoothstep(.02, .12, n.z));
    c = mix(c, lit, uBevel); c = mix(c, vec3(1.), uFlash * .75); gl_FragColor = vec4(c, 1.); }`;
const TABLE_FS = `varying vec2 vP; uniform vec2 uB; uniform float uH, uGhost, uFull, uTime; uniform vec3 uFelt; uniform sampler2D map, uLines;
  float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
  void main(){ vec2 g = vP / 64.; vec2 c = mat2(.8, .6, -.6, .8) * g; vec2 f = fract(c) - .5; float dotp = smoothstep(.2, .17, length(f));
    vec3 col = uFelt * (1. + .055 * dotp) * (1.06 - .16 * smoothstep(100., 900., length(vP)));
    vec2 p = vP - uB; vec2 h = vec2(.8, .5) * uH; float pad = .026 * uH;
    float ds = box(p + vec2(0., .02 * uH), h + pad, pad * 1.6); col *= 1. - .34 * smoothstep(.10 * uH, -.02 * uH, ds);
    float d = box(p, h + pad, pad * 1.6), e = box(p, h, .001), px = 1.2;
    vec3 frame = vec3(1., .975, .93) * (.93 + .09 * smoothstep(-h.y - pad, h.y + pad, p.y)); frame *= 1. - .10 * smoothstep(-pad * .45, 0., d) - .07 * smoothstep(pad * .35, 0., e);
    col = mix(col, frame, smoothstep(px, -px, d));
    vec2 u = p / (vec2(1.6, 1.) * uH) + .5; vec3 pic = texture2D(map, clamp(u, 0., 1.)).rgb; vec3 well = mix(uFelt, vec3(1.), .62);
    well *= 1. - .22 * smoothstep(-.05 * uH, 0., box(p - vec2(0., -.012 * uH), h, .001));
    vec3 soft = mix(vec3(dot(pic, vec3(.3, .59, .11))), pic, .75); well = mix(well, soft, uGhost); float ln = texture2D(uLines, clamp(u, 0., 1.)).r; well = mix(well, vec3(1.), ln * .55);
    col = mix(col, mix(well, pic, uFull), smoothstep(px, -px, e)); gl_FragColor = vec4(col, 1.); }`;

const outBack = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const inOut = (k) => k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;

export class Board {
  /** events: {pick(), drop(), snap(i,total,xy), solved(), shatter()} */
  constructor(events = {}) {
    this.ev = events; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
    this.map = { value: null }; this.bevel = { value: 0 }; this.time = 0; this.jobs = []; this.pieces = []; this.interactive = false; this.held = new Map(); this.B = { x: 0, y: 0, h: 1 };
    this.table = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false,
      uniforms: { uB: { value: new THREE.Vector2() }, uH: { value: 1 }, uGhost: { value: 0.2 }, uFull: { value: 1 }, uTime: { value: 0 }, uFelt: { value: new THREE.Color() }, map: this.map, uLines: { value: null } },
      vertexShader: 'varying vec2 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: TABLE_FS }));
    this.table.renderOrder = -5; this.table.frustumCulled = false; this.scene.add(this.table);
    this.glow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { a: { value: 0 } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float a; void main(){ gl_FragColor = vec4(1., .86, .25, a); }' }));
    this.glow.visible = false; this.glow.renderOrder = 1; this.scene.add(this.glow); this.ghost = 0.2; this.ghostTo = 0.2;
  }
  get remaining() { return this.pieces.filter((p) => !p.locked).length; }

  /** count 12|24|40; texture = display-ready picture; placed = ids already solved */
  setup({ count, seed, texture, felt, placed = [] }) {
    this.clear(); this.auto = false; const cut = cutPieces(count, seed); Object.assign(this, cut, { seed, count });
    this.map.value = texture; this.table.material.uniforms.uFelt.value.set(felt).convertLinearToSRGB();
    this.lines(cut.pieces); const r = rng(seed + 5), done = new Set(placed);
    this.pieces = cut.pieces.map((p) => {
      const flash = { value: 0 }, mesh = new THREE.Mesh(p.geometry, new THREE.ShaderMaterial({ uniforms: { map: this.map, uBevel: this.bevel, uFlash: flash }, vertexShader: PIECE_VS, fragmentShader: PIECE_FS }));
      const sh = new THREE.Mesh(this.shadowGeo(p), new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false, toneMapped: false, color: '#000' })); mesh.frustumCulled = sh.frustumCulled = false;
      this.scene.add(sh, mesh); mesh.renderOrder = 3; sh.renderOrder = 2;
      return { ...p, mesh, sh, flash, locked: true, resume: done.has(p.id), x: 0, y: 0, s: 1, lift: 0, tx: 0, ty: 0, z: 0, home: { x: 0, y: 0 }, anim: null, key: r() };
    });
    this.order = this.pieces.map((p) => p.id).sort((a, b) => this.pieces[a].key - this.pieces[b].key);
    this.layout(this.W, this.H); this.toCover(); this.bevel.value = 0; this.table.material.uniforms.uFull.value = 1; this.interactive = false;
  }
  clear() { for (const p of this.pieces) { this.scene.remove(p.mesh, p.sh); p.geometry.dispose(); p.mesh.material.dispose(); p.sh.geometry.dispose(); p.sh.material.dispose(); } this.pieces = []; this.jobs = []; this.held.clear(); this.glow.visible = false; this.shadowTex?.dispose(); this.linesTex?.dispose(); }
  /** one blurred silhouette atlas for all shadows, and the faint cut lines on the board */
  lines(cutList) {
    const K = 1600, c = Object.assign(document.createElement('canvas'), { width: K, height: 1000 }), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, K, 1000); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.lineJoin = 'round';
    const at = this.cols * 160, ah = this.rows * 160, a = Object.assign(document.createElement('canvas'), { width: at, height: ah }), q = a.getContext('2d'); this.cellPad = 1.9;
    const k = 160 / (Math.max(this.cw, this.ch) * this.cellPad);
    for (const p of cutList) {
      g.beginPath(); p.outline.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x + p.cx + BW / 2) * 1000, (0.5 - y - p.cy) * 1000)); g.closePath(); g.stroke();
      q.save(); q.beginPath(); q.rect(p.col * 160, p.row * 160, 160, 160); q.clip(); q.shadowColor = '#000'; q.shadowBlur = 16; q.shadowOffsetX = 4000; q.fillStyle = '#000'; q.beginPath();
      p.outline.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](p.col * 160 + 80 + x * k - 4000, p.row * 160 + 80 - y * k)); q.closePath(); q.fill(); q.restore();
    }
    this.linesTex = new THREE.CanvasTexture(c); this.linesTex.generateMipmaps = true; this.table.material.uniforms.uLines.value = this.linesTex; this.shadowTex = new THREE.CanvasTexture(a);
  }
  shadowGeo(p) {
    const s = Math.max(this.cw, this.ch) * this.cellPad, g = new THREE.PlaneGeometry(s, s), u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, (p.col + u.getX(i)) / this.cols, 1 - (p.row + 1 - u.getY(i)) / this.rows); return g;
  }
  resize(W, H) { this.W = W; this.H = H; Object.assign(this.cam, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 }); this.cam.updateProjectionMatrix(); this.table.scale.set(W + 4, H + 4, 1); if (this.pieces.length) { const was = this.at; this.layout(W, H); if (was === 'cover') this.toCover(); else { Object.assign(this.B, this.R); for (const p of this.pieces) if (!p.locked) { p.anim = null; Object.assign(p, p.home, { s: this.ts }); } } } }

  /** Biggest board whose loose pieces still fit around it without overlapping. */
  layout(W, H) {
    const n = this.pieces.length, m = 14, bar = Math.min(84, H * 0.15), cell = Math.max(this.cw, this.ch) * 1.34, pad = 1.06; let best = null;
    const spread = (x0, x1, y0, y1, c) => { const a = Math.floor((x1 - x0) / c), b = Math.floor((y1 - y0) / c), o = []; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) o.push([x0 + (i + 0.5) * (x1 - x0) / a, y0 + (j + 0.5) * (y1 - y0) / b]); return o; };
    for (let bh = Math.min(H * 0.86, W * 0.86 / BW); bh > 60; bh *= 0.97) for (const ts of [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.66, 0.62]) for (const top of [true, false]) {
      const fw = bh * BW * pad, fh = bh * pad, c = cell * bh * ts, side = (W - fw) / 2, by = top ? H / 2 - m - fh / 2 - (side < 156 ? bar : 0) : 0;
      const slots = [], yl = by - fh / 2; if (yl < -H / 2) continue;
      if (side - m > c) for (const s of [-1, 1]) slots.push(...spread(s < 0 ? -W / 2 + m : fw / 2 + 6, s < 0 ? -fw / 2 - 6 : W / 2 - m, -H / 2 + m, H / 2 - bar, c).map((v) => [...v]));
      const wide = side - m > c ? fw : W - 2 * m; if (yl + H / 2 - m > c) slots.push(...spread(-wide / 2, wide / 2, -H / 2 + m, yl - 4, c)); if (H / 2 - by - fh / 2 - bar > c) slots.push(...spread(-fw / 2, fw / 2, by + fh / 2 + 4, H / 2 - bar, c));
      const score = bh * (0.55 + 0.45 * ts) * (slots.length >= n ? 1 : 0.02 * slots.length / n); if (!best || score > best.score) best = { score, bh, ts, by, slots };
    }
    this.R = { x: 0, y: best.by, h: best.bh }; this.ts = best.ts; const r = rng(this.seed + 11), sl = best.slots.length ? best.slots : [[0, -H / 3]];
    const pick = sl.map((s) => [r(), s]).sort((a, b) => a[0] - b[0]).map((v) => v[1]); if (sl.length > n) { pick.length = 0; for (let i = 0; i < n; i++) pick.push(sl[Math.floor(i * sl.length / n)]); pick.sort(() => r() - 0.5); }
    const j = this.m * best.bh * 0.05; this.order.forEach((id, i) => { const s = pick[i % pick.length]; this.pieces[id].home = { x: s[0] + r.range(-j, j), y: s[1] + r.range(-j, j) }; });
  }
  cover() { return { x: 0, y: 0, h: Math.max(this.H, this.W / BW) }; }
  toCover() { this.at = 'cover'; Object.assign(this.B, this.cover()); for (const p of this.pieces) { p.locked = true; p.anim = null; p.lift = 0; } }
  job(dur, fn, delay = 0) { return new Promise((ok) => this.jobs.push({ t: -delay, dur, fn, ok })); }
  moveBoard(to, dur) { const a = { ...this.B }; return this.job(dur, (k) => { const e = inOut(k); this.B.h = a.h * (to.h / a.h) ** e; const f = Math.abs(to.h - a.h) < 1e-3 ? e : (this.B.h - a.h) / (to.h - a.h); this.B.x = lerp(a.x, to.x, f); this.B.y = lerp(a.y, to.y, f); }); }

  /** full-screen picture -> framed picture with seams -> pieces tumble out to their places */
  async breakApart() {
    const u = this.table.material.uniforms; await this.job(0.45, (k) => { this.bevel.value = smooth(0, 1, k); }); await this.moveBoard(this.R, 1.15); this.at = 'board'; Object.assign(this.B, this.R);
    this.ev.shatter?.(); const c = { x: this.R.x, y: this.R.y }; this.ghost = this.ghostTo = 0.2; const all = [];
    this.job(0.5, (k) => { u.uFull.value = 1 - k; }, 0.1);
    for (const p of this.pieces) { if (p.resume) continue; const x = this.R.x + p.cx * this.R.h, y = this.R.y + p.cy * this.R.h, d = Math.hypot(x - c.x, y - c.y) / this.R.h; p.locked = false; Object.assign(p, { x, y, s: 1 });
      const rise = 60 + p.key * 90, spin = (p.key - 0.5) * 5; all.push(this.job(0.95 + p.key * 0.35, (k) => { const e = 1 - (1 - k) ** 3; p.x = lerp(x, p.home.x, e); p.y = lerp(y, p.home.y, e) + Math.sin(k * Math.PI) * rise; p.s = lerp(1, this.ts, e); p.lift = Math.sin(k * Math.PI) * 1.4; p.spin = spin * (1 - e) * Math.sin(Math.min(1, k * 3) * Math.PI / 2); p.busy = k < 1; }, d * 0.35 + p.key * 0.12)); }
    await Promise.all(all); this.interactive = true; if (!this.remaining) this.finish();
  }
  /** solved: ripple, seams melt, then the caller switches the texture to the living world */
  async celebrate() {
    this.interactive = false; const f = this.last ?? { cx: 0, cy: 0 }; this.glow.visible = false; for (const p of this.pieces) { const d = Math.hypot(p.cx - f.cx, p.cy - f.cy); this.job(0.6, (k) => { p.lift = Math.sin(k * Math.PI) * 0.9; p.flash.value = Math.sin(k * Math.PI) * 0.3; }, d * 0.55); }
    await this.job(1.55, () => {}); this.table.material.uniforms.uFull.value = 1; await this.job(0.5, (k) => { this.bevel.value = 1 - smooth(0, 1, k); });
  }
  async open(dur = 2.1) { await this.moveBoard(this.cover(), dur); this.at = 'cover'; }
  finish() { if (this.interactive) { this.interactive = false; this.ev.solved?.(); } }

  /* ---- hands: any number of fingers, one piece each ---- */
  toScreen(px, py) { return [px - this.W / 2, this.H / 2 - py]; }
  down(id, px, py, touch) {
    if (!this.interactive || this.auto) return false; const [x, y] = this.toScreen(px, py); let best = null, bd = 1e9; const h = this.R.h;
    for (const p of this.pieces) { if (p.locked || p.busy || p.held) continue; const k = p.s * h, dx = (x - p.x) / k, dy = (y - p.y) / k; const d = inside(p.outline, dx, dy) ? -1 - p.z : Math.hypot(dx, dy) / this.m; if (d < bd) { bd = d; best = p; } }
    if (!best || bd > 0.95) return false; best.held = true; best.z = ++this.top; this.held.set(id, { p: best, dx: best.x - x, dy: best.y - y, x, y, up: touch ? this.m * h * 0.45 : 0 }); this.ev.pick?.(); return true;
  }
  move(id, px, py) { const g = this.held.get(id); if (g) [g.x, g.y] = this.toScreen(px, py); }
  up(id) {
    const g = this.held.get(id); if (!g) return; this.held.delete(id); const p = g.p, h = this.R.h; p.held = false; const X = this.R.x + p.cx * h, Y = this.R.y + p.cy * h;
    const x = clamp(g.x + g.dx * 0.35, -this.W / 2 + 20, this.W / 2 - 20), y = clamp(g.y + g.dy * 0.35 + g.up, -this.H / 2 + 20, this.H / 2 - 20); // where the piece was heading, not where smoothing left it
    if (Math.min(Math.hypot(x - X, y - Y), Math.hypot(p.x - X, p.y - Y)) < this.m * h * 0.5) return this.lock(p);
    if (Math.abs(x - this.R.x) > BW * h / 2 + this.m * h * 0.3 || Math.abs(y - this.R.y) > h / 2 + this.m * h * 0.3) p.home = { x, y }; // put down on the table: it stays there
    this.ev.drop?.();
  }
  lock(p) {
    const x = p.x, y = p.y, s = p.s, h = this.R.h; p.locked = true; p.busy = true; p.z = 0; this.last = p; if (this.hinted === p) this.hintEnd = 0;
    this.job(0.2, (k) => { const e = outBack(k); p.ox = (x - this.R.x - p.cx * h) * (1 - e); p.oy = (y - this.R.y - p.cy * h) * (1 - e); p.os = lerp(s, 1, clamp(e)); p.lift = (1 - k) * 0.8; if (k >= 1) { p.ox = p.oy = 0; p.os = 1; p.busy = false; } });
    this.job(0.6, (k) => { p.flash.value = (1 - k) ** 2; }); const total = this.pieces.length, done = total - this.remaining;
    this.ev.snap?.(done, total, [this.R.x + p.cx * h + this.W / 2, this.H / 2 - this.R.y - p.cy * h], p); if (done === total) this.job(0.35, () => {}).then(() => this.finish());
  }
  /** dev shortcut: the remaining pieces rush home by themselves */
  autoSolve() {
    if (!this.interactive || this.auto) return false; this.auto = true; for (const g of this.held.values()) g.p.held = false; this.held.clear();
    this.pieces.filter((p) => !p.locked).forEach((p, i) => this.job(0.01, () => {}, i * 0.03).then(() => { if (!p.locked) this.lock(p); })); return true;
  }
  hint() { if (!this.interactive) return false; let p = this.hinted; if (!p || p.locked || this.time > this.hintEnd) p = this.pieces.filter((q) => !q.locked && !q.held).sort((a, b) => this.need(b) - this.need(a) || a.key - b.key)[0]; if (!p) return false; this.hinted = p; this.hintEnd = this.time + 6; this.hintAt = this.time; p.z = ++this.top; this.glow.geometry = p.geometry; return true; }
  need(p) { let n = p.col === 0 || p.col === this.cols - 1 ? 1 : 0; n += p.row === 0 || p.row === this.rows - 1 ? 1 : 0; for (const q of this.pieces) if (q.locked && Math.abs(q.col - p.col) + Math.abs(q.row - p.row) === 1) n++; return n; }

  update(dt) {
    this.time += dt; this.top ??= 1; for (const j of [...this.jobs]) { j.t += dt; if (j.t >= 0) j.fn(clamp(j.t / j.dur)); if (j.t >= j.dur) { this.jobs.splice(this.jobs.indexOf(j), 1); j.ok(); } }
    const { B, R } = this, u = this.table.material.uniforms; this.ghost += (this.ghostTo - this.ghost) * Math.min(1, dt * 6); u.uGhost.value = this.ghost; u.uB.value.set(B.x, B.y); u.uH.value = B.h;
    const f = 1 - Math.exp(-dt * 26), sl = 1 - Math.exp(-dt * 11);
    for (const g of this.held.values()) { const p = g.p, x = clamp(g.x + g.dx * 0.35, -this.W / 2 + 20, this.W / 2 - 20), y = clamp(g.y + g.dy * 0.35 + g.up, -this.H / 2 + 20, this.H / 2 - 20), vx = x - p.x, vy = y - p.y; p.x += vx * f; p.y += vy * f; p.s += (1 - p.s) * f; p.lift += (1 - p.lift) * sl; p.ty += (clamp(vx / 160, -0.3, 0.3) - p.ty) * sl; p.tx += (clamp(-vy / 160, -0.3, 0.3) - p.tx) * sl; }
    const hinting = this.hinted && !this.hinted.locked && this.time < this.hintEnd;
    for (const p of this.pieces) {
      let x, y, s, spin = p.spin ?? 0; const k = B.h;
      if (p.locked) { x = B.x + p.cx * k + (p.ox ?? 0); y = B.y + p.cy * k + (p.oy ?? 0); s = p.os ?? 1; p.tx = p.ty = 0; spin = 0; }
      else { if (!p.held && !p.busy) { p.x += (p.home.x - p.x) * sl; p.y += (p.home.y - p.y) * sl; p.s += (this.ts - p.s) * sl; p.lift += -p.lift * sl; p.tx -= p.tx * sl; p.ty -= p.ty * sl; spin = 0; } x = p.x; y = p.y; s = p.s; }
      if (hinting && p === this.hinted && !p.held) { spin += Math.sin(this.time * 9) * 0.13; s *= 1.1 + 0.05 * Math.sin(this.time * 9); }
      const z = p.locked ? (p.lift > 0.01 ? 1 : 0) : p.held ? 900 : p.busy ? 600 + p.id : 10 + (p.z % 5000) * 0.05 + p.id * 0.01, S = s * (1 + p.lift * 0.05) * k;
      p.mesh.position.set(x, y, z); p.mesh.rotation.set(p.tx, p.ty, spin); p.mesh.scale.set(S, S, Math.min(S, 40)); const o = (0.012 + p.lift * 0.045) * k;
      p.sh.visible = !p.locked || p.lift > 0.02; p.sh.position.set(x + o * 0.45, y - o, p.held ? z - 90 : z - 0.005); p.sh.rotation.z = spin; p.sh.scale.setScalar(S * (1 + p.lift * 0.05)); p.sh.material.opacity = (p.locked ? Math.min(1, p.lift * 3) : 1) * 0.42 * (this.bevel.value);
      p.mesh.renderOrder = 3 + z * 2; p.sh.renderOrder = 2.9 + z * 2;
    }
    this.glow.visible = !!hinting; if (hinting) { const p = this.hinted; this.glow.position.set(R.x + p.cx * R.h, R.y + p.cy * R.h, 2); this.glow.scale.set(R.h, R.h, 1); this.glow.material.uniforms.a.value = (0.45 + 0.3 * Math.sin((this.time - this.hintAt) * 6)) * smooth(0, 0.3, this.time - this.hintAt); }
  }
  render(renderer) { renderer.render(this.scene, this.cam); }
}
