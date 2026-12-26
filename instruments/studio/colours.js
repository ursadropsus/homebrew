// The paint seller in PARIS (docs/career.md): what the pottery wheel's PAINT and TOOL dials can do beyond plain paint, the brush and one stamp. A career buys it, for sugar;
// in the other modes everything is there. Data and small sums; shop.js shows it, pantry.js pays, wheel.view.js asks `lockedIn`.
// Each costs another sugar, so every place's ants bring something home for it. price = [sugar (devices/sugars.js), cubes]. The pictures: scenes/paris/goods, made by its make.py --only shop, in this order.
import { FINISHES, TOOLS } from '../../devices/wheel.js';
import { SUGARS } from '../../devices/sugars.js';

export const COLOURS = [
  { id: 'metal', dial: 'finish', letter: 'm', name: 'metal', price: ['iron', 1], blurb: 'yellow is gold, white silver, red copper', try: 'set PAINT to metal on the wheel, take yellow and let the brush follow the drums' },
  { id: 'glow', dial: 'finish', letter: 'g', name: 'glow', price: ['moon', 1], blurb: 'shines by itself, more the darker the place is', try: 'set PAINT to glow on the wheel, then SET IT OUT somewhere dark' },
  { id: 'runny', dial: 'finish', letter: 'r', name: 'runny', price: ['burnt', 1], blurb: 'runs down once you let go', try: 'set PAINT to runny on the wheel and paint one ring near the top' },
  { id: 'comb', dial: 'tool', letter: 'c', name: 'comb', price: ['street', 1], blurb: 'five thin lines at once; with the rag it scratches', try: 'set TOOL to comb on the wheel and draw slowly up and down' },
  { id: 'star', dial: 'tool', letter: 's', name: 'star', price: ['steppe', .5], blurb: 'goes on with every press, or on every beat', try: 'set TOOL to star and BRUSH to a beat, then hold the button' },
  { id: 'flower', dial: 'tool', letter: 'f', name: 'flower', price: ['violet', .5], blurb: 'goes on with every press, or on every beat', try: 'set TOOL to flower and HANDS to 6: one press, six flowers' },
  { id: 'bird', dial: 'tool', letter: 'b', name: 'bird', price: ['pink', .5], blurb: 'goes on with every press, or on every beat', try: 'set TOOL to bird and stamp a flock round the rim' },
  { id: 'wave', dial: 'tool', letter: 'w', name: 'wave', price: ['sea', .5], blurb: 'goes on with every press, or on every beat', try: 'set TOOL to wave and move along slowly: they join up' },
];
export const colour = id => COLOURS.find(c => c.id === id) ?? null;
// which one is at a dial's place, if it is one that is sold
export const soldOn = (dial, i) => COLOURS.find(c => c.dial === dial && c.letter === (dial === 'finish' ? FINISHES : TOOLS)[i]?.[0]) ?? null;
export const lockedIn = (owned, dial, i) => { const c = soldOn(dial, i); return !!c && !owned.includes(c.id); };
export const sugarOf = id => SUGARS.find(s => s.id === id);
// an amount of sugar in cubes, never more than there is: "1", "½", "0.35"
export const cubes = n => { const q = Math.floor(n * 20 + 1e-6) / 20; return { 0.25: '¼', 0.5: '½', 0.75: '¾' }[q] ?? String(q); };
