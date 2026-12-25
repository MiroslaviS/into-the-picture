// Plays the real game with a real mouse.  node tools/play.mjs [pieces=40] [worlds=1] [w=1280] [h=800] [--demo] [--fast]
// --demo: demo world stands in for every world.  --fast: jump over most of each flight. Screenshots land in shots/play-<tag>/
import { chromium } from 'playwright'; import { mkdir, readFile } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { serve } from './serve.mjs';
const flags = process.argv.slice(2).filter((a) => a.startsWith('--')), [count = 40, nWorlds = 1, w = 1280, h = 800, start = 0] = process.argv.slice(2).filter((a) => !a.startsWith('--')).map(Number);
const dir = `shots/play-${w}x${h}-${count}${start ? '-from' + start : ''}`; await mkdir(dir, { recursive: true }); const srv = await serve(0), base = `http://127.0.0.1:${srv.address().port}`;
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h } }), errs = [];
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver Message/.test(m.text()) && errs.push(m.text().slice(0, 700))); p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.stack.slice(0, 700)));
if (flags.includes('--demo')) await p.route(/src\/worlds\/(meadow|forest|reef|peaks|sky)\.js/, async (r) => r.fulfill({ contentType: 'text/javascript', body: await readFile('src/worlds/_demo.js', 'utf8') }));
if (!existsSync('src/audio.js')) await p.route('**/src/audio.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const audio = new Proxy({}, { get: () => () => {} });' }));
await p.addInitScript(([c, s]) => { if (!localStorage.getItem('into-the-picture')) localStorage.setItem('into-the-picture', JSON.stringify({ count: c, at: s, unlocked: s })); }, [count, start]);
let n = 0; const shot = async (name) => { const f = `${dir}/${String(++n).padStart(2, '0')}-${name}.png`; await p.screenshot({ path: f }); console.log(`${process.cwd()}/${f}`); }, mode = (m, t = 20000) => p.waitForFunction((x) => game.mode === x, m, { timeout: t });
try {
  await p.goto(base); await mode('title'); await p.waitForTimeout(1200); await shot('title'); const pb = await p.locator('#play').boundingBox(); await p.mouse.click(pb.x + pb.width / 2, pb.y + pb.height / 2);
  for (let k = 0; k < nWorlds; k++) {
    await p.waitForFunction('game.mode==="puzzle" && game.board.interactive', null, { timeout: 20000 }); await p.waitForTimeout(300); await shot(`w${k + start}-puzzle`);
    const total = await p.evaluate('game.board.remaining'); let tries = 0, half = false;
    while (tries++ < total * 2) {
      const t = await p.evaluate(`(() => { const B = game.board, q = B.pieces.filter((x) => !x.locked && !x.busy).sort((a, b) => a.z - b.z)[0]; if (!q) return null; return { a: [q.x + B.W / 2, B.H / 2 - q.y], b: [B.R.x + q.cx * B.R.h + B.W / 2, B.H / 2 - B.R.y - q.cy * B.R.h], c: B.m * B.R.h }; })()`); if (!t) break;
      const j = () => (Math.random() - 0.5) * t.c * 0.35; await p.mouse.move(...t.a); await p.mouse.down(); await p.mouse.move((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, { steps: 3 }); await p.mouse.move(t.b[0] + j(), t.b[1] + j(), { steps: 3 }); await p.waitForTimeout(60);
      if (!half && tries > total / 2) { half = true; await shot(`w${k + start}-half`); } await p.mouse.up(); await p.waitForTimeout(25);
    }
    console.log(`world ${k + start}: ${total} pieces, ${tries - 1} drags, remaining ${await p.evaluate('game.board.remaining')}`);
    await p.waitForTimeout(900); await shot(`w${k + start}-solved`); await mode('opening'); await p.waitForTimeout(700); await shot(`w${k + start}-alive`); await p.waitForTimeout(1300); await shot(`w${k + start}-opening`); await mode('flight'); await p.waitForTimeout(150); await shot(`w${k + start}-flight0`);
    if (flags.includes('--fast')) { await p.waitForTimeout(4000); await p.evaluate('game.skipTo(Math.max(game.clock, game.world.path.duration - 3))'); }
    await p.waitForFunction('game.mode!=="flight" || game.clock > game.world.path.duration - 0.95', null, { timeout: 60000 }); await shot(`w${k + start}-exit`); await p.waitForTimeout(2600); await shot(`w${k + start}-after`);
    console.log('  after flight:', await p.evaluate('game.mode + " world " + game.idx + ", ratio " + game.ratio.toFixed(2) + ", flight frames " + JSON.stringify(game.perf)'));
  }
} catch (e) { console.log('FAILED', e.message.slice(0, 400), await p.evaluate('window.game?.mode').catch(() => '')); await shot('failed'); process.exitCode = 1; }
console.log(errs.length ? 'CONSOLE PROBLEMS:\n' + [...new Set(errs)].slice(0, 8).join('\n') : 'console clean'); await b.close(); srv.close();
