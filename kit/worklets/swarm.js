// SWARM: one crack in a pane, then another, until nobody can count them, over two clean tones. The page says how far it has come (x, 0..1); everything else is decided here.
// Cracks come by themselves (more and more often), and each can start others (the weaker the pane, the more). Every crack has a place on the pane: that is where it is heard, and
// where the page draws it (`log`). The pieces of sound are kit/glass.js; a crack = snap + plate + knock, then its run: small fractures at uneven moments, uneven in strength, never climbing.
import { Hall } from './space.js';
const TAU = Math.PI * 2, VOICES = 110, PANE = 3.2, OVER = [[1, 1], [2, .3], [3, .13], [4, .055], [5, .03]], rnd = Math.random, bell = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.7;
registerProcessor('hb-swarm', class extends AudioWorkletProcessor {
  constructor(o) {
    super(); const q = o.processorOptions; this.k = { on: 1, snap: .6, ring: .35, knock: .4, shards: .25, size: .5, run: .5, near: .4, spread: .5, room: .3, drone: .5, unease: .5, ...q.set }; this.bank = q.bank; this.v = Array.from({ length: VOICES }, () => ({ s: null }));
    this.x = this.want = 0; this.n = 0; this.id = 0; this.queue = []; this.log = []; this.notes = q.notes ?? []; this.quiet = 0; this.gate = 1; this.shut = false; this.hall = new Hall(1.6); this.ph = [0, 0]; this.ratio = 1.5; this.hz = q.hz ?? 440; this.dr = 0; this.busy = 0; this.lost = 0; this.tell = 0; this.count = 0; this.next = 0; this.live = false; this.stopped = false; this.soon = []; this.hits = 0; this.ahead = 0;
    this.port.onmessage = ({ data: m }) => { if (m === 'stop') this.stopped = true; else this.take(m); };
  }
  take(m) { if (m.ahead != null) this.ahead = m.ahead; if (m.set) Object.assign(this.k, m.set); if (m.hz) this.hz = m.hz; if (m.at != null || m.x != null || m.wait) { this.notes.push(m); this.notes.sort((a, b) => (a.at ?? 0) - (b.at ?? 0)); } if (m.hush) { this.live = false; this.queue.length = 0; } }
  event(m) {
    if (m.x != null || m.wait) this.heard = this.n;      // the clock is alive; without it everything falls silent after a while
    if (m.x != null) { this.want = m.x; if (!this.live) { this.live = true; this.x = m.x; this.next = 0; } }
    if (m.fresh) { this.shut = false; this.queue.length = 0; this.count = 0; this.log.push({ fresh: 1, t: currentTime }); }
    if (m.crack) this.crack({ size: .5 + .9 * m.crack, amp: m.crack, x: m.where, y: m.high });
    if (m.end) this.finish(m.end);
  }
  // how it ends: 'cut' = nothing is left but one tone; 'break' = the pane goes, all of it, and lies there
  finish(how) {
    this.queue.length = 0; this.shut = true; this.live = false; this.log.push({ end: how, t: currentTime });
    if (how === 'cut') { for (const v of this.v) if (v.s) v.cut = true; return; }
    const n = this.n; for (let k = 0; k < 90; k++) this.queue.push({ t: n + (.0 + .34 * rnd() ** 2.6) * sampleRate, q: { size: .6 + rnd(), amp: .9 * (1 - k / 130), x: rnd() * PANE, y: rnd(), mute: 1 } });
    for (let k = 0; k < 120; k++) this.queue.push({ t: n + (.05 + 2.6 * rnd() ** 2.2) * sampleRate, s: 1, pan: rnd() * 2 - 1, amp: .75 * rnd() ** 1.5 + .1 }); this.sort();
  }
  sort() { this.queue.sort((a, b) => b.t - a.t); }
  play(kind, amp, pan, far, rate = 1, tau = 0, wait = 0) {
    if (amp < .004) return; const all = this.bank[kind], s = all[rnd() * all.length | 0]; let v = this.v.find(v => !v.s); if (!v) { v = this.v[0]; for (const u of this.v) if (u.amp * u.e < v.amp * v.e) v = u; this.lost++; if (v.amp * v.e > amp) return; }
    const a = (Math.max(-1, Math.min(1, pan)) + 1) * Math.PI / 4; v.s = s; v.i = -wait; v.rate = rate; v.amp = amp; v.e = 1; v.q = tau ? Math.exp(-1 / tau / sampleRate) : 1; v.l = Math.cos(a) * amp; v.r = Math.sin(a) * amp; v.wet = .1 + .9 * far; v.dry = 1 - .72 * far; v.lp = 1 - Math.exp(-TAU * (15000 * (1 - far) + 4200 * far) / sampleRate); v.z = 0; v.cut = false; v.up = 0; v.by = kind === 'snap' || kind === 'shard' ? 1 : 1 / (1 + .006 * (1 - this.k.snap) ** 2.5 * sampleRate);      // little SNAP: the pane gives, instead of being struck
  }
  // q: size about .3 to 1.6, amp 0..1, from = the crack it started from
  crack({ size = 1, amp = 1, from = null, x, y, mute, hit }) {
    const { k } = this, side = rnd() < .5 ? -1 : 1, dir = from ? from.dir + side * (.35 + 1.1 * rnd()) : rnd() * TAU, len = (.14 + .55 * k.run + .4 * rnd() ** 2) * size, u = .2 + .8 * rnd(), c = { id: ++this.id, u, x: x ?? (from ? from.x + Math.cos(from.dir) * from.len * u : PANE * rnd()), y: y ?? (from ? from.y + Math.sin(from.dir) * from.len * u : rnd()), dir, len };
    if (c.x < 0 || c.x > PANE || c.y < 0 || c.y > 1) { c.x = Math.max(0, Math.min(PANE, c.x)); c.y = Math.max(0, Math.min(1, c.y)); c.dir += Math.PI; }
    this.count++; this.busy += 1; const g = amp * Math.min(1, (9 / Math.max(1, this.busy * 3)) ** .4), pan = p => (p / PANE * 2 - 1) * (.15 + .85 * k.spread), far = rnd() < k.near ** 2 * .7 ? 0 : (1 - .75 * k.near) * (.45 + .55 * rnd()), p0 = pan(c.x), heavy = 2 ** ((.5 - k.size) * 2.2), wob = () => heavy * 2 ** (bell() * .16) / size ** .25, tau = .0022 * 60 ** k.ring;
    this.play('snap', g * k.snap * 2.6 * Math.min(1.2, size), p0, far, wob() ** .5); this.play('plate', g * (.5 + .75 * k.ring) * size ** .6, p0, far, wob(), tau); this.play('knock', g * k.knock * .9 * size, p0, far * .6, wob());
    // the run: it goes and sticks and goes. Moments and strengths are uneven, and none of it has to do with its pitch
    const many = Math.round((1 + 13 * k.run * rnd()) * size * (this.busy > 25 ? .6 : 1) * (k.run > .02 ? 1 : 0)); let at = 0; for (let j = 0; j < many; j++) { at += .0025 + .022 * k.run ** .5 * Math.exp(bell() * .95 - .4); if (at > .5) break; const a = g * .5 * Math.exp(bell() * .7 - .35) * (1 - .5 * j / many), p = pan(c.x + Math.cos(c.dir) * c.len * (j + 1) / many), w = at * sampleRate; this.play('snap', a * k.snap * 1.1, p, far, wob() ** .5, 0, w); this.play('plate', a * (.35 + .7 * k.ring), p, far, wob() * 1.12, tau * .55, w); }
    if (rnd() < k.shards * .75) for (let j = rnd() * 2.6 * size | 0; j >= 0; j--) this.play('shard', g * k.shards * (.25 + .7 * rnd()), p0 + bell() * .25, far, wob(), .02 + .3 * k.ring, (.05 + .5 * rnd()) * sampleRate);
    if (this.log.length < 240) this.log.push({ id: c.id, u, from: from?.id, x: c.x, y: c.y, dir: c.dir, len: c.len, t: currentTime, size, mute, hit });
    if (mute || this.shut) return; const weak = .12 + .74 * this.x ** .8; let kids = 0; for (let l = Math.exp(-weak), z = rnd(); z > l && kids < 5; z *= rnd()) kids++;
    for (let j = 0; j < kids; j++) this.queue.push({ t: this.n - Math.log(1 - rnd()) * (.12 + .55 * (1 - this.x)) * sampleRate, q: { size: Math.max(.3, size * (.65 + .4 * rnd())), amp: amp * (.7 + .3 * rnd()), from: c } }); if (kids) this.sort();
  }
  // the cracks that come by themselves are drawn lots for in advance, so that whoever shows the pane from inside can send something flying at the right place: the i-th from now
  coming(i) { while (this.soon.length <= i) this.soon.push({ gap: -Math.log(1 - rnd()) * .55 + .45, q: { size: .7 + .8 * rnd(), amp: .75 + .25 * rnd(), x: PANE * rnd(), y: rnd(), hit: ++this.hits } }); return this.soon[i]; }
  view() { const r = .24 * 2 ** (this.x ** .8 * 6), out = []; let n = this.next; if (this.live && this.k.on && !this.shut) for (let i = 0; i < this.ahead; i++) { const { gap, q } = this.coming(i); out.push([q.hit, Math.max(0, n) / r, q.x, q.y, q.size]); n += gap; } return out; }
  process(_, [out]) {
    if (this.stopped) return false; const [L, R = L] = out, N = L.length, { k, hall } = this, end = this.n + N, now = currentTime;
    while (this.notes.length && (this.notes[0].at ?? 0) <= now + N / sampleRate) this.event(this.notes.shift());
    if (this.n - (this.heard ?? 0) > 1.3 * sampleRate) { this.live = this.shut = false; } if (!k.on) this.queue.length = 0;
    this.x += (this.want - this.x) * (1 - Math.exp(-N / sampleRate / .15)); this.busy *= Math.exp(-N / sampleRate / .33);
    if (this.live && k.on && !this.shut) { this.next -= N / sampleRate * .24 * 2 ** (this.x ** .8 * 6); if (this.next <= 0) { const { gap, q } = this.coming(0); this.soon.shift(); this.next += gap; this.crack(q); } }
    while (this.queue.length && this.queue.at(-1).t < end) { const e = this.queue.pop(); if (e.s) this.play('shard', e.amp * (.35 + .65 * k.shards), e.pan, .3 + .5 * rnd(), 2 ** ((.5 - k.size) * 1.6 + bell() * .2), .03 + .3 * k.ring); else if (e.q) this.crack(e.q); }
    // the two tones: far apart while there is little to hear, then sinking until they rub. Nothing under them
    const f = this.hz, u = k.unease, x = this.x, want = this.shut || !k.on ? 1 : 1 + u * (.55 * (1 - x) ** 2.2 + .011 + .012 * x), tone = k.drone ** 2 * .13 * (k.on && (this.live || this.shut) ? (this.shut ? .5 : 1) : 0), a1 = 1 - Math.exp(-1 / sampleRate / .7); hall.set(.4 + 3.2 * k.room, 5200);
    let two = 0; for (let i = 0; i < N; i++) {
      let l = 0, r = 0, wl = 0, wr = 0;
      for (const v of this.v) { if (!v.s) continue; if (v.i < 0) { v.i++; if (v.cut) v.s = null; continue; } const j = v.i | 0, s = v.s; if (j + 1 >= s.length || v.e < .0008) { v.s = null; continue; } let y = s[j] + (s[j + 1] - s[j]) * (v.i - j); if (v.up < 1) { v.up = Math.min(1, v.up + v.by); y *= v.up; } v.i += v.rate; v.e *= v.cut ? v.q * .985 : v.q; v.z += v.lp * (y * v.e - v.z); y = v.z; l += y * v.l * v.dry; r += y * v.r * v.dry; wl += y * v.l * v.wet; wr += y * v.r * v.wet; }
      this.ratio += (want - this.ratio) * a1 * .8; this.dr += (tone - this.dr) * a1; two = 0; for (let c = 0; c < 2; c++) { this.ph[c] += f * (c ? this.ratio : 1) / sampleRate; this.ph[c] -= this.ph[c] | 0; let y = 0; for (const [h, a] of OVER) y += a * Math.sin(TAU * h * this.ph[c]); two += y * (c ? .8 * Math.min(1, u * 8) : 1); } two *= this.dr;
      hall.run(wl + two * .12, wr + two * .12); const w = .15 + 1.5 * k.room; L[i] = this.lim(l * .85 + two + hall.l * w * k.room ** .5); R[i] = this.lim(r * .85 + two + hall.r * w * k.room ** .5);
    }
    if (!hall.ok) hall.clear(); this.n = end; if ((this.tell += N) > sampleRate / 45) { this.tell = 0; this.port.postMessage({ x: this.x, count: this.count, busy: this.busy, two: this.ratio, shut: this.shut, lost: this.lost, log: this.log, ...(this.ahead && { now: currentTime, soon: this.view() }) }); this.log = []; } return true;
  }
  lim(x) { const a = Math.abs(x); return a < .24 ? x : Math.sign(x) * (.24 + .17 * Math.tanh((a - .24) / .17)); }
});
