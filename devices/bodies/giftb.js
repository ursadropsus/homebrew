// TYPEWRITER by Sundvakt. The paper is a real text field over the picture; the letter that sounds is the one with ink on it. In the basket the bar of every letter that is struck swings up to the roller,
// its key goes down, and the paper follows the line. Typing on the paper, or on the keys with the mouse, sounds at once.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { MACHINES, RATES, FIRST, LONGEST, compile } from '../giftb.js';

const TIPS = { b: 'a thump on the desk', p: 'a short thump', d: 'the desk, higher', g: 'the desk, lower', t: 'type on the roller', k: 'type, sharper', c: 'a light click', q: 'two strikes in one', j: 'a knock on wood', s: 'paper, short', z: 'paper, long', f: 'a soft brush', x: 'a rattle that rings on', h: 'a breath', v: 'the paper pulled up', w: 'the paper pulled, low', l: 'one tooth of the ratchet', r: 'three teeth of the ratchet',
  m: 'the low tine: the root', n: 'the low tine: the fifth', ',': 'two clicks of the ratchet', '.': 'the bell', '!': 'the stamp' };
const tipOf = c => TIPS[c] ?? 'a tine, in the rack\'s scale';

export default await makeBody('giftb', [26, 19], {
  extra: (L, n) => `<div class="sheet" style="${place(L.paper)}"><div class="typed" aria-hidden="true"></div>
      <textarea maxlength="${LONGEST}" spellcheck="false" autocomplete="off" aria-label="the text it plays" title="write here: every letter is a step, a space is a rest, CAPITALS hit harder, a new line rings the bell · t3 = three times in one step · (ab) = both at once · ? runs up · - is silence"></textarea></div>
    <hb-screen class="bars" style="${place(L.screen)}"></hb-screen>
    <div class="glasskeys">${L.keys.map(k => `<button class="glasskey c-${k.color}" data-c="${k.id}" tabindex="-1" aria-label="${k.id}" title="${k.id.toUpperCase()}: ${tipOf(k.id)} · shift: harder" style="left:${k.x - k.r}px;top:${k.y - k.r}px;width:${k.r * 2}px;height:${k.r * 2}px;${raised(L, 12)}"><span>${k.id}</span></button>`).join('')}<button class="glasskey spacekey" data-c=" " tabindex="-1" aria-label="space" title="space: a rest" style="${place(L.space)};${raised(L, 12)}"><span></span></button></div>
    ${around(L, 'machine', MACHINES, 28)}${around(L, 'rate', Object.keys(RATES), 28)}${number('TYPEWRITER', n, 'left:36px;top:92px')}`,
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), box = $('.sheet textarea'), typed = $('.typed'), still = matchMedia('(prefers-reduced-motion: reduce)'), keyOf = new Map([...el.querySelectorAll('.glasskey')].map(b => [b.dataset.c, b]));
    for (const k of ['machine', 'rate']) pick(el, inst, k);
    const text = () => inst.opts.words ?? FIRST; let shown = null, letters = [], cells = [], lit = null;
    // the same letters behind the text field, each its own mark
    const write = () => { shown = text(); lit = null; cells = compile(shown, !!p.lines.value); typed.textContent = ''; letters = [...shown].map(c => { const s = document.createElement('b'); s.textContent = c; typed.append(s); return s; }); typed.append('\n'); typed.scrollTop = box.scrollTop; };
    box.value = text(); write(); inst.unsubs.push(p.lines.on(write));
    const awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };
    const change = () => { inst.opts.words = box.value; inst.dev?.reword(); write(); };
    box.addEventListener('beforeinput', e => { if (!inst.dev || !host.running) return; if (e.inputType === 'insertLineBreak') inst.dev.back(); else if (e.data?.length === 1) inst.dev.tap(e.data, e.data !== e.data.toLowerCase()); });
    box.addEventListener('input', change); box.addEventListener('change', () => host.changed()); box.addEventListener('scroll', () => { typed.scrollTop = box.scrollTop; });
    box.addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Escape') box.blur(); }); box.addEventListener('keyup', e => e.stopPropagation());
    const away = e => { if (document.activeElement === box && e.target !== box && !e.target.closest?.('.glasskey')) box.blur(); };      // a press elsewhere puts the pen down, so the keys play notes again
    document.addEventListener('pointerdown', away, true); inst.unsubs.push(() => document.removeEventListener('pointerdown', away, true));
    // the round keys write too: where the pen is, else at the end
    $('.glasskeys').addEventListener('pointerdown', e => {
      const b = e.target.closest('.glasskey'); if (e.button || !b) return; e.preventDefault(); const c = e.shiftKey ? b.dataset.c.toUpperCase() : b.dataset.c, here = document.activeElement === box, a = here ? box.selectionStart : box.value.length, z = here ? box.selectionEnd : a;
      if (host.running && inst.dev) inst.dev.tap(c, e.shiftKey); if (box.value.length - (z - a) >= LONGEST) { host.say('the page is full', `${LONGEST} letters`); return; } box.setRangeText(c, a, z, 'end'); change(); host.changed(); if (!here) box.scrollTop = 1e6;
    });
    // ---------- what moves ----------
    const S = L.screen, B = L.basket, all = 'qazwsxedcrfvtgbyhnujmikolp,.'.split(''), flying = [], keys = new Map(); let seen = 0;
    const strike = q => { const b = keyOf.get(q.c); if (b) { keys.set(b, performance.now()); b.classList.add('struck'); } if (q.c && q.c !== ' ') flying.push({ i: Math.max(0, all.indexOf(q.c)) % L.bars, t: performance.now(), wrong: q.wrong }); if (flying.length > 12) flying.shift(); };
    $('.bars').paint = (cx, w, h, u, now) => {
      if (shown !== text()) { if (document.activeElement !== box) box.value = text(); write(); }
      const d = inst.on() && host.running ? inst.dev : null, ac = d?.ac, t = ac ? ac.currentTime - (ac.outputLatency || 0) : 0;
      if (d) for (const q of d.log) if (!q.seen && q.t <= t) {
        q.seen = true; if (t - q.t > .3) continue; if (q.c) strike(q); if (q.mine || q.back !== undefined) continue;
        const cell = cells[q.cell]; if (lit) for (let i = lit[0]; i < lit[1]; i++) letters[i]?.classList.remove('inked'); lit = cell?.at; if (lit) { for (let i = lit[0]; i < lit[1]; i++) letters[i]?.classList.add('inked'); if (document.activeElement !== box) { const y = letters[lit[0]]?.offsetTop ?? 0; if (y < box.scrollTop || y > box.scrollTop + L.paper.h - 36) box.scrollTop = Math.max(0, y - 28); } }
      }
      if (!d && lit) { for (let i = lit[0]; i < lit[1]; i++) letters[i]?.classList.remove('inked'); lit = null; }
      for (const [b, at] of keys) if (now - at > 95) { b.classList.remove('struck'); keys.delete(b); }
      const z = w / S.w; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, w, h); cx.setTransform(z, 0, 0, z, 0, 0); if (still.matches) return;
      const X = B.x - S.x, Y = B.y - S.y, top = L.roller.y + L.roller.r - 4 - S.y;
      for (const f of flying) {
        const a = Math.PI * (f.i + .5) / L.bars, k = (now - f.t) / 105; if (k > 1.6) continue; const up = k < .45 ? (k / .45) ** .7 : Math.max(0, 1 - (k - .45) / .9), R = B.r, x = X + Math.cos(a) * R * (1 - up), y = Y - Math.sin(a) * R * (1 - up) + (top - Y) * up, hx = X + Math.cos(a) * 10, hy = Y - Math.sin(a) * 10;
        cx.lineCap = 'round'; cx.strokeStyle = 'rgba(10,12,14,.35)'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(hx + 4, hy + 5); cx.lineTo(x + 5 * up + 3, y + 8 * up + 3); cx.stroke();
        cx.strokeStyle = f.wrong ? '#d8574a' : '#b9bfc6'; cx.lineWidth = 2.6; cx.beginPath(); cx.moveTo(hx, hy); cx.lineTo(x, y); cx.stroke(); cx.fillStyle = f.wrong ? '#f0897c' : '#eef1f3'; cx.fillRect(x - 4.5, y - 5, 9, 10);
      }
      while (flying[0] && now - flying[0].t > 400) flying.shift(); cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
