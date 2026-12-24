// Modules that arrive wrapped (scenes/pines). What is inside stays inside: nothing is fetched, listed or named before it is unwrapped. CLAUDE.md, PRESENTS
// Whatever derives anything from TYPES or FACES has to import this first: it waits until the unwrapped ones have joined.
import { TYPES } from '../instruments/studio/studio.js';
import { FACES, GROUPS } from './faces.js';
import { HELP } from './help.js';
import { kept, keep, unwrapped as opened, THINGS } from './wrapped.js';

// the modules among them: a present can also be a thing that opens something else (THINGS), which never joins the rack
export const unwrapped = () => opened().filter(g => !THINGS[g]);
export const MADE = {};                          // makers that came with a present: id → as in makers.json

// let one join the others. → what it says about itself
const joined = new Map();
export function join(type) {
  if (!joined.has(type)) joined.set(type, import(`./gifts/${type}.js`).then(async ({ gift }) => {
    if (gift.thing) return gift;
    if (gift.maker) MADE[gift.maker.id] = gift.maker;
    if (gift.css) await new Promise(done => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL(`./gifts/${gift.css}`, import.meta.url); l.onload = l.onerror = done; document.head.append(l); });
    TYPES[type] = gift.device; HELP[type] = gift.help; FACES[type] = gift.face; GROUPS.find(([name]) => name === gift.group)?.[1].push(type);
    return gift;
  }).catch(err => { joined.delete(type); throw err; }));      // no connection: it can be tried again
  return joined.get(type);
}
// take the paper off: from now on it is the player's
export async function unwrap(type) { const gift = await join(type), { open } = kept(); if (!open.includes(type)) keep({ open: [...open, type] }); return gift; }
for (const g of unwrapped()) await join(g).catch(err => console.warn(err.message));      // one after the other: the lists keep their order
export const gifts = async () => Promise.all([...joined.values()]);
// makers.json with what was unwrapped added to it
export async function madeToo(makers) {
  const all = { ...makers, ...MADE };
  for (const [type, g] of joined) { const gift = await g, id = gift.maker?.id ?? gift.made; if (!id) continue; all[id] = { ...all[id], devices: [...new Set([...(all[id].devices ?? []), type])] }; }
  return all;
}
