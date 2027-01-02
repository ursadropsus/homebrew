// THE MIXING DESK (the key on the mixer): the same channels as in the mixer, over the whole window, sixteen side by side, with a large screen that shows
// what one hears: BALANCE (how loud everybody is), CROWDING (who covers whom, and where), STAGE (louder is higher up, left is left, the glow is reverb).
// All settings are the mixer's own, so cables, saves and undo need nothing extra; only LOW CUT and the reverb's level are found just here.
// The slab is rendered (devices/bodies/mixdesk), what it knows about the sound is in listen.js. Loaded when it's first opened.
import { raf } from '../../kit/frames.js';
import { helpFor } from '../../devices/help.js';
import { print } from '../../devices/bodies/body.js';
import { createListen, createEars, ZONES, EDGES, BANDS, bandOf, db } from './listen.js';
import { isSource, isEffect, splitId } from './studio.js';

const here = f => new URL(`../../devices/bodies/mixdesk/${f}`, import.meta.url).href, text = await (await fetch(here('layout.json'))).text(), L = JSON.parse(text), S = L.strip, F = L.fader;
const COLORS = ['#ffb347', '#8f8cff', '#4fd6b0', '#ff6f91', '#5cc8ff', '#ffe066', '#c79bff', '#ff8f5a', '#7fe08a', '#ff9bd2', '#6fe3ff', '#c8e05a', '#ffb59a', '#7fa8ff', '#e0a95f', '#a8f0c8'];
const WHITE = '#f4f9ff', DIM = '#a9bacb', LIT = '#5fe0ff', LOW = -50, HIGH = -14, NAMES = 172;
const VIEWS = ['balance', 'crowding', 'stage'], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), dB = v => 40 * Math.log10(v), face = '"Barlow Semi Condensed", sans-serif';
const TIPS = { balance: 'How loud everybody is, and was in the last bars. Drag a bar up or down', crowding: 'Who can be made out, from the lowest sounds to the highest. Hatched is covered by others. Hold a square to hear just that', stage: 'Louder is higher up, left is left. Drag to move, the mouse wheel is reverb',
  hints: 'A line under the picture: what stands out, and something to try', down: 'Every channel a little quieter, so nothing changes between them and there is room again', silence: 'Puts all faders down, in a mix of its own, so you can build it up again one by one', together: 'While it\'s lit, click the names of channels: their faders move as one',
  quiet: 'Listen very quietly: whoever is still there is in front. Only what you hear, never a recording', mono: 'Both sides as one, as on many small speakers. Only what you hear, never a recording', phone: 'Roughly what a phone\'s speaker leaves of it. Only what you hear, never a recording', start: 'Start and stop (space)', close: 'Back to the rack (esc)' };

// deps: nameOf(inst), power(on), rest(on), key = where it remembers the picture chosen, effects() = [{ type, name, brief }] the player has, remove(id)
export function createMixdesk({ studio, nameOf, power, rest, key, effects, remove }) {
  const listen = createListen(studio), ears = createEars(studio), $ = (tag, cls, css = '', html = '') => { const e = document.createElement(tag); e.className = cls; e.style.cssText = css; e.innerHTML = html; return e; };
  let kept = { view: 'balance', hints: true }; try { kept = { ...kept, ...JSON.parse(localStorage.getItem(key)) }; } catch {} if (!VIEWS.includes(kept.view)) kept.view = 'balance';
  const keep = () => { try { localStorage.setItem(key, JSON.stringify(kept)); } catch {} };
  const root = $('section', 'mixdesk'), slab = $('div', 'slab'), M = L.margin, v = print(text); root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'mixing desk'); root.append(slab); document.body.append(root);
  slab.append(Object.assign($('img', '', `left:${-M.left}px;top:${-M.top}px;width:${L.size[0] + M.left + M.right}px;height:${L.size[1] + M.top + M.bottom}px`), { src: `${here('body-1.webp')}?v=${v}`, alt: '', draggable: false }));
  let open = false, k = 1, pick = null, bank = 0, mode = 'sound', editing = null, strips = [], joining = false, unsubs = [], focusSubs = [], lifted = null; const joined = new Set();
  const px = e => { const r = slab.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };

  // ---------- what one can take hold of ----------
  const tag = $('div', 'tag'); tag.hidden = true; let tagOff = 0;
  const words = p => (/\.level$/.test(p.id) ? (p.base > 0 ? `${p.format()}  ·  ${dB(p.base).toFixed(1)} dB` : 'silent') : p.format());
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
    const el = $('div', 'kn', `left:${x}px;top:${y}px`, `<img src="${here(hue ? 'cap-hue.webp' : 'cap-dark.webp')}" alt="" draggable="false"><i></i>`), line = el.lastChild; into.append(el); el.title = tip;
    hold(el, p, { ch, way: 180, at: [abs + x, y + (into === slab ? 0 : 476) - 20], show: n => { line.style.transform = `rotate(${-135 + 270 * n}deg)`; } });
  }
  function fader(into, p, x, ch, abs, tell, tip) {
    const top = F.low - F.travel - 17 - (into === slab ? 0 : 476), el = $('div', 'fd', `left:${x}px;top:${top}px`, `<b><img src="${here('cap-fader.webp')}" alt="" draggable="false"></b>`), cap = el.firstChild; into.append(el); el.title = tip;
    hold(el, p, { ch, way: F.travel, tell, at: [abs + x, F.low - F.travel - 26], show: n => { cap.style.transform = `translateY(${F.travel * (1 - n)}px)`; } });
  }
  function button(into, label, x, y, w, h, tip, go, cls = '') {
    const b = $('button', `mk ${cls}`, `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px`, `<span>${label}</span>`); b.title = tip; b.tabIndex = 0; b.addEventListener('click', e => { if (e.detail) b.blur(); go(e); }); into.append(b); return b;
  }
  const light = (b, on) => { if (b.lit === on) return; b.lit = on; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
  const say = (t, x, y, how = 'c') => { const e = $('div', `say ${how}`, `left:${x}px;top:${y}px`, t); slab.append(e); return e; };

  // ---------- what never changes ----------
  for (const [t, y] of [['LOW CUT', S.knobs.cut], ['REVERB', S.knobs.send], ['PAN', S.knobs.pan], ['MUTE', 716], ['SOLO', 750], ['LEVEL', 830]]) say(t, 100, y, 'r');
  say('MIXES', 1712, 491); say('OTHER EARS', 1712, 570); const even = say('', 1712, 546); even.classList.add('even');
  const sheet = (box, cls) => { const c = $('canvas', cls, `left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px`); slab.append(c); return c; };
  const vb = L.screens.view, fb = L.screens.focus, view = sheet(vb, 'view'), lamps = sheet([S.x, S.meter[1], L.size[0] - S.x - 20, S.meter[3]], 'lamps'); lamps.style.pointerEvents = 'none';
  const focus = $('div', 'focus'); slab.append(focus);
  const acts = {
    balance: () => look('balance'), crowding: () => look('crowding'), stage: () => look('stage'), hints: () => { kept.hints = !kept.hints; keep(); lamp(); },
    down: () => { for (const c of studio.channels) c.p.level.set(c.p.level.base * 10 ** (-1.5 / 40), 'ui'); },
    silence: () => { const now = studio.mixes ?? { at: 0, kept: [] }, n = [0, 1, 2, 3].find(i => i !== now.at && !now.kept[i]); if (n != null) toMix(n); for (const c of studio.channels) c.p.level.set(0, 'ui'); look('balance'); },
    together: () => { joining = !joining; if (joining && pick) joined.add(pick); if (!joining) joined.clear(); lamp(); },
    start: () => power(!studio.running), close: () => close(), quiet: () => ear('quiet'), mono: () => ear('mono'), phone: () => ear('phone'),
  };
  const keys = {};
  for (const [id, label, x, y, w] of L.keys) { const n = 'ABCD'.indexOf(id.slice(3)); const mix = id.startsWith('mix'); keys[id] = button(slab, label, x, y, w, 30, mix ? `Mix ${label}. One that isn't there yet begins as a copy of what you hear. While you go back and forth they are equally loud, so the louder one doesn't win just for that` : TIPS[id], mix ? () => toMix(n) : acts[id]); }
  const banks = button(slab, '', 64, 510, 72, 30, 'The next sixteen channels', () => { bank = (bank + 1) % Math.ceil(studio.channels.length / S.n); build(); });
  const [bx, mx] = [L.busses.space[0], L.busses.volume[0]]; say('REVERB', bx + 12, 656); say('MASTER', mx + 20, 656);
  const fixed = []; { const was = unsubs; unsubs = fixed; fader(slab, studio.master.p.bus, bx, null, 0, 'reverb', helpFor('master', 'bus')); fader(slab, studio.master.p.volume, mx, null, 0, 'master', helpFor('master', 'volume')); unsubs = was; }
  slab.append(tag);
  function look(w) { kept.view = w; keep(); hint.at = 0; lamp(); }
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
    for (const u of unsubs.splice(0)) u(); for (const s of strips) s.el.remove(); strips = [];
    if (!studio.channels.some(c => c.id === pick)) pick = studio.channels[0]?.id ?? null;
    for (const id of joined) if (!studio.channels.some(c => c.id === id)) joined.delete(id);
    studio.channels.slice(bank * S.n, bank * S.n + S.n).forEach((ch, i) => {
      const x = S.x + i * S.w, f = fed(ch), el = $('div', 'mstrip', `left:${x}px;--c:${color(ch)};background-size:${L.size[0] + M.left + M.right}px auto;background-position:${-x - M.left}px ${-476 - M.top}px;background-image:url("${here('body-0.webp')}?v=${v}")`);
      el.setAttribute('role', 'group'); el.setAttribute('aria-label', f.name);
      const room = f.fx.length > 1 ? f.fx.slice(0, 1) : f.fx, more = f.fx.length - room.length;
      const win = $('div', 'win', '', `<div class="nm${f.name.length > 10 ? ' long' : ''}">${esc(f.name)}</div><div class="fx">${f.src[0] ? `<span class="ic"><img src="${icon(f.src[0].type)}" alt=""></span>` : ''}${room.map(q => `<button class="ic${q.p.on && !q.p.on.value ? ' off' : ''}" data-fx="${q.id}" title="${esc(nameOf(q))}: turn its knobs here"><img src="${icon(q.type)}" alt="${esc(nameOf(q))}"></button>`).join('')}${more > 0 ? `<button class="ic add" data-all title="${more} more effect${more > 1 ? 's' : ''} on this channel">+${more}</button>` : '<button class="ic add" data-add title="Put an effect on this channel" aria-label="add an effect">+</button>'}</div>`);
      win.addEventListener('click', e => { const b = e.target.closest('[data-fx]'), add = e.target.closest('[data-add]'); if (joining && !b && !add) { joined.has(ch.id) ? joined.delete(ch.id) : joined.add(ch.id); } choose(ch); if (b) edit(b.dataset.fx); else if (add) offer(); });
      el.append(win); slab.insertBefore(el, view);
      for (const q of ['cut', 'send', 'pan']) knob(el, ch.p[q], S.w / 2, S.knobs[q] - 476, q === 'send', ch, x, helpFor('channel', q));
      fader(el, ch.p.level, S.fader, ch, x, `${f.name} level`, helpFor('channel', 'level'));
      for (const [q, t] of [['mute', 'M'], ['solo', 'S']]) { const b = button(el, t, S[q][0], S[q][1] - 476, S[q][2], S[q][3], helpFor('channel', q), () => ch.p[q].set(ch.p[q].value ? 0 : 1, 'ui'), 'small'), draw = () => { light(b, !!ch.p[q].value); b.classList.toggle('hot', q === 'mute' && !!ch.p[q].value); }; b.setAttribute('aria-label', `${q} ${f.name}`); unsubs.push(ch.p[q].on(draw)); draw(); }
      strips.push({ ch, el, name: f.name });
    });
    if (!n) { const e = $('div', 'mstrip', `left:${S.x}px;width:900px;background:none`, '<div class="empty-desk" style="left:30px;top:160px;white-space:nowrap">No channels yet: put an instrument on the rack first.</div>'); slab.insertBefore(e, view); strips.push({ ch: { id: '' }, el: e, name: '' }); }
    banks.hidden = n <= S.n; banks.firstChild.textContent = `${bank * S.n + 1}–${Math.min(n, bank * S.n + S.n)}`;
    for (let i = nums.length; i < S.n; i++) { const e = say(i + 1, S.x + i * S.w + S.w / 2, 524); e.style.cssText += ';color:#5b6b7f;font-size:20px'; nums.push(e); } nums.forEach((e, i) => { e.hidden = i < strips.length; });
    shown(); lamp();
  }
  const nums = [];
  function choose(ch) { if (pick === ch.id && mode === 'sound') { lamp(); return; } const same = pick === ch.id; pick = ch.id; if (!same) mode = 'sound'; shown(); lamp(); }
  const picked = () => studio.channels.find(c => c.id === pick) ?? null;

  // ---------- one channel ----------
  let pic = null;
  function shown() {
    for (const u of focusSubs.splice(0)) u(); pic = null; const ch = picked(); focus.innerHTML = ''; if (!ch) return; const f = fed(ch); focus.style.setProperty('--c', color(ch));
    const inst = mode === 'dials' ? studio.inst.get(editing) : null; if (mode === 'dials' && !inst) mode = 'sound';
    const first = inst ?? f.src[0], who = $('div', 'who', '', `${first ? `<img src="${icon(first.type)}" alt="">` : ''}<b>${mode === 'offer' ? 'Add an effect' : esc(inst ? nameOf(inst) : f.name)}</b>${mode === 'sound' ? f.fx.slice(0, 5).map(q => `<button class="ic${q.p.on && !q.p.on.value ? ' off' : ''}" data-fx="${q.id}" title="${esc(nameOf(q))}: turn its knobs here"><img src="${icon(q.type)}" alt="${esc(nameOf(q))}"></button>`).join('') : ''}`), foot = $('div', 'foot');
    who.addEventListener('click', e => { const b = e.target.closest('[data-fx]'); if (b) edit(b.dataset.fx); }); focus.append(who, foot);
    const act = (t, go, cls = '', tip = '') => { const b = $('button', cls, '', t); b.title = tip; if (go) b.addEventListener('click', go); foot.append(b); return b; }, back = () => { mode = 'sound'; shown(); };
    if (mode === 'offer') {
      const list = $('div', 'list'); for (const { type, name, brief } of effects()) { const b = $('button', '', '', `<img src="${icon(type)}" alt=""><b>${name}</b><small>${brief ?? ''}</small>`); b.addEventListener('click', () => add(type)); list.append(b); } focus.append(list); act('back', back);
    } else if (inst) {
      const box = $('div', 'dials'); focus.append(box);
      for (const [id, p] of Object.entries(inst.p).filter(([id, p]) => id !== 'on' && p.label && p.steps <= 64).slice(0, 14)) { const el = $('div', 'sl', '', `<span>${esc(p.label)}</span><em></em><i></i>`), [, val, bar] = el.children; el.title = helpFor(inst.type, id) ?? ''; box.append(el); hold(el, p, { way: 190, across: true, subs: focusSubs, show: n => { const z = p.min < 0 && p.max > 0 && !p.options ? (0 - p.min) / (p.max - p.min) : 0; val.textContent = p.format(); bar.style.transform = `translateX(${z * 100}%) scaleX(${n - z})`; } }); }
      act('back', back); if (inst.p.on) { const b = act('', () => inst.p.on.set(inst.p.on.value ? 0 : 1, 'ui'), '', 'Hear the channel with and without this effect'), draw = () => { b.textContent = inst.p.on.value ? 'switch it off' : 'switch it on'; }; focusSubs.push(inst.p.on.on(() => { draw(); made = ''; })); draw(); }
      act('take it out', () => { mode = 'sound'; remove(inst.id); }, 'last');
    } else {
      pic = $('canvas', '', 'left:0;top:66px;width:476px;height:274px;touch-action:none'); focus.append(pic); cutter(pic); act('+ add an effect', offer); const sp = $('span', '', '', 'hold to hear'); foot.append(sp);
      for (const [t, without, tip] of [['it alone', false, 'Only this channel, while you hold it'], ['without it', true, 'Everybody else, while you hold it: do you miss it?']]) { const b = act(t, null, 'hold', tip), go = on => { if (b.classList.contains('on') === on) return; b.classList.toggle('on', on); only(on ? { p: ch.p, without } : null); }; b.addEventListener('pointerdown', e => { if (!e.button) { b.setPointerCapture(e.pointerId); go(true); } }); for (const q of ['pointerup', 'pointercancel', 'blur']) b.addEventListener(q, () => go(false)); b.addEventListener('keydown', e => { if (e.key === 'Enter') go(true); }); b.addEventListener('keyup', () => go(false)); }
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
  const Y0 = vb[3] - 62, rows = () => strips.filter(s => s.ch.p), up = v => clamp((v - LOW) / (HIGH - LOW), 0, 1.04), ico = new Map(), pictures = type => { if (!ico.has(type)) { const i = new Image(); i.src = icon(type); ico.set(type, i); } return ico.get(type); };
  const BT = 52, yB = l => Y0 - up(l) * (Y0 - BT), ST = 24, yS = l => Y0 - 20 - up(l) * (Y0 - 20 - ST), xS = p => vb[2] / 2 + p * (vb[2] / 2 - 90);
  const calm = new Map(), ease = (id, v) => { const w = calm.get(id), n = w == null || v == null ? v : w + (v - w) * .22; calm.set(id, n); return n; };      // so nothing jitters
  const drawn = {
    balance(g, R) {
      const w = (vb[2] - 155) / Math.max(8, R.length), lead = Math.max(...R.map(s => (studio.hushed(s.ch.p) ? null : listen.loud(s.ch)) ?? -99)); ref += (clamp(lead, -40, HIGH) - ref) * .04;      // the lines go by whoever is in front just now
      for (const [t, v] of [['in front', ref - 1], ['with the others', ref - 9], ['behind', ref - 18]]) { line(g, 16, yB(v), vb[2] - 16, yB(v), 'rgba(169,186,203,.3)', 1, [2, 6]); put(g, t, vb[2] - 18, yB(v) - 8, 19, DIM, 'right'); }
      R.forEach((s, i) => {
        const x = 14 + i * w, c = color(s.ch), off = studio.hushed(s.ch.p), l = ease(s.ch.id, listen.loud(s.ch)), bw = Math.min(34, w * .36), tw = Math.min(62, w - bw - 12), past = listen.bars(s.ch); g.fillStyle = c;
        past.forEach((b, n) => { g.globalAlpha = .16 + (n + 8 - past.length) * .04; g.fillRect(x + 4 + (n + 8 - past.length) * tw / 8, yB(b), tw / 8 - 2, Y0 - yB(b)); });
        if (l != null) { g.globalAlpha = off ? .25 : 1; g.shadowColor = c; g.shadowBlur = off ? 0 : 12; g.fillRect(x + tw + 6, yB(l), bw, Y0 - yB(l)); g.shadowBlur = 0; const m = listen.moment(s.ch); if (m > LOW) { g.fillStyle = '#fff'; g.globalAlpha = .9; g.fillRect(x + tw + 6, yB(m), bw, 2); } } g.globalAlpha = 1;
        if (s.ch.id === pick) { g.strokeStyle = '#ffffff55'; g.lineWidth = 1.5; g.strokeRect(x + .5, 6.5, w - 4, Y0 - 4); } g.font = `500 18px ${face}`; const cut = s.name.replace(/ (\+?\d+)$/, '\u00a0$1').lastIndexOf(' '), two = g.measureText(s.name).width > w - 10 && cut > 0 ? [s.name.slice(0, cut), s.name.slice(cut + 1)] : [s.name];
        two.forEach((q, n) => { const [t, z] = short(g, q, w - 8); put(g, t, x + w / 2 - 2, 26 + n * 17, z, off ? DIM : WHITE, 'center'); });
      });
    },
    crowding(g, R) {
      const x0 = NAMES, cw = (vb[2] - x0 - 12) / 8, rh = Math.min(30, (Y0 - 34) / Math.max(1, R.length)), cov = hint.cell; ZONES.forEach((z, i) => put(g, z, x0 + i * cw + cw / 2 - 3, 25, 18, over?.zone === i ? WHITE : DIM, 'center'));
      R.forEach((s, i) => {
        const y = 34 + i * rh, c = color(s.ch), off = studio.hushed(s.ch.p) || listen.loud(s.ch) == null; g.fillStyle = c; g.globalAlpha = off ? .4 : 1; g.fillRect(14, y + 3, 5, rh - 6); g.globalAlpha = 1; const [t, z] = short(g, s.name, x0 - 34, Math.min(18, rh - 2)); put(g, t, 27, y + rh / 2 + 6, z, off ? DIM : WHITE); if (s.ch.id === pick) { g.fillStyle = '#ffffff12'; g.fillRect(10, y, vb[2] - 20, rh - 1); }
        listen.zones(s.ch).forEach((q, n) => { const x = x0 + n * cw + 3, w = cw - 9, h = rh - 6, f = clamp((q.db + n * 3 + 68) / 40), lost = ease(s.ch.id + n, q.lost); g.fillStyle = '#ffffff0a'; g.fillRect(x, y + 3, w, h); if (f < .06 || off) return; g.globalAlpha = .22 + .78 * f; g.fillStyle = c; g.fillRect(x, y + 3, w * (1 - lost), h); g.globalAlpha *= .7; g.fillStyle = hatched(g, c); g.fillRect(x + w * (1 - lost), y + 3, w * lost, h); g.globalAlpha = 1; });
        const box = (n, c, d) => { g.strokeStyle = c; g.lineWidth = 2; g.setLineDash(d); g.strokeRect(x0 + n * cw, y + .5, cw - 3, rh - 1); g.setLineDash([]); };
        if (over?.ch === s.ch && over.zone != null) box(over.zone, '#fff', []); if (kept.hints && cov?.ch === s.ch) box(cov.zone, '#fff', []); if (kept.hints && cov?.by === s.ch) box(cov.zone, '#ffffffbb', [5, 5]);
      });
      g.fillStyle = WHITE; g.fillRect(vb[2] - 176, vb[3] - 31, 20, 15); put(g, 'heard', vb[2] - 150, vb[3] - 17, 19, DIM); g.fillStyle = hatched(g, WHITE); g.fillRect(vb[2] - 88, vb[3] - 31, 20, 15); put(g, 'buried', vb[2] - 62, vb[3] - 17, 19, DIM);
    },
    stage(g, R) {
      for (const p of [-1, -.5, 0, .5, 1]) line(g, xS(p), 20, xS(p), Y0, `rgba(169,186,203,${p ? .18 : .45})`); put(g, 'left', 20, Y0 - 4, 20, DIM); put(g, 'right', vb[2] - 20, Y0 - 4, 20, DIM, 'right'); put(g, 'louder', 20, 34, 20, DIM);
      // who can't be heard waits along the floor, side by side; the others stand where they are
      const hush = R.filter(s => studio.hushed(s.ch.p) || listen.loud(s.ch) == null), gap = Math.min(150, (vb[2] - 260) / Math.max(1, hush.length)); let all = R.map(s => { const l = listen.loud(s.ch), y = yS(l ?? LOW); return { s, x: xS(s.ch.p.pan.value), y: drag?.ch === s.ch ? y : ease('s' + s.ch.id, y), l, c: color(s.ch), off: hush.includes(s) }; }); for (const q of all) if (q.off && drag?.ch !== q.s.ch) { q.x = vb[2] / 2 + (hush.indexOf(q.s) - (hush.length - 1) / 2) * gap; q.y = Y0 - 30; } spots = all; const small = q => (q.off ? .62 : 1);
      for (const q of all) { const send = q.s.ch.p.send.value, r = 26 + send * 52, m = studio.running && !q.off ? clamp((listen.moment(q.s.ch) - LOW) / (HIGH - LOW)) : 0; if (q.off) continue; const h = g.createRadialGradient(q.x, q.y, 16, q.x, q.y, r * 1.5); h.addColorStop(0, q.c); h.addColorStop(1, q.c + '00'); g.globalAlpha = .12 + send * .5 + m * .12; g.fillStyle = h; g.fillRect(q.x - r * 1.5, q.y - r * 1.5, r * 3, r * 3); g.globalAlpha = 1; }
      const taken = []; g.font = `500 18px ${face}`;
      for (const q of [...all].sort((a, b) => a.y - b.y)) {
        g.globalAlpha = q.off ? .4 : 1; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, 23 * small(q), 0, 7); g.fill(); const i = q.s.ch && fed1(q.s); if (i?.complete && i.naturalWidth) { g.save(); g.beginPath(); g.arc(q.x, q.y, 19 * small(q), 0, 7); g.clip(); g.drawImage(i, q.x - 20 * small(q), q.y - 20 * small(q), 40 * small(q), 40 * small(q)); g.restore(); }
        if (q.s.ch.id === pick) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(q.x, q.y, 29 * small(q), 0, 7); g.stroke(); } g.globalAlpha = 1;
      }
      for (const q of all.filter(q => q.off)) { const [t, z] = short(g, q.s.name, gap - 8, 16); put(g, t, q.x, Y0 - 1, z, DIM, 'center'); }
      // names: beside, or a little further up or down with a line, wherever nothing else is
      for (const q of all.filter(q => !q.off).sort((a, b) => a.y - b.y)) {
        g.font = `500 18px ${face}`; const w = g.measureText(q.s.name).width, side = Math.sign(q.s.ch.p.pan.value) || (taken.length % 2 ? -1 : 1), spotsFor = [0, -22, 22, -44, 44, -66, 66, -88, 88].flatMap(d => [side, -side].map(h => [h > 0 ? q.x + 33 + Math.abs(d) / 3 : q.x - 33 - Math.abs(d) / 3 - w, q.y - 11 + d, d, h]));
        const clash = ([x, y]) => (x < 8 || x + w > vb[2] - 8 || y < 2 || y > Y0 - 66 && hush.length || y > Y0 - 20 ? 9 : 0) + taken.filter(t => x < t[0] + t[2] + 8 && t[0] < x + w + 8 && Math.abs(y - t[1]) < 21).length * 5 + all.filter(o => o !== q && !o.off && x < o.x + 25 && o.x - 25 < x + w && y < o.y + 23 && o.y - 23 < y + 22).length * 4;
        const at = spotsFor.map((p, i) => [clash(p) + i * .1, p]).sort((a, b) => a[0] - b[0])[0][1]; taken.push([at[0], at[1], w]); if (at[2]) line(g, q.x + at[3] * 24, q.y, at[3] > 0 ? at[0] - 4 : at[0] + w + 4, at[1] + 11, q.c, 1.5); put(g, q.s.name, at[0], at[1] + 17, 18, WHITE);
      }
    },
  };
  const fed1 = s => { s.type ??= fed(s.ch).src[0]?.type; return s.type && pictures(s.type); };
  let ref = -24, spots = [], over = null, drag = null;
  function spectrum() {
    const ch = picked(); if (!pic || !ch) return; const g = fits(pic, 476, 274), a = listen.spectrum(ch), yb = 232, yt = 20, X = b => 18 + b / (BANDS - 1) * 440, Y = (p, b) => yb - clamp((db(p) + b * .28 + 72) / 52) * (yb - yt), c = color(ch);
    const soft = s => s.map((_, i) => { let q = 0, w = 0; for (let j = -2; j <= 2; j++) if (s[i + j] != null) { const z = 3 - Math.abs(j); q += z * s[i + j]; w += z; } return q / w; }), path = s => { g.beginPath(); s.forEach((p, b) => g.lineTo(X(b), Y(p, b))); };
    const draw = (s, fill, stroke, w) => { path(s); g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); g.lineTo(X(BANDS - 1), yb); g.lineTo(X(0), yb); g.fillStyle = fill; g.fill(); };
    if (a) { draw(soft(listen.others(ch)), '#ffffff18', DIM, 1.5); draw(soft(a), c + '70', c, 2.5); }
    const cut = ch.p.cut.base, x = X(clamp(bandOf(cut), 0, BANDS)); if (cut > 20.5) { g.fillStyle = 'rgba(5,7,12,.72)'; g.fillRect(X(0), yt - 14, x - X(0), yb - yt + 13); line(g, x, yt - 14, x, yb, '#fff', 2); put(g, `LOW CUT ${ch.p.cut.format()}`, x > 300 ? x - 8 : x + 8, yt, 18, WHITE, x > 300 ? 'right' : 'left'); }
    line(g, 18, yb, 458, yb, DIM); put(g, 'low', 18, yb + 21, 19, DIM); put(g, 'high', 458, yb + 21, 19, DIM, 'right'); put(g, 'everybody else, in grey', 238, yb + 21, 19, DIM, 'center');
  }
  // the edge of the grey part is LOW CUT: drag from the left, or anywhere
  function cutter(c) {
    let on = false; const ch = picked(), p = ch.p.cut, go = e => { const b = (px(e)[0] - fb[0] - 18) / 440 * (BANDS - 1); p.set(b < .8 ? 20 : 27.5 * 2 ** (b / 6), 'ui'); }; c.style.cursor = 'ew-resize'; c.title = 'Drag to the right: LOW CUT takes away everything below';
    c.addEventListener('pointerdown', e => { if (e.button) return; on = true; c.setPointerCapture(e.pointerId); go(e); }); c.addEventListener('pointermove', e => { if (on) go(e); }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { on = false; }); c.addEventListener('dblclick', () => p.reset());
  }
  const vu = new Float32Array(1024); let hot = 0;
  function meters(now) {
    const g = fits(lamps, L.size[0] - S.x - 20, S.meter[3]), N = 24, h = S.meter[3] - 6, bar = (x, w, f, c) => { for (let i = 0; i < N; i++) { g.fillStyle = i < f * N ? (i > N - 4 ? '#ff4f7b' : c) : '#ffffff14'; g.fillRect(x, 3 + h - (i + 1) * h / N + 1, w, h / N - 2); } };
    for (const [i, s] of strips.entries()) if (s.ch.p) { bar(i * S.w + S.meter[0] + 1.5, S.meter[2] - 3, clamp((listen.moment(s.ch) + 52) / 46), color(s.ch)); const off = studio.hushed(s.ch.p); if (s.off !== off) { s.off = off; s.el.classList.toggle('mute', off); } }
    const rms = (a, peak) => { if (!studio.running || !a) return 0; a.getFloatTimeDomainData(vu.length === a.fftSize ? vu : (peak = false, vu)); let q = 0, n = Math.min(vu.length, a.fftSize); for (let i = 0; i < n; i++) { q += vu[i] ** 2; if (peak && Math.abs(vu[i]) > .985) hot = now; } return clamp((10 * Math.log10(q / n + 1e-9) + 48) / 42); };
    const b = L.busses.space[1], m = L.busses.volume[1]; bar(b[0] - S.x + 1.5, b[2] - 3, rms(studio.space?.dev?.meter) * studio.master.p.bus.value ** 2, LIT); for (const i of [0, 1]) bar(m[0] - S.x + 1.5 + i * (m[2] / 2), m[2] / 2 - 3, rms(studio.meters?.[i], true), LIT);
  }

  // ---------- hints: what stands out, and something to try. Never whether it's good ----------
  const hint = { text: null, at: 0, next: null, cell: null };
  const middle = ch => { let a = 0, s = 0; listen.zones(ch).forEach((q, z) => { const p = 10 ** ((q.db + z * 3) / 10); a += p * z; s += p; }); return s ? a / s : 4; };
  function think(now) {
    const R = rows().filter(s => !studio.hushed(s.ch.p) && listen.loud(s.ch) != null), by = [...R].sort((a, b) => listen.loud(b.ch) - listen.loud(a.ch)), l = s => listen.loud(s.ch), at = ch => rows().find(s => s.ch === ch)?.name; let cell = null;
    if (studio.channels.length && studio.channels.every(c => !c.p.level.base)) return { id: 'silent', a: 'All faders are down.', b: 'Bring up the one this song is about, then the others around it.' };
    if (!R.length) return { id: 'none', a: studio.running ? 'Listening…' : 'Nothing heard yet.', b: studio.running ? '' : 'Press START: the desk measures while it plays.' };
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
    return { id: `c${worst.s.ch.id}${worst.z}`, cell, a: `In the ${ZONES[worst.z]}, ${worst.s.name} is ${worst.lost > .75 ? 'mostly' : 'half'} buried, most of all under ${at(under.ch)}.`, b: higher ? `Try LOW CUT on ${at(under.ch)}.` : near && worst.z > 2 ? 'Try moving them apart on the STAGE.' : 'Hold the square to hear just that.' };
  }
  let thought = 0;
  function hints(g, now) {
    if (now - thought > 900) { thought = now; const t = think(now); if (!hint.text || t.id === hint.text.id || !hint.at || ['silent', 'none'].includes(hint.text.id) || (hint.next === t.id && now - hint.at > 5000)) { if (hint.text?.id !== t.id) hint.at = now; hint.text = t; hint.cell = t.cell ?? null; } hint.next = t.id; }
    line(g, 16, vb[3] - 44, vb[2] - 16, vb[3] - 44, 'rgba(169,186,203,.35)'); if (!kept.hints || !hint.text) return; const wide = kept.view === 'crowding' ? vb[2] - 215 : vb[2] - 40; let s = 23, a, b; do { g.font = `500 ${s}px ${face}`; a = g.measureText(hint.text.a).width; g.font = `400 ${s}px ${face}`; b = g.measureText(hint.text.b).width; } while (a + b + 12 > wide && (s -= .5) > 17);
    put(g, hint.text.a, 20, vb[3] - 15, s); put(g, hint.text.b, 32 + a, vb[3] - 15, s, DIM, 'left', 400);
  }

  // ---------- the large screen under the mouse ----------
  const where = e => { const [x, y] = px(e), X = x - vb[0], Y = y - vb[1], R = rows(); if (kept.view === 'balance') { const w = (vb[2] - 155) / Math.max(8, R.length), s = R[Math.floor((X - 14) / w)]; return s && Y < Y0 + 6 ? { ch: s.ch } : null; }
    if (kept.view === 'crowding') { const rh = Math.min(30, (Y0 - 34) / Math.max(1, R.length)), s = R[Math.floor((Y - 34) / rh)], z = Math.floor((X - NAMES) / ((vb[2] - NAMES - 12) / 8)); return s && Y > 34 && Y < Y0 + 4 ? { ch: s.ch, zone: z >= 0 && z < 8 ? z : null } : null; }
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
  view.addEventListener('wheel', e => { e.preventDefault(); const w = where(e); if (!w || kept.view === 'crowding') return; const p = kept.view === 'stage' ? w.ch.p.send : w.ch.p.level, [x, y] = px(e), n = p.norm + ((e.deltaY || e.deltaX) < 0 ? 1 : -1) * (e.shiftKey ? .004 : .03); change(w.ch, p, n); told(p, x, y - 34); if (kept.view === 'stage') tag.textContent = `reverb ${p.format()}`; }, { passive: false });

  // ---------- the desk as a whole ----------
  let odd = 0;
  function frame(now) {
    if (!open) return; raf(frame); listen.tick(now); if (odd++ % 2) { meters(now); if (pic && odd % 4 === 2) spectrum(); return; }      // pictures 30 times a second, spectrum 15
    const g = fits(view, vb[2], vb[3]), R = rows(); if (R.length) drawn[kept.view](g, R); hints(g, now); const on = studio.running; if (keys.start.now !== on) { keys.start.now = on; keys.start.firstChild.textContent = on ? 'STOP' : 'START'; }
  }
  const size = () => { if (!open) return; k = Math.min((innerWidth - 24) / 1890, (innerHeight - 20) / 960, 1.6); slab.style.transform = `scale(${k})`; };
  const onKey = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === 'Escape') { stop(); if (mode !== 'sound') { mode = 'sound'; shown(); } else close(); }
    else if (e.code === 'Space') { stop(); if (!e.repeat) power(!studio.running); }
    else if (['Delete', 'Backspace', 'KeyB', 'KeyC'].includes(e.code) || e.key === '/' || (e.key === 'Tab' && !root.contains(document.activeElement) && (keys.balance.focus(), true))) stop();
  };
  const redo = () => { if (open && made !== shape()) build(); else if (open) lamp(); };
  studio.addEventListener('change', redo); studio.addEventListener('links', redo);
  async function start() {
    if (open) return; open = true; rest(true); root.hidden = false; size(); build(); addEventListener('keydown', onKey, true); addEventListener('resize', size); await document.fonts.load(`500 18px ${face}`).catch(() => {}); raf(frame);
  }
  function close() {
    if (!open) return; open = false; drop(); only(null); ears.clear(); even.textContent = ''; listen.stop(); calm.clear(); for (const u of [...unsubs.splice(0), ...focusSubs.splice(0)]) u(); mode = 'sound'; joining = false; joined.clear();
    removeEventListener('keydown', onKey, true); removeEventListener('resize', size); root.hidden = true; tag.hidden = true; rest(false);
  }
  return { open: start, close, get on() { return open; }, listen, ears, think: () => think(performance.now()), look };
}
