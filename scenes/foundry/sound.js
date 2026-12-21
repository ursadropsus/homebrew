// What the foundry sounds like at night: the furnaces' low roar, rain on a high iron roof, a hall so large that every
// knock of metal comes back from the far end, steam let off now and then, a chain that rattles. And a storm: onPop()
// tells the picture lightning strikes; the thunder follows a second or more later, the further away the longer.
import { rnd, buffer, noise, kit } from '../sound.js';

// metal struck far off: a few inharmonic partials that ring a while
const clang = (ac, hz) => buffer(ac, 2.2, (x, sr) => {
  for (const [r, v, fall] of [[1, 1, .7], [2.41, .5, .45], [3.87, .3, .3], [5.3, .18, .2]]) {
    const k = Math.exp(-1 / fall / sr), w = 2 * k * Math.cos(6.283 * hz * r / sr); let a = 0, b = -v * Math.sin(6.283 * hz * r / sr) / k;
    for (let i = 0; i < x.length; i++) { x[i] += a * Math.min(1, i / 30, (x.length - i) / 4000); const n = w * a - k * k * b; b = a; a = n; }
  }
});
// a chain: many small clicks, fewer and fewer
const rattle = ac => buffer(ac, 1.4, (x, sr) => {
  for (let j = 0; j < 46; j++) {
    const at = Math.floor(sr * 1.2 * (j / 46) ** 1.6), hz = rnd(2200, 4200), v = (1 - j / 46) * rnd(.4, 1);
    for (let i = 0; i < sr * .012 && at + i < x.length; i++) x[at + i] += Math.sin(6.283 * hz * i / sr) * Math.exp(-i / sr / .002) * v;
  }
});

export function foundry(ac, out, onPop = () => {}) {
  const { gain, filter, loop, once, stop } = kit(ac, out);
  const brown = noise(ac, 7.3, true), white = noise(ac, 5.3, false), timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, Math.max(0, ms)); timers.add(id); };
  // the furnaces: a roar that breathes
  const roar = gain(0.48, out), throat = filter('lowpass', 190, roar); loop(brown, filter('highpass', 30, throat));
  // rain on the roof, high above: a hush, and drops on iron in it
  const rain = gain(0.022, out), hush = filter('bandpass', 1500, rain, 0.35); loop(white, filter('highpass', 400, hush), 0.9);
  const tin = gain(0.006, out); loop(white, filter('highpass', 5000, filter('lowpass', 11000, tin)), 1.2);
  // a long hall: what is far away comes back again and again
  const hall = gain(1, out), far = filter('lowpass', 1800, hall);
  for (const [late, g, p] of [[0.13, 0.42, -0.6], [0.29, 0.34, 0.7], [0.47, 0.26, -0.3], [0.71, 0.19, 0.4], [1.05, 0.13, -0.5], [1.52, 0.08, 0.2]]) {
    const d = ac.createDelay(2), v = ac.createGain(), pan = ac.createStereoPanner(); d.delayTime.value = late; v.gain.value = g; pan.pan.value = p; far.connect(d).connect(v).connect(pan).connect(out);
  }
  const clangs = [clang(ac, 131), clang(ac, 197), clang(ac, 87)], chain = rattle(ac);

  function steam(t) {                                                                    // a valve opened for a few seconds
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(), len = rnd(2, 5);
    s.buffer = white; s.loop = true; f.type = 'highpass'; f.frequency.value = rnd(1800, 3200); f.Q.value = -3; p.pan.value = rnd(-0.7, 0.7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(rnd(0.010, 0.022), t + 0.15); g.gain.setTargetAtTime(0, t + len, 0.6);
    s.connect(f).connect(g).connect(p); p.connect(out); p.connect(far); s.start(t, rnd(0, 4)); s.stop(t + len + 4); s.onended = () => p.disconnect();
  }
  function thunder(t, near) {                                                            // a crack if it was close, then a long roll
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), len = rnd(5, 9);
    s.buffer = brown; s.loop = true; f.type = 'lowpass'; f.Q.value = -3; f.frequency.setValueAtTime(300 + 900 * near, t); f.frequency.setTargetAtTime(90, t + 0.3, 1.2);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 + 0.5 * near, t + 0.08 + 0.4 * (1 - near));
    for (let i = 0; i < 4; i++) g.gain.setTargetAtTime(rnd(0.2, 0.7) * (1 - i / 5), t + 0.6 + i * len / 5, 0.3);
    g.gain.setTargetAtTime(0, t + len * 0.8, len * 0.2);
    s.connect(f).connect(g).connect(out); s.start(t, rnd(0, 5)); s.stop(t + len * 2); s.onended = () => g.disconnect();
    if (near > 0.6) { const c = ac.createBufferSource(), h = ac.createBiquadFilter(), v = ac.createGain(); c.buffer = white; h.type = 'lowpass'; h.frequency.value = 2500; h.Q.value = -3;
      v.gain.setValueAtTime(0.09 * near, t); v.gain.setTargetAtTime(0, t + 0.02, 0.08); c.connect(h).connect(v).connect(out); c.start(t, rnd(0, 3)); c.stop(t + 1); c.onended = () => v.disconnect(); }
  }
  let next = ac.currentTime + rnd(3, 8), nextSteam = ac.currentTime + rnd(15, 40), nextStorm = ac.currentTime + rnd(15, 35), nextChain = ac.currentTime + rnd(20, 60), drift = 0;
  function step() {
    const now = ac.currentTime;
    if (next < now) { once(clangs[Math.floor(Math.random() * 3)], now + 0.05, rnd(0.004, 0.012), rnd(-0.6, 0.6), far, rnd(0.94, 1.06)); next = now + rnd(6, 22); }
    if (nextSteam < now) { steam(now + 0.05); nextSteam = now + rnd(30, 90); }
    if (nextChain < now) { once(chain, now + 0.05, 0.010, rnd(-0.5, 0.5), far); nextChain = now + rnd(40, 120); }
    if (nextStorm < now) {
      const near = Math.random() ** 1.5, v = 0.5 + 0.5 * near; onPop(v);
      thunder(now + 0.6 + 3.5 * (1 - near), near); nextStorm = now + rnd(25, 80);
    }
    if ((drift -= 1) < 0) {
      drift = 22; const a = Math.random(), b = Math.random();
      roar.gain.setTargetAtTime(0.36 + 0.22 * a, now, 3); throat.frequency.setTargetAtTime(150 + 90 * a, now, 3);
      rain.gain.setTargetAtTime(0.012 + 0.020 * b, now, 6); hush.frequency.setTargetAtTime(1100 + 900 * b, now, 6);
    }
  }
  const timer = setInterval(() => { if (ac.state === 'running') step(); }, 200);
  return { dispose() { clearInterval(timer); timers.forEach(clearTimeout); stop(); } };
}
