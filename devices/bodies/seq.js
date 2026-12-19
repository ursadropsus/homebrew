// SEQUENCER: a board of rubber keys by Depot 44. Columns are steps, rows the notes of the scale, highest at the top.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { fmt } from '../../kit/params.js';
import { keyOf } from '../melody.js';
import { SEQ_STEPS, SEQ_ROWS, REST, randomTune } from '../sequencer.js';

// forward, backward, back and forth, random
const ICONS = ['M2 6H12M8 2L12 6L8 10', 'M12 6H2M6 2L2 6L6 10', 'M1 6H13M4 3L1 6L4 9M10 3L13 6L10 9', 'M2 2H12V10H2ZM5 4.500V5M9 7.500V8'];
export default await makeBody('seq', [20, 13], {
  extra: (L, n) => {
    const g = L.grid;
    return `<hb-grid class="notegrid" style="left:${g.x}px;top:${g.top}px;grid-template-columns:${g.left - g.x}px repeat(${SEQ_STEPS},${g.step}px);grid-auto-rows:${g.row}px;${raised(L, g.lift)}"></hb-grid>
    <div class="plays" style="left:474px;top:288px;width:88px"></div>
    ${L.buttons.map(b => `<button class="cap" data-${b.id} title="${b.id === 'new' ? 'make up a random tune' : 'empty every step'} (ctrl+z to undo)" style="${place(b)};${raised(L, b.lift)}">${b.label}</button>`).join('')}
    ${around(L, 'order', ICONS.map(d => `<svg viewBox="0 0 14 12" width="14" height="12" aria-hidden="true"><path d="${d}"/></svg>`), 24)}${number('SEQUENCER', n, 'left:302px;top:334px')}`;
  },
  mount(el, inst, host) {
    const { p } = inst, grid = el.querySelector('hb-grid'), plays = el.querySelector('.plays');
    const steps = Array.from({ length: SEQ_STEPS }, (_, i) => p[`s${i + 1}`]), rowOf = d => SEQ_ROWS - 1 - d;
    pick(el, inst, 'order');
    const names = () => {
      const lead = host.seqTarget(inst.id);
      return Array.from({ length: SEQ_ROWS }, (_, r) => (lead ? fmt.note(keyOf(host.home(), host.tuning(lead)).degreeHz(rowOf(r))).split(' ')[0] : '·'));
    };
    grid.setup({ cols: SEQ_STEPS, rows: names(),
      value: (r, c) => steps[c].value === rowOf(r),
      set: (r, c, on) => { if (on) steps[c].set(rowOf(r), 'ui'); else if (steps[c].value === rowOf(r)) steps[c].set(REST, 'ui'); },
      active: c => c < p.length.value,
      playhead: () => (inst.on() && p.on.value ? inst.dev.now : -1) });
    // follow the lead it plays: which one, its scale and octave
    let following = null, offs = [];
    const relabel = () => grid.label(names());
    const follow = () => {
      const lead = host.seqTarget(inst.id);
      plays.textContent = lead ? `plays ${host.nameOf(lead)}` : 'plug it into a LEAD';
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
      p.length.on(() => grid.render()), ...steps.map(s => s.on(() => grid.render())));
    const fill = tune => steps.forEach((s, i) => s.set(tune[i], 'ui'));
    el.querySelector('[data-new]').addEventListener('click', () => fill(randomTune(p.length.value)));
    el.querySelector('[data-clear]').addEventListener('click', () => fill(steps.map(() => REST)));
    follow();
  },
});
