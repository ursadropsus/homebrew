// SAMPLER: a field recorder by Depot 44. The red button records what the rack is playing; the rubber keys play it.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { trackLevel, samplePainter } from '../painters.js';
import { pads, mountPads } from '../pads.js';
import { SIZES } from '../sampler.js';

export default await makeBody('sampler', [24, 16], {
  extra: (L, n) => {
    const [rec, file] = L.buttons.map(b => `${place(b)};${raised(L, b.lift)}`);
    return `<hb-screen px="2" style="${place(L.screen)}"></hb-screen>
    <button class="cap sample" style="${rec}" title="record what the rack is playing right now"><span class="led"></span><span>sample</span></button>
    <button class="cap file" style="${file}" title="use a sound file instead (stays on this computer)">open file</button><input type="file" accept="audio/*" hidden>
    ${around(L, 'mode', ['freeze', 'in time', 'tape', 'once'], 27)}${pads(`${place(L.keys)};${raised(L, L.keys.lift)}`)}${number('SAMPLER', n, 'left:268px;top:46px')}`;
  },
  mount(el, inst, host) {
    const { p } = inst, btn = el.querySelector('.sample'), file = el.querySelector('input[type=file]');
    inst.level = trackLevel(() => inst.on() ? inst.meter() : null);
    pick(el, inst, 'mode');
    const ready = () => {
      if (!inst.on()) { host.say('press space', 'to start'); return false; }
      if (!inst.dev.buf) { host.say('press sample first', 'it records what is playing', 2500); return false; }
      return true;
    };
    const light = mountPads(el, inst, host, ready);
    const report = (r, what) => host.say(...{ ok: [what, 'play it with A to L'], silent: ['nothing recorded', 'that was silent'], stopped: ['stopped', 'nothing recorded'] }[r] ?? ['not recorded', r], 2800);
    btn.addEventListener('click', async () => {
      if (!inst.on()) { host.say('press space', 'start the sound first'); return; }
      host.focusOn?.(inst.id);
      if (!inst.dev.take) host.say('sampling', `${p.bars.format()} of ${p.from.format()}`, 2500);
      report(await inst.dev.record(), 'sampled');
    });
    el.querySelector('.file').addEventListener('click', () => { if (inst.on()) file.click(); else host.say('press space', 'start the sound first'); });
    file.addEventListener('change', async () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      host.focusOn?.(inst.id);
      try { report(await inst.dev.loadFile(await f.arrayBuffer()), 'loaded'); } catch { host.say("can't read that", 'not a sound file', 2500); }
    });
    const paint = samplePainter(p, SIZES, () => (inst.on() ? inst.dev : null));
    let taking = null;
    el.querySelector('hb-screen').paint = (...a) => {
      paint(...a);
      light();
      if (taking === !!inst.dev?.take) return;
      taking = !!inst.dev?.take;
      btn.classList.toggle('rec', taking);
      btn.lastElementChild.textContent = taking ? 'stop' : 'sample';
    };
  },
});
