// PIANO by Casa Lumen: a piano you look into. INSTRUMENT changes the whole body: a walnut upright or a black concert grand (two pictures). Drawn live over it: every hammer
// and damper, the strings that ring, the keys that are down. The lid is a picture turned about its upper edge, and seen from the same angle as everything else.
// All 88 keys play: near their front edge loud, further up soft, as the lever of a real key has it. The brass pedal is a foot: down for as long as it's held.
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick, place } from './names.js';
import { PIANOS } from '../pianos.js';

const KEYS = 88, LOW = 21, FREE = 68, NAMES = Object.keys(PIANOS);      // key 0 = A0 = midi 21; from FREE up no string has a damper
const midiOf = hz => 69 + 12 * Math.log2(hz / 440), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const isBlack = i => [1, 3, 6, 8, 10].includes((i + 9) % 12);

export default await makeBody('pianos', [32, 17], {
  extra: (L, n) => { const I = L.inside, art = f => new URL(`pianos/${f}.webp`, import.meta.url).href, box = ([x0, y0, x1, y1]) => `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`, rect = f => L.extras.find(e => e.file === f).rect;
    return `<canvas class="pianowork"></canvas>
    <div class="lidshade" style="${place(I)}"></div>
    <div class="pianolid" title="drag the lid up or down" style="transform-origin:0 ${I.y - 3}px">${NAMES.map(k => `<img class="l-${k}" alt="" draggable="false" src="${art('lid-' + k)}" style="${box(rect('lid-' + k))}">`).join('')}<i style="left:${I.x - 7}px;top:${I.y - 5}px;width:${I.w + 14}px;height:${I.h + 8}px"></i></div>
    <div class="pianokeys" style="${place(L.keys)}"></div>
    <img class="footpic" alt="" draggable="false" src="${art('foot')}" style="${box(rect('foot'))}">
    <button class="pianofoot" aria-label="pedal: hold it down" title="the pedal: hold it down with the mouse and everything you play rings on. Your foot takes over from PEDAL" style="${place(L.foot)}"></button>
    ${[...NAMES].reverse().map((k, i) => `<span class="option which" data-is="${k}" style="left:${L.toggles[0].x - 17}px;top:${L.toggles[0].y - 9 + i * 20}px;transform:translate(-100%,-50%)">${k}</span>`).join('')}
    ${around(L, 'pedal', ['up', 'chords', 'down'], 24)}${number('PIANO', n, 'left:103px;top:351px')}`; },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst; pick(el, inst, 'pedal');
    const shell = $('.shell'), front = $('.front'), lit = () => { const shut = p.lid.value < 0.2; front.dataset.relief = front.dataset.relief.replace(/relief[-\w]*\.webp/, `relief${p.kind.base ? '-1' : ''}${shut ? '-shut' : ''}.webp`); },      // what the light in a scene falls on
      swap = () => { el.dataset.piano = p.kind.option; lit(); shell.src = shell.src.replace(/body-\d/, 'body-' + p.kind.base); for (const o of el.querySelectorAll('.which')) o.classList.toggle('picked', o.dataset.is === p.kind.option); };
    inst.unsubs.push(p.kind.on(swap), p.lid.on(lit)); swap();
    lid($('.pianolid'), $('.lidshade'), inst, L); hands($('.pianokeys'), inst, host, L); foot($('.pianofoot'), inst, host); draw($('.pianowork'), $('.footpic'), inst, host, L);
  },
});

// ---------- the lid: at 0 it lies on the strings' opening, at 1 it leans back. Anything d below the hinge and lifted by the angle a lands where the shifted view puts it
function lid(el, shade, inst, L) {
  const { p } = inst, { side, top } = L.view; let drawn = -1;
  const show = () => {
    const v = clamp(p.lid.value); if (v === drawn) return; drawn = v;
    const a = 112 * (1 - (1 - v) ** 2.4) * Math.PI / 180, k = Math.cos(a) + top * Math.sin(a), slant = -side * Math.sin(a), tall = Math.abs(k) < 0.02 ? 0.02 : k;
    el.style.transform = `matrix(1,0,${slant.toFixed(4)},${tall.toFixed(4)},0,0)`; el.classList.toggle('back', k < 0);      // leaning back, its underside is what you see
    shade.style.background = `linear-gradient(rgba(8,3,2,${(0.75 * clamp(k)).toFixed(2)}), rgba(8,3,2,${(0.55 * clamp(k)).toFixed(2)}) ${(clamp(k) * 100).toFixed(0)}%, transparent ${(clamp(k * 1.5) * 100 + 4).toFixed(0)}%)`;
  };
  inst.unsubs.push(p.lid.on(show)); show();
  el.addEventListener('pointerdown', e => {
    if (e.button) return; e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); const from = p.lid.base, y = e.clientY, tall = el.parentElement.getBoundingClientRect().height * L.inside.h / L.size[1] * 1.4;
    const move = m => p.lid.set(clamp(from - (m.clientY - y) / tall), 'ui'), ends = ['pointerup', 'pointercancel', 'lostpointercapture'], done = () => { el.removeEventListener('pointermove', move); for (const k of ends) el.removeEventListener(k, done); };
    el.addEventListener('pointermove', move); for (const k of ends) el.addEventListener(k, done);
  });
}

// ---------- the keyboard: where key i is on the front, and which one is under a point
const board = L => { const K = L.keys, ww = K.w / 52, all = []; let n = 0; for (let i = 0; i < KEYS; i++) all.push(isBlack(i) ? { x: K.x + n * ww - ww * 0.29, y: K.y, w: ww * 0.58, h: K.bh, black: true } : { x: K.x + n++ * ww + 0.5, y: K.y, w: ww - 1, h: K.h - 1 }); return all; };
function hands(div, inst, host, L) {
  const keys = board(L), K = L.keys; let on = null;
  const at = e => { const r = div.getBoundingClientRect(), z = r.width / K.w, x = K.x + (e.clientX - r.left) / z, y = K.y + (e.clientY - r.top) / z, hit = k => x >= k.x - 0.5 && x < k.x + k.w + 0.5 && y >= k.y - 6 && y < k.y + k.h + 6; let i = keys.findIndex(k => k.black && hit(k)); if (i < 0) i = keys.findIndex(k => !k.black && hit(k)); return i < 0 ? null : [i, clamp((y - K.y) / keys[i].h)]; };
  const press = q => { const i = q?.[0] ?? null; if (i === on) return; if (on != null) host.lift(inst, 'key' + on); on = i; if (i != null) host.press(inst, 'key' + i, 440 * 2 ** ((i + LOW - 69) / 12), null, 0.3 + 0.55 * q[1]); };
  div.addEventListener('mousedown', e => e.preventDefault());
  div.addEventListener('pointerdown', e => { if (e.button) return; if (!inst.on()) { host.say('press space', 'to start'); return; } div.setPointerCapture(e.pointerId); press(at(e)); });
  div.addEventListener('pointermove', e => { if (on != null && e.buttons) { const q = at(e); if (q) press(q); } });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) div.addEventListener(ev, () => press(null));
  inst.unsubs.push(() => press(null));
}
function foot(b, inst, host) {
  let on = false;
  const down = () => { if (on) return; if (!inst.on()) { host.say('press space', 'to start'); return; } on = true; inst.p.pedal.set(0, 'ui'); inst.dev.foot(true); }, up = () => { if (on) { on = false; inst.dev?.foot(false); } };
  b.addEventListener('pointerdown', e => { if (e.button) return; b.setPointerCapture(e.pointerId); down(); }); b.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); down(); } });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'keyup', 'blur']) b.addEventListener(ev, up);
}

// ---------- hammers, dampers, ringing strings, keys
function layout(L, kind) {
  const S = L.strings[kind], lift = z => [-L.view.side * z, L.view.top * z], out = [];
  S.sections.forEach((s, n) => { for (let i = s.keys[0]; i <= s.keys[1]; i++) {
    const t = (i - s.keys[0]) / (s.keys[1] - s.keys[0]), [a, m, b] = s.far, q = k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * (2 * m[k] - (a[k] + b[k]) / 2) + t * t * b[k], [dx, dy] = lift(n ? L.strings.z.steel : L.strings.z.bass);
    const x0 = s.pins[0] + (s.pins[1] - s.pins[0]) * t + dx, y0 = S.pin_y + dy, x1 = q(0) + dx, y1 = q(1) + dy, on = y => x0 + (x1 - x0) * (y - y0) / (y1 - y0);
    out.push({ x0, y0, x1, y1, on, hit: on(S.strike), damp: on(S.damp), many: i < 12 ? 1 : i < 50 ? 2 : 3, gap: n ? 1.9 : 2.9, bass: !n, wide: n ? 0.9 : 3 - i * 0.05 });
  } });
  return { S, all: out };
}
// one hammer and one damper, painted once: felt with its wooden core, a felt pad under a wooden block
function sprites(grand, d) {
  const make = (w, h, paint) => { const c = new OffscreenCanvas(Math.ceil(w * d), Math.ceil(h * d)), g = c.getContext('2d'); g.scale(d, d); paint(g); return { c, w, h }; }, wide = (g, x, w, ...c) => { const f = g.createLinearGradient(x, 0, x + w, 0); c.forEach((q, i) => f.addColorStop(i / (c.length - 1), q)); return f; };
  return {
    hammer: make(7, grand ? 20 : 46, g => {
      const h = grand ? 11 : 14; g.fillStyle = wide(g, 2.6, 1.8, '#d9a566', '#8a5526'); g.fillRect(2.7, h - 1, 1.6, 60);
      g.fillStyle = wide(g, 0.8, 5.4, '#fffaf0', '#f1e6cf', '#b7a585'); g.beginPath(); g.roundRect(0.8, 0.5, 5.4, h, [2.7, 2.7, 1, 1]); g.fill();
      g.fillStyle = grand ? '#2c4f7c' : '#8e2430'; g.fillRect(1.4, h - 4.4, 4.2, 1.6); g.fillStyle = wide(g, 1.4, 4.2, '#c98f55', '#8a5228'); g.fillRect(1.4, h - 2.8, 4.2, 3.3);
    }),
    damper: make(7, 15, g => { g.fillStyle = '#efe7d6'; g.fillRect(0.9, 9, 5.2, 4.5); g.fillStyle = 'rgba(60,40,20,.35)'; g.fillRect(0.9, 12.6, 5.2, 1); g.fillStyle = grand ? wide(g, 0.6, 5.8, '#5a5862', '#17161b', '#050507') : wide(g, 0.6, 5.8, '#c08a52', '#7c4a24', '#4a2912'); g.beginPath(); g.roundRect(0.6, 0.5, 5.8, 9.5, 1.2); g.fill(); g.fillStyle = grand ? 'rgba(255,255,255,.4)' : 'rgba(255,226,180,.5)'; g.fillRect(1.2, 0.9, 4.6, 0.8); }),
  };
}
function draw(canvas, pedalPic, inst, host, L) {
  const cx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)'), plans = Object.fromEntries(NAMES.map(k => [k, layout(L, k)])), keys = board(L), [W, H] = L.size;
  const amp = new Float32Array(KEYS), since = new Float32Array(KEYS).fill(9), held = new Uint8Array(KEYS), up = new Float32Array(KEYS), dip = new Float32Array(KEYS); let raf = 0, dpr = 0, kind = '', art = null, then = 0, still = false, foot = 0;
  canvas.style.cssText = `left:0;top:0;width:${W}px;height:${H}px`;
  const frame = ms => {
    raf = nextFrame(frame); const d = Math.min(2, (devicePixelRatio || 1)), dt = clamp((ms - then) / 1000, 0, 0.1), now = ms / 1000; then = ms; const which = inst.p.kind.option;
    if (d !== dpr || which !== kind) { dpr = d; kind = which; canvas.width = W * d; canvas.height = H * d; art = sprites(kind === 'grand', d); still = false; }
    const dev = inst.on() ? inst.dev : null, seen = dev?.seen, { S, all } = plans[kind], grand = kind === 'grand'; amp.fill(0); held.fill(0); for (let i = 0; i < KEYS; i++) since[i] += dt;
    for (const [hz, top, ago, on] of seen?.keys ?? []) { const i = Math.round(midiOf(hz)) - LOW; if (i < 0 || i >= KEYS) continue; if (top > amp[i]) amp[i] = top; if (on) held[i] = 1; if (ago < since[i]) since[i] = ago; }
    const down = !!(dev && seen?.pedal); foot += ((down ? 1 : 0) - foot) * (1 - Math.exp(-dt * 30)); if (foot < 0.01) foot = 0; let busy = foot > 0 && foot < 0.99;
    const ease = 1 - Math.exp(-dt * 38); for (let i = 0; i < KEYS; i++) { const lift = held[i] || down ? 1 : 0; up[i] += (lift - up[i]) * ease; dip[i] += (held[i] - dip[i]) * ease; if (Math.abs(lift - up[i]) > 0.01 || Math.abs(held[i] - dip[i]) > 0.01 || amp[i] > 0.0012 || since[i] < 0.4) busy = true; else { up[i] = lift; dip[i] = held[i]; } }
    if (!busy && still) return; still = !busy;                 // one more picture when everything has come to rest, then none
    pedalPic.style.transform = `translate(${foot.toFixed(2)}px,${(foot * 4).toFixed(2)}px)`; pedalPic.style.filter = foot > 0.5 ? 'brightness(.8)' : '';
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.lineCap = 'round';

    // strings that ring: a blur as wide as they swing, and light on them
    const wire = (s, y0, y1, w, c) => { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); for (let k = 0; k < s.many; k++) { const o = (k - (s.many - 1) / 2) * s.gap; cx.moveTo(s.on(y0) + o, y0); cx.lineTo(s.on(y1) + o, y1); } cx.stroke(); };
    for (let i = 0; i < KEYS; i++) {
      const a = Math.min(1, Math.sqrt(amp[i] * 2.2)); if (a < 0.04) continue; const s = all[i], swing = calm.matches ? 0 : a * (s.bass ? 3.2 : 2) * Math.sin(now * (31 + i % 7) + i), mid = (s.y0 + s.y1) / 2, xm = s.on(mid);
      wire(s, s.y0, s.y1, s.wide + 3.5 * a, s.bass ? `rgba(255,150,70,${0.30 * a})` : `rgba(255,232,180,${0.32 * a})`);
      cx.strokeStyle = s.bass ? `rgba(255,190,120,${0.35 + 0.6 * a})` : `rgba(255,250,232,${0.35 + 0.6 * a})`; cx.lineWidth = s.wide * 0.8; cx.beginPath();
      for (let k = 0; k < s.many; k++) { const o = (k - (s.many - 1) / 2) * s.gap; cx.moveTo(s.x0 + o, s.y0); cx.quadraticCurveTo(xm + o + swing * 2, mid, s.x1 + o, s.y1); } cx.stroke();
    }
    // hammers: at the string the moment it is struck, then falling back; caught halfway while the key is held
    const hy = S.strike, far = grand ? 7 : 11, rows = []; for (let i = 0; i < KEYS; i++) rows.push(since[i] < 0.05 ? 0 : Math.min(1, (since[i] - 0.05) / 0.13) * (dip[i] > 0.5 ? 0.45 : 1));
    if (!grand) { cx.fillStyle = 'rgba(20,8,2,.35)'; for (let i = 0; i < KEYS; i++) cx.fillRect(all[i].hit - 1.2, hy + far * rows[i] + 5, 6, 12); }
    for (let i = 0; i < KEYS; i++) cx.drawImage(art.hammer.c, all[i].hit - 3.5, hy + far * rows[i], 7, art.hammer.h);
    if (grand) { cx.fillStyle = 'rgba(14,8,6,.42)'; for (let i = 0; i < KEYS; i++) if (rows[i] > 0.05) cx.fillRect(all[i].hit - 3.2, hy + far * rows[i], 6.4, 19 * rows[i]); for (let i = 0; i < KEYS; i++) wire(all[i], hy - 3, 274, all[i].bass ? all[i].wide * 0.8 : 0.8, all[i].bass ? '#a85c30' : '#d8d5cc'); }      // a grand's hammers come from below the strings
    else { const y = hy + 40, g = cx.createLinearGradient(0, y, 0, y + 9); g.addColorStop(0, '#a8683a'); g.addColorStop(0.25, '#7a4522'); g.addColorStop(1, '#3f200e'); cx.fillStyle = 'rgba(0,0,0,.3)'; cx.fillRect(56, y + 5, 828, 8); cx.fillStyle = g; cx.beginPath(); cx.roundRect(55, y, 830, 9, 2); cx.fill(); }
    // dampers, off the strings with their key or all at once with the pedal
    const dy = S.damp - 9; for (let i = 0; i < FREE; i++) { const u = up[i]; cx.fillStyle = `rgba(10,4,2,${0.4 - 0.15 * u})`; cx.fillRect(all[i].damp - 2 + 2 * u, dy + 3 + 2 * u, 6.4, 12); cx.drawImage(art.damper.c, all[i].damp - 3.5 - u, dy - 5 * u, 7, 15); }

    // keys that are down: lower, so in the shadow of their neighbours
    for (let i = 0; i < KEYS; i++) {
      const v = dip[i]; if (v < 0.03) continue; const k = keys[i], z = L.keys.lift + (k.black ? 5 : 0), ox = -L.view.side * z, oy = L.view.top * z, x = k.x + ox, y = k.y + oy;
      cx.save(); cx.globalAlpha = v; cx.beginPath(); cx.rect(x, y, k.w, k.h);
      if (!k.black) { for (const j of [i - 1, i + 1]) if (keys[j]?.black) { const b = keys[j], bz = L.keys.lift + 5; cx.rect(b.x - L.view.side * bz - 0.4, y - 1, b.w + 3.4, b.h + 3); } cx.clip('evenodd'); }
      else cx.clip();
      cx.fillStyle = k.black ? '#2b2527' : '#dccfae'; cx.fillRect(x, y, k.w, k.h); let g = cx.createLinearGradient(x, 0, x + k.w, 0); g.addColorStop(0, 'rgba(40,15,5,.55)'); g.addColorStop(0.3, 'rgba(40,15,5,.08)'); g.addColorStop(1, 'rgba(40,15,5,.2)'); cx.fillStyle = g; cx.fillRect(x, y, k.w, k.h);
      g = cx.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, 'rgba(30,8,0,.6)'); g.addColorStop(1, 'rgba(30,8,0,0)'); cx.fillStyle = g; cx.fillRect(x, y, k.w, 16); g = cx.createLinearGradient(0, y + k.h - 12, 0, y + k.h); g.addColorStop(0, 'rgba(255,196,96,0)'); g.addColorStop(1, 'rgba(255,196,96,.55)'); cx.fillStyle = g; cx.fillRect(x, y + k.h - 12, k.w, 12); cx.restore();
    }
  };
  raf = nextFrame(frame); inst.unsubs.push(() => caf(raf));
}
