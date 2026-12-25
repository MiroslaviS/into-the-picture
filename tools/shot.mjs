// Look at a world.  node tools/shot.mjs <world> [mode] [options]     (PNGs land in shots/<world>/)
//   puzzle                     the puzzle picture, 1280x800 -> puzzle.png
//   strip [n=9] [from] [to]    contact sheet of n flight frames -> strip.png
//   at <sec> [w h]             one full-size flight frame -> at-<sec>.png
//   arrive                     contact sheet of the arrival glide -> arrive.png
//   look px,py,pz lx,ly,lz [name]   free camera (model close-ups, overviews) -> <name|look>.png
//   tap <sec>                  taps everything, frame 0.35 s later -> tap.png + sounds used
//   check                      numbers only: draw calls, triangles, camera comfort, collisions, errors, frame time
import { chromium } from 'playwright'; import { mkdir, writeFile } from 'node:fs/promises'; import { serve } from './serve.mjs';
const [world, mode = 'puzzle', ...a] = process.argv.slice(2); if (!world) { console.log('usage: node tools/shot.mjs <world> puzzle|strip|at|arrive|look|tap|check'); process.exit(1); }
const srv = await serve(0), port = srv.address().port, dir = `shots/${world}`; await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const sheet = mode === 'strip' || mode === 'arrive', W = mode === 'at' && a[1] ? +a[1] : sheet ? 640 : 1280, H = mode === 'at' && a[2] ? +a[2] : sheet ? 400 : 800;
const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver Message/.test(m.text())) errs.push(m.text().slice(0, 900)); }); page.on('pageerror', (e) => errs.push('PAGEERROR ' + (e.stack ?? e.message).slice(0, 900)));
try {
  await page.goto(`http://127.0.0.1:${port}/viewer.html?world=${world}&manual&w=${W}&h=${H}`); await page.waitForFunction('window.ready', null, { timeout: 90000 });
  const info = await page.evaluate('api.info()'), J = JSON.stringify;
  const snap = async (expr) => { await page.evaluate(expr); return page.screenshot(); };
  const save = async (n, b) => { await writeFile(`${dir}/${n}.png`, b); console.log(`${process.cwd()}/${dir}/${n}.png`); };
  if (mode === 'puzzle') await save('puzzle', await snap(`api.shot('flight',0)`));
  else if (mode === 'at') await save(`at-${a[0]}`, await snap(`api.shot('flight',${+a[0]})`));
  else if (mode === 'look') await save(a[2] ?? 'look', await snap(`api.look([${a[0]}],[${a[1]}])`));
  else if (mode === 'tap') { let s; s = await page.evaluate(`api.tap(${+a[0]})`); await save('tap', await page.screenshot()); console.log('sounds:', s.join(', ')); }
  else if (sheet) {
    const n = +(a[0] ?? (mode === 'arrive' ? 6 : 9)), D = mode === 'arrive' ? info.arriveDuration : info.duration, f = +(a[1] ?? 0), to = +(a[2] ?? D), imgs = [];
    for (let i = 0; i < n; i++) { const t = f + (to - f) * i / Math.max(1, n - 1); imgs.push([t.toFixed(1) + 's', (await snap(`api.shot('${mode === 'arrive' ? 'arrive' : 'flight'}',${t})`)).toString('base64')]); }
    const cols = n <= 4 ? 2 : 3, p2 = await browser.newPage({ viewport: { width: cols * 640, height: Math.ceil(n / cols) * 400 } });
    await p2.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${cols},640px);font:bold 22px sans-serif}div{position:relative}b{position:absolute;left:8px;top:6px;color:#fff;text-shadow:0 0 4px #000,0 0 4px #000}img{display:block}</style>` + imgs.map(([t, b]) => `<div><b>${t}</b><img src="data:image/png;base64,${b}"></div>`).join(''));
    await save(mode, await p2.screenshot());
  } else if (mode === 'check') {
    let mc = 0, mt = 0; for (let i = 0; i <= 12; i++) { const r = await page.evaluate(`api.shot('flight',${info.duration * i / 12})`); mc = Math.max(mc, r.calls); mt = Math.max(mt, r.tris); }
    console.log(J(info, null, 1)); console.log('max draw calls (incl. shadow+post):', mc, ' max triangles:', mt); console.log('frame time at 1280x800:', J(await page.evaluate('api.perf()')));
    console.log('camera closer than 0.8 to something (flight):', J(await page.evaluate(`api.clearance('flight')`))); console.log('                                     (arrive):', J(await page.evaluate(`api.clearance('arrive',30)`)));
  }
} catch (e) { console.log('FAILED', e.message.slice(0, 500)); process.exitCode = 1; }
console.log(errs.length ? 'CONSOLE PROBLEMS:\n' + [...new Set(errs)].slice(0, 8).join('\n') : 'console clean'); await browser.close(); srv.close();
