// Where painted pots are kept (the pottery wheel, devices/bodies/wheel.view.js): a small database of its own, since the strokes of a shelf full of them would fill the page's storage.
// One shelf for all modes. A pot: { id, s: shape, g: glaze, p: its strokes (wheel.js), t: a small picture, d: when }. `now` = the one on the wheel.
import { checked } from '../../devices/wheel.js';

const NAME = 'homebrew-pots', MOST = 60;
let db = null;
const open = () => (db ??= new Promise((ok, no) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('pots', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(e => { db = null; throw e; }));
const ask = async (how, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('pots', how), r = f(t.objectStore('pots')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
const good = v => { const c = checked(v); return c && { ...c, id: v.id }; };
export const allPots = async () => (await ask('readonly', s => s.getAll())).filter(p => p.id !== 'now' && !p.id.startsWith('out:')).map(good).filter(Boolean).sort((a, b) => (a.d ?? 0) - (b.d ?? 0));
export const potNow = async () => { const p = await ask('readonly', s => s.get('now')); const c = p && good(p); return c ? { ...c, id: p.of ?? null } : null; };
export const keepPot = p => ask('readwrite', s => s.put(p));
// those that stand in the places (outside.js): the same strokes, and where
export const allOut = async () => (await ask('readonly', s => s.getAll())).filter(p => p.id.startsWith('out:') && p.scene && p.sheet && p.box && checked(p));
export const keepOut = p => ask('readwrite', s => s.put(p));
export const dropPot = id => ask('readwrite', s => s.delete(id));
export { MOST };
