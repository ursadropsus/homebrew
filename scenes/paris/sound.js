// What the boulevard sounds like when the rain is almost over: a thin drizzle, drops off the awnings, people on a café terrace, a glass on a table,
// a bell far away, and carriages. The terrace and the carriages are recordings (README.md says whose), the rest is computed.
// onPop() tells the picture that a carriage has come up from behind and drives into it.
import { rnd, buffer, noise, kit } from '../sound.js';

// what is far away has nothing high in it, so it can be worked out at a quarter of the rate: START must not wait for it
const slow = ac => ({ sampleRate: 12000, createBuffer: (...a) => ac.createBuffer(...a) });
// ringing tones [hz, how loud, how fast it dies] and a little noise at the start
const knock = (ac, sec, tones, hiss, dull) => buffer(ac, sec, (x, sr) => { let v = 0; for (let i = 0; i < x.length; i++) { const s = i / sr; let y = 0; for (const [hz, a, d] of tones) y += Math.sin(6.283 * hz * s) * a * Math.exp(-s * d); v += (Math.random() * 2 - 1 - v) * dull; x[i] = (y + v * hiss * Math.exp(-s * 70)) * Math.min(1, i / 24, (x.length - i) / 200); } });
const glass = ac => { const f = rnd(2100, 3300); return knock(ac, .7, [[f, .5, 9], [f * 2.71, .22, 15], [f * 4.9, .1, 26]], .2, .9); };
const drop = ac => { const f = rnd(700, 1500); return buffer(ac, .07, (x, sr) => { for (let i = 0; i < x.length; i++) { const s = i / sr; x[i] = Math.sin(6.283 * (f + 5200 * s) * s) * Math.exp(-s * 70) * Math.min(1, i / 20); } }); };
const bell = ac => buffer(slow(ac), 6, (x, sr) => { for (const [hz, a, d] of [[164, .5, .45], [329, 1, .6], [393, .55, .8], [494, .4, 1], [660, .5, 1.3], [990, .22, 2.2], [1320, .14, 3.4]]) for (let i = 0; i < x.length; i++) x[i] += Math.sin(6.283 * hz * i / sr) * a * .35 * Math.exp(-i / sr * d) * Math.min(1, i / 75, (x.length - i) / 2200); });
// the recordings, unpacked once per page: the terrace at half the rate (nothing in it is that high)
const NEAR = 11;      // s into a carriage's recording until it is beside us
let tape = null;
const tapes = () => (tape ??= Promise.all([['terrace', 24000], ['carriage-0', 44100], ['carriage-1', 44100]].map(([f, rate]) =>
  fetch(new URL(`${f}.ogg`, import.meta.url)).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }).then(b => new OfflineAudioContext(2, 1, rate).decodeAudioData(b)))).catch(e => { tape = null; throw e; }));

export function paris(ac, dest, onPop = () => {}) {
  const out = ac.createGain(); out.gain.value = .75; out.connect(dest);
  const { gain, filter, loop, once, stop } = kit(ac, out), white = noise(ac, 4.7, false), brown = noise(ac, 6.1, true), timers = new Set(), playing = new Set(), COACH = .13;
  // hooves and voices draw the ear far more than rain does: they stay well under the music, and dull, as from further off (the user, 2026-12-26)
  const rain = gain(.0065, out), far = gain(.10, out), crowd = gain(.21, filter('lowpass', 2600, out)), street = filter('lowpass', 2200, out), away = filter('lowpass', 1100, out);
  const fall = filter('highpass', 2600, filter('lowpass', 8200, rain)); loop(white, fall, .9); loop(brown, filter('highpass', 45, filter('lowpass', 230, far)));
  // the terrace is behind us to the right, and what is said there comes back from the houses across the street
  const near = gain(0, crowd), room = ac.createDelay(.5), back = gain(.22, filter('lowpass', 1500, crowd)); room.delayTime.value = .13; near.connect(room); room.connect(back);
  let carriages = null, gone = false, turn = Math.random() * 2 | 0;
  tapes().then(([terrace, ...c]) => { if (gone) return; loop(terrace, near); near.gain.setTargetAtTime(1, ac.currentTime, 1.5); carriages = c; }, () => {});      // without them it's a quiet street
  const glasses = Array.from({ length: 4 }, () => glass(ac)), drops = Array.from({ length: 6 }, () => drop(ac)); let toll = null;
  // a carriage from behind us on the left, past, and down the street
  function coach(t) {
    const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(), rate = rnd(.94, 1.05), at = t + NEAR / rate, end = t + 28 / rate;
    s.buffer = carriages[turn++ % carriages.length]; s.playbackRate.value = rate; g.gain.value = rnd(.8, 1.05) * COACH;
    p.pan.setValueAtTime(-.55, t); p.pan.setValueAtTime(-.55, at); p.pan.linearRampToValueAtTime(-.12, end); s.connect(g).connect(p).connect(street); s.start(t); s.onended = () => { p.disconnect(); playing.delete(s); }; playing.add(s);
    const id = setTimeout(() => { timers.delete(id); onPop(1); }, (at + 1 - ac.currentTime) * 1000); timers.add(id);
  }
  let now = ac.currentTime, nextDrop = now + .5, nextGlass = now + rnd(2, 6), nextCoach = now + rnd(2, 5), nextBell = now + rnd(25, 60), drift = 0;
  function tick() {
    now = ac.currentTime; toll ??= bell(ac);
    if (nextDrop < now - 1) nextDrop = now;                       // after a stall
    while (nextDrop < now + .4) { once(drops[Math.random() * 6 | 0], Math.max(now, nextDrop), rnd(.002, .010), rnd(-.9, .9), out, rnd(.8, 1.3)); nextDrop += rnd(.03, .5); }
    if (nextGlass < now) { for (let i = 0, k = now + .05, n = Math.random() < .35 ? 2 : 1; i < n; i++, k += rnd(.08, .3)) once(glasses[Math.random() * 4 | 0], k, rnd(.003, .009), rnd(.3, .9) * (Math.random() < .5 ? -1 : 1), out, rnd(.9, 1.1)); nextGlass = now + rnd(4, 17); }
    if (nextCoach < now && carriages) { coach(now + .05); nextCoach = now + rnd(38, 75); }
    if (nextBell < now && toll) { const p = rnd(-.4, .4), n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) once(toll, now + .1 + i * 2.35, .020, p, away); nextBell = now + rnd(80, 200); }
    if (--drift < 0) { drift = 20; rain.gain.setTargetAtTime(rnd(.004, .011), now, 3); crowd.gain.setTargetAtTime(rnd(.17, .25), now, 3); far.gain.setTargetAtTime(rnd(.07, .13), now, 3); }
  }
  const timer = setInterval(() => { if (ac.state === 'running') tick(); }, 180);
  return { dispose() { gone = true; clearInterval(timer); timers.forEach(clearTimeout); stop(); setTimeout(() => { for (const s of playing) s.stop(); out.disconnect(); }, 3000); } };
}
