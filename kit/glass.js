// Breaking glass, worked out once and then played in pieces by 'hb-swarm'. Four kinds of sound, each many times over so none is heard twice in a row:
// snap = the fracture: under a millisecond and all highs. plate = the pane it runs through: so many tones so close together that none is a note.
// knock = the pane bending: a dull thud out of noise, never a tone (that was a wooden bar). shard = a small piece landing and bouncing: few tones, all high, a little longer.
// What a pane must not do is climb: evenly spaced hits whose tones go up are a stick along a xylophone (the user, 2026-12-30, of the first sketch).
const TAU = Math.PI * 2, kept = new Map();
export const KINDS = { snap: 24, plate: 26, knock: 12, shard: 30 };
function dice(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function glass(rate) {
  if (kept.has(rate)) return kept.get(rate);
  const r = dice(4711), n = () => (r() + r() + r() + r() - 2) * 1.7, out = {}, top = rate * .44;
  // a tone that dies away, added to x from sample `at`
  const ring = (x, at, hz, amp, tau) => { if (hz > top) return; const w = TAU * hz / rate, q = Math.exp(-1 / (tau * rate)), a = 2 * q * Math.cos(w), b = -q * q, end = Math.min(x.length, at + Math.ceil(tau * 7 * rate)), p = r() * TAU; let y1 = amp * Math.sin(p - w) / q, y2 = amp * Math.sin(p - 2 * w) / q / q; for (let i = at; i < end; i++) { const y = a * y1 + b * y2; x[i] += y; y2 = y1; y1 = y; } };
  // the fracture itself: a jump and a breath of the highest noise
  const crack = (x, at, amp, tau) => { let last = 0, end = Math.min(x.length, at + Math.ceil(tau * 8 * rate)); for (let i = at; i < end; i++) { const v = n(); x[i] += (v - last * .85) * amp * Math.exp(-(i - at) / tau / rate); last = v; } if (at + 2 < x.length) { x[at] += amp * 2.2; x[at + 1] -= amp * 2.6; x[at + 2] += amp * .8; } };
  const make = { snap() { const x = new Float32Array(rate * .02 | 0); crack(x, 2, 1, .00015 + .0009 * r() ** 2); for (let k = r() * 3 | 0; k > 0; k--) crack(x, (.0004 + .005 * r() ** 2) * rate | 0, .15 + .5 * r(), .0002 + .0005 * r()); return x; },
    plate() { const x = new Float32Array(rate * .26 | 0), mid = 3200 * 2 ** (r() * 1.3), many = 150; for (let k = 0; k < many; k++) { const hz = 850 + (15500 - 850) * (k + r()) / many, far = Math.log2(hz / mid); ring(x, 0, hz, Math.exp(n() * .55) * Math.exp(-far * far * (far < 0 ? .75 : .42)), .026 * (3000 / hz) ** .7 * (.5 + r())); } return x; },
    knock() { const x = new Float32Array(rate * .06 | 0), c = 1 - Math.exp(-TAU * (420 + 500 * r()) / rate), d = 1 - Math.exp(-TAU * 130 / rate), tau = .003 + .005 * r(); let a = 0, b = 0, z = 0; for (let i = 0; i < x.length; i++) { a += c * (n() - a); b += c * (a - b); z += d * (b - z); x[i] = (b - z) * Math.min(1, i / rate / .0007) * Math.exp(-i / rate / tau); } return x; },
    shard() { const x = new Float32Array(rate * .4 | 0), many = 4 + r() * 6 | 0, f = Array.from({ length: many }, () => [3300 + 9500 * r() ** .9, .3 + r(), .006 + .05 * r() ** 2.2]); let at = 0, amp = 1; for (let k = 0; k < 1 + r() * 4; k++) { for (const [hz, a, tau] of f) ring(x, at | 0, hz * (1 + .004 * n()), amp * a * r(), tau); crack(x, at | 0, amp * .5, .0002); at += (.018 + .08 * r()) * rate; amp *= .25 + .5 * r(); if (at > x.length * .8) break; } return x; } };
  for (const [k, many] of Object.entries(KINDS)) out[k] = Array.from({ length: many }, () => { const x = make[k](); let e = 0, m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] /= m; const f = Math.min(64, x.length); for (let i = 1; i <= f; i++) x[x.length - i] *= (i - 1) / f; return x; });
  kept.set(rate, out); return out;
}
