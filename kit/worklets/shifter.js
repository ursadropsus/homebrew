// Granular delay-line pitch shifter (two crossfaded read heads).
// Used for shimmer: an octave up (ratio 2) inside a reverb feedback loop.
// Smeary and slightly chorused by nature, which is exactly what shimmer wants.
class Shifter extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'ratio', defaultValue: 2, minValue: 0.25, maxValue: 4, automationRate: 'k-rate' }];
  }
  constructor() {
    super();
    this.win = Math.round(sampleRate * 0.09); // grain window
    this.len = 1 << Math.ceil(Math.log2(this.win * 2 + 8));
    this.mask = this.len - 1;
    this.bufs = [new Float32Array(this.len), new Float32Array(this.len)];
    this.w = 0;
    this.phase = 0;
    this.port.onmessage = () => { this.dead = true; };
  }
  read(buf, d) {
    const p = this.w - 1 - d, i = Math.floor(p), f = p - i;
    const a = buf[i & this.mask], b = buf[(i + 1) & this.mask];
    return a + (b - a) * f;
  }
  process(inputs, outputs, params) {
    const inp = inputs[0], out = outputs[0], n = out[0].length;
    const step = (1 - params.ratio[0]) / this.win;
    const chans = Math.min(out.length, 2);
    for (let s = 0; s < n; s++) {
      let ph = this.phase + step;
      ph -= Math.floor(ph);
      this.phase = ph;
      const ph2 = (ph + 0.5) % 1;
      const g1 = Math.sin(Math.PI * ph), g2 = Math.sin(Math.PI * ph2);
      for (let c = 0; c < chans; c++) {
        const src = inp[c] || inp[0];
        const buf = this.bufs[c];
        buf[this.w & this.mask] = src ? src[s] : 0;
        out[c][s] = g1 * this.read(buf, ph * this.win) + g2 * this.read(buf, ph2 * this.win);
      }
      this.w++;
    }
    return !this.dead;
  }
}
registerProcessor('hb-shifter', Shifter);
