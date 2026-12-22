// SINGER: a speaking machine by Institut K. The line is typed straight onto its strip of paper; the word being sung turns red on it, and
// a click on a word makes the next note start there. Beside it an X-ray of the head: jaw, tongue and lips stand where the voice really has them.
import { makeBody } from './body.js';
import { number } from './institut.js';
import { place, raised } from './names.js';
import { speech, LONGEST } from '../speech.js';
import { FIRST } from '../singer.js';

const TIP = new Set(['T', 'D', 'N', 'S', 'Z', 'L', 'TH', 'DH', 'CH', 'JH']), SHUT = new Set(['P', 'B', 'M']), BITE = new Set(['F', 'V']);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;

export default await makeBody('singer', [26, 13], {
  extra: (L, n) => `<hb-screen class="xray" style="${place(L.xray)}"></hb-screen>
    <div class="line" style="${place(L.paper)}"><div class="said" aria-hidden="true"></div>
      <textarea maxlength="${LONGEST}" spellcheck="false" autocomplete="off" aria-label="the words it sings" title="type what it sings · enter: says it · click a word: the next note starts there · ~ holds a vowel for one more note · [HH AH L OW] spells by sounds"></textarea></div>
    <button class="speakkey" title="says the whole line by itself · once more: stops" style="${place(L.speak)};${raised(L, 10)}"><span>speak</span></button>${number(L, 'SINGER', n)}`,
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), box = $('textarea'), said = $('.said'), key = $('.speakkey'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const line = () => inst.opts.words ?? FIRST;
    let shown = null, marks = [], lit = -2, next = -2, talking = null;
    // the same words behind the text field, one mark per word
    const write = () => {
      shown = line(); lit = next = -2; marks = []; said.textContent = '';
      const { words } = speech(shown); let at = 0;
      for (const w of words) { said.append(shown.slice(at, w.from)); const m = document.createElement('b'); m.textContent = shown.slice(w.from, w.to); said.append(m); marks.push(m); at = w.to; }
      said.append(shown.slice(at) + '\n'); said.scrollTop = box.scrollTop;
    };
    box.value = line(); write();
    box.addEventListener('input', () => { inst.opts.words = box.value; inst.dev?.reword(); write(); });
    box.addEventListener('change', () => host.changed());
    box.addEventListener('scroll', () => { said.scrollTop = box.scrollTop; });
    box.addEventListener('click', () => {
      if (box.selectionStart !== box.selectionEnd) return;
      const { words, syl } = speech(line()), w = words.findIndex(w => box.selectionStart <= w.to), k = syl.findIndex(s => s.word === w);
      if (k >= 0) inst.dev?.from(k);
    });
    const speak = () => {
      if (!host.running || !inst.dev) { host.say('press space', 'to start'); return; }
      if (!speech(line()).syl.length) { host.say('no words yet', 'type some on the paper'); return; }
      if (inst.dev.ask() && p.rhythm.value) host.say('on the next beat', '', 900);
    };
    box.addEventListener('keydown', e => {                    // typing here plays no notes and undoes no knobs
      e.stopPropagation();
      if (e.code === 'Escape') box.blur();
      else if (e.code === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!e.repeat) { inst.dev?.quiet(); speak(); } }
    });
    box.addEventListener('keyup', e => e.stopPropagation());
    key.addEventListener('click', speak);
    // a press anywhere else puts the pen down (dragging a module keeps the focus), so the keys play notes again
    const away = e => { if (document.activeElement === box && e.target !== box) box.blur(); };
    document.addEventListener('pointerdown', away, true); inst.unsubs.push(() => document.removeEventListener('pointerdown', away, true));

    let jaw = 0, fx = 0.4, fy = 0.4, tip = 0, lip = 0, round = 0, glow = 0, last = 0;
    $('.xray').paint = (cx, w, h, u, now) => {
      const d = inst.on() ? inst.dev : null, s = d?.seen, dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (shown !== line()) { if (document.activeElement !== box) box.value = line(); write(); }
      // the word being sung, filled as far as its syllables have come; a thin line under the one that's next
      const { syl } = speech(shown), k = s && s.k >= 0 && s.k < syl.length ? s.k : -1, n = d && syl.length ? d.next % syl.length : -1;
      if (k !== lit) { marks.forEach(m => { m.className = m.className.replace(/\bnow\b/, '').trim(); m.style.removeProperty('--done'); }); const m = marks[syl[k]?.word]; if (m) { const [i, of] = syl[k].part ?? [0, 1]; m.classList.add('now'); m.style.setProperty('--done', `${(i + 1) / of * 100}%`); if (document.activeElement !== box) { const y = m.offsetTop - said.clientHeight / 2 + 12; if (Math.abs(y - box.scrollTop) > 24) box.scrollTop = y; } } lit = k; }
      if (n !== next) { marks.forEach(m => m.classList.remove('next')); marks[syl[n]?.word]?.classList.add('next'); next = n; }
      const busy = !!d && (d.asked || d.until > d.ac.currentTime);
      if (busy !== talking) { talking = busy; key.classList.toggle('on', busy); key.firstChild.textContent = busy ? 'stop' : 'speak'; }

      // where the parts of the mouth go
      const e = calm.matches ? 1 - Math.exp(-dt / 0.12) : 1 - Math.exp(-dt / 0.022), on = s && s.p, F = s?.F ?? [500, 1500, 2500], to = (a, b) => a + (b - a) * e;
      jaw = to(jaw, on ? clamp((F[0] - 220) / 560) : 0.06); fx = to(fx, on ? clamp((F[1] - 700) / 1600) : 0.45); fy = to(fy, on ? 1 - clamp((F[0] - 260) / 520) : 0.45);
      tip = to(tip, on && TIP.has(s.p) ? 1 : 0); lip = to(lip, on && (SHUT.has(s.p) ? 1 : BITE.has(s.p) ? 0.7 : 0)); round = to(round, on && /^(W|UW|OW|AO|OY|UH|SH|R)$/.test(s.p) ? 1 : 0);
      glow = Math.max(on ? Math.min(1, s.amp) : 0, glow * Math.exp(-dt / 0.15));
      const W = L.xray.w, z = w / W, j = jaw * 13 * (1 - lip), out = round * 5, H = L.xray.h;
      cx.setTransform(z, 0, 0, z, 0, 0);
      const bg = cx.createRadialGradient(70, 75, 10, 74, 83, 110); bg.addColorStop(0, '#16303a'); bg.addColorStop(1, '#060d12'); cx.fillStyle = bg; cx.fillRect(0, 0, W, H);
      cx.lineJoin = cx.lineCap = 'round';
      // flesh
      cx.beginPath(); cx.moveTo(30, H); cx.bezierCurveTo(36, 140, 30, 126, 22, 110); cx.bezierCurveTo(2, 74, 12, 16, 66, 13); cx.bezierCurveTo(104, 11, 119, 34, 117, 53); cx.quadraticCurveTo(120, 60, 133, 76); cx.quadraticCurveTo(132, 82, 120, 83);
      cx.quadraticCurveTo(121 + out, 88, 125 + out, 91); cx.lineTo(117, 95 + lip * 2); cx.lineTo(115, 96 + j); cx.quadraticCurveTo(125 + out, 98 + j, 120 + out, 104 + j); cx.quadraticCurveTo(121, 118 + j, 110, 124 + j); cx.quadraticCurveTo(94, 130 + j * 0.8, 82, 134); cx.quadraticCurveTo(84, 150, 88, H); cx.closePath();
      cx.fillStyle = 'rgba(120, 190, 205, .13)'; cx.fill(); cx.strokeStyle = 'rgba(160, 220, 230, .5)'; cx.lineWidth = 1.2; cx.stroke();
      // skull
      cx.beginPath(); cx.moveTo(28, 92); cx.bezierCurveTo(14, 60, 24, 22, 66, 20); cx.bezierCurveTo(98, 19, 111, 36, 110, 52); cx.lineTo(107, 58); cx.lineTo(113, 72); cx.lineTo(112, 84); cx.lineTo(78, 80); cx.lineTo(60, 90); cx.quadraticCurveTo(44, 100, 28, 92);
      cx.fillStyle = 'rgba(190, 232, 236, .2)'; cx.fill(); cx.strokeStyle = 'rgba(214, 244, 246, .55)'; cx.lineWidth = 1.6; cx.stroke();
      // the jaw hangs from its joint by the ear
      cx.save(); cx.translate(62, 80); cx.rotate(j / 62);
      cx.beginPath(); cx.moveTo(-3, 0); cx.lineTo(5, 0); cx.lineTo(9, 28); cx.lineTo(47, 23); cx.lineTo(49, 17); cx.lineTo(53, 18); cx.lineTo(52, 32); cx.quadraticCurveTo(30, 44, 5, 38); cx.closePath();
      cx.fillStyle = 'rgba(200, 236, 240, .32)'; cx.fill(); cx.strokeStyle = 'rgba(214, 244, 246, .6)'; cx.lineWidth = 1.2; cx.stroke();
      cx.fillStyle = 'rgba(240, 252, 252, .85)'; for (let i = 0; i < 5; i++) cx.fillRect(28 + i * 5, 16.5 + (4 - i) * 0.7, 4, 6);
      cx.restore();
      cx.fillStyle = 'rgba(240, 252, 252, .85)'; for (let i = 0; i < 5; i++) cx.fillRect(90 + i * 5, 82 + i * 0.5, 4, 7);
      // tongue
      const bx = 78 + fx * 20, by = 113 + j * 0.45 - fy * 21, tx = 108 - (1 - fx) * 6, ty = 104 + j * 0.8 - tip * (12 + j * 0.8);
      cx.beginPath(); cx.moveTo(68, 128); cx.bezierCurveTo(62, 108, bx - 18, by, bx, by); cx.bezierCurveTo(bx + 11, by, tx - 6, ty - 1, tx, ty); cx.quadraticCurveTo(tx + 1, ty + 5, 98, 114 + j * 0.8); cx.quadraticCurveTo(86, 126, 68, 128);
      cx.fillStyle = `rgba(255, ${116 - glow * 30}, ${104 - glow * 30}, ${0.5 + glow * 0.4})`; cx.fill(); cx.strokeStyle = 'rgba(255, 190, 176, .7)'; cx.lineWidth = 1; cx.stroke();
      // spine, and the cords in the throat
      cx.fillStyle = 'rgba(200, 236, 240, .28)'; for (let i = 0; i < 5; i++) { cx.beginPath(); cx.roundRect(40 + i * 0.8, 102 + i * 13, 13, 10, 3); cx.fill(); }
      const buzz = calm.matches ? 0 : glow * Math.sin(now * 0.09) * 2.4; cx.strokeStyle = `rgba(255, 120, 104, ${0.4 + glow * 0.6})`; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(62, 147); cx.lineTo(68 + buzz, 144); cx.moveTo(76, 147); cx.lineTo(70 - buzz, 144); cx.stroke();
      // its eye is a lamp
      cx.strokeStyle = 'rgba(214, 244, 246, .6)'; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(97, 58, 7.5, 0, TAU); cx.stroke();
      cx.fillStyle = `rgba(255, 64, 72, ${inst.on() ? 0.35 + glow * 0.65 : 0.12})`; if (glow > 0.05) { cx.shadowColor = '#ff4048'; cx.shadowBlur = 14 * glow * z; } cx.beginPath(); cx.arc(97, 58, 3.6, 0, TAU); cx.fill(); cx.shadowBlur = 0;
      // the sound, by the letter
      cx.font = '9px "institut label"'; cx.fillStyle = 'rgba(190, 232, 236, .75)'; cx.textAlign = 'right'; cx.fillText(on ? s.p === 'AX' ? 'UH' : s.p : '', W - 8, H - 8); cx.textAlign = 'left';
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
