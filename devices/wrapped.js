// Which presents have been unwrapped (scenes/pines). Kept for good and for every mode: the key is not in KEPT, so starting over leaves it alone.
// Only the bookkeeping, so that the page can ask without loading anything. CLAUDE.md, PRESENTS
import { storeKey } from '../instruments/studio/modes.js';
export const GIFTS = ['gifta', 'giftb', 'giftc'], KEY = storeKey('homebrew.presents');
export const kept = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v?.open) ? v : { open: [] }; } catch { return { open: [] }; } };
export const unwrapped = () => { const { open } = kept(); return GIFTS.filter(g => open.includes(g)); };
export const allOpen = () => unwrapped().length === GIFTS.length;
export function keep(change) { const v = { ...kept(), ...change }; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} return v; }
