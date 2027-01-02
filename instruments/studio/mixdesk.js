// THE MIXING DESK (the key on the mixer): the same channels as in the mixer, over the whole window, sixteen side by side, with a large screen that shows
// what one hears: BALANCE (how loud everybody is), CROWDING (who covers whom, and where), STAGE (louder is higher up, left is left, the glow is reverb).
// All settings are the mixer's own, so cables, saves and undo need nothing extra; only LOW CUT and the reverb's level are found just here.
// The slab is rendered (devices/bodies/mixdesk), what it knows about the sound is in listen.js. Loaded when it's first opened.
import { raf } from '../../kit/frames.js';
import { helpFor } from '../../devices/help.js';
import { print } from '../../devices/bodies/body.js';
import { createDeskLight } from './desklight.js';
import { createListen, createEars, ZONES, EDGES, BANDS, bandOf, db } from './listen.js';
import { isSource, isEffect, splitId } from './studio.js';

const here = f => new URL(`../../devices/bodies/mixdesk/${f}`, import.meta.url).href, text = await (await fetch(here('layout.json'))).text(), L = JSON.parse(text), S = L.strip, F = L.fader, B = L.bus;
const COLORS = ['#ffb347', '#8f8cff', '#4fd6b0', '#ff6f91', '#5cc8ff', '#ffe066', '#c79bff', '#ff8f5a', '#7fe08a', '#ff9bd2', '#6fe3ff', '#c8e05a', '#ffb59a', '#7fa8ff', '#e0a95f', '#a8f0c8'];
const WHITE = '#f4f9ff', DIM = '#a3bdd6', LIT = '#5fe0ff', LOW = -50, HIGH = -14, NAMES = 172;
const VIEWS = ['balance', 'crowding', 'stage'], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), dB = v => 40 * Math.log10(v), face = '"Barlow Semi Condensed", sans-serif', small = '"vantis label", "Barlow Semi Condensed", sans-serif';      // what one reads · what is written on a scale
const TIPS = { mastering: 'To the mastering desk: the last step, for the whole song at once', balance: 'How loud everybody is, and was in the last bars. Drag a bar up or down', crowding: 'Who can be made out, from the lowest sounds to the highest. Hatched is covered by others. Hold a square to hear just that', stage: 'Louder is higher up, left is left. Drag to move, the mouse wheel is reverb',
  hints: 'On or off: now and then a line under the picture says what stands out, and something to try. Each is said once; off and on again asks for it anew', down: 'Every channel a little quieter, so nothing changes between them and there is room again', silence: 'Puts all faders down, in a mix of its own, so you can build it up again one by one', together: 'While it\'s lit, click the names of channels: their faders move as one',
  quiet: 'Listen very quietly: whoever is still there is in front. Only what you hear, never a recording', mono: 'Both sides as one, as on many small speakers. Only what you hear, never a recording', phone: 'Roughly what a phone\'s speaker leaves of it. Only what you hear, never a recording', start: 'Start and stop (space)', back: 'Back to the rack (esc)' };

// deps: nameOf(inst), power(on), rest(on), key = where it remembers the picture chosen, effects() = [{ type, name, brief }] the player has, remove(id), lamp() = what lights the place (backdrop.lamp), mastering() = over to the mastering desk
const svg = d => `<svg viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`, SIGNS = {
  mastering: svg('<path fill-rule="evenodd" d="M10 5.5a4.5 4.5 0 1 1-.01 0zM9 0h2v3.6H9zM9 16.4h2V20H9zM0 9h3.6v2H0zM16.4 9H20v2h-3.6zM2.2 3.6l1.4-1.4 2.6 2.6-1.4 1.4zM13.8 15.2l1.4-1.4 2.6 2.6-1.4 1.4zM16.4 2.2l1.4 1.4-2.6 2.6-1.4-1.4zM4.8 13.8l1.4 1.4-2.6 2.6-1.4-1.4z"/>'),
  balance: svg('<path d="M2 18V9h3.4v9zM8.3 18V3h3.4v15zM14.6 18v-6H18v6z"/>'), crowding: svg('<path d="M2 3h7v4H2zM11 3h7v4h-7zM2 8.5h4v4H2zM8 8.5h10v4H8zM2 14h10v4H2z"/>'), stage: svg('<circle cx="4.5" cy="13" r="2.6"/><circle cx="11" cy="6" r="3.6"/><circle cx="16.6" cy="14.4" r="1.9"/>'),
  back: svg('<path d="M9.5 2.5 2 10l7.5 7.5v-5H18v-5H9.5z"/>'), start: svg('<path d="M4 2.5 17 10 4 17.5z"/>'), stop: svg('<path d="M3.5 3.5h13v13h-13z"/>'),
}, LAMPED = ['hints', 'together', 'quiet', 'mono', 'phone'];      // keys that stay on or off: a small lamp says which

export function createMixdesk({ studio, nameOf, power, rest, key, effects, remove, lamp: place = () => null, mastering = () => {} }) {
  const listen = createListen(studio), ears = createEars(studio), $ = (tag, cls, css = '', html = '') => { const e = document.createElement(tag); e.className = cls; e.style.cssText = css; e.innerHTML = html; return e; };
  let kept = { view: 'balance', hints: true }; try { kept = { ...kept, ...JSON.parse(localStorage.getItem(key)) }; } catch {} if (!VIEWS.includes(kept.view)) kept.view = 'balance';
  const keep = () => { try { localStorage.setItem(key, JSON.stringify(kept)); } catch {} };
  const root = $('section', 'mixdesk'), slab = $('div', 'slab'), M = L.margin, v = print(text); root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'mixing desk'); root.append(slab); document.body.append(root);
  slab.append(Object.assign($('img', '', `left:${-M.left}px;top:${-M.top}px;width:${L.size[0] + M.left + M.right}px;height:${L.size[1] + M.top + M.bottom}px`), { src: `${here('body-1.webp')}?v=${v}`, alt: '', draggable: false }));
  const patch = Object.assign($('img', '', `left:${L.variants[2].rect[0]}px;top:${L.variants[2].rect[1]}px;width:${L.variants[2].rect[2] - L.variants[2].rect[0]}px`), { src: `${here('body-2.webp')}?v=${v}`, alt: '', draggable: false }); patch.hidden = true; slab.append(patch);      // where VANTIS is written, without it: strips stand there
  const shine = createDeskLight({ L, url: f => `${here(f)}?v=${v}`, strips: [476, 444] }), still = matchMedia('(prefers-reduced-motion: reduce)');
  let open = false, k = 1, pick = null, bank = 0, mode = 'sound', editing = null, strips = [], joining = false, unsubs = [], focusSubs = [], lifted = null; const joined = new Set();
  const px = e => { const r = slab.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };

  // ---------- what one can take hold of ----------
  const tag = $('div', 'tag'); tag.hidden = true; let tagOff = 0;
  const words = p => (/\.level$/.test(p.id) ? (p.base > 0 ? `${p.format()}  ·  ${dB(p.base).toFixed(1)} dB` : 'SILENT') : p.format());
  function told(p, x, y, stay = false) { tag.textContent = words(p); tag.style.left = clamp(x, 70, 1790) + 'px'; tag.style.top = y + 'px'; tag.hidden = false; clearTimeout(tagOff); if (!stay) tagOff = setTimeout(() => { tag.hidden = true; }, 900); }
  const quiet = () => { clearTimeout(tagOff); tagOff = setTimeout(() => { tag.hidden = true; }, 250); };
  // a fader that is joined with others takes them along, as many dB as it moves itself
  function level(ch, to) {
    const p = ch.p.level, was = p.base; p.set(to, 'ui'); if (!joining || !joined.has(ch.id) || !(was > 0) || !(p.base > 0)) return;
    for (const c of studio.channels) if (c !== ch && joined.has(c.id)) c.p.level.set(c.p.level.base * p.base / was, 'ui');
  }
  const change = (ch, p, n) => (ch && p === ch.p.level ? level(ch, p.fromNorm(clamp(n))) : p.setNorm(clamp(n), 'ui'));
  // way: px for the whole range; across: to the right instead of up; at: where its value is shown
  function hold(el, p, { ch = null, way, across = false, at, tell, show, subs = unsubs }) {
    el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', tell ?? p.label); el.setAttribute('aria-valuemin', p.min); el.setAttribute('aria-valuemax', p.max);
    const draw = () => { show(p.norm); el.setAttribute('aria-valuenow', p.base); el.setAttribute('aria-valuetext', words(p)); }; subs.push(p.on((_, __, src) => { if (src !== 'mod') draw(); })); draw();
    let d = null; const say = stay => at && told(p, ...at, stay);
    el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); el.focus({ preventScroll: true, focusVisible: false }); if (e.ctrlKey || e.metaKey) { p.reset(); return; } el.setPointerCapture(e.pointerId); d = { x: e.clientX, y: e.clientY, n: p.norm }; if (ch) choose(ch); say(true); });
    el.addEventListener('pointermove', e => { if (!d) return; d.n = clamp(d.n + (across ? e.clientX - d.x : d.y - e.clientY) / k / way / (e.shiftKey ? 10 : 1)); d.x = e.clientX; d.y = e.clientY; change(ch, p, d.n); say(true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => { if (d) { d = null; quiet(); } });
    el.addEventListener('dblclick', () => { p.reset(); say(); });
    const nudge = (by, fine) => { p.step ? p.nudge(by) : change(ch, p, p.norm + by * (fine ? .002 : .02)); say(); };
    el.addEventListener('wheel', e => { e.preventDefault(); const q = e.deltaY || e.deltaX; if (q) nudge(q < 0 ? 1 : -1, e.shiftKey); }, { passive: false });
    el.addEventListener('keydown', e => { const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]; if (by) nudge(by, e.shiftKey); else if (e.key === 'Home') change(ch, p, 0); else if (e.key === 'End') change(ch, p, 1); else return; e.preventDefault(); e.stopPropagation(); });
  }
  function knob(into, p, x, y, hue, ch, abs, tip) {
    const el = $('div', 'kn', `left:${x}px;top:${y}px`, `<img src="${here(`cap-${hue || 'dark'}.webp`)}" alt="" draggable="false"><i></i>`), line = el.lastChild; into.append(el); el.title = tip;
    hold(el, p, { ch, way: 180, at: [abs + x, y + (into === slab ? 0 : 476) - 20], show: n => { line.style.transform = `rotate(${-135 + 270 * n}deg)`; } });
  }
  function fader(into, p, x, ch, abs, tell, tip) {
    const Q = into === slab ? B : F, top = Q.low - Q.travel - 17 - (into === slab ? 0 : 476), el = $('div', 'fd', `left:${x}px;top:${top}px;height:${Q.travel + 42}px`, `<b><img src="${here('cap-fader.webp')}" alt="" draggable="false"></b>`), cap = el.firstChild; into.append(el); el.title = tip;
    hold(el, p, { ch, way: Q.travel, tell, at: [abs + x, Q.low - Q.travel - 26], show: n => { cap.style.transform = `translateY(${Q.travel * (1 - n)}px)`; } });
  }
  function button(into, label, x, y, w, h, tip, go, cls = '', sign = '') {
    const b = $('button', `mk ${cls}`, `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px`, `${sign}<span>${label}</span>`); b.title = tip; b.tabIndex = 0; b.addEventListener('click', e => { if (e.detail) b.blur(); go(e); }); into.append(b); return b;
  }
  const light = (b, on) => { if (b.lit === on) return; b.lit = on; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
  const say = (t, x, y, how = 'c') => { const e = $('div', `say ${how}`, `left:${x}px;top:${y}px`, t); slab.append(e); return e; };

  // ---------- what never changes ----------
  for (const [t, y] of [['LOW CUT', S.knobs.cut], ['REVERB', S.knobs.send], ['PAN', S.knobs.pan], ['MUTE', 716], ['SOLO', 750], ['LEVEL', 830]]) say(t, 100, y, 'r');
  say('FADERS', 102, 456, 'r'); say('MIXES', 906, 456, 'r'); say('OTHER EARS', 1474, 456, 'r'); const even = say('', 1718, 498); even.classList.add('even');
  const sheet = (box, cls) => { const c = $('canvas', cls, `left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px`); slab.append(c); return c; };
  const vb = L.screens.view, fb = L.screens.focus, glass = ['view', 'focus'].map(n => { const c = sheet(L.screens[n], 'glass'); return c; }), view = sheet(vb, 'view'), MY = L.busses.volume[1][1], MH = L.busses.volume[1][3], lamps = sheet([S.x, MY, L.size[0] - S.x - 20, MH], 'lamps'); lamps.style.pointerEvents = 'none';
  const focus = $('div', 'focus'); slab.append(focus); for (const n of ['view', 'focus']) { const [x, y, w, h] = L.screens[n]; slab.append($('div', 'pane', `left:${x}px;top:${y}px;width:${w}px;height:${h}px`)); } slab.append(shine.el);
  const acts = {
    balance: () => look('balance'), crowding: () => look('crowding'), stage: () => look('stage'), hints: () => { kept.hints = !kept.hints; keep(); said.clear(); hint.text = null; hint.up = 0; hint.rest = 0; lamp(); },
    down: () => { for (const c of studio.channels) c.p.level.set(c.p.level.base * 10 ** (-1.5 / 40), 'ui'); },
    silence: () => { const now = studio.mixes ?? { at: 0, kept: [] }, n = [0, 1, 2, 3].find(i => i !== now.at && !now.kept[i]); if (n != null) toMix(n); for (const c of studio.channels) c.p.level.set(0, 'ui'); look('balance'); },
    together: () => { joining = !joining; if (joining && pick) joined.add(pick); if (!joining) joined.clear(); lamp(); },
    start: () => power(!studio.running), back: () => close(), mastering: () => { close(); mastering(); }, quiet: () => ear('quiet'), mono: () => ear('mono'), phone: () => ear('phone'),
  };
  const keys = {};
  for (const [id, label, x, y, w, h] of L.keys) {
    const mix = id.startsWith('mix'), n = 'ABCD'.indexOf(id.slice(3)), kind = VIEWS.includes(id) ? 'big' : id === 'hints' ? 'big hints' : id === 'back' ? 'big back' : id === 'start' ? 'big go' : id === 'mastering' ? 'big' : mix ? 'mix' : 'low';
    keys[id] = button(slab, label, x, y, w, h, mix ? `Mix ${label}. One that isn't there yet begins as a copy of what you hear. While you go back and forth they are equally loud, so the louder one doesn't win just for that` : TIPS[id], mix ? () => toMix(n) : acts[id], kind, SIGNS[id] ?? (LAMPED.includes(id) ? '<i class="led"></i>' : ''));
  }
  const banks = button(slab, '', 64, 510, 72, 30, 'The next sixteen channels', () => { bank = (bank + 1) % Math.ceil(studio.channels.length / S.n); build(); });
  const [bx, mx] = [L.busses.space[0], L.busses.volume[0]]; say('REVERB', bx + 14, 528); say('MASTER', mx + 28, 528);
  const fixed = []; { const was = unsubs; unsubs = fixed; fader(slab, studio.master.p.bus, bx, null, 0, 'reverb', helpFor('master', 'bus')); fader(slab, studio.master.p.volume, mx, null, 0, 'master', helpFor('master', 'volume')); unsubs = was; }
  slab.append(tag);
  function look(w) { if (w !== kept.view) { hint.text = null; hint.up = 0; hint.rest = 0; } kept.view = w; keep(); lamp(); if (open) panes(); }
  function ear(w) { ears.set({ [w]: !ears.now[w], ...(w === 'mono' && { phone: false }), ...(w === 'phone' && { mono: false }) }); lamp(); }
  // to another mix, all of them as loud as the softest one
  function toMix(n) {
    studio.toMix(n); const { at, kept: k } = studio.mixes, now = listen.guess(studio.mixNow()), all = [now, ...k.filter(Boolean).map(m => listen.guess(m))].filter(x => x > -60);
    ears.set({ even: now > -60 && all.length > 1 ? Math.max(-12, Math.min(...all) - now) : 0 }); even.textContent = ears.now.even < -.4 ? `${'ABCD'[at]} ${(-ears.now.even).toFixed(1)} dB down, to compare` : ''; lamp();
  }
  function lamp() {
    for (const w of VIEWS) light(keys[w], kept.view === w); light(keys.hints, kept.hints); light(keys.together, joining); for (const w of ['quiet', 'mono', 'phone']) light(keys[w], ears.now[w]);
    const m = studio.mixes; for (let i = 0; i < 4; i++) { const b = keys['mix' + 'ABCD'[i]]; light(b, (m?.at ?? 0) === i); b.classList.toggle('faint', !b.lit && !m?.kept[i]); }
    for (const s of strips) { s.el.classList.toggle('picked', s.ch.id === pick); s.el.classList.toggle('joined', joining && joined.has(s.ch.id)); }
    view.classList.toggle('grab', kept.view !== 'crowding'); view.classList.toggle('point', kept.view === 'crowding');
  }

  // ---------- strips ----------
  const color = ch => COLORS[(ch.id.slice(2) - 1) % COLORS.length], icon = type => new URL(`../../devices/bodies/${type}/icon.webp`, import.meta.url).href, esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  function fed(ch) { const ids = studio.upstream(ch.id), all = ids.map(i => studio.inst.get(i)).filter(Boolean), src = all.filter(i => isSource(i.type)), fx = all.filter(i => !isSource(i.type) && isEffect(i.type)); return { src, fx: [...new Map(fx.map(i => [splitId(i.id)[0], studio.inst.get(splitId(i.id)[0])])).values()], name: src.length ? (src.length > 1 && src.every(i => i.type === src[0].type) ? `${src.length} × ${nameOf(src[0]).replace(/ \d+$/, '')}` : nameOf(src[0]) + (src.length > 1 ? ` +${src.length - 1}` : '')).toUpperCase() : fx.length ? nameOf(fx[0]).toUpperCase() : 'CHANNEL ' + ch.id.slice(2) }; }
  let made = '';
  const shape = () => [bank, ...studio.channels.map(c => { const f = fed(c); return [c.id, f.name, ...f.fx.map(i => i.id)].join(); })].join('|');
  function build() {
    const n = studio.channels.length; bank = Math.min(bank, Math.max(0, Math.ceil(n / S.n) - 1)); made = shape();
    for (const u of unsubs.splice(0)) u(); for (const s of strips) s.el.remove(); strips = []; const shownNow = Math.min(S.n, n - bank * S.n); shine.strips(Math.max(0, shownNow)); patch.hidden = shownNow < 9;
    if (!studio.channels.some(c => c.id === pick)) pick = studio.channels[0]?.id ?? null;
    for (const id of joined) if (!studio.channels.some(c => c.id === id)) joined.delete(id);
    studio.channels.slice(bank * S.n, bank * S.n + S.n).forEach((ch, i) => {
      const x = S.x + i * S.w, f = fed(ch), el = $('div', 'mstrip', `left:${x}px;--c:${color(ch)};background-size:${L.size[0] + M.left + M.right}px auto;background-position:${-x - M.left}px ${-476 - M.top}px;background-image:url("${here('body-0.webp')}?v=${v}")`);
      el.setAttribute('role', 'group'); el.setAttribute('aria-label', f.name);
      const room = f.fx.length > 1 ? f.fx.slice(0, 1) : f.fx, more = f.fx.length - room.length;
      const win = $('div', 'win', '', `<div class="nm${f.name.length > 10 ? ' long' : ''}">${esc(f.name.replace(/ (\+?\d+)$/, '\u00a0$1'))}</div><div class="fx">${f.src[0] ? `<span class="ic"><img src="${icon(f.src[0].type)}" alt=""></span>` : ''}${room.map(q => `<button class="ic${q.p.on && !q.p.on.value ? ' off' : ''}" data-fx="${q.id}" title="${esc(nameOf(q))}: turn its knobs here"><img src="${icon(q.type)}" alt="${esc(nameOf(q))}"></button>`).join('')}${more > 0 ? `<button class="ic add" data-all title="${more} more effect${more > 1 ? 's' : ''} on this channel">+${more}</button>` : '<button class="ic add" data-add title="Put an effect on this channel" aria-label="add an effect">+</button>'}</div>`);
      win.addEventListener('click', e => { const b = e.target.closest('[data-fx]'), add = e.target.closest('[data-add]'); if (joining && !b && !add) { joined.has(ch.id) ? joined.delete(ch.id) : joined.add(ch.id); } choose(ch); if (b) edit(b.dataset.fx); else if (add) offer(); });
      el.append(win); slab.insertBefore(el, glass[0]);
      for (const q of ['cut', 'send', 'pan']) knob(el, ch.p[q], S.w / 2, S.knobs[q] - 476, { send: 'hue', pan: 'steel' }[q], ch, x, helpFor('channel', q));
      fader(el, ch.p.level, S.fader, ch, x, `${f.name} level`, helpFor('channel', 'level'));
      for (const [q, t] of [['mute', 'M'], ['solo', 'S']]) { const b = button(el, t, S[q][0], S[q][1] - 476, S[q][2], S[q][3], helpFor('channel', q), () => ch.p[q].set(ch.p[q].value ? 0 : 1, 'ui'), `small ${q}`), draw = () => { light(b, !!ch.p[q].value); }; b.setAttribute('aria-label', `${q} ${f.name}`); unsubs.push(ch.p[q].on(draw)); draw(); }
      strips.push({ ch, el, name: f.name });
    });
    if (!n) { const e = $('div', 'mstrip', `left:${S.x}px;width:900px;background:none`, '<div class="empty-desk" style="left:30px;top:160px;white-space:nowrap">No channels yet: put an instrument on the rack first.</div>'); slab.insertBefore(e, glass[0]); strips.push({ ch: { id: '' }, el: e, name: '' }); }
    banks.hidden = n <= S.n; banks.firstChild.textContent = `${bank * S.n + 1}–${Math.min(n, bank * S.n + S.n)}`;
    shown(); lamp();
  }
  function choose(ch) { if (pick === ch.id && mode === 'sound') { lamp(); return; } const same = pick === ch.id; pick = ch.id; if (!same) mode = 'sound'; shown(); lamp(); }
  const picked = () => studio.channels.find(c => c.id === pick) ?? null;

  // ---------- one channel ----------
  let pic = null;
  function shown() {
    for (const u of focusSubs.splice(0)) u(); pic = null; const ch = picked(); focus.innerHTML = ''; if (!ch) return; const f = fed(ch); focus.style.setProperty('--c', color(ch));
    const inst = mode === 'dials' ? studio.inst.get(editing) : null; if (mode === 'dials' && !inst) mode = 'sound';
    const first = inst ?? f.src[0], who = $('div', 'who', '', `${first ? `<img src="${icon(first.type)}" alt="">` : ''}<b>${mode === 'offer' ? 'ADD AN EFFECT' : esc(inst ? nameOf(inst).toUpperCase() : f.name)}</b>${mode === 'sound' ? f.fx.slice(0, 5).map(q => `<button class="ic${q.p.on && !q.p.on.value ? ' off' : ''}" data-fx="${q.id}" title="${esc(nameOf(q))}: turn its knobs here"><img src="${icon(q.type)}" alt="${esc(nameOf(q))}"></button>`).join('') : ''}`), foot = $('div', 'foot');
    who.addEventListener('click', e => { const b = e.target.closest('[data-fx]'); if (b) edit(b.dataset.fx); }); focus.append(who, foot);
    const act = (t, go, cls = '', tip = '') => { const b = $('button', cls, '', t); b.title = tip; if (go) b.addEventListener('click', go); foot.append(b); return b; }, back = () => { mode = 'sound'; shown(); };
    if (mode === 'offer') {
      const list = $('div', 'list'); for (const { type, name, brief } of effects()) { const b = $('button', '', '', `<img src="${icon(type)}" alt=""><b>${name}</b><small>${brief ?? ''}</small>`); b.addEventListener('click', () => add(type)); list.append(b); } focus.append(list); act('‹ BACK', back);
    } else if (inst) {
      const box = $('div', 'dials'); focus.append(box);
      for (const [id, p] of Object.entries(inst.p).filter(([id, p]) => id !== 'on' && p.label && p.steps <= 64).slice(0, 14)) { const el = $('div', 'sl', '', `<span>${esc(p.label)}</span><em></em><i></i>`), [, val, bar] = el.children; el.title = helpFor(inst.type, id) ?? ''; box.append(el); hold(el, p, { way: 190, across: true, subs: focusSubs, show: n => { const z = p.min < 0 && p.max > 0 && !p.options ? (0 - p.min) / (p.max - p.min) : 0; val.textContent = p.format(); bar.style.transform = `translateX(${z * 100}%) scaleX(${n - z})`; } }); }
      act('‹ BACK', back); if (inst.p.on) { const b = act('', () => inst.p.on.set(inst.p.on.value ? 0 : 1, 'ui'), '', 'Hear the channel with and without this effect'), draw = () => { b.textContent = inst.p.on.value ? 'SWITCH OFF' : 'SWITCH ON'; }; focusSubs.push(inst.p.on.on(() => { draw(); made = ''; })); draw(); }
      act('TAKE OUT', () => { mode = 'sound'; remove(inst.id); }, 'last');
    } else {
      pic = $('canvas', '', 'left:0;top:58px;width:476px;height:230px;touch-action:none'); focus.append(pic); cutter(pic); act('+ EFFECT', offer); const sp = $('span', '', '', 'HOLD TO HEAR'); foot.append(sp);
      for (const [t, without, tip] of [['ALONE', false, 'Only this channel, while you hold it'], ['WITHOUT', true, 'Everybody else, while you hold it: do you miss it?']]) { const b = act(t, null, 'hold', tip), go = on => { if (b.classList.contains('on') === on) return; b.classList.toggle('on', on); only(on ? { p: ch.p, without } : null); }; b.addEventListener('pointerdown', e => { if (!e.button) { b.setPointerCapture(e.pointerId); go(true); } }); for (const q of ['pointerup', 'pointercancel', 'blur']) b.addEventListener(q, () => go(false)); b.addEventListener('keydown', e => { if (e.key === 'Enter') go(true); }); b.addEventListener('keyup', () => go(false)); }
    }
  }
  function only(what) { if (studio.held === what) return; studio.held = what; studio.hush(); }
  const offer = () => { mode = 'offer'; shown(); }, edit = id => { mode = 'dials'; editing = id; shown(); };
  // an effect right before the channel, for everything that goes into it
  function add(type) {
    const ch = picked(); if (!ch) return; const ins = studio.wires.filter(w => w[1] === ch.id).map(w => w[0]); let inst;
    studio.batch(() => { inst = studio.add(type, {}); studio.wires = [...studio.wires.filter(w => w[1] !== ch.id && w[0] !== inst.id), ...ins.map(a => [a, inst.id]), [inst.id, ch.id]]; });
    edit(inst.id);
  }

  // ---------- drawing ----------
  const fits = (c, w, h) => { const q = Math.min(2.5, k * (devicePixelRatio || 1)), W = Math.round(w * q), H = Math.round(h * q); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, w, h); return g; };
  const put = (g, t, x, y, s = 18, c = WHITE, a = 'left', w = 500) => { g.font = `${w} ${s}px ${face}`; g.textAlign = a; g.fillStyle = c; g.fillText(t, x, y); };
  const short = (g, t, w, s = 18) => { g.font = `500 ${s}px ${face}`; while (s > 15 && g.measureText(t).width > w) g.font = `500 ${s -= .5}px ${face}`; if (g.measureText(t).width > w) { const n = t.match(/ \d+$|  ?\+\d+$/)?.[0] ?? ''; t = t.slice(0, t.length - n.length); while (t.length > 2 && g.measureText(t + '…' + n).width > w) t = t.slice(0, -1).trimEnd(); t += '…' + n; } return [t, s]; };
  const line = (g, x1, y1, x2, y2, c, w = 1, dash = []) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); };
  let hatch = null; const hatched = (g, c) => { hatch ??= new Map(); if (!hatch.has(c)) { const q = document.createElement('canvas'); q.width = q.height = 12; const h = q.getContext('2d'); h.strokeStyle = c; h.lineWidth = 3; for (const o of [-12, 0, 12]) { h.beginPath(); h.moveTo(o - 2, 14); h.lineTo(o + 14, -2); h.stroke(); } const p = g.createPattern(q, 'repeat'); p.setTransform(new DOMMatrix([.55, 0, 0, .55, 0, 0])); hatch.set(c, p); } return hatch.get(c); };
  const Y0 = vb[3] - 44, TOP = 30, rows = () => strips.filter(s => s.ch.p), up = v => clamp((v - LOW) / (HIGH - LOW), 0, 1.04), ico = new Map(), pictures = type => { if (!ico.has(type)) { const i = new Image(); i.src = icon(type); ico.set(type, i); } return ico.get(type); };
  const BT = 54, yB = l => Y0 - up(l) * (Y0 - BT), ST = 24, yS = l => Y0 - 20 - up(l) * (Y0 - 20 - ST), xS = p => vb[2] / 2 + p * (vb[2] / 2 - 90), balW = R => (vb[2] - 160) / Math.max(8, R.length);
  const calm = new Map(), ease = (id, v) => { const w = calm.get(id), n = w == null || v == null ? v : w + (v - w) * .22; calm.set(id, n); return n; };      // so nothing jitters
  const mark = (g, t, x, y, s = 15, c = DIM, a = 'left') => { g.font = `${s}px ${small}`; g.textAlign = a; g.fillStyle = c; g.fillText(t, x, y); };      // words on a scale, in the maker's letters
  const fade = (g, y1, y2, c, a, b) => { const q = g.createLinearGradient(0, y1, 0, y2); q.addColorStop(0, c + a); q.addColorStop(1, c + b); return q; };
  // what lies behind the pictures, drawn once: deep glass, a few stars, and for each picture something else from the same sky
  const MOTIFS = {
    balance(g, w, h) {      // the rim of a planet, seen from low above it
      const R = w * .62, cx = w * .5, cy = h + R * .8; g.strokeStyle = 'rgba(110,190,240,.085)'; g.lineWidth = 1; for (let a = -80; a <= 80; a += 10) { g.beginPath(); g.ellipse(cx, cy, Math.abs(R * Math.sin(a * Math.PI / 180)), R, 0, a < 0 ? Math.PI : 1.5 * Math.PI, a < 0 ? 1.5 * Math.PI : 2 * Math.PI); g.stroke(); }
      for (let a = 20; a < 90; a += 8) { const y = cy - R * Math.sin(a * Math.PI / 180), x = R * Math.cos(a * Math.PI / 180); g.beginPath(); g.ellipse(cx, y, x, x * .07, 0, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(130,210,255,.2)'; g.lineWidth = 1.4; g.beginPath(); g.arc(cx, cy, R, Math.PI, 2 * Math.PI); g.stroke();
    },
    crowding(g, w, h, dice) {      // a star chart: everybody has a place, some are close together
      const pts = Array.from({ length: 30 }, () => [NAMES + dice() * (w - NAMES - 30), 40 + dice() * (h - 70), dice()]), near = p => pts.filter(q => q[0] > p[0]).sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]))[0];
      for (const p of pts) { const q = near(p); if (q && p[2] > .3) line(g, ...p.slice(0, 2), ...q.slice(0, 2), 'rgba(120,200,245,.13)'); } for (const [x, y, z] of pts) { const s = 2 + z * 4; g.fillStyle = `rgba(170,225,255,${.2 + z * .25})`; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * .3 : s; g.lineTo(x + r * Math.cos(i * Math.PI / 4), y + r * Math.sin(i * Math.PI / 4)); } g.fill(); }
    },
    stage(g, w, h) {      // orbits round whoever listens, down in the middle
      const cx = w / 2, cy = h - 44; for (let i = 1; i <= 7; i++) { const a = i * w * .098, b = a * .42; g.strokeStyle = `rgba(120,200,245,${i % 2 ? .1 : .2})`; g.lineWidth = i % 2 ? 1 : 1.4; g.beginPath(); g.ellipse(cx, cy, a, b, 0, Math.PI, 2 * Math.PI); g.stroke(); const t = Math.PI * (1.12 + ((i * .37) % .76)); g.fillStyle = 'rgba(170,230,255,.5)'; g.beginPath(); g.arc(cx + a * Math.cos(t), cy + b * Math.sin(t), i % 2 ? 2 : 3, 0, 7); g.fill(); }
      const q = g.createRadialGradient(cx, cy, 4, cx, cy, 120); q.addColorStop(0, 'rgba(90,200,255,.3)'); q.addColorStop(1, 'rgba(90,200,255,0)'); g.fillStyle = q; g.fillRect(cx - 120, cy - 120, 240, 120); g.fillStyle = 'rgba(150,220,255,.35)'; g.beginPath(); g.arc(cx, cy, 13, Math.PI, 2 * Math.PI); g.fill();
    },
    focus(g, w) {      // one planet, with its ring
      const cx = w * .6, cy = 138, R = 44, ring = (a, from) => { g.beginPath(); g.ellipse(cx, cy, a, a * .24, -.38, from, from + Math.PI); g.stroke(); }; g.lineWidth = 1.2; g.strokeStyle = 'rgba(120,200,245,.13)'; for (const a of [70, 78, 92]) ring(a, Math.PI); const q = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); q.addColorStop(0, '#16324a'); q.addColorStop(1, '#060a11'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.strokeStyle = 'rgba(130,210,255,.2)'; g.stroke(); g.strokeStyle = 'rgba(120,200,245,.24)'; for (const a of [70, 78, 92]) ring(a, 0);
    },
  };
  function panes() {
    for (const [i, c] of glass.entries()) {
      const [, , w, h] = i ? fb : vb, g = fits(c, w, h), bg = g.createRadialGradient(w * .62, h * 1.25, 10, w * .5, h * .9, w * .75); bg.addColorStop(0, '#12304a'); bg.addColorStop(.45, '#0a1522'); bg.addColorStop(1, '#05080e'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      let n = 7 + i; const dice = () => (n = (n * 16807) % 2147483647) / 2147483647; for (let q = 0; q < w / 9; q++) { g.fillStyle = `rgba(190,225,255,${.08 + .3 * dice() ** 4})`; const z = .6 + dice() ** 3 * 1.3; g.fillRect(dice() * w, dice() * h, z, z); }
      MOTIFS[i ? 'focus' : kept.view](g, w, h, dice);
    }
  }
  const drawn = {
    balance(g, R) {
      const w = balW(R), lead = Math.max(...R.map(s => (listen.there(s.ch) ? listen.loud(s.ch) : null) ?? -99)); ref += (clamp(lead, -40, HIGH) - ref) * .04;      // the lines go by whoever is in front just now
      for (const [t, v] of [['IN FRONT', ref - 1], ['WITH THE', ref - 9], ['BEHIND', ref - 18]]) { const y = yB(v); if (t !== 'IN FRONT' && y > Y0 - (t === 'BEHIND' ? 1 : 22)) continue; const q = g.createLinearGradient(16, 0, vb[2] - 16, 0); q.addColorStop(0, 'rgba(120,200,245,.06)'); q.addColorStop(1, 'rgba(120,200,245,.5)'); line(g, 16, y, vb[2] - 16, y, q); g.fillStyle = LIT; g.beginPath(); g.moveTo(vb[2] - 16, y - 5); g.lineTo(vb[2] - 24, y); g.lineTo(vb[2] - 16, y + 5); g.fill(); mark(g, t, vb[2] - 30, y - (t === 'WITH THE' ? 24 : 7), 15, DIM, 'right'); if (t === 'WITH THE') mark(g, 'OTHERS', vb[2] - 30, y - 7, 15, DIM, 'right'); }
      line(g, 16, Y0 + .5, vb[2] - 16, Y0 + .5, 'rgba(120,200,245,.35)');
      R.forEach((s, i) => {
        const x = 14 + i * w, c = color(s.ch), off = !listen.there(s.ch), l = ease(s.ch.id, listen.loud(s.ch)), bw = Math.min(36, w * .36), tw = Math.min(62, w - bw - 12), past = listen.bars(s.ch), X = x + tw + 6;
        if (s.ch.id === pick) { g.fillStyle = fade(g, 6, Y0, '#9fdcff', '30', '08'); g.fillRect(x, 6, w - 4, Y0 - 6); g.fillStyle = c; g.fillRect(x, 4, w - 4, 2.5); }
        past.forEach((b, n) => { const y = yB(b), q = x + 4 + (n + 8 - past.length) * tw / 8; if (y > Y0 - 1) return; g.globalAlpha = .4 + (n + 8 - past.length) * .07; g.fillStyle = fade(g, y, Y0, c, '66', '08'); g.fillRect(q, y, tw / 8 - 2, Y0 - y); g.fillStyle = c; g.fillRect(q, y, tw / 8 - 2, 1.5); });
        const y = l == null ? Y0 : yB(l); g.globalAlpha = off ? .3 : 1; if (y < Y0 - .5) { g.fillStyle = fade(g, y, Y0, c, 'ff', '38'); g.shadowColor = c; g.shadowBlur = off ? 0 : 14; g.fillRect(X, y, bw, Y0 - y); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(X, y, 3, Y0 - y); g.fillStyle = fade(g, y, y + 14, '#ffffff', 'cc', '00'); g.fillRect(X, y, bw, 14); const m = listen.moment(s.ch); if (m > LOW) { g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 6; g.fillRect(X - 3, yB(m), bw + 6, 2); g.shadowBlur = 0; } } g.globalAlpha = 1;
        g.font = `500 18px ${face}`; const cut = s.name.replace(/ (\+?\d+)$/, '\u00a0$1').lastIndexOf(' '), two = g.measureText(s.name).width > w - 10 && cut > 0 ? [s.name.slice(0, cut), s.name.slice(cut + 1)] : [s.name];
        two.forEach((q, n) => { const [t, z] = short(g, q, w - 8); put(g, t, x + w / 2 - 2, 26 + n * 17, z, off ? '#7f95aa' : WHITE, 'center'); });
      });
    },
    crowding(g, R) {
      const x0 = NAMES, cw = (vb[2] - x0 - 12) / 8, rh = Math.min(30, (Y0 - TOP) / Math.max(1, R.length)), cov = hint.up && hint.text?.cell; ZONES.forEach((z, i) => mark(g, z, x0 + i * cw + cw / 2 - 3, 20, 16, over?.zone === i ? WHITE : DIM, 'center'));
      g.fillStyle = WHITE; g.fillRect(16, 9, 14, 11); mark(g, 'HEARD', 35, 20, 13); g.fillStyle = hatched(g, WHITE); g.fillRect(92, 9, 14, 11); mark(g, 'BURIED', 111, 20, 13);
      R.forEach((s, i) => {
        const y = TOP + i * rh, c = color(s.ch), off = !listen.there(s.ch); if (s.ch.id === pick) { const q = g.createLinearGradient(0, 0, vb[2], 0); q.addColorStop(0, 'rgba(150,215,255,.3)'); q.addColorStop(1, 'rgba(150,215,255,.05)'); g.fillStyle = q; g.fillRect(10, y, vb[2] - 20, rh - 1); }
        g.fillStyle = c; g.globalAlpha = off ? .35 : 1; g.fillRect(14, y + 3, 5, rh - 6); g.globalAlpha = 1; const [t, z] = short(g, s.name, x0 - 34, Math.min(18, rh - 1)); put(g, t, 27, y + rh / 2 + z * .34, z, off ? '#7f95aa' : WHITE);
        const own = listen.zones(s.ch), most = Math.max(...own.map((q, n) => q.db + n * 3));      // somebody far too soft still shows where it would be
        own.forEach((q, n) => {
          const x = x0 + n * cw + 3, w = cw - 9, h = rh - 5, f = Math.max(clamp((q.db + n * 3 + 68) / 40), q.db + n * 3 > most - 9 && most > -140 ? .12 : 0), lost = ease(s.ch.id + n, q.lost), W = w * (1 - lost); g.fillStyle = 'rgba(140,205,255,.05)'; g.fillRect(x, y + 2, w, h); if (f < .06 || off) return;
          g.globalAlpha = .2 + .8 * f; g.fillStyle = fade(g, y + 2, y + 2 + h, c, 'ff', 'a0'); g.fillRect(x, y + 2, W, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y + 2, W, 1.5); g.globalAlpha *= .7; g.fillStyle = hatched(g, c); g.fillRect(x + W, y + 2, w * lost, h); g.globalAlpha = 1;
        });
        const box = (n, c, d) => { g.strokeStyle = c; g.lineWidth = 2; g.setLineDash(d); g.strokeRect(x0 + n * cw, y + .5, cw - 3, rh - 1); g.setLineDash([]); };
        if (over?.ch === s.ch && over.zone != null) box(over.zone, '#fff', []); if (kept.hints && cov) { g.globalAlpha = hint.up; if (cov.ch === s.ch) box(cov.zone, '#fff', []); if (cov.by === s.ch) box(cov.zone, '#ffffffbb', [5, 5]); g.globalAlpha = 1; }
      });
    },
    stage(g, R) {
      const mid = vb[2] / 2; for (const p of [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1]) { const q = g.createLinearGradient(0, 14, 0, Y0), a = p ? (p * 2 % 1 ? .06 : .15) : .4; q.addColorStop(0, 'rgba(120,200,245,0)'); q.addColorStop(1, `rgba(120,200,245,${a})`); line(g, xS(p * .9), 14, xS(p), Y0, q); }
      line(g, 16, Y0 + .5, vb[2] - 16, Y0 + .5, 'rgba(120,200,245,.35)');
      const tri = (x, y, w, h) => { g.fillStyle = LIT; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y - h); g.lineTo(x + w, y + h); g.fill(); }; tri(18, Y0 - 14, 9, 6); mark(g, 'LEFT', 34, Y0 - 8, 16); tri(vb[2] - 18, Y0 - 14, -9, 6); mark(g, 'RIGHT', vb[2] - 34, Y0 - 8, 16, DIM, 'right'); g.fillStyle = LIT; g.beginPath(); g.moveTo(23, 14); g.lineTo(29, 24); g.lineTo(17, 24); g.fill(); mark(g, 'LOUDER', 36, 25, 16);
      // who can't be heard waits along the floor, side by side; the others stand where they are
      const hush = R.filter(s => !listen.there(s.ch)), gap = Math.min(150, (vb[2] - 260) / Math.max(1, hush.length)), xs = R.filter(s => !hush.includes(s)).map(s => xS(s.ch.p.pan.value)), row = d => hush.map((_, i) => mid + d + (i - (hush.length - 1) / 2) * gap);
      const beside = [0, -1, 1, -2, 2, -3, 3].map(d => d * 60).map(d => [row(d).filter(x => x < 130 || x > vb[2] - 130 || xs.some(a => Math.abs(a - x) < 95)).length, d]).sort((a, b) => a[0] - b[0])[0][1]; let all = R.map(s => { const off = hush.includes(s), l = listen.loud(s.ch), mine = drag?.ch === s.ch, x = off && !mine ? row(beside)[hush.indexOf(s)] : xS(s.ch.p.pan.value), y = off && !mine ? Y0 - 30 : yS(l ?? LOW); if (mine) { calm.set('x' + s.ch.id, x); calm.set('s' + s.ch.id, y); } return { s, x: ease('x' + s.ch.id, x), y: ease('s' + s.ch.id, y), l, c: color(s.ch), off }; }); spots = all; const size = q => (q.off ? .62 : 1);
      for (const q of all) { if (q.off) continue; const send = q.s.ch.p.send.value, r = 28 + send * 52, m = studio.running ? clamp((listen.moment(q.s.ch) - LOW) / (HIGH - LOW)) : 0, h = g.createRadialGradient(q.x, q.y, 16, q.x, q.y, r * 1.5); h.addColorStop(0, q.c); h.addColorStop(1, q.c + '00'); g.globalAlpha = .14 + send * .5 + m * .2; g.fillStyle = h; g.fillRect(q.x - r * 1.5, q.y - r * 1.5, r * 3, r * 3); g.globalAlpha = .25 + m * .5; g.strokeStyle = q.c; g.lineWidth = 1.5; g.beginPath(); g.arc(q.x, q.y, 27 + m * 9, 0, 7); g.stroke(); g.globalAlpha = .3; line(g, q.x, q.y + 24, q.x, Y0, q.c, 1, [1, 5]); g.globalAlpha = 1; }
      const taken = []; g.font = `500 18px ${face}`;
      for (const q of [...all].sort((a, b) => a.y - b.y)) {
        const z = size(q); g.globalAlpha = q.off ? .4 : 1; const b = g.createLinearGradient(q.x, q.y - 23 * z, q.x, q.y + 23 * z); b.addColorStop(0, '#fff'); b.addColorStop(.35, q.c); b.addColorStop(1, q.c); g.fillStyle = b; g.beginPath(); g.arc(q.x, q.y, 23 * z, 0, 7); g.fill(); const i = q.s.ch && fed1(q.s); if (i?.complete && i.naturalWidth) { g.save(); g.beginPath(); g.arc(q.x, q.y, 20 * z, 0, 7); g.clip(); g.drawImage(i, q.x - 21 * z, q.y - 21 * z, 42 * z, 42 * z); g.restore(); }
        if (q.s.ch.id === pick) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(q.x, q.y, 29 * z, 0, 7); g.stroke(); } g.globalAlpha = 1;
      }
      for (const q of all.filter(q => q.off && Math.abs(q.y - Y0 + 30) < 6)) { const [t, z] = short(g, q.s.name, gap - 8, 16); put(g, t, q.x, Y0 - 1, z, '#8ea5bb', 'center'); }
      // names: beside, or a little further up or down with a line, wherever nothing else is
      for (const q of all.filter(q => !q.off).sort((a, b) => a.y - b.y)) {
        g.font = `500 18px ${face}`; const w = g.measureText(q.s.name).width, side = Math.sign(q.s.ch.p.pan.value) || (taken.length % 2 ? -1 : 1), spotsFor = [0, -22, 22, -44, 44, -66, 66, -88, 88].flatMap(d => [side, -side].map(h => [h > 0 ? q.x + 36 + Math.abs(d) / 3 : q.x - 36 - Math.abs(d) / 3 - w, q.y - 11 + d, d, h]));
        const clash = ([x, y]) => (x < 8 || x + w > vb[2] - 8 || y < 2 || y > Y0 - 66 && hush.length || y > Y0 - 22 ? 9 : 0) + taken.filter(t => x < t[0] + t[2] + 8 && t[0] < x + w + 8 && Math.abs(y - t[1]) < 21).length * 5 + all.filter(o => o !== q && !o.off && x < o.x + 25 && o.x - 25 < x + w && y < o.y + 23 && o.y - 23 < y + 22).length * 4;
        const at = spotsFor.map((p, i) => [clash(p) + i * .1, p]).sort((a, b) => a[0] - b[0])[0][1]; taken.push([at[0], at[1], w]); if (at[2]) line(g, q.x + at[3] * 24, q.y, at[3] > 0 ? at[0] - 4 : at[0] + w + 4, at[1] + 11, q.c, 1.5); put(g, q.s.name, at[0], at[1] + 17, 18, WHITE);
      }
    },
  };
  const fed1 = s => { s.type ??= fed(s.ch).src[0]?.type; return s.type && pictures(s.type); };
  let ref = -24, spots = [], over = null, drag = null, lively = null;
  // one channel from low to high: lit from below, its line in white heat; the others are a dark ridge behind it; what sounds this moment is the fine line that dances
  const SX = b => 18 + b / (BANDS - 1) * 440;
  function spectrum() {
    const ch = picked(); if (!pic || !ch) return; const g = fits(pic, 476, 230), a = listen.spectrum(ch), yb = 196, yt = 16, Y = (p, b) => yb - clamp((db(p) + b * .28 + 72) / 52) * (yb - yt), c = color(ch), there = listen.there(ch);
    const soft = s => s.map((_, i) => { let q = 0, w = 0; for (let j = -2; j <= 2; j++) if (s[i + j] != null) { const z = 3 - Math.abs(j); q += z * s[i + j]; w += z; } return q / w; }), path = y => { g.beginPath(); g.moveTo(SX(0), y[0]); for (let b = 1; b < BANDS - 1; b++) g.quadraticCurveTo(SX(b), y[b], (SX(b) + SX(b + 1)) / 2, (y[b] + y[b + 1]) / 2); g.lineTo(SX(BANDS - 1), y[BANDS - 1]); }, shut = () => { g.lineTo(SX(BANDS - 1), yb); g.lineTo(SX(0), yb); };
    for (const [hz, t] of [[50, ''], [100, '100'], [200, ''], [500, '500'], [1000, '1K'], [2000, ''], [5000, '5K'], [10000, ''], [20000, '']]) { const x = SX(clamp(bandOf(hz), 0, BANDS - 1)); line(g, x, yt, x, yb, `rgba(120,200,245,${t ? .2 : .09})`); if (t) mark(g, t, x, yb + 20, 14, '#8ea5bb', 'center'); } for (const y of [.25, .5, .75]) line(g, 18, yb - y * (yb - yt), 458, yb - y * (yb - yt), 'rgba(120,200,245,.09)');
    if (a) {
      const o = soft(listen.others(ch)).map(Y), y = soft(a).map(Y); path(o); shut(); g.fillStyle = fade(g, yt, yb, '#a9c6e0', '4a', '16'); g.fill(); path(o); g.strokeStyle = 'rgba(190,215,238,.75)'; g.lineWidth = 1.5; g.stroke();
      g.globalAlpha = there ? 1 : .35; path(y); shut(); g.fillStyle = fade(g, Math.min(...y), yb, c, 'd8', '1c'); g.fill(); path(y); g.strokeStyle = c; g.lineWidth = 3; g.shadowColor = c; g.shadowBlur = 12; g.stroke(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1;
      const f = listen.fresh(ch); if (f) { const n = soft(f).map(Y); if (lively?.ch !== ch) lively = { ch, y: n }; lively.y = lively.y.map((v, i) => Math.min(yb, n[i] < v ? v + (n[i] - v) * .5 : v + (n[i] - v) * .12)); path(lively.y); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.stroke(); }
    }
    const cut = ch.p.cut.base, x = SX(clamp(bandOf(cut), 0, BANDS)); if (cut > 20.5) { g.fillStyle = 'rgba(4,7,12,.78)'; g.fillRect(SX(0), yt - 10, x - SX(0), yb - yt + 9); line(g, x, yt - 10, x, yb, '#fff', 2); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 7, yb); g.lineTo(x + 7, yb); g.lineTo(x, yb - 10); g.fill(); put(g, `LOW CUT ${ch.p.cut.format()}`, x > 300 ? x - 8 : x + 8, yt + 6, 18, WHITE, x > 300 ? 'right' : 'left'); }
    line(g, 18, yb, 458, yb, 'rgba(120,200,245,.6)'); mark(g, 'LOW', 18, yb + 20, 15); mark(g, 'HIGH', 458, yb + 20, 15, DIM, 'right'); g.fillStyle = '#a9c6e0'; g.globalAlpha = .6; g.fillRect(cut > 20.5 && x > 300 ? 24 : 364, yt - 4, 13, 11); g.globalAlpha = 1; mark(g, 'OTHERS', cut > 20.5 && x > 300 ? 42 : 382, yt + 7, 14);
  }
  // the edge of the dark part is LOW CUT: drag from the left, or anywhere
  function cutter(c) {
    let on = false; const ch = picked(), p = ch.p.cut, go = e => { const b = (px(e)[0] - fb[0] - 18) / 440 * (BANDS - 1); p.set(b < .8 ? 20 : 27.5 * 2 ** (b / 6), 'ui'); }; c.style.cursor = 'ew-resize'; c.title = 'Drag to the right: LOW CUT takes away everything below';
    c.addEventListener('pointerdown', e => { if (e.button) return; on = true; c.setPointerCapture(e.pointerId); go(e); }); c.addEventListener('pointermove', e => { if (on) go(e); }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { on = false; }); c.addEventListener('dblclick', () => p.reset());
  }
  const vu = new Float32Array(1024); let hot = 0, full = 0;
  function meters(now) {
    const g = fits(lamps, L.size[0] - S.x - 20, MH), bar = (x, w, f, c, top = 0, N = 44, h = MH - 6) => { g.save(); g.translate(0, top); for (let i = 0; i < N; i++) { g.fillStyle = i < f * N ? (i > N - 4 ? '#ff4f7b' : c) : '#ffffff14'; g.fillRect(x, 3 + h - (i + 1) * h / N + 1, w, h / N - 2); } g.restore(); };
    for (const [i, s] of strips.entries()) if (s.ch.p) { bar(i * S.w + S.meter[0] + 1.5, S.meter[2] - 3, clamp((listen.moment(s.ch) + 52) / 46), color(s.ch), S.meter[1] - MY, 24, S.meter[3] - 6); const off = studio.hushed(s.ch.p); if (s.off !== off) { s.off = off; s.el.classList.toggle('mute', off); } }
    const rms = (a, peak) => { if (!studio.running || !a) return 0; a.getFloatTimeDomainData(vu.length === a.fftSize ? vu : (peak = false, vu)); let q = 0, n = Math.min(vu.length, a.fftSize); for (let i = 0; i < n; i++) { q += vu[i] ** 2; if (peak && Math.abs(vu[i]) > .985) hot = now; } return clamp((10 * Math.log10(q / n + 1e-9) + 48) / 42); };
    const b = L.busses.space[1], m = L.busses.volume[1]; bar(b[0] - S.x + 1.5, b[2] - 3, rms(studio.space?.dev?.meter) * studio.master.p.bus.value ** 2, LIT); full += ((studio.running ? rms(studio.meters?.[0]) : 0) - full) * .2; for (const i of [0, 1]) bar(m[0] - S.x + 1.5 + i * (m[2] / 2), m[2] / 2 - 3, rms(studio.meters?.[i], true), LIT);
  }

  // ---------- hints: what stands out, and something to try. Never whether it's good ----------
  const hint = { text: null, at: 0, up: 0, rest: 0, gone: 0 }, said = new Map();      // what is said now, since when, how much of it is in sight, when the next may come · what has been said, and when
  const middle = ch => { let a = 0, s = 0; listen.zones(ch).forEach((q, z) => { const p = 10 ** ((q.db + z * 3) / 10); a += p * z; s += p; }); return s ? a / s : 4; };
  function think(now) {
    const R = rows().filter(s => listen.there(s.ch)), by = [...R].sort((a, b) => listen.loud(b.ch) - listen.loud(a.ch)), l = s => listen.loud(s.ch), at = ch => rows().find(s => s.ch === ch)?.name; let cell = null;
    if (studio.channels.length && studio.channels.every(c => !c.p.level.base)) return { id: 'silent', a: 'All faders are down.', b: 'Bring up the one this song is about, then the others around it.' };
    if (!R.length) return { id: 'none', a: studio.running ? 'Listening…' : 'Nothing heard yet.', b: studio.running ? '' : 'Press START: the desk measures while it plays.' };
    if (kept.view !== 'stage' && by.length > 1 && l(by[0]) - l(by.at(-1)) > 30 && listen.of(by.at(-1).ch).heard > 5) return { id: 'gone' + by.at(-1).ch.id, a: `${by.at(-1).name} is playing, but far too soft to be heard.`, b: 'Bring its fader up, or all the way down.' };
    if (kept.view === 'balance') {
      if (now - hot < 4000 && hot) return { id: 'hot', a: 'The mix is hitting the ceiling.', b: 'Try ALL DOWN A LITTLE, once or twice.' };
      if (R.length < 2) return { id: 'one', a: `${R[0].name} is alone.`, b: '' }; const q = by.at(-1), top = by[0];
      if (l(top) - l(q) > 12) return { id: 'low' + q.ch.id, a: `${q.name} is the quietest: ${Math.round(l(top) - l(q))} dB under ${top.name}.`, b: 'Try its fader, or leave it if it should stay far away.' };
      if (l(top) - l(by[1]) > 5) return { id: 'top' + top.ch.id, a: `${top.name} stands ${Math.round(l(top) - l(by[1]))} dB above everybody else.`, b: 'Is it the one the song is about?' };
      return { id: 'close', a: `Everybody is within ${Math.max(1, Math.round(l(top) - l(q)))} dB.`, b: 'Try turning one down until you miss it, then a little back up.' };
    }
    if (kept.view === 'stage') {
      const pan = s => s.ch.p.pan.base; if (R.length > 2 && R.every(s => Math.abs(pan(s)) < .06)) return { id: 'mid', a: `All ${R.length} stand in the middle.`, b: 'Try moving two that sound alike to different sides.' };
      const low = R.find(s => Math.abs(pan(s)) > .4 && middle(s.ch) < 1.6); if (low) return { id: 'lo' + low.ch.id, a: `${low.name} is low and far to one side.`, b: 'Low sounds usually carry better from the middle.' };
      const p = R.map(s => 10 ** (l(s) / 10)), lean = R.reduce((a, s, i) => a + pan(s) * p[i], 0) / p.reduce((a, b) => a + b, 0); if (Math.abs(lean) > .3) return { id: 'lean', a: `More is going on at the ${lean < 0 ? 'left' : 'right'}.`, b: 'Try something of the same weight on the other side.' };
      return { id: 'wide', a: Math.max(...R.map(s => Math.abs(pan(s)))) > .5 ? 'They use the whole width.' : 'They stand close together.', b: 'Try OTHER EARS, MONO: is everybody still there?' };
    }
    if (R.length < 2) return { id: 'one', a: `${R[0].name} is alone.`, b: '' }; let worst = null;
    for (const s of R) { const z = listen.zones(s.ch), most = Math.max(...z.map((q, i) => q.db + i * 3)); z.forEach((q, i) => { const main = q.db + i * 3 - most; if (main > -9 && q.db > -75 && q.lost > .45 && (!worst || q.lost + main / 30 > worst.v)) worst = { v: q.lost + main / 30, s, z: i, lost: q.lost }; }); }
    if (!worst) return { id: 'clear', a: 'Everybody can be made out.', b: 'Try OTHER EARS, PHONE: who is missing there?' };
    const under = R.filter(s => s !== worst.s).sort((a, b) => listen.zones(b.ch)[worst.z].db - listen.zones(a.ch)[worst.z].db)[0]; if (!under) return { id: 'clear', a: 'Everybody can be made out.', b: '' }; cell = { ch: worst.s.ch, zone: worst.z, by: under.ch };
    const higher = worst.z < 4 && middle(under.ch) > worst.z + 1, near = Math.abs(worst.s.ch.p.pan.base - under.ch.p.pan.base) < .3;
    return { id: `c${worst.s.ch.id}`, cell, a: `In the ${ZONES[worst.z]}, ${worst.s.name} is ${worst.lost > .75 ? 'mostly' : 'half'} buried, most of all under ${at(under.ch)}.`, b: higher ? `Try LOW CUT on ${at(under.ch)}.` : near && worst.z > 2 ? 'Try moving them apart on the STAGE.' : 'Hold the square to hear just that.' };
  }
  // Each is said once, for some seconds, and then it's quiet for a while: nobody can listen with somebody talking. What was done about it, or is no longer so, goes at once.
  // The same one may come again after some minutes. Only an empty desk (SAYS) keeps saying what it needs
  const SAYS = ['silent', 'none'], STAY = 11000, REST = 14000, AGAIN = 300000; let thought = 0, was = 0;
  function hints(g, now) {
    const dt = Math.min(100, now - was); was = now;
    if (kept.hints && now - thought > 600) {
      thought = now; const t = think(now), h = hint.text, always = SAYS.includes(t.id);
      if (h && !hint.out) { hint.gone = t.id === h.id ? 0 : hint.gone + 1; if (hint.gone > 1 || (!SAYS.includes(h.id) && now - hint.at > STAY)) { hint.out = true; hint.rest = now + (SAYS.includes(h.id) ? 1500 : REST); } else if (SAYS.includes(h.id) && t.id === h.id) hint.text = t; }
      else if (!h && (t.b || t.id === 'none') && (always || now > hint.rest) && (always || !(now - said.get(t.id) < AGAIN))) { Object.assign(hint, { text: t, at: now, out: false, gone: 0 }); said.set(t.id, now); }
    }
    hint.up = still.matches ? +(!!hint.text && !hint.out) : clamp(hint.up + (hint.text && !hint.out ? dt / 450 : -dt / 700)); if (!hint.up && hint.out) { hint.text = null; hint.out = false; }
    if (!hint.text || !kept.hints) return; const wide = vb[2] - 64; let z = 20, a, b; const A = hint.text.a.toUpperCase(), B = hint.text.b.toUpperCase(); g.letterSpacing = '.5px';
    do { g.font = `500 ${z}px ${face}`; a = g.measureText(A).width; b = g.measureText(B).width; } while (a + b + 16 > wide && (z -= .5) > 15);
    g.globalAlpha = hint.up; const y = vb[3] - 16; g.fillStyle = LIT; g.shadowColor = LIT; g.shadowBlur = 8; g.beginPath(); g.moveTo(18, y - 13); g.lineTo(28, y - 6.5); g.lineTo(18, y); g.fill(); g.shadowBlur = 0; put(g, A, 38, y, z); put(g, B, 54 + a, y, z, LIT); g.globalAlpha = 1; g.letterSpacing = '0px';
  }

  // ---------- the large screen under the mouse ----------
  const where = e => { const [x, y] = px(e), X = x - vb[0], Y = y - vb[1], R = rows(); if (kept.view === 'balance') { const w = balW(R), s = R[Math.floor((X - 14) / w)]; return s && Y < Y0 + 6 ? { ch: s.ch } : null; }
    if (kept.view === 'crowding') { const rh = Math.min(30, (Y0 - TOP) / Math.max(1, R.length)), s = R[Math.floor((Y - TOP) / rh)], z = Math.floor((X - NAMES) / ((vb[2] - NAMES - 12) / 8)); return s && Y > TOP && Y < Y0 + 4 ? { ch: s.ch, zone: z >= 0 && z < 8 ? z : null } : null; }
    const q = spots.map(o => [Math.hypot(o.x - X, o.y - Y), o]).sort((a, b) => a[0] - b[0])[0]; return q && q[0] < 30 ? { ch: q[1].s.ch } : null; };
  view.addEventListener('pointerdown', e => {
    if (e.button) return; const w = where(e); if (!w) return; choose(w.ch); view.setPointerCapture(e.pointerId); const [x, y] = px(e);
    if (kept.view === 'crowding') { if (w.zone != null) { ears.spot(w.ch, EDGES[w.zone], EDGES[w.zone + 1]); drag = { ch: w.ch, zone: w.zone }; } return; }
    if (e.ctrlKey || e.metaKey) { w.ch.p.level.reset(); return; } drag = { ch: w.ch, x, y, l: w.ch.p.level.base, pan: w.ch.p.pan.base };
  });
  view.addEventListener('pointermove', e => {
    if (!drag) { over = where(e); return; } if (kept.view === 'crowding') return; const [x, y] = px(e), fine = e.shiftKey ? .1 : 1, p = drag.ch.p, per = (HIGH - LOW) / (kept.view === 'balance' ? Y0 - BT : Y0 - 20 - ST);
    drag.to = clamp((drag.to ?? dB(Math.max(.03, drag.l))) + (drag.y - y) * per * fine, -61, dB(1.25)); level(drag.ch, drag.to < -60 ? 0 : 10 ** (drag.to / 40));
    if (kept.view === 'stage') { drag.pan = clamp(drag.pan + (x - drag.x) / (vb[2] / 2 - 90) * fine, -1, 1); p.pan.set(Math.abs(drag.pan) < .025 && !e.shiftKey ? 0 : drag.pan, 'ui'); }
    drag.x = x; drag.y = y; told(p.level, x, y - 34, true); if (kept.view === 'stage') tag.textContent += `  ·  ${p.pan.format()}`;
  });
  const drop = () => { if (!drag) return; if (drag.zone != null) ears.spot(null); else quiet(); drag = null; };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(t, drop); view.addEventListener('pointerleave', () => { over = null; });
  view.addEventListener('dblclick', e => { const w = where(e); if (w && kept.view === 'stage') w.ch.p.pan.reset(); });
  view.addEventListener('wheel', e => { e.preventDefault(); const w = where(e); if (!w || kept.view === 'crowding') return; const p = kept.view === 'stage' ? w.ch.p.send : w.ch.p.level, [x, y] = px(e), n = p.norm + ((e.deltaY || e.deltaX) < 0 ? 1 : -1) * (e.shiftKey ? .004 : .03); change(w.ch, p, n); told(p, x, y - 34); if (kept.view === 'stage') tag.textContent = `REVERB ${p.format()}`; }, { passive: false });

  // ---------- the desk as a whole ----------
  let odd = 0;
  function frame(now) {
    if (!open) return; raf(frame); listen.tick(now); if (odd++ % 2) { meters(now); if (pic) spectrum(now); return; }      // pictures 30 times a second, the slab's light in between
    const g = fits(view, vb[2], vb[3]), R = rows(); if (R.length) drawn[kept.view](g, R, now); hints(g, now); const on = studio.running; if (keys.start.now !== on) { keys.start.now = on; keys.start.innerHTML = `${on ? SIGNS.stop : SIGNS.start}<span>${on ? 'STOP' : 'START'}</span>`; light(keys.start, on); }
    shine.draw(now, { lamp: place(), level: full, at: on && studio.ac ? Math.floor(studio.position(studio.ac.currentTime) / 16) : null, mouse, still: still.matches, glow: spill() });
  }
  const size = () => { if (!open) return; k = Math.min((innerWidth - 24) / 1890, (innerHeight - 20) / 960, 1.6); slab.style.transform = `scale(${k})`; shine.size(k); panes(); };
  // what the screens throw on the desk: their own blue, and the colour of the channel one looks at, as loud as it is
  const spill = () => { const ch = picked(), m = ch && on0() ? clamp((listen.moment(ch) + 50) / 40) * .5 : 0, c = ch ? color(ch) : '#000000'; return [.16, .34, .5].map((v, i) => v + parseInt(c.slice(1 + i * 2, 3 + i * 2), 16) / 255 * m); }, on0 = () => studio.running;
  let mouse = null; root.addEventListener('pointermove', e => { mouse = px(e); }); root.addEventListener('pointerleave', () => { mouse = null; });
  const onKey = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === 'Escape') { stop(); if (mode !== 'sound') { mode = 'sound'; shown(); } else close(); }
    else if (e.code === 'Space') { stop(); if (!e.repeat) power(!studio.running); }
    else if (['Delete', 'Backspace', 'KeyB', 'KeyC'].includes(e.code) || e.key === '/' || (e.key === 'Tab' && !root.contains(document.activeElement) && (keys.balance.focus(), true))) stop();
  };
  const redo = () => { if (open && made !== shape()) build(); else if (open) lamp(); };
  studio.addEventListener('change', redo); studio.addEventListener('links', redo);
  async function start() {
    if (open) return; open = true; rest(true); root.hidden = false; size(); build(); addEventListener('keydown', onKey, true); addEventListener('resize', size); await Promise.all([document.fonts.load(`500 18px ${face}`), document.fonts.load('15px "vantis label"')]).catch(() => {}); panes(); raf(frame);
  }
  function close() {
    if (!open) return; open = false; drop(); only(null); ears.clear(); even.textContent = ''; listen.stop(); calm.clear(); for (const u of [...unsubs.splice(0), ...focusSubs.splice(0)]) u(); mode = 'sound'; joining = false; joined.clear();
    removeEventListener('keydown', onKey, true); removeEventListener('resize', size); root.hidden = true; tag.hidden = true; rest(false);
  }
  return { open: start, close, get on() { return open; }, listen, ears, think: () => think(performance.now()), look };
}
