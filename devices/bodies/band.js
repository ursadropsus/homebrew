// ACCOMPANIST: sixteen strings in a dark window are the overtones of your voice. Each swings the way that overtone does (the third in three parts, the
// ninth in nine), as strong as it is heard; the one you whistle turns gold. A click plucks one. The four players on the felt light up as they play.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { PLAYERS } from '../band.js';

const ROWS = 16, FIRST = 5, NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const note = hz => { const m = 69 + 12 * Math.log2(hz / 440), n = Math.round(m); return NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1); };
const WHY = { none: ['no microphone', 'none is plugged in, or this browser can\'t use it'], refused: ['not allowed', 'the browser keeps the microphone shut: allow it beside the address'] };

export default await makeBody('band', [26, 13], {
  extra: (L, n) => `<hb-screen class="hairs" data-hairs title="the overtones of your voice, the lowest at the bottom · click one to pluck it" style="${place(L.hairs)}"></hb-screen>
    ${L.players.map(q => `<i class="who" style="left:${q.x - 2}px;top:${q.y + 2}px"></i>`).join('')}
    <button class="mickey" data-mic aria-pressed="false" title="hear yourself with the band: put headphones on first, or it hears itself · asks for the microphone" style="${place(L.mic)};${raised(L, 10)}"><span>mic</span></button>${number('ACCOMPANIST', n, 'right:24px;top:311px')}`,
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), key = $('.mickey'), who = [...el.querySelectorAll('.who')], still = matchMedia('(prefers-reduced-motion: reduce)');
    key.addEventListener('click', async () => {
      if (!host.running || !inst.dev) { host.say('press space', 'to start'); return; }
      const on = !inst.dev.mic, how = await inst.dev.listen(on);
      if (how !== 'ok') host.say(...WHY[how], 3500); else if (on) host.say('listening', 'headphones on · hold a long low note', 3200);
    });
    const screen = $('.hairs'), H = new Float32Array(ROWS + 1), gold = new Float32Array(ROWS + 1), glow = PLAYERS.map(() => 0), hit = new Float32Array(ROWS + 1);
    const rowY = (n, h) => h * (0.955 - (n - 1) * 0.0575);
    screen.addEventListener('pointerdown', e => {
      if (e.button || !host.running || !inst.dev) return;
      const r = screen.getBoundingClientRect(), n = Math.round((0.955 - (e.clientY - r.top) / r.height) / 0.0575) + 1;
      if (n >= FIRST && n <= ROWS) { inst.dev.pluck(n - FIRST); hit[n] = 1; }
    });
    let then = 0, lit = null;
    screen.paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, s = d?.seen, dt = Math.max(0, Math.min(0.1, (now - then) / 1000)), z = w / L.hairs.w, calm = still.matches; then = now;
      if (inst.dev?.mic && !host.running) inst.dev.listen(false);          // the rack was stopped: let go of the microphone
      const live = !!inst.dev?.mic; if (live !== lit) { lit = live; key.setAttribute('aria-pressed', live); }
      PLAYERS.forEach((q, i) => { const a = s ? Math.min(1, s.amps[q] * [9, 22, 12, 16][i]) : 0; glow[i] = Math.max(a, glow[i] * Math.exp(-dt / 0.12)); who[i].style.opacity = (d && inst.p.on.value ? glow[i] : 0).toFixed(2); });

      cx.fillStyle = '#120b0a'; cx.fillRect(0, 0, w, h);
      const x0 = 30 * z, x1 = w - 44 * z, ground = s?.warm > 0 || s?.voiced ? s.ground : 0; cx.lineCap = 'round'; cx.textBaseline = 'middle';
      for (let n = 1; n <= ROWS; n++) {
        const own = s?.str?.[n - FIRST] ?? 0; hit[n] *= Math.exp(-dt / 0.5);
        const want = s ? Math.max(s.voiced ? s.harm[n] ** 2 : 0, Math.min(0.7, own * 7), hit[n]) : 0; H[n] += (want - H[n]) * (1 - Math.exp(-dt / (want > H[n] ? 0.04 : 0.25)));
        const g = s && s.n === n ? 1 : 0; gold[n] += (g - gold[n]) * (1 - Math.exp(-dt / (g ? 0.03 : 0.3)));
        const y = rowY(n, h), a = H[n], G = gold[n], swing = (a * 3.4 + G * 2) * z, col = `${255}, ${Math.round(226 - 26 * G)}, ${Math.round(196 - 110 * G)}`;
        // the shape a string has when it swings in n parts, both ways at once, as the eye sees it
        if (swing > 0.25) {
          const N = Math.max(24, n * 8), beat = calm ? 1 : 0.8 + 0.2 * Math.sin(now / 1000 * (5 + n * 0.7));
          cx.beginPath(); for (let k = 0; k <= N; k++) cx.lineTo(x0 + (x1 - x0) * k / N, y - Math.sin(Math.PI * n * k / N) * swing * beat); for (let k = N; k >= 0; k--) cx.lineTo(x0 + (x1 - x0) * k / N, y + Math.sin(Math.PI * n * k / N) * swing * beat);
          cx.fillStyle = `rgba(${col}, ${0.1 + 0.3 * a + 0.25 * G})`; cx.fill(); cx.strokeStyle = `rgba(${col}, ${0.25 + 0.4 * a + 0.35 * G})`; cx.lineWidth = 0.6 * z; cx.stroke();
        }
        cx.shadowColor = '#ffb52e'; cx.shadowBlur = 12 * z * G; cx.strokeStyle = `rgba(${col}, ${0.22 + 0.45 * a + 0.33 * G})`; cx.lineWidth = (0.7 + 1.1 * G + (n === 1 ? 0.5 : 0)) * z; cx.beginPath(); cx.moveTo(x0, y); cx.lineTo(x1, y); cx.stroke(); cx.shadowBlur = 0;
        cx.font = `${(8 + 2.5 * G) * z}px "tenger label"`; cx.fillStyle = `rgba(${col}, ${0.4 + 0.3 * a + 0.3 * G})`; cx.textAlign = 'right'; cx.fillText(n, x0 - 8 * z, y);
        if (ground) { cx.textAlign = 'left'; cx.fillText(note(ground * n), x1 + 8 * z, y); }
      }
      if (d && !d.listening) { cx.textAlign = 'center'; cx.font = `${12 * z}px "tenger label"`; const t = 'PRESS MIC AND SING, OR PLUG A VOICE INTO IN', m = cx.measureText(t).width / 2 + 10 * z; cx.fillStyle = 'rgba(18, 11, 10, .85)'; cx.fillRect(w / 2 - m, h * 0.5 - 13 * z, m * 2, 26 * z); cx.fillStyle = '#f0cf9a'; cx.fillText(t, w / 2, h * 0.5); }
    };
  },
});
