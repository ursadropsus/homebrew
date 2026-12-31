// TAPE PLAYER: a pocket recorder with a shelf of old voices (devices/tapes: public domain or free to use, sources in the README there).
// It plays a tape, lets a hand turn the reel, goes round a marked stretch, and hands that stretch straight to a DUB VOICE, VOICE RECORDER or SAMPLER.
// The sound is made in 'hb-reel' (kit/worklets/reel.js). A tape is loaded when it is first shown; at most two are kept, shared by all players.
// The mark is two settings (a, b: seconds on the tape; b 0 = none), so undo and save codes carry it.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { level } from '../kit/samples.js';

// grows at the END: params store the index. thanks = who we owe it to, shown on the card as it stands; free = why it may be used; link = where it came from
export const TAPES = [
  { file: 'moon', title: 'Apollo 11', who: 'The crew and Mission Control', when: '16 to 21 July 1969', where: 'Cape Kennedy, Houston, the Moon', color: '#e8e4d8',
    story: 'Three moments off NASA\'s own reel: the last seconds before launch, the landing, and the first step.',
    thanks: 'NASA Johnson Space Center, Houston Audio Control Room', free: 'public domain · not endorsed by NASA', link: 'https://archive.org/details/NasaAudioHighlightReels' },
  { file: 'infamy', title: 'Day of Infamy', who: 'Franklin D. Roosevelt', when: '8 December 1941', where: 'US Congress, Washington', color: '#b5342c',
    story: 'The day after Pearl Harbor he asks Congress for war. His draft said "world history"; he crossed it out and wrote "infamy".',
    thanks: 'US National Archives, no. 1436350', free: 'public domain, a work of the US government', link: 'https://archive.org/details/FDRDayOfInfamySpeech' },
  { file: 'farewell', title: 'Farewell Address', who: 'Dwight D. Eisenhower', when: '17 January 1961', where: 'The White House, Washington', color: '#2f5d8a',
    story: 'Three days before he leaves office, an old general warns his country about the "military-industrial complex".',
    thanks: 'Internet Archive', free: 'public domain, a work of the US government', link: 'https://archive.org/details/dde_1961_0117' },
  { file: 'liberty', title: 'The Liberty of the People', who: 'Theodore Roosevelt', when: '1912', where: 'On an Edison record', color: '#c98a2b',
    story: 'A campaign speech you could buy and play at home. He was running for a third time, with a party of his own. He lost.',
    thanks: 'Internet Archive', free: 'public domain by age', link: 'https://archive.org/details/theoroos1912' },
  { file: 'garvey', title: 'Objects of the UNIA', who: 'Marcus Garvey', when: 'July 1921', where: 'A studio in New York', color: '#2f7a4a',
    story: 'He explains what his Universal Negro Improvement Association is for. Reggae has quoted him ever since; hardly any recording of his voice exists.',
    thanks: 'Sookietex and the Internet Archive', free: 'public domain by age', link: 'https://archive.org/details/MarcusGarveySpeech1921' },
  { file: 'turtle', title: 'Duck and Cover', who: 'Bert the Turtle and a narrator', when: '1951', where: 'A film for American schools', color: '#e0b93a',
    story: 'A cheerful tune and a kind voice teach children what to do when the atom bomb falls.',
    thanks: 'Archer Productions, for the Federal Civil Defense Administration', free: 'public domain', link: 'https://archive.org/details/DuckandC1951' },
  { file: 'phonograph', title: 'I Am the Edison Phonograph', who: 'Len Spencer', when: '1906', where: 'Played in phonograph shops', color: '#7a4a8c',
    story: 'An advertisement in which the machine introduces itself: a record, sold by its own voice.',
    thanks: 'Internet Archive', free: 'public domain by age', link: 'https://archive.org/details/iamed1906' },
  { file: 'soot', title: 'Au clair de la lune', who: 'Édouard-Léon Scott de Martinville', when: '9 and 20 April 1860', where: 'Paris', color: '#4a4a4d',
    story: 'The oldest voice you can recognise, drawn as a wavy line in soot on paper. It was only meant to be looked at; nobody heard it until 2008.',
    thanks: 'First Sounds · firstsounds.org · played back by Patrick Feaster', free: 'CC BY 4.0 · joined and levelled by us', link: 'https://www.firstsounds.org/sounds/scott.php' },
  { file: 'lake', title: 'Le Lac', who: 'Read in French by Ezwa', when: 'released 2006', where: 'LibriVox', color: '#3a8f9c',
    story: 'Lamartine\'s poem of 1820 asks time to stop: "Ô temps, suspends ton vol". Hold the reel, and it does.',
    thanks: 'Ezwa and the volunteers of LibriVox', free: 'public domain, given by the reader', link: 'https://librivox.org/multilingual-poetry-collection-001/' },
  { file: 'seeress', title: 'Völuspá', who: 'Read in Old Norse by Julian Jamison', when: 'released 2006', where: 'LibriVox', color: '#8c5a3a',
    story: 'A seeress tells Odin how the world began and how it will end. The poem is about a thousand years old.',
    thanks: 'Julian Jamison and the volunteers of LibriVox', free: 'public domain, given by the reader', link: 'https://librivox.org/multilingual-poetry-collection-001/' },
];
export const RATE = 32000, FRAME = 0.01;                       // samples a second of a loaded tape; how fine its outline is
const ROUNDS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256], HERE = new URL('tapes/', import.meta.url);
// who can be handed a stretch: how long it may be (s)
export const TAKERS = { dub: 25, tape: 30, sampler: 30 };

// ---------- tapes ----------
// loaded: { x: Float32Array, long: seconds, bars: Uint8Array (loudness per FRAME), phrases: [[from, to], ...] }
const loaded = new Map(); let book = null;
const get = async f => { const r = await fetch(new URL(f, HERE)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
async function load(i) {
  book ??= get('phrases.json').then(r => r.json()).catch(e => { book = null; throw e; });
  const { file } = TAPES[i], [phrases, bytes] = await Promise.all([book, get(file + '.mp3').then(r => r.arrayBuffer())]);
  const x = (await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes)).getChannelData(0), n = RATE * FRAME, bars = new Uint8Array(Math.ceil(x.length / n));
  for (let k = 0; k < bars.length; k++) { let m = 0; for (let j = k * n, z = Math.min(x.length, j + n); j < z; j += 2) m = Math.max(m, Math.abs(x[j])); bars[k] = Math.min(255, m * 400); }
  return { x, long: x.length / RATE, bars, phrases: phrases[file] ?? [] };
}
// → { ready: the tape or null, failed, wait: a promise }
export function tapeOf(i) {
  let t = loaded.get(i);
  if (!t || (t.failed && performance.now() - t.failed > 4000)) {
    t = { ready: null, failed: 0 }; t.wait = load(i).then(d => (t.ready = d), e => { console.warn('no tape:', e.message); t.failed = performance.now(); return null; });
  } else loaded.delete(i);
  loaded.set(i, t);                                           // the one asked for last is the last one to go
  while (loaded.size > 2) loaded.delete(loaded.keys().next().value);
  return t;
}
// which phrase is at this place, or comes next after it
export const phraseAt = (tape, s) => { const i = tape.phrases.findIndex(p => p[1] > s + 0.02); return i < 0 ? tape.phrases.length - 1 : i; };
// a stretch at another rate (the curve through four samples), its ends faded for 4 ms
export function cutOut(tape, a, b, rate) {
  const { x } = tape, n = Math.max(1, Math.floor((b - a) * rate)), out = new Float32Array(n), per = RATE / rate, at = i => x[i < 0 ? 0 : i >= x.length ? x.length - 1 : i], f = Math.min(n >> 1, Math.round(rate * 0.004));
  for (let k = 0; k < n; k++) { const p = a * RATE + k * per, i = Math.floor(p), q = p - i, w = at(i - 1), u = at(i), v = at(i + 1), z = at(i + 2); out[k] = u + 0.5 * q * (v - w + q * (2 * w - 5 * u + 4 * v - z + q * (3 * (u - v) + z - w))); }
  for (let k = 0; k < f; k++) { out[k] *= k / f; out[n - 1 - k] *= k / f; }
  return out;
}

export class TapePlayer extends Device {
  static type = 'cassette';
  static family = 'instrument';
  static params() {
    const on = { options: ['off', 'on'], mod: false }, place = { min: 0, max: 600, mod: false, leaps: true, default: 0, fmt: fmt.sec };      // leaps: a page in the manual puts the mark there at once, a mark that glides would play every place on its way
    return [
      { id: 'on', label: 'play', options: ['stop', 'play'], mod: false, default: 0 },
      { id: 'reel', label: 'tape', options: TAPES.map(t => t.title), mod: false, default: 0 },
      { id: 'loop', label: 'loop', ...on, default: 0 },
      { id: 'grid', label: 'in time', ...on, default: 0 },
      { id: 'back', label: 'backwards', options: ['off', 'on'], mod: true, gate: true, default: 0 },      // a cable in it is a hand on the record: it scratches
      { id: 'a', label: 'mark starts', ...place },
      { id: 'b', label: 'mark ends', ...place },
      { id: 'speed', label: 'speed', min: 0.25, max: 3, curve: 'log', default: 1, fmt: v => v.toFixed(2) + '×' },
      { id: 'wobble', label: 'wobble', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'hush', label: 'hush', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 1, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-reel', { numberOfInputs: 0, outputChannelCount: [1] }));
    this.lvl = this.gain(0); this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.seen = { pos: 0, speed: 0, level: 0, t: 0 }; this.go = !!host.running;
    this.node.port.onmessage = ({ data: m }) => { if (m.ended) { if (this.p.on.base) this.p.on.set(0, 'capture'); } else if (m.n === this.n) this.seen = m; };
    this.n = 0;
    this.unsubs.push(p.reel.on((v, _, source) => { if (source !== 'restore' && source !== 'undo') { p.a.set(0, 'capture'); p.b.set(0, 'capture'); } this.insert(); }), p.on.on(v => { if (v) this.go = !!host.running; }));
    this.watch();
    this.insert();
  }
  get tape() { return this.now ?? null; }
  // the marked stretch, or null
  get mark() { const a = this.p.a.value, b = Math.min(this.p.b.value, this.now?.long ?? 1e9); return b - a > 0.03 ? { a, b } : null; }
  // what the hand-over takes: the mark, else the phrase the tape stands at
  get piece() { if (this.mark || !this.now?.phrases.length) return this.mark; const [a, b] = this.now.phrases[phraseAt(this.now, this.seen.pos)]; return { a, b }; }
  say(m) { this.node.port.postMessage(m); }
  insert() {
    const i = this.p.reel.base, t = tapeOf(i), n = ++this.n; this.now = null; this.failed = false; this.say({ tape: null, n }); this.seen = { pos: 0, speed: 0, level: 0, t: 0 };
    t.wait.then(d => {
      if (this.gone || this.n !== n) return; if (!d) { this.failed = true; return; }
      const x = new Int16Array(d.x.length); for (let k = 0; k < x.length; k++) x[k] = Math.max(-1, Math.min(1, d.x[k])) * 32767;
      this.now = d; this.node.port.postMessage({ tape: x, rate: RATE, n, at: this.mark?.a ?? 0 }, [x.buffer]); this.apply();
    });
  }
  apply() {
    if (!this.lvl) return;
    const { p } = this, m = this.mark;
    this.say({ set: { play: p.on.value && this.go ? 1 : 0, speed: p.speed.value * (p.back.value ? -1 : 1), loop: p.loop.value, grid: p.grid.value && m ? 1 : 0, scratch: p.back.span ? 1 : 0, a: m?.a ?? 0, b: m?.b ?? this.now?.long ?? 0, wobble: p.wobble.value, hush: p.hush.value, tone: p.tone.value } });
    this.to(this.lvl.gain, p.level.value ** 2 * 1.9, 0.04);
  }
  // a loop IN TIME lasts whole 16ths: the next that is long enough, so nothing is cut off
  get steps() { const m = this.mark, hand = this.p.back.span, n = m ? (m.b - m.a) / (hand ? this.p.speed.base : this.p.speed.value) / (15 / this.host.tempo.value) - 0.15 : 1; return ROUNDS.find(k => k >= (hand ? Math.max(16, n) : n)) ?? 256; }      // scratched, it goes back to where it began once a bar
  step(s, t) {
    if (!this.go) { this.go = true; this.apply(); }
    const { p } = this; if (p.on.value && p.loop.value && p.grid.value && this.mark && this.now && s % this.steps === 0) this.say({ round: t });
  }
  // a hand on the reel: where it wants the tape; null = let go
  hand(pos) { this.say({ hand: pos }); }
  jump(pos) { this.say({ jump: pos }); this.seen = { ...this.seen, pos }; }

  // ---------- handing over ----------
  // the mark goes into another module as if it had been recorded there. → [what happened, name of the module] : 'ok' | 'none' | 'loading' | 'stopped' | 'busy' | 'full' | 'long'
  async give(type) {
    const all = [...this.host.inst.values()].filter(i => i.type === type), to = all.find(i => !i.opts.sample && !i.opts.takes?.some(Boolean)) ?? all[0], q = this.piece;
    if (!to) return ['none'];
    if (!this.now || !q) return ['loading'];
    const dev = to.dev, rate = this.ac.sampleRate, long = q.b - q.a; if (!dev || !this.host.running) return ['stopped'];
    if (long > TAKERS[type] - 0.1) return ['long', to];
    if (type === 'sampler' ? dev.take : dev.state !== 'ready') return ['busy', to];
    const l = cutOut(this.now, q.a, q.b, rate), r = l.slice();
    if (type === 'sampler') { if (!level(l, r)) return ['none']; dev.p.root.set(Math.round(69 + 12 * Math.log2(this.host.home() / 440)), 'capture'); await dev.keep({ l, r, rate, body: Math.max(0.05, long - (long > 1 ? 0.15 : 0)) }); return ['ok', to]; }
    if (type === 'tape') { const at = dev.room(); if (at < 0) return ['full', to]; dev.at = at; }
    dev.kind = 'rack'; await dev.keep({ l, r });
    return ['ok', to];
  }
  allNotesOff() { this.go = false; this.apply(); }
  dispose() { this.gone = true; this.lvl.disconnect(); super.dispose(); }
}
