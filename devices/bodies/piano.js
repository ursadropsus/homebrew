// FELT PIANO: the front of a small upright by Casa Lumen. Through its window: the strings (copper-wound in the bass), the felt strip that
// drops between hammers and strings as FELT goes up, a damper on every string below the top ones (lifted by the PEDAL and by a key held),
// and a row of hammers that jump at the strings when their note is struck. Strings glow as long as they ring. All drawn live on a canvas.
// Below, three octaves of keys from a C: played with the mouse (slide across them), and pressed down while their note is held.
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { number, place } from './names.js';

const LOW = 21, HIGH = 108, FREE = 89;             // the strings in the window: A0 to C8; from FREE up there are no dampers
const midiOf = hz => 69 + 12 * Math.log2(hz / 440);
const WHITE = [0, 2, 4, 5, 7, 9, 11], BLACK = { 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 };     // semitone → the white key it follows

export default await makeBody('piano', [26, 11], {
  extra: (L, n) => `<canvas class="strings" width="${L.size[0]}" height="${L.size[1]}" style="left:0;top:0;width:${L.size[0]}px;height:${L.size[1]}px;pointer-events:none"></canvas>
    <div class="pianokeys" style="${place(L.keys)}"></div>${number('FELT PIANO', n, 'left:204px;top:39px')}`,
  mount(el, inst, host, L) { draw(el.querySelector('canvas.strings'), inst, host, L); play(el.querySelector('.pianokeys'), inst, host, L); },
});

// the keyboard: which key is where, and which note it plays (a C an octave below the rack's key, moved by OCTAVE)
function board(L, host, inst) {
  const K = L.keys, nw = 7 * K.octaves + 1, ww = K.w / nw;
  const c0 = 12 * Math.floor(midiOf(host.home()) / 12) - 12 + 12 * (inst.p.oct?.value ?? 0);
  const rect = i => {                               // key i (semitones from the first C) → its rectangle on the front
    const o = Math.floor(i / 12), s = i - 12 * o;
    if (s in BLACK) { const x = K.x + (o * 7 + BLACK[s] + 1) * ww; return { x: x - ww * 0.29, y: K.y, w: ww * 0.58, h: K.bh, black: true }; }
    return { x: K.x + (o * 7 + WHITE.indexOf(s)) * ww + 1, y: K.y, w: ww - 2, h: K.h - 1, black: false };
  };
  const count = 12 * K.octaves + 1;
  const at = (x, y) => {                            // a point on the front → key index
    for (let i = 0; i < count; i++) { const r = rect(i); if (r.black && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i; }
    for (let i = 0; i < count; i++) { const r = rect(i); if (!r.black && x >= r.x && x < r.x + r.w + 2) return i; }
    return null;
  };
  return { c0, rect, count, at, hz: i => 440 * 2 ** ((c0 + i - 69) / 12) };
}

function play(div, inst, host, L) {
  let on = null;
  const press = i => {
    if (i === on) return;
    if (on != null) host.lift(inst, 'key' + on);
    on = i;
    if (i != null) host.press(inst, 'key' + i, board(L, host, inst).hz(i));
  };
  const keyAt = e => { const r = div.getBoundingClientRect(), s = r.width / L.keys.w; return board(L, host, inst).at(L.keys.x + (e.clientX - r.left) / s, L.keys.y + (e.clientY - r.top) / s); };
  div.addEventListener('mousedown', e => e.preventDefault());
  div.addEventListener('pointerdown', e => {
    if (e.button) return;
    if (!inst.on()) { host.say('press space', 'to start'); return; }
    div.setPointerCapture(e.pointerId); press(keyAt(e));
  });
  div.addEventListener('pointermove', e => { if (on != null) press(keyAt(e)); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) div.addEventListener(ev, () => press(null));
}

function draw(canvas, inst, host, L) {
  const cx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)'), WN = L.window;
  const x0 = WN.x + 10, span = WN.w - 20, top = WN.y + 22, bottom = WN.y + WN.h - 6;
  const xOf = m => x0 + (m - LOW + 0.5) * span / (HIGH - LOW + 1);
  const struck = new Map();                        // midi → seconds since its hammer struck, as last seen
  let raf = 0, dpr = 0, felt = inst.p.felt.value, pedal = inst.p.pedal.value;
  const frame = ms => {
    raf = nextFrame(frame);
    const d = devicePixelRatio || 1, now = ms / 1000;
    if (d !== dpr) { dpr = d; canvas.width = L.size[0] * d; canvas.height = L.size[1] * d; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, L.size[0], L.size[1]);
    const dev = inst.on() ? inst.dev : null, keys = dev?.seen?.keys ?? [];
    const k = calm.matches ? 1 : 0.2;
    felt += (inst.p.felt.value - felt) * k; pedal += (inst.p.pedal.value - pedal) * k;
    // what rings, per string: loudest voice on it, and whether its key (or the mouse, or a player) holds it down
    const ring = new Map(), down = new Set();
    for (const [hz, amp, since, held] of keys) {
      const m = Math.round(midiOf(hz));
      ring.set(m, Math.max(ring.get(m) ?? 0, amp));
      if (held) down.add(m);
      if (!struck.has(m) || since < struck.get(m)) struck.set(m, since);
    }
    for (const h of dev?.held ?? []) down.add(Math.round(midiOf(h.hz)));
    // strings: copper-wound and thicker in the bass, steel above; a ringing one glows and blurs as wide as it swings
    for (let m = LOW; m <= HIGH; m++) {
      const x = xOf(m), a = Math.min(1, (ring.get(m) ?? 0) * 18), bass = m < 48;
      if (a > 0.02) {
        const swing = calm.matches ? 0.6 : 0.6 + a * 1.6 * (0.7 + 0.3 * Math.sin(now * 40 + m));
        cx.fillStyle = `rgba(255, 210, 140, ${0.12 + 0.3 * a})`;
        cx.fillRect(x - swing, top, swing * 2, bottom - top);
      }
      cx.shadowColor = '#f2a31b'; cx.shadowBlur = 8 * a;
      cx.strokeStyle = a > 0.02 ? `rgb(255, ${215 + 30 * (1 - a) | 0}, ${150 + 80 * (1 - a) | 0})` : bass ? '#b0703c' : '#d9d6cc';
      cx.lineWidth = bass ? 1.4 - (m - LOW) / 60 : 0.55;
      cx.beginPath(); cx.moveTo(x, top); cx.lineTo(x, bottom); cx.stroke();
      cx.shadowBlur = 0;
    }
    // dampers: a dark felt block on each string below FREE, lifted off by the pedal or by its key
    const dy = WN.y + WN.h * 0.3;
    cx.fillStyle = '#2a1214';
    for (let m = LOW; m < FREE; m++) {
      const lift = Math.max(pedal * 5, down.has(m) ? 5 : 0);
      cx.fillRect(xOf(m) - 2.1, dy - lift, 4.2, 9);
    }
    // the felt strip: hangs between hammers and strings as FELT goes up, lifted out of the way at 0
    const fy = WN.y + WN.h * 0.62 - (1 - felt) * 16;
    cx.fillStyle = `rgba(214, 196, 168, ${0.25 + 0.65 * felt})`;
    cx.fillRect(x0 - 4, fy, span + 8, 8);
    cx.fillStyle = `rgba(90, 60, 40, ${0.3 * felt})`;
    cx.fillRect(x0 - 4, fy + 7, span + 8, 1.2);
    // hammers: pale felt heads on wooden shanks; a struck one leaps at the strings and falls back
    const hy = WN.y + WN.h - 22;
    for (let m = LOW; m <= HIGH; m++) {
      const t = struck.get(m) ?? 9, jump = t < 0.12 ? Math.sin(Math.PI * Math.min(1, t / 0.12)) * 7 : 0;
      const x = xOf(m);
      cx.fillStyle = '#7a4a2c'; cx.fillRect(x - 0.5, hy + 6 - jump, 1, 14 + jump);
      cx.fillStyle = jump > 0.5 ? '#fff4dc' : '#e8dcc0';
      cx.fillRect(x - 2, hy - jump, 4, 7);
    }
    for (const [m, t] of struck) if (t > 2 && !ring.has(m)) struck.delete(m);
    // keys held down: sunk a little, shadowed at their back
    const B = board(L, host, inst);
    for (const m of down) {
      const i = m - B.c0;
      if (i < 0 || i >= B.count) continue;
      const r = B.rect(i);
      cx.fillStyle = r.black ? 'rgba(255, 220, 160, .25)' : 'rgba(90, 40, 20, .22)';
      if (r.black) cx.fillRect(r.x, r.y, r.w, r.h); else cx.fillRect(r.x, r.y + L.keys.bh, r.w, r.h - L.keys.bh);     // a white key shows below the black ones
      const g = cx.createLinearGradient(0, r.y, 0, r.y + 10);
      g.addColorStop(0, 'rgba(20, 5, 0, .45)'); g.addColorStop(1, 'rgba(20, 5, 0, 0)');
      cx.fillStyle = g; cx.fillRect(r.x, r.y, r.w, 10);
    }
  };
  raf = nextFrame(frame);
  inst.unsubs.push(() => caf(raf));
}
