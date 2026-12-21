// What a station sounds like from the inside: the deep rumble of its machines through the hull, the air being moved and
// cleaned, the hull ticking as it turns into the sun and out again, a console that chirps now and then, and rarely the
// clamps of a shuttle letting go, then its engines, felt more than heard. onPop() tells the picture the shuttle leaves.
import { rnd, buffer, noise, kit } from '../sound.js';

// a tick of metal: a short knock with a ring that dies fast
const tick = (ac, hz) => buffer(ac, 0.25, (x, sr) => {
  for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] = (Math.sin(6.283 * hz * t) * 0.6 + Math.sin(6.283 * hz * 2.76 * t) * 0.3) * Math.exp(-t / 0.035) + (Math.random() - 0.5) * Math.exp(-t / 0.002); }
});
// two soft tones, as a console says it is done with something
const chirp = (ac, a, b) => buffer(ac, 0.36, (x, sr) => {
  for (let i = 0; i < x.length; i++) { const t = i / sr, hz = t < 0.12 ? a : b, k = t < 0.12 ? t : t - 0.13; x[i] = t > 0.12 && t < 0.13 ? 0 : Math.sin(6.283 * hz * t) * Math.min(1, k / 0.006) * Math.exp(-k / 0.05); }
});
// heavy clamps: a thud through the floor and a clank
const clamp = ac => buffer(ac, 1.6, (x, sr) => {
  let lo = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / sr, w = Math.random() * 2 - 1; lo += (w - lo) * 0.03;
    x[i] = Math.sin(6.283 * (52 - 18 * t) * t) * Math.exp(-t / 0.35) * 0.9 + lo * 3 * Math.exp(-t / 0.2) + (Math.sin(6.283 * 410 * t) + 0.6 * Math.sin(6.283 * 1130 * t)) * Math.exp(-t / 0.12) * 0.12 * (t > 0.04 ? 1 : 0);
  }
});

export function orbit(ac, out, onPop = () => {}) {
  const { gain, filter, loop, once, stop } = kit(ac, out);
  const brown = noise(ac, 7.1, true), white = noise(ac, 4.9, false), timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, Math.max(0, ms)); timers.add(id); };
  // the machines: a rumble that breathes, deep and dull
  const rumble = gain(0.55, out), body = filter('lowpass', 110, rumble); loop(brown, filter('highpass', 22, body), 0.7);
  // air: a broad hush from the vents, and a whistle very low in it
  const air = gain(0.020, out), vent = filter('bandpass', 900, air, 0.4); loop(white, filter('lowpass', 3000, vent), 0.85);
  const fan = gain(0.0045, out), fans = [];
  for (const [hz, v] of [[58.3, 1], [116.6, .35], [175.2, .12]]) { const o = ac.createOscillator(), g = gain(v, fan); o.frequency.value = hz; o.connect(g); o.start(); fans.push(o); }
  const room = gain(1, out), echo = filter('lowpass', 2400, room);                       // the inside of a steel room
  for (const [late, g, p] of [[0.041, 0.30, -0.5], [0.067, 0.24, 0.6], [0.113, 0.16, -0.2], [0.19, 0.08, 0.3]]) { const d = ac.createDelay(1), v = ac.createGain(), pan = ac.createStereoPanner(); d.delayTime.value = late; v.gain.value = g; pan.pan.value = p; echo.connect(d).connect(v).connect(pan).connect(out); }
  const ticks = [tick(ac, 1900), tick(ac, 2600), tick(ac, 3300)], chirps = [chirp(ac, 1318, 1760), chirp(ac, 1760, 1318), chirp(ac, 1568, 2093)], clank = clamp(ac);

  function engines(t) {                                                                  // the shuttle's burn, through the hull
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = brown; s.loop = true; f.type = 'lowpass'; f.frequency.value = 160; f.Q.value = -3;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 3); g.gain.setTargetAtTime(0, t + 4, 5);
    f.frequency.setValueAtTime(90, t); f.frequency.linearRampToValueAtTime(220, t + 3); f.frequency.setTargetAtTime(70, t + 4, 6);
    s.connect(f).connect(g).connect(out); s.start(t, rnd(0, 5)); s.stop(t + 40); s.onended = () => g.disconnect();
  }
  let next = ac.currentTime + rnd(2, 6), nextChirp = ac.currentTime + rnd(8, 20), nextShuttle = ac.currentTime + rnd(50, 110), drift = 0;
  function step() {
    const now = ac.currentTime;
    if (next < now) { const n = Math.random() < 0.3 ? 3 : 1; for (let i = 0; i < n; i++) once(ticks[Math.floor(Math.random() * 3)], now + 0.05 + i * rnd(0.08, 0.4), rnd(0.004, 0.014), rnd(-0.8, 0.8), echo); next = now + rnd(3, 14); }
    if (nextChirp < now) { once(chirps[Math.floor(Math.random() * 3)], now + 0.05, 0.0035, rnd(-0.5, 0.5), echo); nextChirp = now + rnd(25, 80); }
    if (nextShuttle < now) {
      once(clank, now + 0.05, 0.10, rnd(-0.3, 0.3), echo); once(clank, now + 0.55, 0.06, rnd(-0.3, 0.3), echo, 1.12);
      engines(now + 1.2); later(() => onPop(1), 1200); nextShuttle = now + rnd(150, 300);
    }
    if ((drift -= 1) < 0) {
      drift = 25; const a = Math.random(), b = Math.random();
      rumble.gain.setTargetAtTime(0.40 + 0.25 * a, now, 4); body.frequency.setTargetAtTime(85 + 50 * a, now, 4);
      air.gain.setTargetAtTime(0.012 + 0.014 * b, now, 5); vent.frequency.setTargetAtTime(700 + 450 * b, now, 5);
    }
  }
  const timer = setInterval(() => { if (ac.state === 'running') step(); }, 200);
  return { dispose() { clearInterval(timer); timers.forEach(clearTimeout); fans.forEach(o => o.stop()); stop(); } };
}
