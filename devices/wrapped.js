// Which presents have been unwrapped (scenes/pines). Kept for good and for every mode: the key is not in KEPT, so starting over leaves it alone.
// They come in sets of three: the next set stands under the tree once the one before it is open.
// Only the bookkeeping, so that the page can ask without loading anything. CLAUDE.md, PRESENTS
import { storeKey } from '../instruments/studio/modes.js';
export const SETS = [['gifta', 'giftb', 'giftc'], ['giftd', 'gifte', 'giftf']], GIFTS = SETS.flat(), THINGS = { giftf: 'cabin' },      // THINGS: not modules; this one opens a place
   KEY = storeKey('homebrew.presents');
export const kept = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v?.open) ? v : { open: [] }; } catch { return { open: [] }; } };
export const unwrapped = () => { const { open } = kept(); return GIFTS.filter(g => open.includes(g)); };
export const setOpen = n => { const { open } = kept(); return SETS[n].every(g => open.includes(g)); };
export const allOpen = () => SETS.every((_, n) => setOpen(n));
// which set stands there now
export const setNow = () => { const n = SETS.findIndex((_, i) => !setOpen(i)); return n < 0 ? SETS.length - 1 : n; };
export function keep(change) { const v = { ...kept(), ...change }; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} return v; }
