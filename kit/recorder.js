// Record any node's output to a 24-bit stereo WAV.
//   const rec = await createRecorder(ac, node); rec.start(); const blob = await rec.stop();
export async function createRecorder(ac, source) {
  await ac.audioWorklet.addModule(new URL('./worklets/recorder.js', import.meta.url));
  const node = new AudioWorkletNode(ac, 'hb-recorder', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' });
  // connect onward through a muted gain so the graph keeps pulling the node
  const sink = ac.createGain();
  sink.gain.value = 0;
  source.connect(node).connect(sink).connect(ac.destination);
  let chunks = [], done = null, startedAt = 0;
  node.port.onmessage = e => {
    if (e.data === 'done') done?.();
    else chunks.push(e.data);
  };
  return {
    get recording() { return !!startedAt; },
    get seconds() { return startedAt ? ac.currentTime - startedAt : 0; },
    start() { chunks = []; startedAt = ac.currentTime; node.port.postMessage('start'); },
    stop() {
      return new Promise(res => {
        done = () => { startedAt = 0; done = null; res(encodeWav(chunks, ac.sampleRate)); };
        node.port.postMessage('stop');
      });
    },
  };
}

export function encodeWav(chunks, rate) {
  const frames = chunks.reduce((n, c) => n + c.l.length, 0), bytes = 3, ch = 2;
  const buf = new ArrayBuffer(44 + frames * ch * bytes), v = new DataView(buf);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + frames * ch * bytes, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * ch * bytes, true); v.setUint16(32, ch * bytes, true); v.setUint16(34, 24, true);
  str(36, 'data'); v.setUint32(40, frames * ch * bytes, true);
  let o = 44;
  const put = x => {
    const s = Math.max(-1, Math.min(1, x)) * 8388607 | 0;
    v.setUint8(o, s & 255); v.setUint8(o + 1, (s >> 8) & 255); v.setUint8(o + 2, (s >> 16) & 255); o += 3;
  };
  for (const c of chunks) for (let i = 0; i < c.l.length; i++) { put(c.l[i]); put(c.r[i]); }
  return new Blob([buf], { type: 'audio/wav' });
}
