// What the boulevard sounds like when the rain is almost over: a thin drizzle, drops off the awnings, people talking somewhere behind it all, a glass on a café table,
// a bell far away, and carriages: horses on wet stone, iron tyres. onPop() tells the picture that one has come up from behind and drives into it.
import { rnd, buffer, noise, kit } from '../sound.js';

// what is far away has nothing high in it, so it can be worked out at a quarter of the rate: START must not wait for it
const slow = ac => ({ sampleRate: 12000, createBuffer: (...a) => ac.createBuffer(...a) });
// ringing tones [hz, how loud, how fast it dies] and a little noise at the start
const knock = (ac, sec, tones, hiss, dull) => buffer(ac, sec, (x, sr) => { let v = 0; for (let i = 0; i < x.length; i++) { const s = i / sr; let y = 0; for (const [hz, a, d] of tones) y += Math.sin(6.283 * hz * s) * a * Math.exp(-s * d); v += (Math.random() * 2 - 1 - v) * dull; x[i] = (y + v * hiss * Math.exp(-s * 70)) * Math.min(1, i / 24, (x.length - i) / 200); } });
const hoof = (ac, k) => knock(ac, .16, [[210 * k, .55, 46], [860 * k, .5, 62], [1390 * k, .32, 78], [2150 * k, .12, 110]], .9, .35);
const glass = ac => { const f = rnd(2100, 3300); return knock(ac, .7, [[f, .5, 9], [f * 2.71, .22, 15], [f * 4.9, .1, 26]], .2, .9); };
const drop = ac => { const f = rnd(700, 1500); return buffer(ac, .07, (x, sr) => { for (let i = 0; i < x.length; i++) { const s = i / sr; x[i] = Math.sin(6.283 * (f + 5200 * s) * s) * Math.exp(-s * 70) * Math.min(1, i / 20); } }); };
const bell = ac => buffer(slow(ac), 6, (x, sr) => { for (const [hz, a, d] of [[164, .5, .45], [329, 1, .6], [393, .55, .8], [494, .4, 1], [660, .5, 1.3], [990, .22, 2.2], [1320, .14, 3.4]]) for (let i = 0; i < x.length; i++) x[i] += Math.sin(6.283 * hz * i / sr) * a * .35 * Math.exp(-i / sr * d) * Math.min(1, i / 75, (x.length - i) / 2200); });
// somebody talking too far away to be understood: a voice whose vowels change four times a second, in phrases
const talk = (ac, pitch, sec = 8) => buffer(slow(ac), sec, (x, sr) => {
  const V = [[700, 1150], [430, 1900], [320, 2200], [480, 900], [360, 780], [520, 1500]], n = x.length; let p = 0, a = [0, 0], b = [0, 0], c = [0, 0], d = [0, 0], f = V[0], g = 0, loud = 0, next = 0, say = 0, hz = pitch, F = [...f];
  for (let i = 0; i < n; i++) {
    if (i >= next) { if (--say < 0) { say = rnd(4, 14) | 0; g = 0; next = i + sr * rnd(.4, 1.6); } else { f = V[Math.random() * 6 | 0]; g = rnd(.35, 1); hz = pitch * rnd(.88, 1.2); next = i + sr * rnd(.12, .26); } }
    const end = Math.min(1, i / 2200, (n - i) / 2200); loud += (g * end * Math.min(1, (next - i) / 225) - loud) * .0088; F[0] += (f[0] - F[0]) * .0048; F[1] += (f[1] - F[1]) * .0048;
    p += hz / sr; if (p >= 1) p -= 1; const src = (p < .4 ? p * 2.5 - .5 : -.33 * (1 - p)) + (Math.random() - .5) * .12;
    let y = 0; for (const [q, s, w] of [[0, a, 90], [1, c, 130]]) { const r = Math.exp(-Math.PI * w / sr), v = src * (1 - r) + 2 * r * Math.cos(6.283 * F[q] / sr) * s[0] - r * r * s[1]; s[1] = s[0]; s[0] = v; y += v * (q ? .5 : 1); }
    x[i] = y * loud * 3.6;
  } });

export function paris(ac, dest, onPop = () => {}) {
  const out = ac.createGain(); out.gain.value = 1.5; out.connect(dest);
  const { gain, filter, loop, once, stop } = kit(ac, out), white = noise(ac, 4.7, false), brown = noise(ac, 6.1, true), timers = new Set();
  const rain = gain(.0065, out), far = gain(.10, out), crowd = gain(.05, out), away = filter('lowpass', 1100, out);
  const fall = filter('highpass', 2600, filter('lowpass', 8200, rain)); loop(white, fall, .9); loop(brown, filter('highpass', 45, filter('lowpass', 230, far)));
  // the street between the houses: what is said comes back from the other side
  const near = filter('lowpass', 1500, crowd), room = ac.createDelay(.5), back = gain(.35, crowd); room.delayTime.value = .13; near.connect(room); room.connect(back);
  const VOICES = [[112, -.7, 1], [96, .6, .9], [205, -.3, .7], [188, .8, .75], [128, .1, .6], [224, -.9, .6]];      // they come in one after the other
  function join() { const [hz, pan, v] = VOICES.pop(), p = ac.createStereoPanner(), g = gain(0, p); g.gain.setTargetAtTime(v, ac.currentTime, 1.5); p.pan.value = pan; p.connect(near); loop(talk(ac, hz), g, rnd(.96, 1.04)); }
  const hooves = [1, 1.09, .93, 1.16].map(k => hoof(ac, k)), glasses = Array.from({ length: 4 }, () => glass(ac)), drops = Array.from({ length: 6 }, () => drop(ac)); let toll = null;
  // a carriage from behind us, past, and down the street: 3 s until it is in the picture
  function coach(t, pan) {
    const g = ac.createGain(), f = ac.createBiquadFilter(), p = ac.createStereoPanner(), len = 17; f.type = 'lowpass'; f.Q.value = -3;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + 1.6); g.gain.linearRampToValueAtTime(1, t + 3.4); g.gain.setTargetAtTime(0, t + 3.9, 3.4); f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(5200, t + 3.4); f.frequency.setTargetAtTime(700, t + 4, 4);
    p.pan.setValueAtTime(pan * 1.2, t); p.pan.linearRampToValueAtTime(pan, t + 3.4); p.pan.linearRampToValueAtTime(pan * .2, t + 12); g.connect(f).connect(p).connect(out);
    const s = ac.createBufferSource(), low = ac.createBiquadFilter(), v = ac.createGain(), rattle = ac.createBiquadFilter(), r = ac.createGain(); s.buffer = brown; s.loop = true; low.type = 'lowpass'; low.frequency.value = 320; low.Q.value = -3; v.gain.value = .16; s.connect(low).connect(v).connect(g);
    const w = ac.createBufferSource(); w.buffer = white; w.loop = true; rattle.type = 'bandpass'; rattle.frequency.value = 1700; rattle.Q.value = .8; r.gain.value = .008; w.connect(rattle).connect(r).connect(g);
    for (const n of [s, w]) { n.start(t, Math.random() * 3); n.stop(t + len); } s.onended = () => p.disconnect();
    const gap = rnd(.205, .235); for (let k = t + .2, i = 0; k < t + len - 1; k += gap * (i % 2 ? .92 : 1.08), i++) once(hooves[i % 4], k + rnd(0, .008), rnd(.055, .085) * (i % 2 ? .8 : 1), rnd(-.1, .1), g, rnd(.97, 1.03));
    const id = setTimeout(() => { timers.delete(id); onPop(1); }, (t + 3 - ac.currentTime) * 1000); timers.add(id);
  }
  let now = ac.currentTime, nextDrop = now + .5, nextGlass = now + rnd(2, 6), nextCoach = now + rnd(5, 11), nextBell = now + rnd(25, 60), drift = 0;
  function tick() {
    now = ac.currentTime; if (VOICES.length) join(); else toll ??= bell(ac);
    if (nextDrop < now - 1) nextDrop = now;                       // after a stall
    while (nextDrop < now + .4) { once(drops[Math.random() * 6 | 0], Math.max(now, nextDrop), rnd(.002, .010), rnd(-.9, .9), out, rnd(.8, 1.3)); nextDrop += rnd(.03, .5); }
    if (nextGlass < now) { for (let i = 0, k = now + .05, n = Math.random() < .35 ? 2 : 1; i < n; i++, k += rnd(.08, .3)) once(glasses[Math.random() * 4 | 0], k, rnd(.003, .009), rnd(.3, .9) * (Math.random() < .5 ? -1 : 1), out, rnd(.9, 1.1)); nextGlass = now + rnd(4, 17); }
    if (nextCoach < now) { coach(now + .05, -.6); nextCoach = now + rnd(24, 55); }
    if (nextBell < now && toll) { const p = rnd(-.4, .4), n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) once(toll, now + .1 + i * 2.35, .020, p, away); nextBell = now + rnd(80, 200); }
    if (--drift < 0) { drift = 20; rain.gain.setTargetAtTime(rnd(.004, .011), now, 3); crowd.gain.setTargetAtTime(rnd(.035, .065), now, 3); far.gain.setTargetAtTime(rnd(.07, .13), now, 3); }
  }
  const timer = setInterval(() => { if (ac.state === 'running') tick(); }, 180);
  return { dispose() { clearInterval(timer); timers.forEach(clearTimeout); stop(); setTimeout(() => out.disconnect(), 3000); } };
}
