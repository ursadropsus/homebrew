// What the MIXING DESK knows about the sound: how loud every channel is, in which part of hearing it sits, and who covers whom. And its OTHER EARS,
// which change only what comes out of the speakers, never a recording. Nothing of this is there while the desk is shut.
// Channels are measured before pan and fader (Channel.pre) and their fader is worked in by numbers, so a move shows at once and a muted one is known too.
export const ZONES = ['RUMBLE', 'BASS', 'BODY', 'MUD', 'MIDDLE', 'VOICE', 'BITE', 'AIR'], EDGES = [20, 55, 130, 280, 500, 1000, 3000, 7000, 20000];
export const BANDS = 60, hzOf = b => 27.5 * 2 ** (b / 6), bandOf = hz => 6 * Math.log2(hz / 27.5);      // bands of two half-tones
const SIZE = 8192, WINDOW = .3046;      // the analyser's Blackman window: its mean square
const zoneOf = Array.from({ length: BANDS }, (_, b) => Math.max(0, EDGES.findIndex((e, k) => hzOf(b + .5) < EDGES[k + 1])));
export const db = x => 10 * Math.log10(x + 1e-12), lufs = x => db(x) - .691;
// how much each pitch counts for loudness (ITU-R BS.1770: a high shelf and a low cut), as power
const shape = (b, a, w) => { const re = k => k[0] + k[1] * Math.cos(w) + k[2] * Math.cos(2 * w), im = k => -(k[1] * Math.sin(w) + k[2] * Math.sin(2 * w)); return (re(b) ** 2 + im(b) ** 2) / (re(a) ** 2 + im(a) ** 2); };
export const counts = hz => { const w = 2 * Math.PI * hz / 48000; return w > Math.PI ? 1 : shape([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], w) * shape([1, -2, 1], [1, -1.99004745483398, .99007225036621], w); };

export function createListen(studio) {
  const ears = new Map(), bins = new Float32Array(SIZE / 2); let weigh = null, steps = null, from = null, next = 0, before = 0;
  const blank = () => ({ now: new Float64Array(BANDS), slow: new Float64Array(BANDS), loud: 0, moment: 0, heard: 0, idle: 0, soft: 0, want: new Float64Array(8), lost: new Float64Array(8), bars: [], sum: 0, n: 0 });
  const gain = ch => (studio.hushed(ch.p) ? 0 : ch.p.level.value ** 4), fader = ch => ch.p.level.value ** 4;      // as power: the fader is a square already
  function tune(ac) {      // which bins make up a band, and how much each counts
    const per = ac.sampleRate / SIZE; from = ac.sampleRate; weigh = Float64Array.from({ length: SIZE / 2 }, (_, k) => counts(k * per));
    steps = Array.from({ length: BANDS }, (_, b) => { const out = [], a = hzOf(b) / per + .5, z = hzOf(b + 1) / per + .5; for (let k = Math.floor(a); k < z && k < SIZE / 2; k++) out.push([k, Math.min(k + 1, z) - Math.max(k, a)]); return out; });
  }
  function ear(ch) {
    let e = ears.get(ch.id);
    if (!ch.dev?.pre) return e ?? null;
    if (!e || e.dev !== ch.dev) { e?.tap?.disconnect(); const tap = studio.ac.createAnalyser(); tap.fftSize = SIZE; tap.smoothingTimeConstant = 0; ch.dev.pre.connect(tap); ears.set(ch.id, e = { ...(e ?? blank()), dev: ch.dev, tap }); }
    return e;
  }
  function look(ch, dt) {
    const e = ear(ch); if (!e) return; e.tap.getFloatFrequencyData(bins);
    const pow = k => (bins[k] > -140 ? 10 ** (bins[k] / 10) * 2 / WINDOW : 0);
    let loud = 0; for (let k = 2; k < SIZE / 2; k++) if (bins[k] > -110) loud += pow(k) * weigh[k];
    const k = 1 - Math.exp(-dt / 3); e.moment = loud;
    for (let b = 0; b < BANDS; b++) { let s = 0; for (const [i, part] of steps[b]) s += pow(i) * part; e.now[b] = s; }
    const on = loud > 1e-7, low = loud <= e.loud * .01; e.idle = on ? 0 : e.idle + dt; e.soft = on && low ? e.soft + dt : 0;
    if (on && (!low || e.soft > 3)) {      // a pause says nothing about how loud somebody plays; but somebody who stays softer does
      const q = e.heard ? k : 1; e.loud += (loud - e.loud) * q; for (let b = 0; b < BANDS; b++) e.slow[b] += (e.now[b] - e.slow[b]) * q; e.heard += dt; e.at = performance.now();
    }
    e.sum += loud * gain(ch); e.n++;
  }
  // who can be made out where: a sound counts as covered in a band where all the others together are four times as strong
  const near = (a, b) => a[b] * .5 + (a[b - 1] ?? 0) * .25 + (a[b + 1] ?? 0) * .25;
  function weighUp(dt) {
    const list = studio.channels.map(c => [ears.get(c.id), gain(c)]).filter(q => q[0]), all = new Float64Array(BANDS), fade = Math.exp(-dt / 5);
    for (const [e, g] of list) for (let b = 0; b < BANDS; b++) all[b] += e.now[b] * g;
    for (const [e, g] of list) {
      if (!g) { e.want.fill(0); e.lost.fill(0); continue; } const want = new Float64Array(8), lost = new Float64Array(8); let any = 0;
      for (let b = 0; b < BANDS; b++) { const own = near(e.now, b) * g; if (own < 3e-9) continue; const w = own ** .3, z = zoneOf[b]; want[z] += w; any += w; if (near(all, b) - own > 4 * own) lost[z] += w; }
      if (any) for (let z = 0; z < 8; z++) { e.want[z] = e.want[z] * fade + want[z]; e.lost[z] = e.lost[z] * fade + lost[z]; }
    }
  }
  let bar = null, last = 0;
  return {
    // once a frame: two channels are looked at each time, so all sixteen about five times a second and none of it in one go
    tick(now) {
      if (!studio.running || !studio.ac) { before = 0; return; }
      if (from !== studio.ac.sampleRate) tune(studio.ac);
      const list = studio.channels, n = list.length; if (!n) return;
      const dt = before ? Math.min(.2, (now - before) / 1000) : .03; before = now;
      for (let i = 0; i < Math.min(n, Math.max(2, Math.ceil(n / 6))); i++) look(list[next++ % n], dt * Math.max(1, n / Math.max(2, Math.ceil(n / 6))));
      if (now - last > 90) { weighUp(last ? Math.min(.4, (now - last) / 1000) : .1); last = now; }
      const at = Math.floor(studio.position(studio.ac.currentTime) / 16);
      if (at !== bar) { if (bar != null) for (const e of ears.values()) { if (e.n) e.bars.push(e.sum / e.n); if (e.bars.length > 8) e.bars.shift(); e.sum = e.n = 0; } bar = at; }
      for (const [id, e] of ears) if (!list.some(c => c.id === id)) { e.tap.disconnect(); ears.delete(id); }
    },
    // is it there at all: fader not at the bottom, not muted, and something came from it in the last seconds. Whoever isn't can't be buried, or be too quiet
    there: ch => { const e = ears.get(ch.id); return !!e && e.heard > .4 && e.idle < 8 && gain(ch) > 0; },
    gain, fader, of: ch => ears.get(ch.id) ?? null,
    // how loud a channel is in the mix, in LUFS: as its fader stands, also when it's muted. null = not heard yet
    loud: ch => { const e = ears.get(ch.id); return e?.heard > .4 ? lufs(e.loud) + db(fader(ch)) : null; },
    bare: ch => { const e = ears.get(ch.id); return e?.heard > .4 ? lufs(e.loud) : null; },
    moment: ch => { const e = ears.get(ch.id); return e && studio.running ? lufs(e.moment) + db(gain(ch)) : -99; },
    bars: ch => (ears.get(ch.id)?.bars ?? []).map(lufs),
    // one channel in the eight parts of hearing: [{ db, lost: 0..1 }]
    zones(ch) { const e = ears.get(ch.id), out = Array.from({ length: 8 }, () => ({ db: 0, lost: 0 })); if (!e?.heard) return out.map(() => ({ db: -99, lost: 0 })); const g = fader(ch); for (let b = 0; b < BANDS; b++) out[zoneOf[b]].db += e.slow[b] * g; return out.map((q, z) => ({ db: db(q.db), lost: e.want[z] > .02 ? e.lost[z] / e.want[z] : 0 })); },
    spectrum(ch) { const e = ears.get(ch.id), g = fader(ch); return e ? Array.from(e.slow, x => x * g) : null; },
    fresh(ch) { const e = ears.get(ch.id), g = fader(ch); return e && studio.running ? Array.from(e.now, x => x * g) : null; },
    others(ch) { const out = new Float64Array(BANDS); for (const c of studio.channels) { const e = ears.get(c.id), g = gain(c); if (c !== ch && e && g) for (let b = 0; b < BANDS; b++) out[b] += e.slow[b] * g; } return [...out]; },
    // how loud the whole would be with other faders ({ ch1: { level, mute... } }): what each channel sounds like is known
    guess(mix) { const solo = studio.channels.some(c => (mix[c.id] ?? { solo: c.p.solo.base }).solo); let s = 0; for (const c of studio.channels) { const e = ears.get(c.id), v = mix[c.id] ?? Object.fromEntries(Object.entries(c.p).map(([k, p]) => [k, p.base])); if (e?.heard && (solo ? v.solo : !v.mute)) s += e.loud * v.level ** 4; } return lufs(s); },
    stop() { for (const e of ears.values()) e.tap?.disconnect(); ears.clear(); bar = null; before = last = 0; },
  };
}

// OTHER EARS: between the output stage and the speakers. quiet = nearly nothing, so one hears who is left; mono = both sides as one; phone = its small speaker.
// `even` = how much is taken away so that two mixes are compared at the same loudness; `spot(ch, lo, hi)` = only that channel, only that range
export function createEars(studio) {
  let made = null; const now = { quiet: false, mono: false, phone: false, even: 0 };
  function make() {
    if (made || !studio.ac) return made;
    const ac = studio.ac, end = studio.master.dev.analyser, g = (v, one) => { const n = ac.createGain(); n.gain.value = v; if (one) { n.channelCount = 1; n.channelCountMode = 'explicit'; } return n; }, f = (type, hz, q, gain = 0) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; n.gain.value = gain; return n; };
    const full = g(1), one = g(1, true), mono = g(0), phone = g(0), out = g(1), mix = g(1), a = f('highpass', 420, 0), b = f('highpass', 420, 0), c = f('peaking', 2400, .8, 5), d = f('lowpass', 8500, 0);
    const inn = g(1); const spot = g(0), low = [f('highpass', 100, 0), f('highpass', 100, 0)], high = [f('lowpass', 1000, 0), f('lowpass', 1000, 0)];
    end.connect(mix).connect(inn); inn.connect(full).connect(out); inn.connect(one); one.connect(mono).connect(out); one.connect(a).connect(b).connect(c).connect(d).connect(phone).connect(out);
    low[0].connect(low[1]).connect(high[0]).connect(high[1]).connect(spot).connect(out);
    out.connect(ac.destination); end.disconnect(ac.destination);
    return (made = { full, mono, phone, out, mix, inn, spot, low, high });
  }
  const to = (p, v, t = .025) => p.setTargetAtTime(v, studio.ac.currentTime, t);
  let held = null, other = null;
  function apply() {
    if (!made && !now.quiet && !now.mono && !now.phone && !now.even && !held && !other) return; if (!make()) return; const { quiet, mono, phone, even } = now;
    to(made.full.gain, mono || phone ? 0 : 1); to(made.mono.gain, mono && !phone ? 1 : 0); to(made.phone.gain, phone ? 1.3 : 0);
    to(made.out.gain, 10 ** ((even + (quiet ? -24 : 0)) / 20), .04); to(made.mix.gain, held || other ? 0 : 1); to(made.spot.gain, held ? 1 : 0);
  }
  return {
    now, set(what) { Object.assign(now, what); apply(); },
    spot(ch, lo, hi) {
      if (held) { try { held.disconnect(made?.low[0]); } catch {} held = null; }
      if (ch?.dev && make()) { held = ch.dev.outs.out.node; for (const n of made.low) n.frequency.setValueAtTime(Math.max(10, lo), studio.ac.currentTime); for (const n of made.high) n.frequency.setValueAtTime(Math.min(hi, studio.ac.sampleRate / 2.1), studio.ac.currentTime); held.connect(made.low[0]); }
      apply();
    },
    // something else than the mix (the MASTERING DESK: a song to compare with, or only what a stage changes); null = the mix again
    instead(node) { if (other === node) return; if (other) { const was = other; try { was.disconnect(made.inn); } catch {} } other = node; if (node && make()) node.connect(made.inn); apply(); },
    clear() { this.instead(null); Object.assign(now, { quiet: false, mono: false, phone: false, even: 0 }); this.spot(null); },
  };
}
