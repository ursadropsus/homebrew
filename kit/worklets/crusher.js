// Bit depth + sample-rate reduction (sample-and-hold), for lo-fi / digital artefacts.
class Crusher extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'bits', defaultValue: 8, minValue: 1, maxValue: 16, automationRate: 'k-rate' },
      { name: 'hold', defaultValue: 4, minValue: 1, maxValue: 64, automationRate: 'k-rate' },
    ];
  }
  constructor() { super(); this.n = 0; this.held = [0, 0]; }
  process(inputs, outputs, params) {
    const inp = inputs[0], out = outputs[0];
    const step = 2 ** (1 - params.bits[0]), hold = params.hold[0];
    for (let s = 0; s < out[0].length; s++) {
      if (++this.n >= hold) {
        this.n = 0;
        for (let c = 0; c < out.length; c++) {
          const x = (inp[c] || inp[0] || [])[s] || 0;
          this.held[c] = Math.round(x / step) * step;
        }
      }
      for (let c = 0; c < out.length; c++) out[c][s] = this.held[c] ?? 0;
    }
    return true;
  }
}
registerProcessor('hb-crusher', Crusher);
