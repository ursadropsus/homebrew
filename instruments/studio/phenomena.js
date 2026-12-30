import { modeKey } from './modes.js';
import { isSource, isEffect, isMover, handsOn } from './studio.js';
import { ALL_STEPS } from '../../devices/drums.js';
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
  { id: 'two-moons', name: 'Perfect fifth', jp: '完全五度', tag: 'FIFTH', color: '#ffd23f', hold: 3,
    lore: 'Two drones a fifth apart. Their beating stops and they blend into one bigger tone.',
    hint: 'tune two DRONEs 7 semitones apart (like C and G)',
    test: r => pairs(r.voices).some(([a, b]) => near(folded(a.hz, b.hz), 702)),
    // warm within about a whole tone of a fifth or a fourth
    near: r => best(pairs(r.voices).map(([a, b]) => { const c = folded(a.hz, b.hz); return 1 - upTo(Math.min(Math.abs(c - 702), Math.abs(c - 498)), 200); })) },
  { id: 'three-become-one', name: 'Unison', jp: 'ユニゾン', tag: 'UNISON', color: '#fffdf6', hold: 3,
    lore: 'Three or more drones on the same note. The drift between them makes a slow, wide chorus.',
    hint: 'tune three DRONEs to the same note',
    test: r => r.voices.some(v => r.voices.filter(w => Math.abs(cents(w.hz / v.hz)) < 15).length >= 3),
    near: r => upTo(best(r.voices.map(v => r.voices.filter(w => Math.abs(cents(w.hz / v.hz)) < 15).length)), 3) },
  { id: 'little-sunrise', name: 'Major chord', jp: '長三和音', tag: 'MAJOR', color: '#ff8a3d', hold: 3,
    lore: 'A major chord in the drones: root, major third and fifth. It sounds bright.',
    hint: 'three DRONEs on a root note, 4 semitones up and 7 up (like C, E, G)',
    test: r => r.voices.length >= 3 && hasTriad(r.voices.map(v => v.hz), [0, 386, 702]),
    near: r => triadShare(r.voices.map(v => v.hz), [0, 386, 702]) * upTo(r.voices.length, 3) },
  { id: 'rainy-window', name: 'Minor chord', jp: '短三和音', tag: 'MINOR', color: '#6fe3ff', hold: 3,
    lore: 'A minor chord in the drones: the middle note sits a semitone lower. It sounds darker.',
    hint: 'three DRONEs on a root note, 3 semitones up and 7 up (like C, D#, G)',
    test: r => r.voices.length >= 3 && hasTriad(r.voices.map(v => v.hz), [0, 316, 702]),
    near: r => triadShare(r.voices.map(v => v.hz), [0, 316, 702]) * upTo(r.voices.length, 3) },
  { id: 'distant-cousins', name: 'Three octaves apart', jp: '三オクターブ', tag: '3 OCT', color: '#c48cff', hold: 3,
    lore: 'Two drones more than three octaves apart, one very low and one high.',
    hint: 'one DRONE near the bottom of its PITCH range, another near the top',
    test: r => pairs(r.voices).some(([a, b]) => Math.abs(cents(a.hz / b.hz)) > 3600),
    near: r => upTo(best(pairs(r.voices).map(([a, b]) => Math.abs(cents(a.hz / b.hz)))), 3600) },
  { id: 'whale-floor', name: 'Sub bass', jp: 'サブベース', tag: '< 40 HZ', color: '#5b8cff', hold: 4,
    lore: 'A loud drone below 40 Hz. You feel it more than you hear it; headphones help.',
    hint: 'a DRONE with PITCH below 40 Hz and LEVEL above 50%',
    test: r => r.voices.some(v => v.hz < 40 && v.level > 0.5),
    near: r => best(r.voices.map(v => mean([1 - upTo(Math.max(0, cents(v.hz / 40)), 1200), upTo(v.level, 0.5)]))) },
  { id: 'agitated-puff', name: 'Whistling filter', jp: '共振フィルター', tag: 'WHISTLE', color: '#ff4f7b', hold: 3,
    lore: 'A filter with very high resonance. It whistles as it sweeps.',
    hint: 'a FILTER with RESONANCE above 14 and SWEEP DEPTH above 60%',
    test: r => r.puffs.some(p => p.res > 14 && p.depth > 0.6 && p.fed),
    near: r => best(r.puffs.filter(p => p.fed).map(p => mean([upTo(p.res, 14), upTo(p.depth, 0.6)]))) },
  { id: 'cathedral', name: 'Giant reverb', jp: '巨大リバーブ', tag: 'BIG REVERB', color: '#ffffff', hold: 4,
    lore: 'A long reverb with lots of shimmer: the tail keeps climbing in octaves.',
    hint: 'a REVERB with DECAY above 12 s, SHIMMER above 85% and REVERB above 50%',
    test: r => r.nebulas.some(n => n.shimmer > 0.85 && n.decay > 12 && n.wet > 0.5 && n.fed),
    near: r => best(r.nebulas.filter(n => n.fed).map(n => mean([upTo(n.shimmer, 0.85), upTo(n.decay, 12), upTo(n.wet, 0.5)]))) },
  { id: 'daisy-chain', name: 'Effect chain', jp: 'エフェクト連鎖', tag: 'FX>FX>FX', color: '#ff8fc7', hold: 3,
    lore: 'Three effects in a row, each one changing what the next one hears.',
    hint: 'plug three effects into each other, one after another',
    test: r => r.chains.some(c => c.length >= 3),
    near: r => upTo(best(r.chains.map(c => c.length)), 3) },
  { id: 'overgrown', name: 'Three textures', jp: '三つの層', tag: '3 LAYERS', color: '#7fdc2f', hold: 4,
    lore: 'Three texture layers playing at once.',
    hint: 'three TEXTUREs switched ON',
    test: r => r.sprouts.filter(s => s.on).length >= 3,
    near: r => upTo(r.sprouts.filter(s => s.on).length, 3) },
  { id: 'busy-habitat', name: 'Six sounds', jp: '六つの音', tag: '6 SOUNDS', color: '#3fd28b', hold: 4,
    lore: 'Six or more sounds playing together.',
    hint: 'six sound devices playing at the same time',
    test: r => r.sounding >= 6,
    near: r => upTo(r.sounding, 6) },
  { id: 'held-breath', name: 'All muted', jp: '全ミュート', tag: 'MUTED', color: '#8f8aff', hold: 5,
    lore: 'Every channel muted while it runs. You only hear the reverb fade away.',
    hint: 'with two or more channels, press MUTE on all of them for five seconds',
    test: r => r.channels.length >= 2 && r.channels.every(c => c.mute),
    near: r => r.channels.length < 2 ? 0.1 : r.channels.filter(c => c.mute).length / r.channels.length },
  { id: 'patched', name: 'First cable', jp: 'パッチ', tag: 'PATCHED', color: '#7dffa8', hold: 3,
    lore: 'A knob that turns by itself. The ring shows how far it goes, the dot where it is now.',
    hint: 'add an LFO and drag one of its cables onto any knob',
    test: r => r.cables >= 1 },
  { id: 'resampled', name: 'Sampled yourself', jp: 'サンプリング', tag: 'SAMPLED', color: '#ff4f7b', hold: 2,
    lore: 'Your own music, recorded and played back as a new instrument.',
    hint: 'press SAMPLE on a SAMPLER while something is playing, then hold a key',
    test: r => r.sampling },
  { id: 'arpeggio', name: 'Running notes', jp: 'アルペジオ', tag: 'ARPEGGIO', color: '#4fb3ff', hold: 3,
    lore: 'A chord played one note at a time. Try other orders, or hold two keys at once.',
    hint: 'add an ARPEGGIATOR and hold a key for a few seconds',
    test: r => r.arping >= 3 },
  { id: 'ducking', name: 'Pumping', jp: 'ダッキング', tag: 'PUMPING', color: '#ffb02e', hold: 4,
    lore: 'Every drum hit pushes a sound down for a moment, so the beat breathes through it.',
    hint: 'turn up PUMP on DRUMS while something else plays, or set an ENVELOPE to KICK and plug it into a mixer LEVEL knob, amount left',
    test: r => r.ducking },
  { id: 'split', name: 'Two paths', jp: '分岐', tag: 'SPLIT', color: '#6fe3ff', hold: 3,
    lore: 'One sound going two ways at once, so you can treat each copy differently and mix them.',
    hint: 'hold Shift while you drop an OUT cable: the sound keeps its old cable too',
    test: r => r.split },
  { id: 'frozen', name: 'Frozen moment', jp: '氷結', tag: 'FROZEN', color: '#9fe8ff', hold: 4,
    lore: 'A fraction of a second, held for as long as you like.',
    hint: 'run a sound through a FREEZE and press its FREEZE button',
    test: r => r.frozen },
];

// what the detectors look at: a plain snapshot of the rack
export function snapshotRack(studio) {
  const insts = [...studio.inst.values()], fed = id => studio.upstream(id).some(a => isSource(studio.inst.get(a).type));
  const audible = id => studio.rowsOf(id).some(c => !studio.hushed(c.p));
  const fedFx = id => !!studio.busOf(id) || fed(id);
  // how many effects in a row lead up to (and include) this one
  const depth = id => (isEffect(studio.inst.get(id).type) ? (isSource(studio.inst.get(id).type) ? 0 : 1) + Math.max(0, ...studio.insOf(id).map(depth)) : 0);
  const voices = insts.filter(i => i.type === 'blip' && i.p.on.value && audible(i.id) && i.p.level.value > 0.05)
    .map(i => ({ hz: i.p.pitch.value, level: i.p.level.value }));
  const sequenced = new Set(insts.filter(i => i.p.on?.value && (i.type === 'seq' || i.type === 'marbles' || i.type === 'loom' || i.type === 'ants' || i.type === 'roll' || i.type === 'pinball' || (i.type === 'chords' && i.dev?.now >= 0) || (i.type === 'band' && i.dev?.seen?.mel > 0) || (i.type === 'arp' && i.dev?.keys.size))).flatMap(i => studio.seqTargets(i.id).map(t => t.id)));
  for (const i of insts) if (handsOn(i.type) && sequenced.has(i.id)) for (const to of studio.seqTargets(i.id)) sequenced.add(to.id);
  // is a source actually making sound? (a lead only while a note plays, air only when turned up)
  const sourceOn = i => audible(i.id) && (
    i.type === 'blip' ? !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'sprout' ? !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'melody' ? (i.dev?.held.length > 0 || !!i.p.hold.value || sequenced.has(i.id)) :
    i.type === 'tabla' ? !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'house' || i.type === 'broken' ? !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'bansuri' ? (i.dev?.held.length > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'upright' ? (i.dev?.held.length > 0 || i.p.tune.value > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'crowd' ? (i.p.beat.value > 0 || sequenced.has(i.id) || (i.dev?.ac.currentTime ?? 0) < i.dev?.quiet) && i.p.level.value > 0.05 :
    i.type === 'fiddle' ? (i.dev?.held.length > 0 || i.p.tune.value > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'banjo' ? (i.dev?.held.size > 0 || i.p.tune.value > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'pipes' ? (i.dev?.held.length > 0 || !!i.p.auto1.value || sequenced.has(i.id)) && i.p.level.value > 0.05 && i.p.bag.value > 0.15 :
    i.type === 'khuur' ? (i.dev?.held.length > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'sitar' ? (i.dev?.held.length > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'bass' || i.type === 'robot' ? (i.dev?.held.length > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'harmonizer' ? !!i.dev?.singing && i.p.level.value > 0.05 :
    i.type === 'swarm' ? !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'choir' ? (i.dev?.held.length > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'singer' ? (i.dev?.held.length > 0 || !!i.p.loop.value || i.dev?.until > i.dev?.ac.currentTime || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'tape' ? !!i.dev?.slot.mix && (!!i.p.play.value || i.dev.held.length > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    ['tinydrums', 'tinytune', 'tinybass', 'tinynoise'].includes(i.type) ? !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'space' ? !!i.p.on.value && ['drums', 'bass', 'chords', 'choir', 'bells', 'lead'].some(k => i.p[k].value) && i.p.level.value > 0.05 :
    i.type === 'chatter' ? !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'cassette' ? !!i.dev?.tape && !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'riddim' ? !!i.p.on.value && ['drums', 'bass', 'skank', 'bubble'].some(k => i.p[k].value) && i.p.level.value > 0.05 :
    i.type === 'ethio' ? !!i.p.on.value && ['drums', 'bass', 'chords', 'vibes', 'horns'].some(k => i.p[k].value) && i.p.level.value > 0.05 :
    i.type === 'chicha' ? !!i.p.on.value && ['drums', 'bass', 'guiro', 'organ', 'guitar'].some(k => i.p[k].value) && i.p.level.value > 0.05 :
    i.type === 'delta' ? !!i.p.on.value && ['slide', 'thumb', 'foot', 'harp'].some(k => i.p[k].value) && i.p.level.value > 0.05 :
    i.type === 'captive' ? (!!i.p.on.value || i.dev?.held.length > 0 || !!i.dev?.tap || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'industrial' ? !!i.p.on.value && ['drums', 'bass', 'guitars', 'machine', 'scream', 'piano', 'drone'].some(k => i.p[k].value) && i.p.level.value > 0.05 :
    i.type === 'dub' ? !!i.dev?.words.length && (!!i.p.on.value || i.dev.held.length > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'band' ? !!i.p.on.value && i.dev?.seen?.warm > 0.05 && i.p.level.value > 0.05 :
    i.type === 'piano' ? (i.dev?.held.length > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'pianos' ? (i.dev?.held.size > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'guitar' ? (i.dev?.held.size > 0 || sequenced.has(i.id)) && i.p.level.value > 0.05 :
    i.type === 'orchestra' ? (i.dev?.held.length > 0 || [...i.parts.values()].some(s => s.dev?.held.length > 0 || sequenced.has(s.id)) || sequenced.has(i.id)) :
    i.type === 'poly' ? (i.dev?.held.length > 0 || (!!i.p.hold.value && i.dev?.voices.length > 0) || sequenced.has(i.id)) :
    i.type === 'strike' ? (i.dev?.held.length > 0 || !!i.dev?.swing || sequenced.has(i.id)) :
    i.type === 'sampler' ? !!i.dev?.buf && (i.dev.held.length > 0 || !!i.p.hold.value || sequenced.has(i.id)) :
    i.type === 'drums' ? !!i.p.on.value && i.p.level.value > 0.05 && ALL_STEPS.some(t => i.p[t].value) :
    i.type === 'pinball' ? (!!i.p.on.value || i.dev?.balls.length > 0) && i.p.level.value > 0.05 :
    i.type === 'video' ? !!i.dev?.clip && !i.dev.clip.silent && !!i.p.play.value && i.p.level.value > 0.05 :
    i.type === 'tanpura' ? !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'jar' ? !!i.dev?.buf && !!i.p.on.value && i.p.level.value > 0.05 :
    i.type === 'air' ? i.p.air.value > 0.05 : false);
  return {
    cables: insts.filter(i => isMover(i.type) && i.p.on.value).reduce((n, i) => n + (i.opts.links?.filter(Boolean).length ?? 0) + (i.opts.fan?.length ?? 0), 0),
    ducking: insts.some(i => i.type === 'drums' && i.p.pump.value > 0.25 && i.p.kick.value && sourceOn(i)) && insts.some(i => i.type !== 'drums' && isSource(i.type) && sourceOn(i)) || insts.some(i => i.type === 'env' && i.p.on.value && [1, 2, 3, 4].includes(i.p.trigger.value) && i.opts.links?.some((l, s) => /\.(level|volume)$/.test(l ?? '') && i.p[`amt${s + 1}`].value < -0.2))
      && insts.some(i => i.type === 'drums' && sourceOn(i)),
    arping: Math.max(0, ...insts.filter(i => i.type === 'arp' && i.p.on.value && i.dev).map(i => i.dev.notes().length)),
    sampling: insts.some(i => i.type === 'sampler' && i.dev?.buf && i.dev.held.length > 0),
    voices,
    sounding: insts.filter(i => isSource(i.type) && sourceOn(i)).length,
    sprouts: insts.filter(i => i.type === 'sprout').map(i => ({ on: !!i.p.on.value && audible(i.id) })),
    puffs: insts.filter(i => i.type === 'puff').map(i => ({ res: i.p.res.value, depth: i.p.depth.value, fed: fedFx(i.id) })),
    nebulas: insts.filter(i => i.type === 'nebula').map(i => ({ shimmer: i.p.shimmer.value, decay: i.p.decay.value, wet: i.p.reverb.value, fed: fedFx(i.id) })),
    chains: [...insts.filter(i => isEffect(i.type) && !isSource(i.type) && !studio.busOf(i.id) && fed(i.id)).map(i => ({ length: depth(i.id) })), studio.spaceFx, studio.masterFx],
    split: insts.some(i => isSource(i.type) && sourceOn(i) && studio.outsOf(i.id).length > 1),
    frozen: insts.some(i => i.type === 'freeze' && i.p.hold.value && fedFx(i.id)),
    channels: studio.channels.map(c => ({ mute: !!c.p.mute.value })),
  };
}

// The watcher: checks every half second while running; calls onFind(phenomenon) once per id.
const KEY = modeKey('homebrew.discoveries');
export const readFound = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
// live readings for the objective card: id → { near 0..1, held 0..1 (of the hold time) }
export const sensing = {};
export function watchPhenomena(studio, onFind, resting = () => false) {
  const found = readFound(), since = {};
  setInterval(() => {
    // what the demo does is not the player's find, nor what its rack does while it still waits for a film or recordings (`resting`)
    if (!studio.running || studio.singing || studio.conductor || resting() || document.hidden) { for (const k in since) delete since[k]; for (const k in sensing) delete sensing[k]; return; }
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
