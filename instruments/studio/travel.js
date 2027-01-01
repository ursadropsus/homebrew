// The scene key opens a list of the places (in a career THE MAP, map.js, and the list only if that doesn't load). Outside a career it is only that: names, no prices, no shops, and one is there at once.
// Journeys in a career (docs/career.md): going to another place costs LIGHT (TRAVEL).
// Paying looks like buying: the points leave the till as motes and pour into the scene key, the place changes, and its name
// comes up large over it. Every step is motion, and a click hurries it.
// One place more is paid in DARKNESS (HOUSE) and isn't on the list before some was made: no name, only its price, until one has been there.
// It is a page of its own (instruments/terror).
import { SCENES } from '../../scenes/scenes.js';
import { allOpen, setOpen } from '../../devices/wrapped.js';
import { SHOPS, TRAVEL, HOUSE, missing, say } from './career.js';
import { KINDS } from '../../devices/creature.js';

// key: the scene key; till: { wallet, spend }; tillEl: the till on the top bar; go(id): change the place; makers(): makers.json
// free(): journeys cost nothing (the INFOMORPH knack, career.js KNACKS) · paid: this is a career
// dark: { found(), enter() }: whether the way into the house is open, and going in
export function createTravel({ key, backdrop, till, tillEl, go, makers, clicks, dark, paid = true, free = () => false, hides = () => false, wayKey, map = null }) {
  const box = Object.assign(document.createElement('div'), { className: 'journey', hidden: true });
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'journeys');
  document.body.append(box);
  let busy = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const who = id => (SHOPS[id] ?? []).map(m => makers()[m]?.name).filter(Boolean).join(' · ');
  const fare = () => (free() || !paid ? {} : TRAVEL), chips = price => Object.entries(price).map(([k, v]) => `<i style="--c:${KINDS[k].color}">${v} ${KINDS[k].label}</i>`).join('');
  const cost = () => (!paid ? '' : free() ? '<i style="--c:#a98cff">free</i>' : chips(TRAVEL));
  // the clearing (`apart`), and a place that was a present (`gift`), are always free to go to, and so is the way back from it to where one came from
  const back = () => { try { return localStorage.getItem(wayKey); } catch { return null; } }, open_ = id => { const s = SCENES.find(q => q.id === id); return !!(s?.apart || s?.gift); }, given = id => paid && (open_(id) || (open_(backdrop.scene.id) && (back() ?? 'campfire') === id));
  const heard = () => dark.found() || till.wallet.darkness != null, toll = () => (dark.found() ? {} : HOUSE), can = () => !Object.keys(missing(till.wallet, toll())).length;
  // on the way to the first visit the place grows darker with every DARKNESS made, from the edges in (`.gloom`, over the scene and
  // behind the rack); once there is enough the key flashes violet. Both are over when one has been there
  const gloom = Object.assign(document.createElement('div'), { className: 'gloom' }); document.body.append(gloom);
  const call = () => {
    const on = heard() && !dark.found();
    key.classList.toggle('calls', on && can());
    gloom.style.setProperty('--gloom', on ? Math.min(1, (till.wallet.darkness ?? 0) / HOUSE.darkness).toFixed(3) : 0);
  };
  setInterval(call, 1000); call();

  function render() {
    const here = backdrop.scene.id, short = missing(till.wallet, fare());
    box.innerHTML = `<header><b>where to?</b>${!paid ? '' : `<small>${free() ? 'an infomorph goes anywhere for nothing' : `a journey costs ${say(TRAVEL)}`}</small>`}</header>`
      + SCENES.filter(s => (s.folder || !paid) && !hides(s)).sort((a, b) => !!b.apart - !!a.apart).map(s => `<button class="place${s.id === here ? ' here' : ''}${s.apart && !allOpen() ? ' snowed' : ''}" data-id="${s.id}">
          <b>${s.name}</b><small>${!paid && !(s.apart && !allOpen()) ? '' : s.apart ? (allOpen() ? 'the tree is still lit' : setOpen(0) ? 'somebody came by again' : 'somebody left something under a tree') : s.gift ? 'the fire is lit, and somebody is asleep' : SHOPS[s.id] ? who(s.id) : s.id === 'paris' ? 'the paint seller: metal, glow and stamps, for sugar' : 'nothing for sale: a walk in the evening'}</small><span>${s.id === here ? 'you are here' : given(s.id) ? `<i style="--c:#ffd58a">${open_(s.id) ? 'free' : 'the way back'}</i>` : cost()}</span></button>`).join('')
      + (heard() ? `<button class="place dark${can() ? ' can' : ''}" data-id="house" aria-label="${dark.found() ? 'the dollhouse' : `a place without a name: ${say(HOUSE)}`}"><b>${dark.found() ? 'the dollhouse' : '<s></s><s></s><s></s>'}</b><small></small><span>${chips(toll())}</span></button>` : '')
      + (Object.keys(short).length ? `<p class="short">${say(short)} more to travel${till.wallet.light < 1 ? ' · FIREFLIES make LIGHT' : ''}</p>` : '');
    for (const b of box.querySelectorAll('.place')) b.addEventListener('click', () => travel(b.dataset.id, b));
  }
  async function open() {
    if (busy) return;
    if (map && box.hidden && await map().show()) return;
    if (box.classList.contains('on')) { close(); return; }      // the key again: away with it
    render(); box.hidden = false;
    const r = key.getBoundingClientRect();
    Object.assign(box.style, { right: `${Math.max(8, innerWidth - r.right)}px`, bottom: `${innerHeight - r.top + 10}px`, maxHeight: `${Math.max(160, r.top - 20)}px` });
    requestAnimationFrame(() => box.classList.add('on'));
    (box.querySelector('.place:not(.here)') ?? box).focus?.({ preventScroll: true });
  }
  function close() { box.classList.remove('on'); setTimeout(() => { if (!box.classList.contains('on')) box.hidden = true; }, 250); }
  addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !key.contains(e.target)) close(); }, true);
  addEventListener('keydown', e => { if (!box.hidden && e.code === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);

  async function travel(id, row) {
    if (busy) return;
    if (id === backdrop.scene.id) { close(); return; }
    const was = { ...till.wallet }, price = id === 'house' ? toll() : given(id) ? {} : fare(), from = backdrop.scene.id;
    if (!till.spend(price)) { row.classList.remove('nope'); void row.offsetWidth; row.classList.add('nope'); return; }
    busy = true; close();
    let fast = calm.matches; const moving = new Set(), hurry = () => { fast = true; for (const a of moving) a.playbackRate = 5; };
    addEventListener('pointerdown', hurry, true);
    // motes from the till into the scene key
    const b = key.getBoundingClientRect(); let n = 0;
    for (const [k, v] of Object.entries(price)) {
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
    if (id === 'house') { key.classList.remove('calls'); dark.enter(); busy = false; return; }
    if (open_(id) && !open_(from)) try { localStorage.setItem(wayKey, from); } catch {}
    go(id);
    if (paid) arrive(id);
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
  // what the map asks (map.js)
  const fee = id => (id === 'house' ? toll() : given(id) ? {} : fare());
  const desk = {
    fee, pay: id => till.spend(fee(id)), can: id => !Object.keys(missing(till.wallet, fee(id))).length, lacks: id => `${say(missing(till.wallet, fee(id)))} more to travel${id !== 'house' && till.wallet.light < 1 ? ' · FIREFLIES make LIGHT' : ''}`,
    name: id => (id === 'house' ? (dark.found() ? 'the dollhouse' : '· · ·') : SCENES.find(s => s.id === id).name), label: id => (id === 'house' ? chips(toll()) : given(id) ? (open_(id) ? 'free' : 'the way back') : free() ? 'free' : chips(fare())),
    places: () => SCENES.filter(s => s.folder && !hides(s)).map(s => s.id), house: heard, enter: () => { key.classList.remove('calls'); dark.enter(); }, arrive, fareWords: () => (free() ? 'an infomorph goes anywhere for nothing' : `a journey costs ${say(TRAVEL)}`),
    start(id, from) { if (open_(id) && !open_(from)) try { localStorage.setItem(wayKey, from); } catch {} go(id); },
  };
  return { open, close, desk, who, get busy() { return busy; } };
}
