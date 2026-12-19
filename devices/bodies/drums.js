// DRUMS: a drum machine by Pokko. The steps are gum keys that light up in their drum's colour, the round pads
// play a drum by hand and pick it for the knobs in the red patch, and the face plays along: its mouth is the kick,
// it blinks with the snare. A to D are four beats; GRAB takes a beat out of whatever is plugged into IN.
import { makeBody } from './body.js';
import { around, number, pick, place } from './names.js';
import { trackLevel } from '../painters.js';
import { tapper } from '../tap.js';
import { pixelText } from '../../kit/pixel.js';
import { TRACKS, TRACK_LABELS, STEPS, KITS, BEATS, ALL_STEPS, stepsId, feelId, feelOf, withFeel, randomBeat } from '../drums.js';

const TIPS = { tap: 'tap along with what you hear, the first tap on the "one" · a playing VIDEO is locked to it · Enter works too', new: 'make up a random beat (ctrl+z to undo)', clear: 'empty every step of this beat (ctrl+z to undo)',
  copy: 'copy this beat: click here, then on the letter it should go to', grab: 'take a beat out of what is plugged into IN: its rhythm goes into an empty beat, its sounds onto kick, snare and hi-hat',
  ...Object.fromEntries(BEATS.map(b => ['beat' + b, `beat ${b}: shows it, and plays it from the next bar on`])) };
export default await makeBody('drums', [24, 16], {
  extra: (L, n) => {
    const g = L.grid, x = g.padx - 14, name = g.left - x, up = h => `${-L.view.side * h}px,${L.view.top * h}px`;
    return `<hb-grid class="gum" title="click: a step on or off · right click: hard, soft, normal" style="left:${x}px;top:${g.top - g.row / 2}px;grid-template-columns:${name}px repeat(${STEPS},${g.step}px);grid-auto-rows:${g.row}px;--key:${up(g.lift)};--pad:${up(8)}"></hb-grid>
    <hb-screen class="face" px="2" style="${place(L.screen)}"></hb-screen><hb-screen class="edit" px="2" style="${place(L.edit)}"></hb-screen>
    ${L.buttons.map(b => `<button class="pill" data-${b.id.toLowerCase()} title="${TIPS[b.id]}" style="${place(b)};--up:${up(7)}">${b.label}</button>`).join('')}
    ${around(L, 'kit', Object.keys(KITS), 25)}${number('DRUMS', n, 'left:98px;top:392px')}`;
  },
  mount(el, inst, host, L, pickKnobs) {
    const { p } = inst, grid = el.querySelector('hb-grid'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    inst.level = trackLevel(() => inst.on() ? inst.meter() : null);
    pick(el, inst, 'kit');
    const button = id => el.querySelector(`[data-${id}]`), steps = t => p[stepsId(t, p.which.base)], feel_ = t => p[feelId(t, p.which.base)];
    const heard = () => (p.on.value ? host.heardStep() : -1), beatAt = s => inst.dev?.heard(s) ?? p.which.base;
    const plays = (r, s) => (p[stepsId(TRACKS[r], beatAt(s))].value >> (s % STEPS)) & 1;
    const flash = r => grid.names[r].animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, pseudoElement: '::after' });
    const byHand = src => !src || src === 'ui';
    let drum = 0;                                             // the one the knobs in the red patch belong to
    const choose = r => {
      drum = r; pickKnobs(r);
      grid.names.forEach((b, i) => b.classList.toggle('picked', i === r));
      marks();
    };
    const marks = () => el.classList.toggle('ungrabbed', p[TRACKS[drum] + 'Sound'].base !== 1);
    grid.setup({ cols: STEPS, rows: TRACK_LABELS, value: (r, c) => (steps(TRACKS[r]).base >> c) & 1,
      set: (r, c, on) => { const t = steps(TRACKS[r]); t.set(on ? t.base | (1 << c) : t.base & ~(1 << c), 'ui'); if (!on) feel_(TRACKS[r]).set(withFeel(feel_(TRACKS[r]).base, c, 0), 'ui'); },
      feel: (r, c) => feelOf(feel_(TRACKS[r]).base, c),
      shade: (r, c) => {                                      // normal → hard → soft → normal; an empty step starts hard
        const t = steps(TRACKS[r]), f = feel_(TRACKS[r]), was = (t.base >> c) & 1 ? feelOf(f.base, c) : 0, now = (was + 1) % 3;
        t.set(t.base | (1 << c), 'ui'); f.set(withFeel(f.base, c, now), 'ui');
        host.say(TRACK_LABELS[r], ['normal', 'hard', 'soft'][now], 900);
      },
      playhead: () => { const s = heard(); return s < 0 || beatAt(s) !== p.which.base ? -1 : s % STEPS; },
      hit: r => { choose(r); if (inst.on()) { inst.dev.hit(r); flash(r); feel(r); } else host.say('press space', 'to start'); } });
    for (const b of [...grid.names, ...grid.cells]) b.style.setProperty('--row', L.rows[b.dataset.r]);
    el.querySelectorAll('hb-knob').forEach(k => { const id = k.getAttribute('param').split('.').pop(), r = TRACKS.findIndex(t => L.knobs.some(q => q.each && t + q.id === id)); if (r >= 0) k.dataset.standin = `hb-grid .name[data-r="${r}"]`; });

    // ---------- beats ----------
    const letters = BEATS.map(b => button('beat' + b.toLowerCase())), copy = button('copy');
    let copying = null;
    const arm = from => { copying = from; copy.classList.toggle('armed', from != null); };
    const show = () => { grid.render(); letters.forEach((b, i) => { b.setAttribute('aria-pressed', i === p.which.base); b.style.opacity = ALL_STEPS.slice(i * TRACKS.length, (i + 1) * TRACKS.length).some(k => p[k].base) || i === p.which.base ? 1 : 0.55; }); };
    let due = false;                                          // many settings change at once: draw once
    const later = () => { if (!due) { due = true; queueMicrotask(() => { due = false; show(); }); } };
    inst.unsubs.push(p.which.on(later), ...ALL_STEPS.flatMap(k => [p[k].on(later), p[k + 'Feel'].on(later)]));
    const fill = (beat, to = p.which.base) => TRACKS.forEach((t, i) => { p[stepsId(t, to)].set(beat[i].steps, 'ui'); p[feelId(t, to)].set(beat[i].feel, 'ui'); });
    letters.forEach((b, i) => b.addEventListener('click', () => {
      if (copying != null && copying !== i) { fill(TRACKS.map(t => ({ steps: p[stepsId(t, copying)].base, feel: p[feelId(t, copying)].base })), i); host.say('copied', `${BEATS[copying]} → ${BEATS[i]}`, 1400); }
      arm(null);
      p.which.set(i, 'ui');
    }));
    copy.addEventListener('click', () => { arm(copying == null ? p.which.base : null); if (copying != null) host.say(`copy ${BEATS[copying]}`, 'now click another letter', 3000); });
    button('new').addEventListener('click', () => fill(randomBeat()));
    button('clear').addEventListener('click', () => fill(TRACKS.map(() => ({ steps: 0, feel: 0 }))));
    const taps = tapper(host, on => { if (inst.dev) inst.dev.quiet = on; }), tapped = e => { if (taps.tap(e)) feel(0); }, tapKey = button('tap');
    tapKey.addEventListener('pointerdown', e => { if (!e.button) tapped(e); });
    tapKey.addEventListener('keydown', e => { if (e.code === 'Enter' && !e.repeat) tapped(e); });
    inst.unsubs.push(() => taps.stop());

    // ---------- sounds ----------
    inst.unsubs.push(p.kit.on((v, _, src) => { if (byHand(src)) for (const t of TRACKS) p[t + 'Sound'].set(0, 'kit'); }));
    TRACKS.forEach((t, r) => inst.unsubs.push(
      p[t + 'Sound'].on((v, _, src) => { marks(); if (byHand(src) && inst.on()) inst.dev.hit(r); }),
      p[t + 'Hit'].on((v, _, src) => {                        // turning HIT means wanting to hear a grabbed hit
        if (!byHand(src)) return;
        const n = inst.dev?.grabbed?.hits.length;
        if (!n) { host.say('nothing grabbed yet', 'plug a sound into IN and press GRAB', 2600); return; }
        if (v > n) { p[t + 'Hit'].set(n, 'limit'); return; }
        p[t + 'Sound'].set(1, 'hit'); if (inst.on()) inst.dev.hit(r);
      })));
    const grab = button('grab');
    grab.addEventListener('click', async () => {
      if (!inst.on()) { host.say('press space', 'start the sound first'); return; }
      const { dev } = inst, going = dev.grab();
      if (dev.take) host.say('listening', `one bar of ${inst.opts.hears ? host.nameOf(host.inst.get(inst.opts.hears[0])) : p.from.format()}`, 2500);
      const r = await going, said = { ok: () => [`${dev.got.hits} hits grabbed`, `beat ${BEATS[dev.got.beat]} · turn HIT to swap them`], silent: () => ['nothing grabbed', 'that was silent'], stopped: () => ['stopped', 'nothing grabbed'], 'no hits': () => ['no hits found', 'it needs something with a beat'] }[r];
      host.say(...(said?.() ?? ['not grabbed', r]), 3200);
    });
    choose(0); show();

    const label = () => { const t = TRACKS[drum], n = p[t + 'Sound'].value; return n === 1 ? (inst.dev?.grabbed ? `hit ${Math.min(p[t + 'Hit'].value, inst.dev.grabbed.hits.length)} of ${inst.dev.grabbed.hits.length}` : 'nothing grabbed') : n ? p[t + 'Sound'].options[n] : KITS[p.kit.option][drum]; };
    el.querySelector('.edit').paint = (cx, w, h) => {
      const { dev } = inst, col = L.rows[drum], s = heard(), on = s < 0 ? -1 : beatAt(s), wait = dev?.state === 'listening';
      letters.forEach((b, i) => b.classList.toggle('plays-now', i === on));
      grab.classList.toggle('rec', wait);
      const text = wait ? 'stop' : 'grab'; if (grab.textContent !== text) grab.textContent = text;
      if (wait) {
        const k = (host.ac.currentTime - dev.clock.at) / dev.clock.len;
        pixelText(cx, k < 0 ? 'get ready' : 'listening', w / 2, 5, 1, '#fff0d8', 'center');
        cx.fillStyle = '#5a3350'; cx.fillRect(6, 15, w - 12, 5);
        cx.fillStyle = L.rows[0]; cx.fillRect(6, 15, Math.round((w - 12) * Math.min(1, Math.max(0, k))), 5);
        return;
      }
      pixelText(cx, TRACK_LABELS[drum], 4, 3, 1, col); pixelText(cx, label(), 4, 11, 1, '#fff0d8');
      const g = dev?.grabbed, hit = p[TRACKS[drum] + 'Sound'].value === 1 && g?.hits[Math.min(g.hits.length, p[TRACKS[drum] + 'Hit'].value) - 1];
      if (!hit) return;
      const x = g.buf.getChannelData(0), from = hit.at * g.buf.sampleRate, long = Math.min(hit.len, 0.5) * g.buf.sampleRate;
      cx.fillStyle = col;
      for (let i = 4; i < w - 4; i++) {
        let m = 0; for (let j = Math.floor(from + (i - 4) / (w - 8) * long), z = j + long / (w - 8); j < z; j += 8) m = Math.max(m, Math.abs(x[j] ?? 0));
        const tall = Math.max(1, Math.round(m * hit.gain * 8)); cx.fillRect(i, 22 - (tall >> 1), 1, tall);
      }
    };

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
