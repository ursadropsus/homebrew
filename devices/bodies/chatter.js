// RADIO CHATTER by Perigee. The window shows the way between the ground and the ship: whoever speaks sends a wave across it, and every machine leaves its own mark. A key gives you one of its sounds right now.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { SOURCES, VOICES } from '../chatter.js';

const NAMES = Object.keys(SOURCES), TAU = Math.PI * 2, TIPS = { talk: 'the ground calls right now', beeps: 'a few pips right now', sonar: 'a ping right now', breath: 'one breath in, one out', picture: 'sends a picture as sound', whistle: 'lightning, heard from far away: one long fall', dial: 'turns through the stations' };
export default await makeBody('chatter', [26, 14], {
  extra: (L, n, q) => `<hb-screen class="wayout" style="${place(L.screen)}"></hb-screen>
    <i class="horn" style="left:${L.dish.x - 30}px;top:${L.dish.y - 30}px;${raised(L, 25)}"></i>
    ${L.keys.map(k => (k.id === 'grid' ? `<button class="ckey" data-toggle="${q('grid')}" title="voices start on the beat and pips keep to the rack's steps · off: everything comes when it likes" style="${place(k)};${raised(L, k.lift)}">in time</button>` : `<button class="ckey k-${k.id}" data-now="${k.id}" title="${TIPS[k.id]}" style="${place(k)};${raised(L, k.lift)}">${SOURCES[k.id]}</button>`)).join('')}
    ${around(L, 'voices', VOICES, 27)}${number('RADIO CHATTER', n, 'left:438px;top:31px')}`,
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, still = matchMedia('(prefers-reduced-motion: reduce)'), horn = $('.horn'); pick(el, inst, 'voices');
    for (const b of el.querySelectorAll('[data-now]')) b.addEventListener('click', () => {
      const k = b.dataset.now; if (!host.running || !inst.dev) { host.say('press space', 'to start'); return; } if (p[k + 'Vol'].value < 0.02) { host.say(`${SOURCES[k]}: off`, 'turn up the knob below', 2200); return; }
      inst.dev.now(k); b.classList.add('busy'); setTimeout(() => b.classList.remove('busy'), 350);
    });
    const wave = Array(60).fill(0); let lit = 0, shown = '', then = 0, last = 0;
    $('.wayout').paint = (cx, w, h, u, now) => {
      const W = L.screen.w, H = L.screen.h, d = inst.on() && host.running ? inst.dev : null, t = d ? d.ac.currentTime - (d.ac.outputLatency || 0) : 0, log = d ? d.log.filter(q => q.t <= t && t < q.t + q.len + 1.6) : [], calm = still.matches, dt = Math.min(0.1, (now - then) / 1000); then = now;
      const x0 = 46, x1 = 190 + p.far.value * 330, y0 = 56, y1 = 44, on = log.find(q => q.k === 'call' && t < q.t + q.len), lv = d?.seen?.lv ?? [];
      cx.setTransform(w / W, 0, 0, w / W, 0, 0); cx.fillStyle = '#060b12'; cx.fillRect(0, 0, W, H);
      for (let k = 0; k < 70; k++) { const a = (k * 0.6180339) % 1, b = (k * 0.7548776) % 1; cx.fillStyle = `rgba(200, 220, 235, ${(0.12 + 0.3 * ((k * 0.37) % 1)).toFixed(2)})`; cx.fillRect(a * W, b * H, k % 9 ? 1 : 1.7, k % 9 ? 1 : 1.7); }
      // the ground: a slice of Earth. The ship: a cone with a window, as far away as DISTANCE says
      const sea = cx.createRadialGradient(x0 - 30, y0 - 26, 6, x0 - 22, y0, 52); sea.addColorStop(0, '#8fd0ea'); sea.addColorStop(0.5, '#2d78a8'); sea.addColorStop(1, '#0b2740'); cx.fillStyle = sea; cx.beginPath(); cx.arc(x0 - 26, y0, 42, 0, TAU); cx.fill();
      cx.fillStyle = 'rgba(150, 200, 140, .5)'; cx.beginPath(); cx.ellipse(x0 - 16, y0 - 14, 13, 7, 0.7, 0, TAU); cx.ellipse(x0 - 26, y0 + 18, 9, 12, -0.3, 0, TAU); cx.fill();
      const bob = calm ? 0 : Math.sin(now / 1900) * 1.6, sy = y1 + bob; cx.save(); cx.translate(x1, sy); cx.rotate(-0.12 + (calm ? 0 : Math.sin(now / 3100) * 0.05));
      cx.fillStyle = '#d9d6c8'; cx.beginPath(); cx.moveTo(-3, -11); cx.lineTo(3, -11); cx.lineTo(11, 7); cx.lineTo(-11, 7); cx.fill(); cx.fillStyle = '#c98d2c'; cx.fillRect(-11, 7, 22, 3); cx.fillStyle = '#8f8e86'; cx.fillRect(-4, 10, 8, 4);
      const air = log.find(q => q.k === 'breath' && t < q.t + q.len), puff = air ? Math.sin(Math.PI * (t - air.t) / air.len) : 0; cx.fillStyle = `rgb(${90 + 150 * puff | 0}, ${130 + 90 * puff | 0}, ${150 - 40 * puff | 0})`; cx.beginPath(); cx.arc(0, -1, 3.4, 0, TAU); cx.fill(); cx.restore();
      cx.lineWidth = 1.4; cx.lineCap = 'round';
      // a call: its loudness travels along the way, from whoever speaks to whoever listens
      wave.push(on && lv[0] !== undefined ? Math.min(1, lv[0] * 0.8) : 0); wave.shift();
      if (on || wave.some(v => v > 0.02)) { const who = on?.who ?? last, a = who ? x1 - 16 : x0 + 20, b = who ? x0 + 20 : x1 - 16, ya = who ? y1 : y0 - 4, yb = who ? y0 - 4 : y1; last = who; cx.strokeStyle = who ? '#ffb14e' : '#8fe3f2'; cx.beginPath(); for (let k = 0; k <= 90; k++) { const f = k / 90, v = wave[wave.length - 1 - Math.min(59, f * 60 | 0)], x = a + (b - a) * f, y = ya + (yb - ya) * f - Math.sin(Math.PI * f) * 14 + Math.sin(k * 1.9 + now / 60) * v * 15; k ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.stroke(); }
      for (const q of log) {
        const age = t - q.t, f = age / q.len;
        if (q.k === 'pip') { const a = 1 - age / 0.7; if (a > 0) { cx.fillStyle = `rgba(255, 214, 120, ${a.toFixed(2)})`; cx.beginPath(); cx.arc(x1 + 20 + ((q.hz * 0.37) % 34), sy - 16 + ((q.hz * 0.11) % 26), 2.4, 0, TAU); cx.fill(); } }
        if (q.k === 'data') for (let k = 0; k < 8; k++) if (age < 0.5 && Math.sin(k * 9 + q.t * 40) > -0.2) { cx.fillStyle = `rgba(143, 227, 242, ${(0.9 - age * 1.8).toFixed(2)})`; cx.fillRect(x1 + 18 + k * 5, sy + 20, 3, 3); }
        if (q.k === 'ping' && age < 1.6) for (const k of calm ? [0] : [0, 0.25]) if (age > k) { cx.strokeStyle = `rgba(143, 240, 190, ${(0.75 * (1 - (age - k) / 1.6) ** 2).toFixed(2)})`; cx.beginPath(); cx.arc(x1, sy, 14 + (age - k) * 62, 0, TAU); cx.stroke(); }
        if (q.k === 'whistle' && f < 1.4) { cx.strokeStyle = `rgba(200, 160, 255, ${Math.max(0, Math.min(1, 1.4 - f)).toFixed(2)})`; const x = 110 + ((q.t * 53) % 1) * 90; cx.beginPath(); for (let k = 0; k <= 40 * Math.min(1, f); k++) { const v = k / 40; cx.lineTo(x + v * 70, 88 - 74 / (1 + v * q.len * 4) ** 1.5); } cx.stroke(); }
        if (q.k === 'picture' && f < 1.5) { const n = Math.min(24, Math.floor(f * 24)), px = W - 48, py = 12; cx.globalAlpha = Math.max(0, Math.min(1, (1.5 - f) * 2)); cx.fillStyle = '#101b24'; cx.fillRect(px, py, 38, 26); for (let r = 0; r < n; r++) for (let c = 0; c < 19; c++) { const X = c - 9, Y = (r - 12) * 0.9, z = X * X + Y * Y < 64; const g = z ? 150 + 70 * Math.sin(X * 0.9 + q.seed) * Math.cos(Y * 0.7) - X * 6 : 14; cx.fillStyle = `rgb(${g | 0}, ${g | 0}, ${g * 0.92 | 0})`; cx.fillRect(px + c * 2, py + 1 + r, 2, 1); } cx.globalAlpha = 1; }
        if (q.k === 'dial' && f < 1) { const a = q.seed, v = 0.5 + 0.45 * Math.sin(age * 1.7 + a) * Math.sin(age * 0.6 + 1 + a * 2), g = Math.min(1, age * 2, (q.len - age) * 1.5); cx.globalAlpha = g; cx.fillStyle = '#6f8790'; for (let k = 0; k <= 30; k++) cx.fillRect(W - 180 + k * 5, H - (k % 5 ? 9 : 13), 1, k % 5 ? 5 : 9); cx.fillStyle = '#ff8a3c'; cx.fillRect(W - 180 + v * 150, H - 17, 2, 15); cx.globalAlpha = 1; }
      }
      cx.font = '8.5px "perigee label"'; cx.textBaseline = 'middle'; cx.textAlign = 'left'; cx.fillStyle = on && !on.who ? '#8fe3f2' : '#6f8790'; cx.fillText('GROUND', 8, H - 9); cx.fillStyle = on?.who ? '#ffb14e' : '#6f8790'; cx.textAlign = 'center'; cx.fillText('SHIP', x1, sy + 27);
      if (!d || !p.on.value) { cx.fillStyle = '#6f8790'; cx.textAlign = 'right'; cx.fillText(p.on.value ? 'WAITING' : 'OFF THE AIR', W - 10, H - 9); }
      cx.setTransform(1, 0, 0, 1, 0, 0);
      const want = on ? 0.35 + Math.min(0.65, lv[0] ?? 0) : 0; lit += (want - lit) * (1 - Math.exp(-dt * (want > lit ? 30 : 7))); const s = lit.toFixed(2); if (s !== shown) { shown = s; horn.style.opacity = s; }
    };
  },
});
