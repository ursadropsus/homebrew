// What GAMEPAD and MIDI KEYBOARD have in common: a module with many parts (`static list`), each with a socket for notes and one for a dial.
// Who plays whom is `opts.hands`; `plays` = slot → instruments, kept up to date by the module itself.
import { Player } from './sequencer.js';

// IN TIME: a note waits for the next one of these (in steps of the rack). New ones at the END
export const TIMES = { free: 0, '1/16': 1, '1/8': 2, '1/4': 4 }, TUNES = ['scale', 'chord'];
const LATE = .025, EARLY = .03;      // s: this shortly after a beat still counts as on it, and this shortly before it's already the next one's

export class Hands extends Player {
  value = 0; vals = Array(this.constructor.list.length).fill(0); count2 = 0; queue = new Set(); chord = ''; sounding = new Map();
  depth(slot) { const a = this.p[`amt${slot + 1}`].value; return a * Math.abs(a); }
  both(slot) { return !!this.constructor.list[slot].both; }
  out(slot) { return this.vals[slot] ?? 0; }
  reach(d, slot) { return this.both(slot) ? [Math.abs(d), Math.abs(d)] : d > 0 ? [0, d] : [-d, 0]; }
  letGo() { for (const k of [...this.sounding.keys()]) this.up(k); this.forget(); }
  // nothing waits any more, and what the waiting ones still held stops
  forget() { for (const n of this.queue) { this.end(n.ids); n.ids = []; n.due = null; } this.queue.clear(); }

  // ---------- notes ----------
  // One for as long as something is held, on everybody this socket plays. With IN TIME it waits for its beat; whatever comes until then takes its place
  down(slot, sub, d, loud, shift = 0) {
    const key = `${slot}:${sub}`, n = this.sounding.get(key) ?? { ids: [] }; for (const q of this.queue) if (q.key === key && q !== n) { this.queue.delete(q); n.ids.push(...q.ids); q.ids = []; }      // what it still held ends when this one sounds
    Object.assign(n, { key, slot, d, due: { loud, shift } }); this.sounding.set(key, n);
    const at = this.when(this.ac.currentTime); if (at == null) this.queue.add(n); else { this.queue.delete(n); this.fire(n, at); }
  }
  // when a note that is played now may sound: at once, or null = with the next beat that is handed out
  when(now) {
    const every = TIMES[this.p.time.option]; if (!every) return now;
    const dur = 15 / this.host.tempo.value, past = (((this.host.position(now) % every) + every) % every) * dur, left = every * dur - past;
    return past < Math.min(LATE, .4 * every * dur) ? now : left < EARLY ? now + left : null;
  }
  // The old one is let go after the new one starts, so whoever can slide does. again: only the chord has changed, so nothing is hit
  fire(n, t, again = false) {
    const { host } = this, { loud, shift } = (n.last = n.due ?? n.last), old = n.ids, now = this.ac.currentTime; n.due = null; n.ids = []; t = Math.max(t, now);
    for (const to of this.plays?.get(n.slot) ?? []) {
      if (!to?.dev) continue;
      if (to.type === 'drums') { if (!again) { to.dev.hit(this.drum(n), Math.max(t, now + .004), .3 + .8 * loud); host.sent?.(this.id, to.id, t, loud, n.slot); } continue; }
      if (to.type === 'arp' && !again && !TIMES[this.p.time.option]) to.dev.begin();
      const id = `${this.id}:${n.key}:${this.count2 = (this.count2 + 1) % 10000}:${to.id}`; if (to.dev.noteOn(id, this.pitch(to, n.d, t) * 2 ** (this.p.oct.value + shift), t, loud) === false) continue;
      host.sent?.(this.id, to.id, t, loud, n.slot); this.live.set(id, to); n.ids.push(id);
    }
    this.end(old, t); if (n.gone) this.later(t + .14, () => this.end(n.ids, t + .14));
  }
  drum(n) { return n.d % 6; }
  // the pitch of step d: of the instrument's scale, or up the notes of the chord that is heard at t (its root, third, fifth, root...)
  pitch(to, d, t) {
    const { host } = this, chord = this.p.tune.value ? host.chordFor?.(null, Math.floor(host.position(t) + .3))?.chord : null; if (!chord?.length) return host.noteOf(to, d);
    const mod = x => ((x % 12) + 12) % 12, root = mod(chord[0]), up = [...new Set(chord.map(c => mod(c - root)))].sort((a, b) => a - b), n = up.length;
    return host.home() * 2 ** (host.tuning(to).oct.value + ((root > 6 ? root - 12 : root) + up[d % n] + 12 * Math.floor(d / n)) / 12);
  }
  end(ids, t = this.ac.currentTime) { for (const id of ids) { this.live.get(id)?.dev?.noteOff(id, t); this.live.delete(id); } }
  up(key) { const n = this.sounding.get(key); if (!n) return; this.sounding.delete(key); if (n.due) n.gone = true; else this.end(n.ids); }

  // what waited for this beat, and held notes that move on with the chord
  step(s, t, dur) {
    if (!this.p.on.value) return; const every = TIMES[this.p.time.option];
    if (every && s % every === 0) this.later(t, () => { for (const n of [...this.queue]) { this.queue.delete(n); this.fire(n, t); } });
    if (this.p.tune.value) { const is = String(this.host.chordFor?.(null, s)?.chord ?? ''); if (is !== this.chord) { this.chord = is; this.later(t, () => { for (const n of this.sounding.values()) if (n.ids.length && !n.due && !n.exact) this.fire(n, t, true); }); } }
  }
  allNotesOff() { this.forget(); super.allNotesOff(); this.sounding.clear(); }
}
