// BROKEN BEAT by Casa Lumen: a round of the beat as a clock. Outside the kicks, inside them the snares, on the rim the hats; what stands in for a hit has a colour of its own, and the turn is a
// row of arcs that grow as it slows down. The line in the middle is the swell. It shows the round that plays (resting: the first one), so what will come can be seen before it is heard.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { Broken, COLOURS, ROUNDS } from '../broken.js';

const TAU = Math.PI * 2, mod = (a, n) => ((a % n) + n) % n, INK = ['', '127, 178, 255', '255, 125, 142', '140, 240, 214', '255, 214, 92', '204, 164, 255'];
const SAYS = { wood: 'a knock', clank: 'metal', tin: 'tin', glass: 'glass', three: 'staggered three', toms: 'three toms', bits: 'three in pixels', clap: 'a clap', crushed: 'crushed', pixels: 'pixels', zap: 'a zap', dust: 'dust', scratch: 'a scratch', back: 'backwards', held: 'a hall is held', chord: 'a chord is held', turn: 'the turn' };
const TIPS = { turn: 'a long turn, early: it begins when four beats of this round are left, or on the next beat if there are fewer', other: 'other guests: other places, other sounds' };

export default await makeBody('broken', [20, 13], {
  extra: (L, n) => `<hb-screen class="bbdial" style="${place(L.dial)}"></hb-screen><div class="bbsays" style="${place(L.dial)}"><b></b><span></span></div>
    ${L.buttons.map(b => `<button class="antkey" data-do="${b.id}" title="${TIPS[b.id]}" style="${place(b)};${raised(L, b.lift)}"><span>${b.label}</span></button>`).join('')}
    ${number('BROKEN BEAT', n, 'left:510px;top:336px')}`,
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), [big, small] = $('.bbsays').children, R = L.dial.w / 2; let key = '', rest = null, told = '', said = '', until = 0;
    $('[data-do="turn"]').addEventListener('click', () => { if (!inst.dev || !host.running) { host.say?.('press space', 'start the sound first'); return; } inst.dev.turnSoon(); });
    $('[data-do="other"]').addEventListener('click', () => { p.seed.set(1 + Math.floor(Math.random() * 999), 'ui'); host.changed(); });
    // a rack that rests shows how it begins
    const still = () => { const N = [36, 32][p.round.value], k = [N, p.swaps.value, p.turns.value, p.seed.value].join(); if (k !== key) { key = k; const x = Object.create(Broken.prototype); x.p = p; rest = { ...x.at(3, N), N, r: 3 }; } return rest; };
    const push = (k, r, N) => Broken.prototype.push.call({ p }, k, r, N);
    $('.bbdial').paint = (cx, w, h) => {
      const d = inst.dev, on = d && host.running && p.on.value, t = d ? d.ac.currentTime - (d.ac.outputLatency || 0) : 0, q = (on && d.now) || still(), N = q.N, z = w / (R * 2), A = k => k / N * TAU - Math.PI / 2; cx.setTransform(z, 0, 0, z, R * z, R * z); cx.clearRect(-R, -R, R * 2, R * 2);
      const pos = on ? mod(host.position(t) - d.origin, N) : -1, glow = cx.createRadialGradient(0, 0, 10, 0, 0, R); glow.addColorStop(0, 'rgba(48, 72, 140, .55)'); glow.addColorStop(1, 'rgba(10, 16, 34, 0)'); cx.fillStyle = glow; cx.beginPath(); cx.arc(0, 0, R - 2, 0, TAU); cx.fill();
      cx.fillStyle = 'rgba(214, 226, 255, .2)'; for (let k = 0; k < N; k++) { const a = A(k), b = k % 4 === 0; cx.beginPath(); cx.arc(Math.cos(a) * (R - 8), Math.sin(a) * (R - 8), b ? 1.9 : 1, 0, TAU); cx.fill(); }
      cx.beginPath(); for (let k = 0; k <= N; k += 0.5) { const a = A(k), r = 30 + 26 * push(k % N, q.r, N); cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.closePath(); cx.fillStyle = 'rgba(217, 164, 65, .09)'; cx.fill(); cx.strokeStyle = 'rgba(217, 164, 65, .55)'; cx.lineWidth = 1.2; cx.stroke();
      // what was heard lately, by step: how long ago
      const age = new Map(); if (on) for (const [at, k, kind, name] of d.log) { const x = t - at; if (x < 0 || x > 1.6) continue; const id = `${kind}${kind === 'hat' ? k : Math.round(k)}`; age.set(id, Math.min(x, age.get(id) ?? 9)); if ((kind === 'x' || kind === 'turn') && SAYS[name] && x < 0.1) { said = SAYS[name]; until = t + 1.1; } }
      const lit = (id, k) => { const x = age.get(id), was = pos >= 0 && k <= pos; return x != null ? Math.exp(-x * 6) : was ? -0.25 : 0; };
      const dot = (k, r, size, ink, id) => { const a = A(k), l = lit(id, k), e = Math.max(0, l), x = Math.cos(a) * r, y = Math.sin(a) * r; if (e > 0.05) { cx.fillStyle = `rgba(${ink}, ${0.35 * e})`; cx.beginPath(); cx.arc(x, y, size * (1.6 + 1.2 * e), 0, TAU); cx.fill(); } cx.fillStyle = `rgba(${ink}, ${Math.min(1, 0.62 + l)})`; cx.beginPath(); cx.arc(x, y, size * (1 + 0.45 * e), 0, TAU); cx.fill(); };
      for (const [k, x] of age) if (k.startsWith('hat')) { const a = A(+k.slice(3)); cx.fillStyle = `rgba(255, 240, 206, ${Math.exp(-x * 9)})`; cx.beginPath(); cx.arc(Math.cos(a) * (R - 8), Math.sin(a) * (R - 8), 2.6, 0, TAU); cx.fill(); }
      for (const [k, who, v] of q.hits) if (k < q.end) who === 'k' ? dot(k, 98, 3 + 3.6 * v, '246, 234, 208', 'k' + k) : dot(k, 78, who === 'g' || who === 'r' ? 1.6 + 3 * v : 3 + 3.6 * v, '255, 180, 60', (who === 'g' || who === 'r' ? 'g' : 's') + k);
      for (const [s, name] of Object.entries(q.guests)) { const k = +s, ink = INK[COLOURS[name]]; if (['three', 'toms', 'bits'].includes(name)) for (const j of [0, 1, 2]) dot(k + j * 2 / 3, 78, 5.6 - j, ink, 'x' + k); else if (name === 'pixels') for (const j of [0, 1, 2, 3]) { const a = A(k + j / 2), l = Math.max(0, lit('x' + k, k)); cx.fillStyle = `rgba(${ink}, ${0.6 + 0.4 * l})`; cx.fillRect(Math.cos(a) * (72 + j * 4) - 2.6, Math.sin(a) * (72 + j * 4) - 2.6, 5.2, 5.2); }
        else { if (name === 'held' || name === 'chord') { const l = pos >= k && pos < k + 4 ? 0.75 : 0.28; cx.strokeStyle = `rgba(${ink}, ${l})`; cx.lineWidth = 9; cx.beginPath(); cx.arc(0, 0, 78, A(k + 0.6), A(k + 3.85)); cx.stroke(); } dot(k, 78, 6, ink, 'x' + k); } }
      if (q.turn) { let x = q.turn.at; q.turn.gaps.forEach(g => { const here = pos >= x && pos < x + g, was = pos >= x + g; cx.strokeStyle = `rgba(150, 190, 255, ${here ? 0.95 : was ? 0.3 : 0.45})`; cx.lineWidth = here ? 30 : 24; cx.beginPath(); cx.arc(0, 0, 87, A(x) + 0.018, Math.max(A(x) + 0.03, A(x + g) - 0.022)); cx.stroke(); x += g; }); }
      if (pos >= 0) { const a = A(pos); cx.strokeStyle = 'rgba(255, 214, 122, .95)'; cx.lineWidth = 2; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(Math.cos(a) * 62, Math.sin(a) * 62); cx.lineTo(Math.cos(a) * (R - 3), Math.sin(a) * (R - 3)); cx.stroke(); cx.lineCap = 'butt'; }
      const now = !on ? ROUNDS[p.round.value] : t < until ? said : `${mod(q.r, 4) + 1} of 4`, line = now + '|' + (on ? (d.following ? 'with the piano roll' : '') : ''); if (line !== told) { told = line; [big.textContent, small.textContent] = line.split('|'); }
    };
  },
});
