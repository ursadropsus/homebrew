// ARPEGGIATOR by Pokko: the running notes on one wide screen.
import { makeBody } from './body.js';
import { around, number, pick, place } from './names.js';
import { arpPainter } from '../painters.js';

// up, down, up + down, as played, random
const ICONS = ['M2 9L12 2M7 2H12V6', 'M2 2L12 9M12 5V9H7', 'M1 9L7 2L13 9', 'M2 6H3M7 3H8M11 8H12', 'M2 2H12V10H2ZM5 4.500V5M9 7.500V8'];
export default await makeBody('arp', [20, 10], {
  extra: (L, n) => `<hb-screen px="2" style="${place(L.screen)}"></hb-screen><div class="plays" style="left:474px;top:84px;width:92px"></div>
    ${around(L, 'order', ICONS.map(d => `<svg viewBox="0 0 14 11" width="14" height="11" aria-hidden="true"><path d="${d}"/></svg>`), 26)}${number('ARPEGGIATOR', n, 'left:436px;top:253px')}`,
  mount(el, inst, host) {
    const plays = el.querySelector('.plays'), follow = () => {
      const to = host.seqTarget(inst.id);
      plays.textContent = to ? `plays ${host.nameOf(to)}` : 'plug it into a LEAD';
      plays.classList.toggle('lost', !to);
    };
    host.addEventListener('change', follow);
    inst.unsubs.push(() => host.removeEventListener('change', follow));
    follow(); pick(el, inst, 'order');
    el.querySelector('hb-screen').paint = arpPainter(inst.p, () => (inst.on() ? inst.dev : null));
  },
});
