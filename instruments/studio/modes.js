// The three ways to play (docs/career.md), picked on the opening screen (start.js). Each keeps its own rack, progress,
// finds, wallet and scene: the same storage keys, with the mode in front. TUTORIAL keeps the keys it always had, so a player's
// tutorial carries on where it was. No side effects on import: start.js uses this before the studio is loaded.

const bench = new URLSearchParams(location.search).has('bench') ? 'bench.' : '';
// ?bench in the URL keeps test runs in their own storage, away from the player's
export const storeKey = k => bench + k;

export const MODES = {
  tutorial: { name: 'tutorial', short: 'Everything open, and a manual beside you.', line: 'Start with the basics, a few short steps. Every module is open from the beginning, so wander off whenever you like.' },
  career: { name: 'career', short: 'Creatures turn your music into points. Spend them in the shops.', line: 'Creatures turn your music into points. Spend them in the shops of each place, and build up your studio.' },
  sandbox: { name: 'sandbox', short: 'Everything open. No goals.', line: 'Everything unlocked, no goals. Save codes from others play here.' },
};
// what a mode keeps (a reset takes all of these away)
export const KEPT = ['homebrew.studio.current', 'homebrew.studio.progress', 'homebrew.discoveries', 'homebrew.studio.wallet', 'homebrew.studio.scene', 'homebrew.studio.origin', 'homebrew.studio.game', 'homebrew.studio.house', 'homebrew.studio.dollhouse', 'homebrew.studio.wayback', 'homebrew.studio.jars', 'homebrew.studio.sugar', 'homebrew.studio.inside', 'homebrew.studio.midi'];
const LAST = storeKey('homebrew.studio.mode'), MOVED = storeKey('homebrew.studio.modes');

const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };

export const keyIn = (mode, k) => storeKey(mode === 'tutorial' ? k : `${mode}.${k}`);
// the mode this page plays in: ?mode=… in the URL, else the one picked last
export function mode() {
  const q = new URLSearchParams(location.search).get('mode');
  if (MODES[q]) return q;
  const m = get(LAST);
  return MODES[m] ? m : 'tutorial';
}
export const pick = m => put(LAST, m);
export const modeKey = k => keyIn(mode(), k);
export const started = m => !!get(keyIn(m, 'homebrew.studio.progress'));
export function reset(m) { for (const k of KEPT) put(keyIn(m, k), null); }
// every mode's rack, for keeping the recordings any of them uses
// (and the racks set aside while a jar is open, inside.js)
export const racks = () => Object.keys(MODES).flatMap(m => ['current', 'inside'].flatMap(k => { try { const x = JSON.parse(get(keyIn(m, 'homebrew.studio.' + k))); return k === 'inside' ? x.map(f => f.rack) : x; } catch { return []; } })).filter(Boolean);

// what the jars on every mode's shelf need: their recordings and the racks they came from (jars.js)
export const shelved = () => Object.keys(MODES).flatMap(m => { try { const s = JSON.parse(get(keyIn(m, 'homebrew.studio.jars'))); return [...s?.jars ?? [], ...s?.aside ?? []].flatMap(j => [`shelf.${j.id}`, ...j.needs]); } catch { return []; } });

// Before there were modes, the sandbox was a switch in the tutorial's own save. A player who had it on finds that rack in
// SANDBOX now; the tutorial keeps its steps and finds. Runs once.
export function moveOldSaves() {
  if (get(MOVED)) return;
  put(MOVED, '1');
  let old = null;
  try { old = JSON.parse(get(storeKey('homebrew.studio.progress'))); } catch {}
  if (!old?.sandbox) return;
  for (const k of KEPT) { const v = get(storeKey(k)); if (v != null) put(keyIn('sandbox', k), v); }
  put(keyIn('sandbox', 'homebrew.studio.progress'), JSON.stringify({ steps: {}, sandbox: true }));
  put(storeKey('homebrew.studio.progress'), JSON.stringify({ ...old, sandbox: false }));
  pick('sandbox');
}
