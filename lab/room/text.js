// A rack as a few lines of text, and back. For whoever builds racks without a mouse (docs/listening-room.md has the whole language).
//   tempo 92  key A1  swing 10%
//   bass1 = BASS sound="..." level=60%          a module; its type is the name on the panel or in the code
//   bass1 > delay1 > mix                        an audio cable; `> mix` = to a mixer channel (every loose end gets one anyway)
//   seq1 ~ bass1, piano1                        notes: who a player plays
//   lfo1.2 ~ puff1.cutoff 40%                   a knob cable from output 2, and how far it moves
//   follow1 < drums1                            what a listening IN hears
//   timer1.on => bass1.mute                    a wire presses MUTE or SOLO on the mixer channel of a sound · timer1.done => timer2.in starts the next box
//   tune seq1: 1 . 3! . 5? . . 8                its steps, as on the panel (note 1 = the lowest); ! hard, ? soft, . rest
//   beat drums1.kick: x... X... o... x...       x plain, X hard, o soft
//   mix bass1: level=80% send=20% pan=0         its mixer channel        master: volume=75%        bus reverb: nebula1
//   opts singer1 {"words":"hello"}              anything a module keeps that isn't a knob
import { Studio, TYPES, SOCKETS, splitId, isPlayer, isMover, isPlayable, handsOn, isSource, isEffect, isCreature } from '../../instruments/studio/studio.js';
import '../../devices/gifts.js';      // first: what was unwrapped joins TYPES
import { FACES } from '../../devices/faces.js';
import { HELP } from '../../devices/help.js';
import { feelOf, withFeel } from '../../devices/drums.js';

const plainName = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''), nameOf = type => FACES[type]?.model ?? type.toUpperCase();
const byName = new Map(Object.keys(TYPES).flatMap(t => [[plainName(nameOf(t)), t], [t, t]]));
const near = (word, list) => { const w = plainName(word), far = s => { const a = plainName(s); let row = [...Array(a.length + 1).keys()]; for (let i = 1; i <= w.length; i++) row = row.reduce((r, _, j) => (r.push(j ? Math.min(r[j - 1] + 1, row[j] + 1, row[j - 1] + (w[i - 1] !== a[j - 1])) : i), r), []); return row.at(-1); }; return [...list].sort((a, b) => far(a) - far(b)).slice(0, 3).join(', '); };
const NOTES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const hzOf = s => { const m = /^([a-g])([#b]?)(-?\d)$/i.exec(s); return m ? 440 * 2 ** ((NOTES[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12 * (+m[3] + 1) - 69) / 12) : null; };

// a value as it may be written: an option's name, a number, or how far the knob is turned (40%)
function read(p, word) {
  const w = word.replace(/^"|"$/g, '');
  if (p.options) { const i = p.options.findIndex(o => plainName(String(o)) === plainName(w)); if (i >= 0 && !/^\d+$/.test(w)) return i; const n = p.options.indexOf(w); if (n >= 0) return n; if (!/^\d+$/.test(w)) throw new Error(`${p.id} has no "${w}": ${p.options.join(', ')}`); return +w; }
  if (/^-?[\d.]+%$/.test(w)) return p.bipolar && p.min < 0 ? parseFloat(w) / 100 * p.max : p.fromNorm(parseFloat(w) / 100);
  const hz = hzOf(w); if (hz && p.curve === 'log') return hz;
  if (!Number.isFinite(+w)) throw new Error(`${p.id}: "${w}" is not a number (${p.min} to ${p.max})`);
  if (+w < p.min || +w > p.max) throw new Error(`${p.id}: ${w} is outside ${p.min} to ${p.max}`);
  return +w;
}
const pairs = s => [...s.matchAll(/([\w]+)\s*=\s*("[^"]*"|[^\s,]+)/g)].map(m => [m[1], m[2]]);
const lay = (params, list, who) => { for (const [k, v] of list) { const p = params[k]; if (!p) throw new Error(`${who} has no knob "${k}". Did you mean ${near(k, Object.keys(params))}?`); p.set(read(p, v), 'restore'); } };

// → a rack doc. Throws with the line and what is wrong with it; nothing is guessed in silence
export function toDoc(text) {
  const S = new Studio(), later = [], last = [], each = (s, f) => s.split(',').map(x => x.trim()).filter(Boolean).forEach(f), names = new Map(), get = id => { const [a, part] = splitId(id.trim()), whole = names.get(a) ?? a, i = S.inst.get(part ? `${whole}:${part}` : whole); if (!i) throw new Error(`no module called "${id.trim()}"`); return i; };
  try {
    text.split('\n').forEach((raw, n) => {
      const line = raw.replace(/(^|\s)#.*$/, '').trim(); if (!line) return;
      const at = f => { try { f(); } catch (e) { throw new Error(`line ${n + 1} "${line}": ${e.message}`); } }, wait = f => later.push(() => at(f)); let m;
      if (/^(tempo|key|swing)\b/.test(line)) at(() => { for (const [, k, v] of line.matchAll(/(tempo|key|swing)\s+(\S+)/g)) { const p = { tempo: S.tempo, key: S.keyHz, swing: S.swing }[k]; p.set(k === 'swing' && v.endsWith('%') ? parseFloat(v) / 100 : read(p, v), 'restore'); } });
      else if ((m = /^opts\s+(\S+)\s*(\{.*\})$/.exec(line))) at(() => Object.assign(get(m[1]).opts, JSON.parse(m[2])));
      else if ((m = /^(tune)\s+(\S+?):\s*(.*)$/.exec(line))) at(() => {
        const { p } = get(m[2]), steps = m[3].split(/[\s|]+/).filter(Boolean); if (!p.s1 || !p.feel) throw new Error('only a SEQUENCER has a tune'); let feel = 0;
        p.length.set(Math.max(2, Math.min(16, steps.length)), 'restore');
        steps.slice(0, 16).forEach((w, i) => { const q = /^(\d+)([!?]?)$/.exec(w); if (!q && w !== '.') throw new Error(`"${w}" is not a step`); p[`s${i + 1}`].set(q ? q[1] - 1 : -1, 'restore'); if (q?.[2]) feel = withFeel(feel, i, q[2] === '!' ? 1 : 2); }); p.feel.set(feel, 'restore');
      });
      else if ((m = /^beat\s+([\w:]+)\.(\w+):\s*(.*)$/.exec(line))) at(() => {
        const { p } = get(m[1]), q = p[m[2]], f = p[m[2] + 'Feel']; if (!q) throw new Error(`no drum "${m[2]}"`); let bits = 0, feel = 0;
        [...m[3].replace(/[\s|]/g, '')].slice(0, 16).forEach((c, i) => { if (c === '.') return; if (!'xXo'.includes(c)) throw new Error(`"${c}" is not x, X, o or .`); bits |= 1 << i; if (c !== 'x') feel = withFeel(feel, i, c === 'X' ? 1 : 2); }); q.set(bits >>> 0, 'restore'); f?.set(feel, 'restore');
      });
      else if ((m = /^master:?\s+(.*)$/.exec(line))) at(() => lay(S.master.p, pairs(m[1]), 'master'));
      else if ((m = /^bus\s+(reverb|master):\s*(.*)$/.exec(line))) { const [, bus, ids] = m; wait(() => each(ids, id => S.toBus(get(id).id, bus === 'reverb' ? 'space' : 'master'))); }
      else if ((m = /^mix\s+(\S+?):\s*(.*)$/.exec(line))) { const [, id, set] = m; last.push(() => at(() => { const row = S.channelOf(get(id).id); if (!row) throw new Error('it is on a bus: no channel'); lay(row.p, pairs(set), 'a channel'); })); }
      else if ((m = /^(\w+)\.(\w+)\s*=>\s*(\w+)\.(\w+)$/.exec(line))) { const [, a, out, b, end] = m; last.push(() => at(() => { const i = get(a), t = get(b), box = TYPES[i.type].box; if (!box?.outs[out]) throw new Error(`${a} has no wire called "${out}"`); if (TYPES[t.type].box?.ins[end]) return S.wire(i.id, out, `${t.id}:${end}`); const row = S.channelOf(t.id); if (!row?.p[end]?.wired) throw new Error(`a wire can't press "${end}"`); S.wire(i.id, out, `${row.id}.${end}`); })); }
      else if ((m = /^([\w]+)\s*=\s*("[^"]+"|[A-Za-z][\w-]*(?: [A-Z][\w-]*)*)\s*(.*)$/.exec(line))) at(() => {
        const type = byName.get(plainName(m[2])); if (!type) throw new Error(`no module "${m[2]}". Did you mean ${near(m[2], Object.keys(TYPES).map(nameOf))}?`);
        const own = /^([a-z]+)(\d{1,4})$/.exec(m[1]), inst = S.add(type, { ...(own?.[1] === type ? { id: m[1], n: +own[2] } : {}) }); names.set(m[1], inst.id); lay(inst.p, pairs(m[3]), nameOf(type));
      });
      else if (/^[\w:.]+(\s*>\s*[\w:.]+)+$/.test(line)) wait(() => { const chain = line.split('>').map(s => s.trim()); chain.slice(1).forEach((to, i) => { if (to === 'mix') return; const from = get(chain[i]).id, [id, port] = to.split('.'), b = get(id).id, no = S.whyNot(from, b); if (no) throw new Error(`${from} into ${b}: ${no}`); if (port && !(SOCKETS[S.inst.get(b).type] ?? []).includes(port)) throw new Error(`${b} has no input "${port}"`); S.plug(from, b, { add: S.outsOf(from).some(o => S.inst.has(o)), port }); }); });
      else if ((m = /^([\w:]+)\s*<\s*([\w:]+)$/.exec(line))) { const [, a, b] = m; wait(() => { const i = get(a); if (!i.p.from) throw new Error(`${a} doesn't listen to anything`); S.hear(i.id, get(b).id); }); }
      else if ((m = /^(\w+)\.(\d)\s*~\s*(\w+)\.(\w+)(?:\s+(\S+))?$/.exec(line))) { const [, a, slot, b, knob, far] = m; wait(() => { const i = get(a), q = get(b).p[knob]; if (!isMover(i.type)) throw new Error(`${a} doesn't move knobs`); if (!q) throw new Error(`${b} has no knob "${knob}"`); if (!q.canMod) throw new Error(`${b}.${knob} can't be moved by a cable`); S.link(i.id, slot - 1, q.id); if (far) i.p[`amt${slot}`].set(parseFloat(far) / 100, 'restore'); }); }
      else if ((m = /^(\w+)\s*~\s*(.+)$/.exec(line))) { const [, a, b] = m; wait(() => { const i = get(a); if (!isPlayer(i.type) && !handsOn(i.type)) throw new Error(`${a} doesn't play others`); S.aim(i.id, b.trim() === 'none' ? [] : b.split(',').map(x => { const t = get(x); if (!isPlayable(t.type)) throw new Error(`${x.trim()} takes no notes`); return t.id; })); }); }
      else at(() => { throw new Error('this is not a line of rack text'); });
    });
    // cables after all modules are there, channels after all cables
    for (const f of [...later, ...last]) f();
    return JSON.parse(JSON.stringify(S.doc()));
  } finally { S.clear(); }
}

const say = (p, v) => (p.options ? (/^[\w-]+$/.test(p.options[v]) ? p.options[v] : `"${p.options[v]}"`) : String(Number.isInteger(v) ? v : +v.toPrecision(5)));
const dots = (bits, feel = 0) => Array.from({ length: 16 }, (_, i) => ((bits >>> i) & 1 ? ['x', 'X', 'o'][feelOf(feel, i)] : '.') + (i % 4 === 3 && i < 15 ? ' ' : '')).join('');
const CABLES = ['target', 'also', 'links', 'presses', 'hears', 'n', 'index'];

// a rack doc → text with everything that isn't as on a new module
export function toText(doc) {
  const T = new Studio(), fresh = new Map(), S = new Studio(), out = [];
  for (const d of doc.devices) { const i = T.add(d.type, { id: d.id, n: d.n }); fresh.set(d.id, { p: Object.fromEntries(Object.entries(i.p).map(([k, q]) => [k, q.base])), opts: JSON.stringify(i.opts) }); }
  const row = { level: 0.8, pan: 0, send: 0.35, mute: 0 }; T.clear();
  try {
    S.load(structuredClone(doc));
    const bpm = S.tempo.base, hz = S.keyHz.base; out.push(`tempo ${bpm}  key ${+hz.toPrecision(6)}  swing ${Math.round(S.swing.base * 100)}%`, '');
    for (const i of S.inst.values()) {
      const was = fresh.get(i.id), now = Object.entries(i.p).filter(([k, q]) => Math.abs(q.base - was.p[k]) > 1e-9), tune = i.type === 'seq', beat = k => /^(kick|snare|clap|hat|open|tom)([BCD]?)$/.test(k) && i.type === 'drums', skip = k => (tune && (/^s\d+$/.test(k) || k === 'feel' || k === 'length')) || (i.type === 'drums' && (beat(k) || k.endsWith('Feel')));
      out.push(`${i.id} = ${nameOf(i.type)}${now.filter(([k]) => !skip(k)).map(([k, q]) => ` ${k}=${say(q, q.base)}`).join('')}`);
      if (tune) out.push(`tune ${i.id}: ${Array.from({ length: i.p.length.base }, (_, k) => { const v = i.p[`s${k + 1}`].base; return v < 0 ? '.' : v + 1 + ['', '!', '?'][feelOf(i.p.feel.base, k)]; }).join(' ')}`);
      if (i.type === 'drums') for (const [k, q] of Object.entries(i.p)) if (beat(k) && (q.base !== was.p[k] || i.p[k + 'Feel'].base !== was.p[k + 'Feel'])) out.push(`beat ${i.id}.${k}: ${dots(q.base, i.p[k + 'Feel'].base)}`);
      const keep = Object.fromEntries(Object.entries(i.opts).filter(([k]) => !CABLES.includes(k))); if (Object.keys(keep).length && JSON.stringify({ ...keep, n: i.opts.n, index: i.opts.index }) !== was.opts) out.push(`opts ${i.id} ${JSON.stringify(keep)}`);
    }
    out.push('');
    for (const [a, b, port] of S.wires) if (S.inst.has(b)) out.push(`${a} > ${b}${port ? '.' + port : ''}`);
    for (const [name, list] of [['reverb', S.spaceFx], ['master', S.masterFx]]) if (list.length) out.push(`bus ${name}: ${list.join(', ')}`);
    for (const i of S.inst.values()) {
      if (isPlayer(i.type) || handsOn(i.type)) out.push(`${i.id} ~ ${S.seqTargets(i.id).map(t => t.id).join(', ') || 'none'}`);
      i.opts.links?.forEach((l, k) => { if (l) out.push(`${i.id}.${k + 1} ~ ${l}`); });
      for (const [o, end] of i.opts.presses ?? []) out.push(`${i.id}.${o} => ${end.includes(':') ? end.replace(':', '.') : end.replace(/^\w+/, c => S.insOf(c)[0] ?? c)}`);
      if (i.opts.hears && i.p.from?.base) out.push(`${i.id} < ${i.opts.hears[0]}`);
    }
    for (const c of S.channels) { const set = Object.entries(c.p).filter(([k, q]) => q.base !== row[k]), who = S.insOf(c.id)[0]; if (set.length) out.push(`mix ${who}: ${set.map(([k, q]) => `${k}=${say(q, q.base)}`).join(' ')}`); }
    const m = Object.entries(S.master.p).filter(([, q]) => q.base !== q.default); if (m.length) out.push(`master: ${m.map(([k, q]) => `${k}=${say(q, q.base)}`).join(' ')}`);
    return out.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
  } finally { S.clear(); }
}

// what there is. modules() = one line each; about('bass') = its knobs, what they do and what they can be
export const modules = () => Object.keys(TYPES).map(t => `${nameOf(t)} (${t}): ${FACES[t]?.blurb ?? ''} [${[isCreature(t) && 'creature', isSource(t) && 'sound', isEffect(t) && 'effect', isPlayable(t) && 'takes notes', isPlayer(t) && 'plays others', isMover(t) && 'moves knobs'].filter(Boolean).join(', ') || 'tool'}]`).join('\n');
export function about(name) {
  const type = byName.get(plainName(name)); if (!type) return `no module "${name}". Did you mean ${near(name, Object.keys(TYPES).map(nameOf))}?`;
  const S = new Studio(), i = S.add(type); try {
    return [`${nameOf(type)} (${type}): ${FACES[type]?.blurb ?? ''}`, i.parts.size ? `parts, each with an OUT: ${[...i.parts.keys()].map(k => `${type}1:${k}`).join(', ')}` : '',
      ...Object.entries(i.p).map(([k, p]) => `  ${k} = ${p.options ? p.options.map(String).join(' | ') : `${p.min} to ${p.max}`} (now ${say(p, p.base)})${HELP[type]?.[k] ? ': ' + HELP[type][k] : ''}`)].filter(Boolean).join('\n');
  } finally { S.clear(); }
}
