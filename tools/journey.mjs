// Plays the journey in a REAL window (headless Chromium paces frames far too slowly to judge smoothness) and times every displayed frame.
// node tools/journey.mjs [firstWorld=0] [lastWorld=4] (second journey: 5 7) [pixelRatio=2] [w=1440] [h=900]      about 50 s per world
import { chromium } from 'playwright'; import { serve } from './serve.mjs';
const [a = 0, z = 4, dpr = 2, w = 1440, h = 900] = process.argv.slice(2).map(Number), ids = ['meadow', 'forest', 'reef', 'peaks', 'sky', 'town', 'race', 'jungle'], srv = await serve(0), b = await chromium.launch({ channel: 'chromium', headless: false, args: ['--mute-audio'] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }), p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.stack)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text().slice(0, 300)));
// time our own code inside each frame, to tell a slow game from a busy computer
await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.JS = 0; window.requestAnimationFrame = (f) => raf((n) => { const t = performance.now(); f(n); window.JS = Math.max(window.JS, performance.now() - t); }); });
await p.addInitScript((s) => localStorage.getItem('into-the-picture') || localStorage.setItem('into-the-picture', JSON.stringify(s)), { count: 12, at: a, unlocked: a });
const until = (e, t = 60000) => p.waitForFunction(e, null, { timeout: t });
try {
  await p.goto(`http://127.0.0.1:${srv.address().port}`); await until('window.game?.mode==="title"'); await p.waitForTimeout(800);
  await p.evaluate(`(() => { window.F = []; let l = 0; const f = (n) => { const c = game.stage.camera; F.push([game.mode, game.idx, n - l, game.clock, ...c.position.toArray(), ...c.quaternion.toArray(), window.JS]); window.JS = 0; l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); })()`);
  const r = await p.locator('#play').boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  for (let i = a; i <= z; i++) {
    await until('game.mode==="puzzle" && game.board.interactive'); await p.waitForTimeout(300);
    for (;;) { const t = await p.evaluate(`(() => { const B = game.board, q = B.pieces.find((x) => !x.locked && !x.busy); return q && { a: [q.x + B.W / 2, B.H / 2 - q.y], b: [B.R.x + q.cx * B.R.h + B.W / 2, B.H / 2 - B.R.y - q.cy * B.R.h] }; })()`); if (!t) break; await p.mouse.move(...t.a); await p.mouse.down(); await p.mouse.move(...t.b, { steps: 6 }); await p.waitForTimeout(90); await p.mouse.up(); await p.waitForTimeout(40); }
    await until(`game.mode==="flight" && game.idx===${i}`); await until(`game.mode!=="flight"`);
    console.log(ids[i], await p.evaluate(`((I) => { const out = {}; for (const m of ['arrive', 'puzzle', 'opening', 'flight']) { const f = F.filter((x) => x[0] === m && x[1] === I).slice(1); if (!f.length) continue; const s = f.map((x) => x[2]).sort((a, b) => a - b), q = (k) => +s[Math.floor(k * (s.length - 1))].toFixed(1);
      const js = f.map((x) => x[11]).sort((a, b) => a - b), o = out[m] = { ownCodeP99: +js[Math.floor(js.length * .99)].toFixed(1), ownCodeWorst: +js.at(-1).toFixed(1), fps: +(1000 * s.length / s.reduce((a, b) => a + b, 0)).toFixed(0), p95: q(.95), p99: q(.99), worst: q(1), over34ms: s.filter((x) => x > 34).length, unevenPct: +(100 * s.filter((x) => x > q(.5) * 1.45).length / s.length).toFixed(1) }; if (o.over34ms) o.at = f.filter((x) => x[2] > 34).slice(0, 6).map((x) => x[3].toFixed(1) + 's=' + x[2].toFixed(0) + 'ms (own code ' + x[11].toFixed(0) + ')');
      if (m === 'flight') { let top = 0, j = 0, jt = 0, pv = null; for (let i = 1; i < f.length; i++) { const d = f[i][3] - f[i - 1][3]; if (d <= 0) continue; const v = Math.hypot(f[i][4] - f[i - 1][4], f[i][5] - f[i - 1][5], f[i][6] - f[i - 1][6]) / d; top = Math.max(top, v); if (pv != null && Math.abs(v - pv) > j) { j = Math.abs(v - pv); jt = f[i][3]; } pv = v; } o.speedStepPct = +(100 * j / top).toFixed(1); o.stepAt = +jt.toFixed(1); } } F.length = 0; return JSON.stringify(out); })(${i})`), 'render scale', await p.evaluate('+game.ratio.toFixed(2)'));
  }
  if (z === 4 || z === 7) { await p.waitForTimeout(11000); await p.mouse.move(700, 500); console.log('finale:', await p.evaluate('game.mode + ", worlds done: " + game.save.done.join()')); await p.screenshot({ path: 'shots/finale.png' }); await p.click('#home'); await until('game.mode==="title"'); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/title-done.png' }); }
} catch (e) { console.log('FAILED', e.message.slice(0, 300), await p.evaluate('game.mode').catch(() => '')); process.exitCode = 1; }
console.log(errs.length ? 'PROBLEMS\n' + [...new Set(errs)].slice(0, 6).join('\n') : 'console clean'); await b.close(); srv.close();
