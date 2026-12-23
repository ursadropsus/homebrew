// TAPPER by Kleinkram: one fat button for the rack's tempo, its number in lights, and four small keys to correct it
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { pixelText } from '../../kit/pixel.js';
import { ENOUGH, tapper } from '../tap.js';

const KEYS = { less: ['−', 'one bpm slower'], more: ['+', 'one bpm faster'], half: ['½', 'half as fast'], twice: ['×2', 'twice as fast'] };
const LIT = '#ffcf3a', DIM = '#4d3f1c';
export default await makeBody('tapper', [6, 9], {
  extra: (L, n) => {
    const [x0, y0, x1, y1] = L.extras[0].rect, B = L.button;
    return `<hb-screen class="tempo" px="2" style="${place(L.screen)}"></hb-screen>
    <span class="fatcap" style="left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px"></span>
    <button class="taphere" aria-label="tap the tempo" title="tap along with what you hear, four times or more: the whole rack takes that tempo, and your first tap is the one" style="${place({ x: B.x - B.r, y: B.y - B.r, w: B.r * 2, h: B.r * 2 })};${raised(L, B.h)}"></button>
    ${L.keys.map(k => `<button class="smallkey" data-do="${k.id}" aria-label="${KEYS[k.id][1]}" title="${KEYS[k.id][1]}" style="${place(k)};${raised(L, L.keylift)}">${KEYS[k.id][0]}</button>`).join('')}` + number('TAPPER', n, 'left:102px;top:53px');
  },
  mount(el, inst, host) {
    const $ = s => el.querySelector(s), cap = $('.fatcap'), hit = $('.taphere'), T = host.tempo;
    cap.style.backgroundImage = `url(${new URL('./tapper/cap.webp', import.meta.url).href})`;
    const taps = tapper(host, () => {}, { idle: true, then: 'the whole rack follows' });
    const press = e => { cap.classList.add('down'); taps.tap(e); }, up = () => cap.classList.remove('down');
    hit.addEventListener('pointerdown', e => { if (!e.button) press(e); });
    hit.addEventListener('keydown', e => { if (e.code === 'Enter' && !e.repeat) press(e); }); hit.addEventListener('keyup', up); hit.addEventListener('blur', up);
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    inst.unsubs.push(() => { taps.stop(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
    const ways = { less: v => v - 1, more: v => v + 1, half: v => v / 2, twice: v => v * 2 };
    el.addEventListener('click', e => {
      const id = e.target.closest('.smallkey')?.dataset.do; if (!id) return;
      const to = Math.round(ways[id](T.base));
      if (to < T.min || to > T.max) { host.say(to < T.min ? 'too slow' : 'too fast', `the tempo goes from ${T.min} to ${T.max} bpm`, 2000); return; }
      T.set(to, 'ui'); host.say(`${T.base} bpm`, KEYS[id][1], 1400);
    });
    $('.tempo').paint = (cx, w, h) => {
      const now = taps.now(), v = now?.bpm ?? T.value, on = inst.on();
      cx.clearRect(0, 0, w, h);
      pixelText(cx, now && !now.bpm ? '--' : Math.round(v), 3, 2, 3, LIT); pixelText(cx, now ? 'TAP' : 'BPM', w - 3, 12, 1, now ? '#ff7a5c' : LIT, 'right');
      // while you tap: how many taps; else the beat of the bar the rack is on
      const at = now ? Math.min(ENOUGH, now.count) : on ? Math.floor(host.position(inst.dev.ac.currentTime) / 4) % 4 : -1;
      for (let i = 0; i < 4; i++) { cx.fillStyle = (now ? i < at : i === at) ? (now ? '#ff7a5c' : LIT) : DIM; cx.fillRect(3 + i * 13, h - 4, 10, 2); }
    };
  },
});
