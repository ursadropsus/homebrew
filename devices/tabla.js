// TABLA: the pair of drums of Hindustani music, made live in 'hb-tabla' (kit/worklets/tabla.js), playing a taal on the rack's
// clock: its theka (the bols that make the cycle), more or fewer strokes between them (DENSITY), improvised fills before sam (FILLS)
// and now and then a tihai: a phrase played three times that lands exactly on sam. One matra (beat) = a quarter note, so a taal
// of 6, 7 or 10 matras crosses the rack's bar lines, as it does with any other music. The dayan is tuned to Sa (the rack's KEY).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// what a bol is made of: strokes on the dayan (na tin tun ta te re) and the bayan (ge ke)
export const BOLS = {
  dha: ['na', 'ge'], dhin: ['tin', 'ge'], dhi: ['tin', 'ge'], na: ['na'], ta: ['na'], tin: ['tin'], tun: ['tun'],
  ti: ['te'], te: ['te'], re: ['re'], ke: ['ke'], ka: ['ke'], ge: ['ge'], ghe: ['ge'], tu: ['tun'],
};
// the taals: theka by matra, where its sections start, which section is khali (open: no bayan). New ones go at the END
export const TAALS = {
  teentaal: { bols: ['dha', 'dhin', 'dhin', 'dha', 'dha', 'dhin', 'dhin', 'dha', 'dha', 'tin', 'tin', 'ta', 'ta', 'dhin', 'dhin', 'dha'], parts: [0, 4, 8, 12] },
  keherwa: { bols: ['dha', 'ge', 'na', 'ti', 'na', 'ka', 'dhi', 'na'], parts: [0, 4] },
  dadra: { bols: ['dha', 'dhin', 'na', 'dha', 'tin', 'na'], parts: [0, 3] },
  rupak: { bols: ['tin', 'tin', 'na', 'dhi', 'na', 'dhi', 'na'], parts: [0, 3, 5] },
  jhaptaal: { bols: ['dhi', 'na', 'dhi', 'dhi', 'na', 'ti', 'na', 'dhi', 'dhi', 'na'], parts: [0, 2, 5, 7] },
};
// pieces a fill is made of, in 16ths: [bol, length]
const PIECES = [
  [['dha', 2], ['te', 1], ['te', 1]], [['dha', 2], ['ge', 1], ['na', 1]], [['te', 1], ['re', 1], ['ke', 1], ['te', 1]],
  [['dha', 1], ['te', 1], ['re', 1], ['ke', 1]], [['ta', 2], ['ke', 2]], [['dhin', 2], ['na', 2]], [['ge', 1], ['ge', 1], ['na', 2]],
];
const TIHAI = [['dha', 2], ['te', 1], ['te', 1]];            // + 'dha'; three times, the last dha on sam
const STRUCK = { ge: 'kick', ke: 'kick', na: 'snare', tin: 'snare', tun: 'snare', ta: 'snare', te: 'hat', re: 'hat' };

export class Tabla extends Device {
  static type = 'tabla';
  static family = 'instrument';
  static params() {
    return [
      { id: 'on', label: 'on', options: ['off', 'on'], default: 1 },
      { id: 'taal', label: 'taal', options: Object.keys(TAALS), default: 0 },
      { id: 'density', label: 'density', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'fills', label: 'fills', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'tihai', label: 'tihai', min: 0, max: 1, default: 0.25, fmt: fmt.pct },
      { id: 'bend', label: 'bayan bend', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'tune', label: 'tuning', min: -12, max: 12, step: 1, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v, mod: false },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-tabla', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0);
    this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.seen = { dayan: 0, bayan: 0 };
    this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.plan = null; this.played = [];                     // this cycle's strokes by step; what sounded when (for the bol strip)
    this.unsubs.push(host.onKey(() => this.apply()));
    this.watch();
  }
  // the dayan's pitch: Sa between 200 and 400 Hz, moved by TUNING
  sa() { let h = this.host.home(); while (h < 200) h *= 2; while (h >= 400) h /= 2; return h * 2 ** (this.p.tune.value / 12); }
  knobs() { const { p } = this; return { sa: this.sa(), bend: p.bend.value, tone: p.tone.value }; }
  apply() {
    this.node.port.postMessage({ set: this.knobs() });
    this.to(this.lvl.gain, this.p.level.value ** 2 * 2.3, 0.05);      // measured: about a dB under DRUMS at their defaults
  }
  taal() { return TAALS[this.p.taal.option] ?? TAALS.teentaal; }
  // a cycle's strokes, step by step: the theka, strokes between (DENSITY), and at its end maybe a fill or a tihai
  write(cycle) {
    const T = this.taal(), C = T.bols.length * 4, { p } = this, plan = Array(C).fill(null);
    let seed = (cycle * 9301 + T.bols.length * 49297) % 233280 || 1;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const d = p.density.value, khali = T.parts.length > 1 ? T.parts[Math.floor(T.parts.length / 2)] : -1;
    const inKhali = m => khali >= 0 && m >= khali && m < (T.parts.find(x => x > khali) ?? T.bols.length);
    T.bols.forEach((bol, m) => {
      const start = T.parts.includes(m), loud = m === 0 ? 1 : start ? 0.88 : 0.72;
      if (d >= 0.22 || start) plan[m * 4] = { bol, loud };
      if (d > 0.5 && rnd() < (d - 0.5) * 1.6) plan[m * 4 + 2] = { bol: inKhali(m) || rnd() < 0.5 ? 'na' : 'ge', loud: 0.45 };
      if (d > 0.78 && rnd() < (d - 0.78) * 3) { plan[m * 4 + 1] = { bol: 'te', loud: 0.4 }; plan[m * 4 + 3] = { bol: rnd() < 0.5 ? 're' : 'ke', loud: 0.38 }; }
    });
    const end = (from, list) => { let s = from; for (const [bol, len, loud = 0.8] of list) { for (let k = s; k < s + len && k < C; k++) plan[k] = null; if (s < C && bol) plan[s] = { bol, loud }; s += len; } };
    if (rnd() < p.tihai.value * 0.6 && C >= 16) {              // 4 + 2 + 4 + 2 + 4 = the last 16 steps; the third dha is the next sam
      end(C - 16, [...TIHAI, ['dha', 2, 0.9], ...TIHAI, ['dha', 2, 0.9], ...TIHAI]);
      this.tihai = cycle;
    } else if (rnd() < p.fills.value * 0.8) {
      const L = (T.bols.length - (T.parts.at(-1) ?? 0) <= 2 ? 2 : Math.min(4, T.bols.length - T.parts.at(-1))) * 4, list = [];
      for (let left = L; left > 0;) { const piece = PIECES[Math.floor(rnd() * PIECES.length)], len = piece.reduce((a, x) => a + x[1], 0); if (len > left) { list.push(['dha', left, 0.75]); break; } list.push(...piece.map(([b, l]) => [b, l, 0.6 + 0.25 * rnd()])); left -= len; }
      end(C - L, list);
    }
    return { cycle, C, plan };
  }
  step(s, t, dur) {
    if (!this.p.on.value) return;
    const C = this.taal().bols.length * 4, cycle = Math.floor(s / C), k = ((s % C) + C) % C;
    if (!this.plan || this.plan.cycle !== cycle || this.plan.C !== C) this.plan = this.write(cycle);
    const x = this.plan.plan[k];
    if (!x) return;
    const strokes = BOLS[x.bol] ?? [x.bol], wobble = (Math.random() - 0.5) * 0.004;
    this.node.port.postMessage({ hit: { bol: strokes, at: t + Math.max(0, wobble), loud: x.loud * (0.94 + 0.12 * Math.random()) } });
    for (const st of new Set(strokes.map(s => STRUCK[s]))) this.host.struck?.(st, t, this.id);
    this.played.push({ t, k, C, bol: x.bol, matra: Math.floor(k / 4) });
    if (this.played.length > 64) this.played.shift();
  }
  allNotesOff() { this.node.port.postMessage('hush'); }
}
