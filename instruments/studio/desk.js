// The mixer: an iron desk by Grundwerk. One upright strip per channel, seven side by side and then a second bank; below
// them the reverb bus and the master. Strips stay as they are while the rack changes, only the names on their tape are
// written anew. The shapes are in devices/bodies/channel, master and bus.
import { raf } from '../../kit/frames.js';
import { bindToggle } from '../../kit/kit.js';
import { helpFor } from '../../devices/help.js';
import { trackLevel } from '../../devices/painters.js';
import { makeBody, print } from '../../devices/bodies/body.js';
import { place } from '../../devices/bodies/names.js';
import { meter, swing } from '../../devices/bodies/grundwerk.js';
import { isSource, hasOuts, TYPES } from './studio.js';
import { FACES } from '../../devices/faces.js';

const strip = await makeBody('channel', null, { box: { size: [64, 353], front: [2, 2] },
  extra: L => `<i class="edge" style="${place(L.meter)}"><canvas></canvas></i><div class="name" style="${place(L.tape)}"></div>` });
// 0 is where the master limiter starts to work hard
const LOW = -20, HIGH = 3, angle = v => (Math.min(HIGH + 1.2, Math.max(LOW - 1, v)) - LOW) / (HIGH - LOW) * 84 - 42;
const VU = { angle, arc: [LOW, 0], hot: [0, HIGH], marks: [-20, -15, -10, -7, -5, -3, 0, 3], names: [[-20, '20'], [-10, '10'], [-5, '5'], [0, '0'], [3, '3']], rest: -99 };
const out = await makeBody('master', null, { box: { size: [450, 154], front: [4, 2] },
  extra: L => [0, 1].map(i => `<div class="vu">${meter({ ...L.meter, x: i ? L.second : L.meter.x }, { ...VU, unit: i ? 'right' : 'left' })}</div>`).join('')
    + `<i class="bulb" style="left:${L.bulb[0] - 20}px;top:${L.bulb[1] - 20}px"></i><i class="print" style="left:${L.bulb[0] + 13}px;top:${L.bulb[1] - 4}px">clip</i><div class="name" style="left:146px;top:119px;width:222px;height:26px"></div>` });
const busText = await (await fetch(new URL('../../devices/bodies/bus/layout.json', import.meta.url))).text(), bus = JSON.parse(busText), G = bus.margin;
const busHtml = `<img class="shell" src="${new URL('../../devices/bodies/bus/body.webp', import.meta.url).href}?v=${print(busText)}" alt="" draggable="false" style="left:${4 - G.left}px;top:${2 - G.top}px;width:${bus.size[0] + G.left + G.right}px;height:${bus.size[1] + G.top + G.bottom}px">
  <div class="front" style="left:4px;top:2px;width:${bus.size[0]}px;height:${bus.size[1]}px"><i class="bulb" style="left:${bus.bulb[0] - 20}px;top:${bus.bulb[1] - 20}px"></i><div class="name" style="left:196px;top:10px;width:178px;height:26px"></div></div>`;
const cover = `<img class="shell" src="${new URL('../../devices/bodies/blank/body.webp', import.meta.url).href}" alt="" draggable="false" style="left:${2 - strip.L.margin.left}px;top:${2 - strip.L.margin.top}px;width:${strip.L.size[0] + strip.L.margin.left + strip.L.margin.right}px;height:${strip.L.size[1] + strip.L.margin.top + strip.L.margin.bottom}px">`;
const BANK = 7;      // strips side by side
export const preloadDesk = () => Promise.all([strip.preload(), out.preload()]);

// nameOf(inst), color(inst) for the names; select(what) and show(id) when one is clicked
export function createDesk({ studio, el: root, nameOf, color, select, show }) {
  root.innerHTML = '<div class="console"></div><div class="busses"></div>';
  const bank = root.firstElementChild, busses = root.lastElementChild, strips = new Map();
  const levelOf = ch => ch.level ??= trackLevel(() => (studio.running ? ch.dev?.meter : null));
  const write = (el, html) => { if (el.written !== html) { el.written = html; el.innerHTML = html; } };
  const chip = id => { const inst = studio.inst.get(id), fx = !isSource(inst.type), drum = inst.type === 'drums' && inst.part; return `<button class="chip${fx ? ' fx' : ''}" data-id="${id}" title="${nameOf(inst)}"${fx ? '' : ` style="--c:${drum ? FACES.drums.L.rows[Object.keys(TYPES.drums.parts).indexOf(drum)] : color(inst)}"`}>${drum ? inst.label.toUpperCase() : nameOf(inst)}</button>`; };      // one drum: just which one, in its row's colour (the tape is short)
  const ready = (el, kind) => {
    el.querySelectorAll('[data-toggle]').forEach(b => bindToggle(b, el.p[b.dataset.toggle.split('.')[1]]));
    for (const k of el.querySelectorAll('hb-knob')) k.title = helpFor(kind, k.getAttribute('param').split('.')[1]);
  };
  function build(ch) {
    const el = document.createElement('div'), n = ch.id.slice(2);
    el.className = `strip ${strip.body}`; el.dataset.row = ch.id; el.p = ch.p;
    el.setAttribute('role', 'group'); el.setAttribute('aria-label', `mixer channel ${n}`);
    el.innerHTML = `<div class="ports"><span><button class="jack" data-port="row" aria-label="channel ${n}" title="a sound or effect plugs in here · drag the cable off to move it"></button><i>${n}</i></span></div>${strip.html(id => `${ch.id}.${id}`, 1)}`;
    ch.unsubs ??= [];
    return el;
  }
  const master = { p: studio.master.p, unsubs: [] }, mEl = document.createElement('div'), sEl = document.createElement('div');
  sEl.className = 'strip modelled grundwerk plate'; sEl.dataset.bus = 'space'; sEl.innerHTML = busHtml;
  mEl.className = `strip ${out.body} plate`; mEl.dataset.bus = 'master'; mEl.p = master.p;
  mEl.innerHTML = out.html(id => `master.${id}`, 1);
  const wide = Object.assign(document.createElement('button'), { className: 'widekey', innerHTML: '<span>mixing desk</span>', title: 'The same mixer over the whole window: see how loud everybody is, who covers whom, and where they stand' });
  wide.addEventListener('click', e => { e.stopPropagation(); wide.blur(); root.dispatchEvent(new Event('hb-mixdesk')); });
  const last = Object.assign(document.createElement('button'), { className: 'widekey', innerHTML: '<span>mastering desk</span>', title: 'The last step, for the whole song at once: dark or bright, held together, how wide, how loud. It explains itself as you go' });
  last.addEventListener('click', e => { e.stopPropagation(); last.blur(); root.dispatchEvent(new Event('hb-masterdesk')); });
  const pair = Object.assign(document.createElement('div'), { className: 'widekeys' }); pair.append(wide, last); busses.append(pair, sEl, mEl);
  out.mount(mEl, master, studio); ready(mEl, 'master');

  root.addEventListener('click', e => {
    const c = e.target.closest('.chip'), b = e.target.closest('[data-bus]');
    if (c) { select({ kind: 'dev', id: c.dataset.id }); show(c.dataset.id); }
    else if (b && !e.target.closest('hb-knob')) select({ kind: 'bus', id: b.dataset.bus });
  });

  // ---------- needles and lamps ----------
  const buf = new Float32Array(1024), now = [-99, -99];
  let clipped = 0, shownClip = null, shownBus = null, space = null;
  mEl.querySelectorAll('.vu').forEach((v, i) => swing(v, master, VU, () => {
    let sum = 0, peak = 0;
    if (studio.running && studio.meters) { studio.meters[i].getFloatTimeDomainData(buf); for (const x of buf) { sum += x * x; peak = Math.max(peak, Math.abs(x)); } }
    if (peak > 0.98) clipped = performance.now() + 1500;
    return (now[i] = 10 * Math.log10(sum / buf.length + 1e-9) + 12);
  }, 0.09, 0.25));
  const clip = mEl.querySelector('.bulb'), glow = sEl.querySelector('.bulb');
  // a strip's level: a dark mark beside its slider. A canvas, as the needles (grundwerk.js)
  function mark(canvas, y) {
    const { w, h } = strip.L.meter, k = Math.min(3, Math.max(2, devicePixelRatio || 1)), W = Math.round(w * k), H = Math.round(h * k), g = canvas.getContext('2d');
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } else g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(0, 0, 0, .10)'; g.fillRect(0, (y + 1.5) * k, W, 3 * k); g.fillStyle = 'rgba(0, 0, 0, .16)'; g.fillRect(0, (y + 2) * k, W, 2 * k); g.fillStyle = '#16150f'; g.fillRect(0, y * k, W, 2 * k);
  }
  (function frame(t) {
    raf(frame);
    if (document.body.classList.contains('viewing')) return;      // everything is hidden: so are the meters
    for (const { el, ch, needle } of strips.values()) {
      const y = Math.round(94 * (1 - levelOf(ch)()));
      const off = studio.hushed(ch.p) && !ch.p.mute.value;      // somebody else is on SOLO
      if (el.off !== off) el.classList.toggle('hushed', el.off = off);
      if (el.at !== y) { el.at = y; mark(needle, y); }
    }
    const c = t < clipped ? 1 : 0;
    if (c !== shownClip) { shownClip = c; clip.style.opacity = c; }
    space ??= studio.space?.dev && trackLevel(() => (studio.running && studio.spaceFx.length ? studio.space.dev.meter : null));
    const g = (space ? space() : 0).toFixed(2);
    if (g !== shownBus) { shownBus = g; glow.style.opacity = g; }
  })(0);

  function render() {
    for (const [id, s] of strips) if (studio.channels.find(c => c.id === id) !== s.ch) { s.el.remove(); strips.delete(id); }
    let before = null;
    for (const ch of studio.channels) {
      let s = strips.get(ch.id);
      if (!s) { const el = build(ch); s = { el, ch, needle: el.querySelector('.edge canvas') }; strips.set(ch.id, s); }
      const want = before ? before.nextSibling : bank.firstChild;
      if (s.el !== want) { const fresh = !s.el.isConnected; bank.insertBefore(s.el, want); if (fresh) { strip.mount(s.el, ch, studio); ready(s.el, 'channel'); } }
      before = s.el;
      const ups = studio.upstream(ch.id), feed = ups.filter(i => !hasOuts(studio.inst.get(i).type) || i.includes(':') || !ups.some(o => o.startsWith(i + ':')) || studio.outsOf(i).some(o => o === ch.id || ups.includes(o))), src = feed.filter(i => isSource(studio.inst.get(i).type)), all = [...src, ...feed.filter(i => !src.includes(i))];
      const name = s.el.querySelector('.name');
      s.el.classList.toggle('unfed', !src.length);
      name.classList.toggle('more', all.length > 4);
      write(name, all.map(chip).join('') + (all.length > 4 ? `<span class="rest">+${all.length - 3}</span>` : ''));
    }
    // covers over the places nobody uses
    const spare = studio.channels.length ? (BANK - studio.channels.length % BANK) % BANK : BANK, covers = [...bank.querySelectorAll('.cover')];
    covers.slice(spare).forEach(c => c.remove());
    for (let i = covers.length; i < spare; i++) { const c = document.createElement('div'); c.className = 'strip modelled cover'; c.innerHTML = cover; bank.append(c); }
    write(sEl.querySelector('.name'), studio.spaceFx.map(chip).join(''));
    write(mEl.querySelector('.name'), studio.masterFx.map(chip).join(''));
  }
  return { render, levelOf };
}
