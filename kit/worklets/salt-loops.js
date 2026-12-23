// THE MODEL HOUSE's sigils as loops: what a pin sounds like, and when two embers meet. Pure sums, shared by the page (rite.js) and the worklet (terror.js).
// A loop: { id, reg 0..2 (low, middle, high), how (0 poured in one breath: wind · 1 in many strokes: strings), legs: [[ax, ay, bx, by, salt 0..1]] in the order they were poured }.
// Its ember walks one leg per pulse, and the pin it leaves is the note. Across = a step of the scale, up = three.
export const LAG = [0, 0.5, 0.25], DEAD = 0.12;      // where in the pulse each register starts; under so much salt a line is silent
const MINOR = [1, 9 / 8, 6 / 5, 4 / 3, 3 / 2, 8 / 5, 9 / 5];
// after each release another room: everything moves to `home`, the loops into its scale. All pure
export const ROOMS = [
  { home: 1, scale: MINOR },
  { home: 6 / 5, scale: [1, 16 / 15, 6 / 5, 4 / 3, 3 / 2, 8 / 5, 9 / 5] },
  { home: 9 / 10, scale: [1, 9 / 8, 6 / 5, 4 / 3, 3 / 2, 8 / 5, 15 / 8] },
  { home: 16 / 15, scale: [1, 16 / 15, 6 / 5, 4 / 3, 64 / 45, 8 / 5, 9 / 5] },
];
export const pinNote = (room, x, y, d = 0) => { const n = x + 3 * (3 - y), k = n % 7, s = ROOMS[room].scale; return (k === 1 && d > 0.55 ? 16 / 15 : s[k]) * 2 ** Math.floor(n / 7); };
// two embers meet: they leave the same pin, or their lines cross (or are the same line)
export const meet = (a, b) => (a[0] === b[0] && a[1] === b[1]) || (a[0] + a[2] === b[0] + b[2] && a[1] + a[3] === b[1] + b[3]);
