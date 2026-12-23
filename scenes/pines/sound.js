// What a clearing in deep snow sounds like: next to nothing. A breath of wind high up, snow falling on snow, now and then a branch lets go of its load (onPop:
// the picture lets it fall), the glass on the tree touching, and far away the ice of a lake, which sings when it cracks. All of it made here.
import { rnd, buffer, noise, kit } from '../sound.js';

// two baubles touch: a few thin glass tones
const glass = ac => buffer(ac, 1.1, (x, sr) => { const f = rnd(2300, 3900), t = [[1, 1, 7], [1.52, .5, 10], [2.36, .35, 14], [3.1, .16, 20]].map(([r, a, d]) => [6.283 * f * r * rnd(.99, 1.01), a, d]); for (let i = 0; i < x.length; i++) { const s = i / sr; let v = 0; for (const [w, a, d] of t) v += Math.sin(w * s) * a * Math.exp(-s * d); x[i] = v * .4 * Math.min(1, i / 30); } });
// a load of snow slides off and lands: a hiss that ends in a soft thump
const slide = ac => buffer(ac, 1.5, (x, sr) => { let a = 0, b = 0; const land = rnd(.55, .8); for (let i = 0; i < x.length; i++) { const t = i / sr, w = Math.random() * 2 - 1; a += (w - a) * .22; b += (w - b) * .025; const air = Math.sin(Math.PI * Math.min(1, t / (land + .2))) ** 1.5, hit = t > land ? Math.exp(-(t - land) * 11) * Math.min(1, (t - land) * 200) : 0; x[i] = (a - b) * air * .30 + b * hit * 5.5; } });
// ice: the crack comes a long way through the plate, its high part first, so it arrives as a falling chirp
const ice = ac => buffer(ac, 2.6, (x, sr) => { const y = new Float32Array(x.length), far = rnd(.7, 1.3); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr + .012, hz = 260 + 900 * far / (t * 14 + .35) ; p += 6.283 * hz / sr; y[i] = Math.sin(p) * Math.exp(-t * 4.2) * Math.min(1, i / 200); } for (const [late, g, dull] of [[0, 1, .5], [.23, .42, .25], [.51, .28, .16], [.93, .16, .10]]) { let v = 0; for (let i = Math.round(late * sr), j = 0; i < x.length; i++, j++) { v += (y[j] - v) * dull; x[i] += v * g; } } });
const creak = ac => buffer(ac, .9, (x, sr) => { let p = 0, v = 0; for (let i = 0; i < x.length; i++) { const t = i / sr; p += (34 + 26 * Math.sin(t * 4) + 9 * Math.sin(t * 31)) / sr; const k = p % 1 < .02 ? 1 : 0; v += (k * 6 - v) * .10; x[i] = v * Math.sin(Math.PI * t / .9) * .5; } });

export function pines(ac, dest, onPop = () => {}) {
  const out = ac.createGain(); out.gain.value = 1.8; out.connect(dest);      // quiet, but not so quiet that it seems broken
  const { gain, filter, loop, once, stop } = kit(ac, out), white = noise(ac, 5.3, false), brown = noise(ac, 6.7, true), high = gain(.006, out), deep = gain(.10, out), hush = gain(.0035, out);
  const top = filter('bandpass', 760, high, .7); loop(white, top, .8); loop(brown, filter('lowpass', 210, deep)); loop(white, filter('highpass', 5200, filter('lowpass', 9500, hush)), 1.1);      // the wind in the tops, the valley, the snow itself
  const tings = Array.from({ length: 7 }, () => glass(ac)), falls = Array.from({ length: 4 }, () => slide(ac)), cracks = Array.from({ length: 3 }, () => ice(ac)), wood = creak(ac), distant = filter('lowpass', 1500, out), timers = new Set();
  let now = ac.currentTime, nextGlass = now + 2, nextSlide = now + rnd(6, 14), nextIce = now + rnd(12, 30), nextWood = now + rnd(20, 50), drift = 0;
  function tick() {
    now = ac.currentTime; const late = (v, a, b) => (v < now - 2 ? now + rnd(a, b) : v); nextGlass = late(nextGlass, 1, 4); nextSlide = late(nextSlide, 4, 12); nextIce = late(nextIce, 8, 25); nextWood = late(nextWood, 10, 40);
    if (nextGlass < now + .4) { let k = nextGlass; for (let i = 0, n = 1 + (Math.random() * 3 | 0); i < n; i++) once(tings[Math.random() * 7 | 0], Math.max(now, k += rnd(.06, .5)), rnd(.004, .016), rnd(.15, .6), out, rnd(.9, 1.12)); nextGlass = now + rnd(2.5, 11); }
    if (nextSlide < now + .4) { const v = rnd(.3, 1), at = Math.max(now, nextSlide); once(falls[Math.random() * 4 | 0], at, .16 * v, rnd(-.8, .8), out, rnd(.85, 1.2)); const id = setTimeout(() => { timers.delete(id); onPop(v); }, Math.max(0, (at - now) * 1000)); timers.add(id); nextSlide = now + rnd(11, 38); }
    if (nextIce < now + .4) { const n = Math.random() < .4 ? 2 : 1; for (let i = 0; i < n; i++) once(cracks[Math.random() * 3 | 0], Math.max(now, nextIce) + i * rnd(.5, 1.3), rnd(.015, .045), rnd(-.9, .2), distant, rnd(.7, 1.3)); nextIce = now + rnd(18, 60); }
    if (nextWood < now + .4) { once(wood, Math.max(now, nextWood), rnd(.02, .05), rnd(-.6, .6), distant, rnd(.7, 1.2)); nextWood = now + rnd(30, 90); }
    if (--drift < 0) { drift = 14; const w = Math.random(); high.gain.setTargetAtTime(.003 + .020 * w * w, now, 2.6); top.frequency.setTargetAtTime(520 + 620 * w, now, 3); deep.gain.setTargetAtTime(.06 + .10 * w, now, 3); }
  }
  const timer = setInterval(() => { if (ac.state === 'running') tick(); }, 180);
  return { dispose() { clearInterval(timer); timers.forEach(clearTimeout); stop(); setTimeout(() => out.disconnect(), 3000); } };
}
