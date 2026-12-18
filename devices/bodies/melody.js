// LEAD: a melody synth by Pokko. Its long touch strip shows the notes of the scale; slide up and down for vibrato.
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { trackLevel, leadPainter } from '../painters.js';
import { keyOf, SCALES } from '../melody.js';
import { fmt } from '../../kit/params.js';

export default await makeBody('melody', [22, 10], {
  extra: (L, n) => `<hb-screen px="2" style="${place(L.screen, 6)}"></hb-screen><hb-ribbon label="ribbon" title="click and slide to play" style="${place(L.ribbon)}"></hb-ribbon>${number('LEAD', n, 'left:494px;top:253px')}`,
  mount(el, inst, host) {
    const { p } = inst, ribbon = el.querySelector('hb-ribbon');
    inst.level = trackLevel(() => inst.on() ? inst.meter() : null);
    el.querySelector('hb-screen').paint = leadPainter(p, () => host.running && (inst.dev?.held.length > 0 || !!p.hold.value));
    const zones = () => (SCALES[p.scale.option] || SCALES['minor pent']).length * 2 + 1, key = () => keyOf(host.home(), p);
    const marks = () => {
      const s = SCALES[p.scale.option], K = key(), n = zones(), name = hz => fmt.note(hz).split(' ')[0].replace(/-?\d+$/, '');
      if (!s) ribbon.setMarks(Array.from({ length: 25 }, (_, i) => ({ x: i / 24, major: i % 12 === 0, label: i % 12 === 0 || i % 12 === 7 ? name(K.semiHz(i)) : '' })));
      else ribbon.setMarks(Array.from({ length: n }, (_, d) => ({ x: (d + 0.5) / n, major: d % s.length === 0, label: name(K.degreeHz(d)) })));
    };
    inst.unsubs.push(p.scale.on(marks), p.oct.on(marks), host.onKey(marks));
    marks();
    ribbon.addEventListener('hb-ribbon', e => {
      const { x, y, gate } = e.detail;
      if (!host.running || !inst.dev) { if (gate) host.say('press space', 'to start'); return; }
      if (!gate) { host.lift(inst, 'ribbon'); inst.dev.vibrato(0); return; }
      const K = key(), hz = SCALES[p.scale.option] ? K.degreeHz(Math.min(zones() - 1, Math.floor(x * zones()))) : K.semiHz(x * 24);
      host.press(inst, 'ribbon', hz);
      inst.dev.vibrato(y);
    });
  },
});
