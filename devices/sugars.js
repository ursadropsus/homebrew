// The sugars (docs/creatures.md): which one the ants carry depends on the place behind the rack. Only data; SUGAR JAR (sugar.js) collects them, SLIME eats them.
// sound: the setting on SLIME it turns up (moon, iron, pink: heard as sketches and approved by the user, 2026-12-27). The others have no sound of their own yet: they colour it and make it earn twice as much.
// Never give one a sound without letting the user hear it first. fall: seconds from the farm to the glass. New ones go at the END: jars and cubes keep the index.
export const SUGARS = [
  { id: 'street', name: 'plain sugar', scene: 'balcony', color: '#f4f1ea', dark: '#c9c4ba', fleck: '#ffffff', tint: [1.0, .97, .9], fall: .45 },
  { id: 'burnt', name: 'burnt sugar', scene: 'campfire', color: '#a4521a', dark: '#5c270a', fleck: '#f0a350', tint: [.85, .36, .06], fall: .45 },
  { id: 'sea', name: 'sea sugar', scene: 'beach', color: '#e6dcc0', dark: '#a8b8b0', fleck: '#ff9f86', tint: [.45, .85, .8], fall: .45 },
  { id: 'moon', name: 'moon sugar', scene: 'orbit', color: '#a9bfe2', dark: '#61749e', fleck: '#f2f8ff', tint: [.42, .6, 1.0], fall: 1.3, sound: 'moon', does: 'slow and weightless' },
  { id: 'iron', name: 'iron sugar', scene: 'foundry', color: '#3b3a40', dark: '#17161a', fleck: '#cfd6e6', tint: [.05, .055, .075], fall: .32, sound: 'iron', does: 'heavy, and it rings' },
  { id: 'pink', name: 'pink sugar', scene: 'coast', color: '#ff8fc0', dark: '#c94f8c', fleck: '#ffe3f1', tint: [1.0, .28, .6], fall: .5, sound: 'pink', does: 'quick and squeaky' },
  { id: 'violet', name: 'violet sugar', scene: 'paris', color: '#9a74c8', dark: '#5e3f8a', fleck: '#e4cffa', tint: [.6, .3, .95], fall: .45 },
  { id: 'steppe', name: 'steppe sugar', scene: 'steppe', color: '#e2a93a', dark: '#97651a', fleck: '#fff0c0', tint: [1.0, .66, .12], fall: .45 },
];
export const FULL = 64, CUBES = 5;            // loads in a full jar (one full jar = one cube), and how many cubes the tray holds
export const LASTS = 32 * 16, FADES = 4 * 16; // how long SLIME feels it, in 16ths, and how much of that is the fading
export const sugarAt = scene => Math.max(0, SUGARS.findIndex(q => q.scene === scene));      // a place without a sugar of its own has plain sugar
// a mix = [[index, how much of a cube], ...]. In words: "moon and pink sugar"
export const mixName = mix => { const n = [...new Set([...mix].sort((a, b) => b[1] - a[1]).map(([i]) => SUGARS[i].name.replace(' sugar', '')))]; return `${n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n.at(-1) : n[0]} sugar`; };
