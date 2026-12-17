// Parameter registry: every control is declared once here, and both the UI and the
// audio engine subscribe to it. Knobs work in normalized 0..1 space; the param maps
// that to real values through its curve (lin or log) and snaps stepped params.

export const bus = new EventTarget(); // 'change' events, detail = param (for displays)
const registry = new Map();
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

export const fmt = {
  hz: v => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + ' kHz' : v.toFixed(v < 100 ? 1 : 0) + ' Hz'),
  pct: v => Math.round(v * 100) + '%',
  cents: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + ' ct',
  num: d => v => v.toFixed(d),
  sec: v => (v < 1 ? Math.round(v * 1000) + ' ms' : v.toFixed(2) + ' s'),
  // 55 → "A1", 56.2 → "A1 +37¢"
  note(hz) {
    const m = 69 + 12 * Math.log2(hz / 440), r = Math.round(m), c = Math.round((m - r) * 100);
    const name = NOTE_NAMES[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1);
    return c ? `${name} ${c > 0 ? '+' : '−'}${Math.abs(c)}¢` : name;
  },
};
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
// a soft detent for pitch params: within `zone` cents of an equal-tempered semitone, sit on it
export const semitoneDetent = (hz, zone = 30) => {
  const m = 12 * Math.log2(hz / 440), r = Math.round(m);
  return Math.abs(m - r) * 100 < zone ? 440 * 2 ** (r / 12) : hz;
};

export class Param {
  constructor(spec) {
    // coarse/fine: normalized amount per wheel notch or arrow key (fine = with Shift)
    Object.assign(this, { curve: 'lin', unit: '', step: 0, bipolar: false, coarse: 0.02, fine: 0.002 }, spec);
    if (this.options) Object.assign(this, { min: 0, max: this.options.length - 1, step: 1 });
    this.default ??= this.bipolar ? (this.min + this.max) / 2 : this.min;
    this._v = this.default;
    this.subs = new Set();
  }
  get value() { return this._v; }
  get option() { return this.options?.[this._v]; }
  get steps() { return this.step ? Math.round((this.max - this.min) / this.step) + 1 : 0; }
  get norm() { return this.toNorm(this._v); }

  toNorm(v) {
    return this.curve === 'log'
      ? Math.log(v / this.min) / Math.log(this.max / this.min)
      : (v - this.min) / (this.max - this.min);
  }
  fromNorm(n) {
    n = clamp(n);
    return this.curve === 'log' ? this.min * (this.max / this.min) ** n : this.min + n * (this.max - this.min);
  }

  set(v, source) {
    v = clamp(v, this.min, this.max);
    if (this.step) v = this.min + Math.round((v - this.min) / this.step) * this.step;
    if (v === this._v) return;
    this._v = v;
    this.subs.forEach(fn => fn(v, this, source));
    bus.dispatchEvent(new CustomEvent('change', { detail: this }));
  }
  setNorm(n, source) { this.set(this.fromNorm(n), source); }
  reset() { this.set(this.default, 'reset'); }
  // one wheel notch / arrow key; stepped params move a whole step
  nudge(dir, fine = false) {
    if (this.step) this.set(this._v + dir * this.step);
    else if (this.detent && !fine) this.set(this.detent(this.fromNorm(this.norm + dir * this.coarse), Infinity));
    else this.setNorm(this.norm + dir * (fine ? this.fine : this.coarse));
  }

  format(v = this._v) {
    if (this.fmt) return this.fmt(v, this);
    if (this.options) return this.options[v];
    return (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2)) + (this.unit ? ' ' + this.unit : '');
  }
  on(fn) { this.subs.add(fn); return () => this.subs.delete(fn); }
}

export function define(spec) {
  const p = new Param(spec);
  registry.set(p.id, p);
  return p;
}
// a removed device's params leave the registry (their ids may be reused later)
export const undefine = id => registry.delete(id);
export const getParam = id => registry.get(id);
export const allParams = () => [...registry.values()];
export const snapshot = () => Object.fromEntries(allParams().map(p => [p.id, p.value]));
export const restore = s => Object.entries(s).forEach(([id, v]) => registry.get(id)?.set(v, 'restore'));
