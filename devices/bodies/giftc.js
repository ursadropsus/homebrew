// GAMELAN by Lontar. Everything bronze can be struck: gongs, kettles and high keys, with a click or by running along them. What the players strike lights up at the moment it is heard;
// gongs, drums and cymbals are pieces of the body's own picture and move with it. The window shows the round: a mark per note of the core tune, the gongs above their places.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { PIECES, PLAYERS, SPEEDS } from '../giftc.js';

const NAMES = Object.keys(PLAYERS), LAST = 1e9;

export default await makeBody('giftc', [30, 20], {
  extra: (L, n) => {
    const round = (o, cls, i, say, lift, tip) => `<button class="${cls}" data-n="${i}" aria-label="${say}" title="${tip}" style="left:${o.x - o.r}px;top:${o.y - o.r}px;width:${o.r * 2}px;height:${o.r * 2}px;${raised(L, lift)}"><i></i></button>`;
    const cut = (o, k, lift) => `<i class="mv" data-k="${k}" data-x="${o.x - o.r - L.view.side * lift}" data-y="${o.y - o.r + L.view.top * lift}" style="left:${o.x - o.r - L.view.side * lift}px;top:${o.y - o.r + L.view.top * lift}px;width:${o.r * 2}px;height:${o.r * 2}px"></i>`;
    return `<hb-screen class="round" style="${place(L.screen)}"></hb-screen>
    ${L.gongs.map((g, i) => cut({ ...g, r: g.r + 1 }, 'gong' + i, 14)).join('')}${L.skins.map((g, i) => cut(g, 'skin' + i, 10)).join('')}${L.cymbals.map((g, i) => cut(g, 'cym' + i, 11 + i * 4)).join('')}
    <div class="bronze">${L.gongs.map((g, i) => round(g, 'gongbtn', i, `${g.k} gong`, 16, 'strike it')).join('')}${L.kettles.map((k, i) => round(k, 'pot', i, `kettle ${i + 1}`, 18, 'strike it, or run along the row')).join('')}${L.bars.map((b, i) => `<button class="bar" data-n="${i}" aria-label="high key ${i + 1}" title="strike it, or run along the keys" style="${place(b)};${raised(L, 14)}"><i></i></button>`).join('')}</div>
    ${L.low.map((b, i) => `<i class="lowlight" style="${place(b)};${raised(L, 11)}"></i>`).join('')}
    <button class="cap k-stop" style="${place(L.buttons[0])};${raised(L, 9)}" title="the next bar: everybody together, a few hits, and silence between them">break</button>
    ${around(L, 'piece', Object.keys(PIECES), 27)}${around(L, 'speed', SPEEDS, 27)}${number('GAMELAN', n, 'left:470px;top:38px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)], { p } = inst, still = matchMedia('(prefers-reduced-motion: reduce)'), shell = $('.shell'), M = L.margin;
    for (const k of ['piece', 'speed']) pick(el, inst, k);
    const mv = Object.fromEntries($$('.mv').map(c => { c.style.backgroundImage = `url("${shell.src}")`; c.style.backgroundSize = `${L.size[0] + M.left + M.right}px ${L.size[1] + M.top + M.bottom}px`; c.style.backgroundPosition = `${-(M.left + +c.dataset.x)}px ${-(M.top + +c.dataset.y)}px`; return [c.dataset.k, c]; }));
    const lights = { bar: $$('.bar i'), pot: $$('.pot i'), low: $$('.lowlight'), gong: $$('.gongbtn i') }, on = {}, drawn = {}; for (const k in lights) on[k] = lights[k].map(() => 0);
    const swing = Object.fromEntries(Object.keys(mv).map(k => [k, { at: -LAST, g: 0 }])), set = (key, node, prop, v) => { if (drawn[key] !== v) { drawn[key] = v; node.style[prop] = v; } };
    const awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };
    $('.k-stop').addEventListener('click', e => { if (!awake()) return; if (!p.on.value) { host.say('nobody is playing', 'the footswitch starts them', 2200); return; } inst.dev.stops(); const b = e.currentTarget; b.classList.add('busy'); setTimeout(() => b.classList.remove('busy'), 500); });
    // ---------- by hand ----------
    const bronze = $('.bronze'), kind = b => (b.classList.contains('bar') ? 'high' : b.classList.contains('pot') ? 'kettle' : 'gong'); let last = null;
    const hit = b => {
      if (b === last) return; const k = kind(b), n = +b.dataset.n, from = last && kind(last) === k && k !== 'gong' ? +last.dataset.n : n, far = Math.abs(n - from); last = b;
      for (let i = far ? 1 : 0; i <= far; i++) inst.dev?.strike(k, from + Math.sign(n - from) * i, .85, far > 1 ? (i - 1) * Math.min(.022, .1 / far) : 0);      // a quick run skips places: those in between sound too
    };
    bronze.addEventListener('pointerdown', e => {
      const b = e.target.closest('button'); if (e.button || !b || !awake()) return; last = null; hit(b);
      const move = m => { const u = document.elementFromPoint(m.clientX, m.clientY)?.closest?.('.bronze button'); if (u && bronze.contains(u)) hit(u); else last = null; }, off = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); };
      addEventListener('pointermove', move); addEventListener('pointerup', off); addEventListener('pointercancel', off);
    });
    bronze.addEventListener('keydown', e => { const b = e.target.closest('button'); if (e.key === 'Enter' && b && !e.repeat && awake()) { last = null; hit(b); } });
    // ---------- what moves ----------
    let then = 0;
    $('.round').paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, dt = Math.max(0, Math.min(.1, (now - then) / 1000)), ac = d?.ac, t = ac ? ac.currentTime - (ac.outputLatency || 0) : 0, z = w / L.screen.w, W = L.screen.w, H = L.screen.h; then = now;
      if (d) for (const q of d.shown) if (!q.seen && q.t <= t) {
        q.seen = true; if (t - q.t > .3) continue; const near = (k, oct, n) => { let best = -1, far = .4; for (let i = 0; i < n; i++) { const a = Math.abs(12 * Math.log2(d.hz(i - (k === 'kettle' ? 1 : 0), oct) / q.hz)); if (a < far) { far = a; best = i; } } return best; };
        if (q.k === 'high' || q.k === 'mid') { let i = near('high', q.k === 'mid' ? 0 : 1, 10); if (i < 0) for (const o of [0, 2]) if (i < 0) i = near('high', o, 10); if (i >= 0) on.bar[i] = .4 + q.g * .6; } else if (q.k === 'kettle') { const i = near('kettle', 0, 8); if (i >= 0) on.pot[i] = .4 + q.g * .7; }
        else if (q.k === 'low' || q.k === 'deep') { for (let i = 0; i < 5; i++) if (Math.abs((12 * Math.log2(q.hz / d.hz(i))) % 12) < .4 || Math.abs(Math.abs((12 * Math.log2(q.hz / d.hz(i))) % 12) - 12) < .4) on.low[i] = 1; }
        const g = { gong: 'gong0', pur: 'gong1', mong: 'gong2', dag: 'skin0', dug: 'skin0', tut: 'skin1', pak: 'skin1', tek: 'skin1', ceng: 'cym0', cengo: 'cym1' }[q.k]; if (g) { swing[g] = { at: now, g: q.g ?? .8 }; if (g.startsWith('gong')) on.gong[+g[4]] = 1; if (q.k === 'ceng') swing.cym1 = { at: now + 20, g: q.g * .7 }; }
      }
      const fall = { bar: 6, pot: 6, low: 2.2, gong: 1.1 }; for (const k in lights) lights[k].forEach((c, i) => { on[k][i] = on[k][i] < .015 ? 0 : on[k][i] * Math.exp(-dt * fall[k]); set(k + i, c, 'opacity', on[k][i].toFixed(2)); });
      const calm = still.matches ? .2 : 1; for (const k in swing) { const s = swing[k], a = Math.max(0, (now - s.at) / 1000), big = k.startsWith('gong'), long = big ? [1.1, 1.6, 2.4][+k[4]] : 9, v = a < 7 ? Math.exp(-a * long) * s.g * calm : 0; set('m' + k, mv[k], 'transform', v < .02 ? '' : big ? `translate(${(Math.sin(a * 5.2) * 3.4 * v).toFixed(2)}px,0) scale(${(1 + .012 * v * Math.sin(a * 46)).toFixed(4)})` : k.startsWith('cym') ? `rotate(${(Math.sin(a * 60) * 5 * v).toFixed(2)}deg)` : `scale(${(1 + .07 * v).toFixed(3)})`); }
      // the round
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#110605'; cx.fillRect(0, 0, W, H); cx.textBaseline = 'middle'; cx.font = '9px "m3 label"'; cx.textAlign = 'left'; cx.fillStyle = '#f0c35a'; cx.fillText(p.piece.option.toUpperCase(), 7, 10); cx.textAlign = 'right'; cx.fillStyle = '#c8573c';
      const s = host.heardStep?.() ?? -1, unit = s < 0 ? -1 : p.speed.value === 0 ? s / 2 : p.speed.value === 2 ? s * 2 : s, core = PIECES[p.piece.option].core, at = d && unit >= 0 && p.on.value ? d.place(Math.floor(unit)) : null; cx.fillText(!at ? 'RESTING' : d.breaking(Math.floor(unit)) ? 'BREAK!' : `ROUND ${at.round + 1}`, W - 7, 10);
      const x0 = 8, step = (W - 16) / core.length; core.forEach((c, i) => { const x = x0 + step * (i + .5), y = H - 6 - (c + 1) * 2.1, here = at && at.beat === i; cx.fillStyle = here ? '#ffe9ac' : at && i < at.beat ? '#c98f35' : '#6d3a22'; cx.beginPath(); cx.arc(x, y, here ? 2.7 : 1.7, 0, 7); cx.fill(); if (i % (core.length / 4) === 0) { cx.fillStyle = i ? '#8c2f20' : '#e0a93f'; cx.fillRect(x - step / 2, H - 21, i ? 1 : 1.6, 18); } }); cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
