// SEQUENCER: a board of rubber keys by Depot 44. Columns are steps, rows the notes of the scale, highest at the top.
import { makeBody } from './body.js';
import { around, number, pick, place, raised, plays as who } from './names.js';
import { fmt } from '../../kit/params.js';
import { keyOf } from '../melody.js';
import { feelOf, withFeel } from '../drums.js';
import { SEQ_STEPS, SEQ_ROWS, REST, FITS, randomTune, partFor } from '../sequencer.js';

// forward, backward, back and forth, random
const ICONS = ['M2 6H12M8 2L12 6L8 10', 'M12 6H2M6 2L2 6L6 10', 'M1 6H13M4 3L1 6L4 9M10 3L13 6L10 9', 'M2 2H12V10H2ZM5 4.500V5M9 7.500V8'];
export default await makeBody('seq', [20, 13], {
  extra: (L, n) => {
    const g = L.grid;
    return `<hb-grid class="notegrid" title="click: a note on or off · right click: hard, soft, normal" style="left:${g.x}px;top:${g.top}px;grid-template-columns:${g.left - g.x}px repeat(${SEQ_STEPS},${g.step}px);grid-auto-rows:${g.row}px;${raised(L, g.lift)}"></hb-grid>
    <select class="fit" aria-label="fit" title="how it goes with the first SEQUENCER that is alone. in harmony: its notes are bent to the chords of that tune · as bass: the roots of those chords · second voice: the same tune, a third or sixth from it · answers: plays where the other one rests" style="${place(L.window)}">${FITS.map((f, i) => `<option value="${i}">${f}</option>`).join('')}</select>
    <span class="chord" title="the chord of the tune it follows" style="right:216px;top:332px"></span>
    <div class="plays" style="left:474px;top:288px;width:88px"></div>
    ${L.buttons.map(b => `<button class="cap" data-${b.id} title="${b.id === 'new' ? 'make up a random tune' : 'empty every step'} (ctrl+z to undo)" style="${place(b)};${raised(L, b.lift)}">${b.label}</button>`).join('')}
    ${around(L, 'order', ICONS.map(d => `<svg viewBox="0 0 14 12" width="14" height="12" aria-hidden="true"><path d="${d}"/></svg>`), 24)}${number('SEQUENCER', n, 'left:302px;top:334px')}`;
  },
  mount(el, inst, host) {
    const { p } = inst, grid = el.querySelector('hb-grid'), plays = el.querySelector('.plays');
    const steps = Array.from({ length: SEQ_STEPS }, (_, i) => p[`s${i + 1}`]), rowOf = d => SEQ_ROWS - 1 - d;
    pick(el, inst, 'order');
    const SECOND = FITS.indexOf('second voice'), chordName = c => fmt.note(host.home() * 2 ** (c.root / 12)).split(' ')[0].replace(/-?\d+$/, '') + c.kind;
    let chord = '';
    const tell = () => { el.querySelector('.chord').textContent = chord; };
    const names = () => {
      const lead = host.seqTarget(inst.id);
      return Array.from({ length: SEQ_ROWS }, (_, r) => (lead ? fmt.note(keyOf(host.home(), host.tuning(lead)).degreeHz(rowOf(r))).split(' ')[0] : '·'));
    };
    grid.setup({ cols: SEQ_STEPS, rows: names(),
      value: (r, c) => steps[c].value === rowOf(r),
      set: (r, c, on) => { if (on) steps[c].set(rowOf(r), 'ui'); else if (steps[c].value === rowOf(r)) { steps[c].set(REST, 'ui'); p.feel.set(withFeel(p.feel.base, c, 0), 'ui'); } },
      feel: (r, c) => feelOf(p.feel.base, c),
      shade: (r, c) => {                                      // normal → hard → soft → normal; an empty step starts hard
        const now = steps[c].value === rowOf(r) ? (feelOf(p.feel.base, c) + 1) % 3 : 1;
        steps[c].set(rowOf(r), 'ui'); p.feel.set(withFeel(p.feel.base, c, now), 'ui');
        host.say?.('step ' + (c + 1), ['normal', 'hard', 'soft'][now], 900);
      },
      active: c => c < p.length.value && p.fit.value !== SECOND,
      heard: () => {
        const h = inst.dev?.heard, text = h ? chordName(h.chord) : ''; if (text !== chord) { chord = text; tell(); }
        const lead = h?.hz && host.seqTarget(inst.id); if (!lead) return -1;
        const K = keyOf(host.home(), host.tuning(lead)); let row = -1, far = 0.6;
        for (let d = 0; d < SEQ_ROWS; d++) { const off = Math.abs(12 * Math.log2(K.degreeHz(d) / h.hz)); if (off < far) { far = off; row = rowOf(d); } }
        return row;
      },
      playhead: () => (inst.on() && p.on.value ? inst.dev.now : -1) });
    // follow the lead it plays: which one, its scale and octave
    let following = null, offs = [];
    const relabel = () => grid.label(names());
    const follow = () => {
      const lead = host.seqTarget(inst.id);
      who(plays, host, inst.id, 'plug it into a LEAD'); if (!inst.on() || !p.fit.value) chord = ''; tell();
      plays.classList.toggle('lost', !lead);
      if (lead !== following) {
        offs.forEach(f => f());
        offs = lead ? ['scale', 'oct'].map(k => host.tuning(lead)[k].on(relabel)) : [];
        following = lead;
      }
      relabel();
    };
    host.addEventListener('change', follow);
    inst.unsubs.push(() => { host.removeEventListener('change', follow); offs.forEach(f => f()); }, host.onKey(relabel),
      p.length.on(() => grid.render()), p.feel.on(() => grid.render()), ...steps.map(s => s.on(() => grid.render())));
    const fill = tune => { steps.forEach((s, i) => s.set(tune[i], 'ui')); p.feel.set(0, 'ui'); };
    const box = el.querySelector('.fit'), hook = () => (p.fit.value ? host.hookFor(inst.id) : null);
    const part = () => { const h = hook(), div = { '1/4': 4, '1/8': 2, '1/16': 1, '1/2': 8 }, at = h ? s => { const q = h.p, d = div[q.rate.option]; return s % d === 0 && q[`s${(s / d) % q.length.value + 1}`].value >= 0; } : null; fill(h ? partFor(p.fit.value, div[p.rate.option], p.length.value, at) : randomTune(p.length.value)); };
    const showFit = () => { box.value = p.fit.base; box.classList.toggle('on', !!p.fit.base); grid.classList.toggle('bends', !!p.fit.base); if (!p.fit.base) { chord = ''; tell(); } grid.render(); };
    box.addEventListener('change', () => {
      p.fit.set(+box.value, 'ui'); box.blur(); const h = hook();
      host.say?.(p.fit.option, !p.fit.value ? 'others can follow this one' : h ? `follows ${host.nameOf(h)}` : 'needs another SEQUENCER that is alone', 2200);
    });
    box.addEventListener('keydown', e => { if (e.code !== 'Escape') e.stopPropagation(); }); box.addEventListener('pointerdown', e => e.stopPropagation());
    inst.unsubs.push(p.fit.on(showFit)); showFit();
    // added next to another one: a bass for low players, else harmony and answers in turn
    inst.join = () => {
      const lead = host.seqTarget(inst.id), others = [...host.inst.values()].filter(i => i.type === 'seq' && i !== inst && i.p.fit.value), deep = lead?.type === 'bass', low = deep || /:low$/.test(lead?.id ?? '');
      p.fit.set(low ? FITS.indexOf('as bass') : FITS.indexOf(others.filter(i => i.p.fit.value !== 2).length % 2 ? 'answers' : 'in harmony'), 'ui');
      p.gate.set(0.85, 'ui'); if (low && !deep) p.rate.set(0, 'ui');
      part();
    };
    el.querySelector('[data-new]').addEventListener('click', part);
    el.querySelector('[data-clear]').addEventListener('click', () => fill(steps.map(() => REST)));
    follow();
  },
});
