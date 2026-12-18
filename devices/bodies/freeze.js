// FREEZE: black glass by Vantis Orbital. Press the block of ice to hold the sound; it glows while it does.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { trackLevel, freezePainter } from '../painters.js';

export default await makeBody('freeze', [22, 9], {
  extra: (L, n, q) => `<hb-screen px="2" style="${place(L.screen)}"></hb-screen>
    <button class="ice" data-toggle="${q('hold')}" title="hold what is playing as an endless pad · again to let go" style="${place(L.ice)};${raised(L, L.ice.lift)}"><span>freeze</span></button>
    <button class="slim" data-grab title="hold what is playing right now" style="left:554px;top:57px;width:56px;height:66px;white-space:normal;justify-content:center;text-align:center;line-height:1.5">grab again</button>${number('FREEZE', n, 'right:24px;top:226px')}`,
  mount(el, inst) {
    const { p } = inst;
    el.querySelector('[data-grab]').addEventListener('click', () => { if (p.hold.value) inst.dev?.grab(); else p.hold.set(1, 'ui'); });
    el.querySelector('hb-screen').paint = freezePainter(p, trackLevel(() => (inst.on() ? inst.meter() : null)), () => (inst.on() ? inst.dev : null));
  },
});
