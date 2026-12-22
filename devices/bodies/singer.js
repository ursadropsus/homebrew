// SINGER: a speaking machine by Institut K. The line is typed straight onto its strip of paper; the word being sung turns red on it, and
// a click on a word makes the next note start there. Beside it, in a deep box, a hologram of its head: jaw, tongue and lips stand where the voice
// really has them, and the knobs show on it (singer/holo.js). While it loops, the lower edge of the paper shows the round, step by step.
import { makeBody } from './body.js';
import { number } from './institut.js';
import { place, raised } from './names.js';
import { speech, LONGEST } from '../speech.js';
import { FIRST, lapOf } from '../singer.js';
import { hologram } from './singer/holo.js';

const TIP = new Set(['T', 'D', 'N', 'S', 'Z', 'L', 'TH', 'DH', 'CH', 'JH']), SHUT = new Set(['P', 'B', 'M']), BITE = new Set(['F', 'V']);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;

export default await makeBody('singer', [26, 13], {
  extra: (L, n, q) => `<hb-screen class="holo" style="${place(L.holo)}"></hb-screen>
    <div class="line" style="${place(L.paper)}"><div class="said" aria-hidden="true"></div>
      <textarea maxlength="${LONGEST}" spellcheck="false" autocomplete="off" aria-label="the words it sings" title="type what it sings · enter: says it · click a word: the next note starts there · ~ holds a vowel for one more note · - is a rest in a loop · [HH AH L OW] spells by sounds"></textarea>
      <hb-screen class="lane" title="one round of the loop, a 16th a step · click a word: it comes one step later · click a dot: takes that rest out"></hb-screen></div>
    <button class="speakkey" title="says the whole line by itself · once more: stops · in a loop: from the top, on the next beat" style="${place(L.speak)};${raised(L, 10)}"><span>speak</span></button>
    <button class="speakkey loopkey" data-toggle="${q('loop')}" title="goes round and round with the line, locked to the beat · notes you play then give the pitch" style="${place(L.loop)};${raised(L, 10)}"><span>loop</span></button>${number(L, 'SINGER', n)}`,
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), box = $('textarea'), said = $('.said'), key = $('.speakkey'), loopkey = $('.loopkey'), still = matchMedia('(prefers-reduced-motion: reduce)');
    const line = () => inst.opts.words ?? FIRST;
    let shown = null, marks = [], lit = -2, next = -2, talking = null, fits = null;
    // the same words behind the text field, one mark per word
    const write = () => {
      shown = line(); lit = next = -2; fits = null; marks = []; said.textContent = '';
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
      const { words, syl } = speech(line()); if (p.loop.value) return; const w = words.findIndex(w => box.selectionStart <= w.to), k = syl.findIndex(s => s.word === w);
      if (k >= 0) inst.dev?.from(k);
    });
    const speak = () => {
      if (!host.running || !inst.dev) { host.say('press space', 'to start'); return; }
      if (!speech(line()).syl.length) { host.say('no words yet', 'type some on the paper'); return; }
      if (inst.dev.ask() && (p.rhythm.value || p.loop.value)) host.say('on the next beat', '', 900);
    };
    box.addEventListener('keydown', e => {                    // typing here plays no notes and undoes no knobs
      e.stopPropagation();
      if (e.code === 'Escape') box.blur();
      else if (e.code === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!e.repeat) { if (!p.loop.value) inst.dev?.quiet(); speak(); } }
    });
    box.addEventListener('keyup', e => e.stopPropagation());
    key.addEventListener('click', speak);
    // a press anywhere else puts the pen down (dragging a module keeps the focus), so the keys play notes again
    const away = e => { if (document.activeElement === box && e.target !== box) box.blur(); };
    document.addEventListener('pointerdown', away, true); inst.unsubs.push(() => document.removeEventListener('pointerdown', away, true));

    // ---------- the round, on the lower edge of the paper: a block for every syllable on its 16th ----------
    const lane = $('.lane'), lap = () => (last = lapOf(line(), p, host, last)); let last = null, asLoop = null;
    const edit = text => { inst.opts.words = box.value = text; inst.dev?.reword(); write(); host.changed(); };
    lane.addEventListener('click', e => {
      const L1 = lap(), r = lane.getBoundingClientRect(), at = Math.floor((e.clientX - r.left) / r.width * L1.steps + 1e-6), { words, syl } = speech(line());
      if (!p.rhythm.base) { host.say('no steps yet', 'RHYTHM puts the words on steps', 2200); return; }
      const rest = L1.rests.find(q => q.at <= at && at < q.at + 2 ** (p.rhythm.base - 1)), n = L1.notes.findLast(n => n.at <= at);
      if (rest) { const w = words[rest.word]; edit((line().slice(0, w.from) + line().slice(w.from + 1)).replace(/ {2,}/g, ' ').trimStart()); }
      else if (n && at < n.at + Math.ceil(n.len)) { const w = words[syl[n.k].word], t = line().slice(0, w.from) + '- ' + line().slice(w.from); if (t.length <= LONGEST) edit(t); }
    });
    lane.paint = (cx, w, h) => {
      const R = lap(), { words, syl } = speech(line()), z = h / L.lane.h, step = w / R.steps, now = inst.on() && host.running ? inst.dev.where() : null, beat = 4;
      cx.fillStyle = '#e6dcc4'; cx.fillRect(0, 0, w, h);
      for (let i = 0; i < R.steps; i += R.steps > 64 ? 4 : 1) { cx.fillStyle = i % 16 === 0 ? '#26302e' : i % beat === 0 ? 'rgba(38, 48, 46, .45)' : 'rgba(38, 48, 46, .14)'; cx.fillRect(Math.round(i * step), 0, Math.max(1, z * (i % 16 ? 0.7 : 1.2)), h); }
      cx.font = `${11 * z}px ZF2334, monospace`; cx.textBaseline = 'middle';
      for (const n of R.notes) {
        const s = syl[n.k], x = n.at * step, wide = Math.max(2, Math.min(n.len, R.steps - n.at) * step - 1.5 * z), lit = now != null && now >= n.at && now < n.at + n.len;
        cx.fillStyle = lit ? '#e0303e' : n.tie ? 'rgba(194, 42, 56, .28)' : s.word % 2 ? '#6d8682' : '#3f4d49'; cx.beginPath(); cx.roundRect(x + z, 4 * z, wide, h - 8 * z, 2.5 * z); cx.fill();
      }
      // the words over their blocks, as far as those reach
      cx.fillStyle = '#f8f1de';
      for (const n of R.notes) { const s = syl[n.k]; if (n.tie || s.part?.[0]) continue; const end = R.notes.findLast(q => syl[q.k].word === s.word && !q.tie), x = n.at * step; cx.save(); cx.beginPath(); cx.rect(x, 0, (end.at - n.at + Math.min(end.len, R.steps - end.at)) * step - 2 * z, h); cx.clip(); cx.fillText(words[s.word].text, x + 3.5 * z, h / 2 + 0.5 * z); cx.restore(); }
      cx.fillStyle = 'rgba(194, 42, 56, .7)'; for (const r of R.rests) { cx.beginPath(); cx.arc((r.at + 2 ** (p.rhythm.base - 1) / 2) * step, h / 2, 2 * z, 0, TAU); cx.fill(); }
      if (now != null) { cx.fillStyle = '#c22a38'; cx.fillRect(now * step - z * 0.8, 0, 1.6 * z, h); }
    };

    const holo = hologram(), m = { jaw: 0, front: 0.4, high: 0.4, tip: 0, shut: 0, round: 0, glow: 0, turn: 0, nod: 0, power: 0 }; let then = 0, was = -1, kick = 0;
    $('.holo').paint = (cx, w, h, u, now) => {
      const d = inst.on() ? inst.dev : null, s = d?.seen, dt = Math.min(0.1, (now - then) / 1000), looping = !!p.loop.value; then = now;
      if (shown !== line()) { if (document.activeElement !== box) box.value = line(); write(); }
      if (looping !== asLoop) { asLoop = looping; $('.line').classList.toggle('loops', looping); loopkey.setAttribute('aria-pressed', looping); lit = next = -2; }
      // the word being sung, filled as far as its syllables have come; a thin line under the one that's next; pale what the round has no room for
      const { syl } = speech(shown), k = s && s.k >= 0 && s.k < syl.length ? s.k : -1, n = d && syl.length && !looping ? d.next % syl.length : -1;
      if (k !== lit) { marks.forEach(b => { b.className = b.className.replace(/\bnow\b/, '').trim(); b.style.removeProperty('--done'); }); const b = marks[syl[k]?.word]; if (b) { const [i, of] = syl[k].part ?? [0, 1]; b.classList.add('now'); b.style.setProperty('--done', `${(i + 1) / of * 100}%`); if (document.activeElement !== box) { const y = b.offsetTop - said.clientHeight / 2 + 12; if (Math.abs(y - box.scrollTop) > 24) box.scrollTop = y; } } lit = k; }
      if (n !== next) { marks.forEach(b => b.classList.remove('next')); marks[syl[n]?.word]?.classList.add('next'); next = n; }
      const R = looping ? lap() : null; if (R !== fits) { fits = R; const used = R && new Set(R.notes.map(q => syl[q.k].word)); marks.forEach((b, i) => b.classList.toggle('over', !!R && !used.has(i) && !/^-/.test(b.textContent))); }
      const busy = !!d && !looping && (d.asked || d.until > d.ac.currentTime);
      if (busy !== talking) { talking = busy; key.classList.toggle('on', busy); key.firstChild.textContent = busy ? 'stop' : 'speak'; }
      loopkey.classList.toggle('waits', looping && !!d && host.running && d.origin == null);

      // where the parts of the mouth go, and the head with them: it turns with the pitch and nods on a new syllable
      const calm = still.matches, e = 1 - Math.exp(-dt / (calm ? 0.12 : 0.022)), slow = 1 - Math.exp(-dt / 0.14), on = !!(s && s.p), F = s?.F ?? [500, 1500, 2500], to = (a, b, q = e) => { m[a] += (b - m[a]) * q; };
      to('jaw', on ? clamp((F[0] - 220) / 520) : 0.03); to('front', on ? clamp((F[1] - 700) / 1600) : 0.45); to('high', on ? 1 - clamp((F[0] - 260) / 520) : 0.45);
      to('tip', on && TIP.has(s.p) ? 1 : 0); to('shut', on ? (SHUT.has(s.p) ? 1 : BITE.has(s.p) ? 0.7 : 0) : 1); to('round', on && /^(W|UW|OW|AO|OY|UH|SH|R)$/.test(s.p) ? 1 : 0);
      m.glow = Math.max(on ? Math.min(1, s.amp) : 0, m.glow * Math.exp(-dt / 0.15));
      if (k >= 0 && k !== was) kick = 1; was = k; kick *= Math.exp(-dt / 0.13);
      const lean = p.mood.option === 'weary' ? -0.2 : p.mood.option === 'curious' ? 0.1 : 0;
      to('turn', calm ? -0.35 : 0.5 * Math.sin(now / 2600) + (on ? clamp(Math.log2(s.hz / host.home()), -1, 1.5) * 0.35 : 0), slow); to('nod', calm ? 0 : lean + 0.05 * Math.sin(now / 1700) - 0.14 * kick * m.glow, slow * 1.6);
      to('power', d && host.running ? 1 : 0, 1 - Math.exp(-dt / 0.3));
      for (const q of ['size', 'machine', 'breath', 'glitch', 'choir']) m[q] = p[q].value;
      m.calm = calm; holo(cx, w, h, w / L.holo.w, m, now);
    };
  },
});
