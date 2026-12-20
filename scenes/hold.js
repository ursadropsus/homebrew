// What FREEZE and DELAY do to the place and the light. Like replay.js: numbers only, times in seconds, nothing here draws.

// FREEZE: the world stands still while the sound does. FADE is how gently it stops and starts again, WANDER lets it drift
// through its last moments, as the sound does, and every new moment the module grabs is a jump ahead. Let go, and the world
// goes on from where it stood.
const BACK = 1.5, STEP = 1 / 30;                                  // how far WANDER reaches; s of world per step when it catches up
export class Ice {
  frost = 0;                                                      // 0 to 1: how cold it looks
  #want = null; #n = 0; #still = 0; #owed = 0; #past = []; #phase = 0; #back = 0; #jumped = -1;
  // { id, n: which moment, at: when it's grabbed, wander, fade, level }, or null: let go
  tell(m) { this.#want = m; }
  get frozen() { return this.#still > 0.5; }
  // → { dt: how far the world moves now, jump: steps of STEP to run first }
  step(now, dt) {
    const w = this.#want && now >= this.#want.at ? this.#want : null, tc = Math.max(0.03, Math.min(0.7, ((this.#want ?? this.last)?.fade ?? 0.3) / 3));
    if (this.#want) this.last = this.#want;
    let jump = 0;
    if (w && this.#n !== w.id + w.n) {
      // at most three jumps a second: each one is a new picture all at once
      if (this.#n && this.#still > 0.9) { if (now - this.#jumped > 0.33) { jump = Math.round(Math.min(2, this.#owed) / STEP); this.#jumped = now; this.#owed = 0; this.#phase = 0; this.#back = 0; } }
      this.#n = w.id + w.n;
    }
    // between a new moment being announced and grabbed, the old one holds
    const hold = this.#want && (w || this.#still > 0.5);
    if (!hold) this.#n = 0;
    this.#still += ((hold ? 1 : 0) - this.#still) * (1 - Math.exp(-dt / tc));
    if (hold && this.#still > 0.985) this.#still = 1; else if (!hold && this.#still < 0.015) this.#still = 0;
    this.frost += ((hold ? 0.35 + 0.65 * Math.min(1, this.#want.level * 1.3) : 0) - this.frost) * (1 - Math.exp(-dt / Math.max(0.12, tc)));
    if (!hold && this.frost < 0.005) this.frost = 0;
    if (this.#still === 1) { this.#phase += dt * 0.9; this.#back = this.#want.wander * BACK * (0.5 - 0.5 * Math.cos(this.#phase)); }
    else { this.#phase = 0; this.#back *= Math.exp(-dt * 4); }
    const go = dt * (1 - this.#still);
    this.#owed = hold ? this.#owed + dt - go : 0;
    return { dt: go, jump };
  }
  // the moment to show. live: what the scene drew now. The past is kept in the world's own time, so it lasts as long as the freeze
  look(live) {
    const p = this.#past;
    if (!p.length || live.time > p.at(-1).time + 0.004) { p.push(live); while (p[0].time < live.time - BACK - 0.2) p.shift(); }
    if (this.#still < 1 && this.#back < 0.01) return live;
    const want = live.time - this.#back, i = Math.max(0, p.findLastIndex(s => s.time <= want + 1e-6));
    return { ...p[i], time: Math.max(p[0].time, want) };
  }
}

// DELAY: every echo is a copy of the lamp, at the moment it's heard: left, right, left, further out each time, fainter by
// what REPEATS says, darker by its brightness knob. They follow how loud the sound going in was one, two, three echo times ago.
export const COPIES = 6;
export class Echo {
  s = new Float32Array(COPIES);                                   // how strong each copy is
  set = null;                                                     // { secs, repeats, width, tone, mix }
  #heard = []; #top = 0; #last = 0;
  tell(m, now) {
    if (m) this.set = m;
    const v = m?.level ?? 0;
    this.#top = Math.max(v, 0.02, this.#top * Math.exp(-(now - this.#last) / 10)); this.#last = now;
    this.#heard.push({ at: now, v: v / this.#top });
    while (this.#heard[0].at < now - 14) this.#heard.shift();
  }
  step(now, dt) {
    const e = this.set;
    if (!e) return 0;
    let most = 0;
    for (let k = 0; k < COPIES; k++) {
      const at = now - (k + 1) * e.secs, gain = Math.min(1, e.mix * 1.8) * e.repeats ** k;
      let v = 0;
      for (let i = this.#heard.length; i--;) { const h = this.#heard[i]; if (h.at <= at - 0.07) break; if (h.at <= at) v = Math.max(v, h.v); }
      const to = v < 0.08 ? 0 : v * gain, s = this.s[k];
      this.s[k] = s + (to - s) * (1 - Math.exp(-dt * (to > s ? 22 : 2.4)));             // quick to come, slow to go: fast echoes glow, they never flicker
      most = Math.max(most, this.s[k]);
    }
    return most;
  }
  // where copy k is, from the lamp, in px. No width: they rise straight up instead
  place(k) {
    const { secs, width } = this.set, far = Math.max(70, Math.min(230, secs * 330)) * (k + 1);
    return [(k % 2 ? 1 : -1) * width * far, -(1 - width) * far * 0.6 - 10 * k];
  }
}
