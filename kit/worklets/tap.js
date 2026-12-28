// Hands on everything that comes in, a block at a time, through a port to a worker (instruments/studio/direct-worker.js), so the page itself never holds it up.
registerProcessor('hb-tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.port.onmessage = e => { this.to = e.data; }; }
  process([[l, r = l]]) {
    if (!this.to) return true;
    const x = new Float32Array(256); if (l) for (let i = 0; i < 128; i++) { x[i * 2] = l[i]; x[i * 2 + 1] = r[i]; }
    this.to.postMessage(x.buffer, [x.buffer]); return true;
  }
});
