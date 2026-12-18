// Records an exact stretch of audio: processorOptions { from (frame), frames }. Posts { l, r } once
// full, then ends. Used by the sampler, where the loop length has to be exact.
class Capture extends AudioWorkletProcessor {
  constructor({ processorOptions: { from, frames } }) {
    super();
    Object.assign(this, { from, frames, n: 0, l: new Float32Array(frames), r: new Float32Array(frames), live: true });
    this.port.onmessage = () => { this.live = false; };
  }
  process([input]) {
    if (!this.live) return false;
    const size = 128, skip = Math.max(0, this.from - currentFrame);
    if (skip >= size) return true;
    const k = Math.min(size - skip, this.frames - this.n), L = input[0], R = input[1] ?? L;
    if (L) { this.l.set(L.subarray(skip, skip + k), this.n); this.r.set(R.subarray(skip, skip + k), this.n); }   // no input: silence
    this.n += k;
    if (this.n < this.frames) return true;
    this.live = false;       // may still be called while its input is connected
    this.port.postMessage({ l: this.l, r: this.r }, [this.l.buffer, this.r.buffer]);
    return false;
  }
}
registerProcessor('hb-capture', Capture);
