// What a mode remembers about its player: the step of the manual they're at, what they've done, and in a career all they own.
// Nothing here locks anything (since 2026-12-31): TUTORIAL is a sandbox with guidance, and only a career has modules to earn.
// Older saves have `steps` in them, from an opening that unlocked modules one by one: they are left alone.
import { modeKey } from './modes.js';
export { storeKey } from './modes.js';
const KEY = modeKey('homebrew.studio.progress');      // each mode its own (modes.js)
export const readProgress = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
export const writeProgress = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
