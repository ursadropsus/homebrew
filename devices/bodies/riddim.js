// RIDDIM SECTION by Nightjar Hi-Fi: every player has a speaker box of their own. The cones are pieces of the body's own picture, moved by how loud that player is;
// a click on a box takes the player out. The little window counts the bar as reggae is counted: sixteen dots, the third beat (the drop) a bigger one.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { BEATS, PLAYERS, RIDDIMS } from '../riddim.js';

const NAMES = Object.keys(PLAYERS), PUMP = [1.1, 1.5, 1.2, 1.6], DEEP = [0.05, 0.075, 0.045, 0.05];     // how strongly each one's cones move
const inside = r => r - Math.min(6, r * 0.14) * 0.5;        // the part of a speaker that moves

export default await makeBody('riddim', [26, 18], {
  extra: (L, n, q) => {
    const key = id => { const b = L.buttons.find(x => x.id === id); return `${place(b)};${raised(L, b.lift)}`; };
    return `<hb-screen class="count" style="${place(L.screen)}"></hb-screen>
    ${L.boxes.map((b, i) => `<button class="spk" data-toggle="${q(b.id)}" aria-label="${b.id}" title="${b.id}: a click takes them out, another brings them back" style="${place(b, 7)}">${L.cones.filter(c => c.p === i && c.kind === 'cone').map(c => { const r = inside(c.r); return `<i class="cone" data-x="${c.x - r}" data-y="${c.y - r}" style="left:${c.x - r - b.x - 7}px;top:${c.y - r - b.y - 7}px;width:${r * 2}px;height:${r * 2}px"></i>`; }).join('')}<i class="heat"></i></button>`).join('')}
    <button class="cap k-fill" style="${key('fill')}" title="a roll on the timbales up to the next bar">fill</button>
    <button class="cap k-pull" data-do="pull" style="${key('pull')}" title="wind the record back: the band stops, and starts again from the top on the next bar">pull up</button>
    ${around(L, 'beat', Object.keys(BEATS), 26)}${around(L, 'line', Object.keys(RIDDIMS), 26)}${number('RIDDIM SECTION', n, 'left:424px;top:46px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, still = matchMedia('(prefers-reduced-motion: reduce)'), shell = $('.shell'), M = L.margin, boxes = [...el.querySelectorAll('.spk')];
    pick(el, inst, 'beat'); pick(el, inst, 'line');
    for (const c of el.querySelectorAll('.cone')) { c.style.backgroundImage = `url("${shell.src}")`; c.style.backgroundSize = `${L.size[0] + M.left + M.right}px ${L.size[1] + M.top + M.bottom}px`; c.style.backgroundPosition = `${-(M.left + +c.dataset.x)}px ${-(M.top + +c.dataset.y)}px`; }
    const cones = boxes.map(b => [...b.querySelectorAll('.cone')]), heat = boxes.map(b => b.querySelector('.heat')), move = [0, 0, 0, 0], drawn = ['', '', '', ''], rests = [null, null, null, null];
    const ready = () => { if (host.running && inst.dev) { if (p.on.value) return true; host.say('the band is off', 'the footswitch starts it', 2200); return false; } host.say('press space', 'to start'); return false; };
    const fill = $('.k-fill'), pull = $('.k-pull'), light = (b, s) => { b.classList.add('busy'); setTimeout(() => b.classList.remove('busy'), s * 1000); };
    fill.addEventListener('click', () => { if (ready()) { inst.dev.fill(); light(fill, 0.5); } });
    pull.addEventListener('click', () => { if (ready()) { const s = inst.dev.pull(); light(pull, s); host.say('pull up!', 'again, from the top', 2200); } });
    let then = 0;
    $('.count').paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, s = d?.seen, dt = Math.max(0, Math.min(0.1, (now - then) / 1000)), z = w / L.screen.w, W = L.screen.w, H = L.screen.h; then = now;
      const step = host.heardStep?.() ?? -1, at = d && step >= 0 && p.on.value ? d.now(step) : null;
      NAMES.forEach((k, i) => {
        const want = s && d ? Math.min(1, s.lv[i] * PUMP[i]) : 0; move[i] += (want - move[i]) * (1 - Math.exp(-dt / (want > move[i] ? 0.012 : 0.07)));
        const v = Math.round(move[i] * 60) / 60, how = v.toFixed(2); if (how !== drawn[i]) { drawn[i] = how; const size = 1 + v * DEEP[i] * (still.matches ? 0.3 : 1); for (const c of cones[i]) c.style.transform = `scale(${size.toFixed(4)})`; heat[i].style.opacity = (v * 0.8).toFixed(2); }
        const rest = !!at && !at.waits && !at.mix[i]; if (rest !== rests[i]) { rests[i] = rest; boxes[i].classList.toggle('rests', rest); }
      });
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#0c0c0b'; cx.fillRect(0, 0, W, H); cx.textBaseline = 'middle'; cx.font = '9px "nightjar label"';
      cx.fillStyle = '#ffc04a'; cx.textAlign = 'left'; cx.fillText((s?.pull && d ? 'PULL UP!' : p.line.option).toUpperCase(), 6, 9.5); cx.textAlign = 'right'; cx.fillStyle = '#a58b4c'; cx.fillText(at && !at.waits ? `BAR ${at.bar + 1}` : '', W - 6, 9.5);
      for (let i = 0; i < 16; i++) { const on = at && !at.waits && Math.floor(at.unit / d.pace) === Math.floor(i / d.pace), big = i % 4 === 0; cx.beginPath(); cx.arc(8.5 + i * 7.15, 21, i === 8 ? 2.9 : big ? 2.2 : 1.5, 0, 7); cx.fillStyle = on ? '#fff0c4' : i === 8 ? '#c0391f' : big ? '#8a6a2a' : '#453a20'; if (on) { cx.shadowColor = '#ffb52e'; cx.shadowBlur = 8 * z; } cx.fill(); cx.shadowBlur = 0; }
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
