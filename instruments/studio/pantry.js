// The player's sugar (devices/sugars.js): what is in the glass of the SUGAR JAR, in layers, and the cubes pressed from it. One pantry per mode, like the points: not in the rack doc, undo, codes or files.
// Every SUGAR JAR on the rack shows the same one. quiet() = nothing may be collected (a demo).
import { modeKey } from './modes.js';
import { SUGARS, FULL, CUBES } from '../../devices/sugars.js';

const KEY = modeKey('homebrew.studio.sugar'), LEAST = FULL / 4;
export function createPantry({ quiet }) {
  const subs = new Set(), kind = i => Number.isInteger(i) && !!SUGARS[i]; let layers = [], cubes = [], timer = 0;
  try {
    const d = JSON.parse(localStorage.getItem(KEY)) ?? {};
    layers = (d.layers ?? []).filter(([i, n]) => kind(i) && n > 0); cubes = (d.cubes ?? []).map(m => m.filter(([i, n]) => kind(i) && n > 0 && n <= 1)).filter(m => m.length).slice(0, CUBES);
  } catch {}
  const keep = () => { clearTimeout(timer); timer = 0; try { localStorage.setItem(KEY, JSON.stringify({ layers, cubes })); } catch {} };
  const said = what => { timer ||= setTimeout(keep, 1500); for (const f of subs) f(what); };
  addEventListener('pagehide', () => { if (timer) keep(); });
  const total = () => layers.reduce((a, [, n]) => a + n, 0);
  const api = {
    get layers() { return layers; }, get cubes() { return cubes; }, get level() { return Math.min(1, total() / FULL); },
    get full() { return total() >= FULL; }, get ready() { return total() >= LEAST && cubes.length < CUBES; }, get room() { return cubes.length < CUBES; },
    on(f) { subs.add(f); return () => subs.delete(f); },
    // one load. A full jar presses itself, if there is room for another cube
    add(i) { if (quiet() || api.full) return; const top = layers.at(-1); if (top?.[0] === i) top[1]++; else layers.push([i, 1]); said('grain'); if (api.full) api.press(); },
    // what is in the glass becomes a cube: how much of each sugar, 1 = a jar full of it
    press() { if (!api.ready) return false; const mix = new Map(); for (const [i, n] of layers) mix.set(i, (mix.get(i) ?? 0) + n / FULL); cubes.push([...mix]); layers = []; said('press'); keep(); return true; },
    take(n) { const [cube] = cubes.splice(n, 1); said('take'); keep(); if (api.full) api.press(); return cube; },
  };
  return api;
}
