// Measures PIANO ROLL's playing without a rack or a speaker. In the console of any page of the studio's server:
//   const r = await import('/lab/rolls.js'); r.pieces(); r.dreams(); await r.record('clair', 0)
import { PIECES, cut, play, dream } from '../devices/rollplay.js';
// half-steps that ring together for longer than a passing touch. The pieces have some of their own: compare with DREAM at 0
export function rub(notes) {
  let c = 0; const s = [...notes].sort((a, b) => a.t - b.t); s.forEach((a, i) => { for (let j = 0; j < i; j++) { const b = s[j], d = Math.abs(a.k - b.k); if ([1, 11].includes(d % 12) && d <= 13 && b.t + b.long > a.t + 0.25 && a.long > 0.45) c++; } }); return c;
}
export function pieces() {
  return Object.fromEntries(PIECES.map(P => {
    let long = 0, n = 0, bad = 0, foot = 0; const v = []; P.phrases.forEach((p, i) => { const x = play(P, i, cut(P, i)); long += x.long; n += x.notes.length; foot += x.pedal.length; for (const q of x.notes) { v.push(q.v); if (!Number.isFinite(q.t + q.long + q.v)) bad++; } }); v.sort((a, b) => a - b);
    return [P.name, { minutes: +(long / 60).toFixed(2), notes: n, of: P.notes.length, pedals: foot, bad, loud: [v[0], v[v.length >> 1], v.at(-1)].map(x => +x.toFixed(2)).join(' ') }];
  }));
}
// phrases of a long evening: [i, dreamt, played]
export function* evening(P, d, seed, many, first = 0) { let i = first, was = null; for (let c = 0; c < many; c++) { const x = dream(P, i, d, seed, c, was); yield [x, play(P, x.i, x.notes, x)]; was = x; i = x.next >= P.phrases.length ? 0 : x.next; } }
// clashes that DREAM itself made: at least one of the two notes isn't where the piece has it. Has to be 0 (the pieces' own seconds are theirs, and last longer when it slows down)
export function sour(seeds = [1, 2, 3, 4, 5, 6], many = 40) {
  const o = {}; for (const P of PIECES) for (const d of [0.3, 0.6, 1]) {
    let bad = 0, n = 0; for (const seed of seeds) for (const [x] of evening(P, d, seed, many)) {
      const own = new Set(cut(P, x.i).map(q => q.s.toFixed(2) + ':' + mod12(q.k))), L = x.notes.map(q => ({ ...q, own: q.who !== 3 && own.has(q.s.toFixed(2) + ':' + mod12(q.k)) })); n += L.length;
      L.forEach((a, i) => { for (let j = 0; j < i; j++) { const b = L[j]; if ((a.own && b.own) || ![1, 11].includes(mod12(a.k - b.k))) continue; if (Math.min(a.s + a.l, b.s + b.l) - Math.max(a.s, b.s) > 0.3) bad++; } });
    } o[`${P.short} ${d}`] = `${bad} in ${n}`;
  } return o;
}
const mod12 = k => ((k % 12) + 12) % 12;
export function dreams(seeds = [1, 2, 3], many = 40) {
  const o = {}; for (const P of PIECES) for (const d of [0, 0.3, 0.6, 1]) {
    let sour = 0, n = 0, far = 0, long = 0, again = 0, jumps = 0, high = 0, bad = 0; const places = new Set(), t0 = performance.now();
    for (const seed of seeds) for (const [x, y] of evening(P, d, seed, many)) { sour += rub(y.notes); n += y.notes.length; far += y.notes.filter(q => q.far).length; long += y.long; if (x.again) again++; else if (x.next !== x.i + 1) jumps++; places.add(x.i); high = Math.max(high, ...y.notes.map(q => q.k)); bad += y.notes.filter(q => !Number.isFinite(q.t + q.long + q.v)).length; }
    o[`${P.short} ${d}`] = { 'sour per 100': +(100 * sour / n).toFixed(1), 'far %': Math.round(100 * far / n), again, jumps, places: places.size, 's per phrase': +(long / seeds.length / many).toFixed(1), high, bad, ms: +((performance.now() - t0) / seeds.length / many).toFixed(1) };
  } return o;
}
// some phrases one after the other, for piece() in pianos.js
export function joined(P, d, seed, many, first = 0) { let t = 0.4; const x = { notes: [], pedal: [], long: 0 }; for (const [, y] of evening(P, d, seed, many, first)) { x.notes.push(...y.notes.map(n => [t + n.t, n.k, n.long, n.v])); x.pedal.push(...y.pedal.map(([a, b]) => [t + a, t + b])); t += y.long; } x.long = t + 4; x.notes = x.notes.filter(n => n[0] >= 0); return x; }
// ---------- HOLD ----------
// a roll on a clock of our own: what it sends, with exact times. turns = [[step, r => ...]] while it plays
import { Roll } from '../devices/roll.js';
import { Param } from '../kit/params.js';
export async function dry({ bpm = 120, steps = 288, set = {}, opts = {}, turns = [], swing = 0 } = {}) {
  const p = Object.fromEntries(Roll.params().map(d => [d.id, new Param(d)])); for (const [k, v] of Object.entries(set)) p[k].set(v, 'restore');
  const sent = [], feet = [], ac = { currentTime: 0 }, inst = { id: 'x', dev: { many: true } }, host = { ac, running: true, home: () => 440, tuning: () => ({ oct: { value: 0 } }), seqTarget: () => inst, seqTargets: () => [inst], behind: () => inst };
  const r = Object.create(Roll.prototype); Object.assign(r, { host, p, opts, unsubs: [] }); Object.defineProperty(r, 'ac', { value: ac });
  Object.assign(r, { sheets: [], pos: 0, upto: null, marks: [], many: 0, said: new Map(), feet: new Set(), done: false, dur: 0.125, drop() {}, later(at, f) { f(); }, strike(n, t, end) { sent.push({ t, k: n.k, tune: n.tune, v: n.v, long: end - t }); }, foot(d, t) { feet.push([t, d]); } });
  const dur = 15 / bpm; let t = 1; for (let s = 0; s < steps; s++) { const d = dur * (1 + (s % 2 ? -swing : swing)); ac.currentTime = t - 0.15; for (const [at, f] of turns) if (at === s) f(r); r.before(s, t, d); t += d; }
  return { sent, feet, r, dur };
}
