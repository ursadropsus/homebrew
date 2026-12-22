// CAPTIVE: something in a cage that whispers the words you type, and turns whatever is plugged into its IN into a whisper too.
// The words are SINGER's (speech.js, 'hb-singer') with the vocal cords left out: three mouths, the captive itself, a big one behind it and a small one beside it.
// What the cage does to them is 'hb-captive' (kit/worklets/captive.js). The line is said a phrase at a time (`phrasesOf`: up to every , . ? ! or new line).
//   RESTLESS   hurries, stammers, and the others say the end of a phrase after it. With an INDUSTRIAL BAND in the rack it follows its pressure (`mood`)
//   in a CUT of that band it says its next phrase at once
// Bands make room while it whispers, as they do for a DUB VOICE (`log`, read by `talking()` in dub.js). Notes by id take the next syllable: noteOn(id, hz, at, loud).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { hash } from './dub.js';
import { speech } from './speech.js';
import { tell } from './singer.js';

// lists grow at the END (params store the index)
export const VOICES = ['megaphone', 'broken robot', 'monster'];
export const EVERY = { 'when asked': 0, 'every bar': 1, '2 bars': 2, '4 bars': 4, '8 bars': 8 };
export const RHYTHMS = { 'as people talk': 0, '1/16': 1, '1/8': 2, 'dotted 1/8': 3, '1/4': 4 };
export const WITH = ['alone', 'pressure', 'cuts only'];
export const FIRST = 'Let me out. I know your name. Who is there? I am still here.';
const pct = (id, label, d) => ({ id, label, min: 0, max: 1, default: d, fmt: fmt.pct }), OTHERS = [[0, 0], [0.15, 0.03], [-0.15, 0.045]];      // each mouth: how much bigger, how much later

const known = new Map();
export function phrasesOf(line) {
  if (known.has(line)) return known.get(line); const { words, syl } = speech(line), out = []; let a = 0;
  words.forEach((w, i) => { if (!w.end && i < words.length - 1) return; const k = syl.findIndex(s => s.word >= a), n = syl.filter(s => s.word >= a && s.word <= i && !s.rest).length; if (n) out.push({ text: line.slice(words[a].from, w.to), k, n, from: a, to: i }); a = i + 1; });
  if (known.size > 40) known.clear(); known.set(line, out); return out;
}

export class Captive extends Device {
  static type = 'captive';
  static family = 'instrument';
  static params() {
    return [
      { id: 'on', label: 'whispers', options: ['off', 'on'], default: 1 },
      { id: 'voice', label: 'voice', options: VOICES, default: 0 }, { id: 'every', label: 'speaks', options: Object.keys(EVERY), default: 2 },
      { id: 'rhythm', label: 'rhythm', options: Object.keys(RHYTHMS), default: 3 }, { id: 'with', label: 'with the band', options: WITH, default: 1 },
      { id: 'restless', label: 'restless', min: 0, max: 1, default: 0.35, fmt: v => (v < 0.02 ? 'given up' : v > 0.98 ? 'at the bars' : fmt.pct(v)) },
      { id: 'size', label: 'size', min: 0, max: 1, default: 0.45, fmt: v => (v < 0.15 ? 'a child' : v < 0.38 ? 'small' : v < 0.62 ? 'grown up' : v < 0.85 ? 'large' : 'a giant') + ' · ' + fmt.pct(v) },
      { id: 'throat', label: 'throat', min: 0, max: 1, default: 0, fmt: v => (v ? fmt.pct(v) : 'only air') }, pct('others', 'others', 0.25), { id: 'speed', label: 'speed', min: 0.5, max: 2, curve: 'log', default: 1, fmt: v => v.toFixed(2) + '×' },
      pct('far', 'far', 0.2), pct('dirt', 'dirt', 0.15), pct('own', 'words', 0.7), pct('guest', 'from in', 0.7), pct('level', 'level', 0.7),
      { id: 'from', label: 'in', min: 0, max: 24, step: 1, mod: false, default: 0, fmt: v => (v ? 'channel ' + v : 'nothing') },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); const ac = this.ac;
    this.node = this.track(new AudioWorkletNode(ac, 'hb-captive', { numberOfInputs: 4, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { set: this.cage() } }));
    this.mouths = OTHERS.map((_, i) => { const n = this.track(new AudioWorkletNode(ac, 'hb-singer', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { notes: [{ set: this.mouth(i) }] } })); n.connect(this.node, 0, i); return n; });
    this.lvl = this.gain(0); this.node.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    this.ear = ac.createDelay(0.05); this.ear.delayTime.value = 0.003; this.ear.connect(this.node, 0, 3);
    this.seen = { k: -1, p: '', amp: 0, F: [500, 1500, 2500] }; this.heard = { in: 0, out: 0 }; this.mouths[0].port.onmessage = ({ data }) => { this.seen = data; }; this.node.port.onmessage = ({ data }) => { this.heard = data; };
    this.log = []; this.held = []; this.turn = 0; this.next = 0; this.group = -1; this.until = 0; this.count = 0; this.asked = false; this.stuck = false; this.wasCut = false; this.stamp = null; this.watch();
  }
  get line() { return this.opts.words ?? FIRST; }
  cage() { const { p } = this; return Object.fromEntries(['voice', 'throat', 'others', 'far', 'dirt', 'own', 'guest'].map(k => [k, p[k].value])); }
  mouth(i) { const { p } = this, r = this.mood ?? 0; return { size: Math.max(0, Math.min(1, p.size.value + OTHERS[i][0])), snap: 0.4, steady: 0.7, breath: 0.12, machine: 0, choir: 0, glitch: Math.max(0, r - 0.5) * (p.voice.value === 1 ? 1 : 0.5), whisper: 1 - p.throat.value }; }
  apply() {
    if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 1.75, 0.04);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; if (!this.gone) this.dress(); }); }
  }
  dress() { this.node.port.postMessage({ set: this.cage() }); this.mouths.forEach((n, i) => n.port.postMessage({ set: this.mouth(i) })); }
  say(i, m) { this.mouths[i].port.postMessage(m); }
  tick() {
    const { host, p } = this, [source] = this.opts.hears ?? [], from = source ?? (p.from.value ? `ch${p.from.value}` : null), loop = from && (from === this.id || host.upstream?.(from).includes(this.id));
    const node = (!from || loop ? null : source ? host.inst.get(source)?.dev?.outs.out?.node : host.listen(p.from.value)) ?? null; if (node === this.tap) return; this.untap(); this.tap = node; node?.connect(this.ear);
  }
  untap() { if (this.tap) { try { this.tap.disconnect(this.ear); } catch {} } this.tap = null; }

  // ---------- whispering ----------
  // the INDUSTRIAL BAND it is locked up with, if there is one playing
  get band() { if (!this.p.with.value) return null; for (const i of this.host.inst?.values?.() ?? []) if (i.type === 'industrial' && i.dev && i.p.on.value) return i.dev; return null; }
  feel() { const own = this.p.restless.value, b = this.p.with.value === 1 ? this.band : null, pr = b && b.last !== undefined ? b.now(b.last).pr : null, was = this.mood; this.mood = pr === null ? own : Math.min(1, own * (0.35 + 1.1 * pr)); if (was === undefined || Math.abs(was - this.mood) > 0.03) this.dress(); return this.mood; }
  // which mouths speak: [which, how loud]. The big one is half of the monster
  crowd() { const o = this.p.others.value, monster = this.p.voice.value === 2; return [[0, 1], ...(monster || o > 0.02 ? [[1, monster ? 1 : 0.8]] : []), ...(o > 0.02 ? [[2, 0.8]] : [])]; }
  one(who, n, at, len, hz, tight, to = 0) { const id = 'w' + this.count++; for (const [i, loud] of who) { const t = at + OTHERS[i][1]; this.say(i, { on: { slot: 0, id, hz, at: t, loud, k: n.k, syl: { on: n.syl.on, v: n.syl.v, off: n.syl.off }, pace: n.pace, tight, dice: n.k + 1, to, over: to ? len : 0 } }); this.say(i, { off: { slot: 0, id, at: t + len } }); } }
  // says a phrase with its first vowel at t; b16 = how long a 16th lasts
  speak(t, b16, which = this.turn++) {
    const all = phrasesOf(this.line); if (!all.length) return 0; const ph = all[which % all.length], r = this.feel(), { p } = this, grid = RHYTHMS[p.rhythm.option] * b16, pace = p.speed.value * (0.72 + 0.4 * r);
    const list = tell(ph.text + '.', { mood: 'cold', speed: pace, grid, tight: grid > 0 }).filter(n => n.syl), zero = list[0]?.at; if (zero === undefined) return 0; const root = this.host.home(), who = this.crowd(), last = list.at(-1); let end = 0;
    for (const n of list) { const at = t + n.at - zero, len = n.off - n.at; end = at + len - t; this.one(who, { ...n, k: n.k + ph.k }, at, len, root * 2 ** (n.semi / 12), grid > 0, root * 2 ** (n.to / 12)); this.host.noted?.(this.id, true, at); this.host.noted?.(this.id, false, at + len); }
    // the others take its last word up
    const bar = Math.round(t / b16), again = r > 0.15 && hash(bar, 5) < r * 0.9 ? 1 + Math.floor(r * 2.2 * hash(bar, 6)) : 0, word = last.syl.word, tail = list.filter(n => n.syl.word === word), each = Math.max(2, Math.ceil(tail.length * (grid ? grid / b16 : 1.5))); let at = Math.ceil(end / b16 / 2 + 0.5) * 2;
    for (let q = 0; q < again; q++, at += each) for (const n of tail) { const len = n.off - n.at, a = t + at * b16 + n.at - tail[0].at; this.one([[2 - q % 2, 0.65 - 0.12 * q]], { ...n, k: -1 }, a, len, root, true); end = a + len - t; }
    this.stamp = { ...last, k: last.k + ph.k }; this.since = t; this.until = t + end + 0.1; this.log = [...this.log.filter(q => q.t + q.len > t - 2), { t: t - 0.1, len: end + 0.15, send: 0 }]; return end;
  }
  step(s, t, dur) {
    if (s < (this.at ?? 0)) this.barred = null; this.at = s; const { p } = this, i = s % 16, bar = Math.floor(s / 16), band = this.band, cut = !!band?.shut, began = cut && !this.wasCut; this.wasCut = cut; if (began) this.owed = true; else if (!cut) this.owed = false; if (i % 4 === 0) this.feel();
    if (this.stuck) { const n = this.stamp; if (n) this.one([[0, 1], [1 + (s % 2), 0.5]], { ...n, k: s % 2 ? -1 : n.k }, t, dur * 0.8, this.host.home(), true); if (n) this.log.push({ t, len: dur, send: 0 }); if (this.log.length > 40) this.log.splice(0, 20); return; }
    if (this.asked && i % 2 === 0) { this.asked = false; this.quiet(); this.speak(t, dur); return; }
    if (!p.on.value || this.held.length) return; if (this.owed && t > this.until - 0.2) { this.owed = false; this.speak(t + ((4 - i % 4) % 4 || 4) * dur, dur); this.barred = bar; return; }
    const n = EVERY[p.every.option]; if (!n || i || bar % n || bar === this.barred || (p.with.value === 2 && band && !cut) || t < this.until - 0.3) return;
    this.speak(t + (hash(bar, 1) < 0.65 ? 4 : 2) * dur, dur);      // worked out at the bar, said a little later: its first consonants need the time
  }
  // the keys: SAY IT = the next phrase now; STUCK = the last syllable over and over, for as long as it's held
  ask() { if (!phrasesOf(this.line).length) return false; this.asked = true; return true; }
  stick(on) { if (on === this.stuck) return; this.stuck = on; if (on) { if (!this.stamp) { const ph = phrasesOf(this.line)[0], n = ph && tell(ph.text + '.', { mood: 'cold' }).findLast(q => q.syl); if (n) this.stamp = { ...n, k: n.k + ph.k }; } this.quiet(); } }
  reword() { this.turn = 0; this.next = 0; this.stamp = null; }
  noteOn(id, hz, at = 0, loud) {
    if (!this.host.running) return false; const { syl } = speech(this.line), t = Math.max(at, this.ac.currentTime + 0.003); if (this.until > t && !this.held.length) this.quiet(); this.until = 0;
    if (t - this.group > 0.045 || !this.k) { this.group = t; let k = this.next % (syl.length || 1); for (let i = 0; i < syl.length && (syl[k].rest || syl[k].hold); i++) k = (k + 1) % syl.length; this.k = k; this.next = k + 1; }
    const s = syl[this.k], q = { on: s?.on ?? [], v: s?.v ?? 'AA', off: s?.off ?? [] }; this.held = [...this.held.filter(h => h !== id), id];
    for (const [i, g] of this.crowd()) this.say(i, { on: { slot: 0, id, hz, at: t + OTHERS[i][1], loud: (loud ?? 1) * g, k: i ? -1 : this.k, syl: q } }); this.log.push({ t, len: 0.4, send: 0 }); if (this.log.length > 40) this.log.splice(0, 20); this.host.noted?.(this.id, true, t); return true;
  }
  noteOff(id, at = 0) { if (!this.held.includes(id)) return; this.held = this.held.filter(h => h !== id); const t = Math.max(at, this.ac.currentTime); OTHERS.forEach(([, late], i) => this.say(i, { off: { slot: 0, id, at: t + late } })); if (!this.held.length) this.host.noted?.(this.id, false, t); }
  vibrato() {}
  quiet() { this.until = 0; this.log = []; for (const i of [0, 1, 2]) this.say(i, 'hush'); }
  allNotesOff() { this.held = []; this.asked = this.stuck = this.wasCut = false; this.barred = null; this.quiet(); }
  dispose() { this.gone = true; this.untap(); this.ear.disconnect(); super.dispose(); }
}
