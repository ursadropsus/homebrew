// TAPE PLAYER by Institut K. The card in the middle says whose voice this is, when and where, and who we owe it to: it changes with the tape, and is
// never small print. The reel is held by hand; the window shows the tape running under the head, with a mark you drag across it; below that the whole tape.
import { makeBody } from './body.js';
import { number } from './institut.js';
import { place, raised } from './names.js';
import { TAPES, TAKERS, tapeOf, phraseAt, FRAME } from '../cassette.js';

const SPAN = 9, TURN = 1.8, LOW = 15, TAU = Math.PI * 2;       // seconds in the window; seconds in a turn of the reel; px of the whole tape
const NAMES = { dub: 'dub voice', tape: 'voice recorder', sampler: 'sampler' }, KEYS = { dub: 'dub<br>voice', tape: 'voice<br>recorder', sampler: 'sampler' };
const ICONS = { back: 'M3 2V12M12 2L5 7L12 13Z', next: 'M12 2V12M3 2L10 7L3 12Z' };
const TIPS = { play: 'plays the tape, or stops it: it keeps its place', back: 'marks the phrase before and goes there', next: 'marks the next phrase and goes there · with shift: adds it to the mark', loop: 'round and round the marked stretch' };
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default await makeBody('cassette', [28, 16], {
  extra: (L, n, q) => `<button class="reelhand" role="slider" aria-label="the reel: where the tape is" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" title="hold it: the tape stops · turn it: the tape goes with your hand"
      style="left:${L.reel.x - L.reel.r}px;top:${L.reel.y - L.reel.r}px;width:${L.reel.r * 2}px;height:${L.reel.r * 2}px;${raised(L, L.reel.h)}"><i></i></button>
    <div class="voicecard" style="${place(L.card)}" aria-live="polite"></div>
    <hb-screen class="tapewindow" title="drag across the tape to mark a stretch · click a phrase to mark it · the strip below is the whole tape: click to go there" style="${place(L.screen)}"></hb-screen>
    ${TAPES.map((t, i) => `<button class="spine" data-tape="${i}" title="${t.who}, ${t.when}" style="left:${L.shelf.x}px;top:${(L.shelf.y + L.shelf.step * i + 1.5).toFixed(1)}px;width:${L.shelf.w}px;height:${L.shelf.tall}px;${raised(L, L.shelf.lift)}"><span>${t.title}</span></button>`).join('')}
    ${L.keys.map(k => `<button class="tkey k-${k.id}"${k.id === 'play' ? ` data-toggle="${q('on')}"` : k.id === 'loop' ? ` data-toggle="${q('loop')}"` : TAKERS[k.id] ? ` data-give="${k.id}"` : ` data-go="${k.id}"`} title="${TIPS[k.id] ?? `puts the marked stretch into your ${NAMES[k.id].toUpperCase()}, up to ${TAKERS[k.id]} seconds`}"
      style="${place(k)};${raised(L, 10)}"><span>${ICONS[k.id] ? `<svg viewBox="0 0 15 14" width="15" height="14" aria-label="${k.id === 'next' ? 'next phrase' : 'phrase before'}"><path d="${ICONS[k.id]}"/></svg>` : KEYS[k.id] ?? k.id}</span></button>`).join('')}${number(L, 'TAPE PLAYER', n)}`,
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)], dev = () => (inst.on() ? inst.dev : null), still = matchMedia('(prefers-reduced-motion: reduce)');
    // the panel keeps hold of its tape itself, so it shows before the first start
    let mine = null;
    const tape = () => { const i = p.reel.base; if (mine?.i !== i || (mine.t.failed && performance.now() - mine.t.failed > 5000)) mine = { i, t: tapeOf(i) }; return mine.t.ready; };
    const mark = () => { const a = p.a.base, b = p.b.base; return b - a > 0.03 ? { a, b } : null; };
    let rest = null;                                          // where the tape stands while the rack is off
    const where = () => { const d = dev(), t = tape(); if (!d?.tape) return rest ?? mark()?.a ?? 0; const s = d.seen; return clamp(s.pos + s.speed * clamp(d.ac.currentTime - (d.ac.outputLatency || 0) - s.t, -0.1, 0.1), 0, t?.long ?? 0); };
    const go = s => { if (dev()) dev().jump(s); else rest = s; };
    const setMark = (a, b, source = 'ui') => { p.a.set(a, source); p.b.set(b, source); };
    const ready = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };

    // ---------- the card and the shelf ----------
    const card = $('.voicecard'), show = () => {
      const i = p.reel.base, t = TAPES[i] ?? TAPES[0], line = (cls, text) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; return d; };
      const from = document.createElement('a'); Object.assign(from, { href: t.link, target: '_blank', rel: 'noopener', textContent: 'the source', title: t.link });
      const free = line('free', t.free + ' · '); free.append(from);
      card.replaceChildren(line('title', t.title), line('who', t.who), line('when', `${t.when} · ${t.where}`), line('story', t.story), line('thanks', 'With thanks to ' + t.thanks), free);
      card.style.setProperty('--tape', t.color); rest = null;
      for (const b of $$('.spine')) b.setAttribute('aria-pressed', +b.dataset.tape === i);
    };
    inst.unsubs.push(p.reel.on(show)); show();
    for (const b of $$('.spine')) b.addEventListener('click', () => { const i = +b.dataset.tape; if (i === p.reel.base) return; setMark(0, 0); p.reel.set(i, 'ui'); });

    // ---------- from phrase to phrase ----------
    const step = (dir, add) => {
      const t = tape(); if (!t?.phrases.length) return;
      const m = mark(), n = t.phrases.length, at = m ? phraseAt(t, m.a) : phraseAt(t, where()) - (dir > 0 ? 1 : 0);
      if (add && m) { const k = clamp(phraseAt(t, m.b - 0.05) + 1, 0, n - 1); setMark(m.a, Math.max(m.b, t.phrases[k][1])); return; }
      const [a, b] = t.phrases[(at + dir + n) % n]; setMark(a, b); go(a);
    };
    for (const b of $$('[data-go]')) b.addEventListener('click', e => step(b.dataset.go === 'next' ? 1 : -1, e.shiftKey && b.dataset.go === 'next'));
    inst.unsubs.push(p.loop.on((v, _, source) => { if (v && !mark() && source !== 'restore') step(1); }));
    inst.unsubs.push(p.on.on((v, _, source) => { if (v && source !== 'restore' && !host.running) host.say('press space', 'the rack is stopped'); }));

    // ---------- handing over ----------
    for (const b of $$('[data-give]')) b.addEventListener('click', async () => {
      const type = b.dataset.give, name = NAMES[type], none = ![...host.inst.values()].some(i => i.type === type);
      if (none) { host.say(`no ${name} here`, 'add one from the list, then press this again', 2600); return; }
      if (!ready()) return;
      const [how, to] = await inst.dev.give(type);
      if (how === 'ok') host.say(`in ${host.nameOf(to)}`, type === 'sampler' ? 'play it with the keyboard' : type === 'dub' ? 'it mixes the words by itself' : 'a new take, ready to play', 2600);
      else host.say(...({ long: ['too long', `mark ${TAKERS[type]} seconds at most`], loading: ['one moment', 'the tape is still loading'], full: ['all takes are full', 'empty one on the voice recorder first'], busy: ['one moment', `the ${name} is recording`], stopped: ['press space', 'to start'] }[how] ?? ['nothing there', 'mark a stretch with a voice in it']), 2400);
    });

    // ---------- the reel ----------
    const reel = $('.reelhand'), face = reel.firstElementChild; let grab = null, turn = 0, shown = null;
    const angle = e => { const r = reel.getBoundingClientRect(); return Math.atan2(e.clientY - r.y - r.height / 2, e.clientX - r.x - r.width / 2); };
    reel.addEventListener('pointerdown', e => { if (e.button || !ready() || !tape()) return; reel.setPointerCapture(e.pointerId); grab = { a: angle(e), pos: where() }; inst.dev.hand(grab.pos); reel.classList.add('held'); });
    reel.addEventListener('pointermove', e => { if (!grab) return; const a = angle(e), d = ((a - grab.a + Math.PI * 3) % TAU) - Math.PI; grab.a = a; grab.pos = clamp(grab.pos + d / TAU * TURN, 0, tape()?.long ?? 0); inst.dev?.hand(grab.pos); });
    const free = () => { if (!grab) return; grab = null; inst.dev?.hand(null); reel.classList.remove('held'); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) reel.addEventListener(ev, free);
    reel.addEventListener('keydown', e => { const by = { ArrowLeft: -0.5, ArrowDown: -0.5, ArrowRight: 0.5, ArrowUp: 0.5 }[e.key]; if (!by) return; e.preventDefault(); e.stopPropagation(); go(clamp(where() + by, 0, tape()?.long ?? 0)); });

    // ---------- the window ----------
    const win = $('.tapewindow'), W = L.screen.w, H = L.screen.h, HI = H - LOW; let drag = null;
    const spot = e => { const r = win.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
    const sec = (x, pos) => clamp(pos + (x - W / 2) / W * SPAN, 0, tape()?.long ?? 0), near = (x, pos) => { const m = mark(); if (!m) return null; const px = s => W / 2 + (s - pos) / SPAN * W; return Math.abs(px(m.a) - x) < 6 ? 'a' : Math.abs(px(m.b) - x) < 6 ? 'b' : null; };
    const wind = x => go(clamp(x / W, 0, 1) * (tape()?.long ?? 0));
    win.addEventListener('pointerdown', e => {
      if (e.button || !tape()) return; const { x, y } = spot(e), pos = where(); win.setPointerCapture(e.pointerId);
      if (y > HI) { drag = { low: true }; wind(x); return; }
      const end = near(x, pos), m = mark(); drag = { pos, x, moved: false, from: end === 'a' ? m.b : end === 'b' ? m.a : sec(x, pos), end };      // the tape stands still for the hand while it marks
    });
    win.addEventListener('pointermove', e => {
      const { x, y } = spot(e); if (!drag) { win.style.cursor = y > HI ? 'pointer' : near(x, where()) ? 'ew-resize' : 'text'; return; }
      if (drag.low) { wind(x); return; }
      if (!drag.moved && Math.abs(x - drag.x) < 4) return;
      drag.moved = true; const s = sec(x, drag.pos); setMark(Math.min(s, drag.from), Math.max(s, drag.from));
    });
    const drop = () => {
      if (!drag) return; const d = drag, t = tape(); drag = null; if (d.low || !t) return;
      if (d.moved) { if (!d.end && mark()) go(mark().a); return; }
      if (!d.end && t.phrases.length) { const [a, b] = t.phrases[phraseAt(t, d.from)]; setMark(a, b); go(a); }
    };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) win.addEventListener(ev, drop);
    let count = 0, was = null, pic = null, picOf = null;
    win.paint = (cx, w, h, u, now) => {
      const z = w / W, t = tape(), at = where(), pos = drag && !drag.low ? drag.pos : at, m = mark();
      // the reel turns with the tape
      if (t && at !== was) { turn = at / TURN * 360; was = at; } const a = (still.matches && !grab ? 0 : turn % 360).toFixed(1);
      if (a !== shown) { shown = a; face.style.transform = `rotate(${a}deg)`; } if (++count % 30 === 1) { reel.ariaValueNow = t ? Math.round(at / t.long * 100) : 0; for (const b of $$('[data-give]')) b.classList.toggle('has', [...host.inst.values()].some(i => i.type === b.dataset.give)); }
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#17130f'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#3b2819'; cx.fillRect(0, 5, W, HI - 10); cx.fillStyle = '#50371f'; cx.fillRect(0, 5, W, 1); cx.fillRect(0, HI - 6, W, 1);
      cx.textBaseline = 'middle'; cx.font = '10px "institut label"'; cx.textAlign = 'center';
      if (!t) { cx.fillStyle = '#e8dcc0'; cx.fillText(mine?.t.failed ? 'THIS TAPE DID NOT LOAD' : 'THREADING THE TAPE . . .', W / 2, HI / 2); cx.setTransform(1, 0, 0, 1, 0, 0); return; }
      const px = s => W / 2 + (s - pos) / SPAN * W, mid = HI / 2, first = Math.max(0, pos - SPAN / 2);
      if (m) { const x0 = Math.max(0, px(m.a)), x1 = Math.min(W, px(m.b)); if (x1 > x0) { cx.fillStyle = 'rgba(255, 196, 92, .2)'; cx.fillRect(x0, 5, x1 - x0, HI - 10); } }
      const by = SPAN / (W / 2), k0 = Math.floor(first / by), k1 = Math.min(t.long, pos + SPAN / 2) / by;
      for (let k = k0; k < k1; k++) {                         // a line every 2 px, always at the same places of the tape, or it would flicker as it runs
        let v = 0; for (let j = Math.floor(k * by / FRAME), e = Math.floor((k + 1) * by / FRAME); j < e; j++) v = Math.max(v, t.bars[j] ?? 0);
        const s = k * by, x = px(s), tall = Math.max(0.7, (v / 255) ** 0.8 * (mid - 8)); cx.fillStyle = m && s >= m.a - by / 2 && s < m.b ? '#ffc45c' : '#c9a77a'; cx.fillRect(x, mid - tall, 1.2, tall * 2);
      }
      cx.fillStyle = '#8f7450'; for (const q of t.phrases) { const x = px(q[0]); if (x > W) break; if (x > 0) cx.fillRect(x, HI - 9, 1, 3); }
      if (m) { cx.fillStyle = '#ffd98a'; for (const s of [m.a, m.b]) { const x = px(s); if (x > -2 && x < W + 2) cx.fillRect(x - 0.75, 3, 1.5, HI - 6); } }
      cx.fillStyle = '#ff5348'; cx.fillRect(W / 2 - 0.75, 0, 1.5, HI); cx.beginPath(); cx.moveTo(W / 2 - 4, 0); cx.lineTo(W / 2 + 4, 0); cx.lineTo(W / 2, 5); cx.fill();
      // the whole tape
      if (picOf !== t) { picOf = t; pic = Array.from({ length: Math.floor(W / 2) }, (_, i) => { let v = 0; for (let j = Math.floor(i / (W / 2) * t.bars.length), e = Math.floor((i + 1) / (W / 2) * t.bars.length); j < e; j += 2) v = Math.max(v, t.bars[j]); return v / 255; }); }
      cx.fillStyle = '#0c0a08'; cx.fillRect(0, HI, W, LOW); const at0 = at / t.long * W;
      pic.forEach((v, i) => { cx.fillStyle = i * 2 < at0 ? '#d9b27c' : '#6d5a44'; const tall = Math.max(0.6, v * 5.5); cx.fillRect(i * 2, HI + LOW / 2 - tall, 1.2, tall * 2); });
      if (m) { cx.fillStyle = 'rgba(255, 196, 92, .5)'; cx.fillRect(m.a / t.long * W, HI, Math.max(2, (m.b - m.a) / t.long * W), LOW); }
      cx.fillStyle = '#ff5348'; cx.fillRect(at0 - 0.75, HI, 1.5, LOW);
      const label = (text, x, align) => { cx.textAlign = align; const n = cx.measureText(text).width + 6; cx.fillStyle = 'rgba(12, 10, 8, .72)'; cx.fillRect(align === 'left' ? x - 3 : x - n + 3, 7, n, 13); cx.fillStyle = '#f3e4c4'; cx.fillText(text, x, 14); };
      label(`${time(at)} / ${time(t.long)}`, W - 6, 'right'); if (m) label(`MARK ${(m.b - m.a).toFixed(1)} S`, 6, 'left');
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
