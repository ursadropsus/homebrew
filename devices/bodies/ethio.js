// ETHIO JAZZ BAND by Entoto Electric. Four players on small stages: what moves there are pieces of the body's own picture, moved by how loud that player is; a click takes the player out.
// The vibraphone's bars light up as they are struck, and can be struck by hand: they are the notes of the tune's scale, so nothing on them is wrong.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { BEATS, PLAYERS, TUNES, WHO } from '../ethio.js';

const NAMES = Object.keys(PLAYERS), PUMP = [1.6, 1.3, 2.4, 1.8, 1.5];

export default await makeBody('ethio', [30, 19], {
  extra: (L, n, q) => {
    const key = id => { const b = L.buttons.find(x => x.id === id); return `${place(b)};${raised(L, b.lift)}`; }, S = L.strings, O = L.organ, w = O.w / O.keys;
    const cut = (b, x, y, cw, h, cls) => `<i class="cutout ${cls}" data-x="${x}" data-y="${y}" style="left:${x - b.x - 5}px;top:${y - b.y - 5}px;width:${cw}px;height:${h}px"></i>`;
    const inside = { drums: b => L.moves.filter(m => m.p === 0).map(m => cut(b, m.x - m.r, m.y - m.r, m.r * 2, m.r * 2, 'round')).join(''), horns: b => L.moves.filter(m => m.p === 4).map(m => cut(b, m.x - m.r, m.y - m.r, m.r * 2, m.r * 2, 'round')).join(''),
      bass: b => [0, 1, 2, 3].map(i => cut(b, S.x + 6, S.y + 7 + i * (S.h - 14) / 3 - 4, S.w - 64, 7, '')).join(''), chords: b => Array.from({ length: O.keys }, (_, i) => `<i class="okey" style="left:${O.x + w * i - b.x - 5}px;top:${O.y - b.y - 5}px;width:${w - 1.5}px;height:${O.h}px"></i>`).join('') };
    return `<hb-screen class="count" style="${place(L.screen)}"></hb-screen>
    ${L.boxes.map(b => `<button class="spk" data-toggle="${q(b.id)}" aria-label="${b.id}" title="${b.id}: a click takes them out, another brings them back" style="${place(b, 5)}">${inside[b.id](b)}<i class="heat"></i></button>`).join('')}
    <div class="bars">${L.bars.map((b, i) => `<button class="vbar" data-n="${i}" aria-label="vibraphone bar ${i + 1}" title="strike it, or run along the bars" style="${place(b)};${raised(L, 13)}"><i></i></button>`).join('')}</div>
    <button class="cap k-vibes" data-toggle="${q('vibes')}" aria-label="vibraphone plays along" title="does the vibraphone play by itself, or are the bars yours?" style="${key('mute')}">plays</button>
    <button class="cap k-break" style="${key('break')}" title="the next bar: one hit together, then silence until the drums roll back in">break</button>
    <button class="cap k-solo" data-do="solokey" style="${key('solo')}" title="from the next bar: eight bars for the next player">solo</button>
    ${around(L, 'tune', Object.keys(TUNES), 26)}${around(L, 'beat', Object.keys(BEATS), 26)}${around(L, 'who', WHO, 26)}${number('ETHIO JAZZ BAND', n, 'left:456px;top:42px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, still = matchMedia('(prefers-reduced-motion: reduce)'), shell = $('.shell'), M = L.margin, box = Object.fromEntries([...el.querySelectorAll('.spk')].map(b => [b.getAttribute('aria-label'), b]));
    for (const k of ['tune', 'beat', 'who']) pick(el, inst, k);
    for (const c of el.querySelectorAll('.cutout')) { c.style.backgroundImage = `url("${shell.src}")`; c.style.backgroundSize = `${L.size[0] + M.left + M.right}px ${L.size[1] + M.top + M.bottom}px`; c.style.backgroundPosition = `${-(M.left + +c.dataset.x)}px ${-(M.top + +c.dataset.y)}px`; }
    const pieces = NAMES.map(k => [...(box[k]?.querySelectorAll('.cutout') ?? [])]), heat = NAMES.map(k => box[k]?.querySelector('.heat')), okeys = [...el.querySelectorAll('.okey')], vbars = [...el.querySelectorAll('.vbar')], glows = vbars.map(b => b.firstElementChild), glow = Array(15).fill(0), press = Array(okeys.length).fill(0), move = [0, 0, 0, 0, 0], drawn = {};
    const set = (key, node, prop, v) => { if (drawn[key] !== v) { drawn[key] = v; node.style[prop] = v; } }, awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };
    const ready = () => { if (!awake()) return false; if (p.on.value) return true; host.say('the band is off', 'the footswitch starts it', 2200); return false; }, light = b => { b.classList.add('busy'); setTimeout(() => b.classList.remove('busy'), 500); };
    $('.k-break').addEventListener('click', e => { if (ready()) { inst.dev.stops(); light(e.currentTarget); } });
    $('.k-solo').addEventListener('click', e => { if (ready()) { const who = inst.dev.give(); light(e.currentTarget); if (who) host.say(`solo: ${PLAYERS[who].label}`, 'from the next bar', 2200); else host.say('nobody is left to solo', 'bring horns, chords or vibraphone back', 2600); } });
    // striking bars: a press, a run along them with the button down, or enter
    let last = -1; // a quick run skips places: the bars in between are struck too
    const hit = n => { if (n === last) return; const way = last < 0 ? 0 : Math.sign(n - last), from = last < 0 ? n : last + way, far = Math.abs(n - from); last = n; for (let k = 0; k <= far; k++) inst.dev?.strike(from + k * way, 0.8, k * Math.min(0.022, 0.12 / (far + 1))); }, bars = $('.bars');
    bars.addEventListener('pointerdown', e => {
      const b = e.target.closest('.vbar'); if (e.button || !b || !awake()) return; last = -1; hit(+b.dataset.n);
      const on = m => { const u = document.elementFromPoint(m.clientX, m.clientY)?.closest?.('.vbar'); if (u && bars.contains(u)) hit(+u.dataset.n); else last = -1; }, off = () => { removeEventListener('pointermove', on); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); };
      addEventListener('pointermove', on); addEventListener('pointerup', off); addEventListener('pointercancel', off);
    });
    bars.addEventListener('keydown', e => { const b = e.target.closest('.vbar'); if (e.key === 'Enter' && b && !e.repeat && awake()) { last = -1; hit(+b.dataset.n); } });
    let then = 0, lead = null;
    $('.count').paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, s = d?.seen, dt = Math.max(0, Math.min(0.1, (now - then) / 1000)), z = w / L.screen.w, W = L.screen.w, H = L.screen.h, calm = still.matches ? 0.25 : 1; then = now;
      const step = host.heardStep?.() ?? -1, at = d && step >= 0 && p.on.value ? d.now(step) : null;
      NAMES.forEach((k, i) => {
        const want = s && d ? Math.min(1, s.lv[i] * PUMP[i]) : 0; move[i] += (want - move[i]) * (1 - Math.exp(-dt / (want > move[i] ? 0.012 : 0.09))); const v = Math.round(move[i] * 60) / 60;
        if (i === 1) pieces[1].forEach((c, n) => set('s' + n, c, 'transform', v > 0.03 ? `translateY(${(Math.sin(now * 0.11 + n * 2) * v * 2.2 * calm).toFixed(1)}px)` : ''));
        else pieces[i].forEach((c, n) => set(k + n, c, 'transform', `scale(${(1 + v * (i ? 0.09 : 0.06) * calm).toFixed(3)})`));
        if (heat[i]) set('h' + i, heat[i], 'opacity', (v * 0.8).toFixed(2));
      });
      const ac = d?.ac, t = ac ? ac.currentTime - (ac.outputLatency || 0) : 0; if (d) for (const q of d.shown) if (!q.done && q.t <= t) { q.done = true; const n = d.barOf(q.hz); if (q.keys) press[((n % 10) + 10) % 10] = 1; else if (glow[n] !== undefined) glow[n] = Math.min(1, 0.45 + q.g * 0.6); }
      const g = Math.exp(-dt * 4.5), f = Math.exp(-dt * 9); glow.forEach((v, n) => { glow[n] = v < 0.02 ? 0 : v * g; set('v' + n, glows[n], 'opacity', glow[n].toFixed(2)); }); press.forEach((v, n) => { press[n] = v < 0.02 ? 0 : v * f; set('k' + n, okeys[n], 'opacity', (press[n] * 0.8).toFixed(2)); });
      if (at?.solo !== lead) { lead = at?.solo; for (const k in box) box[k].classList.toggle('leads', k === lead); } const off = !p.vibes.value; if (off !== drawn.off) { drawn.off = off; bars.classList.toggle('off', off); }
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#0d0908'; cx.fillRect(0, 0, W, H); cx.textBaseline = 'middle'; cx.font = '9px "entoto label"'; cx.textAlign = 'left'; cx.fillStyle = '#ffc650'; cx.fillText(p.tune.option.toUpperCase(), 7, 10.5);
      cx.textAlign = 'right'; cx.fillStyle = '#e27a5c'; cx.fillText(!at ? '' : at.stops ? 'BREAK!' : at.solo ? at.solo.toUpperCase() + ' SOLO' : 'THE TUNE', W - 7, 10.5);
      for (let i = 0; i < 8; i++) { const x = 7 + i * (W - 11) / 8, bw = (W - 11) / 8 - 3, on = at && i === at.bar; cx.fillStyle = '#3a241c'; cx.fillRect(x, 20, bw, 4); if (at && i <= at.bar) { cx.fillStyle = at.solo ? '#4fc08d' : '#ffc650'; cx.fillRect(x, 20, on ? bw * ((step % 16) + 1) / 16 : bw, 4); } }
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
