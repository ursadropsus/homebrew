// For measuring TRACK WORLD (devices/world.js), from a studio's console: const lab = await import('/lab/world.js')
// dry()          a walk through made-up songs without sound or picture: does one get round, is everything lit? Run it after changing a number
// stroll(s)      the same somebody in the world that is open now, with its picture (the preview pane draws only once a second by itself)
// clean(before)  is the rack as it was? before = state() from before walking in
import { World, Land } from '../devices/world.js';
const pause = () => new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = done; c.port2.postMessage(0); });

// somebody who looks a little ahead along the water and walks there
const walker = w => dt => { const { me, land } = w, z = me.z + 9, t = Math.atan2(land.bend(z) - me.x, 9) - me.look, a = Math.atan2(Math.sin(t), Math.cos(t)); me.look += Math.max(-2 * dt, Math.min(2 * dt, a)); return { x: 0, z: 1 }; };
export function made(kind = 'four', cells = 256) {
  const rows = 120, rock = [new Float32Array(cells * rows), new Float32Array(cells * rows)]; for (let f = 0; f < cells; f++) { for (let r = 40; r < 70; r++) rock[1][f * rows + r] = Math.max(0, 1 - Math.abs(r - 55 - 10 * Math.sin(f / 5)) / 4); if (kind === 'none') continue; const every = { four: 4, busy: 2, slow: 16 }[kind]; for (let r = 8; r < 22; r++) rock[0][f * rows + r] = f % every ? 0.3 : 0.95; }
  return { rock, rows, cells, seconds: 40, stems: rock, sounds: [{ lead: { type: 'drums' } }, { lead: { type: 'melody' } }] };
}
export function dry(limit = 200) {
  const out = {}; for (const kind of ['none', 'four', 'busy', 'slow']) { let turns = 0, stuck = 0; const land = new Land(made(kind)), w = new World({ on: what => { if (what === 'round') turns++; } }); w.begin(land); const think = walker(w), dt = 1 / 60; let was = w.me.z; for (let i = 0; w.time < limit && !(w.done && turns); i++) { w.tick(dt, think(dt), (w.time % 40) / 40); if (i % 30 === 29) { if (Math.abs(w.way(was, w.me.z)) < 0.3) stuck++; was = w.me.z; } } out[kind] = `${w.done ? 'all lit' : Math.round(w.share * 100) + '% lit'}, ${turns} round, ${Math.round(w.time)} s, stood still ${stuck / 2} s, ${land.kicks.filter(Boolean).length} kicks`; }
  return out;
}
export async function stroll(seconds = 10, walking = true) {
  const { show } = window.studio.world, w = show.world, think = walker(w), start = performance.now(), from = w.me.z, costs = []; let last = start, turns = 0; const move = w.move.bind(w); w.move = (dt, h) => move(dt, walking ? think(dt) : h);
  while (performance.now() - start < seconds * 1000 && !show.over) { await pause(); const now = performance.now(); if (now - last < 15) continue; if (now - last > 0) costs.push(now - last); last = now; const z = w.me.z; show.paint(now); if (w.me.z < z - 50) turns++; }
  delete w.move; costs.sort((a, b) => a - b); return { from: Math.round(from), to: Math.round(w.me.z), turns, line: Math.round(w.line), share: +w.share.toFixed(2), done: w.done, frames: costs.length, gap: +costs[costs.length >> 1].toFixed(1), sharp: show.sharp };
}
export async function state() { const { studio } = window.studio; return { doc: JSON.stringify(studio.doc()), running: studio.running, cables: studio.graph?.cables.length ?? 0 }; }
export async function clean(before) { const now = await state(); return { sameRack: now.doc === before.doc, running: [before.running, now.running], cables: [before.cables, now.cables], box: !!document.querySelector('.world.ride'), riding: document.body.classList.contains('riding') }; }
