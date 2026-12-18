// Short video clips as a stack of small pictures plus their sound, all in memory: jumping, looping, going
// backwards and scratching then need no video seeking, which is slow and imprecise.
// A clip: { name, w, h, fps, n (pictures), data (RGBA, one after the other), l, r, rate, body (seconds),
//   marks (8 good moments, in seconds), silent }. Kept in the same store as samples.
import { level } from './samples.js';

export const FPS = 25, LONGEST = 60, BOX = [160, 90];
const RATE = 44100, once = (el, ok) => new Promise((res, rej) => { el.addEventListener(ok, res, { once: true }); el.addEventListener('error', () => rej(new Error('not a video this browser can read')), { once: true }); });

async function player(src) { const v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src }); await once(v, 'loadeddata'); return v; }

// The pictures come straight from the file if it is an ordinary MP4 or MOV, else from playing it through.
// tell(how far 0..1, picture so far: { w, h, data }) while it runs; gone() → true stops it.
export async function readClip(file, tell = () => {}, gone = () => false) {
  const url = URL.createObjectURL(file), players = [];
  try {
    const first = await player(url), v = first;
    players.push(first);
    if (!v.videoWidth) throw new Error('there is no picture in it');
    if (!Number.isFinite(v.duration)) { const s = once(v, 'seeked'); v.currentTime = 1e7; await s; v.currentTime = 0; await once(v, 'seeked'); }
    if (v.duration > 600) throw new Error('longer than 10 minutes: cut a part out first');
    const sound = file.arrayBuffer().then(b => new OfflineAudioContext(2, 1, RATE).decodeAudioData(b)).catch(() => null);
    const k = Math.min(BOX[0] / v.videoWidth, BOX[1] / v.videoHeight), w = Math.max(2, Math.round(v.videoWidth * k)), h = Math.max(2, Math.round(v.videoHeight * k));
    const body = Math.min(LONGEST, v.duration), n = Math.max(1, Math.floor(body * FPS)), size = w * h * 4;
    const { data, have } = await direct({ file, w, h, n, fps: FPS }, tell, gone).catch(err => { console.info('playing the video through instead:', err.message); return played(url, first, { w, h, n, body }, players, tell, gone); });
    if (gone()) return null;
    // a video with fewer pictures per second: hold each one until the next
    for (let i = 1; i < n; i++) if (!have[i]) data.copyWithin(i * size, (i - 1) * size, i * size);
    const b = await sound, N = Math.ceil(body * RATE), l = new Float32Array(N), r = new Float32Array(N);
    if (b) { l.set(b.getChannelData(0).subarray(0, N)); r.set(b.getChannelData(b.numberOfChannels > 1 ? 1 : 0).subarray(0, N)); }
    const clip = { name: file.name, w, h, fps: FPS, n, data, l, r, rate: RATE, body, silent: !b || !level(l, r), cut: v.duration > LONGEST };
    clip.marks = moments(clip);
    return clip;
  } finally { for (const v of players) { v.removeAttribute('src'); v.load(); } URL.revokeObjectURL(url); }
}

// straight from the file, in a worker
function direct(job, tell, gone) {
  return new Promise((res, rej) => {
    if (!self.VideoDecoder) throw new Error('this browser can only play videos');
    const worker = new Worker(new URL('clip-worker.js', import.meta.url), { type: 'module' }), done = fn => v => { clearInterval(watch); worker.terminate(); fn(v); };
    const watch = setInterval(() => { if (gone()) done(res)({ data: null, have: null }); }, 100);
    worker.onerror = e => done(rej)(new Error(e.message || 'the worker did not start'));
    worker.onmessage = ({ data: m }) => { if (m.error) done(rej)(new Error(m.error)); else if (m.data) done(res)(m); else tell(m.k, m.pic); };
    worker.postMessage(job);
  });
}
// The video runs through muted and fast, up to three parts of it at the same time, and every picture is copied
// on its way. Browsers skip pictures when they can't keep up, without saying so: the gaps show in the times of
// the pictures that did come, and those are fetched one by one afterwards.
async function played(url, first, { w, h, n, body }, players, tell, gone) {
  const size = w * h * 4, data = new Uint8ClampedArray(n * size), have = new Uint8Array(n), parts = Math.max(1, Math.min(3, Math.ceil(body / 2)));
  let got = 0;
  const part = async k => {
    const from = Math.floor(n * k / parts), to = Math.floor(n * (k + 1) / parts), v = k ? await player(url) : first;
    players.push(v);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high';
    const grab = i => {
      if (i < from || i >= to || have[i]) return;
      cx.drawImage(v, 0, 0, w, h);
      const p = cx.getImageData(0, 0, w, h);
      data.set(p.data, i * size); have[i] = 1;
      tell(++got / n, p);
    };
    const go = async i => { const s = once(v, 'seeked'); v.currentTime = (i + 0.5) / FPS; await s; grab(i); };
    await go(from);
    const times = [(from + 0.02) / FPS], slot = s => Math.floor(s * FPS + 0.01);
    await new Promise(res => {
      let over = false;
      const end = () => { if (over) return; over = true; clearInterval(watch); v.pause(); res(); };
      // a hidden page gets no pictures: then don't wait for them
      const watch = setInterval(() => { if (gone() || document.hidden) end(); }, 100);
      const see = (_, m) => {
        if (over) return;
        times.push(m.mediaTime); grab(slot(m.mediaTime));
        if (slot(m.mediaTime) >= to - 1) end(); else v.requestVideoFrameCallback(see);
      };
      v.requestVideoFrameCallback(see);
      v.addEventListener('ended', end, { once: true });
      v.playbackRate = 2;
      v.play().catch(end);
    });
    times.sort((x, y) => x - y);
    let step = 1;                              // how far apart this video's pictures are
    for (let i = 2; i < times.length; i++) { const d = times[i] - times[i - 1]; if (d > 0.008) step = Math.min(step, d); }
    if (times.length < 4) step = 1 / FPS;
    times.push(to / FPS);
    for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] > step * 1.5)
      for (let j = slot(times[i - 1]) + 1; j < Math.min(to, slot(times[i])); j++) { if (gone()) return; if (!have[j]) await go(j); }
  };
  await Promise.all(Array.from({ length: parts }, (_, k) => part(k)));
  return { data, have };
}

// the strongest start of a sound in each eighth of the clip; without sound, the biggest change of picture
function moments({ l, r, rate, body, silent, data, w, h, n, fps }) {
  const hop = silent ? 1 / fps : 0.01, size = w * h * 4, force = [];
  if (silent) for (let i = 0; i < n; i++) { let s = 0; if (i) for (let j = 1; j < size; j += 28) s += Math.abs(data[i * size + j] - data[(i - 1) * size + j]); force.push(s); }
  else {
    const H = Math.round(hop * rate), e = [];
    for (let i = 0; i + H < l.length; i += H) { let s = 0; for (let j = i + 1; j < i + H; j++) { const d = l[j] + r[j] - l[j - 1] - r[j - 1]; s += d * d; } e.push(s); }
    for (let i = 0; i < e.length; i++) { let before = 0; for (let j = 1; j <= 6; j++) before += (e[i - j] ?? 0) / 6; force.push(Math.max(0, e[i] - before) / Math.sqrt(before + 1e-4)); }
  }
  return Array.from({ length: 8 }, (_, k) => {
    const a = Math.floor(k / 8 * force.length), z = Math.floor((k + 1) / 8 * force.length);
    let best = a; for (let i = a; i < z; i++) if (force[i] > force[best]) best = i;
    return Math.round(Math.max(0, Math.min(body - 0.1, best * hop - (silent ? 0 : 0.005))) * 1000) / 1000;
  });
}

// clips by id; the last few stay in memory, so undo brings one back at once
const recent = new Map();
// A clip's beat, { bpm, at }, from a guess (a loop set by hand, `long` seconds): the hits in the sound near the guessed
// beats say where they really are. A small mistake in the loop would grow with every bar. Without clear hits: the guess.
export function trueBeat({ l, r, rate, body, silent }, { bpm, at }, long) {
  if (silent) return { bpm, at };
  const hop = Math.round(rate / 400), dt = hop / rate, n = Math.floor(l.length / hop), raw = new Float32Array(n), env = new Float32Array(n);
  for (let i = 0, was = -9; i < n; i++) {                   // how suddenly it gets louder, every 2.5 ms
    let s = 0;
    for (let j = i * hop; j < (i + 1) * hop; j++) s += l[j] * l[j] + r[j] * r[j];
    const e = Math.log10(s / hop + 1e-5);
    raw[i] = Math.max(0, e - was); was = was < e ? e : was + (e - was) * 0.08;
  }
  raw[0] = 0;
  for (let i = 4; i < n - 4; i++) for (let k = -4; k <= 4; k++) env[i] += raw[i + k] * (1 - Math.abs(k) / 5);
  const mean = env.reduce((x, y) => x + y, 0) / n, per = 60 / bpm, slack = Math.min(0.04, 0.15 / long), step = 0.002 / body;
  let best = null;
  for (let d = -slack; d <= slack; d += step) {
    const p = per * (1 + d);
    for (let o = -0.1; o <= 0.1; o += dt) {
      const first = (((at + o) % p) + p) % p;
      let s = 0, c = 0;
      for (let x = first; x < body - 0.05; x += p) { s += env[Math.round(x / dt)] || 0; c++; }
      s = s / c * (1 - Math.abs(d) / slack * 0.05 - Math.abs(o) * 0.5);
      if (!best || s > best.s) best = { s, bpm: 60 / p, at: at + o };
    }
  }
  return best.s > mean * 2 ? { bpm: best.bpm, at: Math.max(0, best.at - 0.004) } : { bpm, at };       // just before the hit
}
export const keepClip = (id, clip) => { recent.delete(id); recent.set(id, Promise.resolve(clip)); trim(); };
export function clipOf(store, id) {
  if (!recent.has(id)) { const p = store.get(id); recent.set(id, p); p.catch(() => recent.delete(id)); trim(); }
  return recent.get(id);
}
function trim() { while (recent.size > 3) recent.delete(recent.keys().next().value); }
