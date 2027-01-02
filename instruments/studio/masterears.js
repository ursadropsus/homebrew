// What the MASTERING DESK knows about the sound: how loud the whole is (as streaming services count it), how it's spread over pitch and width, what the stages do right now.
// Also songs to compare with, and the TAKE: the whole song recorded before the four stages, so it can go through them again and again.
import { BANDS, hzOf, counts, db } from './listen.js';
import { encodeWav } from '../../kit/recorder.js';
import { TRACKS } from '../../devices/disc.js';

const SIZE = 8192, WINDOW = .3046;
export const loudOf = e => 10 * Math.log10(e + 1e-12) - .691;
// loudness of a stretch: blocks of 0.4 s, without silence and without what is 10 dB under the rest (EBU R128)
export function whole(blocks) {
  const four = []; for (let i = 3; i < blocks.length; i++) four.push((blocks[i] + blocks[i - 1] + blocks[i - 2] + blocks[i - 3]) / 4);
  const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), loud = four.filter(e => loudOf(e) > -70); if (!loud.length) return null;
  const gate = loudOf(mean(loud)) - 10; return loudOf(mean(loud.filter(e => loudOf(e) > gate)));
}
const lastOf = (a, n) => { let s = 0; const from = Math.max(0, a.length - n); for (let i = from; i < a.length; i++) s += a[i]; return a.length ? s / (a.length - from) : 0; };
// which bins of an analyser make up each band of two half-tones
const stepsFor = rate => { const per = rate / SIZE; return Array.from({ length: BANDS }, (_, b) => { const out = [], a = hzOf(b) / per + .5, z = hzOf(b + 1) / per + .5; for (let k = Math.floor(a); k < z && k < SIZE / 2; k++) out.push([k, Math.min(k + 1, z) - Math.max(k, a)]); return out; }); };

export function createMeter(studio) {
  const KEEP = 1500, blank = () => ({ blocks: [[], []], peak: [0, 0], lines: new Float32Array(KEEP * 4), at: 0, heard: 0, side: [0, 0, 0], short: [] });
  let m = blank(), dev = null, taps = null, steps = null, rate = 0; const spec = { old: new Float64Array(BANDS), oldSide: new Float64Array(BANDS), before: new Float64Array(BANDS), all: new Float64Array(BANDS), after: new Float64Array(BANDS), side: new Float64Array(BANDS), now: new Float64Array(BANDS) }, bins = new Float32Array(SIZE / 2), L = new Float32Array(2048), R = new Float32Array(2048); let turn = 0, began = 0;
  function take({ data: d }) {
    if (!d.e) return; const on = d.e[1] > 1e-8 || d.e[0] > 1e-8; for (let i = 0; i < d.lines.length; i += 4) { m.lines.set(d.lines.slice(i, i + 4), (m.at % KEEP) * 4); m.at++; }
    for (const c of [0, 1]) { m.blocks[c].push(d.e[c]); if (m.blocks[c].length > 72000) m.blocks[c].splice(0, 1000); m.peak[c] = Math.max(m.peak[c], d.tp[c]); } if (on) m.heard += .1; for (let i = 0; i < 3; i++) m.side[i] = m.side[i] * .93 + d.side[i]; m.short.push(loudOf(lastOf(m.blocks[1], 30))); if (m.short.length > 1200) m.short.shift();
  }
  function open() {
    const at = studio.master.dev; if (!at || !studio.ac || dev === at) return !!dev; dev = at; const ac = studio.ac, d = dev.mastering(), g = v => { const n = ac.createGain(); n.gain.value = v; return n; }; d.port.onmessage = take; d.port.postMessage({ watch: true });
    const tap = () => { const a = ac.createAnalyser(); a.fftSize = SIZE; a.smoothingTimeConstant = 0; return a; }, one = n => { n.channelCount = 1; n.channelCountMode = 'explicit'; return n; }, split = ac.createChannelSplitter(2), minus = g(-.5), plus = g(.5), split0 = ac.createChannelSplitter(2), minus0 = g(-.5), plus0 = g(.5);
    taps = { old: one(tap()), oldSide: one(tap()), after: one(tap()), side: one(tap()), l: ac.createAnalyser(), r: ac.createAnalyser(), fed: ac.createGain() }; taps.l.fftSize = taps.r.fftSize = 2048; dev.pre.connect(taps.old); dev.pre.connect(split0); split0.connect(plus0, 0); split0.connect(minus0, 1); plus0.connect(taps.oldSide); minus0.connect(taps.oldSide); taps.split0 = split0; d.connect(taps.fed, 0); taps.fed.connect(taps.after); taps.fed.connect(split); split.connect(taps.l, 0); split.connect(taps.r, 1); split.connect(plus, 0); split.connect(minus, 1); plus.connect(taps.side); minus.connect(taps.side); taps.split = split; rate = ac.sampleRate; steps = stepsFor(rate); return true;
  }
  return {
    open, get m() { return m; }, spec, KEEP, get dev() { return dev; },
    fresh() { m = blank(); for (const a of Object.values(spec)) a.fill(0); began = 0; },
    shut() { if (!dev) return; dev.desk.port.postMessage({ watch: false, hear: null }); try { dev.pre.disconnect(taps.old); dev.pre.disconnect(taps.split0); dev.desk.disconnect(taps.fed, 0); taps.split.disconnect(); } catch {} dev.hearBefore(false); dev = null; taps = null; },
    hear(stage) { dev?.desk.port.postMessage({ hear: stage }); },
    // once a picture: one of the spectra (middle and sides, before and after)
    tick(dt) {
      if (!taps) return; const name = ['after', 'old', 'side', 'after', 'oldSide', 'side'][turn++ % 6]; taps[name].getFloatFrequencyData(bins); let any = 0; const to = spec[name], k = 1 - Math.exp(-dt * (name === 'after' ? 2 : 4) / (began < 6 ? 1 : 5)); began += dt;
      const sums = steps.map(s => s.reduce((a, [i, part]) => a + (bins[i] > -130 ? 10 ** (bins[i] / 10) * 2 / WINDOW * part : 0), 0)); for (const s of sums) any += s;
      if (name === 'after') for (let b = 0; b < BANDS; b++) spec.now[b] += (sums[b] - spec.now[b]) * (sums[b] > spec.now[b] ? .6 : .16); if (any > 1e-8) for (let b = 0; b < BANDS; b++) to[b] += (sums[b] - to[b]) * k; for (let b = 0; b < BANDS; b++) { spec.all[b] = spec.after[b] + spec.side[b]; spec.before[b] = spec.old[b] + spec.oldSide[b]; }      // middle and sides together
    },
    wave() { if (!taps) return null; taps.l.getFloatTimeDomainData(L); taps.r.getFloatTimeDomainData(R); return [L, R]; },
    // everything in numbers. loud: as mastered, old: as it was · dips: how far glue and limiter went in the last eight seconds (dB), near: in the last three and a half · tall: the level GLUE listens to, where the loudest tenth begins
    get now() {
      const n = Math.min(m.at, Math.round(rate / 256 * 8)), dips = { glue: 0, loud: 0, often: 0, glueOften: 0 }, near = { glue: 0, loud: 0 }, late = m.at - n / 2.3, tall = []; for (let i = m.at - n; i < m.at; i++) { const q = (i % KEEP) * 4, a = m.lines[q], g = m.lines[q + 1], t = m.lines[q + 3]; if (g < dips.glue) dips.glue = g; const c = 20 * Math.log10(t || 1); if (c < dips.loud) dips.loud = c; if (i > late) { near.glue = Math.min(near.glue, g); near.loud = Math.min(near.loud, c); } if (c < -.5) dips.often++; if (g < -.5) dips.glueOften++; if (a > .001) tall.push(20 * Math.log10(a)); }
      tall.sort((a, b) => a - b); dips.often /= n || 1; dips.glueOften /= n || 1;
      return { heard: m.heard, loud: whole(m.blocks[1]), old: whole(m.blocks[0]), short: loudOf(lastOf(m.blocks[1], 30)), shortOld: loudOf(lastOf(m.blocks[0], 30)), moment: loudOf(lastOf(m.blocks[1], 4)), ten: loudOf(lastOf(m.blocks[1], 80)), tenOld: loudOf(lastOf(m.blocks[0], 80)), near, peak: db(m.peak[1] ** 2), peakOld: db(m.peak[0] ** 2), dips, tall: tall[Math.floor(tall.length * .9)] ?? -60, mid: tall[Math.floor(tall.length * .5)] ?? -60, same: m.side[0] / Math.sqrt(m.side[1] * m.side[2] + 1e-12) };
    },
  };
}

// Where most records lie: as loud per band of two half-tones up to about 100 Hz, then a little softer with every octave. A habit of records, not a rule.
export const usual = hz => (hz < 60 ? -12 * Math.log2(60 / hz) * .8 : hz < 110 ? 0 : -1.9 * Math.log2(hz / 110) - (hz > 9000 ? 5 * Math.log2(hz / 9000) : 0));
const from = Math.ceil(6 * Math.log2(70 / 27.5)), until = Math.floor(6 * Math.log2(9000 / 27.5));
// a spectrum as distance from there (dB per band), moved so that it's 0 on the whole (what can hardly be heard counts for little): only the shape counts
export function shapeOf(spec) { const d = Array.from(spec, (x, b) => db(x) - usual(hzOf(b + .5))); const top = Math.max(...d.slice(from, until)); let s = 0, n = 0; for (let b = from; b < until; b++) { const w = 10 ** ((d[b] - top) / 30); s += d[b] * w; n += w; } s /= n; return d.map(x => x - s); }
// its four parts, as the knobs of TONE have them
export const partsOf = spec => { const d = shapeOf(spec), mean = (a, z) => { let s = 0, n = 0; for (let b = 0; b < BANDS; b++) { const h = hzOf(b + .5); if (h >= a && h < z) { s += Math.max(-24, Math.min(24, d[b])); n++; } } return s / n; }; return { bass: mean(45, 130), body: mean(180, 600), voice: mean(1500, 5000), air: mean(8000, 15000) }; };

// ---------- a song to compare with ----------
const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, h = len >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += len) { const p = i + h, x = re[p] * c - im[p] * s, y = re[p] * s + im[p] * c; re[p] = re[i] - x; im[p] = im[i] - y; re[i] += x; im[i] += y; } } } };
const rest = () => new Promise(r => setTimeout(r));
export async function measure(buf) {      // → { spec, loud }: from a hundred places all over the song
  const L = buf.getChannelData(0), R = buf.getChannelData(Math.min(1, buf.numberOfChannels - 1)), n = L.length, spec = new Float64Array(BANDS), steps = stepsFor(buf.sampleRate), weigh = Float64Array.from({ length: SIZE / 2 }, (_, k) => counts(k * buf.sampleRate / SIZE)), blocks = [], many = Math.min(100, Math.floor(n / SIZE));
  for (let i = 0; i < many; i++) { const at = Math.floor((n - SIZE) * i / Math.max(1, many - 1)), re = new Float64Array(SIZE), im = new Float64Array(SIZE), pw = new Float64Array(SIZE / 2); for (let j = 0; j < SIZE; j++) { const w = .5 - .5 * Math.cos(2 * Math.PI * j / SIZE); re[j] = L[at + j] * w; im[j] = R[at + j] * w; } fft(re, im); let e = 0;
    for (let k = 1; k < SIZE / 2; k++) { const q = SIZE - k; pw[k] = (re[k] ** 2 + im[k] ** 2 + re[q] ** 2 + im[q] ** 2) / (SIZE * SIZE) / .375; e += pw[k] * weigh[k]; } blocks.push(e); steps.forEach((s, b) => { for (const [k, part] of s) spec[b] += pw[k] * part / many; }); if (i % 12 === 11) await rest(); }
  return { spec, loud: whole(blocks) ?? -60 };
}
export function createSongs(studio) {
  let node = null, out = null, now = null; const list = TRACKS.map((t, i) => ({ id: i, title: t.title, url: new URL(`../../devices/discs/${t.file}`, import.meta.url) }));
  async function get(s) { if (!s.buf) { const b = s.file ? await s.file.arrayBuffer() : await (await fetch(s.url)).arrayBuffer(); for (const q of list) if (q !== s) q.buf = null; s.buf = await studio.ac.decodeAudioData(b); Object.assign(s, await measure(s.buf)); } return s; }
  return {
    list, get now() { return now; }, async pick(s) { now = await get(s); return now; },
    add(file) { const s = { id: 'own', title: file.name.replace(/\.\w+$/, ''), file }; const i = list.findIndex(q => q.id === 'own'); if (i >= 0) list.splice(i, 1); list.push(s); return s; },
    // plays it `gain` dB louder than it is → the node it comes out of
    play(gain) { this.stop(); const ac = studio.ac; out = ac.createGain(); out.gain.value = 0; out.gain.setTargetAtTime(10 ** (gain / 20), ac.currentTime, .03); node = ac.createBufferSource(); node.buffer = now.buf; node.loop = true; node.connect(out); node.start(0, now.spot ?? now.buf.duration * .3); this.since = ac.currentTime - (now.spot ?? now.buf.duration * .3); return out; },
    stop() { if (!node) return; const n = node; now.spot = (studio.ac.currentTime - this.since) % now.buf.duration; out.gain.setTargetAtTime(0, studio.ac.currentTime, .02); setTimeout(() => { n.stop(); n.disconnect(); }, 200); node = out = null; }, get on() { return !!node; },
    // where one is in it, and going somewhere else
    get at() { return now?.buf ? (node ? (studio.ac.currentTime - this.since) % now.buf.duration : now.spot ?? now.buf.duration * .3) / now.buf.duration : 0; },
  };
}

// ---------- the take: the whole song, before the four stages ----------
export const LONGEST = 12 * 60;
export function createTake(studio, sounding) {
  let rec = null, chunks = [], began = 0, src = null, since = 0, busy = 0; const t = { buf: null, name: '', from: 0, to: 0, fadeIn: 0, fadeOut: 0, land: null, at: 0, get recording() { return !!began; }, get seconds() { return began ? studio.ac.currentTime - began : t.buf?.duration ?? 0; }, get playing() { return !!src; } };
  const dev = () => studio.master.dev, set = (buf, name) => { Object.assign(t, { buf, name, from: 0, to: buf.duration, fadeIn: 0, fadeOut: 0, land: null, at: 0 }); };
  return Object.assign(t, {
    record() { const ac = studio.ac; if (!rec) { rec = new AudioWorkletNode(ac, 'hb-recorder', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' }); const z = ac.createGain(); z.gain.value = 0; dev().pre.connect(rec).connect(z).connect(ac.destination); } chunks = []; rec.port.onmessage = e => { if (e.data === 'done') rec.done?.(); else chunks.push(e.data); }; rec.port.postMessage('start'); began = ac.currentTime; },
    async finish() { if (!began) return; await new Promise(r => { rec.done = r; rec.port.postMessage('stop'); }); began = 0; const n = chunks.reduce((a, c) => a + c.l.length, 0); if (!n) return; const buf = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: studio.ac.sampleRate }); let at = 0; for (const c of chunks) { buf.copyToChannel(c.l, 0, at); buf.copyToChannel(c.r, 1, at); at += c.l.length; } chunks = []; set(buf, '');
      const L = buf.getChannelData(0), R = buf.getChannelData(1), loud = i => Math.abs(L[i]) > .001 || Math.abs(R[i]) > .001; let a = 0, z = n - 1; while (a < n && !loud(a)) a += 16; while (z > a && !loud(z)) z -= 16; if (z > a) { t.from = Math.max(0, a / buf.sampleRate - .05); t.to = Math.min(buf.duration, z / buf.sampleRate + .25); } },      // silence at both ends goes, ready to be moved back
    async open(file) { const buf = await studio.ac.decodeAudioData(await file.arrayBuffer()); if (buf.duration > LONGEST) throw new Error('longer than 12 minutes'); set(buf, file.name.replace(/\.\w+$/, '')); },
    // it plays through the desk in place of the rack
    play(at = t.at) { this.halt(); const ac = studio.ac, d = dev(); if (at >= t.to - .1 || at < t.from) at = t.from; d.gate.gain.setTargetAtTime(0, ac.currentTime, .02); src = ac.createBufferSource(); src.buffer = t.buf; const g = ac.createGain(); g.gain.value = 1; src.connect(g).connect(d.pre); src.start(0, at, t.to - at); since = ac.currentTime - at; const own = src; own.onended = () => { if (src === own) { t.at = t.from; this.halt(); this.ended?.(); } }; },
    halt() { const d = dev(); if (src) { const s = src; t.at = Math.min(t.to, studio.ac.currentTime - since); src = null; try { s.stop(); } catch {} s.disconnect(); } d?.gate.gain.setTargetAtTime(1, studio.ac.currentTime + .05, .02); },
    get where() { return src ? studio.ac.currentTime - since : t.at; },
    drop() { this.halt(); t.buf = t.land = null; },
    // the song through the four stages as they are set now → { L, R, blocks (0.1 s), before, loud, peak... }
    async master(trim = false) {
      const ticket = ++busy, buf = t.buf, rate = buf.sampleRate, a = trim ? Math.floor(t.from * rate) : 0, n = (trim ? Math.ceil(t.to * rate) : buf.length) - a, late = Math.round(.006 * rate), ac = new OfflineAudioContext(2, n + late, rate); await ac.audioWorklet.addModule(new URL('../../kit/worklets/master.js', import.meta.url)); await ac.audioWorklet.addModule(new URL('../../kit/worklets/quickcomp.js', import.meta.url));
      const s = ac.createBufferSource(), d = new AudioWorkletNode(ac, 'hb-master', { numberOfInputs: 2, numberOfOutputs: 2, outputChannelCount: [2, 2], channelCount: 2, channelCountMode: 'explicit', processorOptions: { set: sounding(), watch: true } }), got = []; d.port.onmessage = e => got.push(e.data); s.buffer = buf; const f = ac.createGain(); s.connect(f); f.connect(d, 0, 0); s.connect(ac.createDynamicsCompressor()).connect(d, 0, 1);
      const end = ac.createGain(), z = n / rate + .006; if (trim && t.fadeIn) { end.gain.setValueAtTime(0, .006); end.gain.linearRampToValueAtTime(1, .006 + t.fadeIn); } if (trim && t.fadeOut) { const c = Float32Array.from({ length: 64 }, (_, i) => Math.cos(Math.PI / 2 * i / 63)); end.gain.setValueCurveAtTime(c, Math.max(.007 + t.fadeIn, z - t.fadeOut), Math.min(t.fadeOut, z - .008 - t.fadeIn)); }
      d.connect(end, 0).connect(ac.destination); s.start(0, a / rate); const r = await ac.startRendering(); await new Promise(q => setTimeout(q, 60)); if (ticket !== busy && !trim) return null; const e = [0, 1].map(k => got.map(g => g.e[k])), short = k => e[k].map((_, i) => { const w = e[k].slice(Math.max(0, i - 14), i + 15); return loudOf(w.reduce((x, y) => x + y, 0) / w.length); });
      const dips = got.map(g => { let q = 1; for (let i = 3; i < g.lines.length; i += 4) q = Math.min(q, g.lines[i]); return 20 * Math.log10(q); }), glue = got.map(g => { let q = 0; for (let i = 1; i < g.lines.length; i += 4) q = Math.min(q, g.lines[i]); return q; });
      return { L: r.getChannelData(0).subarray(late), R: r.getChannelData(1).subarray(late), rate, step: .1, blocks: e[1], short: short(1), shortOld: short(0), loud: whole(e[1]), old: whole(e[0]), peak: 20 * Math.log10(Math.max(...got.map(g => g.tp[1])) + 1e-9), dips, glue };
    },
    async survey() { const q = await this.master(); if (!q) return null; delete q.L; delete q.R; t.land = q; return q; },
    async wav() { const q = await this.master(true), size = 65536, out = []; for (let i = 0; i < q.L.length; i += size) out.push({ l: q.L.subarray(i, i + size), r: q.R.subarray(i, i + size) }); return { blob: encodeWav(out, q.rate), loud: q.loud, peak: q.peak }; },
  });
}
