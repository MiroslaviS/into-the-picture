// Light 2D sparkle layer above everything: stars, hearts, confetti, bubbles of joy.
export class Fx {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.p = []; this.clean = true; }
  resize(w, h, r) { this.w = w; this.h = h; this.r = Math.min(r, 1.5); this.c.width = w * this.r; this.c.height = h * this.r; }
  burst(x, y, { n = 14, colors = ['#ffd23f', '#ff6b9d', '#6fe3ff', '#fff'], speed = 260, size = 11, shapes = ['star'], life = 0.9, gravity = 420 } = {}) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.5, v = speed * (0.45 + Math.random() * 0.75); this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.35, s: size * (0.6 + Math.random() * 0.8), c: colors[i % colors.length], k: shapes[i % shapes.length], r: Math.random() * 6, vr: (Math.random() - 0.5) * 9, t: 0, life: life * (0.7 + Math.random() * 0.6), g: gravity, d: 1.6 }); }
  }
  confetti(n = 130) {
    const colors = ['#ffd23f', '#ff5d8f', '#4cc9f0', '#80ed99', '#b388ff', '#ff9f43'];
    for (let i = 0; i < n; i++) { const L = i % 2; this.p.push({ x: L ? -10 : this.w + 10, y: this.h * (0.55 + Math.random() * 0.35), vx: (L ? 1 : -1) * this.w * (0.25 + Math.random() * 0.75), vy: -this.h * (0.7 + Math.random() * 0.9), s: 7 + Math.random() * 8, c: colors[i % 6], k: ['rect', 'star', 'dot', 'rect'][i % 4], r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, t: -Math.random() * 0.35, life: 2.6 + Math.random(), g: this.h * 0.95, d: 1.1 }); }
  }
  update(dt) {
    const { g, r } = this; if (!this.p.length) { if (!this.clean) { g.clearRect(0, 0, this.c.width, this.c.height); this.clean = true; } return; }
    this.clean = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height);
    this.p = this.p.filter((p) => { p.t += dt; if (p.t < 0) return true; const f = Math.exp(-p.d * dt); p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; const k = p.t / p.life; if (k >= 1) return false;
      const s = p.s * Math.min(1, k * 8) * (k > 0.6 ? (1 - k) / 0.4 : 1), c = Math.cos(p.r), n = Math.sin(p.r); g.setTransform(c * r, n * r, -n * r, c * r, p.x * r, p.y * r); g.fillStyle = p.c; g.beginPath();
      if (p.k === 'star') { for (let i = 0; i < 10; i++) { const a = i * 0.6283, q = i % 2 ? s * 0.48 : s; g[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, -Math.cos(a) * q); } g.closePath(); }
      else if (p.k === 'heart') { g.moveTo(0, s * 0.9); g.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.6, -s * 1.2, 0, -s * 0.4); g.bezierCurveTo(s * 0.6, -s * 1.2, s * 1.5, -s * 0.2, 0, s * 0.9); }
      else if (p.k === 'rect') g.rect(-s * 0.6, -s * 0.35 * Math.abs(Math.cos(p.t * 7 + p.s)), s * 1.2, s * 0.7 * Math.abs(Math.cos(p.t * 7 + p.s)) + 1); else g.arc(0, 0, s * 0.55, 0, 7);
      g.fill(); return true; });
  }
}
