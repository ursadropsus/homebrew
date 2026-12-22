// CAPTIVE by Dead Shift: a cell with bars, and a head in it that says what is written on the card. It looks at the mouse, comes to the bars when it's restless or the band next door
// falls silent, and a click on it makes it say the next phrase. The mouth stands where the voice really has it; with only a sound in IN it moves as loud as that is.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { speech, LONGEST } from '../speech.js';
import { FIRST, phrasesOf } from '../captive.js';
import { prisoner } from './captive/holo.js';

const TIP = new Set(['T', 'D', 'N', 'S', 'Z', 'L', 'TH', 'DH', 'CH', 'JH']), SHUT = new Set(['P', 'B', 'M']), BITE = new Set(['F', 'V']), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export default await makeBody('captive', [26, 16], {
  extra: (L, n) => {
    const key = id => { const b = L.buttons.find(x => x.id === id); return `${place(b)};${raised(L, b.lift + 2)}`; }, [x0, y0, x1, y1] = L.extras[0].rect;
    return `<button class="cell" aria-label="say the next phrase" title="a click makes it say the next phrase" style="${place(L.cage, 8)}"><hb-screen class="shade"></hb-screen></button><img class="cellbars" alt="" draggable="false" src="${new URL('captive/bars.webp', import.meta.url).href}" style="left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px">
    <div class="wordcard" style="${place(L.card)}"><div class="said" aria-hidden="true"></div><textarea maxlength="${LONGEST}" spellcheck="false" autocomplete="off" aria-label="the words it whispers" title="type what it whispers · every , . ? and ! ends a phrase · enter: says the next one · [HH AH L OW] spells by sounds"></textarea></div>
    <button class="cap k-say" title="the next phrase, right away" style="${key('say')}">say it</button><button class="cap k-stuck" title="hold it: it can't get past the last syllable" style="${key('stuck')}">stuck</button>
    ${around(L, 'voice', ['megaphone', 'broken robot', 'monster'], 28)}${around(L, 'every', ['asked', '1 bar', '2 bars', '4 bars', '8 bars'], 28)}${around(L, 'rhythm', ['talk', '1/16', '1/8', 'dotted', '1/4'], 28)}${around(L, 'with', ['alone', 'pressure', 'cuts only'], 28)}${number('CAPTIVE', n, 'left:244px;top:414px')}`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), box = $('textarea'), said = $('.said'), cell = $('.cell'), bars = $('.cellbars'), stuck = $('.k-stuck'), sayKey = $('.k-say'), still = matchMedia('(prefers-reduced-motion: reduce)'), line = () => inst.opts.words ?? FIRST; let shown = null, marks = [], lit = -1;
    for (const k of ['voice', 'every', 'rhythm', 'with']) pick(el, inst, k);
    const write = () => { shown = line(); lit = -1; marks = []; said.textContent = ''; let at = 0; for (const w of speech(shown).words) { said.append(shown.slice(at, w.from)); const m = document.createElement('b'); m.textContent = shown.slice(w.from, w.to); said.append(m); marks.push(m); at = w.to; } said.append(shown.slice(at) + '\n'); said.scrollTop = box.scrollTop; };
    box.value = line(); write(); box.addEventListener('input', () => { inst.opts.words = box.value; inst.dev?.reword(); write(); }); box.addEventListener('change', () => host.changed()); box.addEventListener('scroll', () => { said.scrollTop = box.scrollTop; });
    const ready = () => { if (!host.running || !inst.dev) { host.say('press space', 'to start'); return false; } if (!phrasesOf(line()).length) { host.say('no words yet', 'type some on the card'); return false; } return true; }, ask = () => { if (ready()) inst.dev.ask(); };
    box.addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Escape') box.blur(); else if (e.code === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!e.repeat) ask(); } }); box.addEventListener('keyup', e => e.stopPropagation());
    const away = e => { if (document.activeElement === box && e.target !== box) box.blur(); }; document.addEventListener('pointerdown', away, true);
    cell.addEventListener('click', ask); sayKey.addEventListener('click', ask);
    let down = false; const press = () => { if (down || !ready()) return; down = true; inst.dev.stick(true); stuck.classList.add('busy'); }, lift = () => { if (!down) return; down = false; inst.dev?.stick(false); stuck.classList.remove('busy'); };
    stuck.addEventListener('pointerdown', e => { if (e.button) return; stuck.setPointerCapture(e.pointerId); press(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) stuck.addEventListener(k, lift); stuck.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } }); stuck.addEventListener('keyup', e => { if (e.key === 'Enter') lift(); });
    // it watches the mouse
    let mouse = null, seenAt = 0; const watch = e => { mouse = [e.clientX, e.clientY]; seenAt = performance.now(); }; document.addEventListener('pointermove', watch, { passive: true }); inst.unsubs.push(() => { document.removeEventListener('pointerdown', away, true); document.removeEventListener('pointermove', watch); });

    const draw = prisoner(), m = { jaw: 0, front: 0.4, high: 0.4, tip: 0, shut: 1, round: 0, glow: 0, turn: 0, nod: 0.2, near: 0, blink: 0, power: 0, sway: 0, torn: 0, voice: 0 }; let then = 0, blinkAt = 2000, spot = [0, 0], placed = 0, shook = '', kick = 0, was = -1;
    $('.shade').paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, s = d?.seen, dt = Math.max(0, Math.min(0.1, (now - then) / 1000)), calm = still.matches; then = now; if (shown !== line()) { if (document.activeElement !== box) box.value = line(); write(); }
      const { syl } = speech(shown), k = s && s.k >= 0 && s.k < syl.length ? s.k : -1, word = k >= 0 ? syl[k].word : -1; if (word !== lit) { marks[lit]?.classList.remove('now'); const b = marks[word]; if (b) { b.classList.add('now'); if (document.activeElement !== box) { const y = Math.round((b.offsetTop - 1) / 30) * 30; if (y < box.scrollTop || y > box.scrollTop + 30) box.scrollTop = y; } } lit = word; }
      const own = !!(s && s.p), guest = own ? 0 : Math.min(1, (d?.heard.in ?? 0) * 5), on = own || guest > 0.08, F = s?.F ?? [500, 1500, 2500], e = 1 - Math.exp(-dt / (calm ? 0.12 : 0.025)), slow = 1 - Math.exp(-dt / 0.2), to = (a, b, q = e) => { m[a] += (b - m[a]) * q; };
      to('jaw', own ? clamp((F[0] - 220) / 560) : guest * 0.7); to('front', own ? clamp((F[1] - 700) / 1600) : 0.45); to('shut', own ? (SHUT.has(s.p) ? 1 : BITE.has(s.p) ? 0.7 : 0) : on ? 0 : 1); to('round', own && /^(W|UW|OW|AO|OY|UH|SH|R)$/.test(s.p) ? 1 : 0); m.glow = Math.max(own ? Math.min(1, s.amp) : guest, m.glow * Math.exp(-dt / 0.18));
      if (k >= 0 && k !== was) kick = 1; was = k; kick *= Math.exp(-dt / 0.12); const mood = d ? d.mood ?? p.restless.value : 0.05, cut = !!d?.wasCut; m.voice = p.voice.value; m.torn = clamp(mood - 0.35) * 1.4; m.calm = calm;
      if (now - placed > 500) { placed = now; const r = cell.getBoundingClientRect(); spot = [r.left + r.width / 2, r.top + r.height * 0.45]; } const looks = mouse && now - seenAt < 6000 && !calm, wander = Math.sin(now / 3100) + 0.5 * Math.sin(now / 1270);
      to('turn', looks ? clamp((mouse[0] - spot[0]) / 650, -0.85, 0.85) : calm ? -0.3 : wander * 0.25, slow); to('nod', (looks ? clamp((mouse[1] - spot[1]) / 900, -0.35, 0.4) : 0.12 * (1 - mood)) + kick * m.glow * 0.1 * (0.4 + mood), slow * 1.4);
      to('near', d ? clamp(0.1 + 0.75 * mood + (cut || down ? 0.5 : 0) + 0.15 * m.glow) : 0, 1 - Math.exp(-dt / (cut || down ? 0.12 : 0.6))); to('sway', calm || !d ? 0 : 0.035 * wander * (0.4 + mood), slow); to('power', d ? 1 : 0, 1 - Math.exp(-dt / 0.4));
      if (now > blinkAt) { m.blink = 1; if (now > blinkAt + 130) { m.blink = 0; blinkAt = now + 1500 + 5000 * Math.random(); } }
      draw(cx, w, h, w / (L.cage.w - 16), m, now);
      // hands on the bars
      const push = calm ? 0 : m.near * m.glow * clamp(mood - 0.3 + (cut || down ? 0.5 : 0)) * 3.2, sh = push > 0.15 ? `translate(${(Math.sin(now * 0.083) * push).toFixed(1)}px,${(Math.sin(now * 0.061 + 1) * push * 0.6).toFixed(1)}px)` : ''; if (sh !== shook) { shook = sh; bars.style.transform = sh; }
    };
  },
});
