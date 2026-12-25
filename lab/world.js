// For measuring TRACK WORLD (devices/world.js), from a studio's console: const lab = await import('/lab/world.js')
// dry()          climbs without sound, picture or waiting, on a made-up clock: how long towers take for different ways of playing. Run it after changing a number
// climb(seconds) the same somebody in the world that is open now, against the real clock and the real notes
// clean(before)  was everything put back after leaving? before = state() from before walking in
import { World, TOP } from '../devices/world.js';
const pause = () => new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = done; c.port2.postMessage(0); });

// somebody who looks where the next step is, waits until it's there, and jumps. Not clever: about as good as a patient beginner
function walker(w) {
  const { me } = w; let last = -1, stuck = 0, seen = null;
  return dt => {
    const hands = { x: 0, z: 0, jump: false, run: false }, open = w.places.filter(p => !p.awake && p.heard).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)), p = open.includes(seen) ? seen : open[0]; seen = p; if (!p) return hands;
    if (me.on === true) last = -1; else if (me.on?.p === p && me.on.i != null) last = me.on.i;
    const crown = { x: p.x, z: p.z, y: p.y + TOP, r: 2.8, crown: true }, to = p.kind === 'lift' ? (last === 0 ? crown : p.steps[0]) : p.steps[last + 1] ?? crown;
    let tx = to.x - me.x, tz = to.z - me.z; const d = Math.hypot(tx, tz), up = to.y - me.y, floor = me.on === true, there = to.crown || (w.solid(to) && (p.kind !== 'notes' || to.until - w.time > 0.8)); let go = 1;
    const cx = p.x - me.x, cz = p.z - me.z, cd = Math.hypot(cx, cz) || 1, out = Math.hypot(to.x - p.x, to.z - p.z);
    if (floor) {      // round the tower rather than through it
      const ahead = (tx * cx + tz * cz) / (d * cd); if (!to.crown && d > cd * 0.9 && ahead > 0.4 && cd < 11) { const k = cd < out + 2 ? -0.8 : 0.1; tx = -cz + cx * k; tz = cx + cz * k; }
      if (d < 2.2 + (p.kind === 'lift' ? 1 : 0)) { if (there && up < 1.4 && (p.kind !== 'lift' || up > -0.2)) hands.jump = true; else go = d < 1.7 ? -0.5 : 0; } hands.run = d > 9;
    } else if (me.on) { if (p.kind === 'beat' && last >= 0 && me.on.p === p) go = 0; else if (p.kind === 'lift') { if (up < 1.2) hands.jump = true; else go = 0; } else if (there) hands.jump = true; else go = 0; }
    else { hands.jump = me.vy > 0 || (up < -0.5 && d > 1); go = up > 0.4 && to.crown && d < 3.6 ? 0 : Math.min(1, d / 0.7); }      // in the air
    stuck = floor && Math.hypot(me.vx, me.vz) < 0.3 && go > 0 ? stuck + dt : 0; if (stuck > 1.5) hands.x = 1;
    me.look = Math.atan2(tx, tz); hands.z = go; return hands;
  };
}

export async function climb(seconds = 45) {
  const { show } = window.studio.world, w = show.world, real = w.tick.bind(w), think = walker(w), start = performance.now(), took = {}, seen = { throws: 0, falls: 0 }, on = w.on; w.tick = () => {};      // the page only draws meanwhile
  w.on = (what, p, v) => { if (what === 'wake') took[p.ids[0]] = +((performance.now() - start) / 1000).toFixed(1); if (what === 'throw') seen.throws++; if (what === 'land' && v > 9) seen.falls++; on(what, p, v); };
  let last = start, sane = true; while (performance.now() - start < seconds * 1000 && !show.over && !w.done) { await pause(); const now = performance.now(), dt = (now - last) / 1000; if (dt < 0.008) continue; last = now; for (let left = dt; left > 0; left -= 0.1) real(Math.min(left, 0.1), think(dt)); sane &&= [w.me.x, w.me.y, w.me.z].every(Number.isFinite); }
  delete w.tick; w.on = on; return { took, ...seen, sane, awake: `${w.awake}/${w.count}`, done: w.done, seconds: +((performance.now() - start) / 1000).toFixed(1) };
}

// ways of playing: kind, and at(k) = [when the k-th note comes (s), its pitch]
const hz = n => 440 * 2 ** ((n - 69) / 12), PLAYS = {
  'one slow note': ['notes', k => [k * 4, 57]], 'one very slow note': ['notes', k => [k * 9, 57]], 'eight steps': ['notes', k => [k * 0.36, [57, 60, 64, 67, 69, 67, 64, 60][k % 8]]], 'two bars of melody': ['notes', k => [k * 0.4, [57, 59, 60, 64, 62, 60, 67, 65, 64, 60, 57, 55][k % 12]]],
  'random, few notes': ['notes', (k, r) => [k * 0.8 + r() * 0.4, 57 + [0, 3, 5, 7, 10][Math.floor(r() * 5)]]], 'random, wide': ['notes', (k, r) => [k * 0.5, 45 + Math.floor(r() * 30)]], 'chords': ['notes', k => [Math.floor(k / 4) * 2.8, [57, 60, 64, 67, 53, 57, 60, 65, 55, 59, 62, 67][k % 12]]], 'sustained, no notes': ['notes', () => [1e9, 57]],
  'four to the floor': ['beat', k => [k * 0.5, 'kick']], 'slow kick': ['beat', k => [k * 2.1, 'kick']], 'hats only': ['beat', k => [k * 0.2, 'hat']], 'a drone': ['lift', () => [1e9, 57]] };
export function dry({ runs = 4, limit = 150 } = {}) {
  const out = {};
  for (const [name, [kind, at]] of Object.entries(PLAYS)) {
    const times = []; for (let run = 0; run < runs; run++) {
      let seed = run * 7919 + 13; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ac = { currentTime: 0, outputLatency: 0, sampleRate: 48000, createAnalyser: () => ({ frequencyBinCount: 2048, getFloatTimeDomainData: b => b.fill(0.1), getFloatFrequencyData: b => b.fill(-60) }) };
      const a = run * 1.7, place = { ids: ['x'], lead: {}, list: [], fx: [], kind, x: Math.cos(a) * 24, z: Math.sin(a) * 24 }, w = new World({ ac, graph: { cables: [] }, chordFor: () => null, heardStep: () => 0, struck() {} }, [place]), think = walker(w), dt = 1 / 60; let k = 0, next = at(0, r);
      while (w.time < limit && !w.done) { ac.currentTime += dt; while (next[0] <= ac.currentTime) { w.queue.push(typeof next[1] === 'string' ? { p: place, hit: next[1], t: next[0] } : { p: place, hz: hz(next[1]), t: next[0] }); next = at(++k, r); } w.tick(dt, think(dt)); }
      times.push(w.done ? Math.round(w.time) : 'no'); w.close();
    }
    out[name] = times.join(' ');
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
