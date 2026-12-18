// What the sounds of all scenes are made with. Nothing is recorded: noise, filters and short computed sounds.
export const rnd = (a, b) => a + Math.random() * (b - a);


export function buffer(ac, sec, fill, ch = 1) {
  const b = ac.createBuffer(ch, Math.ceil(ac.sampleRate * sec), ac.sampleRate);
  for (let c = 0; c < ch; c++) fill(b.getChannelData(c), ac.sampleRate);
  return b;
}
// noise that loops without a seam: the end fades into the start
export const noise = (ac, sec, brown) => buffer(ac, sec, (x, sr) => {
  const n = x.length, f = Math.round(sr * 0.5), y = new Float32Array(n + f);
  let v = 0;
  for (let i = 0; i < y.length; i++) { const w = Math.random() * 2 - 1; v = brown ? (v + 0.02 * w) / 1.02 : w; y[i] = brown ? v * 3.5 : w; }
  for (let i = 0; i < n; i++) { const k = i < f ? i / f : 1; x[i] = y[i] * Math.sqrt(k) + (k < 1 ? y[n + i] * Math.sqrt(1 - k) : 0); }
}, 2);
// building blocks that lead to `out`; stop() ends every loop
export function kit(ac, out) {
  const all = [], gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filter = (type, f, to, Q = -3) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; b.connect(to); return b; };
  const loop = (buf, to, rate = 1) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * buf.duration); all.push(s); return s; };
  const once = (buf, t, vol, pan, to = out, rate = 1) => {
    const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
    s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; p.pan.value = pan; s.connect(g).connect(p).connect(to); s.start(t); s.onended = () => p.disconnect();
  };
  return { gain, filter, loop, once, stop: () => { for (const s of all) { s.stop(); s.disconnect(); } } };
}
