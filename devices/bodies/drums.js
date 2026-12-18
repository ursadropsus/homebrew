// DRUMS: a drum machine by Pokko. The steps are gum keys that light up in their drum's colour, the round pads
// play a drum by hand, and the face plays along: its mouth is the kick, it blinks with the snare.
import { makeBody } from './body.js';
import { around, number, pick, place } from './names.js';
import { trackLevel } from '../painters.js';
import { tapper } from '../tap.js';
import { TRACKS, TRACK_LABELS, STEPS, KITS, randomBeat } from '../drums.js';

const TIPS = { tap: 'tap along with what you hear, the first tap on the "one" · a playing VIDEO is locked to it · Enter works too', new: 'make up a random beat (ctrl+z to undo)', clear: 'empty every step (ctrl+z to undo)' };
export default await makeBody('drums', [20, 12], {
  extra: (L, n) => {
    const g = L.grid, x = g.padx - 14, name = g.left - x, up = h => `${-L.view.side * h}px,${L.view.top * h}px`;
    return `<hb-grid class="gum" style="left:${x}px;top:${g.top - g.row / 2}px;grid-template-columns:${name}px repeat(${STEPS},${g.step}px);grid-auto-rows:${g.row}px;--key:${up(g.lift)};--pad:${up(8)}"></hb-grid>
    <hb-screen class="face" px="2" style="${place(L.screen)}"></hb-screen>
    ${L.buttons.map(b => `<button class="pill" data-${b.id} title="${TIPS[b.id]}" style="${place(b)};--up:${up(7)}">${b.label}</button>`).join('')}
    ${around(L, 'kit', Object.keys(KITS), 25)}${number('DRUMS', n, 'left:456px;top:317px')}`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, grid = el.querySelector('hb-grid'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    inst.level = trackLevel(() => inst.on() ? inst.meter() : null);
    pick(el, inst, 'kit');
    const heard = () => (p.on.value ? host.heardStep() : -1), plays = (r, s) => (p[TRACKS[r]].value >> (s % STEPS)) & 1;
    const flash = r => grid.names[r].animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, pseudoElement: '::after' });
    grid.setup({ cols: STEPS, rows: TRACK_LABELS, value: plays,
      set: (r, c, on) => { const t = p[TRACKS[r]]; t.set(on ? t.value | (1 << c) : t.value & ~(1 << c), 'ui'); },
      playhead: () => { const s = heard(); return s < 0 ? -1 : s % STEPS; },
      hit: r => { if (inst.on()) { inst.dev.hit(r); flash(r); feel(r); } else host.say('press space', 'to start'); } });
    for (const b of [...grid.names, ...grid.cells]) b.style.setProperty('--row', L.rows[b.dataset.r]);
    inst.unsubs.push(...TRACKS.map(t => p[t].on(() => grid.render())));
    const fill = beat => TRACKS.forEach((t, i) => p[t].set(beat[i], 'ui'));
    el.querySelector('[data-new]').addEventListener('click', () => fill(randomBeat()));
    el.querySelector('[data-clear]').addEventListener('click', () => fill(TRACKS.map(() => 0)));
    const taps = tapper(host, on => { if (inst.dev) inst.dev.quiet = on; }), tapped = e => { if (taps.tap(e)) feel(0); }, tapKey = el.querySelector('[data-tap]');
    tapKey.addEventListener('pointerdown', e => { if (!e.button) tapped(e); });
    tapKey.addEventListener('keydown', e => { if (e.code === 'Enter' && !e.repeat) tapped(e); });
    inst.unsubs.push(() => taps.stop());

    // ---------- the face ----------
    let last = -1, before = 0, look = 1;
    const now = TRACKS.map(() => 0), feel = r => { now[r] = 1; if (r === 3) look = -look; };
    el.querySelector('.face').paint = (cx, w, h, u, t) => {
      const s = heard(), dt = Math.min(0.1, (t - before) / 1000); before = t;
      if (s !== last) { last = s; if (s >= 0) TRACKS.forEach((_, r) => { if (plays(r, s)) { feel(r); flash(r); } }); }
      const [kick, snare, clap, , open, tom] = now, awake = s >= 0 || now.some(v => v > 0.05), still = calm.matches;
      for (let r = 0; r < now.length; r++) now[r] *= Math.exp(-dt * 9);
      const dot = (x, y, a, b, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), a, b); }, mid = w / 2, y0 = 8 + (awake && !still ? Math.round(kick * 2) : 0), ink = '#fff0d8';
      if (!awake) {                                           // asleep until the beat runs
        for (const k of [-1, 1]) { dot(mid + k * 11 - 3, y0 + 4, 6, 1, ink); dot(mid + k * 11 - 4, y0 + 3, 1, 1, ink); dot(mid + k * 11 + 3, y0 + 3, 1, 1, ink); }
        dot(mid - 2, y0 + 12, 4, 1, ink);
        const z = still ? 0 : (t / 1400) % 1; cx.globalAlpha = 1 - z; const zx = w - 9 + z * 3, zy = 8 - z * 5; dot(zx, zy, 4, 1, L.rows[4]); dot(zx + 2, zy + 1, 1, 1, L.rows[4]); dot(zx + 1, zy + 2, 1, 1, L.rows[4]); dot(zx, zy + 3, 4, 1, L.rows[4]); cx.globalAlpha = 1;
        return;
      }
      const shut = snare > 0.35, wide = open > 0.3 ? 1 : 0;
      for (const k of [-1, 1]) {
        const x = mid + k * 11;
        if (shut) { dot(x - 3, y0 + 3, 6, 2, ink); continue; }
        dot(x - 3, y0 - wide, 6, 7 + wide * 2, ink); dot(x - 4, y0 + 1, 8, 5, ink);
        dot(x - 1 + look * 2, y0 + 2, 3, 3, '#2a1424');
      }
      for (const k of [-1, 1]) { cx.globalAlpha = 0.45 + 0.55 * clap; dot(mid + k * 19 - 2, y0 + 8, 4, 2, L.rows[0]); cx.globalAlpha = 1; }
      const m = 1 + Math.round(kick * 6), mw = 6 + Math.round(tom * 8);      // the mouth
      dot(mid - mw / 2, y0 + 11, mw, m, m > 2 ? L.rows[0] : ink); dot(mid - mw / 2 - 1, y0 + 10, 1, 1, ink); dot(mid + mw / 2, y0 + 10, 1, 1, ink);
    };
  },
});
