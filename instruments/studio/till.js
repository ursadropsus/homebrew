// The economy's first part (docs/creatures.md): creatures turn what they eat into points, and the till on the top bar keeps them.
// Points are earned only while a creature is fed (something plugged into its IN), switched on, and the rack runs; never while a
// demo plays. The wallet is the player's, not the rack's: it isn't in rack docs, undo or save codes (homebrew.studio.wallet).
// In a career they buy modules (career.js): spend() takes them out again.
import { KINDS, SPECIES } from '../../devices/creature.js';
import { modeKey } from './modes.js';

const KEY = modeKey('homebrew.studio.wallet');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const readWallet = () => { try { return { ...Object.fromEntries(Object.keys(KINDS).map(k => [k, 0])), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return Object.fromEntries(Object.keys(KINDS).map(k => [k, 0])); } };

// till: the element on the top bar; quiet() says when nothing may be earned (a demo)
// boost(kind): how many times as fast this kind of point comes (a career's knack doubles one)
export function createTill({ studio, els, till, quiet, boost = () => 1 }) {
  const wallet = readWallet(), last = new Map();
  let dirty = false;
  till.innerHTML = Object.entries(KINDS).map(([k, { label, color }]) => `<span class="pot" data-kind="${k}" style="--c:${color}" title="${label}: points made by creatures"><i></i><b>0</b><em>${label}</em></span>`).join('');
  const show = k => { till.querySelector(`[data-kind="${k}"] b`).textContent = Math.floor(wallet[k]); };
  Object.keys(KINDS).forEach(show);
  till.title = 'points your creatures have made from what they hear · they only eat while something is plugged into them and the rack runs';

  function tick() {
    if (!studio.ac) return;
    const now = studio.ac.currentTime, hush = quiet(), twice = new Set();
    for (const inst of studio.inst.values()) {
      const C = SPECIES[inst.type], d = inst.dev;
      if (!C || !d?.belly) continue;
      const dt = Math.min(0.25, now - (last.get(d) ?? now)); last.set(d, now);
      if (C.listens) d.taste.follow(inst.p.from?.value ? studio.listen(inst.p.from.value) : null);
      if (studio.running && inst.p.on.value && studio.fed(inst)) {
        d.taste.hear(now, studio);
        const k = d.tickle, was = k?.phase;
        d.feel?.(dt);
        if (k && k.phase !== was && k.phase === 'bliss') { d.belly.full = 0; thrill(C.kind, inst); }      // its appetite is back, too
        const got = d.belly.eat(d.taste, dt);
        if (!hush && got > 0) earn(C.kind, got * boost(C.kind) * (k?.times ?? 1), inst);
      } else { d.taste.rest(dt); d.belly.rest(dt); d.tickle?.rest(dt); }
      if (d.tickle?.times > 1 && !hush) twice.add(C.kind);
    }
    for (const k of Object.keys(KINDS)) till.querySelector(`[data-kind="${k}"]`).classList.toggle('twice', twice.has(k));
  }
  function earn(kind, got, inst) {
    const was = Math.floor(wallet[kind]);
    wallet[kind] += got; dirty = true;
    if (Math.floor(wallet[kind]) > was) { show(kind); mote(kind, inst); }
  }
  // an EARGASM (devices/tickle.js): the word over the glass, and drops flying everywhere
  function thrill(kind, inst) {
    const from = els.get(inst.id)?.querySelector('.critter');
    if (!from || document.hidden) return;
    const a = from.getBoundingClientRect();
    if (!a.width || a.bottom < 0 || a.top > innerHeight) return;
    const put = (cls, text, x, y) => { const e = document.createElement('span'); e.className = cls; e.textContent = text; e.style.cssText = `--c:${KINDS[kind].color};left:${x}px;top:${y}px`; document.body.append(e); return e; };
    const x = a.x + a.width / 2, y = Math.max(90, a.y + a.height * 0.16), still = calm.matches;
    const word = put('thrill', 'EARGASM', x, y);
    word.animate(still ? [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
      : [{ transform: 'translate(-50%, 0) scale(.3) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1.25) rotate(3deg)', opacity: 1, offset: 0.1 }, { transform: 'translate(-50%, -50%) scale(1) rotate(-3deg)', opacity: 1, offset: 0.18 },
        { transform: 'translate(-50%, -62%) scale(1.04) rotate(2deg)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%, -110%) scale(1.1) rotate(0deg)', opacity: 0 }], { duration: 3400, easing: 'ease-out' }).onfinish = () => word.remove();
    if (still) return;
    for (let i = 0; i < 26; i++) {
      const m = put('drop', '', x + (Math.random() - 0.5) * a.width * 0.4, a.y + a.height * 0.6), w = (Math.random() - 0.5) * 340, up = 70 + Math.random() * 190, big = 0.5 + Math.random();
      m.animate([{ transform: `translate(0, 0) scale(${big * 0.4})`, opacity: 1, easing: 'cubic-bezier(.1, .6, .4, 1)' }, { transform: `translate(${w * 0.6}px, ${-up}px) scale(${big})`, opacity: 1, offset: 0.4, easing: 'cubic-bezier(.6, 0, .9, .4)' },
        { transform: `translate(${w}px, ${190 + Math.random() * 120}px) scale(${big * 0.7})`, opacity: 0 }], { duration: 1500 + Math.random() * 900, delay: Math.random() * 1100, fill: 'backwards' }).onfinish = () => m.remove();
    }
  }
  // a point flies from the creature to the till
  function mote(kind, inst) {
    const from = els.get(inst.id)?.querySelector('.critter'), pot = till.querySelector(`[data-kind="${kind}"]`);
    pot.classList.remove('got'); void pot.offsetWidth; pot.classList.add('got');
    if (!from || calm.matches || document.hidden) return;
    const a = from.getBoundingClientRect(), b = pot.querySelector('i').getBoundingClientRect();
    if (!a.width || a.bottom < 0 || a.top > innerHeight) return;
    const m = document.createElement('span');
    m.className = 'mote'; m.style.setProperty('--c', KINDS[kind].color); m.textContent = '+1';
    const x = a.x + a.width * (0.35 + Math.random() * 0.3), y = a.y + a.height * 0.45;
    m.style.left = x + 'px'; m.style.top = y + 'px';
    document.body.append(m);
    const dx = b.x + b.width / 2 - x, dy = b.y + b.height / 2 - y;
    m.animate([{ transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%, -110%) scale(1.1)', opacity: 1, offset: 0.18 },
      { transform: `translate(calc(-50% + ${dx * 0.35}px), calc(-50% + ${dy * 0.15 - 40}px)) scale(1)`, opacity: 1, offset: 0.5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.4)`, opacity: 0.2 }], { duration: 1500, easing: 'cubic-bezier(.4, 0, .6, 1)' }).onfinish = () => m.remove();
  }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(wallet)); } catch {} };
  setInterval(tick, 25);
  setInterval(() => { if (!dirty) return; dirty = false; keep(); }, 2000);
  addEventListener('pagehide', keep);
  // pay a price ({ kind: points }): false, and nothing taken, if there isn't enough of every kind
  function spend(price) {
    if (Object.entries(price).some(([k, v]) => Math.floor(wallet[k] ?? 0) < v)) return false;
    for (const [k, v] of Object.entries(price)) { wallet[k] -= v; show(k); }
    keep();
    return true;
  }
  // points per minute of each kind, over the last minute or so (for "about 4 min" on a price)
  const rate = Object.fromEntries(Object.keys(KINDS).map(k => [k, 0])), was = { ...wallet };
  setInterval(() => { for (const k of Object.keys(KINDS)) { rate[k] = rate[k] * 0.8 + Math.max(0, wallet[k] - was[k]) * 6 * 0.2; was[k] = wallet[k]; } }, 10000);
  return { wallet, spend, rate };
}
