// What a city sounds like from high up: a wash of traffic, single cars going by, the hum of fans on the roof next door,
// a horn somewhere, and rarely a siren far away. onPop() tells the picture that a siren is coming.
import { rnd, noise, kit } from '../sound.js';

export function balcony(ac, out, onPop = () => {}) {
  const { gain, filter, loop, stop } = kit(ac, out);
  const brown = noise(ac, 6.3, true), white = noise(ac, 4.1, false), timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, Math.max(0, ms)); timers.add(id); };
  // the wash: two layers that swell on their own
  const low = gain(0.42, out), mid = gain(0.035, out), air = gain(0.004, out);
  const tone = filter('lowpass', 240, low); loop(brown, filter('highpass', 38, tone));
  const colour = filter('bandpass', 620, mid, 0.5); loop(white, filter('lowpass', 1600, colour), 0.9);
  loop(white, filter('highpass', 3500, filter('lowpass', 9000, air)), 1.1);
  // fans
  const hum = gain(0.006, out), hums = [];
  for (const [hz, v] of [[98, 1], [147.4, .5], [196.5, .35]]) { const o = ac.createOscillator(), g = gain(v, hum); o.type = 'triangle'; o.frequency.value = hz; o.connect(g); o.start(); hums.push(o); }
  // echoes between the houses, for what is far away
  const far = gain(1, out), street = filter('lowpass', 1300, far);
  for (const [late, g, p] of [[0.23, 0.34, -0.6], [0.41, 0.26, 0.7], [0.74, 0.15, -0.2]]) { const d = ac.createDelay(1), v = ac.createGain(), pan = ac.createStereoPanner(); d.delayTime.value = late; v.gain.value = g; pan.pan.value = p; street.connect(d).connect(v).connect(pan).connect(out); }

  // a car: rubber on a wet street, rising and falling as it goes by
  function car(t) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(), len = rnd(5, 9), side = Math.random() < 0.5 ? -1 : 1, v = rnd(0.012, 0.045);
    s.buffer = white; s.loop = true; s.playbackRate.setValueAtTime(1.06, t); s.playbackRate.linearRampToValueAtTime(0.92, t + len);
    f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(rnd(800, 1300), t + len * 0.45); f.frequency.linearRampToValueAtTime(320, t + len);
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(v, t, len * 0.16); g.gain.setTargetAtTime(0, t + len * 0.45, len * 0.13);
    p.pan.setValueAtTime(-0.6 * side, t); p.pan.linearRampToValueAtTime(0.6 * side, t + len);
    s.connect(f).connect(g).connect(p).connect(out); s.start(t, Math.random() * 3); s.stop(t + len + 1); s.onended = () => p.disconnect();
  }
  function horn(t) {
    const g = gain(0, street), notes = Math.random() < 0.5 ? [415, 523] : [370, 466], beeps = Math.random() < 0.6 ? 1 : 2, len = rnd(0.12, 0.5);
    for (let i = 0; i < beeps; i++) { const a = t + i * (len + 0.12); g.gain.setTargetAtTime(0.010, a, 0.012); g.gain.setTargetAtTime(0, a + len, 0.03); }
    notes.forEach((hz, i) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(g); o.start(t); o.stop(t + 2); if (!i) o.onended = () => g.disconnect(); });
  }
  // a slow wail that comes nearer and leaves again
  function siren(t) {
    const o = ac.createOscillator(), w = ac.createOscillator(), d = ac.createGain(), g = gain(0, street), len = 34;
    o.type = 'triangle'; w.type = 'sine'; w.frequency.value = 0.21; d.gain.value = 260; w.connect(d).connect(o.frequency);
    o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(880, t + len * 0.55); o.frequency.linearRampToValueAtTime(815, t + len * 0.75);
    g.gain.setTargetAtTime(0.011, t, len * 0.22); g.gain.setTargetAtTime(0, t + len * 0.62, len * 0.11);
    o.connect(g); o.start(t); w.start(t); o.stop(t + len + 8); w.stop(t + len + 8); o.onended = () => g.disconnect();
    later(() => onPop(1), 1000);
  }
  let t = ac.currentTime + 1, nextHorn = t + rnd(12, 30), nextSiren = t + rnd(40, 90), drift = 0;
  function tick() {
    const now = ac.currentTime;
    if (t < now) t = now + 0.05;
    while (t < now + 0.5) { car(t); t += rnd(1.2, 6.5); }
    if (nextHorn < now) { horn(now + 0.05); nextHorn = now + rnd(18, 70); }
    if (nextSiren < now) { siren(now + 0.05); nextSiren = now + rnd(110, 260); }
    if ((drift -= 1) < 0) {
      drift = 18; const a = Math.random(), b = Math.random();
      low.gain.setTargetAtTime(0.30 + 0.22 * a, now, 2.5); tone.frequency.setTargetAtTime(170 + 150 * a, now, 2.5);
      mid.gain.setTargetAtTime(0.018 + 0.034 * b, now, 3); colour.frequency.setTargetAtTime(480 + 360 * b, now, 3);
    }
  }
  const timer = setInterval(() => { if (ac.state === 'running') tick(); }, 200);
  return { dispose() { clearInterval(timer); timers.forEach(clearTimeout); hums.forEach(o => o.stop()); stop(); } };
}
