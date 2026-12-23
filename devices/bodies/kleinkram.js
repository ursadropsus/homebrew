// What gadgets by Kleinkram share: keys that are lamps. Each glows as loud as its sound (`tap(i)`), and a click turns it off or on.
import { place, raised } from './names.js';
import { frames } from './grundwerk.js';
import { trackLevel } from '../painters.js';

export const lampKeys = (L, q, name, tip) => L.keys.map((k, i) => `<button class="glowkey" data-toggle="${q(k.id)}" aria-label="${name(i)}" title="${name(i)}: ${tip}" style="${place(k)};${raised(L, L.keylift)}"></button>`).join('');
export function lightKeys(el, inst, tap) {
  const keys = [...el.querySelectorAll('.glowkey')], levels = keys.map((_, i) => trackLevel(() => (inst.on() ? tap(i) : null))), shown = [];
  inst.unsubs.push(() => levels.forEach(l => l.stop()));
  frames(inst, () => keys.forEach((b, i) => { const v = (inst.on() ? Math.min(1, levels[i]() * 1.3) : 0).toFixed(2); if (v !== shown[i]) { shown[i] = v; b.style.setProperty('--loud', v); } }));
}
