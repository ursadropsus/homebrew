// Inside a cabin while it snows: the fire close by, the wind outside, dull through the logs, and rattling a pane now and then; a clock on the mantel; and somebody who purrs. All of it made here.
// onPop(strength) lets the fire throw sparks.
import { rnd, buffer, noise, kit } from '../sound.js';

const snap = (ac, big) => buffer(ac, big ? .14 : .03, (x, sr) => {
  const hz = big ? rnd(420, 1000) : rnd(1500, 4200), fall = big ? rnd(.010, .020) : rnd(.0012, .004); let lo = 0;
  for (let i = 0; i < x.length; i++) { const t = i / sr, w = Math.random() * 2 - 1; lo += (w - lo) * .4; x[i] = (lo * Math.exp(-t / fall) + Math.sin(6.283 * hz * t) * Math.exp(-t / (fall * .6)) * .5) * Math.min(1, i / 8) * Math.min(1, (x.length - i) / 60); }
});
// the clock: a small wooden knock, and a slightly lower one
const tick = (ac, hz) => buffer(ac, .09, (x, sr) => { for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] = (Math.sin(6.283 * hz * t) * Math.exp(-t * 95) + .5 * Math.sin(6.283 * hz * 2.71 * t) * Math.exp(-t * 170) + (Math.random() - .5) * .5 * Math.exp(-t * 700)) * Math.min(1, i / 10); } });
// purring: about 25 soft knocks a second, louder and a little higher breathing in. One breath in and out, 4.2 s, without a seam
const purr = ac => buffer(ac, 4.2, (x, sr) => {
  let p = 0, a = 0, b = 0, c = 0; for (let i = 0; i < x.length; i++) {
    const t = i / sr, inn = t < 1.75, u = inn ? t / 1.75 : (t - 1.95) / 2.25, on = u < 0 ? 0 : Math.sin(Math.PI * Math.min(1, u)) ** .6, hz = inn ? 25.5 : 22.5; p += hz / sr; const k = p % 1, hit = Math.exp(-k * 7) * (1 - Math.exp(-k * 60));
    a += ((Math.random() * 2 - 1) - a) * (inn ? .075 : .055); b += (a - b) * .10; c += (b - c) * .004; x[i] = ((b - c) * 5 + .16 * Math.sin(6.283 * (inn ? 98 : 84) * t)) * hit * on * (inn ? 1 : .72);
  }
});
const pane = ac => buffer(ac, .5, (x, sr) => { const f = rnd(310, 420); for (let i = 0; i < x.length; i++) { const t = i / sr, k = (t * 17) % 1; x[i] = (Math.sin(6.283 * f * t) * .5 + (Math.random() - .5)) * Math.exp(-k * 9) * Math.sin(Math.PI * t / .5) ** 2; } });

export function cabin(ac, dest, onPop = () => {}) {
  const out = ac.createGain(); out.gain.value = 1.3; out.connect(dest);
  const { gain, filter, loop, once, stop } = kit(ac, out), brown = noise(ac, 6.3, true), white = noise(ac, 4.7, false);
  const roar = gain(.24, out), hiss = gain(.006, out), wind = gain(.05, out), whistle = gain(.004, out);
  loop(brown, filter('highpass', 55, filter('lowpass', 260, roar))); loop(white, filter('highpass', 2400, filter('lowpass', 6500, hiss)));
  const logs = filter('lowpass', 210, wind), gap = filter('bandpass', 540, whistle, 14); loop(brown, logs, .8); loop(white, gap, .9);
  const purring = gain(0, out); loop(purr(ac), filter('lowpass', 640, purring));
  const small = Array.from({ length: 12 }, () => snap(ac, false)), large = Array.from({ length: 7 }, () => snap(ac, true)), ticks = [tick(ac, 910), tick(ac, 770)], rattle = [pane(ac), pane(ac)], wall = filter('lowpass', 2600, out), timers = new Set();
  let t = ac.currentTime + .1, busy = .4, clock = Math.ceil(ac.currentTime) + .5, beat = 0, drift = 0, nextPane = t + rnd(12, 40), nextCat = t + rnd(5, 14), asleep = false;
  function run() {
    const now = ac.currentTime, until = now + .4; if (t < now) t = now + .02; if (clock < now) clock = now + .05;
    while (t < until) { const big = Math.random() < .045; if (big) { const v = rnd(.3, 1); once(large[Math.random() * 7 | 0], t, .080 * v, rnd(.25, .55), out, rnd(.8, 1.2)); const at = t, id = setTimeout(() => { timers.delete(id); onPop(v); }, Math.max(0, (at - now) * 1000)); timers.add(id); } else once(small[Math.random() * 12 | 0], t, rnd(.006, .045), rnd(.2, .6), out, rnd(.8, 1.3)); t += -Math.log(1 - Math.random() * .98) / (1.2 + 7 * busy * busy); }
    while (clock < until) { once(ticks[beat++ & 1], clock, .020, .42); clock += 1; }
    if (nextPane < until) { once(rattle[Math.random() * 2 | 0], Math.max(now, nextPane), rnd(.008, .022), .05, wall, rnd(.8, 1.2)); nextPane = now + rnd(18, 70); }
    if (nextCat < now) { asleep = !asleep; purring.gain.setTargetAtTime(asleep ? .40 : 0, now, 1.6); nextCat = now + (asleep ? rnd(25, 60) : rnd(15, 45)); }      // for a while it purrs, then it only sleeps
    if (--drift < 0) { drift = 12; busy = Math.random(); const w = Math.random(); wind.gain.setTargetAtTime(.03 + .11 * w * w, now, 2.4); logs.frequency.setTargetAtTime(150 + 190 * w, now, 2.6); whistle.gain.setTargetAtTime(.0005 + .006 * w ** 4, now, 2.2); gap.frequency.setTargetAtTime(430 + 330 * w, now, 2.8); }
  }
  const timer = setInterval(() => { if (ac.state === 'running') run(); }, 160);
  return { dispose() { clearInterval(timer); timers.forEach(clearTimeout); stop(); setTimeout(() => out.disconnect(), 3000); } };
}
