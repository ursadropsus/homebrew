// OVERTONE ORGAN by Institut K. Over every hollow burns a small gas flame, as in the machines that first made overtones visible (1860s): the membrane in the hollow shakes the gas,
// so the flame of an overtone that is there stands up and breaks into teeth. A hollow sings while the mouse is on it; slide along the row to play it.
import { makeBody } from './body.js';
import { around, number, pick } from './institut.js';
import { place, raised } from './names.js';
import { TUNES, RATES, GROUNDS, TONES } from '../gifta.js';

const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], noteOf = hz => NOTE[((Math.round(69 + 12 * Math.log2(hz / 440)) % 12) + 12) % 12];

export default await makeBody('gifta', [26, 17], {
  extra: (L, n) => `<hb-screen class="flames" style="${place(L.screen)}"></hb-screen>
    <div class="hollows">${L.balls.map((b, i) => `<button class="hollow" data-n="${i}" aria-label="overtone ${b.n}" title="overtone ${b.n}: hold it and it sings · slide along the row · shift: two or more at once" style="left:${b.x - b.r - 4}px;top:${b.y - b.r - 4}px;width:${b.r * 2 + 8}px;height:${b.r * 2 + 8}px;${raised(L, b.r * .7)}"><i></i></button>`).join('')}</div>
    ${around(L, 'tune', Object.keys(TUNES), 27)}${around(L, 'rate', Object.keys(RATES), 27)}${around(L, 'ground', GROUNDS, 27)}${number(L, 'OVERTONE ORGAN', n)}`,
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, row = $('.hollows'), balls = [...el.querySelectorAll('.hollow')], glow = balls.map(b => b.firstElementChild), still = matchMedia('(prefers-reduced-motion: reduce)');
    for (const k of ['tune', 'rate', 'ground']) pick(el, inst, k);
    // ---------- singing by hand ----------
    let held = [];
    const sing = list => { held = list; inst.dev?.hand(list.length ? list : null); balls.forEach((b, i) => b.classList.toggle('sung', list.includes(i))); };
    const awake = () => { if (!host.running || !inst.dev) { host.say('press space', 'to start'); return false; } if (!p.on.value) { host.say('the organ is off', 'the footswitch turns it on', 2200); return false; } return true; };
    row.addEventListener('pointerdown', e => {
      const b = e.target.closest('.hollow'); if (e.button || !b || !awake()) return; const keep = e.shiftKey ? held : []; sing([...new Set([...keep, +b.dataset.n])].slice(-4));
      const on = m => { const u = document.elementFromPoint(m.clientX, m.clientY)?.closest?.('.hollow'); if (u && row.contains(u) && !held.includes(+u.dataset.n)) sing([...keep, +u.dataset.n].slice(-4)); };
      const off = m => { if (!m.shiftKey) sing([]); removeEventListener('pointermove', on); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); };
      addEventListener('pointermove', on); addEventListener('pointerup', off); addEventListener('pointercancel', off);
    });
    row.addEventListener('keydown', e => { const b = e.target.closest('.hollow'); if (e.key === 'Enter' && b && !e.repeat && awake()) sing([+b.dataset.n]); });
    row.addEventListener('keyup', e => { if (e.key === 'Enter') sing([]); }); row.addEventListener('focusout', () => { if (held.length) sing([]); });
    inst.unsubs.push(() => { if (held.length) inst.dev?.hand(null); });
    // ---------- the flames ----------
    const S = L.screen, up = balls.map(() => 0), drawn = balls.map(() => ''); let then = 0;
    $('.flames').paint = (cx, w, h, u, now) => {
      const dt = Math.min(.1, Math.max(0, (now - then) / 1000)), d = inst.on() && host.running ? inst.dev : null, s = d?.seen, z = w / S.w, calm = still.matches ? .15 : 1, t = now / 1000; then = now;
      cx.setTransform(z, 0, 0, z, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#0c0a0b'; cx.fillRect(0, 0, S.w, S.h);
      const hz = d?.hz || 110; cx.font = '8px "institut label"'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.globalCompositeOperation = 'lighter';
      L.balls.forEach((b, i) => {
        const want = s && p.on.value ? Math.min(1, (s.lv[i] * 5) ** .7) : 0; up[i] += (want - up[i]) * (1 - Math.exp(-dt / (want > up[i] ? .03 : .16)));
        const v = up[i], x = b.x - S.x, y = S.h - 11, lit = p.on.value ? 1 : 0; if (!lit) return;
        const f = 1 + calm * (.07 * Math.sin(t * 9.1 + i * 1.7) + .05 * Math.sin(t * 15.7 + i * 2.9)), tall = (15 + v * 54) * f, wide = 4.4 + v * 3.2, lean = calm * (Math.sin(t * 2.1 + i) * 1.6 + Math.sin(t * 5.3 + i * 2) * .8) * (1 + v);
        const g = cx.createRadialGradient(x, y - tall * .45, 1, x, y - tall * .45, tall * .9 + 10); g.addColorStop(0, `rgba(255,150,50,${(.13 + v * .3).toFixed(2)})`); g.addColorStop(1, 'rgba(255,90,20,0)'); cx.fillStyle = g; cx.fillRect(x - 60, 0, 120, S.h);
        const tongue = (k, a, col) => { const H = tall * k, W = wide * a; cx.fillStyle = col; cx.beginPath(); cx.moveTo(x - W * .5, y); cx.bezierCurveTo(x - W * 1.7, y - H * .35, x - W * .7 + lean * .5, y - H * .65, x + lean, y - H); cx.bezierCurveTo(x + W * .7 + lean * .5, y - H * .65, x + W * 1.7, y - H * .35, x + W * .5, y); cx.closePath(); cx.fill(); };
        tongue(1, 1, `rgba(255,120,30,${(.5 + v * .3).toFixed(2)})`); tongue(.72, .66, 'rgba(255,196,90,.7)'); tongue(.3, .8, 'rgba(60,110,255,.75)');
        // the teeth: a flame that is shaken fast enough stands beside itself
        if (v > .08) for (let k = 1; k <= 3; k++) for (const side of [-1, 1]) { const X = x + side * k * 5.2, H = tall * (.9 - k * .2) * (.85 + .15 * Math.sin(t * 21 * calm + k * 2 + i)); cx.fillStyle = `rgba(255,140,50,${(v * (.34 - k * .08)).toFixed(2)})`; cx.beginPath(); cx.moveTo(X - 2.2, y - 2); cx.lineTo(X + lean * .7, y - H); cx.lineTo(X + 2.2, y - 2); cx.closePath(); cx.fill(); }
        const o = Math.round(v * 20) / 20; if (drawn[i] !== o) { drawn[i] = o; glow[i].style.opacity = o; }
      });
      cx.globalCompositeOperation = 'source-over'; L.balls.forEach((b, i) => { cx.fillStyle = up[i] > .12 ? '#ffe2ae' : '#6b5442'; cx.fillText(noteOf(hz * TONES[i]), b.x - S.x, 9); });
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
