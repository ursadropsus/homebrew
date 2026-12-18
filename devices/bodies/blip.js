// DRONE: a tall signal box by Sundvakt, with a foghorn. Its creature sings along on the screen, and the strip next
// to it shows how loud it is. The four colours of paint go round: DRONE 1, 2, 3, 4, then the first again.
import { makeBody } from './body.js';
import { number } from './names.js';
import { trackLevel, creaturePainter, ladderPainter, VOICE_LOOK } from '../painters.js';

const STRIP = 10;
export default await makeBody('blip', [6, 19], {
  extra: ({ screen: s }, n) => `
    <hb-screen class="creature" px="2" led="round" data-tip="voice|sings along with its voice · asleep when off" style="left:${s.x}px;top:${s.y}px;width:${s.w - STRIP - 2}px;height:${s.h}px"></hb-screen>
    <hb-screen class="ladder" px="2" style="left:${s.x + s.w - STRIP}px;top:${s.y}px;width:${STRIP}px;height:${s.h}px"></hb-screen>${number('DRONE', n, 'right:20px;top:524px')}`,
  mount(el, inst) {
    const look = VOICE_LOOK[(inst.n - 1) % 4], level = inst.level = trackLevel(() => (inst.on() ? inst.dev?.meter : null));
    el.querySelector('.creature').paint = creaturePainter(inst.p, look, level);
    el.querySelector('.ladder').paint = ladderPainter(look[1], level);
  },
});
