// What the drowned museum sounds like: drops that fall a long way into still water and come back from the far end, the water moving against stone, wind over a broken glass roof, iron that settles.
// The guns make no sound of their own: what fires them is a drum, and that is heard already. onPop() lets a ring open on the water as a drop is heard.
import { rnd, buffer, noise, kit } from '../sound.js';
// a drop: a short tick, then the bubble it leaves, which rings higher as it closes
const drop = (ac, hz) => buffer(ac, .5, (x, sr) => { let a = 0; for (let i = 0; i < x.length; i++) { const s = i / sr, v = s - .018; a += 6.283 * hz * (1 + 1.1 * Math.max(0, v) * 6) / sr; x[i] = (v > 0 ? Math.sin(a) * Math.exp(-v / .035) * Math.min(1, v / .002) : 0) + (Math.random() * 2 - 1) * .16 * Math.exp(-s / .0022); } });
// iron under its own weight: a low bar that is rubbed rather than hit
const groan = (ac, hz) => buffer(ac, 3.4, (x, sr) => { const w = [1, 1.52, 2.37, 3.61].map(r => [0, r]); let slip = 0; for (let i = 0; i < x.length; i++) { const s = i / sr, e = Math.sin(Math.PI * s / 3.4) ** 2, f = hz * (1 + .05 * Math.sin(s * 2.1) + .02 * s); slip = slip * .995 + (Math.random() - .5) * .1; let v = 0; w.forEach((p, k) => { p[0] += 6.283 * f * p[1] / sr; v += Math.sin(p[0] + slip * 2) / (1 + k * 1.3); }); x[i] = v * e * (.55 + .45 * Math.sin(s * 23 + slip * 9)) * .4; } });
export function museum(ac, out, onPop = () => {}) {
  const { gain, filter, loop, once, stop } = kit(ac, out), brown = noise(ac, 7.7, true), white = noise(ac, 5.9, false), timers = new Set(), later = (f, ms) => { const id = setTimeout(() => { timers.delete(id); f(); }, Math.max(0, ms)); timers.add(id); };
  const wind = gain(.10, out), throat = filter('bandpass', 260, wind, .5); loop(brown, throat); const air = gain(.010, out), thin = filter('bandpass', 1500, air, 1.5); loop(white, thin, .7);
  const lap = gain(.05, out), slosh = filter('bandpass', 420, lap, 0); loop(brown, slosh, 1.6);
  // a hall of stone, glass and water: what is said in it stays a while
  const far = filter('lowpass', 3200, out); far.disconnect(); for (const [late, g, p] of [[.09, .5, -.5], [.17, .44, .6], [.29, .38, -.2], [.43, .32, .4], [.62, .25, -.6], [.88, .19, .3], [1.24, .13, -.1], [1.7, .08, .5]]) { const d = ac.createDelay(2), v = ac.createGain(), pan = ac.createStereoPanner(); d.delayTime.value = late; v.gain.value = g; pan.pan.value = p; far.connect(d).connect(v).connect(pan).connect(out); }
  const drops = [620, 790, 980, 1240].map(hz => drop(ac, hz)), groans = [groan(ac, 71), groan(ac, 97)]; let next = ac.currentTime + 1, iron = ac.currentTime + rnd(12, 30), drift = 0;
  function step() {
    const now = ac.currentTime;
    if (next < now) { const v = rnd(.3, 1), b = drops[Math.floor(Math.random() * 4)], pan = rnd(-.7, .7), r = rnd(.92, 1.09), t = now + .06; once(b, t, .030 * v, pan, out, r); once(b, t, .055 * v, pan, far, r); later(() => onPop(v), 78); next = now + (Math.random() < .3 ? rnd(.2, .5) : rnd(1.2, 5)); }
    if (iron < now) { once(groans[Math.floor(Math.random() * 2)], now + .05, rnd(.010, .022), rnd(-.6, .6), far, rnd(.85, 1.1)); iron = now + rnd(25, 80); }
    if ((drift -= 1) < 0) { drift = 18; const a = Math.random(), b = Math.random(); wind.gain.setTargetAtTime(.06 + .09 * a, now, 3); throat.frequency.setTargetAtTime(190 + 200 * a, now, 4); air.gain.setTargetAtTime(.004 + .012 * a, now, 4); thin.frequency.setTargetAtTime(1100 + 900 * b, now, 5); lap.gain.setTargetAtTime(.02 + .06 * b, now, 2); }
  }
  const timer = setInterval(() => { if (ac.state === 'running') step(); }, 200); return { dispose() { clearInterval(timer); timers.forEach(clearTimeout); stop(); } };
}
