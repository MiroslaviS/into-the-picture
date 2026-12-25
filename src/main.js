// Game flow: title -> (arrive -> cruise to today's stop -> puzzle -> picture opens -> flight) for every world of a journey -> finale.
import * as THREE from 'three';
import { Stage, PICTURE_ASPECT } from './engine/stage.js';
import { Board } from './puzzle/board.js';
import { GRIDS } from './puzzle/shapes.js';
import { Fx } from './fx.js';
import { audio } from './audio.js';
import { clamp, smooth } from './kit.js';
import { makeFriend } from './friend.js';
import { SPOTS } from './spots.js';

// Each journey ends in its own finale. In `open` journeys the child may start at any world; otherwise worlds unlock one by one.
const JOURNEYS = [{ worlds: ['meadow', 'forest', 'reef', 'peaks', 'sky'] }, { worlds: ['town', 'race', 'jungle'], open: true }];
const ORDER = JOURNEYS.flatMap((j) => j.worlds), WIPE = 1.6;
const journeyOf = (i) => JOURNEYS.find((j) => j.worlds.includes(ORDER[i])), firstOf = (i) => ORDER.indexOf(journeyOf(i).worlds[0]), isLast = (i) => journeyOf(i).worlds.at(-1) === ORDER[i];
const isOpen = (i) => journeyOf(i).open || i === firstOf(i) || i <= save.unlocked || save.done.includes(ORDER[i - 1]);
// Where a flight can stop to become a puzzle, in flight seconds. Each visit to a world uses the next one, so the picture changes.
const STOPS = { meadow: [0, 9, 24, 11.5, 19.5], forest: [0, 20.8, 4.5, 10], reef: [0, 17, 5.5, 14], peaks: [0, 18.5, 7.5], sky: [0, 23.2, 6, 13],
  town: [0, 21.3, 13.2, 7, 15.8], race: [0, 24, 5.3, 16.6], jungle: [0, 25.6, 8.4, 20.2] };
const $ = (id) => document.getElementById(id);
const store = { get() { try { return JSON.parse(localStorage.getItem('into-the-picture')) ?? {}; } catch { return {}; } }, set(v) { try { localStorage.setItem('into-the-picture', JSON.stringify(v)); } catch { /* private mode */ } } };
const save = { unlocked: 0, at: 0, done: [], count: 40, muted: false, placed: {}, view: {}, found: {}, tapped: false, ...store.get() };
if (!GRIDS[save.count]) save.count = 40; save.at = clamp(save.at | 0, 0, ORDER.length - 1); save.unlocked = clamp(save.unlocked | 0, 0, JOURNEYS[0].worlds.length - 1);
// Dev mode: add #dev to the address. Shows the lightning button, opens every world, and leaves saved progress alone.
let dev = location.hash === '#dev', rush = false;
// How fast the camera travels. The dev slider changes it and this device remembers it, also for normal play.
const SPEED = 1.25, SPEED_KEY = 'into-the-picture-speed'; let speed = SPEED; try { speed = clamp(+localStorage.getItem(SPEED_KEY) || SPEED, 0.5, 4); } catch { /* private mode */ }
let speedNow = speed; // eases to speed, so moving the slider never jerks the camera
const persist = () => { if (!dev) store.set(save); };

let stage; try { stage = new Stage($('gl')); } catch (e) { $('fail').hidden = false; $('load').classList.add('off'); throw e; }
const fx = new Fx($('fx')); let W = 1, H = 1, maxRatio = 1, ratio = 1;
const pic = new THREE.WebGLRenderTarget(16, 10, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: 4 });

/* ---- state ---- */
let pipSpot = null, pipSeen = false, hints = [], hintNow = null; // hints: things the pointing hand can show, until the child has tapped something
let stopAt = 0, rideT = 0; // flight second of the current picture; seconds since the camera set off
let mode = 'load', world = null, idx = 0, run = 0; // run: bumped whenever the player leaves, so stale async steps stop
let time = 6, clock = 0, drift = 0, wipe = 0, wipeTo = 0, live = false, wake = null;
const worlds = new Map(); // id -> Promise<world>, at most the current and the next one

function loadWorld(i) {
  const id = ORDER[i]; if (!worlds.has(id)) worlds.set(id, (async () => { const def = (await import(`./worlds/${id}.js`)).default; const w = await stage.load(def, { sfx: (n) => audio.sfx(n) }); w.pip = makeFriend(); w.scene.add(w.pip.object); w.pip.place(SPOTS[id][0]); await stage.warm(w); return w; })());
  return worlds.get(id);
}
function keepOnly(...keep) { for (const [id, p] of worlds) if (!keep.includes(id)) { worlds.delete(id); p.then((w) => w.dispose(), () => {}); } }
const viewOf = (i) => (save.view[ORDER[i]] | 0) % STOPS[ORDER[i]].length;
function setWorld(i, w) { idx = i; stopAt = STOPS[ORDER[i]][viewOf(i)]; world = w; stage.use(w); hidePip(); time = 6; document.documentElement.style.setProperty('--accent', w.def.theme.accent); }
/** a camera that sees what this screen will show during the flight */
function screenCam() { const F = Math.tan((world.def.fov ?? 50) * Math.PI / 360), a = W / H, c = new THREE.PerspectiveCamera(Math.atan(a > PICTURE_ASPECT ? F * PICTURE_ASPECT / a : F) * 360 / Math.PI, a, 0.1, 600); c.updateProjectionMatrix(); return c; }
/** Pip waits at one of the places that come after today's stop; the next visit uses the next place. */
function hidePip() {
  const cam = screenCam(), v = new THREE.Vector3();
  // seconds in view from now on, on this very screen: an upright phone sees much less to the sides
  const secs = (s) => { let n = 0; for (let t = Math.max(s.from, stopAt + 0.5); t <= s.to; t += 0.25) { world.path.apply(cam, t); v.set(s.p[0], s.p[1] + s.s * 0.55, s.p[2]).project(cam); if (v.z < 1 && Math.abs(v.x) < 0.9 && Math.abs(v.y) < 0.88) n += 0.25; } return n; };
  const list = SPOTS[ORDER[idx]].map((s) => ({ s, n: secs(s) })), most = Math.max(...list.map((x) => x.n)), good = list.filter((x) => x.n >= Math.min(3, most)), late = good.filter((x) => x.s.to > stopAt + 6), all = late.length ? late : good;
  pipSpot = all[(save.view[ORDER[idx]] | 0) % all.length].s; world.pip.place(pipSpot); pipSeen = false; $('pip').classList.remove('found', 'near'); }
const wipeColors = (w) => { stage.grade.uniforms.wa.value.set(w.def.wipe[0]).convertLinearToSRGB(); stage.grade.uniforms.wb.value.set(w.def.wipe[1]).convertLinearToSRGB(); };
/** resolves when clock (seconds of the running phase) reaches s; s may be a function */
const until = (s) => new Promise((ok) => { wake = { s, ok }; });
const wait = (s) => new Promise((ok) => setTimeout(ok, s * 1000));

/* ---- sizes ---- */
const coverSize = () => W / H > PICTURE_ASPECT ? [W, W / PICTURE_ASPECT] : [H * PICTURE_ASPECT, H];
function sizeForPicture() { const [w, h] = coverSize(), r = Math.min(ratio, 2560 / w); stage.setSize(w, h, r); pic.setSize(Math.round(w * r), Math.round(h * r)); }
function sizeForScreen() { stage.setSize(W, H, ratio); }
function resize() {
  W = innerWidth; H = innerHeight; maxRatio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (W * H))); ratio = Math.min(ratio || 9, maxRatio); if (mode === 'load') ratio = maxRatio;
  stage.setCanvasSize(W, H, Math.min(devicePixelRatio || 1, 2)); fx.resize(W, H, devicePixelRatio || 1); board.resize(W, H);
  if (live || mode === 'opening') sizeForPicture(); else if (mode !== 'puzzle') sizeForScreen();
}

/* ---- phases ---- */
const board = new Board({
  pick: () => { audio.pick(); lastTouch = performance.now(); }, drop: () => audio.drop(), shatter: () => audio.shatter(),
  snap(i, n, [x, y], p) { audio.snap(i, n); fx.burst(x, y, { n: 10, size: 9, speed: 200, colors: [world.def.theme.accent, '#ffd23f', '#fff'] }); (save.placed[key()] ??= []).push(p.id); persist(); $('hint').classList.remove('nudge'); },
  solved: () => openPicture(),
});
const key = () => ORDER[idx] + save.count + (viewOf(idx) ? '.' + viewOf(idx) : ''); let lastTouch = 0;

async function goTitle() {
  const me = ++run; idx = save.at; ui('title'); audio.music(null); const cover = mode !== 'load'; if (cover) { wipeTo = 1; if (!world || board.at === 'board' || live) { mode = 'cover'; } await wait(cover ? 1.0 : 0); if (me !== run) return; }
  const w = await loadWorld(idx); if (me !== run) return; keepOnly(ORDER[idx]); live = false; board.clear(); board.at = null; setWorld(idx, w); sizeForScreen(); mode = 'title'; drift = 0; wipeTo = 0; $('load').classList.add('off'); audio.music(ORDER[idx], 'puzzle');
  $('title').classList.remove('off'); drawMap();
}
async function startWorld(i, direct) { // direct: the title already shows this very view
  const me = ++run; $('title').classList.add('off'); ui('ride');
  if (!direct) { if (world) wipeColors(world); wipeTo = 1; audio.wipe(); await wait(1.15); if (me !== run) return; }
  const w = await loadWorld(i); if (me !== run) return; save.at = i; persist(); keepOnly(ORDER[i]);
  if (direct) { mode = 'settle'; clock = 0; await until(0.35); if (me !== run) return; } else { live = false; board.clear(); board.at = null; setWorld(i, w); sizeForScreen(); await arrive(me); if (me !== run) return; }
  puzzle(me);
}
async function arrive(me) { mode = 'arrive'; pace.frames.length = 0; clock = 0; wipeTo = 0; audio.music(ORDER[idx], 'puzzle'); await until(world.arrive ? world.arrive.duration + 0.25 : 1.6); if (me !== run) return false;
  if (stopAt > 0) { mode = 'cruise'; $('pip').classList.remove('off'); pace.frames.length = 0; clock = 0; rush = false; audio.music(ORDER[idx], 'flight'); await until(stopAt); if (me !== run) return false; mode = 'settle'; clock = 0; await until(0.35); }
  return me === run; }
async function puzzle(me) {
  hints = []; sizeForPicture(); world.path.apply(stage.camera, stopAt); stage.render(pic); mode = 'puzzle'; save.placed[key()] ??= []; if (save.placed[key()].length >= save.count) save.placed[key()] = [];
  board.setup({ count: save.count, seed: idx * 100 + save.count + viewOf(idx) * 1000, texture: pic.texture, felt: world.def.theme.felt, placed: save.placed[key()] }); ui('puzzle'); audio.music(ORDER[idx], 'puzzle'); $('eye').setAttribute('aria-pressed', 'false'); await board.breakApart(); if (me !== run) return; lastTouch = performance.now(); if (!save.tapped) planHints(stopAt, hints, () => me === run && mode === 'puzzle').catch(console.error);
  if (!isLast(idx)) wait(0.6).then(() => me === run && loadWorld(idx + 1).catch(console.error)); // build the next world while the child plays
}
async function openPicture() {
  const me = run, last = isLast(idx), next = idx + 1; ui('ride'); audio.solved(); fx.confetti(); await board.celebrate(); if (me !== run) return;
  mode = 'opening'; live = true; audio.reveal(); wait(1.3).then(() => me === run && audio.music(ORDER[idx], 'flight')); await wait(0.9); if (me !== run) return; await board.open(); if (me !== run) return;
  save.placed[key()] = []; save.view[ORDER[idx]] = viewOf(idx) + 1; if (!save.done.includes(ORDER[idx])) save.done.push(ORDER[idx]); save.at = last ? firstOf(idx) : next; persist();
  live = false; sizeForScreen(); board.clear(); board.at = null; mode = 'flight'; $('pip').classList.remove('off'); rush = false; pace.frames.length = 0; clock = stopAt; rideT = 0; const D = world.path.duration;
  if (last) { await until(D); if (me !== run) return; mode = 'finale'; audio.finale(); fx.confetti(200); for (const s of [5, 11, 18]) wait(s).then(() => me === run && fx.confetti(110)); await wait(9); if (me !== run) return; ui('finale'); return; }
  loadWorld(next).catch(console.error); await until(() => D - WIPE * speedNow); /* the clouds always get their full time */ if (me !== run) return; wipeColors(world); wipeTo = 1; audio.wipe(); await until(D); if (me !== run) return;
  const w = await loadWorld(next); if (me !== run) return; setWorld(next, w); keepOnly(ORDER[next]); await arrive(me); if (me === run) puzzle(me);
}

/* ---- interface ---- */
function ui(s) { for (const b of ['home', 'cheat']) $(b).classList.toggle('off', s === 'title'); for (const b of ['eye', 'hint']) $(b).classList.toggle('off', s !== 'puzzle'); $('home').classList.toggle('nudge', s === 'finale'); $('speed').classList.toggle('off', s !== 'ride'); $('pip').classList.toggle('off', s !== 'finale'); $('hand').classList.add('off'); hintNow = null; }
const PAL = ['#ff5d8f', '#ff9f1c', '#2ec4b6', '#3a86ff', '#8ac926', '#b15cff'];
document.querySelector('h1').innerHTML = [...'Into the Picture'].map((c, i) => c === ' ' ? '<span class="sp"></span>' : `<span aria-hidden="true" style="--c:${PAL[i % 6]};--r:${[-5, 4, -3, 6, -4][i % 5]}deg;--y:${[0, 0.04, -0.03, 0.02][i % 4]}em;--d:${-i * 0.23}s">${c}</span>`).join('');
$('counts').innerHTML = Object.entries(GRIDS).map(([n, [c, r]]) => `<button role="radio" data-n="${n}" aria-label="${n} pieces"><svg viewBox="0 0 38 26">${Array.from({ length: c * r }, (_, i) => `<rect x="${(i % c) * 38 / c + 0.6}" y="${Math.floor(i / c) * 26 / r + 0.6}" width="${38 / c - 1.2}" height="${26 / r - 1.2}" rx="1.2"/>`).join('')}</svg>${n}</button>`).join('');
const drawCounts = () => $('counts').querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', +b.dataset.n === save.count)); drawCounts();
$('counts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; audio.unlock(); audio.click(); save.count = +b.dataset.n; persist(); drawCounts(); };
$('map').innerHTML = JOURNEYS.map((j) => `<div>${j.worlds.map((id) => ORDER.indexOf(id)).map((i) => `<button data-i="${i}" style="background-image:url(assets/${ORDER[i]}.jpg)" aria-label="World ${i + 1}"><svg viewBox="0 0 32 32"><use href="#pipface"/></svg></button>`).join('')}</div>`).join('');
$('map').classList.toggle('many', JOURNEYS.length > 1);
const drawMap = () => $('map').querySelectorAll('button').forEach((b, i) => { b.disabled = !dev && !isOpen(i); b.className = [save.done.includes(ORDER[i]) && 'done', i === idx && 'now', save.found[ORDER[i]] && 'pip'].filter(Boolean).join(' '); });
$('map').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled || mode !== 'title') return; audio.unlock(); audio.click(); const i = +b.dataset.i; startWorld(i, i === idx); };
$('play').onclick = () => { if (mode !== 'title') return; audio.unlock(); audio.click(); audio.music(ORDER[idx], 'puzzle'); startWorld(idx, true); };
$('home').onclick = () => { audio.click(); if (world) wipeColors(world); goTitle(); };
$('eye').onclick = () => { const on = board.ghostTo < 0.4; board.ghostTo = on ? 0.7 : 0.2; $('eye').setAttribute('aria-pressed', on); audio.click(); };
$('hint').onclick = () => { if (board.hint()) audio.hint(); $('hint').classList.remove('nudge'); lastTouch = performance.now(); };
const showDev = () => { dev = location.hash === '#dev'; $('cheat').hidden = $('speed').hidden = !dev; if (mode === 'title') drawMap(); }; addEventListener('hashchange', showDev); showDev();
$('cheat').onclick = () => { if (mode === 'puzzle') board.autoSolve(); else if (mode === 'flight' || mode === 'cruise') rush = true; };
$('other').onclick = async () => { // another picture of the same world
  if (mode !== 'title' || wipeTo) return; audio.unlock(); audio.click(); audio.wipe(); const me = run; wipeColors(world); wipeTo = 1; await wait(1.05); if (me !== run || mode !== 'title') return; save.view[ORDER[idx]] = viewOf(idx) + 1; persist(); stopAt = STOPS[ORDER[idx]][viewOf(idx)]; hidePip(); wipeTo = 0; };
const drawSpeed = () => { $('speedIn').value = speed; $('speedOut').textContent = speed.toFixed(2) + '×'; }; drawSpeed();
const setSpeed = (v) => { speed = clamp(+v || SPEED, 0.5, 4); drawSpeed(); try { localStorage.setItem(SPEED_KEY, speed); } catch { /* private mode */ } };
$('speedIn').oninput = (e) => setSpeed(e.target.value); $('speedOut').onclick = () => setSpeed(SPEED);
const mute = (m) => { save.muted = m; audio.setMuted(m); $('mute').setAttribute('aria-pressed', m); }; mute(!!save.muted);
$('mute').onclick = () => { audio.unlock(); mute(!save.muted); persist(); };

const gl = $('gl');
gl.addEventListener('pointerdown', (e) => {
  audio.unlock(); if (e.button > 0) return;
  if (mode === 'puzzle') { if (board.down(e.pointerId, e.clientX, e.clientY, e.pointerType !== 'mouse')) { try { gl.setPointerCapture(e.pointerId); } catch { /* synthetic */ } } return; }
  if (['flight', 'cruise', 'arrive', 'finale', 'title'].includes(mode)) {
    const at = { x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }; if (mode !== 'title' && mode !== 'arrive' && world.pip.hit(at, stage.camera)) { foundPip(e.clientX, e.clientY); return; }
    const hit = world.pick(at, stage.camera); if (hit && mode !== 'title') { hints = []; if (!save.tapped) { save.tapped = true; persist(); } }
    if (hit) { hit.onTap?.(); fx.burst(e.clientX, e.clientY, { shapes: ['star', 'heart'], n: 12 }); } else { fx.burst(e.clientX, e.clientY, { n: 5, size: 7, speed: 130, shapes: ['dot'], gravity: 100 }); if (mode !== 'title') audio.sfx('pop', { volume: 0.4 }); }
  }
});
/* ---- Pip and the pointing hand ---- */
function foundPip(x, y) {
  world.pip.find(); pipSeen = true; save.found[ORDER[idx]] = (save.found[ORDER[idx]] | 0) + 1; if (!save.tapped) { save.tapped = true; hints = []; } persist();
  audio.sfx('giggle'); audio.hint(); fx.burst(x, y, { n: 26, shapes: ['star', 'heart'], speed: 340, size: 13 }); const me = run, icon = $('pip'), r = icon.getBoundingClientRect(), fly = icon.cloneNode(true);
  fly.removeAttribute('id'); fly.className = 'pipfly'; fly.style.cssText = `left:${x}px;top:${y}px`; wait(0.75).then(() => { if (me !== run) return; document.body.append(fly);
    fly.animate([{ transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(2.1) rotate(-12deg)', opacity: 1, offset: 0.25 }, { transform: `translate(calc(-50% + ${r.x + r.width / 2 - x}px), calc(-50% + ${r.y + r.height / 2 - y}px)) scale(1) rotate(360deg)`, opacity: 1 }], { duration: 950, easing: 'cubic-bezier(.5,0,.3,1)' }).finished.then(() => { fly.remove(); if (me !== run) return; icon.classList.remove('near'); icon.classList.add('found'); audio.sfx('bell'); fx.burst(r.x + r.width / 2, r.y + r.height / 2, { n: 16 }); }, () => fly.remove()); });
}
/** While the child does the puzzle: looks ahead for things in plain view for the hand to point at. One ray at a time, so dragging stays smooth. */
async function planHints(stopAt, out, going) {
  const cam = screenCam(), rc = new THREE.Raycaster(), p = new THREE.Vector3(), d = new THREE.Vector3(), solid = [], pause = () => new Promise((r) => setTimeout(r, 30)); world.scene.updateMatrixWorld(true);
  world.scene.traverse((o) => { if (o.isMesh && !o.userData.noHit && !o.material.transparent) solid.push(o); });
  const fits = (h, t) => { world.path.apply(cam, t); point(h, p); const dist = p.distanceTo(cam.position), r = h.radius / (dist * Math.tan(cam.fov * Math.PI / 360)); d.copy(p).project(cam); return dist < (h.maxDist ?? 90) && d.z < 1 && Math.abs(d.x) < 0.82 && d.y > -0.8 && d.y < 0.68 && r > 0.045 && r < 0.75 ? r - Math.hypot(d.x, d.y) * 0.15 : -1; };
  const clear = async (h, t) => { for (const s of [t, t + 1.8]) { await pause(); if (!going()) return false; world.path.apply(cam, s); point(h, p); const dist = p.distanceTo(cam.position); rc.set(cam.position, d.copy(p).sub(cam.position).normalize()); rc.far = dist; const x = rc.intersectObjects(solid, false)[0]; if (x && x.distance <= dist - h.radius * 1.7) return false; /* its own body does not count */ } return true; };
  next: for (const from of [0.7, 6, 12]) { const all = []; // within these few seconds: the biggest thing that stays in view for a while
    for (const t of [0, 1, 2, 3, 4].map((s) => stopAt + from + s)) if (t + 3 <= world.path.duration) for (const h of world.tappables) { const v = out.some((o) => o.h === h) ? -1 : Math.min(fits(h, t), fits(h, t + 1.1), fits(h, t + HAND)); if (v > 0) all.push({ h, t, v }); }
    for (const { h, t } of all.sort((a, b) => b.v - a.v).slice(0, 8)) { if (!going()) return out; if (await clear(h, t)) { out.push({ h, t }); continue next; } } }
  return out;
}
const HAND = 2.2; // flight seconds the hand stays
const point = (h, v) => { h.object.getWorldPosition(v); if (h.offset) { v.x += h.offset[0]; v.y += h.offset[1]; v.z += h.offset[2]; } return v; }, hv = new THREE.Vector3();
function guide() { // moves the hand, wiggles Pip's icon
  const flying = mode === 'flight' || mode === 'cruise', near = flying && clock > pipSpot.from - 0.3 && world.pip.inView(stage.camera); if (near && !pipSeen) { pipSeen = true; audio.sfx('giggle', { volume: 0.5 }); } if (flying || mode === 'finale') $('pip').classList.toggle('near', (near || mode === 'finale') && world.pip.waiting);
  const n = mode === 'flight' && !rush && hints.find((x) => clock >= x.t && clock < x.t + HAND); if (n !== hintNow) { hintNow = n || null; $('hand').classList.toggle('off', !n); }
  if (n) { point(n.h, hv).project(stage.camera); $('hand').style.transform = `translate(${(hv.x + 1) / 2 * W}px, ${(1 - hv.y) / 2 * H}px)`; }
}

gl.addEventListener('pointermove', (e) => { board.move(e.pointerId, e.clientX, e.clientY); if (mode === 'puzzle' && e.pointerType === 'mouse') gl.style.cursor = board.held.size ? 'grabbing' : 'grab'; else gl.style.cursor = ''; });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) gl.addEventListener(t, (e) => board.up(e.pointerId));
for (const t of ['contextmenu', 'gesturestart', 'touchmove']) addEventListener(t, (e) => { if (e.target.id !== 'speedIn') e.preventDefault(); }, { passive: false }); // the slider needs its own touch drag
addEventListener('resize', () => { resize(); });

/* ---- frame loop ---- */
let last = 0; const pace = { frames: [], refresh: 1 / 60 }; const perf = { frames: 0, long: 0, worst: 0 };
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(0.25, (now - last) / 1000); last = now; const real = Math.min(raw, 0.05);
  const dt = real; // display timestamps are already even; smoothing them would add judder
  wipe += clamp(wipeTo - wipe, -dt / 1.1, dt / (WIPE - 0.35)); stage.grade.uniforms.wipe.value = wipe;
  if (!world) return; const cam = stage.camera;
  if (mode !== 'puzzle' && mode !== 'load') { time += dt; speedNow += (speed - speedNow) * Math.min(1, dt * 4); const cruise = mode === 'cruise', riding = cruise || mode === 'flight'; let v = 1; rideT += dt;
    if (riding) { const end = cruise ? stopAt : world.path.duration; v = rush && clock < end - 4 * speedNow ? Math.max(6, speedNow) : speedNow; if (cruise) v *= Math.min(1, (Math.max(0, stopAt - clock) / (1.5 * speedNow)) ** 0.667); else v *= smooth(0, stopAt > 0 ? 2.4 : 0.9, rideT); } else if (mode === 'arrive') v = speedNow;
    clock += dt * v; if (cruise && stopAt - clock < 0.002) clock = stopAt; }
  if (mode === 'cruise') world.path.apply(cam, clock);
  else if (mode === 'flight') { world.path.apply(cam, clock); perf.frames++; if (raw > 0.034) perf.long++; perf.worst = Math.max(perf.worst, raw); }
  else if (mode === 'arrive') world.arrive ? world.arrive.apply(cam, clock) : world.path.apply(cam, 0);
  else if (mode === 'finale') world.path.apply(cam, world.path.duration);
  else if (mode !== 'cover') world.path.apply(cam, stopAt);
  if (mode !== 'puzzle' && mode !== 'cover' && mode !== 'load') { world.update(time, dt, cam); world.pip.update(time, cam); guide(); }
  if (mode === 'puzzle' && board.interactive && raw < 0.05) { const f = pace.frames; f.push(raw); if (f.length >= 90) { pace.refresh = clamp(f.sort((a, b) => a - b)[45], 1 / 240, 1 / 58); f.length = 0; } }
  if (mode === 'puzzle' || mode === 'opening' || (mode === 'cover' && board.at)) {
    if (mode === 'opening') { stage.grade.uniforms.wipe.value = 0; stage.render(pic); }
    board.update(dt); stage.renderer.setRenderTarget(null); board.render(stage.renderer); if (wipe > 0.001) coverPuzzle();
    if (mode === 'puzzle' && board.interactive && now - lastTouch > 40000) { $('hint').classList.add('nudge'); lastTouch = now; }
  } else if (mode !== 'load') { stage.render(); if (['flight', 'cruise', 'arrive', 'title'].includes(mode)) settle(raw); }
  fx.update(dt); if (wake && clock >= (typeof wake.s === 'function' ? wake.s() : wake.s)) { const { ok } = wake; wake = null; ok(); }
}
/** Finds the sharpest picture this device can draw without missing display refreshes. */
function settle(raw) {
  const f = pace.frames; if (raw > 0.2) return; f.push(raw); if (f.length < 50) return; const s = [...f].sort((a, b) => a - b), late = f.filter((x) => x > pace.refresh * 1.45).length / f.length, mid = s[25]; f.length = 0;
  const floor = Math.min(maxRatio, pace.refresh < 0.012 && mid < 0.0175 ? 1.25 : 0.7); // on 90-120 Hz screens stay crisp; below 60 fps speed matters more
  if (late > 0.16 && ratio > floor) { ratio = Math.max(floor, ratio * (mid > 0.026 ? 0.75 : 0.88)); sizeForScreen(); }
}
/** the same puffs, drawn over the puzzle table */
const over = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
function coverPuzzle() {
  const m = stage.grade, r = stage.renderer, u = over.material?.uniforms ?? {};
  if (!u.wipe) {
    const uniforms = { t: { value: null }, sat: { value: 1 }, vig: { value: 0 }, asp: { value: 1 }, wipe: { value: 0 }, wa: m.uniforms.wa, wb: m.uniforms.wb, time: m.uniforms.time };
    const fragmentShader = m.fragmentShader.replace('vec3 c = texture2D(t, v).rgb;', 'vec3 c = vec3(0.); float A = 0.;').replace('c = mix(c, mix(wb, wa, clamp(shade, 0., 1.)), a);', 'A = a; c = mix(wb, wa, clamp(shade, 0., 1.));').replace('gl_FragColor = vec4(c, 1.);', 'gl_FragColor = vec4(c, A);');
    over.material = new THREE.ShaderMaterial({ uniforms, vertexShader: m.vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false }); over.frustumCulled = false;
  }
  over.material.uniforms.wipe.value = wipe; over.material.uniforms.asp.value = W / H; const a = r.autoClear; r.autoClear = false; r.render(over, board.cam); r.autoClear = a;
}

window.game = { get pipSpot() { return pipSpot; },  get stopAt() { return stopAt; }, STOPS, get speed() { return speedNow; }, get wipe() { return wipe; }, get mode() { return mode; }, get idx() { return idx; }, get clock() { return clock; }, get ratio() { return ratio; }, board, perf, stage, save, get world() { return world; }, /* for tests: */ skipTo(s) { clock = s; }, planHints: async (s) => (await planHints(s, [], () => true)).map((x) => x.t), get hints() { return hints; } };
resize(); requestAnimationFrame(frame); goTitle().catch((e) => { console.error(e); $('fail').hidden = false; });
