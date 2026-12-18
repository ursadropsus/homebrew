// What a campfire sounds like: a low roar, hiss, crackle, crickets around you, wind in the trees and now and then an owl.
// Everything is made here, nothing is recorded, and it never repeats. onPop(strength) tells the picture to throw sparks.
const rnd = (a, b) => a + Math.random() * (b - a);

function buffer(ac, sec, fill, ch = 1) {
  const b = ac.createBuffer(ch, Math.ceil(ac.sampleRate * sec), ac.sampleRate);
  for (let c = 0; c < ch; c++) fill(b.getChannelData(c), ac.sampleRate);
  return b;
}
// noise that loops without a seam: the end fades into the start
const noise = (ac, sec, brown) => buffer(ac, sec, (x, sr) => {
  const n = x.length, f = Math.round(sr * 0.5), y = new Float32Array(n + f);
  let v = 0;
  for (let i = 0; i < y.length; i++) { const w = Math.random() * 2 - 1; v = brown ? (v + 0.02 * w) / 1.02 : w; y[i] = brown ? v * 3.5 : w; }
  for (let i = 0; i < n; i++) { const k = i < f ? i / f : 1; x[i] = y[i] * Math.sqrt(k) + (k < 1 ? y[n + i] * Math.sqrt(1 - k) : 0); }
}, 2);
// wood snapping: a click, a short rattle and a knock
const snap = (ac, big) => buffer(ac, big ? 0.16 : 0.03, (x, sr) => {
  const hz = big ? rnd(500, 1300) : rnd(1800, 5200), fall = big ? rnd(0.010, 0.022) : rnd(0.0012, 0.004);
  let lo = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / sr, w = Math.random() * 2 - 1; lo += (w - lo) * 0.5;
    x[i] = (lo * Math.exp(-t / fall) + Math.sin(6.283 * hz * t) * Math.exp(-t / (fall * 0.6)) * 0.5 + (big ? (Math.random() < 0.004 ? w * 2 : 0) * Math.exp(-t / 0.05) : 0)) * Math.min(1, i / 8) * Math.min(1, (x.length - i) / 60);
  }
});
const cricket = (ac, hz, beats) => buffer(ac, beats * 0.034 + 0.02, (x, sr) => {
  for (let i = 0; i < x.length; i++) { const t = i / sr, k = t / 0.034, p = k % 1; if (k < beats) x[i] = Math.sin(6.283 * hz * t) * Math.sin(Math.PI * Math.min(1, p / 0.62)) ** 2 * (0.6 + 0.4 * k / beats); }
});
// "hoo, hu-hoo", from far away: every call comes back a few times, softer and duller, from the hills
const owl = ac => buffer(ac, 2.9, (x, sr) => {
  const calls = [[0, 0.34, 372], [0.62, 0.13, 362], [0.82, 0.62, 350]], y = new Float32Array(x.length);
  for (const [at, len, hz] of calls) for (let i = 0; i < len * sr; i++) { const t = i / sr, e = Math.sin(Math.PI * Math.min(1, t / len)) ** 1.2, a = 6.283 * hz * t * (1 + 0.012 * Math.sin(t * 5)); y[Math.round(at * sr) + i] += (Math.sin(a) + 0.12 * Math.sin(2 * a)) * e; }
  for (const [late, g, dull] of [[0, 1, 0.9], [0.19, 0.30, 0.25], [0.37, 0.22, 0.16], [0.71, 0.15, 0.10], [1.15, 0.09, 0.07]]) { let v = 0; for (let i = Math.round(late * sr), j = 0; i < x.length; i++, j++) { v += (y[j] - v) * dull; x[i] += v * g; } }
});

export function campfire(ac, out, onPop = () => {}) {
  const all = [], gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filter = (type, f, to, Q = -3) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; b.connect(to); return b; };
  const loop = (buf, to, rate = 1) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * buf.duration); all.push(s); return s; };
  const once = (buf, t, vol, pan, to = out, rate = 1) => {
    const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
    s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; p.pan.value = pan; s.connect(g).connect(p).connect(to); s.start(t); s.onended = () => p.disconnect();
  };
  const brown = noise(ac, 6.1, true), white = noise(ac, 4.3, false);
  const roar = gain(0.5, out), hiss = gain(0.012, out), wind = gain(0.02, out);
  loop(brown, filter('highpass', 45, filter('lowpass', 320, roar)));
  loop(white, filter('highpass', 2600, filter('lowpass', 8000, hiss)));
  const leaves = filter('bandpass', 620, wind, 0.6); loop(white, leaves, 0.83);
  const small = Array.from({ length: 14 }, () => snap(ac, false)), large = Array.from({ length: 8 }, () => snap(ac, true));
  const singers = [[4350, 3, -0.7, 0.007, 1.05], [4720, 3, 0.8, 0.005, 1.32], [3980, 4, 0.25, 0.0035, 1.7]].map(([hz, n, pan, vol, every]) => ({ buf: cricket(ac, hz, n), pan, vol, every, next: 0, rest: rnd(5, 30) }));
  const call = owl(ac), far = filter('lowpass', 900, out);
  let t = ac.currentTime + 0.1, busy = 0.5, drift = 0, nextOwl = t + rnd(25, 60);
  const timers = new Set();
  // hands out what happens up to a moment a little ahead, like the rack's clock
  function tick() {
    const now = ac.currentTime, until = now + 0.4;
    if (t < now) t = now + 0.02;                                    // after a pause, carry on from here
    while (t < until) {
      busy = Math.min(1, Math.max(0.12, busy + rnd(-0.07, 0.07)));  // crackling comes and goes
      t += -Math.log(1 - Math.random()) / (3 + 17 * busy * busy);
      if (Math.random() < 0.055) {
        const v = rnd(0.25, 1) ** 1.5; once(large[Math.random() * 8 | 0], t, 0.22 * v, rnd(-0.1, 0.35), out, rnd(0.8, 1.3));
        for (let i = 0, k = t; i < v * 7; i++) once(small[Math.random() * 14 | 0], k += rnd(0.01, 0.07), 0.07 * v * Math.random(), rnd(-0.2, 0.45), out, rnd(0.7, 1.5));
        const id = setTimeout(() => { timers.delete(id); onPop(v); }, Math.max(0, (t - now) * 1000)); timers.add(id);
      } else once(small[Math.random() * 14 | 0], t, 0.11 * Math.random() ** 2.5 + 0.004, rnd(-0.25, 0.5), out, rnd(0.7, 1.6));
    }
    for (const s of singers) {
      if (s.next < now) s.next = now + rnd(0.05, 0.5);
      for (; s.next < until; s.next += s.every * rnd(0.97, 1.03)) { if ((s.rest -= s.every) < 0) { s.next += rnd(2, 9); s.rest = rnd(8, 45); } once(s.buf, s.next, s.vol, s.pan, out, 1); }
    }
    if (nextOwl < now) { once(call, now + 0.1, 0.028, rnd(-0.8, 0.8), far, rnd(0.94, 1.06)); nextOwl = now + rnd(50, 140); }
    if ((drift -= 1) < 0) {                                         // the air moves every few seconds
      drift = 12; const w = Math.random();
      roar.gain.setTargetAtTime(0.35 + 0.3 * busy + 0.1 * w, now, 1.2); hiss.gain.setTargetAtTime(0.006 + 0.012 * busy, now, 1.5);
      wind.gain.setTargetAtTime(0.008 + 0.05 * w * w, now, 2.2); leaves.frequency.setTargetAtTime(420 + 500 * w, now, 2.5);
    }
  }
  const timer = setInterval(() => { if (ac.state === 'running') tick(); }, 150);
  return { dispose() { clearInterval(timer); timers.forEach(clearTimeout); for (const s of all) { s.stop(); s.disconnect(); } } };
}
