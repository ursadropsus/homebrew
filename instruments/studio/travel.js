// Journeys in a career (docs/career.md): the scene key opens a list of the places; going to another costs LIGHT (TRAVEL).
// Paying looks like buying: the points leave the till as motes and pour into the scene key, the place changes, and its name
// comes up large over it. Every step is motion, and a click hurries it.
import { SCENES } from '../../scenes/scenes.js';
import { SHOPS, TRAVEL, missing, say } from './career.js';
import { KINDS } from '../../devices/creature.js';

// key: the scene key; till: { wallet, spend }; tillEl: the till on the top bar; go(id): change the place; makers(): makers.json
// free(): journeys cost nothing (the INFOMORPH knack, career.js KNACKS)
export function createTravel({ key, backdrop, till, tillEl, go, makers, clicks, free = () => false }) {
  const box = Object.assign(document.createElement('div'), { className: 'journey', hidden: true });
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'journeys');
  document.body.append(box);
  let busy = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const who = id => (SHOPS[id] ?? []).map(m => makers()[m]?.name).filter(Boolean).join(' · ');
  const fare = () => (free() ? {} : TRAVEL);
  const cost = () => (free() ? '<i style="--c:#a98cff">free</i>' : Object.entries(TRAVEL).map(([k, v]) => `<i style="--c:${KINDS[k].color}">${v} ${KINDS[k].label}</i>`).join(''));

  function render() {
    const here = backdrop.scene.id, short = missing(till.wallet, fare());
    box.innerHTML = `<header><b>where to?</b><small>${free() ? 'an infomorph goes anywhere for nothing' : `a journey costs ${say(TRAVEL)}`}</small></header>`
      + SCENES.filter(s => s.folder).map(s => `<button class="place${s.id === here ? ' here' : ''}" data-id="${s.id}">
          <b>${s.name}</b><small>${who(s.id)}</small><span>${s.id === here ? 'you are here' : cost()}</span></button>`).join('')
      + (Object.keys(short).length ? `<p class="short">${say(short)} more to travel${till.wallet.light < 1 ? ' · FIREFLIES make LIGHT' : ''}</p>` : '');
    for (const b of box.querySelectorAll('.place')) b.addEventListener('click', () => travel(b.dataset.id, b));
  }
  function open() {
    if (busy) return;
    render(); box.hidden = false;
    const r = key.getBoundingClientRect();
    Object.assign(box.style, { right: `${Math.max(8, innerWidth - r.right)}px`, bottom: `${innerHeight - r.top + 10}px` });
    requestAnimationFrame(() => box.classList.add('on'));
    (box.querySelector('.place:not(.here)') ?? box).focus?.({ preventScroll: true });
  }
  function close() { box.classList.remove('on'); setTimeout(() => { if (!box.classList.contains('on')) box.hidden = true; }, 250); }
  addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !key.contains(e.target)) close(); }, true);
  addEventListener('keydown', e => { if (!box.hidden && e.code === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);

  async function travel(id, row) {
    if (busy) return;
    if (id === backdrop.scene.id) { close(); return; }
    const was = { ...till.wallet };
    if (!till.spend(fare())) { row.classList.remove('nope'); void row.offsetWidth; row.classList.add('nope'); return; }
    busy = true; close();
    let fast = calm.matches; const moving = new Set(), hurry = () => { fast = true; for (const a of moving) a.playbackRate = 5; };
    addEventListener('pointerdown', hurry, true);
    // motes from the till into the scene key
    const b = key.getBoundingClientRect(); let n = 0;
    for (const [k, v] of Object.entries(fare())) {
      const pot = tillEl.querySelector(`[data-kind="${k}"]`), a = pot.querySelector('i').getBoundingClientRect(), count = Math.min(v, 12), each = v / count;
      let left = was[k];
      await Promise.all(Array.from({ length: count }, (_, i) => {
        const m = Object.assign(document.createElement('span'), { className: 'coin' });
        m.style.setProperty('--c', KINDS[k].color);
        const x0 = a.x + a.width / 2, y0 = a.y + a.height / 2, dx = b.x + b.width / 2 - x0 + (Math.random() - 0.5) * b.width * 0.6, dy = b.y + b.height / 2 - y0;
        Object.assign(m.style, { left: x0 + 'px', top: y0 + 'px' }); document.body.append(m);
        const anim = m.animate([{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 0 },
          { transform: `translate(calc(-50% + ${dx * 0.25 - 40}px), calc(-50% + ${dy * 0.2 + 50}px)) scale(1.2)`, opacity: 1, offset: 0.3 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.6)`, opacity: 1 }],
          { duration: 900, delay: i * 80, easing: 'cubic-bezier(.45, 0, .4, 1)', fill: 'both' });
        if (fast) anim.playbackRate = 5;
        moving.add(anim);
        return anim.finished.then(() => {
          moving.delete(anim); m.remove(); left -= each;
          pot.querySelector('b').textContent = Math.max(0, Math.floor(left + 1e-6));
          key.classList.remove('fed'); void key.offsetWidth; key.classList.add('fed');
          clicks?.play('coin', b.x, 1 + (n++) * 0.04);
        });
      }));
      pot.querySelector('b').textContent = Math.floor(till.wallet[k]);
    }
    removeEventListener('pointerdown', hurry, true);
    clicks?.play('whoosh', b.x);
    go(id);
    arrive(id);
    busy = false;
  }
  // the place's name, large over it, then gone
  function arrive(id) {
    const s = SCENES.find(x => x.id === id), t = document.createElement('div');
    t.className = 'arrival';
    t.innerHTML = `<small>you have come to</small><b>${s.name}</b><p>${who(id) ? `sold here: ${who(id)}` : ''}</p>`;
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add('on'));
    const gone = () => { t.classList.remove('on'); setTimeout(() => t.remove(), 900); removeEventListener('pointerdown', gone, true); };
    setTimeout(() => addEventListener('pointerdown', gone, true), 300);
    setTimeout(gone, 3200);
  }
  return { open, close, get busy() { return busy; } };
}
