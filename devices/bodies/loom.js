// LOOM by Tenger: in the window the cloth grows row by row and goes up round the roller. A thread that is lifted shows, the others lie under the coloured weft; the notes just played glow.
// Below it hang the threads: drag across them to pluck, click a weight to pull that thread out. The grid says which threads each pedal lifts; a pedal held down weaves its own row.
import { makeBody } from './body.js';
import { number, place, plays, raised } from './names.js';
import { Loom, GROUPS, HOME_RATE, WEAVES, newWeave, weaveOf } from '../loom.js';

const WEFT = ['#c2402e', '#e2a02c', '#23868a', '#35549c'], WARP = '#ece0c6', ROW = 11, FELL = 188, WEIGHT = 246, dim = (hex, k) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join()})`;
export default await makeBody('loom', [24, 16], {
  extra: (L, n) => {
    const { x, y, step, w, h, lift } = L.treadles, [dx, dy] = [-L.view.side * lift * 0.7, L.view.top * lift * 0.7], [x0, y0, x1, y1] = L.extras[0].rect;
    return `<hb-screen class="cloth" title="the cloth: every row is a step, threads on the left are low notes · drag across the hanging threads to pluck them · click a weight to pull that thread out" style="${place(L.cloth)}"></hb-screen>
    <span class="shuttle" style="left:${L.cloth.x}px;top:${L.cloth.y + FELL - 13}px;width:${x1 - x0}px;height:${y1 - y0}px"></span>
    <hb-screen class="lifts" tabindex="0" role="group" aria-label="which threads each pedal lifts: arrow keys choose a place, enter switches it" title="which threads each pedal lifts: a column for each pedal · click or drag" style="${place(L.grid)}"></hb-screen>
    ${Array.from({ length: 8 }, (_, i) => { const px = x + step * (i + 0.5) - w / 2 + dx, py = y + dy; return `<button class="treadle" data-i="${i}" data-x="${px}" data-y="${py}" aria-label="pedal ${i + 1}" title="hold it: the loom weaves with this pedal for as long as you do" style="left:${px}px;top:${py}px;width:${w}px;height:${h}px"><i></i></button>`; }).join('')}
    ${L.buttons.map(b => `<button class="loomkey" data-do="${b.id}" title="${{ rows: 'plays whole rows: every thread that goes up is plucked, as small chords', pattern: 'plays one melody that follows the shapes in the cloth, with a lower second voice', next: 'goes on to the next of eight weaves', new: 'makes up a weave of its own' }[b.id]}" style="${place(b)};${raised(L, b.lift)}"><span>${b.label}</span></button>`).join('')}
    <div class="woven" style="left:170px;top:419px;width:230px"></div><div class="plays" style="left:400px;top:419px;width:165px"></div>${number('LOOM', n, 'left:580px;top:437px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, M = L.margin, shell = $('.shell'), feet = [...el.querySelectorAll('.treadle')], cloth = $('.cloth'), grid = $('.lifts'), boat = $('.shuttle'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    for (const k of feet) { k.style.backgroundImage = `url("${shell.src}")`; k.style.backgroundSize = `${L.size[0] + M.left + M.right}px ${L.size[1] + M.top + M.bottom}px`; k.style.backgroundPosition = `${-(M.left + +k.dataset.x)}px ${-(M.top + +k.dataset.y)}px`; }
    boat.style.backgroundImage = `url("${new URL('./loom/shuttle.webp', import.meta.url).href}")`;
    const plan = Object.assign(Object.create(Loom.prototype), { p });       // works out rows without a sound engine, for the cloth of a loom that rests
    const live = () => (inst.on() && p.on.value ? inst.dev : null);

    // names
    const told = $('.plays'), follow = () => { plays(told, host, inst.id, 'plug it into a synth'); told.classList.toggle('lost', !host.seqTarget(inst.id)); };
    host.addEventListener('change', follow); inst.unsubs.push(() => host.removeEventListener('change', follow)); follow();
    const named = () => { $('.woven').textContent = weaveOf(p) ?? 'your own weave'; }; for (const k of ['threads', 'pedals', ...feet.map((_, i) => `p${i + 1}`)]) inst.unsubs.push(p[k].on(named)); named();
    const mode = () => ['rows', 'pattern'].forEach((k, i) => $(`[data-do="${k}"]`).setAttribute('aria-pressed', p.mode.base === i)); inst.unsubs.push(p.mode.on(mode)); mode();

    // keys
    const play = m => { if (p.mode.base === m) return; if (p.rate.base === HOME_RATE[p.mode.base]) p.rate.set(HOME_RATE[m], 'ui'); p.mode.set(m, 'ui'); };      // the length of a row goes along, unless it was changed
    const take = ([t, d, bits]) => { p.threads.set(t, 'ui'); p.pedals.set(d, 'ui'); bits.forEach((v, i) => p[`p${i + 1}`].set(v, 'ui')); };
    const acts = { rows: () => play(0), pattern: () => play(1), new: () => take(newWeave()), next: () => { const all = Object.keys(WEAVES); take(WEAVES[all[(all.indexOf(weaveOf(p)) + 1) % all.length]]); } };
    for (const b of el.querySelectorAll('.loomkey')) b.addEventListener('click', acts[b.dataset.do]);
    let foot = null; const tread = k => { if (k === foot) return; foot = k; if (inst.dev) inst.dev.hand = k ? +k.dataset.i : null; };
    for (const k of feet) {
      k.addEventListener('pointerdown', e => { if (e.button) return; if (!live()) host.say(...(p.on.value ? ['press space', 'to start'] : ['the loom is off', 'switch it ON first'])); k.setPointerCapture(e.pointerId); tread(k); });
      k.addEventListener('pointermove', e => { if (!foot || !k.hasPointerCapture(e.pointerId)) return; const o = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.treadle'); if (o && el.contains(o)) tread(o); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) k.addEventListener(ev, () => tread(null));
      k.addEventListener('keydown', e => { if (e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); tread(k); } }); k.addEventListener('keyup', e => { if (e.code === 'Enter') tread(null); });
    }

    // the grid: a column per pedal, the first group at the bottom
    let at = [0, 0], over = null, paint = null; const G = L.grid;
    const spot = e => { const b = grid.getBoundingClientRect(), c = Math.floor((e.clientX - b.x) / b.width * 8), r = GROUPS - 1 - Math.floor((e.clientY - b.y) / b.height * GROUPS); return c >= 0 && c < 8 && r >= 0 && r < GROUPS ? [c, r] : null; };
    const has = ([c, r]) => p[`p${c + 1}`].base >> r & 1, put = ([c, r], v) => { const q = p[`p${c + 1}`]; q.set(v ? q.base | 1 << r : q.base & ~(1 << r), 'ui'); at = [c, r]; };
    grid.addEventListener('pointerdown', e => { const q = !e.button && spot(e); if (!q) return; grid.setPointerCapture(e.pointerId); paint = !has(q); put(q, paint); });
    grid.addEventListener('pointermove', e => { over = spot(e); if (paint != null && over && has(over) != paint) put(over, paint); });
    grid.addEventListener('pointerleave', () => { over = null; }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) grid.addEventListener(ev, () => { paint = null; });
    grid.addEventListener('keydown', e => {
      const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code]; if (!go && e.code !== 'Enter') return; e.preventDefault(); e.stopPropagation();
      if (go) at = [(at[0] + go[0] + 8) % 8, (at[1] + go[1] + 8) % 8]; else put(at, !has(at));
    });
    grid.paint = (cx, w) => {
      const z = w / G.w, cw = G.w / 8, rh = G.h / GROUPS, d = live(), row = d?.log.at(-1), now = foot ? +foot.dataset.i : row?.pedal; cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#140c0a'; cx.fillRect(0, 0, G.w, G.h);
      for (let c = 0; c < 8; c++) for (let r = 0; r < GROUPS; r++) {
        const on = has([c, r]), x = c * cw + 2, y = (GROUPS - 1 - r) * rh + 2, here = c === now, hover = over?.[0] === c && over[1] === r; cx.fillStyle = on ? (here ? '#fff3cf' : '#d8c39a') : here ? '#5a2a1c' : hover ? '#4a2a20' : '#2a1814'; cx.beginPath(); cx.roundRect(x, y, cw - 4, rh - 4, 3); cx.fill();
        if (on) { cx.fillStyle = here ? '#e2a02c' : '#9a7a4c'; cx.fillRect(x + 4, y + (rh - 4) / 2 - 1, cw - 12, 2); }
        if (document.activeElement === grid && at[0] === c && at[1] === r) { cx.strokeStyle = '#fff'; cx.lineWidth = 1; cx.strokeRect(x - 1, y - 1, cw - 2, rh - 2); }
      }
      cx.setTransform(1, 0, 0, 1, 0, 0); feet.forEach((k, i) => k.classList.toggle('down', i === now && (!!d || !!foot)));
    };

    // the threads: plucked by dragging, pulled out at their weights
    const C = L.cloth, swing = new Float32Array(32), which = e => { const b = cloth.getBoundingClientRect(), n = p.width.value, i = Math.floor((e.clientX - b.x) / b.width * n); return { i: i >= 0 && i < n ? i : -1, y: (e.clientY - b.y) / b.height * C.h }; };
    let strum = null, mouse = null; const pluck = i => {      // every thread on the way, also when the hand is fast
      if (i < 0 || i === strum) return; const way = strum == null ? 0 : Math.sign(i - strum), many = strum == null ? 1 : Math.abs(i - strum);
      for (let k = many - 1; k >= 0; k--) { const j = i - way * k; if (inst.dev?.pluck(j, (many - 1 - k) * 0.012)) swing[j] = 1; } strum = i;
    };
    cloth.addEventListener('pointerdown', e => {
      const q = which(e); if (e.button || q.i < 0) return; if (q.y > WEIGHT - 12) { p.pulled.set(p.pulled.base ^ 1 << q.i, 'ui'); return; }
      if (q.y < FELL) return; if (!inst.on() || !host.running) { host.say('press space', 'to start'); return; } cloth.setPointerCapture(e.pointerId); strum = null; pluck(q.i);
    });
    cloth.addEventListener('pointermove', e => { mouse = which(e); if (strum != null) pluck(mouse.i); }); cloth.addEventListener('pointerleave', () => { mouse = null; }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) cloth.addEventListener(ev, () => { strum = null; });

    let then = 0, seen = -1;
    cloth.paint = (cx, w, h, u, ms) => {
      const d = live(), z = w / C.w, dt = Math.max(0, Math.min(0.1, (ms - then) / 1000)), log = d?.log ?? [], newest = log.at(-1), n = p.width.value, cw = C.w / n, now = d ? d.ac.currentTime : 0; then = ms;
      const long = d && log.length > 1 ? Math.max(0.03, newest.t - log.at(-2).t) : 0.3, into = newest ? Math.max(0, (now - newest.t) / long) : 1, slide = calm.matches ? 1 : Math.min(1, into * 1.6);
      if (newest && newest.no !== seen) { seen = newest.no; for (const i of newest.hit) swing[i] = 1; }
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#17100d'; cx.fillRect(0, 0, C.w, C.h);
      // a row: weft over the threads that stay down, warp where they are up
      const draw = (q, y, a, glow) => {
        const m = C.w / q.n, col = WEFT[q.turn]; cx.globalAlpha = a; cx.fillStyle = dim(col, 0.92); cx.fillRect(0, y, C.w, ROW); cx.fillStyle = dim(col, 0.6); cx.fillRect(0, y + ROW - 2, C.w, 2); cx.fillStyle = dim(col, 1.18); cx.fillRect(0, y + 2, C.w, 2);
        for (let i = 0; i < q.n; i++) {
          if (q.pulled >> i & 1) { cx.fillStyle = dim(col, 0.45); cx.fillRect(i * m, y, m, ROW); continue; }
          if (q.up >> i & 1) { cx.fillStyle = '#8d8064'; cx.fillRect(i * m, y, m, ROW); cx.fillStyle = WARP; cx.fillRect(i * m + 1.5, y, m - 3, ROW); cx.fillStyle = '#fffaf0'; cx.fillRect(i * m + m * 0.3, y, m * 0.2, ROW); }
          else { cx.fillStyle = 'rgba(20, 6, 0, .3)'; cx.fillRect(i * m, y, 1.2, ROW); }
          if (glow > 0.01 && q.hit.includes(i)) { cx.globalAlpha = a * glow; cx.fillStyle = '#ffd35a'; cx.shadowColor = '#ffb52e'; cx.shadowBlur = 12 * z; cx.fillRect(i * m, y - 1, m, ROW + 2); cx.shadowBlur = 0; cx.globalAlpha = a; }
        }
        cx.globalAlpha = 1;
      };
      const many = Math.ceil(FELL / ROW) + 1;
      if (d) for (let k = 0; k < many && k < log.length; k++) { const q = log.at(-1 - k); draw(q, FELL - (k + slide) * ROW, k ? 1 : Math.min(1, into * 4), Math.exp(-Math.max(0, now - q.t) / 0.35)); }
      else for (let k = 0; k < many; k++) { const r = many - k; draw({ n, up: plan.row(r), turn: 0, pulled: p.pulled.value, hit: [] }, FELL - (k + 1) * ROW, 0.72, 0); }
      cx.fillStyle = 'rgba(0, 0, 0, .4)'; cx.fillRect(0, 0, C.w, 5); cx.fillStyle = 'rgba(0, 0, 0, .25)'; cx.fillRect(0, 5, C.w, 6);
      cx.fillStyle = '#17100d'; cx.fillRect(0, FELL, C.w, C.h - FELL);
      // the threads that hang below, their weights at the end
      const up = d && newest ? newest.up : 0;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * cw, out = p.pulled.value >> i & 1, near = mouse?.i === i && mouse.y > FELL, lift = up >> i & 1; swing[i] *= Math.exp(-dt / 0.22);
        if (!out) { const s = calm.matches ? 0 : swing[i] * 3.2 * Math.sin(ms / 1000 * (70 - i)); cx.strokeStyle = swing[i] > 0.05 ? '#ffd98a' : lift ? '#f6ecd4' : near ? '#d9c9a4' : '#93866d'; cx.lineWidth = lift ? 2.4 : 1.6; cx.beginPath(); cx.moveTo(x, FELL); cx.quadraticCurveTo(x + s * 2, (FELL + WEIGHT) / 2, x, WEIGHT - 6); cx.stroke(); }
        cx.fillStyle = out ? '#4b3a30' : near && mouse.y > WEIGHT - 12 ? '#ffd98a' : ['#c98a4a', '#b9763c'][i % 2]; cx.beginPath(); cx.ellipse(x, WEIGHT + (out ? 5 : lift ? -2 : 0), Math.min(6, cw * 0.36), 6.5, 0, 0, Math.PI * 2); cx.fill(); cx.fillStyle = '#17100d'; cx.beginPath(); cx.arc(x, WEIGHT - 2 + (out ? 5 : lift ? -2 : 0), 1.4, 0, Math.PI * 2); cx.fill();
      }
      cx.setTransform(1, 0, 0, 1, 0, 0);
      // the shuttle goes to and fro, never faster than the eye follows
      const show = d && newest && !calm.matches && now - newest.t < 4 ? 1 : 0; boat.style.opacity = show;
      if (show) { const k = Math.max(1, Math.ceil(0.3 / long)), f = ((newest.no + Math.min(1, into)) / k) % 2, x = f < 1 ? f : 2 - f, ease = x * x * (3 - 2 * x); boat.style.transform = `translate(${(-6 + ease * (C.w - 78)).toFixed(1)}px, 0)`; }
    };
  },
});
