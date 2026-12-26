// The recordings ORCHESTRA plays (devices/recordings, made by tools/orchestra-recordings.py): fetched when somebody first needs them, then
// handed to the 'hb-players' worklet, where all sections of all orchestras share them. Where they can't be loaded, the made players go on alone.
const HERE = new URL('../devices/recordings/', import.meta.url), RATE = 44100, sent = new WeakMap();
let index = null;
// A page that renders again and again (TRACK WORLD's) keeps what it has unpacked, up to ROOM bytes, the oldest goes first. Everywhere else it's handed over and gone
const ROOM = 130e6, shelf = new Map(); let keeping = false;
export const keepRecordings = () => { keeping = true; };
function hand(port, name, message, parts) {
  if (!keeping) { port.postMessage(message, parts.map(x => x.buffer)); return; }
  port.postMessage(message); const bytes = parts.reduce((n, x) => n + x.byteLength, 0); if (bytes > ROOM) return;
  shelf.delete(name); shelf.set(name, { message, bytes }); let all = 0; for (const x of shelf.values()) all += x.bytes; for (const [k, x] of shelf) { if (all <= ROOM) break; shelf.delete(k); all -= x.bytes; }
}
const again = (port, name) => { const x = shelf.get(name); if (x) port.postMessage(x.message); return !!x; };
const contents = () => (index ??= fetch(new URL('index.json', HERE)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(err => { index = null; throw err; }));

async function fetchOne(name, port) {
  if (again(port, name)) return true;
  const book = (await contents())[name];
  if (!book) return false;
  const r = await fetch(new URL(`${name}.ogg`, HERE)); if (!r.ok) throw new Error(`${name}.ogg: ${r.status}`);
  const sound = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await r.arrayBuffer()), n = sound.length, off = sound.duration - book.seconds;
  if (Math.abs(off) > 0.1) throw new Error(`${name}.ogg has another length than its list says`);
  // half the memory, in pieces, so that the page doesn't stand still
  const [L, R] = [0, 1].map(() => new Int16Array(n)), from = [sound.getChannelData(0), sound.getChannelData(1)];
  for (let a = 0; a < n; a += 1e6) {
    for (const [out, x] of [[L, from[0]], [R, from[1]]]) for (let i = a, b = Math.min(n, a + 1e6); i < b; i++) out[i] = Math.max(-32767, Math.min(32767, x[i] * 32767));
    await new Promise(next => setTimeout(next));
  }
  const takes = {};
  for (const [how, layer, hz, start, long, steady] of book.takes) { const x = { hz, start, long, steady }, set = takes[how] ??= { all: [], soft: [], loud: [] }; set.all.push(x); set[layer ? 'loud' : 'soft'].push(x); }
  hand(port, name, { record: name, rate: RATE, L, R, takes }, [L, R]);
  return true;
}
// → a promise: true once the worklet of this context has it
export function record(ac, name, port) {
  if (!sent.has(ac)) sent.set(ac, new Map());
  const here = sent.get(ac);
  if (!here.has(name)) here.set(name, fetchOne(name, port).catch(err => { console.warn('no recording:', name, err.message); return false; }));
  return here.get(name);
}

// a guitar for ACOUSTIC GUITAR's worklet (made by tools/guitar-recordings.py), one string at a time, so mono. Shared the same way
const guitars = new WeakMap(); let strings = null;
export function recordGuitar(ac, name, port) {
  if (!guitars.has(ac)) guitars.set(ac, new Map());
  const here = guitars.get(ac), get = async f => { const r = await fetch(new URL(f, HERE)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  if (!here.has(name)) here.set(name, (async () => {
    if (again(port, `guitar-${name}`)) return true;
    const book = (await (strings ??= get('guitars.json').then(r => r.json()).catch(err => { strings = null; throw err; })))[name];
    const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await (await get(`guitar-${name}.ogg`)).arrayBuffer()), from = sound.getChannelData(0), n = from.length, x = new Int16Array(n);
    if (Math.abs(sound.duration - book.seconds) > 0.1) throw new Error(`guitar-${name}.ogg has another length than its list says`);
    for (let a = 0; a < n; a += 1e6) { for (let i = a, b = Math.min(n, a + 1e6); i < b; i++) x[i] = Math.max(-32767, Math.min(32767, from[i] * 32767)); await new Promise(next => setTimeout(next)); }
    hand(port, `guitar-${name}`, { tape: name, rate: RATE, x, takes: book.takes }, [x]);
    return true;
  })().catch(err => { here.delete(name); console.warn('no recording:', name, err.message); return false; }));      // a failed download: the next one asks again
  return here.get(name);
}

// a piano for PIANO's worklet (made by tools/piano-recordings.py), shared the same way
const pianos = new WeakMap(); let grands = null;
export function recordPiano(ac, name, port) {
  if (!pianos.has(ac)) pianos.set(ac, new Map());
  const here = pianos.get(ac), get = async f => { const r = await fetch(new URL(f, HERE)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  if (!here.has(name)) here.set(name, (async () => {
    if (again(port, `piano-${name}`)) return true;
    const book = (await (grands ??= get('pianos.json').then(r => r.json()).catch(err => { grands = null; throw err; })))[name];
    const sound = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await (await get(`piano-${name}.ogg`)).arrayBuffer()), n = sound.length, [L, R] = [0, 1].map(() => new Int16Array(n));
    if (Math.abs(sound.duration - book.seconds) > 0.1) throw new Error(`piano-${name}.ogg has another length than its list says`);
    for (const [c, x] of [L, R].entries()) { const from = sound.getChannelData(c); for (let a = 0; a < n; a += 1e6) { for (let i = a, b = Math.min(n, a + 1e6); i < b; i++) x[i] = Math.max(-32767, Math.min(32767, from[i] * 32767)); await new Promise(next => setTimeout(next)); } }
    hand(port, `piano-${name}`, { tape: name, rate: RATE, L, R, layers: book.layers, takes: book.takes }, [L, R]);
    return true;
  })().catch(err => { here.delete(name); console.warn('no recording:', name, err.message); return false; }));      // a failed download: the next one asks again
  return here.get(name);
}

// BROKEN BEAT's drum sounds: a bank of short ones, made by a script of ours
const beats = new WeakMap();
export function recordBroken(ac, port) {
  const load = async () => {
    const get = async f => { const r = await fetch(new URL(f, HERE)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; }, [book, file] = await Promise.all([get('broken-beat.json').then(r => r.json()), get('broken-beat.ogg').then(r => r.arrayBuffer())]);
    const from = (await new OfflineAudioContext(1, 1, book.rate).decodeAudioData(file)).getChannelData(0), x = new Int16Array(book.length); for (let i = 0; i < x.length; i++) x[i] = Math.max(-32767, Math.min(32767, (from[i] ?? 0) * 32767)); return { bank: { ...book, x } };
  };
  if (!beats.has(ac)) beats.set(ac, load().catch(err => { beats.delete(ac); console.warn('no recording: broken-beat', err.message); return null; }));
  return beats.get(ac).then(m => { if (m) port.postMessage(m); return !!m; });
}

// the fiddle or the banjo for their worklets (made by tools/hoedown-recordings.py), shared the same way
const players = new WeakMap(); let porch = null;
export function recordHoedown(ac, name, port) {
  if (!players.has(ac)) players.set(ac, new Map());
  const here = players.get(ac), get = async f => { const r = await fetch(new URL(f, HERE)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  if (!here.has(name)) here.set(name, (async () => {
    if (again(port, name)) return true;
    const book = (await (porch ??= get('hoedown.json').then(r => r.json()).catch(err => { porch = null; throw err; })))[name];
    const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await (await get(`${name}.ogg`)).arrayBuffer()), from = sound.getChannelData(0), x = new Int16Array(from.length);
    if (Math.abs(sound.duration - book.seconds) > 0.1) throw new Error(`${name}.ogg has another length than its list says`);
    for (let i = 0; i < x.length; i++) x[i] = Math.max(-32767, Math.min(32767, from[i] * 32767));
    hand(port, name, { tape: name, rate: RATE, x, ...book }, [x]);
    return true;
  })().catch(err => { here.delete(name); console.warn('no recording:', name, err.message); return false; }));
  return here.get(name);
}

// UPRIGHT BASS and BARN CROWD (made by tools/porch-recordings.py) play their recordings with plain sources: → { buffer, ...the lists in porch.json }, or null. Unpacked once for the whole page
const porches = new Map();
export function recordPorch(name) {
  const get = async f => { const r = await fetch(new URL(f, HERE)); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  if (!porches.has(name)) porches.set(name, (async () => {
    const [book, file] = await Promise.all([get('porch.json').then(r => r.json()), get(`${name}.ogg`).then(r => r.arrayBuffer())]), buffer = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(file);
    if (Math.abs(buffer.duration - book[name].seconds) > 0.1) throw new Error(`${name}.ogg has another length than its list says`); return { buffer, ...book[name] };
  })().catch(err => { porches.delete(name); console.warn('no recording:', name, err.message); return null; }));
  return porches.get(name);
}
