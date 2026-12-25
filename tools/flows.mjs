// Edge-case checks of the game shell, on the demo world.  node tools/flows.mjs   (about 40 s)
import { chromium } from 'playwright'; import { mkdir, readFile } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { serve } from './serve.mjs';
await mkdir('shots/flows', { recursive: true }); const srv = await serve(0), base = `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) bad++; };
async function open(viewport, state, touch = false) {
  const ctx = await b.newContext({ viewport, hasTouch: touch }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.stack)); p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && p.errs.push(m.text()));
  await p.route(/src\/worlds\/(meadow|forest|reef|peaks|sky)\.js/, async (r) => r.fulfill({ contentType: 'text/javascript', body: await readFile('src/worlds/_demo.js', 'utf8') }));
  if (!existsSync('src/audio.js')) await p.route('**/src/audio.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const audio = new Proxy({}, { get: () => () => {} });' }));
  await p.addInitScript((s) => { if (s && !localStorage.getItem('into-the-picture')) localStorage.setItem('into-the-picture', JSON.stringify(s)); }, state); await p.goto(base); await p.waitForFunction('window.game?.mode==="title"', null, { timeout: 25000 }).catch(async (e) => { throw new Error('never reached the title: mode ' + await p.evaluate('window.game?.mode') + ' ' + p.errs.join('|').slice(0, 600)); }); return p;
}
const play = async (p) => { await p.waitForTimeout(500); const r = await p.locator('#play').boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await p.waitForFunction('game.mode==="puzzle" && game.board.interactive', null, { timeout: 15000 }); await p.waitForTimeout(250); };
const info = (p, i = 0) => p.evaluate(`(() => { const B = game.board, l = B.pieces.filter((x) => !x.locked), q = l[${i}]; return { left: l.length, id: q?.id, a: [q.x + B.W / 2, B.H / 2 - q.y], b: [B.R.x + q.cx * B.R.h + B.W / 2, B.H / 2 - B.R.y - q.cy * B.R.h], c: B.m * B.R.h }; })()`);
const drag = async (p, a, c) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...c, { steps: 6 }); await p.waitForTimeout(180); await p.mouse.up(); await p.waitForTimeout(450); };
const solve = async (p, keep = 0) => { for (;;) { const n = await p.evaluate('game.board.remaining'); if (n <= keep) return; const q = await info(p); await p.mouse.move(...q.a); await p.mouse.down(); await p.mouse.move(...q.b, { steps: 2 }); await p.waitForTimeout(40); await p.mouse.up(); await p.waitForTimeout(20); } };
const res = await Promise.allSettled([
  (async () => { // wrong drop, table drop, hint, leave and resume
    const p = await open({ width: 1200, height: 800 }, { count: 24 }); await play(p); let q = await info(p); const wrong = [q.b[0] + (q.b[0] > 600 ? -1 : 1) * q.c * 2.1, q.b[1]];
    await drag(p, q.a, wrong); await p.waitForTimeout(700); let r = await info(p); ok(r.left === 24 && Math.hypot(r.a[0] - q.a[0], r.a[1] - q.a[1]) < 6, 'piece dropped on a wrong place glides back ' + JSON.stringify([r.left, q.a, r.a]));
    await drag(p, q.a, [600, 760]); r = await info(p); ok(Math.hypot(r.a[0] - 600, r.a[1] - 760) < q.c, 'piece put down on the table stays there');
    await drag(p, r.a, q.b); ok((await info(p)).left === 23, 'right place locks the piece');
    await p.click('#hint'); await p.waitForTimeout(500); ok(await p.evaluate('game.board.glow.visible'), 'hint lights up a target'); await p.click('#eye'); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/flows/hint-eye.png' });
    await solve(p, 15); await p.click('#home'); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/flows/leaving.png' }); await p.waitForFunction('game.mode==="title"'); await play(p); ok(await p.evaluate('game.board.remaining') === 15, 'leaving and coming back keeps the 9 solved pieces');
    await p.reload(); await p.waitForFunction('window.game?.mode==="title"'); await play(p); ok(await p.evaluate('game.board.remaining') === 15, 'reload keeps them too'); await p.click('#home'); await p.waitForTimeout(100); await p.click('#home', { timeout: 500 }).catch(() => {}); await p.waitForFunction('game.mode==="title"'); ok(!p.errs.length, 'no errors ' + p.errs.slice(0, 2));
  })(),
  (async () => { // seamless opening, compare the last frame of the picture with the first of the ride
    const p = await open({ width: 1366, height: 768 }, { count: 12 }); await play(p); await solve(p, 1); await p.evaluate(`(() => { const s = game.stage, B = game.board, gl = s.renderer.getContext(), grab = () => { const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; };
      const br = B.render.bind(B); B.render = (r) => { br(r); if (game.mode === 'opening' && B.B.h > Math.max(B.H, B.W / 1.6) * 0.99999) window.A = grab(); }; const sr = s.render.bind(s); s.render = (t) => { sr(t); if (!t && game.mode === 'flight' && !window.Z) window.Z = grab(); }; })()`);
    await solve(p); await p.waitForFunction('window.Z', null, { timeout: 15000 }); const d = await p.evaluate('(() => { if (!window.A) return null; let s = 0, m = 0, n = 0; for (let i = 0; i < A.length; i++) { if (i % 4 === 3) continue; const e = Math.abs(A[i] - Z[i]); s += e; if (e > 24) m++; n++; } return { mean: +(s / n).toFixed(2), bigPct: +(100 * m / n).toFixed(2) }; })()');
    ok(d && d.mean < 2.5 && d.bigPct < 1.5, 'picture and world line up when the puzzle opens: ' + JSON.stringify(d)); ok(!p.errs.length, 'no errors ' + p.errs.slice(0, 2));
  })(),
  (async () => { // portrait, touch, turning the tablet mid-puzzle
    const p = await open({ width: 820, height: 1180 }, { count: 40 }, true); await p.screenshot({ path: 'shots/flows/portrait-title.png' }); await play(p); await p.screenshot({ path: 'shots/flows/portrait.png' }); const q = await info(p), t = await p.context().newCDPSession(p), send = (type, pt) => t.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [{ x: pt[0], y: pt[1] }] : [] });
    await send('touchStart', q.a); for (let i = 1; i <= 6; i++) await send('touchMove', [q.a[0] + (q.b[0] - q.a[0]) * i / 6, q.a[1] + (q.b[1] + q.c * 0.45 - q.a[1]) * i / 6]); await p.waitForTimeout(150); await send('touchEnd'); await p.waitForTimeout(400); ok((await info(p)).left === 39, 'touch drag locks a piece');
    await p.setViewportSize({ width: 1180, height: 820 }); await p.waitForTimeout(500); const inside = await p.evaluate('game.board.pieces.every((x) => x.locked || (Math.abs(x.x) < 590 && Math.abs(x.y) < 410))'); ok(inside, 'turning the tablet keeps every piece on screen'); await p.screenshot({ path: 'shots/flows/turned.png' }); const z = await info(p); await drag(p, z.a, z.b); ok((await info(p)).left === 38, 'and the puzzle still works'); ok(!p.errs.length, 'no errors ' + p.errs.slice(0, 2));
  })(),
]);
res.forEach((r, i) => { if (r.status === 'rejected') { bad++; console.log('FAIL  scenario', i, r.reason.stack.slice(0, 700)); } });
console.log(bad ? bad + ' failed' : 'all good'); await b.close(); srv.close(); process.exitCode = bad ? 1 : 0;
