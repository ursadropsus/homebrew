// TRACK WORLD's song: a stretch of the rack, rendered once without a speaker (render.html, a hidden page of its own; the rack plays on meanwhile), taken apart (quarry.js) and played as a round.
// What one hears in there is this render, not the live rack: so the land and the sound are the same take, and nothing in the rack has to be touched.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// who sounds: a list of { ids, lead, tap: whose OUT is taken as its sound }. Sound that runs through another source (a row of TINY boxes) can't be told apart behind it: they are one
export function soundsOf(studio, isSource) {
  const all = [...studio.inst.values()].filter(i => isSource(i.type) && i.p.on?.value !== 0 && !studio.silent(i.id)), root = new Map(all.map(i => [i.id, i.id])), of = id => { while (root.get(id) !== id) id = root.get(id); return id; }, base = id => id.split(':')[0];
  for (const i of all) for (const u of studio.upstream(i.id)) if (root.has(base(u))) root.set(of(base(u)), of(i.id));
  const groups = new Map(); for (const i of all) { const r = of(i.id); groups.set(r, [...(groups.get(r) ?? []), i]); }
  return [...groups.entries()].map(([end, list]) => {
    // through its effects as far as nobody else goes through them too
    const own = new Set(list.map(i => i.id)); let tap = end;
    for (let n = 0; n < 12; n++) { const outs = studio.outsOf(tap), to = outs.length === 1 && studio.inst.has(outs[0]) ? outs[0] : null; if (!to || ![...studio.upstream(to)].every(u => own.has(base(u)))) break; own.add(to); tap = to; }
    return { ids: list.map(i => i.id), lead: list.find(i => i.id === end) ?? list[0], tap };
  });
}

let frame = null, kept = null;      // the hidden page; the last song, so that walking in again costs nothing
export function page() {
  return (frame ??= new Promise((ok, no) => {
    const f = document.createElement('iframe'); f.hidden = true; f.title = ''; f.tabIndex = -1; f.src = new URL('./render.html' + (new URLSearchParams(location.search).has('bench') ? '?bench' : ''), import.meta.url).href;      // (test runs have their own recordings)
    const late = setTimeout(() => { frame = null; f.remove(); no(new Error('the render page did not come')); }, 20000);
    addEventListener('message', function here(e) { if (e.source !== f.contentWindow || e.data?.world !== 'ready') return; removeEventListener('message', here); clearTimeout(late); ok(f.contentWindow); }); document.body.append(f);
  }));
}
// before the key is pressed: the hidden page comes, and renders a moment of this rack, so that code and recordings are there
let warmed = null;
export async function ahead(studio) {
  const doc = studio.doc(), key = doc.devices.map(d => d.type).join(); if (warmed === key || kept) return; warmed = key;
  try { await (await page()).rendered(JSON.parse(JSON.stringify(doc)), { bars: 0, stems: false, seed: 7 }); } catch { warmed = null; }      // then it comes when it's needed
}
// far(0..1): told how far it is, all of it together. → { sounds, bars, bar (s), cells, rate, stems, gains, restL, restR, rock, rows, seconds }
export async function songOf(studio, isSource, far = () => {}) {
  const doc = studio.doc(), sounds = soundsOf(studio, isSource), key = JSON.stringify([doc, sounds.map(s => s.tap)]); if (kept?.key === key) return kept;
  const bar = 240 / (doc.panel?.tempo ?? 90), bars = clamp(Math.round(44 / bar / 4) * 4, 4, 32), there = await page(); far(0.06); const o = await there.rendered(JSON.parse(JSON.stringify(doc)), { bars: bars + 0.125, lead: 1, seed: 7, far: k => far(0.10 + 0.82 * k) }); far(0.93);
  const has = sounds.filter(s => o.stems[s.tap] && o.stems[s.tap].some(v => Math.abs(v) > 1e-4)), cells = bars * 16, worker = new Worker(new URL('./quarry.js', import.meta.url));
  const cut = await new Promise((ok, no) => { worker.onmessage = e => ok(e.data); worker.onerror = e => no(new Error(e.message)); worker.postMessage({ l: o.l, r: o.r, rate: o.rate, long: Math.round(bars * o.bar * o.rate), cells, stems: has.map(s => o.stems[s.tap]) }); }).finally(() => worker.terminate());
  far(1); return (kept = { key, sounds: has, bars, bar: o.bar, cells, rate: o.rate, seconds: bars * o.bar, errors: o.errors, took: o.took, ...cut });
}

// the round, every sound with a place of its own: how loud, how dull, which side. A context of its own, so nothing of this can get into the rack or a recording
export class Round {
  constructor(song) {
    const ac = this.ac = new AudioContext({ sampleRate: song.rate }), out = this.out = ac.createGain(); this.song = song; out.gain.value = 0; out.connect(ac.destination); this.strips = [];
    const two = (a, b) => { const buf = ac.createBuffer(b ? 2 : 1, a.length, song.rate); buf.copyToChannel(a, 0); if (b) buf.copyToChannel(b, 1); const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; return s; };
    const strip = (src, l, r) => {
      const dull = ac.createBiquadFilter(), side = ac.createStereoPanner(), loud = ac.createGain(); dull.type = 'lowpass'; dull.Q.value = -3; dull.frequency.value = 20000; dull.channelCount = 2; dull.channelCountMode = 'explicit';
      if (l == null) src.connect(dull); else { const j = ac.createChannelMerger(2); [l, r].forEach((g, i) => { const n = ac.createGain(); n.gain.value = g; src.connect(n); n.connect(j, 0, i); }); j.connect(dull); }
      dull.connect(side).connect(loud).connect(out); this.strips.push({ src, dull, side, loud });
    };
    song.stems.forEach((s, i) => strip(two(s), ...song.gains[i])); strip(two(song.restL, song.restR));      // the last one is the rest
  }
  start() { const t = this.from = this.ac.currentTime + 0.12; for (const s of this.strips) s.src.start(t); this.out.gain.setTargetAtTime(1, t, 0.4); this.ac.resume(); }
  // where the song is, 0..1, as it is heard
  get at() { const t = this.ac.currentTime - (this.ac.outputLatency || 0) - this.from, L = this.song.seconds; return t < 0 ? 0 : (t % L) / L; }
  set(i, loud, side, hz) { const s = this.strips[i], t = this.ac.currentTime; s.loud.gain.setTargetAtTime(loud, t, 0.12); s.side.pan.setTargetAtTime(side, t, 0.12); s.dull.frequency.setTargetAtTime(hz, t, 0.12); }
  close() { this.out.gain.setTargetAtTime(0, this.ac.currentTime, 0.08); setTimeout(() => this.ac.close(), 500); }
}
