// For measuring TRACK WORLD (devices/world.js), from a studio's console: const lab = await import('/lab/world.js')
// dry()          walks through made-up racks without sound, picture or waiting: how long until everything is awake. Run it after changing a number
// climb(seconds) the same somebody in the world that is open now, against the real clock and the real sound
// clean(before)  was everything put back after leaving? before = state() from before walking in
import { World } from '../devices/world.js';
const pause = () => new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = done; c.port2.postMessage(0); });

// somebody who turns to the nearest sleeper like a person does (not at once), walks up to it and looks
function walker(w) {
  const { me } = w; return dt => {
    const p = w.places.filter(p => !p.awake && p.heard).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; if (!p) return { x: 0, z: 0 };
    let turn = Math.atan2(p.x - me.x, p.z - me.z) - me.look; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); me.look += Math.max(-2 * dt, Math.min(2 * dt, turn)); return { x: 0, z: p.far > 11 && Math.abs(turn) < 1 ? 1 : 0 };
  };
}
export async function climb(seconds = 45) {
  const { show } = window.studio.world, w = show.world, real = w.tick.bind(w), think = walker(w), start = performance.now(), took = {}, seen = {}, on = w.on; w.tick = () => {};      // the page only draws meanwhile
  w.on = (what, p, v) => { seen[what] = (seen[what] ?? 0) + 1; if (what === 'wake') took[p.ids[0]] = +((performance.now() - start) / 1000).toFixed(1); on(what, p, v); };
  let last = start, sane = true; while (performance.now() - start < seconds * 1000 && !show.over && !w.done) { await pause(); const now = performance.now(), dt = (now - last) / 1000; if (dt < 0.008) continue; last = now; for (let left = dt; left > 0; left -= 0.1) real(Math.min(left, 0.1), think(Math.min(left, 0.1))); sane &&= [w.me.x, w.me.z].every(Number.isFinite); }
  delete w.tick; w.on = on; return { took, seen, sane, awake: `${w.awake}/${w.count}`, done: w.done, seconds: +((performance.now() - start) / 1000).toFixed(1) };
}
export function dry({ racks = [1, 2, 4, 8, 16, 24], limit = 400 } = {}) {
  const out = {};
  for (const n of racks) {
    const ac = { currentTime: 0, outputLatency: 0, sampleRate: 48000, createAnalyser: () => ({ frequencyBinCount: 2048, getFloatTimeDomainData: b => b.fill(0.1), getFloatFrequencyData: b => b.fill(-60) }) };
    const places = Array.from({ length: n }, (_, i) => ({ ids: ['x' + i], lead: {}, list: [], fx: [], kind: 'notes', x: Math.cos(i * 2.4) * (26 + i * 5), z: Math.sin(i * 2.4) * (26 + i * 5) }));
    const w = new World({ ac, graph: { cables: [] }, chordFor: () => null, heardStep: () => 0, struck() {} }, places), think = walker(w), dt = 1 / 60; while (w.time < limit && !w.done) { ac.currentTime += dt; w.tick(dt, think(dt)); }
    out[n] = w.done ? Math.round(w.time) + ' s' : `only ${w.awake} in ${limit} s`; w.close();
  }
  return out;
}

// what must be the same afterwards: every setting, every cable, and nothing left hanging on the modules
export function state() {
  const { studio } = window.studio;
  return { doc: JSON.stringify(studio.doc()), cables: studio.graph?.cables.length ?? 0, own: [...studio.inst.values()].filter(i => i.dev && Object.hasOwn(i.dev, 'noteOn')).length + +Object.hasOwn(studio, 'struck') };
}
export async function clean(before) {
  const { studio } = window.studio; window.studio.world.show?.close(); await new Promise(r => setTimeout(r, 1000)); const now = state(), gains = studio.graph.cables.filter(c => c.g).map(c => +c.g.gain.value.toFixed(3));
  const levels = {}; for (const c of studio.channels) { let m = 0; for (let k = 0; k < 30; k++) { const b = new Float32Array(512); c.dev.meter.getFloatTimeDomainData(b); m = Math.max(m, ...b.map(Math.abs)); await new Promise(r => setTimeout(r, 40)); } levels[c.id] = +m.toFixed(3); }
  return { sameRack: now.doc === before.doc, sameCables: now.cables === before.cables, leftovers: now.own - before.own, gains: [...new Set(gains)], levels, riding: document.body.classList.contains('riding'), box: !!document.querySelector('.ride.world') };
}
