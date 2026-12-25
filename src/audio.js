// All sound of the game, synthesised with the Web Audio API. No files, no dependencies.
//   import { audio } from './audio.js'
//   audio.unlock()  (from a tap)   audio.sfx('moo', { pan: -0.3 })   audio.music('meadow', 'puzzle' | 'flight')
// `createAudio(ctx, opts)` builds a second, independent engine on a given context (used by the offline tests).

const TAU = Math.PI * 2;
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mod = (a, n) => ((a % n) + n) % n;
const makeRng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** In-place inverse-direction FFT, power-of-two length. */
function fft(re, im) {
  const N = re.length, H = N / 2, cs = new Float64Array(H), sn = new Float64Array(H);
  for (let i = 0; i < H; i++) { cs[i] = Math.cos(TAU * i / N); sn[i] = Math.sin(TAU * i / N); }
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; } }
  for (let l = 2; l <= N; l <<= 1) for (let i = 0, h = l >> 1, st = N / l; i < N; i += l) for (let k = 0; k < h; k++) {
    const a = i + k, b = a + h, c = cs[k * st], s = sn[k * st], x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
  }
}

/**
 * One seamless 3 s stereo loop of a pad: every harmonic is a narrow band of random-phase partials.
 * P: cents = width of the bands, slope/lp/order = brightness, formants = [centre, width, level]. Must stay self-contained (runs in a worker).
 */
function padData(f0, P, seed) {
  const N = 65536, df = 22050 / N, re = new Float64Array(N), im = new Float64Array(N); let s = seed | 0;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let n = 1; n * f0 < 7000; n++) {
    const f = n * f0, bw = Math.max(df * 1.2, f * (2 ** (P.cents / 1200) - 1)), c = f / df, R = Math.ceil(2.5 * bw / df);
    let h = n ** -P.slope / (1 + (f / P.lp) ** P.order); if (P.formants) { let v = .05 * Math.exp(-f / 500); for (const [m, w, a] of P.formants) v += a * Math.exp(-(((f - m) / w) ** 2)); h *= v; }
    for (let k = Math.max(1, Math.floor(c - R)); k <= c + R; k++) { const v = h / Math.sqrt(bw) * Math.exp(-(((k - c) * df / bw) ** 2)), ph = rnd() * TAU; re[k] += v * Math.cos(ph); im[k] += v * Math.sin(ph); }
  }
  fft(re, im); // positive frequencies only: the real and the imaginary part are two decorrelated channels
  let e = 0; for (let i = 0; i < N; i++) e += re[i] * re[i]; const g = .2 / Math.sqrt(e / N);
  return [Float32Array.from(re, (x) => x * g), Float32Array.from(im, (x) => x * g)];
}
const PAD = {
  warm: { cents: 26, slope: 1.9, lp: 1400, order: 2 },
  strings: { cents: 34, slope: 1.15, lp: 2600, order: 4 },
  choir: { cents: 30, slope: .9, lp: 9000, order: 4, formants: [[620, 210, 1], [1080, 230, .45], [2700, 420, .12]] },
};

// ---------------------------------------------------------------------------------------------------------------
// Harmony
// ---------------------------------------------------------------------------------------------------------------
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], MIXO = [0, 2, 4, 5, 7, 9, 10];
const CH = { // semitones above the key note, root first
  I: [0, 4, 7], ii: [2, 5, 9], iii: [4, 7, 11], IV: [5, 9, 0], V: [7, 11, 2], vi: [9, 0, 4],
  Imaj7: [0, 4, 7, 11], IVmaj7: [5, 9, 0, 4], ii7: [2, 5, 9, 0], vi7: [9, 0, 4, 7], iii7: [4, 7, 11, 2], V7: [7, 11, 2, 5], Iadd9: [0, 4, 7, 2],
  I7: [0, 4, 7, 10], bVI: [8, 0, 3], bVII: [10, 2, 5],
};
const scaleOf = (name) => (name === 'I7' ? MIXO : name[0] === 'b' ? MINOR : MAJOR);
const degree = (key, sc, d) => key + sc[mod(d, 7)] + 12 * Math.floor(d / 7);
const nearDegree = (key, sc, m) => { let best = 0, bd = 99; for (let d = -21; d < 36; d++) { const e = Math.abs(degree(key, sc, d) - m); if (e < bd) { bd = e; best = d; } } return best; };
const inChord = (key, chord, m) => chord.includes(mod(m - key, 12));
const nearTone = (key, chord, m) => { for (let o = 0; o < 7; o++) { if (inChord(key, chord, m + o)) return m + o; if (inChord(key, chord, m - o)) return m - o; } return m; };
const voicing = (key, chord, lo, n) => { const out = []; for (let m = lo; out.length < n && m < lo + 48; m++) if (inChord(key, chord, m)) out.push(m); return out; };

// ---------------------------------------------------------------------------------------------------------------
// The worlds. Motifs are [beat, scale steps from the anchor, length in beats].
// `tune` : two 8-note phrases (scale degrees) that the locking puzzle pieces play; `song40` : a whole 40-note tune instead; `snapVol`: level of those notes.
// `songs`: complete four-bar phrases [beat, scale degree, length]; 'IV/I' = two chords in one bar.
// ---------------------------------------------------------------------------------------------------------------
const WORLDS = {
  meadow: {
    key: 60, beats: 4, bpm: { puzzle: 69, flight: 108 }, swing: 0.1, lead: 'uke', snapVol: 1.6,
    prog: [['I', 'vi', 'IV', 'V'], ['I', 'iii', 'IV', 'V'], ['IV', 'I', 'ii', 'V'], ['vi', 'iii', 'IV', 'V'], ['I', 'V', 'vi', 'IV']],
    wow: [['bVI', 'bVII', 'I', 'I'], ['IV', 'V', 'iii', 'vi']],
    motifs: [[[0, 0, 1], [1, 1, .5], [1.5, 2, .5], [2, 4, 1.5]], [[0, 4, .5], [.5, 3, .5], [1, 2, 1], [2, 0, 1], [3, 1, 1]], [[.5, 0, .5], [1, 2, .5], [1.5, 0, .5], [2, 4, 1], [3, 2, 1]]],
    tune: [[0, 2, 4, 2, 5, 4, 2, 4], [4, 5, 7, 5, 4, 2, 1, 2]],
  },
  forest: {
    key: 55, beats: 3, bpm: { puzzle: 72, flight: 102 }, swing: 0, lead: 'celesta', snapVol: .67,
    prog: [['vi', 'IVmaj7', 'I', 'V'], ['I', 'iii', 'IVmaj7', 'V'], ['ii7', 'IV', 'I', 'V'], ['vi', 'iii', 'IVmaj7', 'I'], ['IVmaj7', 'V', 'iii', 'vi']],
    wow: [['bVI', 'bVII', 'I', 'I'], ['IV', 'V', 'vi', 'I']],
    motifs: [[[0, 2, 1], [1, 4, .5], [1.5, 3, .5], [2, 2, 1]], [[0, 0, 2], [2, 1, 1]], [[0, 4, .5], [.5, 5, .5], [1, 4, 1], [2, 2, 1]]],
    tune: [[4, 2, 0, 2, 4, 5, 4, 2], [5, 4, 5, 7, 6, 4, 2, 4]],
  },
  reef: {
    key: 62, beats: 4, bpm: { puzzle: 66, flight: 100 }, swing: 0, lead: 'marimba', snapVol: .8,
    prog: [['Imaj7', 'vi7', 'IVmaj7', 'V'], ['IVmaj7', 'I', 'ii7', 'V'], ['vi7', 'IVmaj7', 'Imaj7', 'V'], ['Imaj7', 'iii7', 'IVmaj7', 'IVmaj7'], ['ii7', 'V', 'Imaj7', 'vi7']],
    wow: [['bVI', 'bVII', 'Iadd9', 'Iadd9'], ['IVmaj7', 'V', 'vi7', 'Iadd9']],
    motifs: [[[0, 2, 1.5], [1.5, 4, 1.5], [3, 3, 1]], [[.5, 0, .5], [1, 2, .5], [1.5, 4, 1.5], [3, 5, 1]], [[0, 4, .75], [.75, 3, .75], [1.5, 2, .5], [2, 0, 2]]],
    tune: [[0, 4, 2, 6, 4, 2, 4, 1], [2, 4, 7, 6, 4, 5, 4, 2]],
  },
  peaks: {
    key: 57, beats: 4, bpm: { puzzle: 72, flight: 116 }, swing: 0, lead: 'glock', snapVol: .65,
    prog: [['I', 'vi', 'ii', 'V'], ['I', 'IV', 'I', 'V'], ['IV', 'ii', 'I', 'V'], ['vi', 'IV', 'I', 'V'], ['iii', 'vi', 'IV', 'V']],
    wow: [['bVI', 'bVII', 'I', 'I'], ['IV', 'V', 'I', 'vi']],
    motifs: [[[0, 4, .5], [.5, 4, .5], [1, 2, 1], [2, 3, .5], [2.5, 3, .5], [3, 1, 1]], [[0, 0, 1], [1, 2, 1], [2, 4, 1], [3, 7, 1]], [[0, 2, .5], [.5, 3, .5], [1, 4, 1.5], [2.5, 2, .5], [3, 0, 1]]],
    tune: [[4, 4, 2, 4, 5, 4, 2, 0], [0, 2, 4, 7, 5, 4, 3, 1]],
  },
  sky: {
    key: 63, beats: 3, bpm: { puzzle: 63, flight: 92 }, swing: 0, lead: 'harp', snapVol: 1.5,
    prog: [['I', 'vi7', 'IVmaj7', 'V'], ['I', 'iii', 'IVmaj7', 'V'], ['IVmaj7', 'I', 'ii7', 'V'], ['vi', 'IVmaj7', 'Iadd9', 'V'], ['Iadd9', 'V', 'vi7', 'IVmaj7']],
    wow: [['bVI', 'bVII', 'Iadd9', 'I'], ['IV', 'V', 'vi', 'IV']],
    motifs: [[[0, 0, 2], [2, 1, 1]], [[0, 2, 1], [1, 4, 2]], [[0, 4, 1.5], [1.5, 3, .5], [2, 2, 1]]],
    tune: [[0, 1, 4, 2, 4, 7, 5, 4], [7, 6, 4, 5, 2, 4, 1, 2]],
  },
  town: { // nursery tunes, all traditional / public domain
    key: 65, beats: 4, bpm: { puzzle: 76, flight: 112 }, swing: 0.08, lead: 'toy', snapVol: .85,
    prog: [['I', 'IV', 'V', 'I'], ['I', 'V', 'V', 'I'], ['IV', 'I', 'V', 'I'], ['I', 'vi', 'IV', 'V'], ['I', 'IV', 'I', 'V']],
    wow: [['IV', 'V', 'I', 'I'], ['IV', 'V', 'iii', 'vi']],
    motifs: [[[0, 0, 1], [1, 2, 1], [2, 4, 1], [3, 2, 1]], [[0, 4, .5], [.5, 4, .5], [1, 2, 1], [2, 4, .5], [2.5, 4, .5], [3, 2, 1]], [[0, 2, 1], [1, 1, 1], [2, 0, 2]]],
    songs: [
      { prog: ['I', 'IV/I', 'IV/I', 'V/I'], bars: [[[0, 0, 1], [1, 0, 1], [2, 4, 1], [3, 4, 1]], [[0, 5, 1], [1, 5, 1], [2, 4, 1.8]], [[0, 3, 1], [1, 3, 1], [2, 2, 1], [3, 2, 1]], [[0, 1, 1], [1, 1, 1], [2, 0, 1.8]]] }, // Twinkle Twinkle
      { prog: ['I/IV', 'I/V', 'I/IV', 'I/V'], bars: [[[0, 4, 1], [1, 4, 1], [2, 3, 1], [3, 3, 1]], [[0, 2, 1], [1, 2, 1], [2, 1, 1.8]], [[0, 4, 1], [1, 4, 1], [2, 3, 1], [3, 3, 1]], [[0, 2, 1], [1, 2, 1], [2, 1, 1.8]]] },
      { prog: ['I', 'I', 'I', 'V/I'], bars: [[[0, 0, 1], [1, 0, 1], [2, 0, .67], [2.67, 1, .33], [3, 2, 1]], [[0, 2, .67], [.67, 1, .33], [1, 2, .67], [1.67, 3, .33], [2, 4, 1.8]], [7, 7, 7, 4, 4, 4, 2, 2, 2, 0, 0, 0].map((d, i) => [i / 3, d, .33]), [[0, 4, .67], [.67, 3, .33], [1, 2, .67], [1.67, 1, .33], [2, 0, 1.8]]] }, // Row Your Boat
      { prog: ['I', 'IV/I', 'I/V', 'I'], bars: [[[0, 0, 1], [1, 0, 1], [2, 0, 1], [3, -3, 1]], [[0, -2, 1], [1, -2, 1], [2, -3, 1.8]], [[0, 2, 1], [1, 2, 1], [2, 1, 1], [3, 1, 1]], [[0, 0, 2.8]]] }, // Old MacDonald
    ],
    tune: [[0, 0, 4, 4, 5, 5, 4, 2], [3, 3, 2, 2, 1, 1, 0, 2]],
    song40: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0, 4, 4, 3, 3, 2, 2, 1, 4, 4, 3, 3, 2, 2, 1, 7, 7, 11, 11, 12, 12, 11, 10, 10, 9, 8, 7], // Twinkle, last verse an octave up
  },
  race: {
    key: 64, beats: 4, bpm: { puzzle: 70, flight: 118 }, swing: 0, lead: 'epiano', snapVol: .71,
    warm: [['hat', 69], ['snare', 69], ...[60, 63, 66, 69, 72].map((m) => ['mute', m]), ...[40, 45, 50, 55, 60].map((m) => ['funk', m]), ...[60, 64, 68, 72, 76].map((m) => ['epiano', m])], // made during the puzzle, one per tick
    prog: [['I7', 'I7', 'IV', 'V'], ['I', 'vi', 'IV', 'V'], ['I7', 'bVII', 'IV', 'I'], ['vi', 'IV', 'I', 'V'], ['ii7', 'V', 'I', 'IV']],
    wow: [['bVI', 'bVII', 'I', 'I'], ['IV', 'V', 'vi', 'V']],
    motifs: [[[0, 0, .5], [.75, 2, .5], [1.5, 4, 1], [3, 5, .5], [3.5, 4, .5]], [[0, 4, .75], [.75, 4, .75], [1.5, 2, .5], [2.5, 1, .5], [3, 2, 1]], [[.5, 4, .5], [1, 5, .5], [1.5, 7, 1.5], [3, 4, 1]]],
    tune: [[0, 2, 4, 5, 4, 2, 4, 7], [7, 5, 4, 5, 2, 4, 1, 2]],
  },
  jungle: {
    key: 58, beats: 4, bpm: { puzzle: 70, flight: 110 }, swing: 0.1, lead: 'kalimba', snapVol: .73,
    prog: [['I', 'IV', 'I', 'V'], ['vi', 'IV', 'I', 'V'], ['I', 'bVII', 'IV', 'I'], ['ii', 'IV', 'V', 'V'], ['IV', 'I', 'ii', 'V']],
    wow: [['bVI', 'bVII', 'I', 'I'], ['IV', 'V', 'iii', 'vi']],
    motifs: [[[0, 4, .5], [1, 2, .5], [1.5, 1, .5], [2, 0, 1], [3, 2, .5], [3.5, 4, .5]], [[.5, 0, .5], [1.5, 2, .5], [2, 5, 1], [3, 4, 1]], [[0, 7, 1], [1.5, 5, .5], [2, 4, .5], [2.5, 2, 1.5]]],
    tune: [[0, 4, 2, 5, 4, 1, 2, 4], [7, 4, 5, 2, 4, 2, 1, 4]],
  },
};
const CLIMB = [4, 5, 6, 7, 8, 9, 11, 14];

// Level of every effect, set from measured loudness (see the report of the offline test).
const TRIM = { pop: 0.92, boing: 0.38, chirp: 0.12, moo: 0.6, baa: 0.32, oink: 0.46, quack: 1, woof: 0.69, meow: 0.18, squeak: 0.15, ribbit: 3.3, growl: 0.66, purr: 0.43, snore: 0.29, neigh: 0.13, cluck: 0.42, hoot: 0.19, honk: 0.42, toot: 0.17, whale: 0.15, giggle: 0.35, cheer: 0.3, bell: 0.33, sparkle: 0.12, twinkle: 0.17, crystal: 0.27, splash: 0.48, bubble: 0.24, whoosh: 0.5, drum: 0.44, slide: 0.14, pick: 0.89, drop: 1.3, click: 0.28, hint: 0.16, snap: 0.46, shatter: 0.21, solved: 0.24, reveal: 0.15, wipe: 0.42, finale: 0.27, vroom: 0.37, beep: 0.15, skid: 0.12, crate: 0.47, roar: 0.56, rattle: 0.55 };
const MIX = { meadow: { puzzle: .45, flight: .5 }, forest: { puzzle: .38, flight: .42 }, reef: { puzzle: .47, flight: .36 }, peaks: { puzzle: .42, flight: .46 }, sky: { puzzle: .63, flight: .37 },
  town: { puzzle: .45, flight: .52 }, race: { puzzle: .36, flight: .47 }, jungle: { puzzle: .45, flight: .42 } };

// ---------------------------------------------------------------------------------------------------------------
// Rendered-once note samples: one small buffer source per note is far cheaper on a tablet than live oscillators.
// ---------------------------------------------------------------------------------------------------------------
const INST = { // partials: [ratio, level, seconds to fall by 60 dB]
  celesta: { len: 1.9, step: 4, attack: .003, knock: .05, partials: [[1, 1, 2.2], [2, .12, 1.1], [4.02, .2, .7], [6.8, .035, .25]] },
  glock: { len: 2.0, step: 4, attack: .002, knock: .03, partials: [[1, 1, 2.4], [2.756, .22, 1.0], [5.404, .07, .4]] },
  marimba: { len: 1.0, step: 4, attack: .003, knock: .10, partials: [[1, 1, 1.05], [3.93, .2, .3], [9.6, .05, .09]] },
  bass: { len: 1.4, step: 5, attack: .008, knock: .04, partials: [[1, 1, 1.9], [2, .45, 1.1], [3, .22, .7], [4, .08, .4]] },
  wood: { len: .16, step: 6, attack: .0012, knock: .5, partials: [[1, 1, .13], [2.42, .5, .08], [4.3, .22, .05]] },
  glass: { len: 1.0, step: 6, attack: .0015, knock: .04, partials: [[1, 1, 1.0], [2.32, .45, .7], [4.25, .2, .4], [6.63, .06, .2]] },
  toy: { len: 1.3, step: 4, attack: .0015, knock: .12, partials: [[1, 1, 1.3], [2.0, .22, .8], [3.12, .3, .45], [5.9, .1, .18]] },
  xylo: { len: .8, step: 4, attack: .0015, knock: .12, partials: [[1, 1, .7], [3.0, .32, .25], [6.2, .09, .09]] },
  epiano: { len: 1.8, step: 4, attack: .004, knock: .02, partials: [[1, 1, 2.2], [2, .32, 1.1], [3, .1, .7], [7.02, .1, .14]] },
  kalimba: { len: 1.3, step: 4, attack: .002, knock: .12, partials: [[1, 1, 1.5], [2.01, .12, .6], [5.95, .13, .16]] },
  funk: { len: .75, step: 5, attack: .003, knock: .1, partials: [[1, 1, 1.1], [2, .7, .7], [3, .5, .45], [4, .3, .3], [5, .2, .2], [6, .12, .15]] },
  bongo: { len: .3, step: 6, attack: .0015, knock: .3, partials: [[1, 1, .26], [1.59, .4, .14], [2.3, .16, .08]] },
  bell: { len: 2.4, step: 6, attack: .003, knock: .03, partials: [[.5, .25, 2.6], [1, 1, 2.4], [1.19, .16, 1.8], [2, .5, 1.5], [2.99, .2, .9], [4.1, .1, .5]] },
};
const STRINGS = { uke: [1.3, .5, 1.5], harp: [2.4, .32, 3.4], mute: [.3, .55, .32] }; // plucked: length, brightness, ring

/**
 * @param {BaseAudioContext|null} given   inject a context (offline rendering); null = create one lazily in unlock()
 * @param {{seed?:number, onNote?:Function, raw?:boolean}} opts   raw = ignore the TRIM/MIX tables (for calibration)
 */
export function createAudio(given = null, opts = {}) {
  let ctx = null, M = null;              // M = master graph
  let muted = false, hidden = false, lastWake = -1e9, timer = 0, sleepT = 0;
  let song = null, wanted = null, lastWorld = 'meadow', lastSnap = null;
  const dying = new Set(), lastPlayed = new Map();
  let voices = 0;
  const rnd = makeRng(opts.seed ?? (Math.random() * 2 ** 31) | 0);
  const vary = (a) => 1 + (rnd() * 2 - 1) * a;
  const pick1 = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
  const offline = () => !!given;

  // ------------------------------------------------------------------------------------------------- master graph
  function build() {
    const c = ctx, g = (v) => { const n = c.createGain(); n.gain.value = v; return n; };
    M = { fx: g(1), duck: g(1), music: g(1), wet: g(1), sum: g(1), out: g(muted ? 0 : 1) };
    const comp = c.createDynamicsCompressor(); // limiter
    comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 14; comp.attack.value = .003; comp.release.value = .18;
    const post = g(.62); // undoes the compressor's built-in make-up gain
    const clip = c.createWaveShaper(), n = 2049, curve = new Float32Array(n); // straight up to 0.6, then bends; can never pass 0.84
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .6 ? a : .6 + .24 * Math.tanh((a - .6) / .24)); }
    clip.curve = curve;
    const conv = c.createConvolver(); conv.normalize = false; conv.buffer = impulse();
    M.fx.connect(M.sum); M.music.connect(M.duck); M.duck.connect(M.sum);
    M.wet.connect(conv); conv.connect(M.sum);
    M.sum.connect(comp); comp.connect(post); post.connect(clip); clip.connect(M.out); M.out.connect(c.destination);
    M.white = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const w = M.white.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = rnd() * 2 - 1;
    // slow random curve, makes voices wobble like living things
    M.slow = c.createBuffer(1, 8000 * 4, 8000); const s = M.slow.getChannelData(0), P = 320, k = []; for (let i = 0; i < 100; i++) k.push(rnd() * 2 - 1);
    for (let i = 0; i < s.length; i++) { const x = i / P, a = Math.floor(x), f = (1 - Math.cos((x - a) * Math.PI)) / 2; s[i] = k[a % 100] * (1 - f) + k[(a + 1) % 100] * f; }
    const wave = (f, N, ph = () => 0) => { const im = new Float32Array(N + 1), re = new Float32Array(N + 1); for (let i = 1; i <= N; i++) { im[i] = f(i) * Math.cos(ph(i)); re[i] = f(i) * Math.sin(ph(i)); } return c.createPeriodicWave(re, im); };
    M.waves = { glot: wave((i) => i ** -1.25, 48), pulse: wave((i) => (i < 60 ? .12 : .12 * (1 - (i - 60) / 60)) * (i % 2 ? 1 : -1), 119), rumble: wave((i) => 1 / (1 + (i / 45) ** 2), 90, (i) => Math.PI * i * i / 45) }; // rumble = pulses smeared in time, so they purr instead of click
    M.samples = new Map(); M.pads = new Map();
  }

  function impulse() { // gentle small hall, darker as it fades
    const sr = ctx.sampleRate, n = Math.floor(sr * 1.9), b = ctx.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0, hp = 0, e = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, a = .55 * Math.exp(-t * 1.6) + .05;
        lp += (rnd() * 2 - 1 - lp) * a; hp += (lp - hp) * .02;
        d[i] = (lp - hp) * Math.min(1, t / .012) * Math.exp(-t * 3.4) * Math.min(1, (n - i) / (sr * .2)); e += d[i] * d[i];
      }
      const k = .55 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= k;
    }
    return b;
  }

  // ------------------------------------------------------------------------------------------------- note samples
  function finish(d, sr, fade = .15) { // no DC, no click at the end, same peak for all
    const n = d.length, f = Math.floor(n * fade); let mean = 0, pk = 1e-9;
    for (let i = 0; i < n; i++) mean += d[i]; mean /= n;
    for (let i = 0; i < n; i++) { d[i] -= mean * (1 - i / n); if (i > n - f) d[i] *= (n - i) / f; if (i < 24) d[i] *= i / 24; pk = Math.max(pk, Math.abs(d[i])); }
    for (let i = 0; i < n; i++) d[i] /= pk;
  }
  function modal(I, f) {
    const sr = ctx.sampleRate, n = Math.floor(I.len * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (const [r, a, t60] of I.partials) {
      if (f * r > sr * .42) continue;
      const w = TAU * f * r / sr, q = Math.exp(-6.9 / (t60 * sr)), c1 = 2 * q * Math.cos(w), c2 = q * q; let y1 = 0, y2 = -a * Math.sin(w) / q;
      for (let i = 0; i < n; i++) { const y = c1 * y1 - c2 * y2; d[i] += y; y2 = y1; y1 = y; }
    }
    let lp = 0; for (let i = 0; i < Math.min(n, sr * .02); i++) { lp += (rnd() * 2 - 1 - lp) * .35; d[i] += lp * I.knock * 1.6 * Math.exp(-i / (sr * .004)); }
    const at = I.attack * sr; for (let i = 0; i < at; i++) d[i] *= i / at;
    finish(d, sr); return { b, f };
  }
  function string(f, len, bright, damp) { // plucked string (Karplus-Strong)
    const sr = ctx.sampleRate, n = Math.floor(len * sr), N = Math.max(8, Math.round(sr / f - .5)), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), l = new Float32Array(N);
    let lp = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { lp += (rnd() * 2 - 1 - lp) * bright; l[i] = lp; }
    const pp = Math.floor(N * .23), e = new Float32Array(N); for (let i = 0; i < N; i++) e[i] = l[i] - l[mod(i - pp, N)] * .8;
    const loss = Math.exp(-6.9 / (damp * (sr / (N + .5)))); let p = 0, prev = e[N - 1], body = 0;
    for (let i = 0; i < n; i++) { const x = e[p]; d[i] = x; e[p] = loss * .5 * (x + prev); prev = x; if (++p === N) p = 0; body += (d[i] - body) * .12; d[i] = d[i] * .6 + body * .7; }
    finish(d, sr, .3); return { b, f: sr / (N + .5) };
  }
  function perc(name) {
    const sr = ctx.sampleRate, L = { shaker: .09, brush: .16, sleigh: .32, clap: .16, hat: .05, snare: .17 }[name], n = Math.floor(sr * L), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    if (name === 'sleigh') { // many tiny bells
      for (let k = 0; k < 16; k++) { const w = TAU * (3300 + rnd() * 3900) / sr, ph = rnd() * 6, at = rnd() * .03 * sr, q = 18 + rnd() * 16, a = .5 + rnd(); for (let i = Math.floor(at); i < n; i++) { const t = (i - at) / sr; d[i] += a * Math.sin(w * i + ph) * Math.exp(-t * q) * Math.min(1, t / .004); } }
    } else {
      let lp = 0, hp = 0; const c = { shaker: .6, brush: .4, clap: .3, hat: .7, snare: .35 }[name], h = { shaker: .45, brush: .2, clap: .1, hat: .6, snare: .06 }[name], at = { shaker: .02, brush: .03, clap: .001, hat: .002, snare: .0015 }[name], q = { clap: 45, hat: 90, snare: 32 }[name] ?? 38;
      for (let i = 0; i < n; i++) { const t = i / sr; lp += (rnd() * 2 - 1 - lp) * c; hp += (lp - hp) * h; d[i] = (lp - hp) * Math.min(1, t / at) * Math.exp(-Math.max(0, t - at) * q) + (name === 'snare' ? .22 * Math.sin(TAU * 205 * t) * Math.exp(-t * 40) : 0); }
    }
    finish(d, sr); return { b, f: 440 };
  }
  function sample(name, midi) {
    const I = INST[name], step = I ? I.step : STRINGS[name] ? 3 : 0, z = step ? Math.round(midi / step) * step : 69, id = name + z;
    let s = M.samples.get(id);
    if (!s) {
      s = I ? modal(I, mtof(z)) : STRINGS[name] ? string(mtof(z), ...STRINGS[name]) : perc(name);
      M.samples.set(id, s);
    }
    return s;
  }

  // Lush pad loops: made in a worker at the start (about 10 ms each, too long for the main thread of a tablet).
  function storePad(kind, z, L, R) { const b = ctx.createBuffer(2, L.length, 22050); b.getChannelData(0).set(L); b.getChannelData(1).set(R); const p = { b, f: mtof(z) }; M.pads.set(kind + z, p); return p; }
  function pad(kind, midi) { const z = clamp(48 + Math.round((midi - 48) / 12) * 12, 48, 84), p = M.pads.get(kind + z); if (p) return p; if (M.worker) return null; return storePad(kind, z, ...padData(mtof(z), PAD[kind], (rnd() * 1e9) | 0)); }
  function warmUp() {
    const list = []; for (const z of [48, 60, 72, 84]) for (const kind of ['warm', 'strings', 'choir']) list.push([kind, z, mtof(z), PAD[kind], (rnd() * 1e9) | 0]);
    try {
      const code = `const TAU = ${TAU}; ${fft}; ${padData}; onmessage = (e) => { for (const [k, z, f, P, s] of e.data) { const [L, R] = padData(f, P, s); postMessage([k, z, L, R], [L.buffer, R.buffer]); } postMessage(null); };`;
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), w = M.worker = new Worker(url), stop = () => { w.terminate(); URL.revokeObjectURL(url); M.worker = null; };
      w.onmessage = (e) => { if (e.data) storePad(...e.data); else stop(); }; w.onerror = stop; w.postMessage(list);
    } catch { M.worker = null; }
    // the note samples of the big moments: one per timer tick, before they are needed
    M.todo = []; for (const m of [44, 48, 52, 40]) M.todo.push(['bass', m]); for (const m of [72, 76, 80, 84, 88, 92, 96]) M.todo.push(['celesta', m], ['glock', m]); for (let m = 51; m < 81; m += 3) M.todo.push(['harp', m]);
    for (const m of [60, 66, 72, 78, 84, 90]) M.todo.push(['glass', m], ['wood', m]); for (let m = 60; m < 96; m += 4) M.todo.push(['marimba', m]);
  }

  // ------------------------------------------------------------------------------------------------- voice group
  // A group = everything belonging to one sound. When its last source ends the whole group is disconnected.
  function group(t, dest, { pan = 0, vol = 1, send = .12, sendTo = null } = {}) {
    const c = ctx, out = c.createGain(), owned = [out]; out.gain.value = vol;
    let tail = out;
    if (pan && c.createStereoPanner) { tail = c.createStereoPanner(); tail.pan.value = clamp(pan, -1, 1); out.connect(tail); owned.push(tail); }
    tail.connect(dest);
    const wet = sendTo ?? M.wet;
    if (send > 0 && wet) { const s = c.createGain(); s.gain.value = send; tail.connect(s); s.connect(wet); owned.push(s); }
    let live = 0;
    const start = (n, a, b, off) => {
      live++; owned.push(n); off === undefined ? n.start(Math.max(0, t + a)) : n.start(Math.max(0, t + a), off); n.stop(t + b + .02);
      n.onended = () => { if (--live === 0) { for (const o of owned) o.disconnect(); G.done?.(); } }; return n;
    };
    const G = {
      t, out, v: 1,
      osc(type, f, a, b) { const o = c.createOscillator(); if (M.waves[type]) o.setPeriodicWave(M.waves[type]); else o.type = type; o.frequency.value = f; return start(o, a, b); },
      buf(buffer, a, b, rate = 1, loop = false, off = 0) { const s = c.createBufferSource(); s.buffer = buffer; s.playbackRate.value = rate; s.loop = loop; return start(s, a, b, off); },
      noise(a, b, rate = 1) { return G.buf(M.white, a, b, rate, true, rnd() * 1.8); },
      gain(v = 0, to = out) { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); // to = null: connect it yourself
        owned.push(g); return g; },
      filt(type, f, q, to) { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); owned.push(n); return n; },
      env(p, at, pts, exp = false) { // pts [[seconds, value], ...]
        const T = t + at; p.setValueAtTime(pts[0][1], Math.max(0, T + pts[0][0]));
        for (let i = 1; i < pts.length; i++) exp ? p.exponentialRampToValueAtTime(Math.max(1e-4, pts[i][1]), T + pts[i][0]) : p.linearRampToValueAtTime(pts[i][1], T + pts[i][0]);
      },
    };
    return G;
  }
  const last = (pts) => pts[pts.length - 1][0];
  const scaleF = (pts, k) => pts.map(([x, y]) => [x, y * k]);

  /** Pitched sweep with an amplitude envelope. */
  function blip(g, at, type, f, amp, { vib, to } = {}) {
    const d = last(amp), a = g.gain(0, to), o = g.osc(type, f[0][1] * g.v, at, at + d);
    g.env(o.frequency, at, scaleF(f, g.v), true); g.env(a.gain, at, amp); o.connect(a);
    if (vib) { const l = g.osc('sine', vib.rate, at, at + d), lg = g.gain(0, o.detune); g.env(lg.gain, at, [[0, vib.d0 ?? 0], [d * .5, vib.depth], [d, vib.d1 ?? vib.depth]]); l.connect(lg); }
    return o;
  }
  /** Filtered noise with an amplitude envelope. */
  function puff(g, at, type, f, q, amp, { am } = {}) {
    const d = last(amp), a = g.gain(0), flt = g.filt(type, f[0][1], q, a), n = g.noise(at, at + d);
    g.env(flt.frequency, at, f, true); g.env(a.gain, at, amp); n.connect(flt);
    if (am) { const tr = g.osc('sine', am.rate, at, at + d), tg = g.gain(0, a.gain); g.env(tg.gain, at, scaleF(amp, am.depth)); tr.connect(tg); }
  }
  /** A little throat: buzzing source + breath through moving resonances (formants). */
  function voiced(g, at, { f0, amp, form, wave = 'glot', vib, trem, rough, breath = .04, wobble = 12, chorus = [0], dark = 6500 }) {
    const d = last(amp), a = g.gain(0), top = g.filt('lowpass', dark, .4, a), src = g.gain(1 / Math.sqrt(chorus.length), null); // the source is heard only through the formants
    for (const F of form) {
      const lv = g.gain(F.g, top), b = g.filt('bandpass', Array.isArray(F.f) ? F.f[0][1] : F.f, F.q, lv); src.connect(b);
      if (Array.isArray(F.f)) g.env(b.frequency, at, F.f, true);
    }
    const wob = g.buf(M.slow, at, at + d, .8 + rnd() * .5, true, rnd() * 3), wg = g.gain(wobble, null); wob.connect(wg);
    const lfo = vib ? g.osc('sine', vib.rate * vary(.06), at, at + d) : null, lg = vib ? g.gain(0, null) : null;
    if (lfo) { g.env(lg.gain, at, vib.env ?? [[0, vib.depth], [d, vib.depth]]); lfo.connect(lg); }
    chorus.forEach((c, i) => {
      const dl = i ? rnd() * .05 : 0, o = g.osc(wave, f0[0][1] * g.v, at + dl, at + d); g.env(o.frequency, at + dl, scaleF(f0, g.v * 2 ** (c / 1200)), true);
      wg.connect(o.detune); if (lg) lg.connect(o.detune); o.connect(src);
    });
    if (breath) { const n = g.noise(at, at + d), ng = g.gain(breath, src); n.connect(ng); }
    g.env(a.gain, at, amp);
    const am = trem ?? rough; if (am) { const l = g.osc(rough ? 'triangle' : 'sine', am.rate, at, at + d), k = g.gain(0, a.gain); g.env(k.gain, at, scaleF(amp, am.depth)); l.connect(k); }
  }
  /** One note of a rendered instrument. */
  function note(g, inst, midi, at, vel, { len = 0, detune = 0 } = {}) {
    const s = sample(inst, midi), rate = INST[inst] || STRINGS[inst] ? mtof(midi + detune) / s.f : 2 ** (detune / 12), full = s.b.duration / rate, d = len ? Math.min(len, full) : full;
    const a = g.gain(0), n = g.buf(s.b, at, at + d, rate); n.connect(a);
    a.gain.setValueAtTime(vel, Math.max(0, g.t + at)); if (d < full) { a.gain.setValueAtTime(vel, g.t + at + d * .6); a.gain.linearRampToValueAtTime(0, g.t + at + d); }
  }
  function padNote(g, kind, midi, at, dur, vel, { atk = .8, rel = 1.2 } = {}) {
    const p = pad(kind, midi); if (!p) return; const a = g.gain(0), n = g.buf(p.b, at, at + dur + rel, mtof(midi) / p.f, true, rnd() * 2.5); n.connect(a);
    g.env(a.gain, at, [[0, 0], [Math.min(atk, dur * .7), vel], [dur, vel * .85], [dur + rel, 0]]);
  }

  // ------------------------------------------------------------------------------------------------- where the music is
  const world = () => WORLDS[lastWorld];
  function harmony(t = ctx.currentTime) {
    const W = world(), S = song; let name = 'I';
    if (S && S.id === lastWorld) for (const c of S.chords) { if (c.t <= t + .06) name = c.name; else break; }
    return { key: W.key, name, chord: CH[name], sc: scaleOf(name) };
  }
  const tones = (lo, n) => { const h = harmony(); return voicing(h.key, h.chord, lo, n); };

  // ------------------------------------------------------------------------------------------------- effects
  const decay = (d, v = 1, a = .004) => [[0, 0], [a, v], [d * .25, v * .45], [d * .55, v * .13], [d, 0]];
  const FX = {
    pop(g) { blip(g, 0, 'sine', [[0, 330], [.05, 880], [.12, 760]], decay(.14)); puff(g, 0, 'bandpass', [[0, 1800], [.03, 900]], 1, [[0, 0], [.002, .5], [.03, 0]]); },
    boing(g) { for (const [k, v] of [[1, 1], [2.01, .35], [3.02, .16]]) blip(g, 0, 'triangle', [[0, 190 * k], [.07, 330 * k], [.8, 215 * k]], decay(.85, v, .008), { vib: { rate: 13, d0: 420, depth: 230, d1: 30 } }); },
    chirp(g) { const n = 3 + (rnd() < .4 ? 1 : 0); for (let i = 0; i < n; i++) { const f = 2300 * (1 + i * .06), at = i * .115 + (i > 1 ? .04 : 0); blip(g, at, 'sine', [[0, f * 1.35], [.03, f], [.085, f * 1.55]], [[0, 0], [.012, 1], [.055, .8], [.09, 0]]); } },
    moo(g) { voiced(g, 0, { f0: [[0, 158], [.28, 196], [.85, 186], [1.35, 140]], amp: [[0, 0], [.14, .45], [.42, 1], [1, .8], [1.38, 0]], breath: .05, dark: 3200,
      form: [{ f: [[0, 260], [.35, 440], [.95, 470], [1.35, 300]], q: 4, g: 1 }, { f: [[0, 640], [.35, 880], [.95, 820], [1.35, 640]], q: 6, g: .75 }, { f: 2300, q: 8, g: .12 }] }); },
    baa(g) { voiced(g, 0, { f0: [[0, 330], [.08, 405], [.6, 370], [.9, 315]], amp: [[0, 0], [.03, .5], [.1, 1], [.65, .8], [.92, 0]], vib: { rate: 8, depth: 55 }, trem: { rate: 8, depth: .42 }, breath: .1,
      form: [{ f: [[0, 320], [.07, 860], [.7, 800], [.92, 600]], q: 4, g: 1 }, { f: [[0, 1100], [.09, 1720], [.92, 1500]], q: 7, g: .8 }, { f: 2750, q: 8, g: .4 }] }); },
    oink(g) { for (const [at, k, v] of [[0, 1, 1], [.27, 1.12, .85]]) {
      voiced(g, at, { f0: [[0, 190 * k], [.09, 350 * k], [.2, 250 * k]], amp: [[0, 0], [.02, .9], [.12, 1], [.21, 0]].map(([x, y]) => [x, y * v]), rough: { rate: 42, depth: .45 }, breath: .5, wobble: 40, form: [{ f: [[0, 480], [.1, 420], [.2, 330]], q: 4, g: 1 }, { f: [[0, 850], [.11, 2050], [.2, 1700]], q: 5, g: 1 }, { f: 2900, q: 7, g: .3 }] }); } },
    quack(g) { const n = 2 + (rnd() < .5 ? 1 : 0); for (let i = 0; i < n; i++) voiced(g, i * .21, { f0: [[0, 235], [.05, 300], [.17, 215]], amp: [[0, 0], [.012, 1], [.1, .8], [.17, 0]].map(([x, y]) => [x, y * (1 - i * .16)]), breath: .15, wobble: 30,
      form: [{ f: [[0, 700], [.05, 1250], [.17, 850]], q: 5, g: 1 }, { f: [[0, 1700], [.05, 2350], [.17, 1900]], q: 8, g: .8 }, { f: 3300, q: 8, g: .3 }] }); },
    woof(g) { for (const [at, k, v] of [[0, 1, 1], [.26, 1.08, .8]]) voiced(g, at, { f0: [[0, 260 * k], [.04, 430 * k], [.17, 190 * k]], amp: [[0, 0], [.012, v], [.08, v * .7], [.18, 0]], breath: .45, wobble: 30, dark: 4200,
      form: [{ f: [[0, 380], [.05, 820], [.17, 420]], q: 3, g: 1 }, { f: [[0, 800], [.05, 1450], [.17, 900]], q: 4, g: .7 }, { f: 2700, q: 6, g: .2 }] }); },
    meow(g) { voiced(g, 0, { f0: [[0, 470], [.18, 700], [.45, 640], [.9, 390]], amp: [[0, 0], [.06, .5], [.14, .7], [.3, 1], [.6, .7], [.92, 0]], vib: { rate: 6, depth: 18 }, breath: .06,
      form: [{ f: [[0, 330], [.1, 420], [.34, 1050], [.6, 850], [.92, 400]], q: 4, g: 1 }, { f: [[0, 1500], [.1, 2450], [.2, 2350], [.42, 1600], [.92, 800]], q: 6, g: 1.9 }, { f: [[0, 2600], [.12, 3250], [.92, 2700]], q: 7, g: .8 }] }); },
    squeak(g) { for (const [at, k] of [[0, 1], [.15, 1.14]]) { blip(g, at, 'sine', [[0, 1150 * k], [.05, 1850 * k], [.11, 1500 * k]], [[0, 0], [.012, 1], [.07, .8], [.12, 0]]); blip(g, at, 'sine', [[0, 2300 * k], [.05, 3700 * k], [.11, 3000 * k]], [[0, 0], [.012, .16], [.07, .1], [.12, 0]]); } },
    ribbit(g) { for (const [at, d, k, v] of [[0, .15, 1, .8], [.2, .2, 1.22, 1]]) voiced(g, at, { wave: 'pulse', f0: [[0, 62 * k], [d, 84 * k]], amp: [[0, 0], [.02, v], [d * .75, v], [d, 0]], breath: .05, wobble: 25,
      form: [{ f: [[0, 520 * k], [d, 760 * k]], q: 7, g: 1 }, { f: [[0, 1350 * k], [d, 1950 * k]], q: 8, g: .7 }] }); },
    growl(g) { voiced(g, 0, { wave: 'rumble', f0: [[0, 64], [.35, 92], [1.05, 62]], amp: [[0, 0], [.12, .7], [.4, 1], [.8, .7], [1.1, 0]], rough: { rate: 23, depth: .25 }, breath: .12, wobble: 60, dark: 2600,
      form: [{ f: [[0, 330], [.4, 560], [1.1, 340]], q: 3, g: 1 }, { f: [[0, 850], [.4, 1150], [1.1, 850]], q: 5, g: .5 }] }); },
    purr(g) { for (const [at, d, k] of [[0, .72, 1], [.78, .8, .9]]) voiced(g, at, { wave: 'rumble', f0: [[0, 25 * k], [d, 27 * k]], amp: [[0, 0], [.16, 1], [d * .7, .85], [d, 0]], breath: .5, wobble: 40, dark: 1100, form: [{ f: 260, q: 2, g: .8 }, { f: [[0, 520 * k], [d, 620 * k]], q: 2.5, g: 1 }] }); },
    snore(g) { voiced(g, 0, { wave: 'rumble', f0: [[0, 34], [.85, 44]], amp: [[0, 0], [.25, 1.6], [.75, 2.2], [.9, 0]], breath: .35, wobble: 60, dark: 2600, form: [{ f: [[0, 380], [.85, 620]], q: 4, g: 1 }, { f: [[0, 1000], [.85, 1500]], q: 5, g: .4 }] });
      puff(g, 1.1, 'bandpass', [[0, 1100], [.9, 480]], 1.6, [[0, 0], [.15, .5], [.45, .35], [.95, 0]]); blip(g, 1.12, 'sine', [[0, 980], [.25, 1040], [.85, 560]], [[0, 0], [.2, .07], [.5, .06], [.88, 0]], { vib: { rate: 7, depth: 25 } }); },
    neigh(g) { voiced(g, 0, { f0: [[0, 620], [.14, 1020], [.55, 880], [1.25, 420]], amp: [[0, 0], [.05, .8], [.2, 1], [.8, .75], [1.25, 0]], vib: { rate: 11, env: [[0, 10], [.25, 60], [.7, 170], [1.25, 130]] }, trem: { rate: 11, depth: .4 }, breath: .14, wobble: 40,
      form: [{ f: [[0, 700], [.2, 1150], [1.25, 700]], q: 3, g: 1 }, { f: [[0, 1700], [.2, 2100], [1.25, 1500]], q: 5, g: 1.3 }, { f: 3200, q: 6, g: .4 }] });
      puff(g, 1.28, 'bandpass', [[0, 620], [.3, 420]], 1.2, [[0, 0], [.04, 1.1], [.2, .8], [.34, 0]], { am: { rate: 24, depth: .9 } }); },
    cluck(g) { const S = [[0, .08, 1, 1.15], [.15, .08, .97, 1.15], [.29, .075, 1.02, 1.1], [.42, .33, 1.25, .9]]; for (const [at, d, k, v] of S) voiced(g, at, { f0: [[0, 370 * k], [d * .35, 480 * k], [d, 330 * k]], amp: [[0, 0], [.01, v], [d * .55, v * .75], [d, 0]], breath: .12, wobble: 30,
      form: [{ f: [[0, 520], [d * .35, 1000 * k], [d, 700]], q: 4, g: 1 }, { f: [[0, 1400], [d * .35, 1950], [d, 1600]], q: 7, g: .7 }, { f: 3000, q: 7, g: .2 }] }); },
    hoot(g) { for (const [at, d, k, v] of [[0, .26, 1, .8], [.4, .15, 1, .6], [.6, .52, .97, 1]]) { const a = [[0, 0], [.05, v], [d * .6, v * .8], [d, 0]];
      blip(g, at, 'sine', [[0, 375 * k], [.07, 415 * k], [d, 370 * k]], a, { vib: { rate: 6, depth: 14 } }); blip(g, at, 'sine', [[0, 750 * k], [.07, 830 * k], [d, 740 * k]], scaleF(a, .2)); puff(g, at, 'bandpass', [[0, 500], [d, 480]], 3, scaleF(a, .35)); } },
    honk(g) { for (const [at, d, k] of [[0, .16, 1], [.22, .3, .94]]) voiced(g, at, { f0: [[0, 280 * k], [.03, 330 * k], [d * .8, 322 * k], [d, 270 * k]], chorus: [0, 386], amp: [[0, 0], [.018, 1], [d * .7, .8], [d, 0]], breath: .05, wobble: 8, dark: 4000,
      form: [{ f: [[0, 420], [.04, 640], [d, 480]], q: 3, g: 1 }, { f: [[0, 950], [.04, 1350], [d, 1050]], q: 4, g: .7 }, { f: 2500, q: 6, g: .2 }] }); },
    toot(g) { for (const [at, d] of [[0, .17], [.27, .55]]) { for (const [f, v] of [[440, .8], [554, .65], [659, .55], [880, .14]]) blip(g, at, 'triangle', [[0, f * .93], [.06, f], [d * .85, f], [d, f * .95]], [[0, 0], [.04, v], [d * .75, v * .85], [d, 0]], { vib: { rate: 5.5, depth: 8 } }); puff(g, at, 'bandpass', [[0, 1500], [d, 1300]], 1.2, [[0, 0], [.03, .5], [d * .7, .25], [d, 0]]); } },
    whale(g) { const f = [[0, 210], [.45, 330], [.95, 290], [1.5, 520], [2.1, 390], [2.6, 240]], a = [[0, 0], [.3, .8], [.95, .7], [1.5, 1], [2.1, .7], [2.6, 0]], vib = { rate: 4.6, depth: 45, d1: 70 };
      blip(g, 0, 'sine', f, a, { vib }); blip(g, 0, 'triangle', scaleF(f, 2.003), scaleF(a, .22), { vib }); blip(g, .1, 'sine', scaleF(f, .5), scaleF(a, .4)); },
    giggle(g) { const n = 5 + (rnd() < .5 ? 1 : 0); for (let i = 0; i < n; i++) { const k = [1, 1.1, 1.04, .98, .9, .84][i], v = [.8, 1, .95, .85, .7, .55][i]; voiced(g, i * .135, { f0: [[0, 560 * k], [.03, 620 * k], [.1, 500 * k]], amp: [[0, 0], [.02, v], [.06, v * .7], [.105, 0]], breath: .4, wobble: 35,
      form: [{ f: 520, q: 3, g: 1 }, { f: 2350, q: 6, g: .5 }, { f: 3100, q: 7, g: .2 }] }); } },
    cheer(g) { voiced(g, 0, { f0: [[0, 330], [.3, 440], [.9, 470], [1.5, 340]], chorus: [-480, -190, 0, 230, 520], amp: [[0, 0], [.09, .8], [.4, 1], [1, .8], [1.55, 0]], vib: { rate: 5.5, depth: 20 }, breath: .12, wobble: 45,
      form: [{ f: [[0, 340], [.35, 800], [.9, 640], [1.5, 420]], q: 3, g: 1 }, { f: [[0, 2300], [.35, 1750], [.9, 2100], [1.5, 2300]], q: 5, g: .7 }, { f: 2950, q: 6, g: .25 }] });
      for (let i = 0; i < 15; i++) note(g, 'clap', 69, .15 + i * .085 + rnd() * .05, .12 + .1 * rnd(), { detune: rnd() * 6 - 3 }); },
    bell(g) { const [a, b] = [tones(76, 1)[0], tones(80, 1)[0]]; note(g, 'bell', a, 0, .9); if (b !== a && rnd() < .5) note(g, 'bell', b, .16, .6); },
    sparkle(g) { const T = tones(84, 6); for (let i = 0; i < 7; i++) note(g, 'celesta', T[(i * 2) % 5] + (i > 4 ? 12 : 0), i * .055 + rnd() * .012, .75 - i * .07); },
    twinkle(g) { const T = tones(79, 5), o = pick1([[0, 2, 1, 3], [3, 2, 4, 1], [0, 1, 3, 2]]); o.forEach((k, i) => note(g, 'celesta', T[k], i * .15, .85 - i * .1)); },
    crystal(g) { const T = tones(82, 4); [0, 2, 1, 3].forEach((k, i) => note(g, 'glass', T[k], i * .07, .7 - i * .1)); },
    splash(g) { puff(g, 0, 'bandpass', [[0, 700], [.06, 2600], [.65, 900]], .7, [[0, 0], [.012, 1], [.12, .5], [.35, .16], [.7, 0]]); blip(g, .02, 'sine', [[0, 240], [.1, 620]], decay(.13, .7)); for (let i = 0; i < 5; i++) { const f = 700 + rnd() * 900; blip(g, .16 + i * .075 + rnd() * .04, 'sine', [[0, f], [.05, f * 1.7]], decay(.07, .28)); } },
    bubble(g) { const n = 3 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) { const f = 380 + rnd() * 420 + i * 60; blip(g, i * .085 + rnd() * .03, 'sine', [[0, f], [.09, f * 2]], [[0, 0], [.012, .9 - i * .1], [.06, .5], [.1, 0]]); } },
    whoosh(g) { puff(g, 0, 'bandpass', [[0, 350], [.28, 1700], [.75, 420]], 1.3, [[0, 0], [.26, 1], [.42, .55], [.78, 0]]); puff(g, 0, 'lowpass', [[0, 300], [.3, 900], [.7, 250]], .5, [[0, 0], [.25, .4], [.72, 0]]); },
    drum(g) { for (const [at, v, k] of [[0, 1, 1], [.17, .7, 1.25], [.3, .9, 1]]) { blip(g, at, 'sine', [[0, 260 * k], [.05, 165 * k], [.28, 140 * k]], decay(.3, v, .003)); blip(g, at, 'triangle', [[0, 520 * k], [.12, 400 * k]], decay(.16, v * .6, .003)); puff(g, at, 'bandpass', [[0, 1100], [.05, 600]], 1, decay(.06, v * .4, .002)); } },
    slide(g) { const up = rnd() < .6, f = up ? [[0, 420], [.55, 1250], [.7, 1330]] : [[0, 1300], [.12, 1250], [.7, 430]], a = [[0, 0], [.05, 1], [.55, .8], [.72, 0]]; blip(g, 0, 'sine', f, a, { vib: { rate: 7, depth: 30 } }); blip(g, 0, 'sine', scaleF(f, 2), scaleF(a, .12)); blip(g, 0, 'sine', scaleF(f, 3), scaleF(a, .1)); puff(g, 0, 'bandpass', scaleF(f, 1.5), 2, scaleF(a, .1)); },
    vroom(g) { const f = [[0, 92], [.16, 205], [.32, 120], [.62, 265], [1.02, 300], [1.2, 215], [1.75, 165]], a = [[0, 0], [.06, .7], [.18, .9], [.33, .5], [.7, .9], [1.05, 1], [1.25, .55], [1.8, 0]]; // two revs, then it zooms past
      voiced(g, 0, { f0: f, amp: a, rough: { rate: 31, depth: .3 }, breath: .12, wobble: 25, dark: 3000, form: [{ f: [[0, 380], [.17, 680], [.33, 420], [1.02, 900], [1.25, 620], [1.8, 420]], q: 2.5, g: 1 }, { f: [[0, 1100], [.17, 1600], [.33, 1150], [1.02, 2000], [1.8, 1100]], q: 4, g: .5 }] });
      puff(g, .55, 'bandpass', [[0, 500], [.48, 1600], [1.2, 450]], 1.2, [[0, 0], [.45, .5], [.65, .3], [1.25, 0]]); },
    beep(g) { for (const [at, f, d] of [[0, 784, .13], [.19, 587, .24]]) for (const [k, v] of [[1, 1], [2, .3], [3, .22], [5, .05]]) blip(g, at, 'sine', [[0, f * k * .97], [.02, f * k], [d, f * k * .985]], [[0, 0], [.012, v], [d * .7, v * .8], [d, 0]]); },
    skid(g) { voiced(g, 0, { wave: 'soft', f0: [[0, 760], [.09, 930], [.45, 800], [.75, 590]], amp: [[0, 0], [.05, .9], [.4, 1], [.62, .5], [.8, 0]], trem: { rate: 27, depth: .3 }, breath: .5, wobble: 130, dark: 2600, chorus: [0, 70], form: [{ f: [[0, 850], [.1, 1000], [.8, 680]], q: 2.5, g: 1 }, { f: 1800, q: 4, g: .5 }] }); },
    crate(g) { note(g, 'wood', 52, 0, 1); note(g, 'wood', 59, .012, .9); note(g, 'wood', 66, .03, .7); blip(g, 0, 'sine', [[0, 260], [.12, 120]], decay(.2, .5, .003)); puff(g, 0, 'bandpass', [[0, 1700], [.22, 700]], .8, [[0, 0], [.004, 2], [.06, .9], [.26, 0]]);
      for (let i = 0; i < 9; i++) note(g, i % 3 ? 'wood' : 'marimba', 60 + ((i * 5) % 14) + rnd() * 2, .09 + i * .055 + rnd() * .03, .62 - i * .055, i % 3 ? {} : { len: .2 }); },
    roar(g) { voiced(g, 0, { f0: [[0, 125], [.22, 225], [.65, 205], [1.15, 110]], chorus: [0, -1190, 25], amp: [[0, 0], [.1, .55], [.28, 1], [.75, .8], [1.18, 0]], rough: { rate: 34, depth: .32 }, breath: .22, wobble: 45, dark: 3000,
      form: [{ f: [[0, 360], [.28, 820], [.7, 760], [1.18, 380]], q: 3.5, g: 1 }, { f: [[0, 850], [.28, 1450], [.75, 1300], [1.18, 850]], q: 5, g: .8 }, { f: [[0, 1650], [.3, 2500], [1.18, 1700]], q: 6, g: .3 }] }); },
    rattle(g) { for (let i = 0; i < 5; i++) { const at = i * .19, v = [.8, 1, 1, .9, .65][i]; note(g, 'shaker', 69, at, v * .7); note(g, 'wood', 62 + rnd(), at + .012, v * .75); note(g, 'shaker', 69, at + .075, v * .45, { detune: 2 }); note(g, 'wood', 67 + rnd(), at + .08, v * .5); } },
  };
  const SEND = { hoot: .3, whale: .5, crystal: .35, sparkle: .3, twinkle: .3, bell: .3, toot: .2, cheer: .2, neigh: .18, moo: .15, purr: .03, snore: .05, pop: .06, bubble: .15, roar: .14, vroom: .1, skid: .08, crate: .08 };
  const VARY = { bell: 0, sparkle: 0, twinkle: 0, crystal: 0, toot: .03 };

  const UI = { // puzzle table and big moments
    pick(g) { note(g, 'wood', 81 + rnd() * 2, 0, .8); note(g, 'wood', 88 + rnd() * 2, .035, .45); },
    drop(g) { note(g, 'wood', 73 + rnd() * 2, 0, .9); blip(g, 0, 'sine', [[0, 230], [.09, 130]], decay(.12, .5, .003)); },
    click(g) { note(g, 'wood', 79, 0, .6); note(g, 'marimba', tones(74, 1)[0], .01, .7, { len: .3 }); },
    snap(g, { m, x, lead }) { // x = 0..1 progress
      note(g, 'wood', 84, 0, .55); note(g, 'wood', 77, .03, .5);
      note(g, lead, m, .035, .8); note(g, 'celesta', m, .035, .3);
      const h = harmony(), up = voicing(h.key, h.chord, m + 3, 4);
      if (x > .7) note(g, 'celesta', up[0], .05, .22 + .3 * (x - .7));
      if (x > .85) { note(g, 'celesta', up[1], .11, .34); note(g, 'glock', up[2], .17, .18); }
      if (x > .93) { note(g, 'glock', up[3], .23, .2); note(g, 'bass', nearTone(h.key, h.chord, 48), .035, .4); }
    },
    hint(g) { const T = tones(76, 5); note(g, 'celesta', T[0], 0, .7); note(g, 'celesta', T[2], .16, .8); note(g, 'celesta', T[3], .34, .3); note(g, 'celesta', T[4], .4, .2); },
    shatter(g) { // a wooden crack, then the pieces tumble down the scale and settle
      const W = world(); note(g, 'wood', 66, 0, .9); note(g, 'wood', 73, .02, .7); puff(g, 0, 'bandpass', [[0, 900], [.25, 2200], [.5, 700]], 1, [[0, 0], [.03, .35], [.2, .2], [.5, 0]]);
      const N = 26; for (let i = 0; i < N; i++) { const x = i / N, at = .05 + 1.35 * x ** 1.25 + rnd() * .03, m = degree(W.key + 24, MAJOR, Math.round(9 - 13 * x + (i % 3) * 2)), v = .55 * (1 - x * .55);
        note(g, i % 3 === 0 ? 'glass' : i % 3 === 1 ? 'marimba' : 'wood', m, at, i % 3 === 0 ? v * .5 : v, i % 3 === 0 ? { len: .5 } : {}); }
      for (let i = 0; i < 4; i++) note(g, 'wood', 70 + rnd() * 8, 1.5 + i * .11 + rnd() * .04, .3 - i * .05);
    },
    solved(g) { // ta ta-ta taa  ta taaaa
      const k = world().key, K = k > 60 ? k - 12 : k, brass = (at, d, ms, v) => { for (const m of ms) { voiced(g, at, { f0: [[0, mtof(m) * .985], [.04, mtof(m)], [d, mtof(m)]], wave: 'glot', amp: [[0, 0], [.03, v], [.1, v * .75], [d * .75, v * .65], [d, 0]], breath: 0, wobble: 5, form: [{ f: [[0, 500], [.06, 1100], [d, 800]], q: .7, g: 1 }], dark: 3400 }); note(g, 'celesta', m + 12, at, v * .5); } };
      brass(0, .16, [K + 7, K + 12], .3); brass(.2, .11, [K + 7, K + 12], .24); brass(.33, .11, [K + 9, K + 14], .26); brass(.46, .34, [K + 12, K + 16], .32); brass(.86, .18, [K + 11, K + 14], .28); brass(1.08, 1.35, [K + 12, K + 16, K + 19], .3);
      for (const [at, m] of [[0, 0], [.46, 5], [.86, 7], [1.08, 0]]) note(g, 'bass', nearLow(K + m), at, .7);
      [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => note(g, 'glock', K + 24 + s, 1.12 + i * .07, .3)); padNote(g, 'strings', K + 12, 1.05, 1, .3, { atk: .1, rel: .6 }); padNote(g, 'strings', K + 19, 1.05, 1, .25, { atk: .1, rel: .6 });
      puff(g, 1.02, 'highpass', [[0, 4000], [1.2, 6000]], .5, [[0, 0], [.04, .1], [.3, .05], [1.2, 0]]);
    },
    reveal(g) { // the picture opens: rising air, harp run, choir
      const W = world(), K = W.key > 60 ? W.key - 12 : W.key;
      puff(g, 0, 'bandpass', [[0, 260], [1.9, 2400], [3.6, 500]], .9, [[0, 0], [1.6, .55], [2.1, .5], [3.7, 0]]); puff(g, .3, 'bandpass', [[0, 1500], [1.7, 5200], [2.8, 2500]], 2, [[0, 0], [1.5, .14], [2.8, 0]]);
      for (let i = 0; i < 22; i++) { const d = [0, 1, 2, 4, 5][i % 5] + 7 * Math.floor(i / 5); note(g, i > 14 ? 'celesta' : 'harp', degree(K, MAJOR, d), .15 + 1.75 * (i / 22) ** .8, .28 + .012 * i); }
      for (const [s, v] of [[0, .3], [7, .3], [12, .3], [16, .26], [19, .2]]) { padNote(g, 'choir', K + s, .3, 2.6, v, { atk: 1.7, rel: 1.6 }); padNote(g, 'strings', K + s, .9, 2, v * .5, { atk: 1.2, rel: 1.6 }); }
      note(g, 'bass', nearLow(K), 1.95, .7); for (let i = 0; i < 8; i++) note(g, 'glock', degree(K + 24, MAJOR, [0, 4, 2, 7, 4, 9, 7, 11][i]), 2 + i * .13, .22 - i * .018);
    },
    wipe(g) { puff(g, 0, 'lowpass', [[0, 260], [.55, 1500], [1.5, 240]], .4, [[0, 0], [.5, .8], [.85, .5], [1.55, 0]]); puff(g, .1, 'bandpass', [[0, 600], [.5, 1300], [1.3, 450]], .8, [[0, 0], [.45, .35], [1.4, 0]]);
      for (let i = 0; i < 6; i++) { const f = 210 + rnd() * 120; blip(g, .08 + i * .13, 'sine', [[0, f], [.1, f * 1.5]], [[0, 0], [.04, .22], [.13, 0]]); } },
    finale(g) { // IV V vi - V I, bells, soft fireworks, cheering
      const W = world(), K = W.key > 60 ? W.key - 12 : W.key, seq = [['IV', 0, .72], ['V', .72, .72], ['vi', 1.44, .72], ['V', 2.16, .72], ['I', 2.88, 3]], top = [[0, 9], [.36, 12], [.72, 11], [1.08, 14], [1.44, 12], [1.8, 16], [2.16, 14], [2.52, 19], [2.88, 24]];
      for (const [n, at, d] of seq) { const v = voicing(K, CH[n], K, 4); v.forEach((m) => { padNote(g, 'strings', m, at, d, .3, { atk: .12, rel: d > 1 ? 1.4 : .25 }); if (d > 1) padNote(g, 'choir', m + 12, at, d, .22, { atk: .3, rel: 1.4 }); }); note(g, 'bass', nearLow(K + CH[n][0]), at, .8); for (let i = 0; i < 3; i++) note(g, 'harp', v[i] + 12, at + i * .24, .35); }
      for (const [at, s] of top) { note(g, 'glock', K + 12 + s, at, .4); note(g, 'bell', K + s, at, .3); }
      for (let i = 0; i < 16; i++) note(g, 'celesta', degree(K + 24, MAJOR, [0, 2, 4, 7][i % 4] + 7 * (Math.floor(i / 4) % 2)), 3.1 + i * .11, .34 - i * .012);
      for (const at of [3, 3.7, 4.3, 5]) { blip(g, at, 'sine', [[0, 240], [.25, 110]], decay(.3, .35)); puff(g, at + .03, 'bandpass', [[0, 2600], [.9, 1100]], .8, [[0, 0], [.03, .2], [.3, .08], [.95, 0]]); }
    },
  };
  const nearLow = (m) => { while (m > 52) m -= 12; while (m < 40) m += 12; return m; };

  function awake() {
    if (!ctx || muted || hidden) return false;
    return offline() || ctx.state === 'running' || performance.now() - lastWake < 600;
  }
  function fire(kind, table, name, { pan = 0, volume = 1, send, data, gap = .045, force } = {}) {
    if (!awake()) return;
    const now = ctx.currentTime, id = kind + name;
    if (!force && ((lastPlayed.has(id) && now - lastPlayed.get(id) < gap) || voices > 14)) return;
    lastPlayed.set(id, now);
    pan = Number.isFinite(+pan) ? +pan : 0; volume = Number.isFinite(+volume) ? clamp(+volume, 0, 2) : 1; if (!volume) return;
    const g = group(now + .008, M.fx, { pan, vol: volume * (opts.raw ? .25 : TRIM[name] ?? .25), send: send ?? SEND[name] ?? .1 });
    g.v = vary(VARY[name] ?? .055); voices++; g.done = () => { voices--; };
    table[name](g, data ?? {});
  }
  const duck = (depth, hold) => { if (!awake()) return; const p = M.duck.gain, t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(depth, t, .08); p.setTargetAtTime(1, t + hold, .7); };

  // ------------------------------------------------------------------------------------------------- music
  function makeSong(id, mode) {
    const W = WORLDS[id], c = ctx, out = c.createGain(), nodes = [out]; out.gain.value = 0; out.connect(M.music);
    const spb = 60 / W.bpm[mode], S = { id, mode, W, out, nodes, spb, bar: 0, next: c.currentTime + (offline() ? .05 : .15), chords: [], queue: [], rnd: makeRng((rnd() * 2 ** 31) | 0), phrase: null, prevM: 0, stopped: false };
    const level = (opts.raw ? 1 : MIX[id][mode]) * .5;
    const bus = (pan, send, vol = 1, lp = 0) => {
      const g = c.createGain(); g.gain.value = vol * level; let tail = g; nodes.push(g);
      if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = .5; tail.connect(f); tail = f; nodes.push(f); g.filter = f; }
      if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; tail.connect(p); tail = p; nodes.push(p); }
      tail.connect(out); if (send) { const s = c.createGain(); s.gain.value = send; tail.connect(s); s.connect(S.wet); nodes.push(s); } return g;
    };
    S.wet = c.createGain(); S.wet.gain.value = 0; S.wet.connect(M.wet); nodes.push(S.wet);
    const P = mode === 'puzzle';
    S.bus = { lead: bus(.12, .45, 1, P ? 3200 : 0), chord: bus(-.22, .3, 1, P ? 2600 : 0), arp: bus(.28, .4, 1, P ? 3000 : 0), bass: bus(0, .08), pad: bus(0, .4, 1, id === 'reef' ? 900 : P ? 1300 : 3800), perc: bus(-.1, .2), far: bus(-.45, .7), far2: bus(.5, .7) };
    if (id === 'reef') { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = .23; g.gain.value = P ? 380 : 620; l.connect(g); g.connect(S.bus.pad.filter.frequency); l.start(); S.lfo = l; nodes.push(l, g); }
    for (const p of [out.gain, S.wet.gain]) { p.setValueAtTime(0, c.currentTime); p.setTargetAtTime(1, c.currentTime + .05, .65); }
    return S;
  }
  function endSong(S, tc = .55) {
    if (S.stopped) return; S.stopped = true; S.queue.length = 0; const t = ctx.currentTime;
    for (const p of [S.out.gain, S.wet.gain]) { p.cancelScheduledValues(t); p.setTargetAtTime(0, t, tc); }
    S.killAt = t + tc * 7; dying.add(S);
  }
  function killSong(S) { dying.delete(S); try { S.lfo?.stop(); } catch { /* not started */ } for (const n of S.nodes) n.disconnect(); }

  /** Plays one note of the song. what: sample instrument, 'warm|strings|choir' pad, 'whistle' or an ambience. */
  function play(S, what, bus, t, midi, vel, len) {
    opts.onNote?.({ inst: what, t, midi, vel, world: S.id, mode: S.mode });
    const g = group(t, S.bus[bus], { send: 0 });
    if (PAD[what]) padNote(g, what, midi, 0, len, vel, S.mode === 'puzzle' ? { atk: 1.6, rel: 2.4 } : { atk: Math.min(.9, len * .4), rel: 1 });
    else if (what === 'whistle') {
      const f = mtof(midi), from = S.prevM && Math.abs(S.prevM - midi) < 8 ? mtof(S.prevM) : f * .94, a = [[0, 0], [.05, vel], [len * .7, vel * .8], [len, 0]]; S.prevM = midi;
      blip(g, 0, 'sine', [[0, from], [.06, f], [len, f]], a, { vib: { rate: 5.4, d0: 0, depth: 16, d1: 24 } }); blip(g, 0, 'sine', [[0, from * 2], [.06, f * 2], [len, f * 2]], scaleF(a, .06)); puff(g, 0, 'bandpass', [[0, f], [len, f]], 7, scaleF(a, .22));
    } else if (what === 'bird') { const n = 2 + Math.floor(S.rnd() * 4), f = 2300 + S.rnd() * 1300, up = S.rnd() < .5; for (let i = 0; i < n; i++) blip(g, i * .13, 'sine', up ? [[0, f], [.08, f * 1.25]] : [[0, f * 1.2], [.03, f * 1.3], [.09, f]], [[0, 0], [.015, vel], [.06, vel * .6], [.095, 0]]); }
    else if (what === 'cricket') { const f = 3900 + S.rnd() * 500, n = 2 + Math.floor(S.rnd() * 3); for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) blip(g, k * .42 + i * .045, 'sine', [[0, f], [.035, f * .985]], [[0, 0], [.012, vel], [.036, 0]]); }
    else if (what === 'bubbles') { const n = 2 + Math.floor(S.rnd() * 4); for (let i = 0; i < n; i++) { const f = 330 + S.rnd() * 500; blip(g, i * .11 + S.rnd() * .05, 'sine', [[0, f], [.1, f * 1.9]], [[0, 0], [.015, vel], [.07, vel * .5], [.11, 0]]); } }
    else if (what === 'wind') puff(g, 0, 'bandpass', [[0, 340], [len * .45, 620 + S.rnd() * 300], [len, 320]], 1.4, [[0, 0], [len * .45, vel], [len, 0]]);
    else if (what === 'synth') { // toy synth lead with a little glide
      const f = mtof(midi), from = S.prevM && Math.abs(S.prevM - midi) < 6 ? mtof(S.prevM) : f * .97, a = g.gain(0), lp = g.filt('lowpass', 900, 2, a), d = len; S.prevM = midi;
      g.env(lp.frequency, 0, [[0, f * 1.5], [.04, f * 4.5], [d, f * 2]], true); g.env(a.gain, 0, [[0, 0], [.012, vel], [d * .7, vel * .7], [d, 0]]);
      for (const dt of [1, 1.006]) blip(g, 0, 'glot', [[0, from * dt], [.035, f * dt], [d, f * dt]], [[0, .5], [d, .5]], { to: lp, vib: { rate: 5.6, d0: 0, depth: 6, d1: 16 } });
    } else if (what === 'slidew') { const f = mtof(midi), k = S.rnd() < .6 ? 2 : .5, F = k > 1 ? [[0, f], [len * .8, f * k], [len, f * k * 1.05]] : [[0, f * 2], [len * .15, f * 2], [len, f]]; blip(g, 0, 'sine', F, [[0, 0], [.04, vel], [len * .8, vel * .8], [len, 0]], { vib: { rate: 7, depth: 25 } }); blip(g, 0, 'sine', scaleF(F, 2), [[0, 0], [.04, vel * .1], [len, 0]]); }
    else if (what === 'thump') blip(g, 0, 'sine', [[0, 150], [.09, 78], [.2, 70]], decay(.22, vel, .004));
    else note(g, what, midi, 0, vel, { len: len ?? 0, detune: ['shaker', 'brush', 'sleigh', 'hat', 'snare'].includes(what) ? S.rnd() * 1.2 - .6 : 0 });
  }

  function planPhrase(S) {
    const { W, mode } = S, r = S.rnd, i = (S.phraseNo = (S.phraseNo ?? -1) + 1), P = { i, roll: r() };
    const phraseLen = W.beats * 4 * S.spb, wowAt = Math.max(2, Math.round(19 / phraseLen));
    if (mode === 'flight') {
      P.wow = i % (wowAt + 2) === wowAt; P.after = i % (wowAt + 2) === wowAt + 1; P.level = P.wow ? 3 : P.after ? 2 : Math.min(2, i % (wowAt + 2)); // 0 opening, 1 moving, 2 full, 3 wide open
      P.prog = P.wow ? W.wow[i > wowAt ? Math.floor(r() * 2) : 0] : i < 2 ? W.prog[i] : pickNew(S, r);
      P.motif = i < 2 ? 0 : P.wow ? 1 : Math.floor(r() * 3); P.sing = true;
    } else {
      P.prog = i === 0 ? W.prog[0] : pickNew(S, r);
      const prev = S.lastRole; P.role = i === 0 ? 'echo' : prev === 'sing' ? (r() < .55 ? 'rest' : 'echo') : prev === 'rest' ? (r() < .7 ? 'sing' : 'echo') : (r() < .55 ? 'sing' : 'rest'); S.lastRole = P.role;
      P.motif = Math.floor(r() * 3); P.sing = P.role === 'sing'; P.level = 0; P.pad = P.role === 'rest' ? r() < .5 || S.id === 'jungle' : r() < .75;
    }
    P.inv = i > 1 && r() < .22; P.lift = pickOf(r, [0, 0, 2, -2, 3]); P.shape = pickOf(r, [[0, 1, 2, 0], [0, 2, 3, 1], [2, 1, 0, 0], [0, -1, 2, 0]]); P.arp = Math.floor(r() * 4); P.orn = r();
    if (W.songs) { // a nursery tune now and then
      const T = W.songs; P.song = mode === 'flight' ? (i === 0 ? T[0] : i === 1 ? T[2] : P.wow ? T[3] : P.after ? T[1] : r() < .6 ? pickOf(r, T) : null) : P.sing && r() < .45 ? pickOf(r, T) : null;
      if (P.song) P.prog = P.song.prog;
    }
    S.phrase = P;
  }
  const pickOf = (r, a) => a[Math.floor(r() * a.length)];
  function pickNew(S, r) { let k; do k = Math.floor(r() * S.W.prog.length); while (k === S.lastProg); S.lastProg = k; return S.W.prog[k]; }

  /** The melody of one bar: a motif placed on the chord, answered by a long note in the last bar. */
  function melody(S, b, h, centre) {
    const P = S.phrase, W = S.W;
    if (P.song) { const base = W.key + 12 * Math.round((centre - 4 - W.key) / 12); return P.song.bars[b].map(([at, d, l]) => [at, degree(base, MAJOR, d), l]); }
    const d0 = nearDegree(W.key, h.sc, nearTone(W.key, h.chord, centre + P.lift + P.shape[b] * 2)), out = [];
    if (b === 3) { // cadence
      const a = degree(W.key, h.sc, d0 + 1), z = nearTone(W.key, h.chord, degree(W.key, h.sc, d0));
      if (P.orn < .6) out.push([0, a, 1], [1, z, W.beats - 1.2]); else out.push([0, z, W.beats - .3]); return out;
    }
    let mot = W.motifs[b === 2 ? (P.motif + (P.orn < .5 ? 1 : 0)) % 3 : P.motif];
    if (b === 1 && P.orn > .7) mot = mot.slice(0, -1);
    mot.forEach(([at, s, l], i) => {
      let m = degree(W.key, h.sc, d0 + (P.inv ? -s : s) - (P.inv ? 0 : 1)); if (i === 0 || l >= 1) m = nearTone(W.key, h.chord, m); while (m > centre + 14) m -= 12;
      if (out.length && l >= 1 && l < 2 && S.mode === 'flight' && (S.split * 7 + i * .37) % 1 < .16) { out.push([at, m, l / 2], [at + l / 2, degree(W.key, h.sc, nearDegree(W.key, h.sc, m) + 1), l / 2]); } else out.push([at, m, l]);
    });
    return out;
  }

  function composeBar(S) {
    const b = S.bar % 4; if (b === 0) planPhrase(S); S.split = S.rnd();
    const { W, spb, phrase: P, rnd: r } = S, t0 = S.next, [name, name2] = P.prog[b].split('/'), h = { chord: CH[name], sc: scaleOf(name) }, key = W.key, dur = W.beats * spb;
    S.chords.push({ t: t0, name }); if (name2) S.chords.push({ t: t0 + dur / 2, name: name2 }); while (S.chords.length > 6) S.chords.shift();
    const flight = S.mode === 'flight', hum = flight ? .006 : .02;
    const q = (what, bus, beat, midi, vel, len) => { const sw = W.swing && beat % 1 > .4 && beat % 1 < .6 ? W.swing : 0; S.queue.push({ t: t0 + (beat + sw) * spb + r() * hum, f: (t) => play(S, what, bus, t, midi, vel * (.88 + r() * .24), len) }); };
    const chordAt = (lo, n) => voicing(key, h.chord, lo, n), late = CH[name2 ?? name], lateAt = (lo, n) => voicing(key, late, lo, n), root = nearLow(key + h.chord[0]), fifth = nearLow(key + h.chord[2]);
    const sing = (inst, bus, centre, vel, o = {}) => { for (const [at, m, l] of melody(S, b, h, centre)) { q(inst, bus, at, m, vel, o.long ? Math.max(.25, l * spb * .95) : o.len); if (o.dbl) q(o.dbl, bus, at, m + 12, vel * .4, 0); } };
    const padChord = (kind, lo, n, vel) => { for (const m of chordAt(lo, n)) q(kind, 'pad', 0, m, vel, dur); };
    const chance = (p) => r() < p, L = P.level;

    if (!flight) { // ------------------------------------------------ puzzle: a few notes, much air
      if (P.pad) padChord(S.id === 'sky' ? 'strings' : 'warm', S.id === 'reef' ? 53 : 52, 3, S.id === 'sky' ? .13 : .2);
      const I = W.lead, rest = P.role === 'rest', V = chordAt(S.id === 'peaks' ? 64 : 57, 5), centre = { meadow: 72, forest: 74, reef: 69, peaks: 81, sky: 72, town: 77, race: 71, jungle: 73 }[S.id];
      const soft = { glock: 'harp', toy: 'uke', kalimba: 'marimba' }[I] ?? I; // glockenspiel only sings, the harp accompanies
      if (!rest) { q(soft, 'chord', 0, V[0], .34); const pat = [[1, 2], [2, 1], [2, 3], [1.5, 2]][P.arp]; if (chance(.8)) q(soft, 'chord', pat[0], V[pat[1]], .24); if (W.beats === 4 && chance(.4)) q(soft, 'chord', 3, V[2], .2); }
      else if (b % 2 === 0 && (!P.pad || chance(.4))) { q(soft, 'chord', 0, V[0], .24); q(soft, 'chord', .5, V[2], .18); }
      if (P.sing) { const tune = melody(S, b, h, centre), keep = b === 3 || P.song ? 1 : .72; for (const [at, m] of tune) if (at === 0 || chance(keep)) q(S.id === 'meadow' && P.orn > .5 ? 'celesta' : I, 'lead', at, m, I === 'glock' ? .16 : .3); }
      else if (P.role === 'echo' && (b === 1 || b === 3)) { const T = chordAt(centre - 2, 4); q(I === 'uke' ? 'celesta' : I, 'lead', b === 1 ? 1 : 0, T[P.arp % 3], I === 'glock' ? .14 : .22); if (chance(.6)) q(I === 'uke' ? 'celesta' : I, 'lead', b === 1 ? 2 : 1, T[(P.arp + 1) % 3], I === 'glock' ? .12 : .17); }
      if (S.id === 'meadow' && chance(.14)) q('bird', chance(.5) ? 'far' : 'far2', r() * 3, 0, .025);
      if (S.id === 'forest' && chance(.4)) q('cricket', chance(.5) ? 'far' : 'far2', r() * 2, 0, .018);
      if (S.id === 'reef' && chance(.28)) q('bubbles', chance(.5) ? 'far' : 'far2', r() * 3, 0, .07);
      if (S.id === 'peaks') { if (b === 0 && chance(.45)) q('wind', 'far', 0, 0, .07, dur * 2); if (!rest && b === 0) q('sleigh', 'perc', 0, 69, .03); }
      if (S.id === 'town') { if (chance(.1)) q('bird', chance(.5) ? 'far' : 'far2', r() * 3, 0, .02); if (P.song && b % 2 === 0) q('clap', 'perc', 3, 69, .03); }
      if (S.id === 'race' && b === 0) { if (chance(.35)) q('wind', chance(.5) ? 'far' : 'far2', 0, 0, .06, 3); if (!rest) q('mute', 'arp', 2.5, V[2], .14); }
      if (S.id === 'jungle') { if (chance(.16)) q('bird', chance(.5) ? 'far' : 'far2', r() * 3, 0, .022); if (!rest && b % 2 === 0) { q('bongo', 'perc', 3, 65, .12); q('bongo', 'perc', 3.5, 58, .1); } }
      if (S.id === 'sky' && b === 0 && chance(.5)) q('wind', 'far2', 0, 0, .07, dur * 2.5);
      return;
    }
    // -------------------------------------------------------------------- flight
    if (S.id === 'meadow') {
      const V = chordAt(60, 4), strum = L ? [[0, 1, .3], [1, 1, .2], [1.5, 0, .16], [2.5, 0, .2], [3, 1, .22], [3.5, 0, .16]] : [[0, 1, .28], [1.5, 0, .14], [2, 1, .2], [3, 1, .16]];
      for (const [at, down, v] of strum) V.forEach((m, i) => q('uke', 'chord', at + (down ? i : 3 - i) * .022, m, v));
      q('bass', 'bass', 0, root, .5); if (L) { q('bass', 'bass', 2, fifth, .38); if (b === 3) q('bass', 'bass', 3, root + 2, .28); }
      if (!(P.i === 0 && b < 1)) sing('whistle', 'lead', P.wow ? 81 : 76, P.wow ? .2 : .17, { long: true, dbl: P.wow ? 'glock' : null });
      if (L) for (let i = 0; i < 8; i++) q('shaker', 'perc', i / 2, 69, i % 2 ? .10 : .05); if (L > 1) { q('thump', 'bass', 0, 0, .35); q('thump', 'bass', 2, 0, .3); q('clap', 'perc', 1, 69, .05); q('clap', 'perc', 3, 69, .05); }
      if (L !== 1) padChord(P.wow ? 'strings' : 'warm', 55, 3, P.wow ? .24 : .14);
      if (L > 1) { const A = chordAt(72, 4); [0, 1, 2, 3, 2, 1].forEach((k, i) => q('celesta', 'arp', 1 + i * .5, A[k], .14)); } if (chance(.35)) q('bird', chance(.5) ? 'far' : 'far2', r() * 3, 0, .05);
    } else if (S.id === 'forest') {
      const A = chordAt(67, 5), pat = [[0, 2, 1, 3, 2, 4], [0, 1, 2, 3, 2, 1], [4, 2, 3, 1, 2, 0], [0, 2, 4, 3, 2, 1]][P.arp]; pat.forEach((k, i) => { if (L || i % 2 === 0) q('celesta', 'arp', i * .5, A[k], i ? .15 : .2); });
      padChord(L > 1 ? 'strings' : 'warm', 50, 4, L > 1 ? .2 : .24); q('bass', 'bass', 0, root, .5); if (L) { q('harp', 'chord', 1, chordAt(57, 3)[1], .22); q('harp', 'chord', 2, chordAt(57, 3)[2], .22); }
      if (!(P.i === 0 && b < 1)) { sing('celesta', 'lead', P.wow ? 86 : 79, .34, { dbl: null }); if (L > 1) sing('strings', 'pad', 67, .16, { long: true }); }
      if (P.wow) padChord('choir', 60, 4, .3); if (L > 1) q('thump', 'bass', 0, 0, .3); if (L) { q('brush', 'perc', 1, 69, .06); q('brush', 'perc', 2, 69, .05); } if (chance(.45)) q('cricket', chance(.5) ? 'far' : 'far2', r() * 2, 0, .035);
    } else if (S.id === 'reef') {
      const V = chordAt(57, 5), pat = [[0, 2, 1, 3, 2, 1, 3, 4], [0, 1, 2, 3, 4, 3, 2, 1], [0, 3, 2, 4, 1, 3, 2, 3], [2, 1, 3, 0, 2, 4, 3, 1]][P.arp]; pat.forEach((k, i) => { if (L || ![1, 4, 7].includes(i)) q('marimba', 'arp', i * .5, V[k], [0, 3, 6].includes(i) ? .34 : .2); });
      padChord('strings', 53, 4, P.wow ? .4 : .32); q('bass', 'bass', 0, root, .5); if (L) { q('bass', 'bass', 1.5, root, .32); q('bass', 'bass', 3, fifth, .36); }
      if (!(P.i === 0 && b < 1)) sing('celesta', 'lead', P.wow ? 81 : 74, .36, { dbl: P.wow ? 'glock' : null }); if (P.wow) padChord('choir', 62, 3, .3);
      if (L) { for (const at of [.5, 1.5, 2.5, 3.5]) q('shaker', 'perc', at, 69, .08); } if (L > 1) { q('thump', 'bass', 0, 0, .32); q('thump', 'bass', 1.5, 0, .2); q('thump', 'bass', 3, 0, .24); } if (chance(.5)) q('bubbles', chance(.5) ? 'far' : 'far2', r() * 3, 0, .12);
    } else if (S.id === 'peaks') {
      for (let i = 0; i < 8; i++) if (L || i % 2 === 0) q('sleigh', 'perc', i / 2, 69, i % 4 === 0 ? .15 : i % 2 ? .06 : .1); const V = chordAt(61, 4);
      q('bass', 'bass', 0, root, .5); q('bass', 'bass', 2, fifth, .42); for (const at of [1, 3]) V.slice(0, 3).forEach((m) => q('uke', 'chord', at, m, .17)); if (L) for (const at of [1.5, 3.5]) V.slice(1, 3).forEach((m) => q('uke', 'chord', at, m, .1));
      if (!(P.i === 0 && b < 1)) sing('glock', 'lead', P.wow ? 88 : 81, .26, { dbl: null }); if (L > 1) sing('strings', 'pad', 69, .15, { long: true });
      if (L) padChord('strings', 57, 3, P.wow ? .24 : .13); if (P.wow) padChord('choir', 64, 3, .28); if (L > 1) { for (const at of [0, 2]) q('thump', 'bass', at, 0, .36); const A = chordAt(76, 4); [0, 1, 2, 3].forEach((k, i) => q('celesta', 'arp', 2 + i * .5, A[k], .14)); }
    } else if (S.id === 'town') {
      const V = chordAt(60, 3), X = lateAt(60, 3), root2 = name2 ? nearLow(key + late[0]) : fifth;
      q('bass', 'bass', 0, root, .5); q('bass', 'bass', 2, root2, .45); for (const [at, C] of [[1, V], [3, X]]) C.forEach((m, i) => q('uke', 'chord', at + i * .02, m, .26)); if (L > 1) for (const [at, C] of [[1.5, V], [3.5, X]]) C.forEach((m) => q('uke', 'chord', at, m, .13));
      const lead = P.wow ? 'xylo' : P.i % 2 ? 'xylo' : 'toy'; sing(lead, 'lead', 80, .4, { dbl: P.wow ? 'glock' : null }); if (P.wow) { sing('toy', 'lead', 80, .24); padChord('choir', 60, 3, .24); }
      if (L) { q('clap', 'perc', 1, 69, .14); q('clap', 'perc', 3, 69, .14); if (b === 3) q('clap', 'perc', 3.5, 69, .12); } if (L > 1) { q('thump', 'bass', 0, 0, .34); q('thump', 'bass', 2, 0, .3); for (const at of [.5, 1.5, 2.5, 3.5]) q('shaker', 'perc', at, 69, .07); }
      if (L !== 1 && !name2) padChord(P.wow ? 'strings' : 'warm', 55, 3, .13); if (L > 1) { const A = chordAt(77, 3), B = lateAt(77, 3); [[.5, A[1]], [1.5, A[2]], [2.5, B[1]], [3.5, B[2]]].forEach(([at, m]) => q('toy', 'arp', at, m, .11)); }
    } else if (S.id === 'race') {
      const V = chordAt(59, 3), oct = root + 12, line = [[[0, root, .5], [.75, root, .34], [1.5, oct, .36], [2, root, .42], [2.75, fifth, .34], [3.5, oct, .3]], [[0, root, .5], [.5, oct, .28], [1.25, root, .34], [2, fifth, .42], [2.75, oct, .32], [3.25, fifth, .3], [3.5, root, .32]]][P.arp % 2];
      for (const [at, m, v] of line) q('funk', 'bass', at, m, v); const G = L ? [.5, .75, 1.5, 2.25, 2.5, 3.25, 3.75] : [.5, 1.5, 2.5, 3.5]; for (const at of G) V.forEach((m) => q('mute', 'chord', at, m, at % 1 === .5 ? .24 : .16));
      for (let i = 0; i < 8; i++) q('hat', 'perc', i / 2, 69, i % 2 ? .1 : .06); q('thump', 'bass', 0, 0, .42); if (L) { q('thump', 'bass', 2, 0, .38); q('thump', 'bass', 2.75, 0, .24); q('snare', 'perc', 1, 69, .15); q('snare', 'perc', 3, 69, .15); if (b === 3) { q('snare', 'perc', 3.5, 69, .08); q('snare', 'perc', 3.75, 69, .11); } }
      if (!(P.i === 0 && b < 1)) sing('synth', 'lead', P.wow ? 80 : 74, P.wow ? .3 : .27, { long: true, dbl: P.wow ? 'glock' : null }); if (L !== 1) for (const at of [0, 1.5]) chordAt(62, 4).forEach((m) => q('epiano', 'arp', at, m, .13));
      if (L > 1) padChord('strings', 56, 3, P.wow ? .26 : .14); if (P.wow) padChord('choir', 64, 3, .28); if (b === 0 && P.i % 2 === 0) q('wind', P.i % 4 ? 'far' : 'far2', 0, 0, .12, dur * .9);
    } else if (S.id === 'jungle') {
      const V = chordAt(58, 5), pat = [[0, 2, 4, 1, 3, 2], [0, 1, 3, 2, 4, 2], [2, 0, 3, 1, 4, 3], [0, 3, 1, 4, 2, 1]][P.arp]; [0, .5, 1.5, 2, 3, 3.5].forEach((at, i) => { if (L || i % 2 === 0) q('marimba', 'arp', at, V[pat[i]], i % 3 ? .2 : .3); });
      q('bass', 'bass', 0, root, .5); q('bass', 'bass', 1.5, fifth, .36); q('bass', 'bass', 2.5, root + 12, .34); if (L) q('bass', 'bass', 3.5, fifth, .3);
      for (const [at, m, v] of L ? [[0, 58, .4], [.75, 65, .24], [1, 65, .3], [1.5, 65, .2], [2, 58, .36], [2.5, 65, .26], [3, 65, .32], [3.25, 65, .16], [3.5, 58, .28]] : [[0, 58, .34], [1, 65, .24], [2.5, 65, .2], [3, 58, .26]]) q('bongo', 'perc', at, m, v);
      if (L) for (let i = 0; i < 8; i++) q('shaker', 'perc', i / 2, 69, i % 2 ? .12 : .06); if (L > 1) { q('thump', 'bass', 0, 0, .36); q('thump', 'bass', 2, 0, .3); }
      if (!(P.i === 0 && b < 1)) { sing('kalimba', 'lead', P.wow ? 80 : 75, .4, { dbl: 'xylo' }); if (P.wow) sing('whistle', 'lead', 80, .12, { long: true }); } if (P.wow) { padChord('strings', 55, 3, .24); padChord('choir', 62, 3, .28); } else if (L !== 1) padChord('warm', 53, 3, .15);
      if (b === 3 && (P.i === 0 || chance(.55))) q('slidew', 'far2', 2, 70, .09, spb * 1.5); if (chance(.25)) q('bird', chance(.5) ? 'far' : 'far2', r() * 3, 0, .045);
    } else {
      const A = chordAt(51, 9), up = [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5], n = L ? 12 : 6; for (let i = 0; i < n; i++) q('harp', 'arp', i * 3 / n, A[(P.arp % 2 ? up : [0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7])[L ? i : i * 2]], .2 - .004 * i);
      padChord('strings', 55, 4, P.wow ? .36 : .26); q('bass', 'bass', 0, root, .46); if (L) q('bass', 'bass', 2, fifth, .26);
      if (!(P.i === 0 && b < 1)) { sing('strings', 'lead', P.wow ? 82 : 75, .5, { long: true }); if (L) sing('celesta', 'lead', P.wow ? 82 : 75, .18); } if (P.wow) { padChord('choir', 63, 4, .34); } if (L > 1) { q('thump', 'bass', 0, 0, .3); q('brush', 'perc', 2, 69, .05); }
      if (b === 0 && chance(.6)) q('wind', 'far', 0, 0, .1, dur * 2);
    }
    if (flight && P.wow && b === 0) for (let i = 0; i < 9; i++) q('harp', 'arp', i * .11, degree(key, h.sc, i), .16); // a run into the big moment
  }

  function pump(until) {
    if (!ctx) return; const now = ctx.currentTime; if (M.todo?.length) sample(...M.todo.shift());
    for (const S of [...dying]) if (now > S.killAt) killSong(S);
    const S = song; if (!S) return; const T = until ?? now + .5;
    if (!offline() && S.next < now - .05) S.next = now + .05; // the page was blocked for long: go on from here, never pile up
    while (S.next < T) { composeBar(S); S.next += S.W.beats * S.spb; S.bar++; S.queue.sort((a, b) => a.t - b.t); }
    while (S.queue.length && S.queue[0].t < T) { const e = S.queue.shift(); if (offline() || e.t > now - .06) e.f(Math.max(e.t, now + .001)); }
  }

  // ------------------------------------------------------------------------------------------------- life cycle
  function applyMusic() {
    if (!ctx) return; const w = wanted;
    if (song && w && song.id === w.id && song.mode === w.mode) return;
    if (song) { endSong(song); song = null; }
    if (w) { lastWorld = w.id; if (M.todo && WORLDS[w.id].warm) M.todo.unshift(...WORLDS[w.id].warm); song = makeSong(w.id, w.mode); if (!offline()) pump(); }
  }
  function sync() { // run only while visible and not muted; ramps first, so nothing clicks
    if (!ctx || offline()) return; const on = !hidden && !muted, t = ctx.currentTime; clearTimeout(sleepT);
    M.out.gain.cancelScheduledValues(t); M.out.gain.setTargetAtTime(on ? 1 : 0, t, on ? .06 : .015);
    if (on) { lastWake = performance.now(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (!timer) timer = setInterval(() => pump(), 110); } else sleepT = setTimeout(() => { if (hidden || muted) { clearInterval(timer); timer = 0; ctx.suspend().catch(() => {}); } }, 120);
  }
  function setup(c) { ctx = c; build(); }
  if (given) setup(given);

  return {
    /** Call from a tap or key press, as often as you like. Starts the sound (and any music asked for earlier). */
    unlock() {
      if (offline()) return;
      if (!ctx) {
        const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!AC) return;
        try { setup(new AC({ latencyHint: 'interactive' })); warmUp(); } catch { ctx = M = null; return; }
        hidden = document.hidden;
        document.addEventListener('visibilitychange', () => { hidden = document.hidden; sync(); });
        addEventListener('pagehide', () => { hidden = true; sync(); }); addEventListener('pageshow', () => { hidden = document.hidden; sync(); });
        sync(); applyMusic();
      } else if (ctx.state !== 'running' && !hidden && !muted) sync();
    },
    sfx(name, { pan = 0, volume = 1 } = {}) { fire('fx', FX, Object.hasOwn(FX, name) ? name : 'pop', { pan, volume }); },
    pick() { fire('ui', UI, 'pick'); },
    drop() { fire('ui', UI, 'drop'); },
    click() { fire('ui', UI, 'click'); },
    hint() { fire('ui', UI, 'hint', { send: .3 }); },
    /** i = how many pieces are in place now (1..total). */
    snap(i, total = 40) {
      if (!awake()) return; const W = world(), x = clamp((i - 1) / Math.max(1, total - 1), 0, 1), k = Math.round(x * 39), ph = Math.floor(k / 8), n = k % 8, [A, B] = W.tune, h = harmony();
      const line = ph === 0 ? A : ph === 1 ? (n > 5 ? B : A) : ph === 2 ? B : ph === 3 ? A : CLIMB, d = W.song40 ? W.song40[k] : line[n] + (ph === 3 ? 2 : 0), base = W.key < 60 ? W.key + 12 : W.key;
      const want = degree(base, W.song40 ? MAJOR : h.sc, d); let m = W.song40 ? want : nearTone(W.key, h.chord, want); // a known tune is played as written
      if (!W.song40 && lastSnap && lastSnap.m === m && lastSnap.want !== want) { const s = want > lastSnap.want ? 1 : -1; do m += s; while (!inChord(W.key, h.chord, m)); } // keep the tune moving
      lastSnap = { m, want }; opts.onNote?.({ inst: 'snap', t: ctx.currentTime, midi: m, chord: h.name });
      fire('ui', UI, 'snap', { volume: W.snapVol ?? 1, data: { m, x, lead: W.lead === 'glock' ? 'celesta' : W.lead }, send: .22, force: true });
    },
    shatter() { fire('ui', UI, 'shatter', { send: .2, gap: .5, force: true }); },
    solved() { duck(.12, 2.4); fire('ui', UI, 'solved', { send: .25, gap: .5, force: true }); },
    reveal() { duck(.45, 2.2); fire('ui', UI, 'reveal', { send: .4, gap: .5, force: true }); },
    wipe() { fire('ui', UI, 'wipe', { send: .15, gap: .5 }); },
    finale() { duck(.08, 6); fire('ui', UI, 'finale', { send: .3, gap: .5, force: true }); if (awake() && !offline()) setTimeout(() => fire('fx', FX, 'cheer', { volume: .6 }), 2900); },
    /** Crossfades to the music of a world ('puzzle' or 'flight'); null = fade out. Remembered if sound is not unlocked yet. */
    music(worldId, mode = 'puzzle') { wanted = worldId && WORLDS[worldId] ? { id: worldId, mode: mode === 'flight' ? 'flight' : 'puzzle' } : null; applyMusic(); },
    setMuted(b) { muted = !!b; if (!ctx) return; if (offline()) M.out.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .015); else sync(); },
    get muted() { return muted; },
    // for tests
    _pump: pump, get _ctx() { return ctx; }, get _voices() { return voices; }, _names: Object.keys(FX),
  };
}

export const audio = createAudio();
