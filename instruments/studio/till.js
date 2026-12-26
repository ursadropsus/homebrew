// The economy's first part (docs/creatures.md): creatures turn what they eat into points, and the till on the top bar keeps them.
// Points are earned only while a creature is fed (something plugged into its IN), switched on, and the rack runs; never while a
// demo plays. The wallet is the player's, not the rack's: it isn't in rack docs, undo or save codes (homebrew.studio.wallet).
// In a career they buy modules (career.js): spend() takes them out again.
import { KINDS, SPECIES, known } from '../../devices/creature.js';
import { splitId } from './studio.js';
import { modeKey } from './modes.js';
import { createThrills } from './thrills.js';

const KEY = modeKey('homebrew.studio.wallet');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const none = () => Object.fromEntries(known({}).map(k => [k, 0]));
export const readWallet = () => { try { return { ...none(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return none(); } };
// who makes what, for creatures that turn on a maker's sound (`turned` in creature.js)
let makes = {};
fetch(new URL('../../devices/makers/makers.json', import.meta.url)).then(r => r.json()).then(m => { makes = Object.fromEntries(Object.entries(m).map(([id, { devices }]) => [id, new Set(devices)])); }).catch(() => {});

// till: the element on the top bar; quiet() says when nothing may be earned (a demo)
// boost(kind): how many times as fast this kind of point comes (a career's knack doubles one)
export function createTill({ studio, els, till, quiet, boost = () => 1 }) {
  const wallet = readWallet(), last = new Map();
  const thrills = createThrills(els);
  let dirty = false;
  const pot = k => { const { label, color } = KINDS[k]; return `<span class="pot" data-kind="${k}" style="--c:${color}" title="${label}: points made by creatures"><i></i><b>0</b><em>${label}</em></span>`; };
  till.innerHTML = known(wallet).map(pot).join('');
  const show = k => { till.querySelector(`[data-kind="${k}"] b`).textContent = Math.floor(wallet[k]); };
  known(wallet).forEach(show);
  till.title = 'points your creatures have made from what they hear · they only eat while something is plugged into them and the rack runs';

  // everything in what this creature hears: through its IN, or on the channel it listens to
  function eaten(inst) {
    if (!SPECIES[inst.type].listens) return studio.upstream(inst.id).map(id => studio.inst.get(splitId(id)[0])).filter(Boolean);
    const own = studio.oneOut(inst.opts), row = own ? own.id : studio.channels.find(c => +c.id.slice(2) === inst.p.from?.value)?.id;
    return row ? studio.upstream(row).map(id => studio.inst.get(splitId(id)[0])).filter(Boolean) : [];
  }
  // is anything by this maker, switched on, among it?
  const hears = (inst, maker) => eaten(inst).some(i => makes[maker]?.has(i.type) && i.p.on?.value);
  // FOOD (for testing): this many points a second on top, and it never gets full
  const treat = inst => eaten(inst).reduce((a, i) => Math.max(a, i.type === 'food' && i.p.on.value ? i.p.amount.value : 0), 0);
  // on which side of it one stands that it doesn't hear: -1, 0 (none) or 1
  function scent(inst, maker) {
    const it = [...studio.inst.values()].find(i => makes[maker]?.has(i.type));
    return it ? (it.x ?? 0) < (inst.x ?? 0) ? -1 : 1 : 0;
  }
  let looks = 0;
  function tick() {
    if (!studio.ac) return;
    const now = studio.ac.currentTime, hush = quiet(), twice = new Set(), look = looks++ % 10 === 0;      // the cables needn't be followed 40 times a second
    for (const inst of studio.inst.values()) {
      const C = SPECIES[inst.type], d = inst.dev;
      if (!C || !d?.belly) continue;
      const dt = Math.min(0.25, now - (last.get(d) ?? now)); last.set(d, now);
      if (C.listens) d.taste.follow(inst.p.from?.value ? studio.listen(inst.p.from.value, inst.opts) : null);
      if (C.turned && look) {
        d.turned = !hush && !!studio.fed(inst) && hears(inst, C.turned.maker);
        d.scent = hush || d.turned ? 0 : scent(inst, C.turned.maker);
      }
      if (look) d.treat = studio.fed(inst) ? treat(inst) : 0;
      if (studio.running && inst.p.on.value && studio.fed(inst)) {
        d.taste.hear(now, studio);
        const k = d.tickle, was = k?.phase;
        d.feel?.(dt);
        if (k && k.phase !== was && k.phase === 'bliss') d.belly.full = 0;      // its appetite is back, too
        if (k && !hush) thrills.feel(inst, k, KINDS[C.kind].color);
        const got = d.belly.eat(d.taste, dt, d.turned ? C.turned.diet : undefined) + (d.treat || 0) * dt, kind = d.turned ? C.turned.kind : C.kind;
        if (d.treat) { d.belly.full = 0; d.belly.appetite = 1; d.belly.fed = Math.min(1, d.belly.fed + dt); }      // wide awake
        // halfway turned it makes half as much, whichever way it is going
        const part = C.turned ? (d.turned ? d.share : 1 - d.share) : 1;
        if (!hush && got * part > 0) earn(kind, got * part * boost(kind) * (k?.times ?? 1) * (d.rush ? 2 : 1), inst);
      } else { d.taste.rest(dt); d.belly.rest(dt); d.tickle?.rest(dt); }
      if ((d.tickle?.times > 1 || (d.rush && studio.running)) && !hush) twice.add(C.kind);
    }
    for (const k of known(wallet)) till.querySelector(`[data-kind="${k}"]`).classList.toggle('twice', twice.has(k));
  }
  function earn(kind, got, inst) {
    if (wallet[kind] == null) { wallet[kind] = 0; till.insertAdjacentHTML('beforeend', pot(kind)); till.lastElementChild.classList.add('new'); }      // never made before
    const was = Math.floor(wallet[kind]);
    wallet[kind] += got; dirty = true;
    const more = Math.floor(wallet[kind]) - was;
    if (more > 0) { show(kind); mote(kind, inst, more); }
  }
  const flown = {};       // when they come thick and fast, several share one: { kind: { at, more } }
  // a point flies from the creature to the till
  function mote(kind, inst, more) {
    const f = (flown[kind] ??= { at: -1e9, more: 0 }); f.more += more;
    if (performance.now() - f.at < 160) return;
    more = f.more; f.at = performance.now(); f.more = 0;
    const from = els.get(inst.id)?.querySelector('.critter'), pot = till.querySelector(`[data-kind="${kind}"]`);
    pot.classList.remove('got'); void pot.offsetWidth; pot.classList.add('got');
    if (!from || calm.matches || document.hidden) return;
    const a = from.getBoundingClientRect(), b = pot.querySelector('i').getBoundingClientRect();
    if (!a.width || a.bottom < 0 || a.top > innerHeight) return;
    const m = document.createElement('span');
    m.className = 'mote'; m.style.setProperty('--c', KINDS[kind].color); m.textContent = `+${more}`;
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
  setInterval(() => { for (const k of known(wallet)) { rate[k] = rate[k] * 0.8 + Math.max(0, wallet[k] - (was[k] ?? 0)) * 6 * 0.2; was[k] = wallet[k]; } }, 10000);
  return { wallet, spend, rate };
}
