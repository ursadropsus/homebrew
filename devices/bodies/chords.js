// CHORDS by Pokko: seven jelly keys, one chord each, and a window with the order they come round in (a column per place: click the row of a chord; click it again
// and the one before goes on). A key that sounds glows; the ones that often come next glow faintly. Keys that give way are pieces of the body's own picture.
import { makeBody } from './body.js';
import { number, place, plays, raised } from './names.js';
import { fmt } from '../../kit/params.js';
import { chordOf, STRONG } from '../harmony.js';
import { CHORDS_IN, NONE, SLOTS, newOrder } from '../chordkeys.js';

const mod = (a, n) => ((a % n) + n) % n;
export default await makeBody('chords', [22, 13], {
  extra: (L, n) => {
    const { r, h, keys } = L.domes, b = L.buttons[0], [dx, dy] = [-L.view.side * h * 0.6, L.view.top * h * 0.6];
    return `<hb-screen class="order" tabindex="0" role="group" aria-label="the order of the chords: arrow keys choose a place and its chord" title="the order: one column for each place. Click a row to put that chord there, click it again and the one before goes on" style="${place(L.screen)}"></hb-screen>
    ${keys.map((k, i) => `<button class="chordkey" data-i="${i}" data-x="${k.x - r + dx}" data-y="${k.y - r + dy}" style="left:${k.x - r + dx}px;top:${k.y - r + dy}px;width:${r * 2}px;height:${r * 2}px;--row:${k.color}"><i></i><b></b></button>`).join('')}
    <button class="pill" data-neworder title="makes up another order of chords, one that goes somewhere" style="${place(b)};${raised(L, 7)}">${b.label}</button>
    <div class="plays" style="left:300px;top:329px;width:230px"></div>${number('CHORDS', n, 'left:560px;top:331px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, M = L.margin, shell = $('.shell'), keys = [...el.querySelectorAll('.chordkey')], screen = $('.order'), rgb = L.domes.keys.map(k => k.color);
    for (const k of keys) { k.style.backgroundImage = `url("${shell.src}")`; k.style.backgroundSize = `${L.size[0] + M.left + M.right}px ${L.size[1] + M.top + M.bottom}px`; k.style.backgroundPosition = `${-(M.left + +k.dataset.x)}px ${-(M.top + +k.dataset.y)}px`; }
    // names: what each key's chord is called in this key and scale
    const label = () => keys.forEach((k, i) => {
      const c = chordOf(p.scale.option, i), note = fmt.note(host.home() * 2 ** (c.root / 12)).split(' ')[0].replace(/-?\d+$/, '');
      k.lastChild.textContent = note + (c.kind === ' dim' ? '°' : c.kind); k.setAttribute('aria-label', `chord ${i + 1}: ${note}${c.kind === 'm' ? ' minor' : c.kind || ' major'}`);
    });
    inst.unsubs.push(p.scale.on(label), host.onKey(label)); label();
    const told = $('.plays'), follow = () => { plays(told, host, inst.id, 'plug it into a synth'); told.classList.toggle('lost', !host.seqTarget(inst.id)); };
    host.addEventListener('change', follow); inst.unsubs.push(() => host.removeEventListener('change', follow)); follow();

    const ready = () => { if (!inst.on()) { host.say('press space', 'to start'); return false; } if (!p.on.value) { host.say('the chords are off', 'switch ON to play them', 2200); return false; } if (!host.seqTarget(inst.id)) host.say('nothing to play', 'drag its NOTES socket to a synth', 3000); return true; };
    let held = null;
    const press = k => { if (k === held) return; held?.classList.remove('down'); held = k; if (k) { k.classList.add('down'); inst.dev?.press(+k.dataset.i); } else inst.dev?.lift(); };
    for (const k of keys) {
      k.addEventListener('pointerdown', e => { if (e.button || !ready()) return; k.setPointerCapture(e.pointerId); press(k); });
      k.addEventListener('pointermove', e => { if (!held || !k.hasPointerCapture(e.pointerId)) return; const o = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.chordkey'); if (o && el.contains(o)) press(o); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) k.addEventListener(ev, () => { if (held) press(null); });
      k.addEventListener('keydown', e => { if (e.code === 'Enter' && !e.repeat) { e.preventDefault(); e.stopPropagation(); if (ready()) press(k); } });
      k.addEventListener('keyup', e => { if (e.code === 'Enter' && held) press(null); });
    }
    $('[data-neworder]').addEventListener('click', () => newOrder(p.scale.option, p.length.base).forEach((d, i) => p[`s${i + 1}`].set(d, 'ui')));

    // the window: columns = places, rows = chords, low ones at the bottom
    let hover = null, at = 0, paint = null;
    const spot = e => { const b = screen.getBoundingClientRect(), c = Math.floor((e.clientX - b.x) / b.width * SLOTS), r = CHORDS_IN - 1 - Math.floor((e.clientY - b.y) / b.height * CHORDS_IN); return c >= 0 && c < SLOTS && r >= 0 && r < CHORDS_IN ? { c, r } : null; };
    const put = ({ c, r }) => { p[`s${c + 1}`].set(r, 'ui'); at = c; };
    screen.addEventListener('pointerdown', e => {
      const q = !e.button && spot(e); if (!q) return;
      screen.setPointerCapture(e.pointerId); paint = true;
      if (q.c >= p.length.base) p.length.set(q.c + 1, 'ui');                      // a place that wasn't used yet joins in
      put(p[`s${q.c + 1}`].base === q.r ? { c: q.c, r: NONE } : q);
      hover = q;
    });
    screen.addEventListener('pointermove', e => { const q = spot(e); if (paint && q && (q.c !== hover?.c || q.r !== hover?.r) && q.c < p.length.base) put(q); hover = q ?? hover; });
    screen.addEventListener('pointerleave', () => { if (!paint) hover = null; });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) screen.addEventListener(ev, () => { paint = null; });
    screen.addEventListener('keydown', e => {
      const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code]; if (!go) return;
      e.preventDefault(); e.stopPropagation(); at = mod(at + go[0], p.length.base); if (go[1]) put({ c: at, r: Math.max(NONE, Math.min(CHORDS_IN - 1, p[`s${at + 1}`].base + go[1])) });
    });

    let was = '';
    screen.paint = (cx, w, h, u, now) => {
      const z = w / L.screen.w, W = L.screen.w, H = L.screen.h, d = inst.on() && p.on.value ? inst.dev : null, n = p.length.value, cw = (W - 12) / SLOTS, rh = (H - 12) / CHORDS_IN, sounds = d?.now ?? NONE, slot = d && p.loop.value ? d.slot : -1;
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#1b0f22'; cx.fillRect(0, 0, W, H);
      cx.font = '800 11px system-ui, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      const block = (x, y, bw, bh, color) => { cx.fillStyle = color; cx.beginPath(); cx.roundRect(x, y, bw, bh, Math.min(7, bh / 2)); cx.fill(); };
      let last = NONE; for (let i = n - 1; i >= 0 && last < 0; i--) last = p[`s${i + 1}`].value;
      for (let c = 0; c < SLOTS; c++) {
        const x = 6 + c * cw, used = c < n, v = p[`s${c + 1}`].value, here = slot === c;
        if (used && v >= 0) last = v;
        if (here) block(x, 3, cw, H - 6, '#3a2550');
        for (let r = 0; r < CHORDS_IN; r++) {
          const y = 6 + (CHORDS_IN - 1 - r) * rh, over = hover?.c === c && hover?.r === r;
          if (used && last === r) {
            if (v < 0) { block(x - 2, y + rh / 2 - 2, cw + 1, 4, rgb[r]); continue; }          // the one before goes on: a line
            if (here) { cx.shadowColor = rgb[r]; cx.shadowBlur = 16 * z; }
            block(x + 2, y + 1.5, cw - 4, rh - 3, rgb[r]); cx.shadowBlur = 0;
            if (here) block(x + 2, y + 1.5, cw - 4, rh - 3, '#ffffff66');
            cx.fillStyle = '#1b0f22'; cx.fillText(keys[r].lastChild.textContent, x + cw / 2, y + rh / 2 + 0.5);
          } else block(x + 2, y + 1.5, cw - 4, rh - 3, over ? '#6a4a80' : used ? '#3a2648' : '#261730');
        }
        if (document.activeElement === screen && c === at) { cx.fillStyle = '#ffffff'; cx.fillRect(x + 4, H - 3, cw - 8, 2); }
      }
      cx.setTransform(1, 0, 0, 1, 0, 0);
      const s = `${sounds}`; if (s !== was) { was = s; keys.forEach((k, i) => { k.classList.toggle('sounds', i === sounds); k.classList.toggle('leads', sounds >= 0 && i !== sounds && STRONG[mod(i - sounds, 7)] > 0.5); }); }
    };
  },
});
