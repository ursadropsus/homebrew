// What the steppe sounds like at night: a low fire, something on the boil, wind going through dry grass in long breaths, the horse shifting its feet, and now and then a troop that comes thundering across the plain.
// The hooves are a real horse's (README.md), the rest is computed. onPop(v): up to 1 = the fire cracks; 2 + s = a troop is nearest in s seconds, riding to the right (100 + s: to the left).
import { rnd, buffer, noise, kit } from '../sound.js';

const snap = (ac, big) => buffer(ac, big ? .14 : .03, (x, sr) => {
  const hz = big ? rnd(400, 1000) : rnd(1500, 4200), fall = big ? rnd(.010, .020) : rnd(.0012, .004); let lo = 0;
  for (let i = 0; i < x.length; i++) { const t = i / sr, w = Math.random() * 2 - 1; lo += (w - lo) * .5; x[i] = (lo * Math.exp(-t / fall) + Math.sin(6.283 * hz * t) * Math.exp(-t / (fall * .6)) * .5) * Math.min(1, i / 8, (x.length - i) / 60); }
});
const bubble = ac => { const f = rnd(260, 520); return buffer(ac, .09, (x, sr) => { for (let i = 0; i < x.length; i++) { const s = i / sr; x[i] = Math.sin(6.283 * (f + 2600 * s) * s) * Math.sin(Math.PI * i / x.length) ** 2; } }); };
const NEAR = 13;          // s into a troop's recording until it is nearest
let tape = null;
const tapes = () => (tape ??= Promise.all(['troop-0', 'troop-1', 'steps'].map(f =>
  fetch(new URL(`${f}.ogg`, import.meta.url)).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }).then(b => new OfflineAudioContext(2, 1, 24000).decodeAudioData(b)))).catch(e => { tape = null; throw e; }));

export function steppe(ac, dest, onPop = () => {}) {
  const out = ac.createGain(); out.connect(dest);
  const { gain, filter, loop, once, stop } = kit(ac, out), brown = noise(ac, 6.1, true), white = noise(ac, 4.7, false), timers = new Set(), playing = new Set(), TROOP = .31;
  const roar = gain(.32, out), hiss = gain(.006, out); loop(brown, filter('highpass', 45, filter('lowpass', 300, roar))); loop(white, filter('highpass', 2400, filter('lowpass', 7000, hiss)));
  // two winds, one to each side, that rise and fall by themselves: the plain is wide
  const winds = [-.6, .6].map((pan, i) => { const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(out); const g = gain(.01, p), body = filter('bandpass', 420, g, .5), grass = filter('highpass', 2300, filter('lowpass', 6500, gain(.16, g))); loop(white, body, .71 + .1 * i); loop(white, grass, .9 + .13 * i); return { g, body, next: 0 }; });
  const small = Array.from({ length: 12 }, () => snap(ac, false)), large = Array.from({ length: 6 }, () => snap(ac, true)), boil = Array.from({ length: 5 }, () => bubble(ac)), pot = filter('lowpass', 700, out), soft = filter('lowpass', 600, out);
  let troops = null, steps = null, gone = false, turn = Math.random() * 2 | 0;
  tapes().then(([a, b, s]) => { if (!gone) { troops = [a, b]; steps = s; } }, () => {});      // without them the riders are too far off to hear
  function ride(t) {
    const s = ac.createBufferSource(), g = ac.createGain(), split = ac.createChannelSplitter(2), join = ac.createChannelMerger(2), left = Math.random() < .5; s.buffer = troops[turn++ % 2]; g.gain.value = rnd(.8, 1.05) * TROOP;
    s.connect(g).connect(split); split.connect(join, 0, left ? 1 : 0); split.connect(join, 1, left ? 0 : 1); join.connect(out); s.start(t); s.onended = () => { join.disconnect(); playing.delete(s); }; playing.add(s); onPop((left ? 100 : 2) + NEAR + t - ac.currentTime);
  }
  let t = ac.currentTime + .1, busy = .4, nextRide = t + 5, nextStep = t + rnd(8, 20), nextBoil = t, drift = 0;
  function tick() {
    const now = ac.currentTime, until = now + .4; if (t < now) t = now + .02;
    while (t < until) {
      busy = Math.min(.8, Math.max(.1, busy + rnd(-.06, .06))); t += -Math.log(1 - Math.random()) / (2 + 11 * busy * busy);
      if (Math.random() < .05) { const v = rnd(.2, .9) ** 1.5; once(large[Math.random() * 6 | 0], t, .18 * v, rnd(0, .3), out, rnd(.8, 1.2)); const id = setTimeout(() => { timers.delete(id); onPop(v); }, Math.max(0, (t - now) * 1000)); timers.add(id); }
      else once(small[Math.random() * 12 | 0], t, .08 * Math.random() ** 2.5 + .003, rnd(-.1, .4), out, rnd(.7, 1.5));
    }
    if (nextBoil < now) nextBoil = now; while (nextBoil < until) { once(boil[Math.random() * 5 | 0], nextBoil, rnd(.003, .011), rnd(.05, .25), pot, rnd(.7, 1.3)); nextBoil += rnd(.05, .4); }
    for (const w of winds) if (w.next < now) { const k = Math.random() ** 1.6, s = rnd(1.8, 4); w.next = now + rnd(3, 8); w.g.gain.setTargetAtTime(.012 + .075 * k, now, s); w.body.frequency.setTargetAtTime(300 + 420 * k, now, s); }
    if (steps && nextStep < now) { let k = now + .05; for (let i = 1 + (Math.random() * 3 | 0); i--; k += rnd(.35, .9)) { const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = steps; g.gain.value = rnd(.05, .11); p.pan.value = rnd(.4, .65); s.connect(g).connect(p).connect(soft); s.start(k, (Math.random() * 6 | 0) * .5, .48); s.onended = () => p.disconnect(); } nextStep = now + rnd(9, 32); }
    if (troops && nextRide < now) { ride(now + .05); nextRide = now + rnd(42, 78); }
    if (--drift < 0) { drift = 12; roar.gain.setTargetAtTime(.22 + .25 * busy, now, 1.2); hiss.gain.setTargetAtTime(.003 + .008 * busy, now, 1.5); }
  }
  const timer = setInterval(() => { if (ac.state === 'running') tick(); }, 150);
  return { dispose() { gone = true; clearInterval(timer); timers.forEach(clearTimeout); stop(); setTimeout(() => { for (const s of playing) s.stop(); out.disconnect(); }, 3000); } };
}
