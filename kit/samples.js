// Recorded samples, kept in the browser (IndexedDB: they are far too big for localStorage).
// A sample: { l, r: Float32Array, rate, body: seconds (the musical length; a short tail follows) }
// `space` keeps test runs apart from the player's own samples.
const open = () => new Promise((res, rej) => {
  const q = indexedDB.open('homebrew', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('samples');
  q.onsuccess = () => res(q.result);
  q.onerror = () => rej(q.error);
});
async function run(mode, fn) {
  const db = await open();
  try {
    return await new Promise((res, rej) => {
      const t = db.transaction('samples', mode), q = fn(t.objectStore('samples'));
      t.oncomplete = () => res(q?.result);
      t.onerror = t.onabort = () => rej(t.error);
    });
  } finally { db.close(); }
}
export const sampleStore = space => ({
  put: (id, s) => run('readwrite', o => o.put(s, space + id)),
  has: id => run('readonly', o => o.getKey(space + id)).then(k => k !== undefined),
  get: id => run('readonly', o => o.get(space + id)),
  // forget samples no rack uses any more
  async keepOnly(ids) {
    const keep = new Set(ids.map(i => space + i)), keys = await run('readonly', o => o.getAllKeys());
    const gone = keys.filter(k => k.startsWith(space) && (space || !k.startsWith('bench.')) && !keep.has(k));
    if (gone.length) await run('readwrite', o => { gone.forEach(k => o.delete(k)); });
  },
});

// bring a recording to a common level; false if there is nothing in it
export function level(l, r) {
  let sum = 0, peak = 0;
  for (const x of [l, r]) for (let i = 0; i < x.length; i++) { sum += x[i] * x[i]; peak = Math.max(peak, Math.abs(x[i])); }
  const rms = Math.sqrt(sum / (2 * l.length));
  if (rms < 0.0005) return false;
  const g = Math.min(0.12 / rms, 0.95 / peak);
  for (const x of [l, r]) for (let i = 0; i < x.length; i++) x[i] *= g;
  return true;
}

// record `seconds` from a node, starting exactly at audio time `at`. → { done: Promise<{l, r}>, cancel() }
export function capture(ac, source, at, seconds) {
  const node = new AudioWorkletNode(ac, 'hb-capture', { numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit',
    processorOptions: { from: Math.round(at * ac.sampleRate), frames: Math.round(seconds * ac.sampleRate) } });
  const sink = ac.createGain();       // muted: only there so the graph keeps pulling the node
  sink.gain.value = 0;
  source.connect(node).connect(sink).connect(ac.destination);
  const free = () => { try { source.disconnect(node); } catch {} node.disconnect(); sink.disconnect(); };
  return {
    done: new Promise(res => { node.port.onmessage = e => { free(); res(e.data); }; }),
    cancel() { node.port.postMessage('stop'); free(); },
  };
}
