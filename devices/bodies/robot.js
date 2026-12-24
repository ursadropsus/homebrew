// ROBOT VOICE by Dead Shift: a steel jaw in concrete. The lower half stands where the voice has its mouth, so in RHYTHM it snaps on the 16ths; the throat behind it glows as
// loud as it is, and the wetter it is the more it drools. The red key (or a press on the jaw) is WAIT: held, the jaw rattles shut and the eyes heat up until it drops.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { speech, LONGEST } from '../speech.js';
import { FIRST } from '../robot.js';

const art = f => new URL(`robot/${f}.webp`, import.meta.url).href, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), WAY = 42, INK = ['255, 92, 40', '255, 176, 60', '150, 240, 90'];
export default await makeBody('robot', [24, 14], {
  extra: (L, n) => {
    const M = L.maw, key = L.buttons[0], half = f => { const [x0, y0, x1, y1] = L.extras.find(e => e.file === f).rect; return `<img class="rv-${f}" alt="" draggable="false" src="${art(f)}" style="left:${x0 - M.x - 13}px;top:${y0 - M.y - 13}px;width:${x1 - x0}px;height:${y1 - y0}px">`; };
    return `<button class="rv-maw" aria-label="wait" title="press and hold: it holds everything back · let go: it drops on the next bar" style="${place(M, 13)}"><i class="rv-gullet"></i>${half('lower')}${half('upper')}<hb-screen class="rv-drool"></hb-screen></button>
    <div class="wordcard rv-card" style="${place(L.card)}"><div class="said" aria-hidden="true"></div><textarea maxlength="${LONGEST}" spellcheck="false" autocomplete="off" aria-label="the words it says" title="type what it says with MOUTH on words · every new note takes the next syllable · ~ holds one, - leaves one out · [HH AH L OW] spells by sounds"></textarea></div>
    <button class="cap k-hold" title="hold it: the low end goes and the voice climbs · let go: everything drops on the next bar" style="${place(key)};${raised(L, key.lift + 2)}">wait</button>
    ${around(L, 'mouth', ['throat', 'words', 'drip'], 25)}${around(L, 'wah', ['off', '2 bars', '1 bar', '1/2', '1/4', '1/8', '1/16'], 25)}<span class="option rv-end" style="left:452px;top:198px">voice</span><span class="option rv-end" style="left:542px;top:198px">rhythm</span>${number('ROBOT VOICE', n, 'left:326px;top:56px')}`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), box = $('textarea'), said = $('.said'), card = $('.rv-card'), keys = [$('.k-hold'), $('.rv-maw')], low = $('.rv-lower'), up = $('.rv-upper'), gullet = $('.rv-gullet'), ends = el.querySelectorAll('.rv-end'), still = matchMedia('(prefers-reduced-motion: reduce)'), line = () => inst.opts.words ?? FIRST;
    for (const k of ['mouth', 'wah']) pick(el, inst, k);
    const show = () => { card.classList.toggle('rv-idle', p.mouth.base !== 1); ends[0].classList.toggle('picked', p.morph.base < 0.5); ends[1].classList.toggle('picked', p.morph.base >= 0.5); }; inst.unsubs.push(p.mouth.on(show), p.morph.on(show)); show();
    // the words: a transparent field over the same text, as on SINGER
    let shown = null, marks = [], lit = -1; const write = () => { shown = line(); lit = -1; marks = []; said.textContent = ''; let at = 0; for (const w of speech(shown).words) { said.append(shown.slice(at, w.from)); const m = document.createElement('b'); m.textContent = shown.slice(w.from, w.to); said.append(m); marks.push(m); at = w.to; } said.append(shown.slice(at) + '\n'); said.scrollTop = box.scrollTop; };
    box.value = line(); write(); box.addEventListener('input', () => { inst.opts.words = box.value; inst.dev?.reword(); write(); }); box.addEventListener('change', () => host.changed()); box.addEventListener('scroll', () => { said.scrollTop = box.scrollTop; }); box.addEventListener('focus', () => { if (p.mouth.base !== 1) p.mouth.set(1, 'ui'); });
    box.addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Escape' || (e.code === 'Enter' && !e.shiftKey)) { e.preventDefault(); box.blur(); } }); box.addEventListener('keyup', e => e.stopPropagation());
    const away = e => { if (document.activeElement === box && e.target !== box) box.blur(); }; document.addEventListener('pointerdown', away, true); inst.unsubs.push(() => document.removeEventListener('pointerdown', away, true));
    // WAIT
    let down = false; const press = () => { if (down) return; if (!host.running || !inst.dev) { host.say('press space', 'to start'); return; } down = true; inst.dev.hold(true); keys[0].classList.add('busy'); }, lift = () => { if (!down) return; down = false; keys[0].classList.remove('busy'); if (inst.dev?.hold(false) > 0.05) host.say('drop', 'on the next bar', 1200); };
    for (const b of keys) { b.addEventListener('pointerdown', e => { if (e.button) return; b.setPointerCapture(e.pointerId); press(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(k, lift); b.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } }); b.addEventListener('keyup', e => { if (e.key === 'Enter') lift(); }); }

    const M = L.maw, W = M.w - 26, H = M.h - 26, eyes = L.eyes.map(([x, y]) => [x - M.x - 13 - L.view.side * 14, y - M.y - 13 + L.view.top * 14]), gum = L.upper.y + L.upper.h - M.y - 13; let then = 0, y = 0, glow = 0, heat = 0, wasUp = '', wasLow = '', wasLit = -1, drops = [], wait = 0, bang = 0, held = false;
    const strands = [0.09, 0.24, 0.41, 0.58, 0.76, 0.91].map((x, i) => ({ x: x * W, len: 0, i }));
    $('.rv-drool').paint = (cx, w, h, u, now) => {
      const d = inst.dev && host.running ? inst.dev : null, s = d?.seen, dt = clamp((now - then) / 1000, 0, 0.05), calm = still.matches, z = w / W, ink = INK[p.mouth.value]; then = now; if (shown !== line()) { if (document.activeElement !== box) box.value = line(); write(); }
      if (p.mouth.value === 1 && d) { const t = host.ac.currentTime - (host.ac.outputLatency || 0), q = d.said.findLast(q => q.t <= t), { syl } = speech(shown), word = q && d.held.length ? syl[q.k]?.word ?? -1 : -1; if (word !== lit) { marks[lit]?.classList.remove('now'); const b = marks[word]; if (b) { b.classList.add('now'); if (document.activeElement !== box) { const top = Math.round((b.offsetTop - 1) / 30) * 30; if (top < box.scrollTop || top > box.scrollTop + 30) box.scrollTop = top; } } lit = word; } } else if (lit >= 0) { marks[lit]?.classList.remove('now'); lit = -1; }
      const waits = !!s?.wait; if (held && !waits) bang = 1; held = waits; bang *= Math.exp(-dt / 0.16); heat += ((waits ? 0.35 + 0.65 * s.rise : 0) - heat) * (1 - Math.exp(-dt / 0.1)); const amp = s ? s.amp : 0; glow = Math.max(amp, glow * Math.exp(-dt / 0.12));
      const want = s ? clamp((waits ? 0.35 : 1) * (0.12 * amp + 0.95 * s.jaw) + 0.5 * bang) : 0; y += (want - y) * (1 - Math.exp(-dt / (calm ? 0.12 : want > y ? 0.014 : 0.03)));
      const sh = calm ? 0 : heat * 1.6 + bang * 4, jx = Math.sin(now * 0.091) * sh, jy = Math.sin(now * 0.073 + 1) * sh, a = `translate(${jx.toFixed(1)}px,${(y * WAY + jy).toFixed(1)}px)`, b = `translate(${(-jx * 0.4).toFixed(1)}px,${(-jy * 0.3).toFixed(1)}px)`; if (a !== wasLow) low.style.transform = wasLow = a; if (b !== wasUp) up.style.transform = wasUp = b;
      const g = Math.round(20 * clamp(glow * (0.45 + 0.55 * (s?.bright ?? 0)) + bang * 0.6)) / 20; if (g !== wasLit) { wasLit = g; gullet.style.opacity = g; } gullet.style.setProperty('--ink', ink);
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, w, h); cx.setTransform(z, 0, 0, z, 0, 0);
      for (const [ex, ey] of eyes) { const e = d ? clamp(0.25 + 0.55 * glow + heat + bang) : 0.06, r = L.eye, k = cx.createRadialGradient(ex, ey, 0, ex, ey, r * 2.1), c = heat > 0.05 ? `255, ${Math.round(110 + 120 * heat)}, ${Math.round(40 + 160 * heat)}` : ink; k.addColorStop(0, `rgba(255, 246, 224, ${e})`); k.addColorStop(0.28, `rgba(${c}, ${e})`); k.addColorStop(0.47, `rgba(${c}, ${e * 0.75})`); k.addColorStop(0.5, `rgba(${c}, ${e * 0.22})`); k.addColorStop(1, `rgba(${c}, 0)`); cx.fillStyle = k; cx.fillRect(ex - r * 2.2, ey - r * 2.2, r * 4.4, r * 4.4); }
      // drool: strands from the upper gums that stretch with the jaw, and fall off when they get too long
      const wet = d && !calm ? p.wet.value * (p.mouth.value === 2 ? 1.25 : 0.7) : 0; cx.lineCap = 'round';
      for (const q of strands) { const on = q.i / 6 < wet * 1.05 && glow > 0.05; q.len += ((on ? (10 + 17 * ((q.i * 37) % 10) / 10) * (0.5 + 0.8 * y) + 9 * Math.sin(now / 700 + q.i * 2) ** 2 : 0) - q.len) * (1 - Math.exp(-dt / 0.25)); q.t = (q.t ?? q.i * 0.4) - dt * (0.4 + 1.8 * wet); if (on && q.t < 0) { q.t = 0.9 + ((q.i * 53 + Math.floor(now)) % 10) / 6; drops.push({ x: q.x, y: gum + 20 + q.len, v: 20, r: 1.8 + (q.i % 3) * 0.7 }); q.len *= 0.35; }
        if (q.len > 1.5) { const y0 = gum + 18, y1 = y0 + q.len; cx.strokeStyle = `rgba(${ink}, .3)`; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(q.x, y0); cx.lineTo(q.x, y1); cx.stroke(); cx.strokeStyle = 'rgba(255, 255, 255, .5)'; cx.lineWidth = 1; cx.stroke(); cx.fillStyle = `rgba(${ink}, .7)`; cx.beginPath(); cx.arc(q.x, y1, 2.6, 0, 7); cx.fill(); } }
      drops = drops.filter(q => q.y < H + 6).slice(-24); for (const q of drops) { q.v += 620 * dt; q.y += q.v * dt; cx.fillStyle = `rgba(${ink}, .85)`; cx.beginPath(); cx.ellipse(q.x, q.y, q.r, q.r * (1 + q.v / 260), 0, 0, 7); cx.fill(); cx.fillStyle = 'rgba(255, 255, 255, .7)'; cx.fillRect(q.x - 0.8, q.y - 1.5, 1.2, 1.6); }
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
