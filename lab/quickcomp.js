// kit/worklets/quickcomp.js beside the browser's own compressor. In the console of any page here: (await import('/lab/quickcomp.js')).compare()
// same = how far the copy (with the same 6 ms) is from the original, dB below it · quick = the one without looking ahead: loudness and peak against the original
const SR = 48000;
const SOUNDS = {
  pad: i => 0.25 * (Math.sin(i * 0.0288) + Math.sin(i * 0.0363) + Math.sin(i * 0.0432)) * Math.min(1, i / 9600),
  loud: i => 0.9 * Math.sin(i * 0.0144) + 0.7 * Math.sin(i * 0.0578),
  kicks: i => { const t = (i % 24000) / SR; return 0.95 * Math.sin(2 * Math.PI * (50 * t + 9 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 9); },
  piano: i => { const t = (i % 16000) / SR; let v = 0; for (let k = 1; k < 9; k++) v += Math.sin(2 * Math.PI * 220 * k * t) / k * Math.exp(-t * (2 + k)); return 0.45 * v; },
  quiet: i => 0.03 * Math.sin(i * 0.0288),
};
export async function compare() {
  const out = {};
  await Promise.all(Object.entries(SOUNDS).map(async ([name, f]) => {
    const n = SR * 4, ac = new OfflineAudioContext(3, n, SR), b = ac.createBuffer(1, n, SR), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = f(i);
    await ac.audioWorklet.addModule(new URL('../kit/worklets/quickcomp.js', import.meta.url));
    const s = ac.createBufferSource(), m = ac.createChannelMerger(3), quick = ahead => new AudioWorkletNode(ac, 'hb-quickcomp', { outputChannelCount: [2], processorOptions: { ahead } }); s.buffer = b;
    [ac.createDynamicsCompressor(), quick(288), quick(0)].forEach((c, k) => { const one = ac.createChannelSplitter(2); s.connect(c).connect(one).connect(m, 0, k); }); m.connect(ac.destination); s.start();
    const r = await ac.startRendering(), [A, B, C] = [0, 1, 2].map(k => r.getChannelData(k)), from = SR / 4, rms = g => { let q = 0; for (let i = from; i < n - 300; i++) q += g(i) ** 2; return 10 * Math.log10(q / (n - 300 - from) + 1e-20); }, peak = X => X.reduce((p, v) => Math.max(p, Math.abs(v)), 0);
    out[name] = { same: +(rms(i => A[i] - B[i]) - rms(i => A[i])).toFixed(1), louder: +(rms(i => C[i]) - rms(i => A[i])).toFixed(2), peakBefore: +peak(A).toFixed(3), peakQuick: +peak(C).toFixed(3) };
  }));
  return out;
}
