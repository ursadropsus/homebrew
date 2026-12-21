// The manual: the tutorial and the lessons as a book lying on the desk. main.js decides what the current page says
// (renderQuest writes the right-hand page into #questbody); this draws the rest of the spread: the ink drawing of the
// module a step is about on the left (its body's sketch.webp, `make.py -- <type> --only sketch`), with the knob, switch
// or socket circled, and it turns pages: forward when the page changes, back through earlier steps (read only, stamped).
const BODIES = new URL('../../devices/bodies/', import.meta.url);
const layouts = new Map();
const layoutOf = type => {
  if (!layouts.has(type)) layouts.set(type, fetch(new URL(`${type}/layout.json`, BODIES)).then(r => (r.ok ? r.json() : null)).catch(() => null));
  return layouts.get(type);
};
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// the drawing at its largest on a page: 270 × 290 px at most
const fitW = (w, h) => Math.round(w * Math.min(270 / w, 290 / h));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// what a step's `aim` shows: which module, and which part of it to circle
function subject(aim) {
  if (!aim) return null;
  const [kind, a, b] = aim;
  if (kind === 'power') return { type: 'blip', note: 'Press Space, or START at the top left.' };
  if (kind === 'knob') return { type: a, knob: b };
  if (kind === 'order') return { type: a, note: 'Click it in the list of modules on the left.' };
  if (kind === 'dev') return { type: a };
  if (kind !== 'sel') return null;
  const type = a.match(/data-type="(\w+)"/)?.[1] ?? (a.includes('data-family="voice"') ? 'blip' : a.includes('data-bus="master"') ? 'master'
    : a.includes('data-bus="space"') ? 'bus' : a.includes('.console') ? 'channel' : null);
  return type && { type, jack: a.includes('.jack'), toggle: a.match(/data-toggle\$="\.(\w+)"/)?.[1] };
}
// where that part is on the drawing, in the layout's own pixels
function spotOf(L, s) {
  const k = s.knob && L.knobs?.find(k => k.id === s.knob);
  if (k) return { x: k.x, y: k.y, r: (L.kinds?.[k.kind]?.r ?? 16) + 9, label: k.label ?? k.id };
  const t = s.toggle && [...(L.toggles ?? []), ...(L.pushes ?? [])].find(t => t.id === s.toggle);
  if (t) return { x: t.x, y: t.y, r: 20, label: t.label ?? t.id };
  const j = s.jack && (L.jacks ?? []).find(j => j.id !== 'in');
  if (j) return { x: j.x, y: j.y, r: 18, label: 'socket' };
  return null;
}

export class Book {
  constructor(el) {
    this.el = el;
    this.left = el.querySelector('.page.left .draw');
    this.past = el.querySelector('.past');
    this.leaf = el.querySelector('.leaf');
    this.head = el.querySelector('.running.r');
    this.headL = el.querySelector('.running.l');
    this.folios = el.querySelectorAll('.folio');
    this.key = null; this.aim = null; this.back = 0; this.earlier = () => [];
    this.token = 0;
    el.querySelector('.back').addEventListener('click', () => this.leafTo(this.back + 1));
    el.querySelector('.fwd').addEventListener('click', () => this.leafTo(this.back - 1));
    // as large as it fits in the room the rack has (between the module list and the mixer), never larger than itself
    const fit = () => {
      const rack = document.querySelector('.rackwrap')?.getBoundingClientRect();
      const w = rack?.width || innerWidth - 720, h = (rack?.height || innerHeight - 64) - 40;
      el.style.setProperty('--s', Math.max(.45, Math.min(1, (w - 40) / 672, h / 440)).toFixed(3));
      el.style.setProperty('--west', `${(rack?.left ?? 250) + 20}px`);
      el.style.setProperty('--north', `${(rack?.top ?? 64) + 26}px`);
      this.rack = rack;
    };
    addEventListener('resize', fit); fit();
  }
  // never lie on what the step is about: move to another corner of the rack if it would (bottom right first)
  dodge(target) {
    if (!target || this.el.hidden || this.el.classList.contains('folded')) return;
    const t = target.getBoundingClientRect(), b = this.el.getBoundingClientRect();
    const over = (r, s) => r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom;
    if (!t.width || !over(t, b)) return;
    const rack = this.rack ?? { left: 250, top: 64 }, w = b.width, h = b.height;
    const x = { east: innerWidth - 490 - w, west: rack.left + 20 }, y = { south: innerHeight - 22 - h, north: rack.top + 26 };
    for (const [we, no] of [[false, false], [true, false], [false, true], [true, true]]) {
      const left = we ? x.west : x.east, top = no ? y.north : y.south;
      if (!over(t, { left, right: left + w, top, bottom: top + h })) {
        this.el.classList.toggle('west', we); this.el.classList.toggle('north', no);
        return;
      }
    }
  }
  // the live page: called by renderQuest. Turns the page when it is a different one.
  page({ key, head, chapter, aim, art, n = 0 }) {
    const turn = this.key !== null && key !== this.key;
    if (turn) this.flip(1);
    this.key = key; this.back = 0; this.live = { head, chapter, aim, art, n };
    this.spread(this.live);
    this.past.hidden = true;
    this.el.classList.remove('looking');
    this.arrows();
  }
  spread({ head, chapter, aim, art, n }) {
    this.head.textContent = head ?? '';
    this.headL.textContent = chapter ?? '';
    this.folios[0].textContent = 2 * n + 2; this.folios[1].textContent = 2 * n + 3;
    this.draw(aim, art, n);
  }
  arrows() {
    const k = this.earlier().length;
    this.el.querySelector('.back').hidden = this.back >= k;
    this.el.querySelector('.fwd').hidden = this.back === 0;
  }
  // leaf back through steps already done (0 = the live page)
  leafTo(back) {
    const pages = this.earlier();
    back = Math.max(0, Math.min(pages.length, back));
    if (back === this.back) return;
    this.flip(back > this.back ? -1 : 1);
    this.back = back;
    if (!back) { this.spread(this.live); this.past.hidden = true; this.el.classList.remove('looking'); }
    else {
      const p = pages[pages.length - back];
      this.spread(p);
      this.past.innerHTML = `<b>${esc(p.title)}</b><p>${p.text}</p>${p.done === false ? '' : '<div class="stamp">DONE</div>'}`;
      this.past.hidden = false;
      this.el.classList.add('looking');
    }
    this.arrows();
  }
  // the left page: the drawing, or what `art` asks for (html of its own)
  async draw(aim, art, n = 0) {
    const same = JSON.stringify([aim, art, n]);
    if (same === this.drawn) return;
    this.drawn = same;
    const t = ++this.token;
    if (art) { this.left.innerHTML = art; return; }
    const s = subject(aim);
    const L = s && await layoutOf(s.type);
    if (t !== this.token) return;
    const none = `<div class=numeral>${n % 20 + 1}</div>`;      // nothing to draw: the step's number, large
    if (!L) { this.left.innerHTML = none; return; }
    const w = L.size[0] + L.depth * L.view.side + 6, h = L.size[1] + 6, at = spotOf(L, s);
    const ring = at ? `<span class="ring" style="left:${(at.x + 2) / w * 100}%;top:${(at.y + 2) / h * 100}%;width:${2 * at.r / w * 100}%"><b>1</b></span>` : '';
    const note = at ? `<b>1</b> ${esc(at.label.toUpperCase())}` : s.note ?? '';
    this.left.innerHTML = `<figure><div class="plate" style="width:${fitW(w, h)}px"><img src="${new URL(`${s.type}/sketch.webp`, BODIES)}" alt="" onerror="this.closest('figure').outerHTML = '${none}'">${ring}</div>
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
