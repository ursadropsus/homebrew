// PIANO ROLL by Casa Lumen: the paper runs from the upper spool over a brass bar onto the lower one. It is drawn here, and its holes are holes: the bar in the body's picture shows through them.
// A column is a key of the piano (low on the left), a hole is as long as the key is held; what DREAM adds has a blue edge, and the thin red line on the left is the pedal.
// Below: the whole piece as a line of phrases, as high as they are loud; a click goes there. While bars are held they are lit there, and a click holds others.
import { makeBody } from './body.js';
import { number, place, plays, raised } from './names.js';
import { barsIn, holding, phraseOf, resting } from '../roll.js';
import { PIECES } from '../rollplay.js';

const CHARM = L => { const [x, y, x1, y1] = L.extras[0].rect; return { x, y, w: x1 - x, h: y1 - y }; };
const TIPS = { start: 'winds the paper back to the first bar', hold: 'the bar that is playing goes round and round, on the beat · again: the piece goes on from there' };

export default await makeBody('roll', [24, 18], {
  extra: (L, n) => `<hb-screen class="rollpaper" style="${place(L.window)}"></hb-screen>
    <button class="rolljump" style="${place(L.map)}" aria-label="where in the piece: left and right go to another phrase" title="the whole piece: click to go to a place"><hb-screen class="rollmap"></hb-screen></button>
    <div class="rollsays" style="${place(L.says)}"><b></b><span></span><span class="rollwho"></span></div>
    ${L.buttons.map(b => `<button class="antkey" data-do="${b.id}" title="${TIPS[b.id]}" ${b.id === 'hold' ? 'aria-pressed="false"' : ''} style="${place(b)};${raised(L, b.lift)}"><span>${b.label}</span></button>`).join('')}
    <button class="lambcharm" data-do="hall" style="${place(CHARM(L))}" aria-pressed="false" aria-label="the lamb: a concert grand in a large hall" title="the lamb: your PIANO becomes a concert grand in a large hall · again: as it was · it hangs at bar 27, the one Lamb's Angelica goes round in"><img alt="" draggable="false" src="${new URL('roll/lamb.webp', import.meta.url)}"></button>
    ${number('PIANO ROLL', n, 'left:588px;top:484px')}`,
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), W = L.window, P = L.paper, S = L.spools, B = L.bar, wide = P.w / P.keys, PX = (B.y - S.top) / 4.6, calm = matchMedia('(prefers-reduced-motion: reduce)');
    const says = $('.rollsays'), told = $('.rollwho'), jump = $('.rolljump'), piece = () => PIECES[p.piece.base] ?? PIECES[0]; let shown = '', key = '', rest = [], wind = 0, pos = 0, then = 0;
    const follow = () => { plays(told, host, inst.id, 'plug it into a piano'); told.classList.toggle('lost', !host.seqTarget(inst.id)); }; follow(); host.addEventListener('links', follow); inst.unsubs.push(() => host.removeEventListener('links', follow));

    // ---------- to another place ----------
    const at = () => Math.min(inst.opts.place ?? 0, piece().phrases.length - 1);
    const go = i => { i = Math.max(0, Math.min(piece().phrases.length - 1, i)); const by = i - at(); inst.dev?.go(i); inst.opts.place = i; if (!calm.matches) wind += (Math.sign(by) || -1) * Math.min(900, 160 + Math.abs(by) * 40); host.changed(); };
    // held: a click picks the bar, a round begins there on the next beat
    const goBar = b => { const T = piece(), many = p.bars.value; b = Math.max(1, Math.min(barsIn(T) - many + 1, b)); const by = b - (inst.opts.bar ?? 1), i = phraseOf(T, b); inst.opts.bar = b; inst.opts.place = i; inst.dev?.go(i); if (!calm.matches) wind += (Math.sign(by) || -1) * Math.min(900, 120 + Math.abs(by) * 30); host.changed(); };
    const barAt = e => { const b = jump.getBoundingClientRect(); return 1 + Math.floor((e.clientX - b.left) / b.width * barsIn(piece())); }, first = () => holding(p, inst.opts)[0] + 1;
    const phraseAt = e => { const b = jump.getBoundingClientRect(), all = piece().phrases, x = (e.clientX - b.left) / b.width * (all.at(-1)[0] + all.at(-1)[1]), i = all.findIndex(([a, n]) => x < a + n); return i < 0 ? all.length - 1 : i; };
    jump.addEventListener('click', e => { if (e.detail) p.hold.value ? goBar(barAt(e)) : go(phraseAt(e)); });
    jump.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); p.hold.value ? goBar(first() + d) : go(at() + d); });
    $('[data-do="start"]').addEventListener('click', () => (p.hold.value ? goBar(1) : go(0)));
    const lamb = $('.lambcharm'), its = () => { lamb.hidden = p.piece.base !== 0; }, warm = () => { lamb.setAttribute('aria-pressed', !!p.hall.value); lamb.classList.toggle('warm', !!p.hall.value); }; inst.unsubs.push(p.piece.on(its), p.hall.on(warm)); its(); warm();
    // the lamb: the PIANO it plays becomes the grand, in a large hall. A second click: the piano that was there before. The place in the piece stays
    lamb.addEventListener('click', () => {
      const pianos = host.seqTargets(inst.id).map(to => host.behind(to)).filter(to => to?.type === 'pianos'), on = !p.hall.value; if (on && !pianos.length) { host.say?.('it needs a PIANO', 'plug the roll into one'); return; }
      if (on) { inst.opts.upright = pianos.some(to => !to.p.kind.base); for (const to of pianos) if (!to.p.kind.base) to.p.kind.set(1, 'ui'); } else if (inst.opts.upright) { for (const to of pianos) to.p.kind.set(0, 'ui'); delete inst.opts.upright; } p.hall.set(on ? 1 : 0, 'ui'); host.changed();
    }); let home = false;
    const keep = $('[data-do="hold"]'), lit = () => keep.setAttribute('aria-pressed', !!p.hold.value); keep.addEventListener('click', () => { p.hold.set(p.hold.value ? 0 : 1); host.changed(); }); inst.unsubs.push(p.hold.on(lit)); lit();

    // ---------- the paper ----------
    const sheets = () => { const d = inst.dev; if (d?.sheets.length) return d.sheets; const dur = 15 / host.tempo.value, k = [p.piece.base, inst.opts.place ?? 0, p.free.value.toFixed(2), ...(p.hold.value ? [inst.opts.bar, p.bars.value, p.breath.value.toFixed(2), p.pace.value.toFixed(2), dur] : [])].join(); if (k !== key) { key = k; rest = resting(p, at(), inst.opts, dur); } return rest; };
    $('.rollpaper').paint = (cx, w, h, u, ms) => {
      const dt = Math.min(0.1, (ms - then) / 1000); then = ms; const d = inst.dev, live = d?.sheets.length ? d : null, goal = live ? (host.running && live.upto != null ? live.at(live.ac.currentTime - (live.ac.outputLatency || 0)) : live.pos) : 0; pos = goal; wind *= Math.exp(-dt * 7); if (Math.abs(wind) < 0.3) wind = 0;
      const z = w / W.w, x0 = P.x, Y = t => B.y + wind - (t - pos) * PX, list = sheets(), X = k => x0 + (k - P.low + 0.5) * wide; cx.setTransform(z, 0, 0, z, -W.x * z, -W.y * z);
      const shadow = cx.createLinearGradient(x0 + P.w, 0, x0 + P.w + 7, 0); shadow.addColorStop(0, 'rgba(0,0,0,.45)'); shadow.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = shadow; cx.fillRect(x0 + P.w, S.top, 7, S.bottom - S.top);
      const r = S.r + 0.5, top = S.top - r, low = S.bottom + r; cx.fillStyle = '#dccba2'; cx.fillRect(x0, top, P.w, low - top);
      cx.save(); cx.beginPath(); cx.rect(x0, S.top - 4, P.w, S.bottom - S.top + 8); cx.clip(); cx.lineWidth = 1; cx.strokeStyle = 'rgba(120, 84, 40, .13)'; for (let k = 24; k <= 100; k += 12) { cx.beginPath(); cx.moveTo(X(k) - wide / 2, top); cx.lineTo(X(k) - wide / 2, low); cx.stroke(); }
      const seen = [], cut = [];
      for (const q of list) {
        const y0 = Y(q.start), y1 = Y(q.start + q.long); if (y1 > low + 40 || y0 < top - 40) continue;
        cx.strokeStyle = 'rgba(150, 50, 40, .28)'; cx.beginPath(); cx.moveTo(x0, Math.round(y0) + 0.5); cx.lineTo(x0 + P.w, Math.round(y0) + 0.5); cx.stroke();
        cx.strokeStyle = 'rgba(176, 52, 40, .7)'; cx.lineWidth = 1.6; for (const [a, b] of q.pedal) { cx.beginPath(); cx.moveTo(x0 + 4, Y(q.start + a) - 1.5); cx.lineTo(x0 + 4, Y(q.start + b) + 1.5); cx.stroke(); } cx.lineWidth = 1;
        for (const n of q.notes) { if (n.k < P.low || n.k >= P.low + P.keys) continue; const a = Y(q.start + n.t), long = Math.max(5, Math.min(n.long, 6) * PX - 3); if (a < S.top - 8 || a - long > S.bottom + 8) continue; const t = q.start + n.t; cut.push([X(n.k), a, long, n]); if (host.running && live && p.on.value && !wind && t <= pos + 0.02 && pos < t + Math.max(0.22, n.long)) seen.push([X(n.k), n.v, pos - t, n.far]); }
      }
      cx.lineCap = 'butt'; for (const [x, y, long, n] of cut) { cx.fillStyle = n.far ? 'rgba(66, 104, 186, .8)' : n.tune ? 'rgba(140, 92, 40, .5)' : 'rgba(140, 100, 56, .28)'; const e = n.far ? 3.6 : 2.7; cx.fillRect(x - e, y - long - e + 1.9, e * 2, long + e * 2 - 3.8); }
      cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = '#000'; for (const [x, y, long] of cut) cx.fillRect(x - 1.8, y - long, 3.6, long);
      cx.globalCompositeOperation = 'destination-over'; for (const [x, y, long] of cut) if (y - long > B.y + B.h / 2 || y < B.y - B.h / 2) { cx.fillStyle = '#1c0a0d'; cx.fillRect(x - 2, y - long, 4, long); }      // away from the bar there's only the dark behind it
      cx.globalCompositeOperation = 'source-over';
      for (const [x, v, age, far] of seen) { const k = Math.exp(-age * 2.4) * (0.5 + v), g = cx.createRadialGradient(x, B.y, 0, x, B.y, 15); g.addColorStop(0, far ? `rgba(84, 132, 255, ${Math.min(1, k)})` : `rgba(255, 158, 30, ${Math.min(1, k)})`); g.addColorStop(1, far ? 'rgba(84, 132, 255, 0)' : 'rgba(255, 140, 20, 0)'); cx.fillStyle = g; cx.fillRect(x - 15, B.y - 15, 30, 30); }
      cx.restore();
      // round the spools: paper turned away from the light above and below
      for (const [y, up] of [[S.top, 1], [S.bottom, 0]]) { const g = cx.createLinearGradient(0, y - r, 0, y + r); for (const [a, c] of [[0, 'rgba(30,16,4,.62)'], [0.14, 'rgba(60,36,12,.24)'], [0.3, 'rgba(255,250,232,.42)'], [0.5, 'rgba(255,250,232,.06)'], [0.72, up ? 'rgba(90,60,24,0)' : 'rgba(80,50,20,.18)'], [1, up ? 'rgba(90,60,24,0)' : 'rgba(24,12,4,.66)']]) g.addColorStop(a, c); cx.fillStyle = g; cx.fillRect(x0, y - r, P.w, r * 2); }
      { const q = list.find(q => pos < q.start + q.whole), bar = q ? Math.floor((q.from + Math.min(0.99, Math.max(0, (pos - q.start) / q.long)) * q.units) / piece().bar) + 1 : 0, is = p.piece.base === 0 && bar === L.charm.bar; if (is !== home) { home = is; lamb.classList.toggle('home', is); } }
      const g = cx.createLinearGradient(0, S.top + r, 0, S.top + r + 16); g.addColorStop(0, 'rgba(60,36,12,.20)'); g.addColorStop(1, 'rgba(60,36,12,0)'); cx.fillStyle = g; cx.fillRect(x0, S.top + r, P.w, 16); cx.setTransform(1, 0, 0, 1, 0, 0);
      const now = list.find(q => pos < q.start + q.whole) ?? list.at(-1), T = piece(), bar = now ? Math.floor((now.from + Math.min(0.99, Math.max(0, (pos - now.start) / now.long)) * now.units) / T.bar) + 1 : 1, b0 = now?.held ? Math.round(now.from / T.bar) + 1 : 0, text = `${T.name}|${b0 ? `holds bar ${b0}${now.held > 1 ? ' to ' + (b0 + now.held - 1) : ''} · ${now.steps / 4} beats` : `Debussy, ${T.year} · bar ${bar}`}`; if (text !== shown) { shown = text; const [a, b] = text.split('|'); says.children[0].textContent = a; says.children[1].textContent = b; }
    };
    $('.rollmap').paint = (cx, w, h) => {
      cx.clearRect(0, 0, w, h); const T = piece(), all = T.phrases, end = all.at(-1)[0] + all.at(-1)[1], list = sheets(), now = list.find(q => pos < q.start + q.whole) ?? list[0], i = now?.i ?? at();
      all.forEach(([s, n, a, b], j) => { const x = s / end * w, x1 = (s + n) / end * w - w / 434, tall = v => h * (1 - Math.min(0.95, 0.12 + v * 1.4)); cx.fillStyle = j === i ? '#ffb52e' : j < i ? '#c99f52' : '#6f5a38'; cx.beginPath(); cx.moveTo(x, h); cx.lineTo(x, tall(a)); cx.lineTo(x1, tall(b)); cx.lineTo(x1, h); cx.fill(); });
      if (now?.held) { cx.fillStyle = 'rgba(255, 236, 190, .5)'; cx.fillRect(now.from / end * w, 0, Math.max(w / 217, now.units / end * w), h); }
      if (now) { const s = now.from, n = now.units, x = (s + Math.max(0, Math.min(1, (pos - now.start) / now.long)) * n) / end * w; cx.fillStyle = '#fff6dc'; cx.fillRect(x - w / 434, 0, w / 217, h); }
    };
  },
});
