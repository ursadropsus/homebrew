// What the roof of a hotel by the sea sounds like after sunset: surf far below, the wind in the palms, the hum of the
// neon, the pool's filter trickling, cars going by on the coast road. Now and then fireworks over the water: onPop()
// tells the picture a rocket goes up; its bang comes a while after the flash, from far away, with crackle.
import { rnd, buffer, noise, kit } from '../sound.js';

const crackle = ac => buffer(ac, 1.8, (x, sr) => {
  for (let j = 0; j < 90; j++) {
    const at = Math.floor(sr * (0.1 + 1.5 * Math.random() ** 1.3)), v = rnd(0.2, 1) * (1 - at / x.length);
    for (let i = 0; i < sr * 0.004 && at + i < x.length; i++) x[at + i] += (Math.random() * 2 - 1) * Math.exp(-i / sr / 0.0008) * v;
  }
});

export function coast(ac, out, onPop = () => {}) {
  const { gain, filter, loop, once, stop } = kit(ac, out);
  const brown = noise(ac, 6.9, true), white = noise(ac, 4.4, false), timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, Math.max(0, ms)); timers.add(id); };
  // surf, far below: slow swells of a dull roar
  const surf = gain(0.30, out), dull = filter('lowpass', 520, surf); loop(brown, filter('highpass', 50, dull));
  const wash = gain(0.010, out), spray = filter('bandpass', 1100, wash, 0.5); loop(white, spray, 0.9);
  // palms: dry leaves that rattle in gusts
  const wind = gain(0.006, out), leaves = filter('bandpass', 3200, wind, 0.8); loop(white, leaves, 1.1);
  // the neon: a quiet buzz, high and thin
  const buzz = gain(0.0012, out), tubes = [];
  for (const [hz, v] of [[120, 1], [240, .5], [360, .3], [600, .12]]) { const o = ac.createOscillator(), g = gain(v, filter('lowpass', 900, buzz)); o.type = 'triangle'; o.frequency.value = hz; o.connect(g); o.start(); tubes.push(o); }
  // the pool's filter: water running into a gutter
  const trickle = gain(0.004, out); loop(white, filter('bandpass', 2400, filter('highpass', 900, trickle), 1.2), 0.75);
  const far = filter('lowpass', 900, out), pop = crackle(ac);

  function car(t) {                                                                  // a car on the road below, a little doppler
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(), len = rnd(4, 7), side = Math.random() < 0.5 ? -1 : 1;
    s.buffer = brown; s.loop = true; s.playbackRate.setValueAtTime(1.15, t); s.playbackRate.linearRampToValueAtTime(0.85, t + len);
    f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(220, t); f.frequency.linearRampToValueAtTime(480, t + len * 0.5); f.frequency.linearRampToValueAtTime(180, t + len);
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(rnd(0.05, 0.12), t, len * 0.18); g.gain.setTargetAtTime(0, t + len * 0.5, len * 0.14);
    p.pan.setValueAtTime(-0.7 * side, t); p.pan.linearRampToValueAtTime(0.7 * side, t + len);
    s.connect(f).connect(g).connect(p).connect(out); s.start(t, rnd(0, 5)); s.stop(t + len + 1); s.onended = () => p.disconnect();
  }
  function bang(t, v) {                                                              // far over the water: a thud, a roll, then crackle
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = brown; f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = -3;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55 * v, t + 0.015); g.gain.setTargetAtTime(0, t + 0.03, 0.35);
    s.connect(f).connect(g).connect(out); s.start(t, rnd(0, 4)); s.stop(t + 3); s.onended = () => g.disconnect();
    once(pop, t + 0.25, 0.05 * v, rnd(-0.4, 0.4), far);
  }
  let nextCar = ac.currentTime + rnd(2, 8), nextShow = ac.currentTime + rnd(40, 90), drift = 0, swell = 0;
  function step() {
    const now = ac.currentTime;
    if (nextCar < now) { car(now + 0.05); nextCar = now + rnd(4, 16); }
    if (nextShow < now) {                                                            // a few rockets, one after another
      const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) { const at = i * rnd(1.5, 3.5) * 1000, v = rnd(0.6, 1); later(() => { onPop(v); bang(ac.currentTime + 1.6 + 1.3, v); }, at); }
      nextShow = now + rnd(70, 160);
    }
    if ((swell -= 0.2) < 0) { swell = rnd(5, 9); const v = rnd(0.2, 0.42); surf.gain.setTargetAtTime(v, now, 1.2); surf.gain.setTargetAtTime(v * 0.6, now + 2.5, 2); dull.frequency.setTargetAtTime(380 + 300 * Math.random(), now, 1.5); }
    if ((drift -= 1) < 0) { drift = 18; const w = Math.random(); wind.gain.setTargetAtTime(0.002 + 0.012 * w * w, now, 2); leaves.frequency.setTargetAtTime(2400 + 1800 * w, now, 2); }
  }
  const timer = setInterval(() => { if (ac.state === 'running') step(); }, 200);
  return { dispose() { clearInterval(timer); timers.forEach(clearTimeout); tubes.forEach(o => o.stop()); stop(); } };
}
