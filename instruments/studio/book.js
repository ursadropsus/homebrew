// The manual: the basics, the pages and the explorations as a book lying on the desk. main.js decides what the current page says
// (renderQuest writes the right-hand page into #questbody); this draws the rest of the spread: the ink drawing of the
// module a step is about on the left (its body's sketch.webp, `make.py -- <type> --only sketch`), with the knob, switch
// or socket circled, and it turns pages, forward or back.
import { storeKey } from './progress.js';
const PLACE = storeKey('homebrew.studio.book');      // where the book was last put down by hand: { x, y }
const BODIES = new URL('../../devices/bodies/', import.meta.url);
const layouts = new Map();
const layoutOf = type => {
  if (!layouts.has(type)) layouts.set(type, fetch(new URL(`${type}/layout.json`, BODIES)).then(r => (r.ok ? r.json() : null)).catch(() => null));
  return layouts.get(type);
};
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// what a step's `aim` shows: which module, and which part of it to circle
function subject(aim) {
  if (!aim) return null;
  const [kind, a, b] = aim;
  if (kind === 'knob') return { type: a, knob: b };
  if (kind === 'order') return { type: a, note: 'Click it in the list of modules on the left.' };
  if (kind === 'dev') return { type: a };
  if (kind === 'page') return { type: a, marks: b, strip: aim[3], plate: aim[4], legend: aim[5], rack: aim[6], cut: aim[7] };      // a module's own page: several knobs, each with its number, some of them on a mixer channel, one perhaps on the reverb bus, and a line about each. rack = the whole rack is drawn, for tries on several modules: marks then say which one as well
  if (kind !== 'sel') return null;
  const type = a.match(/data-type="(\w+)"/)?.[1] ?? (a.includes('data-family="voice"') ? 'blip' : a.includes('data-bus="master"') ? 'master'
    : a.includes('data-bus="space"') ? 'bus' : a.includes('.console') ? 'channel' : null);
  return type && { type, jack: a.includes('.jack') && (a.match(/data-port="(\w+)"/)?.[1] ?? true), toggle: a.match(/data-toggle\$="\.(\w+)"/)?.[1] };
}
// where that part is on the drawing, in the layout's own pixels
function spotOf(L, s) {
  const k = s.knob && (L.knobs?.find(k => k.id === s.knob) ?? L.knobs?.find(k => k.each?.some?.(e => e + k.id === s.knob)));      // one knob for several sections of an ORCHESTRA: highHow is its HOW
  if (k) return { x: k.x, y: k.y, r: (L.kinds?.[k.kind]?.r ?? 16) + 9, label: k.label ?? k.id, edge: !!L.beside };      // `beside` in a layout: its knobs stand close below each other, so the badges go beside them
  // a footswitch, a block of ice, a key with a name of its own: x and y are the middle of a switch, the corner of a key
  const w = s.knob && (L.switch && (L.switch.id ?? 'on') === s.knob ? L.switch : s.knob === 'hold' && L.ice ? L.ice : [...(L.buttons ?? []), ...(L.toggles ?? []), ...(L.pushes ?? [])].find(b => b.id === s.knob));
  if (w) return w === L.ice || L.buttons?.includes(w) ? { x: w.x + w.w / 2, y: w.y + w.h / 2, r: Math.max(w.w, w.h) / 2 + 4, ...(w.w > w.h * 1.6 && { flat: (w.h + 8) / (w.w + 8), edge: !!w.beside || w.x + w.w > L.size[0] - 34 }), label: w.label ?? s.knob } : { x: w.x, y: w.y, r: (w.r ?? 14) + 7, edge: !!L.beside, label: w.label ?? s.knob };
  if (s.knob === 'screen' && L.screen) return { x: L.screen.x + L.screen.w / 2, y: L.screen.y + L.screen.h / 2, r: L.screen.w / 2 + 4, flat: (L.screen.h + 8) / (L.screen.w + 8), label: 'screen' };
  const g = s.knob && L.keys?.find?.(b => (b.id === s.knob || (s.knob === 'on' && b.id === 'play')) && b.w);      // a gadget's lamp key: x and y are its corner, its middle where the layout says `keys_mid`
  if (g) return { x: L.keys_mid ? g.x : g.x + g.w / 2, y: L.keys_mid ? g.y : g.y + g.h / 2, r: Math.max(g.w, g.h) / 2 + 7, ...(L.keys_mid && { flat: (g.h + 8) / (g.w + 8) }), label: g.label ?? s.knob };
  const box = s.knob && L.boxes?.find?.(b => b.id === s.knob && b.w);      // a speaker of RIDDIM SECTION: a key as large as that
  if (box) return { x: box.x + box.w / 2, y: box.y + box.h / 2, r: box.w / 2, ...(box.w > box.h * 1.3 && { flat: box.h / box.w }), label: box.id };
  const spot = s.knob && L.spots?.find(p => p.id === s.knob);      // a place that is no knob: RIPPLES' buoy, its dish of stones
  if (spot) return spot;
  if (s.knob === 'hall' && L.charm) return { x: L.charm.x, y: L.charm.y, r: 32, label: 'the lamb' };      // PIANO ROLL's lamb
  const t = s.toggle && [...(L.toggles ?? []), ...(L.pushes ?? [])].find(t => t.id === s.toggle);
  if (t) return { x: t.x, y: t.y, r: 20, label: t.label ?? t.id };
  const j = s.jack && (L.jacks ?? []).find(j => (s.jack === true ? j.id !== 'in' : j.id === s.jack));
  if (j) return { x: j.x, y: j.y, r: 18, label: 'socket' };
  return null;
}

// a wide key gets a flat ring, so that keys in a stack stay apart; at the right edge, or with `beside` in its layout, its badge stands beside it
const shaped = m => [`${m.flat ? ' flat' : ''}${m.edge ? ' edge' : ''}`, m.flat ? `;aspect-ratio:${1 / m.flat}` : ''];
// several numbers on one knob share a badge
const joined = marks => [...(marks ?? []).reduce((all, [no, id]) => all.set(id, all.has(id) ? `${all.get(id)} · ${no}` : no), new Map())].map(([id, no]) => [no, id]);
const ringed = (L, w, h, marks) => joined(marks).map(([no, id]) => [no, spotOf(L, { knob: id })]).filter(m => m[1])
  .map(([no, m]) => `<span class="ring many${shaped(m)[0]}" style="left:${(m.x + 2) / w * 100}%;top:${(m.y + 2) / h * 100}%;width:${2 * m.r / w * 100}%${shaped(m)[1]}"><b>${no}</b></span>`).join('');
// the top of a mixer channel, at its real size, for knobs that aren't on the module: [number, knob id]. What it is stands beside it.
const STRIP = 142;      // px of it that are shown: socket, REVERB, PAN
const DIAL = no => `<div class="strip"><svg class="tempodial" viewBox="0 0 74 74" aria-hidden="true"><circle cx="37" cy="40" r="22"/><circle cx="37" cy="40" r="15"/><path d="M37 40L48 24M12 52l-5 3M8 36H2M16 20l-5-4M37 11V5M58 20l5-4M66 36h6M62 52l5 3"/></svg><div class="where"><p><b class="no">${no}</b> TEMPO KNOB</p><span>at the very top of the window, beside KEY</span></div></div>`;
async function stripOf(marks) {
  const dial = joined(marks).find(m => m[1] === 'tempo'); if (dial) return DIAL(dial[0]);      // (a page uses either this or a channel)
  const L = marks?.length && await layoutOf('channel');
  if (!L) return '';
  const w = L.size[0] + L.depth * L.view.side + 6, h = L.size[1] + 6;
  const names = marks.map(([, id]) => `<p>${esc((spotOf(L, { knob: id })?.label ?? id).toUpperCase())} KNOB</p>`).join('');
  return `<div class="strip"><div class="cut" style="height:${STRIP}px"><div class="plate" style="width:${w}px"><img src="${new URL('channel/sketch.webp', BODIES)}" alt="">${ringed(L, w, h, marks)}</div></div>
    <div class="where">${names}<span>on the sound's own channel in the mixer, right of the rack</span></div></div>`;
}

// the whole rack as it stands, each module its own drawing: { html, w, h } at its real size, `k` = how small it is drawn (rings stay large enough to see)
async function rackOf(stands, marks, room) {
  const all = await Promise.all(stands.map(async d => { if (d.gap) return { ...d, w: d.gap[0], h: d.gap[1] }; const L = await layoutOf(d.type); return L && { ...d, L, w: L.size[0] + L.depth * L.view.side + 6, h: L.size[1] + 6 }; })).then(l => l.filter(Boolean));
  const x0 = Math.min(...all.map(d => d.x)), y0 = Math.min(...all.map(d => d.y)), W = Math.max(...all.map(d => d.x + d.w)) - x0, H = Math.max(...all.map(d => d.y + d.h)) - y0, k = Math.min(room[0] / W, room[1] / H);
  const pictures = all.map(d => d.gap ? `<span class="gap" style="left:${(d.x - x0) / W * 100}%;top:${(d.y - y0) / H * 100}%;width:${d.w / W * 100}%;height:${d.h / H * 100}%">?</span>` : `<img src="${new URL(`${d.type}/sketch.webp`, BODIES)}" alt="" style="left:${(d.x - x0) / W * 100}%;top:${(d.y - y0) / H * 100}%;width:${d.w / W * 100}%">`).join('');
  const rings = joined(marks).map(([no, at]) => { const [who, id] = at.split('.'), d = all.find(d => d.id === who), m = d && spotOf(d.L, { knob: id }); return m ? `<span class="ring many${shaped(m)[0]}" style="left:${(d.x - x0 + m.x + 2) / W * 100}%;top:${(d.y - y0 + m.y + 2) / H * 100}%;width:${Math.max(15, 2 * m.r * k)}px${shaped(m)[1]}"><b>${no}</b></span>` : ''; }).join('');
  return `<div class="plate rackplan" style="width:${Math.round(W * k)}px;height:${Math.round(H * k)}px">${pictures}${rings}</div>`;
}

const FREE = 210;      // px of the rack that stay in sight above the book

export class Book {
  constructor(el) {
    this.el = el;
    this.left = el.querySelector('.page.left .draw');
    this.leaf = el.querySelector('.leaf');
    this.head = el.querySelector('.running.r');
    this.headL = el.querySelector('.running.l');
    this.folios = el.querySelectorAll('.folio');
    this.key = null; this.aim = null;
    this.token = 0;
    this.size = [920, 640];
    // One size for every page (the user, 2026-12-31: it shrank as a page's rack opened, and nobody knew where they were). Only the window decides, not the rack's own
    // width, which changes when the module list folds: as wide as the room between list and mixer, and as high as leaves a strip of the rack above it (FREE), where what a page is about is scrolled to (inSight in main.js)
    const fit = () => {
      const rack = document.querySelector('.rackwrap')?.getBoundingClientRect();
      const w = innerWidth - 720, h = innerHeight - 104, W = Math.max(660, Math.min(920, Math.floor(w - 60))), k = Math.min(1, (w - 40) / (W + 12));
      const H = Math.max(460, Math.min(640, Math.floor((h - FREE) / k))); this.size = [W, H];
      el.style.setProperty('--w', W + 'px'); el.style.setProperty('--h', H + 'px');
      el.style.setProperty('--s', Math.max(.45, Math.min(1, (w - 40) / (W + 12), h / (H + 20))).toFixed(3));
      el.style.setProperty('--west', `${(rack?.left ?? 250) + 20}px`);
      el.style.setProperty('--north', `${(rack?.top ?? 64) + 26}px`);
      this.rack = rack;
    };
    this.fit = fit;
    const again = () => { fit(); this.redraw(); if (this.el.classList.contains('placed')) this.place(this.at.x, this.at.y); };
    addEventListener('resize', again); fit();
    const wrap = document.querySelector('.rackwrap'); if (wrap) new ResizeObserver(again).observe(wrap);      // the rack takes its new size a moment after the window; so it does when the module list folds
    this.drag();
    try { const at = JSON.parse(localStorage.getItem(PLACE)); if (at) this.place(at.x, at.y); } catch {}
  }
  // put it down at x, y (its top left corner, px), so that open it is all on the screen (shut, it is smaller and lies there too)
  place(x, y) {
    const s = parseFloat(getComputedStyle(this.el).getPropertyValue('--s')) || 1, w = (this.size[0] + 12) * s, h = (this.size[1] + 20) * s;
    x = Math.max(12, Math.min(innerWidth - w, x));
    y = Math.max(76, Math.min(innerHeight - h, y));
    this.at = { x, y };
    this.el.style.setProperty('--x', x + 'px'); this.el.style.setProperty('--y', y + 'px');
    this.el.classList.add('placed');
  }
  // pick it up by the cover or the paper (not by a button, a link or the list of lessons) and move it
  drag() {
    const el = this.el;
    let from = null, moved = false;
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || el.classList.contains('folded') || e.target.closest('button:not(.fold), a, input, .lessons, .leafkey')) return;      // on the shelf it only opens
      const b = el.getBoundingClientRect();
      from = { x: e.clientX, y: e.clientY, left: b.left, top: b.top, id: e.pointerId }; moved = false;
    });
    addEventListener('pointermove', e => {
      if (!from || e.pointerId !== from.id) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved) { moved = true; el.classList.add('carried'); getSelection()?.removeAllRanges(); }
      this.place(from.left + dx, from.top + dy);
    });
    addEventListener('pointerup', () => {
      if (!from) return;
      from = null;
      if (!moved) return;
      el.classList.remove('carried');
      this.heldOn = this.key;          // put down on purpose: it stays there for this page, even on top of the step's target
      try { localStorage.setItem(PLACE, JSON.stringify(this.at)); } catch {}
      // the click that ends a drag doesn't open or put away the book
      const swallow = e => e.stopPropagation();
      addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', swallow, { capture: true }), 0);
      setTimeout(() => (moved = false), 0);
    });
  }
  // never lie on what the step is about: move to another corner of the rack if it would (bottom right first).
  // Where it was put down by hand counts for that page: it only steps aside on the next one.
  dodge(target) {
    if (!target || this.stay || this.el.hidden || this.el.classList.contains('folded') || this.el.classList.contains('carried') || this.heldOn === this.key) return;
    const t = target.getBoundingClientRect(), b = this.el.getBoundingClientRect();
    const over = (r, s) => r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom;
    if (!t.width || !over(t, b)) return;
    const rack = this.rack ?? { left: 250, top: 64 }, w = b.width, h = b.height;
    const x = { east: innerWidth - (this.aside ? 24 : 490) - w, west: rack.left + 20 }, y = { south: innerHeight - (this.aside ? 84 : 22) - h, north: rack.top + 26 };
    for (const [we, no] of [[false, false], [true, false], [false, true], [true, true]]) {
      const left = we ? x.west : x.east, top = no ? y.north : y.south;
      if (!over(t, { left, right: left + w, top, bottom: top + h })) {
        this.el.classList.remove('placed'); this.el.classList.toggle('west', we); this.el.classList.toggle('north', no);
        return;
      }
    }
  }
  // the live page: called by renderQuest. Turns the page when it is a different one.
  // aside: it lies over the mixer, so that the rack is free · stay: it never steps aside, the rack is scrolled instead (a module's page) · dir -1: the page turns back
  page({ key, head, chapter, aim, art, n = 0, aside = false, stay = false, dir = 1 }) {
    const turn = this.key !== null && key !== this.key; this.turned = key !== this.key;
    if (turn) this.flip(dir);
    if (stay || (turn && !aim)) this.el.classList.remove('west', 'north');      // nothing to step aside for
    this.aside = aside; this.stay = stay; this.el.classList.toggle('aside', aside); this.fit();
    if (this.at && this.el.classList.contains('placed')) this.place(this.at.x, this.at.y);
    this.key = key; this.live = { head, chapter, aim, art, n };
    this.spread(this.live);
  }
  spread({ head, chapter, aim, art, n }) {
    this.head.textContent = head ?? '';
    this.headL.textContent = chapter ?? '';
    this.folios[0].textContent = 2 * n + 2; this.folios[1].textContent = 2 * n + 3;
    this.draw(aim, art, n);
  }
  redraw() { if (this.live) this.draw(this.live.aim, this.live.art, this.live.n); }
  // the left page: the drawing, or what `art` asks for (html of its own)
  async draw(aim, art, n = 0) {
    const same = JSON.stringify([aim, art, n, this.size]);
    if (same === this.drawn) return;
    this.drawn = same;
    const t = ++this.token;
    if (art) { this.left.innerHTML = art; return; }
    const s = subject(aim);
    const L = s && await layoutOf(s.type), strip = await stripOf(s?.strip);
    if (t !== this.token) return;
    const none = `<div class=numeral>${n % 20 + 1}</div>`;      // nothing to draw: the step's number, large
    if (!L) { this.left.innerHTML = none; return; }
    if (s.rack) {
      const plan = await rackOf(await s.rack, s.marks, [this.size[0] / 2 - 84, this.size[1] - 124 - (strip ? STRIP + 14 : 0)]);
      if (t === this.token) this.left.innerHTML = `<figure>${strip}${plan}<figcaption>${typeof s.cut === 'string' ? s.cut : s.cut ? 'the top half of the rack you hear' : 'the rack you hear, as it stands'}</figcaption></figure>`;
      return;
    }
    const w = L.size[0] + L.depth * L.view.side + 6, h = L.size[1] + 6, at = spotOf(L, s);
    const ring = at ? `<span class="ring" style="left:${(at.x + 2) / w * 100}%;top:${(at.y + 2) / h * 100}%;width:${2 * at.r / w * 100}%"><b>1</b></span>` : '';
    const rings = ringed(L, w, h, s.marks);
    const note = at ? `<b>1</b> ${esc(at.label.toUpperCase())}` : s.note ?? '';
    const wide = this.size[0] / 2 - 100, lines = s.legend ?? [], tall = this.size[1] - 96 - (strip ? STRIP + 14 : 0) - (s.plate ? 74 : 0) - lines.length * 31;
    const legend = lines.length ? `<dl class="legend">${lines.map(([no, , text, label]) => `<div><dt>${no}</dt><dd><b>${esc(label.toUpperCase())}</b> ${esc(text)}</dd></div>`).join('')}</dl>` : '';
    const plate = s.plate ? `<div class="busplate"><img src="${new URL('bus/sketch.webp', BODIES)}" alt="the reverb bus"><b>${s.plate}</b><span>the REVERB BUS, under the channels</span></div>` : '';
    this.left.innerHTML = `<figure>${strip}<div class="plate${s.type === 'channel' ? ' lone' : ''}" style="width:${Math.round(w * Math.min(wide / w, tall / h))}px"><img src="${new URL(`${s.type}/sketch.webp`, BODIES)}" alt="" onerror="this.closest('figure').outerHTML = '${none}'">${ring}${rings}</div>${plate}${legend}
      ${note ? `<figcaption>${note}</figcaption>` : ''}</figure>`;
  }
  // a page turning over: forward (1) lifts the right page onto the left, back (-1) the other way
  flip(dir) {
    if (still || this.el.classList.contains('folded')) return;
    const leaf = this.leaf, side = dir > 0 ? '.page.right' : '.page.left';
    const from = this.el.querySelector(side);
    leaf.querySelector('.front').innerHTML = dir > 0 ? from.innerHTML : '';
    leaf.querySelector('.rear').innerHTML = dir > 0 ? '' : from.innerHTML;
    for (const id of leaf.querySelectorAll('[id]')) id.removeAttribute('id');      // a copy: keep ids unique
    leaf.getAnimations().forEach(a => a.cancel());
    leaf.hidden = false;
    const a = leaf.animate(dir > 0
      ? [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)', opacity: 1, offset: .85 }, { transform: 'rotateY(-180deg)', opacity: 0 }]
      : [{ transform: 'rotateY(-180deg)' }, { transform: 'rotateY(0deg)', opacity: 1, offset: .85 }, { transform: 'rotateY(0deg)', opacity: 0 }],
    { duration: 820, easing: 'cubic-bezier(.4, .1, .3, 1)' });
    a.onfinish = () => { leaf.hidden = true; };
  }
}
