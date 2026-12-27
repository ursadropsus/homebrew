// Renders a whole studio rack without a speaker, the same way every time.
// The studio itself doesn't know: while a render runs, this page's AudioContext is an offline one, and its timers, clock and
// chance are ours. The offline context stops every HOP frames; there we let the page's timers run up to that moment, and wait
// until the worklets have had every message. So notes, LFOs and chance fall where they would live, only faster and repeatable.
// Only for a page of its own (lab/room.html): a studio that is playing here would lose its timers.
import { Studio, isSource, isEffect, splitId } from '../../instruments/studio/studio.js';
import { getParam } from '../../kit/params.js';
import { createConductor } from '../../instruments/studio/demo.js';
import { createPassages } from '../../instruments/studio/passages.js';
import { storeKey } from '../../instruments/studio/modes.js';

const HOP = 512, MOST = 30;      // frames between stops; stems (mono) that fit beside the mix
const real = { AudioContext: window.AudioContext, setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window),
  setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window), now: performance.now.bind(performance), random: Math.random };
const rest = ms => new Promise(r => real.setTimeout(r, ms));
export const dice = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// the page's timers on a clock of ours (ms)
let id = 1;      // never the same twice: a rack that is cleared away must not stop a timer of the next one
function clockwork() {
  let now = 0; const list = new Map(), off = i => list.delete(i);
  const add = (every, fn, ms = 0, ...args) => { ms = Math.max(0, +ms || 0); list.set(++id, { at: now + ms, every: every ? Math.max(1, ms) : 0, fn: () => fn(...args) }); return id; };
  return {
    get now() { return now; },
    install() { Object.assign(window, { setTimeout: (f, ms, ...a) => add(false, f, ms, ...a), setInterval: (f, ms, ...a) => add(true, f, ms, ...a), clearTimeout: off, clearInterval: off }); performance.now = () => now; },
    remove() { Object.assign(window, { setTimeout: real.setTimeout, setInterval: real.setInterval, clearTimeout: real.clearTimeout, clearInterval: real.clearInterval }); delete performance.now; list.clear(); },
    // everything due up to `to`, in order, each with the clock at its own time
    run(to, failed) {
      for (let n = 0; n < 20000; n++) {
        let next = null, key; for (const [k, x] of list) if (x.at <= to && (!next || x.at < next.at)) { next = x; key = k; }
        if (!next) break;
        now = Math.max(now, next.at); if (next.every) next.at += next.every; else list.delete(key);
        try { next.fn(); } catch (e) { failed(e); }
      }
      now = Math.max(now, to);
    },
  };
}

const GATE = `const dice = ${dice}; registerProcessor('room-gate', class extends AudioWorkletProcessor {
  constructor(o) { super(); Math.random = dice(o.processorOptions.seed); this.port.onmessage = e => this.port.postMessage(e.data); }
  process() { return true; } });`;

const RING = 0.35;      // s
let busy = Promise.resolve();
// rack: a rack doc. bars: how many to keep, after `lead` bars to settle. tail: seconds after the last bar, with the rack stopped.
// stems: also what each module sends out of its OUT (mono). play: [[bar, who, note (60 = middle C), beats, how loud 0..1]]. turn: [[bar, 'puff1.cutoff', value]].
// ring: like tail, but nobody is muted: no more steps, notes let go, sources fade within RING, and what effects still hold rings on.
// before: the mix as it is before the output stage's tone and compressor (a JAR goes through those again). far(0..1): told how far it is. demo: an entry of DEMOS: its score plays the rack (one in passages: from `first` on, as if nobody called). → { rate, l, r, stems: { id: Float32Array }, seconds, bars, tempo, notes, hits, said: chords by half bar, errors, took, doc }
export function render(rack, options = {}) { const job = busy.then(() => run(rack, options)); busy = job.catch(() => {}); return job; }

async function run(rack, { bars = 8, lead = 0, tail = 0, stems = true, seed = 1, rate = 48000, play = [], turn = [], demo = null, wait = 20, far = null, before = false, ring = 0 } = {}) {
  const began = real.now(), clock = clockwork(), errors = [], fail = e => { const m = String(e?.message ?? e); if (!errors.includes(m)) errors.push(m); };
  if (demo) { rack = demo.rack; bars = Math.min(bars, demo.bars); }
  const studio = new Studio({ space: storeKey('') }), tempo = rack.panel?.tempo ?? studio.tempo.default, bar = 240 / tempo;
  const long = 0.06 + (lead + bars) * bar + (tail || ring), wrong = e => fail(e.reason ?? e.error ?? e.message);
  let ac;
  addEventListener('unhandledrejection', wrong); addEventListener('error', wrong);
  try {
    let fetching = 0; const get = studio.samples.get.bind(studio.samples); studio.samples.get = id => { fetching++; return get(id).finally(() => { fetching--; }); };      // the player's own recordings
    studio.load(structuredClone(rack));
    const ids = [...studio.inst.values()].filter(i => isSource(i.type) || isEffect(i.type)).map(i => i.id), list = stems ? ids.slice(0, MOST) : [];
    ac = new OfflineAudioContext(2 + list.length, Math.ceil(long * rate), rate);
    const halt = OfflineAudioContext.prototype.suspend.bind(ac), go = OfflineAudioContext.prototype.resume.bind(ac), end = ac.destination;
    // what the studio plugs into the speakers lands in `out`; the real end takes the mix and the stems side by side
    const out = ac.createGain(), join = ac.createChannelMerger(2 + list.length), two = ac.createChannelSplitter(2);
    out.channelCount = 2; out.channelCountMode = 'explicit'; end.channelCount = 2 + list.length; end.channelInterpretation = 'discrete';
    out.connect(two); two.connect(join, 0, 0); two.connect(join, 1, 1); join.connect(end);
    Object.defineProperty(ac, 'destination', { value: out }); ac.resume = async () => {}; ac.suspend = async () => {};
    const url = URL.createObjectURL(new Blob([GATE], { type: 'text/javascript' }));
    await ac.audioWorklet.addModule(url); URL.revokeObjectURL(url);
    const gate = new AudioWorkletNode(ac, 'room-gate', { processorOptions: { seed } }), quiet = ac.createGain(); quiet.gain.value = 0; gate.connect(quiet).connect(out);
    let asked = 0; const waits = new Map(); gate.port.onmessage = e => { waits.get(e.data)?.(); waits.delete(e.data); };
    const passed = () => new Promise(r => { waits.set(++asked, r); gate.port.postMessage(asked); });

    Math.random = dice(seed); clock.install(); window.AudioContext = function () { return ac; };
    const ready = (studio._init = studio.init()); await ready; window.AudioContext = real.AudioContext;
    // recordings, tapes and clips come from the network: wait for them, with the page's timers running at their real pace
    const missing = () => fetching > 0 || [...studio.inst.values()].some(i => i.dev?.loading === true || Object.values(i.dev?.parts ?? {}).some(p => p.loading === 'on its way'));
    let seated = !demo?.ready; if (demo?.ready) demo.ready(studio).then(() => (seated = true), fail);
    // How long that takes differs, so chance stands still meanwhile and the clock then goes on to a round 600 ms (all intervals are
    // back at their start there), or the same seed would give another take
    Math.random = () => 0.5;
    for (let ms = 0; ms < 200 || ((missing() || !seated) && ms < wait * 1000); ms += 10) { await rest(10); clock.run(clock.now + 10, fail); }
    if (missing() || !seated) fail('a recording was not there in time');
    clock.run(Math.ceil(clock.now / 600) * 600, fail);
    Math.random = dice(seed + 1000);
    await studio.start();
    if (before) { out.disconnect(two); quiet.connect(two); studio.master.dev.ins.return.node.connect(two); }

    const notes = [], hits = [], open = new Map(), from = clock.now;
    studio.addEventListener('sent', e => notes.push({ ...e.detail }));
    studio.addEventListener('struck', e => hits.push({ ...e.detail }));
    // notes and knobs asked for, by bar
    const score = demo?.passages ? createPassages(studio, demo) : createConductor(studio, demo ?? { score: turn.map(([at, id, v]) => ({ at: Math.floor(at), id, v })).reduce((all, x) => { const c = all.find(c => c.at === x.at + lead); if (c) c.set[x.id] = x.v; else all.push({ at: x.at + lead, set: { [x.id]: x.v }, turn: {} }); return all; }, []),
      bars: lead + bars, page: () => ({ set: {} }), notes: play.map(([at, who, note, beats, loud = 0.8]) => [Math.round((at + lead) * 16), who, note, beats * 4, loud]) }, {});
    const said = []; let one = 0.06; studio.conductor = { step(s, t, dur) { if (s === 0) one = t; score.step(s, t, dur); const half = s / 8 - lead * 2; if (Number.isInteger(half) && half >= 0) said[half] = studio.chordFor(null, s)?.chord ?? null; }, stop: () => score.stop?.() };
    list.forEach((id, i) => { const node = studio.inst.get(id)?.dev?.outs?.out?.node; if (!node) return; const g = ac.createGain(); g.channelCount = 1; g.channelCountMode = 'explicit'; node.connect(g); g.connect(join, 0, 2 + i); });

    if (ring) studio.lastStep = (lead + bars) * 16;
    const stop = (lead + bars) * bar + 0.06; let stopped = false;
    const step = async () => {
      const t = ac.currentTime; far?.(t / long); clock.run(from + t * 1000, fail);
      if (tail && !stopped && t >= stop) { stopped = true; studio.stop(); }
      if (ring && !stopped && t >= stop + one - 0.06) {
        stopped = true; for (const i of studio.inst.values()) i.dev?.allNotesOff?.();
        for (const c of studio.graph.cables) { const from = c.g && studio.inst.get(splitId(c.from.id ?? '')[0]); if (from && isSource(from.type)) { c.g.gain.setValueAtTime(1, t); c.g.gain.linearRampToValueAtTime(0, t + RING); } }
      }
      await passed();
    };
    await step();
    const chain = at => { if (at < ac.length) halt(at / rate).then(async () => { try { await step(); } catch (e) { fail(e); } chain(at + HOP); go(); }); };
    chain(HOP);
    const buf = await ac.startRendering(), skip = Math.round((0.06 + lead * bar) * rate), cut = c => buf.getChannelData(c).slice(skip);
    score.stop?.();
    const shift = x => ({ ...x, t: x.t - skip / rate });
    // late: how long after the start of what is given back its first step really falls (the clock begins on a round of its own)
    return { rate, tempo, bars, bar, late: one - 0.06, l: cut(0), r: cut(1), stems: Object.fromEntries(list.map((id, i) => [id, cut(2 + i)])), seconds: long - skip / rate, key: studio.home(), said, left: ids.slice(MOST),
      notes: notes.map(shift).filter(x => x.t >= -0.01), hits: hits.map(shift).filter(x => x.t >= -0.01), errors, took: +((real.now() - began) / 1000).toFixed(1), doc: studio.doc() };
  } finally {
    try { studio.conductor = null; studio.clear(); clock.run(clock.now + 400, () => {}); } catch {}      // still on our clock: modules take themselves apart a moment later
    clock.remove(); Math.random = real.random; window.AudioContext = real.AudioContext;
    removeEventListener('unhandledrejection', wrong); removeEventListener('error', wrong);
  }
}
export { getParam, splitId };
