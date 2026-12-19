// Finding the drum hits in a piece of sound: when they are, and whether each is more like a kick, a snare or a hi-hat.
// Three bands are watched for sudden rises: lows (kick), the middle (snare) and highs (hi-hat).
const HOP = 0.004;

function filtered(x, rate, type, f) {                      // two second-order filters in a row
  const w = 2 * Math.PI * Math.min(f / rate, 0.45), c = Math.cos(w), a = Math.sin(w) / Math.SQRT2, n = 1 + a, hi = type === 'high';
  const b1 = (hi ? -(1 + c) : 1 - c) / n, b0 = Math.abs(b1) / 2, a1 = -2 * c / n, a2 = (1 - a) / n;
  for (let pass = 0; pass < 2; pass++) {
    const y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
    x = y;
  }
  return x;
}
// how much louder each moment is than the 24 ms before it
function rises(x, rate) {
  const h = Math.round(HOP * rate), n = Math.floor(x.length / h), e = new Float32Array(n), up = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * h; j < (i + 1) * h; j++) s += x[j] * x[j]; e[i] = Math.sqrt(s / h); }
  for (let i = 0; i < n; i++) {
    let was = 0; for (let k = 1; k <= 6; k++) was += (e[i - k] ?? 0) / 6;
    const now = Math.max(e[i], e[i + 1] ?? 0, e[i + 2] ?? 0);
    up[i] = now > was * 1.4 ? now - was : 0;
  }
  return up;
}

// → [{ at: seconds, len: until the next one, low, mid, high (0..1: how strong in each band), kinds: ['kick', ...], loud }]
export function findHits(l, r, rate, until = l.length / rate) {
  const x = Float32Array.from(l, (v, i) => (v + r[i]) / 2);
  const bands = { low: filtered(x, rate, 'low', 130), mid: filtered(filtered(x, rate, 'high', 350), rate, 'low', 3200), high: filtered(x, rate, 'high', 6500) };
  const ups = Object.entries(bands).map(([name, b]) => { const up = rises(b, rate); return { name, up, top: up.reduce((a, v) => Math.max(a, v), 0) }; });
  const most = Math.max(...ups.map(b => b.top)), seen = [];
  if (most < 1e-4) return [];
  for (const { name, up, top } of ups) {
    if (top < most * 0.02) continue;                       // nothing but leftovers in this band
    for (let i = 0; i < up.length; i++) {
      if (up[i] < top * 0.16) continue;
      let best = true;
      for (let k = -14; k <= 14; k++) if ((up[i + k] ?? 0) > up[i] || (k < 0 && up[i + k] === up[i])) { best = false; break; }
      if (best) seen.push({ at: i * HOP, band: name, s: up[i] / top });
    }
  }
  seen.sort((a, b) => a.at - b.at);
  const hits = [];
  for (const o of seen) {
    let h = hits.at(-1);
    if (!h || o.at - h.at > 0.045) hits.push(h = { at: o.at, low: 0, mid: 0, high: 0 });
    h[o.band] = Math.max(h[o.band], o.s);
  }
  const rings = h => {                                     // how much of the middle is still there a moment later: a snare rings, a kick's click doesn't
    let s = 0; const a = Math.round((h.at + 0.028) * rate), z = Math.min(x.length, a + Math.round(0.04 * rate));
    for (let i = a; i < z; i++) s += bands.mid[i] ** 2;
    return Math.sqrt(s / Math.max(1, z - a));
  };
  for (const h of hits) {
    // the exact start: where it first gets to a quarter of its top
    const a = Math.max(0, Math.round((h.at - 0.012) * rate)), z = Math.min(x.length, Math.round((h.at + 0.03) * rate));
    let top = 0; for (let i = a; i < z; i++) top = Math.max(top, Math.abs(x[i]));
    let i = a; while (i < z && Math.abs(x[i]) < top / 4) i++;
    h.at = Math.max(0, i / rate - 0.002);
    h.ring = rings(h);
  }
  const ringing = Math.max(...hits.map(h => h.ring)) || 1;
  for (const h of hits) {
    h.ring /= ringing; h.kinds = [];
    if (h.low >= 0.4) h.kinds.push('kick');
    if (h.mid >= 0.35 && h.ring >= 0.35) h.kinds.push('snare');
    else if (h.high >= 0.18) h.kinds.push('hat');
    if (!h.kinds.length) h.kinds.push(h.low >= h.mid && h.low >= h.high ? 'kick' : h.mid > h.high ? 'snare' : 'hat');
    h.loud = Math.max(h.low, h.mid, h.high);
  }
  const all = hits.filter(h => h.at < until).slice(0, 32);
  all.forEach((h, i) => { h.len = (all[i + 1]?.at ?? l.length / rate) - h.at; });
  return all;
}
// the clearest example of each kind: → { kick: place in the list, ... }
export function clearest(hits) {
  const how = { kick: h => h.low - 0.5 * h.mid - 0.3 * h.high, snare: h => h.mid + h.ring + 0.4 * h.high - 0.7 * h.low, hat: h => h.high - h.mid - h.low }, out = {};
  for (const k in how) hits.forEach((h, i) => { if (h.kinds.includes(k) && (out[k] == null || how[k](h) + Math.min(h.len, 0.2) > how[k](hits[out[k]]) + Math.min(hits[out[k]].len, 0.2))) out[k] = i; });
  return out;
}
