// What a beach sounds like in the evening: the sea far out, waves that come in, break, run up the sand and fizz away,
// a little wind, and sometimes the bell of a buoy. onPop(strength) tells the picture that a wave has started out there:
// it breaks 6 seconds later (look.js has the same life of a wave).
import { rnd, buffer, noise, kit } from '../sound.js';

const bell = ac => buffer(ac, 4.5, (x, sr) => {
  for (const [hz, v, fall] of [[523, 1, 1.5], [1046 * 1.006, .5, .9], [1268, .34, .7], [1760, .20, .4], [262, .4, 1.8]]) { // each partial swings on by itself, which is far quicker than working out every sine
    const k = Math.exp(-1 / fall / sr), w = 2 * k * Math.cos(6.283 * hz / sr); let a = 0, b = -v * Math.sin(6.283 * hz / sr) / k;
    for (let i = 0; i < x.length; i++) { x[i] += a * Math.min(1, i / 180, (x.length - i) / 9000); const n = w * a - k * k * b; b = a; a = n; }
  }
});

export function beach(ac, out, onPop = () => {}) {
  const { gain, filter, loop, once, stop } = kit(ac, out);
  const brown = noise(ac, 6.7, true), white = noise(ac, 4.7, false), timers = new Set();
  const sea = gain(0.24, out), hush = gain(0.016, out), wind = gain(0.012, out);
  loop(brown, filter('highpass', 40, filter('lowpass', 420, sea))); loop(white, filter('highpass', 500, filter('lowpass', 2400, hush)), 0.8);
  const gust = filter('bandpass', 500, wind, 1.2); loop(white, gust, 0.7);
  const toll = bell(ac), away = filter('lowpass', 1500, out);

  // one wave; t = when it starts far out
  function wave(t, v) {
    const part = (buf, type, pan, rate) => {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner();
      s.buffer = buf; s.loop = true; s.playbackRate.value = rate; f.type = type; f.Q.value = type === 'bandpass' ? 0.5 : -3; g.gain.value = 0; p.pan.value = pan;
      s.connect(f).connect(g).connect(p).connect(out); s.start(t, Math.random() * 4); s.stop(t + 16); s.onended = () => p.disconnect();
      return [f.frequency, g.gain, p.pan];
    };
    const ramp = (param, ...points) => { param.setValueAtTime(points[0][1], t + points[0][0]); for (const [at, to] of points.slice(1)) param.linearRampToValueAtTime(to, t + at); };
    const side = rnd(-0.5, 0.5);
    // the roll coming nearer, and the thump when it breaks
    let [f, g] = part(brown, 'lowpass', side * 0.5, 1);
    ramp(f, [0, 140], [4.4, 260], [5.9, 620], [7.5, 300], [10, 160]); ramp(g, [0, 0], [3.5, 0.10 * v], [5.7, 0.42 * v], [6.2, 0.50 * v], [8, 0.16 * v], [11, 0]);
    // the crash runs along the beach
    let pan; [f, g, pan] = part(white, 'lowpass', side, 1);
    ramp(f, [0, 500], [4.2, 700], [5.7, 2600 + 1800 * v], [7, 2400], [9, 1100], [12, 500]); ramp(g, [0, 0], [3.8, 0.004], [5.5, 0.050 * v], [6.1, 0.115 * v], [7.2, 0.060 * v], [9, 0.016 * v], [12, 0]);
    ramp(pan, [0, side], [5, side], [8, -side]);
    // water over sand: up with a hiss, back with a fizz
    [f, g] = part(white, 'bandpass', -side * 0.6, 1.15);
    ramp(f, [0, 2500], [6.2, 3000], [8.4, 5200], [12, 6800]); ramp(g, [0, 0], [6, 0], [7, 0.034 * v], [8.4, 0.040 * v], [9.4, 0.022 * v], [11.5, 0.012 * v], [14.2, 0]);
  }
  let next = ac.currentTime + 0.3, nextBell = ac.currentTime + rnd(20, 50), drift = 0;
  function tick() {
    const now = ac.currentTime;
    if (next < now) next = now + 0.05;
    while (next < now + 0.5) {
      const v = rnd(0.35, 1); wave(next, v);
      const id = setTimeout(() => { timers.delete(id); onPop(v); }, Math.max(0, (next - now) * 1000)); timers.add(id);
      next += rnd(6.5, 10.5);
    }
    if (nextBell < now) { const p = rnd(-0.8, 0.8); once(toll, now + 0.1, 0.014, p, away); if (Math.random() < 0.6) once(toll, now + rnd(1.1, 2.4), 0.009, p, away); nextBell = now + rnd(35, 110); }
    if ((drift -= 1) < 0) { drift = 20; const w = Math.random(); wind.gain.setTargetAtTime(0.005 + 0.024 * w * w, now, 2.5); gust.frequency.setTargetAtTime(380 + 420 * w, now, 2.5); sea.gain.setTargetAtTime(0.18 + 0.12 * Math.random(), now, 3); }
  }
  const timer = setInterval(() => { if (ac.state === 'running') tick(); }, 200);
  return { dispose() { clearInterval(timer); timers.forEach(clearTimeout); stop(); } };
}
