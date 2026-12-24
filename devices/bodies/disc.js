// DISC PLAYER by Pokko: the disc spins in its round window as fast as it plays (and stops where it stopped), the screen says
// which track, how far in and how fast; two round keys go back and on.
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { pixelText, textWidth } from '../../kit/kit.js';
import { TRACKS, ORDERS } from '../disc.js';

// in order, repeat one, shuffle
const ORDER_ICONS = ['M1.5 5.5H11.5M8.5 2.5L11.5 5.5L8.5 8.5', 'M3 2.5H10A2.5 3 0 0 1 10 8.5H4M6 6.5L4 8.5L6 10.5', 'M1 3H4L9 8H12.5M1 8H4L9 3H12.5M11 1.5L12.5 3L11 4.5M11 6.5L12.5 8L11 9.5'];
const ICONS = { back: 'M3 2V10M11 2L4.5 6L11 10Z', next: 'M11 2V10M3 2L9.5 6L3 10Z' };
export default await makeBody('disc', [18, 10], {
  extra: (L, n) => `<div class="mdisc" style="${place(L.disc, 5)}"><i class="spin"><b></b></i><i class="sheen"></i></div>
    <hb-screen px="2" style="${place(L.screen, 5)}"></hb-screen>
    ${L.keys.map(k => `<button class="mdkey" data-dir="${k.id === 'back' ? -1 : 1}" title="${k.id === 'back' ? 'back to the start of the track (twice: the track before)' : 'the next track'}" aria-label="${k.id === 'back' ? 'back' : 'next track'}"
      style="left:${k.x - k.r}px;top:${k.y - k.r}px;width:${k.r * 2}px;height:${k.r * 2}px;${raised(L, 9)}"><svg viewBox="0 0 14 12" width="14" height="12" aria-hidden="true"><path d="${ICONS[k.id]}"/></svg></button>`).join('')}
    ${around(L, 'order', ORDER_ICONS.map((d, i) => `<svg viewBox="0 0 14 11" width="14" height="11" aria-label="${ORDERS[i]}"><path d="${d}"/></svg>`), 26)}${number('DISC PLAYER', n, 'left:444px;top:253px')}`,
  mount(el, inst, host) {
    const { p } = inst, $ = s => el.querySelector(s), dev = () => (inst.on() ? inst.dev : null);
    for (const b of el.querySelectorAll('.mdkey')) b.addEventListener('click', e => {
      e.stopPropagation();
      const dir = +b.dataset.dir, d = dev();
      if (d) d.skip(dir); else if (dir > 0) p.track.set((p.track.base + 1) % TRACKS.length, 'ui');
    });
    pick(el, inst, 'order');
    $('hb-screen').paint = painter(p, dev);
    spin($('.mdisc .spin'), inst, dev);
  },
});

const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// track number and a play / stop sign, the title running by when it doesn't fit, then time and speed
function painter(p, dev) {
  return (cx, w, h, u, now, c) => {
    const d = dev(), i = p.track.value, song = TRACKS[i], playing = !!d?.src, lit = '#bff3ff', dim = c.dim;
    pixelText(cx, `${String(i + 1).padStart(2, '0')}/${String(TRACKS.length).padStart(2, '0')}`, 2, 2, 1, lit);
    cx.fillStyle = playing ? lit : dim;
    if (playing) { cx.beginPath(); cx.moveTo(w - 8, 2); cx.lineTo(w - 3, 4.5); cx.lineTo(w - 8, 7); cx.fill(); } else if (p.on.value) cx.fillRect(w - 8, 2, 2, 5), cx.fillRect(w - 5, 2, 2, 5);
    else cx.fillRect(w - 8, 2, 5, 5);
    const name = song.title.toUpperCase(), tw = textWidth(name);
    cx.save(); cx.beginPath(); cx.rect(2, 10, w - 4, 7); cx.clip();
    const x = tw <= w - 4 ? 2 : 2 - ((now / 60) % (tw + 20));
    pixelText(cx, name, x, 11, 1, '#ffffff');
    if (tw > w - 4) pixelText(cx, name, x + tw + 20, 11, 1, '#ffffff');
    cx.restore();
    const at = d?.where?.() ?? 0, len = d?.buf?.duration;
    const left = !d ? 'press space' : d.loading ? 'loading' : d.failed === i ? 'no disc' : `${time(at)} ${len ? '/ ' + time(len) : ''}`;
    pixelText(cx, left, 2, h - 7, 1, d && !d.loading ? lit : dim);
    const r = d?.rate ?? 1, right = p.sync.value ? `x${r.toFixed(2)}` : `${Math.round(song.bpm)}BPM`;
    pixelText(cx, right, w - 2, h - 7, 1, p.sync.value ? '#ffd23f' : dim, 'right');
    if (len) { cx.fillStyle = '#1d4a5e'; cx.fillRect(2, h - 10, w - 4, 1); cx.fillStyle = lit; cx.fillRect(2, h - 10, Math.round((w - 4) * at / len), 1); }
  };
}

// the disc turns with what plays: as fast as it plays, still where it stopped
function spin(disc, inst, dev) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, last = performance.now(), turn = Math.random() * 360, speed = 0;
  const frame = now => {
    raf = nextFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000), d = dev(); last = now;
    const to = d?.src ? 200 * d.src.rate : 0;
    speed += (to - speed) * Math.min(1, dt * (to > speed ? 4 : 2.5));      // spins up, and runs down after a stop
    if (speed < 0.5 && !to) return;
    turn = (turn + speed * dt * (calm.matches ? 0.25 : 1)) % 360;
    disc.style.transform = `rotate(${turn.toFixed(2)}deg)`;
  };
  disc.style.transform = `rotate(${turn}deg)`;
  raf = nextFrame(frame);
  inst.unsubs.push(() => caf(raf));
}
