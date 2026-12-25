// The listening room's front door: everything here is on `room` in the console of lab/room.html. docs/listening-room.md
import { render } from './offline.js';
import { toDoc, toText, modules, about } from './text.js';
import { listen, tell } from './listen.js';
import { draw } from './draw.js';
import { weighs, against, measure } from './taste.js';
import { Studio } from '../../instruments/studio/studio.js';
import { toCode, fromCode, looksLikeCode } from '../../instruments/studio/code.js';
import { DEMOS } from '../../instruments/studio/demo.js';
export const measured = () => measure(render, listen, toDoc);      // taste.json, measured afresh
export { render, toDoc, toText, modules, about, listen, tell, draw, DEMOS };

const $ = id => document.getElementById(id);
// a rack from whatever it's given: text, a save code, a rack doc
export async function rackOf(x) { if (typeof x !== 'string') return x.rack ?? x; if (!looksLikeCode(x)) return toDoc(x); const S = new Studio(); try { return await fromCode(x, S); } finally { S.clear(); } }
// a save code anyone can paste into the studio
export async function code(x) { const doc = await rackOf(x), S = new Studio(); try { S.load(structuredClone(doc)); return await toCode(S); } finally { S.clear(); } }
export const read = async x => toText(await rackOf(x));

// Listen to a rack: draws it on the page and returns what there is to say about it. options: those of render(), and title, show: false
export let last = null;
export async function hear(x, options = {}) {
  const o = await render(await rackOf(x), { demo: x.score ? x : null, ...options }), h = listen(o), words = tell(o, h) + '\n' + against(weighs(h));
  last = { render: o, heard: h, words };
  if (options.show !== false && $('out')) { const pre = document.createElement('pre'); pre.textContent = words; $('out').replaceChildren(draw(o, h, options), pre, sound(o)); }
  return `${words}\n(${o.took} s to render)`;
}
// two racks, or one with two settings: what is different, in numbers
export async function compare(a, b, options = {}) {
  const [x, y] = [listen(await render(await rackOf(a), options)), listen(await render(await rackOf(b), options))], row = (k, u = '') => { const d = +(y[k] - x[k]).toFixed(2); return `${k}: ${x[k]} → ${y[k]}${u} (${d > 0 ? '+' : ''}${d})`; };
  return [row('lufs', ' LUFS'), row('peak', ' dB'), row('punch', ' dB'), row('bright', ' Hz'), row('width'), row('hits', ' a second'), row('rub'), row('contrast', ' dB'), `bands: ${x.bands.join(' ')} → ${y.bands.join(' ')}`, `notes: ${x.tones.map(t => t.join(' ')).join(', ')} → ${y.tones.map(t => t.join(' ')).join(', ')}`].join('\n');
}
// the last render as a WAV (for people), and as a player on the page
export function wav({ l, r, rate }) {
  const n = l.length, d = new DataView(new ArrayBuffer(44 + n * 4)), put = (at, s) => [...s].forEach((c, i) => d.setUint8(at + i, c.charCodeAt(0))); put(0, 'RIFF'); d.setUint32(4, 36 + n * 4, true); put(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); put(36, 'data'); d.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { d.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i])) * 32767, true); d.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i])) * 32767, true); } return new Blob([d], { type: 'audio/wav' });
}
let url = null; const sound = o => { const a = document.createElement('audio'); a.controls = true; if (url) URL.revokeObjectURL(url); a.src = url = URL.createObjectURL(wav(o)); return a; };

export const help = () => `room.modules()                 every module, a line each
room.about('BASS')             its knobs, what they do, what they can be
await room.hear(rack, { bars: 8, lead: 0, seed: 1, tail: 0, turn: [[4, 'puff1.cutoff', 2000]], play: [[0, 'piano1', 60, 2, 0.8]] })
                               renders it, draws it on the page, says what it sounds like. rack = text, a save code or a rack doc
await room.compare(a, b)       what is different between two racks
await room.read(code)          a save code or doc as text
await room.code(text)          text as a save code, to paste into the studio (SAVE / LOAD)
The text of a rack: docs/listening-room.md. An example:
${EXAMPLE}`;
export const EXAMPLE = `tempo 92  key A1
drums1 = DRUMS level=55%
beat drums1.kick: X... ..x. x... ....
bass1 = BASS level=60%
seq1 = SEQUENCER rate=1/8
tune seq1: 1! . 1 . 4 . 3? .
seq1 ~ bass1
bass1 > drive1
drive1 = DRIVE
mix drive1: send=10%`;

if ($('text')) {
  $('text').value = EXAMPLE;
  $('go').addEventListener('click', async () => { $('go').disabled = true; $('say').textContent = 'listening…'; try { await hear($('text').value); $('say').textContent = ''; } catch (e) { $('say').textContent = e.message; } $('go').disabled = false; });
}
