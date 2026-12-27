// Where a painted piece (devices/bodies/wheel.view.js, SET IT OUT) can stand in each place, in its picture (0..1 from the top left).
// at = the outline of a ground or a board · u = how tall one unit of the pottery wheel is there, as a share of the picture's height, at the line y0; it shrinks towards the horizon hz (none: the same everywhere)
// depth = how that layer moves with the camera (its number in the scene's look()) · door = a door is this much larger than pots are (on a table it's a toy) · front = the lamp is in front of the pieces (1) or behind them (-1), none: worked out
// over = they stand on what the scene draws last (its `top`), so they come after it
// key = how much light comes from our side, expo = how bright they are altogether. Kept pieces remember their numbers, so a change here only counts for new ones.
export const GROUNDS = {
  campfire: { key: .10, expo: 1, all: [
    { at: [[.02, .77], [.30, .79], [.48, .785], [.51, .815], [.73, .815], [.76, .785], [.97, .785], [.97, .885], [.02, .885]], y0: .82, u: .046, hz: .55, depth: .62, door: 1.8 },
    { at: [[.765, .700], [.855, .715], [.855, .722], [.765, .707]], y0: .71, u: .030, depth: .62, door: .8 }] },
  balcony: { over: true, key: .09, expo: .66, all: [{ at: [[.03, .785], [.98, .785], [.98, .825], [.03, .825]], y0: .80, u: .062, hz: .45, depth: 1, door: 1, front: .5 }] },
  beach: { key: .20, expo: .90, all: [{ at: [[.28, .67], [.62, .66], [.625, .87], [.97, .87], [.97, .888], [.02, .888], [.02, .87], [.37, .85], [.37, .76], [.27, .745]], y0: .84, u: .050, hz: .436, depth: .40, door: 1.8 }] },
  orbit: { key: .15, expo: .82, all: [{ at: [[.05, .738], [.95, .738], [.98, .79], [.02, .79]], y0: .765, u: .055, hz: .42, depth: 1, door: 1, front: .4 }] },
  foundry: { key: .07, expo: .72, all: [{ at: [[.04, .746], [.96, .746], [.96, .752], [.04, .752]], y0: .75, u: .052, hz: .1, depth: 1, door: 1, front: -.3 }] },
  coast: { key: .24, expo: 1.05, all: [
    { at: [[.24, .688], [.735, .688], [.73, .703], [.245, .703]], y0: .695, u: .024, hz: .4816, depth: .45, door: 1.4 },
    { at: [[.02, .82], [.20, .82], [.165, .885], [.02, .885]], y0: .86, u: .042, hz: .4816, depth: .45, door: 1.4 },
    { at: [[.80, .80], [.97, .80], [.97, .885], [.85, .885]], y0: .86, u: .042, hz: .4816, depth: .45, door: 1.4 }] },
  pines: { key: .22, expo: 1, all: [{ at: [[.04, .76], [.34, .735], [.55, .735], [.565, .855], [.97, .872], [.97, .888], [.02, .888]], y0: .84, u: .048, hz: .52, depth: .62, door: 1.8 }] },
  cabin: { key: .14, expo: 1, all: [
    { at: [[.20, .705], [.59, .705], [.59, .79], [.70, .815], [.84, .83], [.84, .888], [.19, .888]], y0: .80, u: .050, hz: .43, depth: .3, door: 1.9 },
    { at: [[.70, .405], [.925, .405], [.925, .410], [.70, .410]], y0: .407, u: .028, depth: .3, door: .6, front: .2 }] },
  paris: { key: .20, expo: 1, all: [{ at: [[.02, .83], [.56, .82], [.56, .888], [.02, .888]], y0: .86, u: .043, hz: .566, depth: .5, door: 1.4 }, { at: [[.86, .82], [.97, .85], [.97, .888], [.80, .888]], y0: .86, u: .043, hz: .566, depth: .5, door: 1.4 }] },
  museum: { key: .16, expo: .9, all: [{ at: [[.515, .895], [.705, .895], [.705, .905], [.515, .905]], y0: .90, u: .036, depth: .3, door: 1.2 }, { at: [[.765, .885], [.90, .885], [.90, .895], [.765, .895]], y0: .89, u: .034, depth: .3, door: 1.2 }] },      // on the two fallen stones
  steppe: { key: .10, expo: 1, all: [{ at: [[.02, .75], [.30, .75], [.31, .835], [.48, .85], [.67, .85], [.70, .805], [.97, .805], [.97, .888], [.02, .888]], y0: .82, u: .043, hz: .56, depth: .62, door: 1.9 }] },
};
const inside = (P, x, y) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
// the nearest place to stand to a point in the picture: where, how large, and from how far above one looks at it (up, radians)
export function spotAt(id, x, y, door = false, shape = 1.58) {
  const of = GROUNDS[id]; if (!of) return null; let best = null;
  of.all.forEach((g, i) => { const P = g.at, put = (X, Y) => { const d = Math.hypot((X - x) * shape, Y - y); if (!best || d < best.d - 1e-9) best = { d, x: X, y: Y, i, g }; };
    if (inside(P, x, y)) put(x, y); else P.forEach(([a, b], k) => { const [c, d] = P[(k + 1) % P.length], w = (c - a) * shape, h = d - b, f = Math.min(1, Math.max(0, ((x - a) * shape * w + (y - b) * h) / (w * w + h * h || 1))); put(a + (c - a) * f, b + (d - b) * f); }); });
  const { g } = best, far = g.hz == null ? 1 : Math.max(.12, (best.y - g.hz) / (g.y0 - g.hz));
  return { x: best.x, y: best.y, u: g.u * far * (door ? g.door : 1), up: Math.atan(Math.max(.05, best.y - (g.hz ?? .45)) * .88), depth: g.depth, front: g.front ?? null, key: of.key, expo: of.expo };
}
