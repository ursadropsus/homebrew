// Captures stereo PCM and posts it to the main thread in blocks.
// port messages in: 'start' | 'stop'; out: { l, r } blocks, then 'done' after stop.
const BLOCK = 16384;
class Recorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.on = false;
    this.alloc();
    this.port.onmessage = e => {
      if (e.data === 'start') { this.alloc(); this.on = true; }
      else if (e.data === 'stop') { this.flush(); this.on = false; this.port.postMessage('done'); }
    };
  }
  alloc() { this.l = new Float32Array(BLOCK); this.r = new Float32Array(BLOCK); this.n = 0; }
  flush() {
    if (!this.n) return;
    const l = this.l.slice(0, this.n), r = this.r.slice(0, this.n);
    this.port.postMessage({ l, r }, [l.buffer, r.buffer]);
    this.n = 0;
  }
  process(inputs) {
    const i = inputs[0];
    if (this.on && i && i.length) {
      const L = i[0], R = i[1] || i[0], k = L.length;
      if (this.n + k > BLOCK) this.flush();
      this.l.set(L, this.n);
      this.r.set(R, this.n);
      this.n += k;
    }
    return true;
  }
}
registerProcessor('hb-recorder', Recorder);
