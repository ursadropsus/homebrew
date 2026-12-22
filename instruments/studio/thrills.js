// What you see around a creature while it is tickled (devices/tickle.js): every stroke pops a word out of the glass that says how it felt,
// good ones make drops fly and near the top the glass rattles; an EARGASM is the big one. Only pictures: they never hold anything up.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// what it says, and in what colour (null = the creature's own)
const WORDS = {
  first: [['ooh?', 'oh?', 'hm?']],
  good: [['ooh', 'mmm', 'hihi'], ['oh!', 'yes', 'right there', 'mmmm'], ['yes!', "don't stop!", 'oh my', 'YES']],
  slow: [['faster…', 'go on…', 'more…'], ['faster!', 'more!'], ['FASTER!', 'come ON!']],
  fast: [['eep!', 'easy…', 'too fast!'], ['eep!', 'slower!'], ['whoa!', 'not so fast!']],
  wide: [['closer…', 'shorter…']],
  lost: [['hey…', 'come back…'], ['aww…', 'nooo…']],
  spent: [['hihi…', 'no more…', 'phew…']],
  held: [['!!!']],
};
const COLOR = { slow: '#ffd95e', fast: '#ff7d8e', wide: '#9fd8ff', lost: '#c9c5d6', held: '#ffffff' };
const pick = (list, not) => { const l = list.filter(w => w !== not); return (l.length ? l : list)[Math.floor(Math.random() * (l.length || list.length))]; };

// els: the modules' elements by id
export function createThrills(els) {
  const seen = new WeakMap();
  const put = (cls, text, x, y, color) => { const e = document.createElement('span'); e.className = cls; e.textContent = text; e.style.cssText = `--c:${color};left:${x}px;top:${y}px`; document.body.append(e); return e; };
  // where its glass is on the screen, or null when it can't be seen
  const place = inst => {
    const box = els.get(inst.id)?.querySelector('.critter');
    if (!box || document.hidden) return null;
    const a = box.getBoundingClientRect();
    return a.width && a.bottom > 0 && a.top < innerHeight ? { box, x: a.x, y: a.y, w: a.width, h: a.height, size: a.width / box.offsetWidth } : null;
  };

  // k: its Tickle. Called with every taste (40 times a second): only something new shows
  function feel(inst, k, color) {
    const s = seen.get(k) ?? { n: k.felt.n, phase: k.phase, at: 0, kind: '', word: '', side: 1 };
    seen.set(k, s);
    if (k.phase !== s.phase) {
      s.phase = k.phase;
      const a = (k.phase === 'held' || k.phase === 'bliss') && place(inst);
      if (a && k.phase === 'held') { say(a, s, 'held', 1, color); rattle(a, 1, 1100); }
      if (a && k.phase === 'bliss') { thrill(a, color); rattle(a, 1.6, 2400); }
    }
    if (k.felt.n === s.n) return;
    s.n = k.felt.n;
    const { kind } = k.felt, now = performance.now(), a = place(inst);
    if (!a) return;
    if (kind === 'good') { drops(a, color, 1 + Math.round(k.excited * 5), 0.5 + k.excited * 0.4); if (k.excited > 0.5) rattle(a, (k.excited - 0.4) * 1.3, 380); }
    // not a word for every stroke, unless it feels different now
    if (now - s.at < (kind === s.kind ? (kind === 'spent' ? 5000 : 1100) : 350)) return;
    s.at = now;
    say(a, s, kind, k.excited, color);
  }
  function say(a, s, kind, excited, color) {
    const sets = WORDS[kind], word = pick(sets[Math.min(sets.length - 1, Math.floor(excited * 3))], s.word);
    s.kind = kind; s.word = word; s.side = -s.side;
    s[s.side]?.remove();                   // one word on each side: the new one takes the place of the last
    const e = s[s.side] = put('gasp', word, a.x + a.w * (0.5 + s.side * (0.2 + Math.random() * 0.12)), a.y + a.h * (0.42 + Math.random() * 0.1), COLOR[kind] ?? color);
    e.style.fontSize = `${Math.round((17 + 15 * excited) * Math.max(0.5, a.size))}px`;
    const t = s.side * (4 + Math.random() * 6), go = calm.matches ? [{ opacity: 0, transform: 'translate(-50%, -50%)' }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: 'translate(-50%, -50%)' }]
      : [{ transform: `translate(-50%, 30%) scale(.3) rotate(${-t}deg)`, opacity: 0 }, { transform: `translate(-50%, -60%) scale(1.25) rotate(${t}deg)`, opacity: 1, offset: 0.14 }, { transform: `translate(-50%, -60%) scale(1) rotate(${t * 0.6}deg)`, opacity: 1, offset: 0.26 },
        { transform: `translate(-50%, -120%) scale(1) rotate(${t * 0.6}deg)`, opacity: 1, offset: 0.7 }, { transform: `translate(calc(-50% + ${s.side * 14}px), -190%) scale(.9) rotate(${t}deg)`, opacity: 0 }];
    e.animate(go, { duration: 1300 }).onfinish = () => e.remove();
  }
  // the glass trembles on its stand: how = px, about
  function rattle(a, how, ms) {
    const glass = a.box.parentElement.querySelector('.glassover');
    if (!glass || calm.matches) return;
    const n = Math.max(4, Math.round(ms / 45)), steps = [];
    for (let i = 0; i <= n; i++) { const f = how * (1 - i / n), d = i % 2 ? 1 : -1; steps.push({ transform: `translate(${(d * f * 1.7).toFixed(2)}px, ${(-Math.abs(f) * Math.random()).toFixed(2)}px) rotate(${(d * f * 0.45).toFixed(2)}deg)` }); }
    steps[n] = { transform: 'none' };
    glass.style.transformOrigin = '50% 100%';
    glass.animate(steps, { duration: ms });
  }
  function drops(a, color, count, power, spread = 160) {
    if (calm.matches) return;
    for (let i = 0; i < count; i++) {
      const m = put('drop', '', a.x + a.w * (0.3 + Math.random() * 0.4), a.y + a.h * 0.6, color), w = (Math.random() - 0.5) * 2 * spread * power, up = (70 + Math.random() * 190) * power, big = (0.5 + Math.random()) * Math.min(1, 0.4 + power * 0.6);
      m.animate([{ transform: `translate(0, 0) scale(0)`, opacity: 1, easing: 'cubic-bezier(.1, .6, .4, 1)' }, { transform: `translate(${w * 0.6}px, ${-up}px) scale(${big})`, opacity: 1, offset: 0.4, easing: 'cubic-bezier(.6, 0, .9, .4)' },
        { transform: `translate(${w}px, ${(190 + Math.random() * 120) * power}px) scale(${big * 0.7})`, opacity: 0 }], { duration: 900 + 600 * power + Math.random() * 600, delay: power < 1 ? 0 : Math.random() * 1100, fill: 'backwards' }).onfinish = () => m.remove();
    }
  }
  function thrill(a, color) {
    const word = put('thrill', 'EARGASM', a.x + a.w / 2, Math.max(90, a.y + a.h * 0.16), color);
    word.animate(calm.matches ? [{ opacity: 0, transform: 'translate(-50%, -50%)' }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0, transform: 'translate(-50%, -50%)' }]
      : [{ transform: 'translate(-50%, 0) scale(.3) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1.25) rotate(3deg)', opacity: 1, offset: 0.1 }, { transform: 'translate(-50%, -50%) scale(1) rotate(-3deg)', opacity: 1, offset: 0.18 },
        { transform: 'translate(-50%, -62%) scale(1.04) rotate(2deg)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%, -110%) scale(1.1) rotate(0deg)', opacity: 0 }], { duration: 3400, easing: 'ease-out' }).onfinish = () => word.remove();
    drops(a, color, 26, 1, 170);
  }
  return { feel };
}
