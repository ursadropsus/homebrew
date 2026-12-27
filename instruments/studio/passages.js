// PASSAGES: a demo that somebody plays, in parts they call up. Each part goes round by itself and hands over to the next one (`then`); an arrow on a GAMEPAD (one without a cable)
// or a click on the cross at the bottom calls another, and it comes on the next bar line, never in the middle of one.
//   passages  { up: { name, bars, then: 'right', set: knobs that jump, turn: { knob: [to, over how many bars] }, notes: [[step, who, note (60 = middle C, or a drum: 'kick'), how many steps, how loud]] }, right, down, left, centre }
//             centre = a rest: without `bars` it stays until another is called. The arrow of the part that is playing calls it, so does a GAMEPAD's small right key (OPTIONS)
//   first     the one it begins with
// The studio's clock calls step() just before its devices get the same step. A hand on a knob wins, as in demo.js. What a note still holds is let go of when a passage is left, a
// moment after the new one has begun: a singer slides from one to the other.
import { getParam } from '../../kit/params.js';
import { TRACKS } from '../../devices/drums.js';
const BAR = 16;

export function createPassages(studio, { passages, first }, { onPart, onNext } = {}) {
  const hands = new Set(), turns = new Map(), timers = new Set(), live = new Map(), offs = [], ids = new Set(Object.values(passages).flatMap(p => [...Object.keys(p.set ?? {}), ...Object.keys(p.turn ?? {})]));
  for (const id of ids) offs.push(getParam(id).on((v, p, src) => { if (!['demo', 'mod', 'quiet'].includes(src)) { hands.add(id); turns.delete(id); } }));
  const put = (id, v) => { const p = getParam(id); if (!p || hands.has(id)) return; p.quiet = true; try { p.set(v, 'demo'); } finally { p.quiet = false; } };
  const heard = (t, fn) => { const id = setTimeout(() => { timers.delete(id); fn(); }, Math.max(0, (t - studio.ac.currentTime) * 1000)); timers.add(id); };
  const turning = setInterval(() => { const now = studio.ac?.currentTime ?? 0; for (const [id, { from, to, at, long }] of turns) { const k = Math.min(1, (now - at) / long), p = getParam(id); if (k < 0) continue; if (p) put(id, p.fromNorm(from + (p.toNorm(to) - from) * k)); if (k >= 1 || !p) turns.delete(id); } }, 40);
  let now = null, next = first, start = 0, count = 0; const lists = Object.fromEntries(Object.entries(passages).map(([k, p]) => [k, Map.groupBy(p.notes ?? [], n => n[0])]));
  const end = (id, t) => { const n = live.get(id); if (!n) return; live.delete(id); studio.inst.get(n.who)?.dev?.noteOff(id, t); };
  function sing([, who, note, long = 1, loud = .8], t, dur) {
    const dev = studio.inst.get(who)?.dev; if (!dev) return; if (typeof note === 'string') { dev.hit(TRACKS.indexOf(note), t, loud); return; }
    const id = `passage${count++}`, until = t + long * dur; dev.noteOn(id, 440 * 2 ** ((note - 69) / 12), t, loud); live.set(id, { who, until }); heard(until - .06, () => { if (live.get(id)?.until === until) end(id, until); });
  }
  function begin(k, s, t, dur) {
    const p = passages[k], again = k === now; now = k; next = null; start = s; const old = [...live.keys()];
    if (!again) { turns.clear(); for (const [id, v] of Object.entries(p.set ?? {})) put(id, v); for (const [id, [to, bars]] of Object.entries(p.turn ?? {})) if (!hands.has(id)) turns.set(id, { from: getParam(id)?.norm ?? 0, to, at: t, long: bars * BAR * dur }); }
    heard(t, () => onPart?.(k, p, again)); return () => old.forEach(id => { if (live.get(id)?.until > t + .02) end(id, t + .02); });
  }
  return {
    get now() { return now; }, get next() { return next; },
    call(k) {
      if (k === now && next == null && passages.centre) k = 'centre'; if (!passages[k] || (k === 'centre' && now === 'centre')) return false; next = k; onNext?.(k); return true;
    },
    step(s, t, dur) {
      let leave; if (now == null || (s - start) % BAR === 0 && (next || passages[now].bars && s - start >= passages[now].bars * BAR)) leave = begin(next ?? passages[now].then ?? now, s, t, dur);
      lists[now].get(s - start)?.forEach(n => sing(n, t, dur)); leave?.();
    },
    stop() { clearInterval(turning); timers.forEach(clearTimeout); offs.forEach(f => f()); turns.clear(); for (const id of [...live.keys()]) end(id, studio.ac?.currentTime ?? 0); },
  };
}

// the cross at the bottom of the page: what each arrow calls, which one plays, which one waits for the bar line
export function crossOf({ passages }, call) {
  const el = document.createElement('div'); el.className = 'passages'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'passages: the arrows on a controller call them, they come on the next bar');
  for (const [k, p] of Object.entries(passages)) { const b = document.createElement('button'); b.className = k; b.textContent = p.name; b.title = k === 'centre' ? `${p.about} · press the arrow that's lit once more, or the small key right of the touchpad` : `arrow ${k}: ${p.about ?? p.name} · comes on the next bar`; b.addEventListener('click', () => call(k)); el.append(b); }
  document.body.append(el); const mark = (name, k) => { for (const b of el.children) b.classList.toggle(name, b.classList.contains(k)); };
  return { playing(k) { mark('now', k); mark('soon', '-'); }, waits(k) { mark('soon', k); }, remove() { el.remove(); } };
}
