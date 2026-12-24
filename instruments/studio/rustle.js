// The sounds of unwrapping (tree.js): paper, ribbon, cardboard, light, and what a box says when it is shaken. All computed, in an audio context of their own
// like the switch sounds (clicks.js), so never in a recording. What is heard through the box is only a hint: short, dull, never a tune. CLAUDE.md, PRESENTS
export function rustle() {
  let ac = null, out = null, hiss = null, rest = 0;
  const wake = () => {
    if (!ac) { ac = new AudioContext(); out = ac.createDynamicsCompressor(); out.threshold.value = -14; const g = ac.createGain(); g.gain.value = .8; out.connect(g).connect(ac.destination); hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const x = hiss.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    if (ac.state !== 'running') ac.resume(); clearTimeout(rest); rest = setTimeout(() => ac.suspend(), 12000); return ac.currentTime + .01;
  };
  const env = (t, a, v, d, to) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, d); g.connect(to); return g; };
  const air = (t, type, hz, q, a, v, d, to = out, slide) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = hiss; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(hz, t); if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + a + d * 3); s.connect(f).connect(env(t, a, v, d, to)); s.start(t, Math.random()); s.stop(t + a + d * 8 + .05); };
  const tone = (t, hz, a, v, d, to = out, type = 'sine') => { const o = ac.createOscillator(); o.type = type; o.frequency.value = hz; o.connect(env(t, a, v, d, to)); o.start(t); o.stop(t + a + d * 8 + .05); return o; };
  const pan = x => { const p = ac.createStereoPanner(); p.pan.value = (x - .5) * .8; p.connect(out); return p; }, walls = hz => { const f = ac.createBiquadFilter(), g = ac.createBiquadFilter(); f.type = g.type = 'lowpass'; f.frequency.value = g.frequency.value = hz; f.Q.value = g.Q.value = -3; f.connect(g).connect(out); return f; };
  const thud = (t, v) => { tone(t, 86 + Math.random() * 20, .002, .30 * v, .030); air(t, 'lowpass', 420, 0, .002, .35 * v, .022); };
  const INSIDE = {
    a(t) { const w = walls(1500), low = ac.createBiquadFilter(), hum = ac.createOscillator(), g = env(t, .10, .10, .16, w); hum.type = 'sawtooth'; hum.frequency.value = 110; low.type = 'bandpass'; low.Q.value = 34; low.frequency.setValueAtTime(660, t); low.frequency.linearRampToValueAtTime(990, t + .35); low.frequency.linearRampToValueAtTime(880, t + .55); const k = ac.createGain(); k.gain.value = 9; hum.connect(low).connect(k).connect(g); const s = ac.createGain(); s.gain.value = .35; hum.connect(s).connect(g); hum.start(t); hum.stop(t + 1.6); },
    b(t) { const w = walls(1300); let k = t; for (let i = 0; i < 6; i++) { air(k, 'bandpass', 900 + Math.random() * 500, 3, .001, .9, .010, w); tone(k, 190 + Math.random() * 60, .001, .16, .012, w); k += .055 + Math.random() * .06; } tone(k + .05, 1180, .002, .07, .20, w); },
    c(t) { const w = walls(1000); [[0, 196, .13], [.16, 233, .10], [.30, 175, .13]].forEach(([d, hz, v]) => { for (const [r, a] of [[1, 1], [1.02, .8], [2.72, .3]]) tone(t + d, hz * r, .004, v * a, .32, w); }); },
    // water, and glass in it
    d(t) { const w = walls(1700), slosh = (at, a, b, v) => { const f = ac.createBiquadFilter(), s = ac.createBufferSource(); s.buffer = hiss; f.type = 'bandpass'; f.Q.value = 2.4; f.frequency.setValueAtTime(a, at); f.frequency.linearRampToValueAtTime(b, at + .34); s.connect(f).connect(env(at, .12, v, .10, w)); s.start(at, Math.random()); s.stop(at + 1.2); }; slosh(t, 260, 620, .55); slosh(t + .30, 640, 240, .42); for (let i = 0; i < 3; i++) tone(t + .10 + i * .14, 520 + 260 * Math.random(), .012, .05, .022, w).frequency.exponentialRampToValueAtTime(1100, t + .20 + i * .14); tone(t + .05, 1460, .002, .05, .16, w); },
    // small cogs that run on for a moment, and one thin piece of steel
    e(t) { const w = walls(1900); let k = t; for (let i = 0; i < 9; i++) { air(k, 'bandpass', 1900 + 500 * (i % 2), 6, .001, .55 - i * .05, .005, w); k += .034 + i * .007; } for (const [r, a] of [[1, 1], [6.3, .25]]) tone(t + .20, 830.6 * r, .001, .09 * a, .30 / r ** .5, w); },
    // very little: something small and hard that slides from one side to the other
    f(t) { const w = walls(3200); for (const [d, v] of [[0, 1], [.13, .6], [.19, .35]]) { air(t + d, 'bandpass', 3100, 4, .001, .4 * v, .006, w); for (const [r, a] of [[1, 1], [2.4, .5], [3.9, .3]]) tone(t + d, 1730 * r * (1 + d * .1), .001, .06 * v * a, .035, w); } },
  };
  return {
    touch() { const t = wake(); air(t, 'bandpass', 2600, .8, .02, .05, .03); },
    shake(k) { const t = wake(), v = k === 'f' ? .4 : 1; thud(t, v); thud(t + .09, .7 * v); thud(t + .17, .45 * v); air(t, 'highpass', 2400, 0, .02, .05, .05); INSIDE[k]?.(t + .12); },
    lift() { const t = wake(); air(t, 'lowpass', 700, 0, .08, .12, .10); },
    creak(p) { const t = wake(); air(t, 'bandpass', 900 + 1400 * p, 7, .004, .05 + .09 * p, .012); },
    ribbon() { const t = wake(); air(t, 'bandpass', 700, 1.2, .16, .34, .09, out, 4200); thud(t + .30, .35); },
    rip(v, x) { const t = wake(), p = pan(x); for (let i = 0; i < 4 + v * 5; i++) air(t + i * .012 + Math.random() * .01, 'bandpass', 1500 + Math.random() * 3600, .9, .002, .22 * v * (.5 + Math.random()), .010 + Math.random() * .014, p); },
    lid() { const t = wake(); air(t, 'bandpass', 380, 1, .25, .22, .10, out, 900); thud(t + 1.15, .8); },
    light() { const t = wake(); [220, 330, 440, 554.4, 659.3, 987.8, 1318.5].forEach((hz, i) => { const g = env(t + i * .07, .5 + i * .05, .042 / (1 + i * .22), .75, out); for (const c of [-1.1, 1.1]) { const o = ac.createOscillator(); o.frequency.value = hz + c; o.connect(g); o.start(t + i * .07); o.stop(t + 7); } }); for (let i = 0; i < 16; i++) tone(t + .2 + i * .085 + Math.random() * .06, 1760 * 2 ** ([0, 2, 4, 7, 9, 12, 14][Math.random() * 7 | 0] / 12), .002, .012, .16); },
  };
}
