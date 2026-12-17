import { storeKey } from './progress.js';
// Phenomena: things the machine can notice you doing. Each is a pure check over the rack
// (params + routing), never a judgement of taste. A phenomenon is discovered when its check
// holds for `hold` seconds while the machine is running; discoveries persist across sessions.
//
// PHENOMENA entries: { id, name, jp, lore (shown once found), hint (shown while unknown),
//   tag + color (its souvenir sticker), hold (s), test(rack) → bool }
// rack: { voices: [{ hz, level }] (sounding BLIPs), sources, sprouts, channels, puffs,
//   nebulas, spaceFx, masterFx } — built by snapshotRack(studio).

const cents = r => 1200 * Math.log2(r);
// interval between two pitches folded into one octave, in cents (0..1200)
const folded = (a, b) => Math.abs(cents(a / b)) % 1200;
// near(c, 702) also accepts the inversion (498: a fourth is a fifth upside down)
const near = (c, target, tol = 12) => Math.abs(c - target) < tol || Math.abs(c - (1200 - target)) < tol;
const pairs = xs => xs.flatMap((a, i) => xs.slice(i + 1).map(b => [a, b]));
const upTo = (v, goal) => Math.min(1, Math.max(0, v / goal));
const best = xs => xs.length ? Math.max(...xs) : 0;
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
// does some set of three pitches form this triad (as pitch classes relative to one root)?
// how much of a triad is there: the best fraction of its three notes present over any root
function triadShare(hzs, steps) {
  let most = 0;
  for (const root of hzs) {
    const pcs = hzs.map(h => ((cents(h / root) % 1200) + 1200) % 1200);
    most = Math.max(most, steps.filter(s => pcs.some(p => Math.abs(p - s) < 14 || Math.abs(p - s - 1200) < 14)).length / steps.length);
  }
  return most;
}
function hasTriad(hzs, steps) {
  for (const root of hzs) {
    const pcs = hzs.map(h => ((cents(h / root) % 1200) + 1200) % 1200);
    if (steps.every(s => pcs.some(p => Math.abs(p - s) < 14 || Math.abs(p - s - 1200) < 14))) return true;
  }
  return false;
}

export const PHENOMENA = [
  { id: 'two-moons', name: 'Two Moons Agree', jp: 'ふたつの月', tag: '3:2', color: '#ffd23f', hold: 3,
    lore: 'Two voices a pure fifth apart. Their beating stops and they hum as one bigger thing.',
    hint: 'two voices, a very friendly distance apart',
    test: r => pairs(r.voices).some(([a, b]) => near(folded(a.hz, b.hz), 702)),
    // warm within about a whole tone of a fifth or a fourth
    near: r => best(pairs(r.voices).map(([a, b]) => { const c = folded(a.hz, b.hz); return 1 - upTo(Math.min(Math.abs(c - 702), Math.abs(c - 498)), 200); })) },
  { id: 'three-become-one', name: 'Three Become One', jp: 'ひとつに', tag: 'UNISON', color: '#fffdf6', hold: 3,
    lore: 'Three or more voices on the same note. The drift between them makes a slow, wide chorus.',
    hint: 'more than two voices that agree completely',
    test: r => r.voices.some(v => r.voices.filter(w => Math.abs(cents(w.hz / v.hz)) < 15).length >= 3),
    near: r => upTo(best(r.voices.map(v => r.voices.filter(w => Math.abs(cents(w.hz / v.hz)) < 15).length)), 3) },
  { id: 'little-sunrise', name: 'Little Sunrise', jp: '小さな日の出', tag: '4:5:6', color: '#ff8a3d', hold: 3,
    lore: 'A major triad in the drone. Root, major third, fifth: everything brightens a little.',
    hint: 'three voices that sound like morning',
    test: r => r.voices.length >= 3 && hasTriad(r.voices.map(v => v.hz), [0, 386, 702]),
    near: r => triadShare(r.voices.map(v => v.hz), [0, 386, 702]) * upTo(r.voices.length, 3) },
  { id: 'rainy-window', name: 'Rainy Window', jp: '雨の窓', tag: '10:12:15', color: '#6fe3ff', hold: 3,
    lore: 'A minor triad in the drone. The same three notes, but the middle one leans down.',
    hint: 'three voices that sound like a wet afternoon',
    test: r => r.voices.length >= 3 && hasTriad(r.voices.map(v => v.hz), [0, 316, 702]),
    near: r => triadShare(r.voices.map(v => v.hz), [0, 316, 702]) * upTo(r.voices.length, 3) },
  { id: 'distant-cousins', name: 'Distant Cousins', jp: '遠い親戚', tag: '3 OCT', color: '#c48cff', hold: 3,
    lore: 'Two voices more than three octaves apart, one rumbling under the other\'s whistle.',
    hint: 'two voices that barely know each other',
    test: r => pairs(r.voices).some(([a, b]) => Math.abs(cents(a.hz / b.hz)) > 3600),
    near: r => upTo(best(pairs(r.voices).map(([a, b]) => Math.abs(cents(a.hz / b.hz)))), 3600) },
  { id: 'whale-floor', name: 'Whale Floor', jp: '鯨の床', tag: '< 40 HZ', color: '#5b8cff', hold: 4,
    lore: 'A loud voice below 40 Hz. Felt more than heard: good headphones recommended.',
    hint: 'go deeper than seems sensible',
    test: r => r.voices.some(v => v.hz < 40 && v.level > 0.5),
    near: r => best(r.voices.map(v => mean([1 - upTo(Math.max(0, cents(v.hz / 40)), 1200), upTo(v.level, 0.5)]))) },
  { id: 'agitated-puff', name: 'Agitated Puff', jp: '怒ったパフ', tag: 'RESO!', color: '#ff4f7b', hold: 3,
    lore: 'A filter with its resonance pushed near the top, breathing hard. It whistles as it sweeps.',
    hint: 'annoy a filter, then make it breathe',
    test: r => r.puffs.some(p => p.res > 14 && p.depth > 0.6 && p.fed),
    near: r => best(r.puffs.filter(p => p.fed).map(p => mean([upTo(p.res, 14), upTo(p.depth, 0.6)]))) },
  { id: 'cathedral', name: 'Cathedral of Light', jp: '光の聖堂', tag: 'HALO', color: '#ffffff', hold: 4,
    lore: 'Long reverb with the shimmer almost all the way up: the tail keeps climbing in octaves.',
    hint: 'a very long space that keeps getting brighter',
    test: r => r.nebulas.some(n => n.shimmer > 0.85 && n.decay > 12 && n.wet > 0.5 && n.fed),
    near: r => best(r.nebulas.filter(n => n.fed).map(n => mean([upTo(n.shimmer, 0.85), upTo(n.decay, 12), upTo(n.wet, 0.5)]))) },
  { id: 'daisy-chain', name: 'Daisy Chain', jp: '数珠つなぎ', tag: 'FX>FX>FX', color: '#ff8fc7', hold: 3,
    lore: 'Three effects in a row, each one changing what the next one hears.',
    hint: 'effects can hold hands, more than two at a time',
    test: r => r.chains.some(c => c.length >= 3),
    near: r => upTo(best(r.chains.map(c => c.length)), 3) },
  { id: 'overgrown', name: 'Overgrown', jp: '草ぼうぼう', tag: '3 LAYERS', color: '#7fdc2f', hold: 4,
    lore: 'Three texture layers awake at once. The rack starts to sound like a garden.',
    hint: 'let a lot of things grow at the same time',
    test: r => r.sprouts.filter(s => s.on).length >= 3,
    near: r => upTo(r.sprouts.filter(s => s.on).length, 3) },
  { id: 'busy-habitat', name: 'Busy Habitat', jp: 'にぎやか', tag: 'CROWD', color: '#3fd28b', hold: 4,
    lore: 'Six or more sound sources playing together. Somebody should start a mixer union.',
    hint: 'invite more guests than seems wise',
    test: r => r.sounding >= 6,
    near: r => upTo(r.sounding, 6) },
  { id: 'held-breath', name: 'Held Breath', jp: '息をひそめて', tag: '...', color: '#8f8aff', hold: 5,
    lore: 'Every channel muted while the machine runs. Only the reverb tails remember what was there.',
    hint: 'everyone, quiet for a moment',
    test: r => r.channels.length >= 2 && r.channels.every(c => c.mute),
    near: r => r.channels.length < 2 ? 0.1 : r.channels.filter(c => c.mute).length / r.channels.length },
];

// what the detectors look at: a plain snapshot of the rack
export function snapshotRack(studio) {
  const insts = [...studio.inst.values()], ch = id => studio.channelOf(id);
  const audible = id => { const c = ch(id); return !!c && !c.p.mute.value; };
  const fedFx = id => { const c = ch(id); return studio.spaceFx.includes(id) || studio.masterFx.includes(id) || (!!c && c.sources.some(s => studio.inst.get(s))); };
  const voices = insts.filter(i => i.type === 'blip' && i.p.on.value && audible(i.id) && i.p.level.value > 0.05)
    .map(i => ({ hz: i.p.pitch.value, level: i.p.level.value }));
  // is a source actually making sound? (a lead only while a note plays, air only when turned up)
  const sourceOn = i => audible(i.id) && (
    i.type === 'blip' ? !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'sprout' ? !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'melody' ? (i.dev?.held.length > 0 || !!i.p.hold.value) :
    i.type === 'air' ? i.p.air.value > 0.05 : false);
  return {
    voices,
    sounding: insts.filter(i => ['blip', 'sprout', 'melody', 'air'].includes(i.type) && sourceOn(i)).length,
    sprouts: insts.filter(i => i.type === 'sprout').map(i => ({ on: !!i.p.on.value && audible(i.id) })),
    puffs: insts.filter(i => i.type === 'puff').map(i => ({ res: i.p.res.value, depth: i.p.depth.value, fed: fedFx(i.id) })),
    nebulas: insts.filter(i => i.type === 'nebula').map(i => ({ shimmer: i.p.shimmer.value, decay: i.p.decay.value, wet: i.p.reverb.value, fed: fedFx(i.id) })),
    chains: [...studio.channels.map(c => c.fx), studio.spaceFx, studio.masterFx],
    channels: studio.channels.map(c => ({ mute: !!c.p.mute.value })),
  };
}

// The watcher: checks every half second while running; calls onFind(phenomenon) once per id.
const KEY = storeKey('homebrew.discoveries');
export const readFound = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
// live readings for the objective card: id → { near 0..1, held 0..1 (of the hold time) }
export const sensing = {};
export function watchPhenomena(studio, onFind) {
  const found = readFound(), since = {};
  setInterval(() => {
    if (!studio.running || document.hidden) { for (const k in since) delete since[k]; for (const k in sensing) delete sensing[k]; return; }
    const rack = snapshotRack(studio), now = performance.now();
    for (const ph of PHENOMENA) {
      if (found[ph.id]) continue;
      const hit = ph.test(rack);
      sensing[ph.id] = { near: hit ? 1 : ph.near?.(rack) ?? 0, held: hit && since[ph.id] ? Math.min(1, (now - since[ph.id]) / (ph.hold * 1000)) : 0 };
      if (!hit) { delete since[ph.id]; continue; }
      since[ph.id] ??= now;
      if (now - since[ph.id] >= ph.hold * 1000) {
        found[ph.id] = { at: Date.now() };
        try { localStorage.setItem(KEY, JSON.stringify(found)); } catch {}
        onFind(ph);
      }
    }
  }, 250);
  return found;
}
