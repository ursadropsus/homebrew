// DISC PLAYER by Pokko: the disc spins in its round window as fast as it plays (and stops where it stopped), the screen says
// which track, how far in and how fast; two round keys go back and on.
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { pixelText, textWidth } from '../../kit/kit.js';
import { TRACKS, ORDERS, keepFile } from '../disc.js';

// in order, repeat one, shuffle
const ORDER_ICONS = ['M1.5 5.5H11.5M8.5 2.5L11.5 5.5L8.5 8.5', 'M3 2.5H10A2.5 3 0 0 1 10 8.5H4M6 6.5L4 8.5L6 10.5', 'M1 3H4L9 8H12.5M1 8H4L9 3H12.5M11 1.5L12.5 3L11 4.5M11 6.5L12.5 8L11 9.5'];
const ICONS = { back: 'M3 2V10M11 2L4.5 6L11 10Z', next: 'M11 2V10M3 2L9.5 6L3 10Z', open: 'M2.5 10.5H11.5M7 1.5L11.5 7H2.5Z' };
const SAYS = { back: ['back to the start of the track (twice: the track before)', 'back'], next: ['the next track', 'next track'], open: ['play a file of your own: WAV, MP3 and others, or only the sound of a video · or drop it on here · it stays on this computer', 'open a sound or video file'] };
export default await makeBody('disc', [18, 10], {
  extra: (L, n) => `<div class="mdisc" style="${place(L.disc, 5)}"><i class="spin"><b></b></i><i class="sheen"></i></div>
    <hb-screen px="2" style="${place(L.screen, 5)}"></hb-screen>
    ${L.keys.map(k => `<button class="mdkey" data-key="${k.id}" title="${SAYS[k.id][0]}" aria-label="${SAYS[k.id][1]}"
      style="left:${k.x - k.r}px;top:${k.y - k.r}px;width:${k.r * 2}px;height:${k.r * 2}px;${raised(L, 9)}"><svg viewBox="0 0 14 12" width="14" height="12" aria-hidden="true"><path d="${ICONS[k.id]}"/></svg></button>`).join('')}<input type="file" accept="audio/*,video/*" hidden>
    ${around(L, 'order', ORDER_ICONS.map((d, i) => `<svg viewBox="0 0 14 11" width="14" height="11" aria-label="${ORDERS[i]}"><path d="${d}"/></svg>`), 26)}${number('DISC PLAYER', n, 'left:444px;top:253px')}`,
  mount(el, inst, host) {
    const { p } = inst, $ = s => el.querySelector(s), dev = () => (inst.on() ? inst.dev : null), file = $('input[type=file]'); let gone = false, reading = false; inst.unsubs.push(() => { gone = true; });
    for (const b of el.querySelectorAll('.mdkey')) b.addEventListener('click', e => {
      e.stopPropagation();
      if (b.dataset.key === 'open') { file.click(); return; }
      const dir = b.dataset.key === 'back' ? -1 : 1, d = dev(), last = p.track.base === TRACKS.length - 1;
      if (d) d.skip(dir); else if (dir > 0) { if (p.own.value) { p.own.set(0, 'ui'); p.track.set(0, 'ui'); } else if (last && inst.opts.sample) p.own.set(1, 'ui'); else p.track.set(last ? 0 : p.track.base + 1, 'ui'); }
    });
    // a file of one's own; dropped files come here too (main.js)
    inst.open = async f => {
      if (reading) { host.say('one moment', 'still reading the last one'); return; }
      reading = true; host.say('reading', f.name, 2500);
      try {
        const { id, kept } = await keepFile(f, host.samples, host.ac?.sampleRate); if (gone) return;
        Object.assign(inst.opts, { sample: id, wants: f.name.slice(0, 120) }); p.own.set(1, 'mark'); p.on.set(1, 'mark'); inst.dev?.recall(); host.changed();
        host.say(...(!kept ? ['not saved', 'storage is full: it is gone after a reload'] : ['your file is in', host.running ? 'it plays from the next beat' : 'press start: it plays from its beginning']), 3000);
      } catch (err) { host.say("can't play that", err.message, 3500); } finally { reading = false; }
    };
    file.addEventListener('change', () => { const f = file.files[0]; file.value = ''; if (f) inst.open(f); });
    el.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); el.classList.add('dropping'); } });
    for (const n of ['dragleave', 'drop']) el.addEventListener(n, () => el.classList.remove('dropping'));
    pick(el, inst, 'order');
    $('hb-screen').paint = painter(inst, dev, () => reading);
    spin($('.mdisc .spin'), inst, dev);
  },
});

const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// track number and a play / stop sign, the title running by when it doesn't fit, then time and speed
function painter(inst, dev, reading) {
  const { p } = inst;
  return (cx, w, h, u, now, c) => {
    const d = dev(), i = p.track.value, mine = !!p.own.value && !!inst.opts.sample, song = mine ? { title: (inst.opts.wants ?? 'your file').replace(/\.\w{2,4}$/, '') } : TRACKS[i], playing = !!d?.src, lit = '#bff3ff', dim = c.dim;
    pixelText(cx, mine ? 'YOUR FILE' : `${String(i + 1).padStart(2, '0')}/${String(TRACKS.length).padStart(2, '0')}`, 2, 2, 1, lit);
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
    const left = !d ? 'press space' : reading() || d.loading ? 'loading' : d.failed ? (mine ? 'not here' : 'no disc') : d.done ? 'the end' : `${time(at)} ${len ? '/ ' + time(len) : ''}`;
    pixelText(cx, left, 2, h - 7, 1, d && !d.loading ? lit : dim);
    const r = d?.rate ?? 1, right = mine ? '' : p.sync.value ? `x${r.toFixed(2)}` : `${Math.round(song.bpm)}BPM`;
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
