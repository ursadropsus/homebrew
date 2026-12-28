// The studio's sound straight to the sound card, through the sound helper (tools/sound: a small program on this computer), as a music program
// with an ASIO driver does it. The browser then only works the sound out: its own way to the sound card is switched off, a tap on the output
// hands every block to a worker, the worker to the helper. Only on one's own computer; without the helper everything goes the browser's way.
// The helper has the sound card only while the rack runs, so other programs get it back on STOP. While the screen is recorded it shares the card,
// or the film would be silent (`filming`, worked out by the helper).
const HELPER = 'ws://127.0.0.1:8421', nap = ms => new Promise(r => setTimeout(r, ms));
export const LOCAL = ['127.0.0.1', 'localhost'].includes(location.hostname);

// get() = { out: 'browser' | 'shared' | 'exclusive', size, safety }
export function createDirect({ studio, get, say }) {
  let worker = null, joined = false, stats = null, asked = [], ac = null, tap = null, bus = null, live = false, opening = false, filmed = false;
  function join() {
    return new Promise(done => {
      worker?.terminate(); joined = false; worker = new Worker(new URL('./direct-worker.js', import.meta.url)); const late = setTimeout(() => done(false), 1500);
      worker.onmessage = ({ data }) => {
        if ('open' in data) { clearTimeout(late); const was = joined; joined = data.open; done(joined); if (was && !joined) { for (const f of asked.splice(0)) f(null); if (live) back('the sound helper is gone'); } }
        else { stats = data.stats; asked.shift()?.(stats); }
      };
      worker.postMessage({ url: HELPER });
    });
  }
  const ask = text => (joined ? new Promise(r => { asked.push(r); worker.postMessage({ say: text }); }) : Promise.resolve(null));
  // is the helper there? Asked only on one's own computer, since a browser writes an error when nobody answers
  const there = async () => LOCAL && (joined || await join());

  async function open() {
    if (opening) return; opening = true; const { out, size, safety } = get(); await ask('cushion ' + safety); let s = await ask(`open ${out} ${size}`);
    if (s?.mode === 'closed' && out === 'exclusive') { const why = s.error; s = await ask(`open shared ${size}`); if (s?.mode === 'shared') say('shared, not alone', why || 'the sound card is taken', 4000); }
    opening = false;
    if (!s || s.mode === 'closed') back(s?.error || 'no sound output'); else if (s.rate !== ac.sampleRate) back('the sound card changed its rate: load the page again');
  }
  // the browser's own way again, in the middle of playing
  function back(why) { if (!live) return; live = false; ask('close'); tap.disconnect(); bus.connect(tap.real); ac.setSinkId?.('').catch(() => {}); delete ac.outputLatency; say('sound through the browser', why, 4000); }
  // the AudioContext for the studio: everything that goes to its `destination` is caught
  async function context() {
    if (!await there()) { say('the sound helper is not there', 'sound goes through the browser', 4000); return null; }
    const s = await ask('?'); if (!s) return null;
    ac = new AudioContext({ latencyHint: 0, sampleRate: s.rate, sinkId: { type: 'none' } }); await ac.audioWorklet.addModule(new URL('../../kit/worklets/tap.js', import.meta.url));
    bus = ac.createGain(); tap = new AudioWorkletNode(ac, 'hb-tap', { channelCount: 2, channelCountMode: 'explicit' }); tap.real = ac.destination; bus.connect(tap).connect(tap.real);
    const line = new MessageChannel(); worker.postMessage({ port: line.port1 }, [line.port1]); tap.port.postMessage(line.port2, [line.port2]);
    Object.defineProperty(ac, 'destination', { get: () => bus }); live = true;
    Object.defineProperty(ac, 'outputLatency', { configurable: true, get: () => after() / 1000 });      // pictures follow what is heard
    ac.addEventListener('statechange', () => { if (!live) return; if (ac.state === 'running') open(); else ask('close'); });
    setInterval(async () => { if (!live || ac.state !== 'running' || opening) return; const q = await ask('?'); if (q && !opening && !!q.filming !== filmed) { filmed = !!q.filming; say(filmed ? 'the recording hears you' : 'sound card taken alone again', filmed ? 'the sound card is shared for as long as it runs' : 'no recording any more', 4000); } if (live && !opening && q?.mode === 'closed' && ac.state === 'running') { await nap(300); open(); } }, 1000);      // headphones pulled out, another output picked: again
    return ac;
  }
  // ms from the moment a block is worked out until it is heard
  const after = () => (stats ? stats.card + stats.waiting + 1 : 10);
  return { there, context, ask, after, get live() { return live; }, get ac() { return live ? ac : null; }, get stats() { return stats; },
    changed() { if (live && ac.state === 'running') open(); } };
}
