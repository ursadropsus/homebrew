// Who is about on the boulevard: walkers, carriages, falling leaves, and the painter, who goes over a few spots again. Only numbers, nothing is drawn here.
// Everything goes in steps, FPS a second (the user's choice: stop-motion, like paintings laid one after the other; the rack stays smooth).
// Each step makes a fresh list that is never changed later, so that BEAT REPEAT, FREEZE and DELAY can show an older one again (replay.js, hold.js).
// Space as in the model: metres, x right of the middle of the road, y ahead, z up. The rack stands in the road at about x -2.3, y 11: nobody comes there.
export const FPS = 12, MANY = 48;
const R = Math.random, pick = a => a[R() * a.length | 0], LANE = 5.2;
// what a walker can be hidden by, and what gives light (paint/street.py: THINGS)
export const LAMPS = [[-9.2, 9.5], [9.2, 14.5], [-9.2, 24.5], [9.2, 29.5], [-9.2, 39.5], [9.2, 44.5], [-9.2, 54.5], [9.2, 59.5]];
const TREES = [[-10.2, 17], [10.2, 22], [-10.2, 32], [10.2, 37]], STRIDE = 1.5, TURN = 2.6;      // m: two steps of a person, one round of a horse's legs

export function createLife(spot) {
  const lit = LAMPS.map(([x, y]) => ({ at: spot(x, y, 4.25), wet: spot(x * .965, y, -4.2), glow: 1 })).filter(l => l.at[0] > -40 && l.at[0] < 2088);
  let people = [], coaches = [], leaves = [], n = 0, owed = 0, shown = null, beat = null;
  const own = () => { const l = .74 + R() * .34; return { size: .93 + R() * .13, dye: [l * (.93 + R() * .2), l * (.92 + R() * .12), l * (.92 + R() * .2)], long: .88 + R() * .24, keeps: R() < .65, off: R() < .5 ? 0 : .5, ph: R(), v: 1.05 + R() * .45, who: pick([0, 0, 0, 1, 1, 2, 3, 4, 4]) }; };
  function walker(fresh) {
    const side = R() < .5 ? -1 : 1; if (R() < .16) return { ...own(), cross: true, x: fresh ? (R() * 2 - 1) * 14 : -side * 15, y: 14 + R() * 15, dx: side, dy: 0 };
    const away = R() < .5; return { ...own(), x: side * (11 + R() * 3.6), y: fresh ? 11 + R() * 60 : away ? 7 : 74, dx: 0, dy: away ? 1 : -1 };
  }
  const coach = (away, y) => ({ who: 5, size: 1, dye: [1, 1, 1], x: away ? -LANE : LANE, y, dx: 0, dy: away ? 1 : -1, v: 2.5 + R() * .7, ph: R() });
  const clear = c => !coaches.some(q => q.dy === c.dy && Math.abs(q.y - c.y) < 11);
  while (people.length < MANY) people.push(walker(true));
  coaches.push(coach(false, 46), coach(true, 26));
  for (let i = 0; i < 9; i++) leaves.push({ t: 9 });

  // how fast feet fall when they keep time with the rack: once a beat, or twice, or every other one, whatever is a walk
  function pace() {
    if (!beat) return null;
    const per = beat.dur * 4, k = 2 ** Math.round(Math.log2(1.75 * per)), now = (performance.timeOrigin + performance.now()) / 1000;
    return { rate: k / per / 2, at: (now - beat.at) / per * k / 2 };                    // strides a second, and which stride it is now
  }
  function step(dt) {
    const time = pace(), touches = [];
    for (const o of coaches) {
      o.stand = coaches.some(q => q !== o && q.dy === o.dy && (q.y - o.y) * o.dy > 0 && (q.y - o.y) * o.dy < 11) || people.some(p => p.cross && !p.stand && Math.abs(p.x - o.x) < 1.8 && (p.y - o.y) * o.dy > 0 && (p.y - o.y) * o.dy < 6);
      if (!o.stand) { o.y += o.dy * o.v * dt; o.ph += o.v * dt / TURN; }
    }
    coaches = coaches.filter(o => o.y > 5.2 && o.y < 85);
    if (coaches.length < 3 && R() < dt * .2) { const c = R() < .75 ? coach(false, 84) : coach(true, 5.6); if (clear(c)) coaches.push(c); }
    for (const o of people) {
      // whoever crosses waits for a carriage
      o.stand = !!o.cross && coaches.some(q => { const d = (o.y - q.y) * q.dy; return Math.abs(o.x + o.dx * 2.2 - q.x) < 1.6 && Math.abs(o.x - q.x) > 1.7 && d > -4.5 && d < 11; });
      if (o.stand) continue;
      let rate = o.v / STRIDE, more = 0;
      if (time && o.keeps) { rate = time.rate; more = time.at + o.off - o.ph - rate * dt; more = (more - Math.round(more)) * Math.min(1, dt * 2.5); }
      const go = rate * STRIDE * (o.keeps && time ? o.long : 1) * dt; o.ph += rate * dt + more; o.x += o.dx * go; o.y += o.dy * go;
    }
    // room for each other on the pavement
    for (const o of people) {
      if (o.cross) continue; let push = 0;
      for (const q of people) if (q !== o) { const dy = q.y - o.y, dx = q.x - o.x; if (Math.abs(dy) < 2.2 && Math.abs(dx) < 1.15) push -= (dx || o.v - q.v || .1) > 0 ? 1.15 - Math.abs(dx) : Math.abs(dx) - 1.15; }
      const s = Math.sign(o.x); o.x = s * Math.min(14.9, Math.max(10.75, Math.abs(o.x) + s * push * dt * 1.6));
    }
    people = people.filter(o => Math.abs(o.x) < 15.6 && o.y > 6 && o.y < 76); if (people.length < MANY && R() < dt * 5) people.push(walker(false));
    // the painter at work: wet stone, the lamps in it, now and then a window or a piece of sky. x, y, width, height, which of the three paintings
    const again = (x, y, w, h) => touches.push([x, y, w, h, R() * 3 | 0]);
    for (let i = 0; i < 2; i++) again(R() * 2048, 900 + R() * 380, 260 + R() * 150, 46 + R() * 60);
    for (const l of lit) { if (R() < .2) again(l.wet[0], l.wet[1] + (R() - .5) * 30, l.wet[2] * 1.5, l.wet[2] * 2.3); l.glow += (.82 + R() * .36 - l.glow) * .6; }
    if (R() < .2) again(R() * 2048, 190 + R() * 420, 200, 150); if (R() < .08) again(700 + R() * 650, 60 + R() * 420, 300, 110);
    for (const l of leaves) { l.t += dt; if (l.t > 6) { const [x, y] = pick(TREES); Object.assign(l, { t: R() * 2, x: x + R() * 3 - 1.5, y: y - 1 + R(), z: 4 + R() * 2, c: pick([[.79, .54, .17], [.88, .66, .24], [.61, .35, .14], [.73, .47, .18]]) }); } }
    shown = { n: ++n, touches, lamps: lit.map(l => [l.at[0], l.at[1], l.at[2] * 2.6, l.glow]),
      about: [...people, ...coaches].map(o => ({ who: o.who, x: o.x, y: o.y, dx: o.dx, dy: o.dy, size: o.size, dye: o.dye, pose: o.stand ? 0 : (Math.floor(o.ph * 8) % 8 + 8) % 8 })).sort((a, b) => b.y - a.y),
      leaves: leaves.map(l => { const z = Math.max(.16, l.z - l.t * .95); return { x: l.x + (z > .2 ? Math.sin(l.t * 2.6) * .35 : 0), y: l.y, z, c: l.c, flat: .03 + .05 * Math.abs(Math.sin(l.t * 4)) }; }) };
  }
  step(1 / FPS);
  return {
    go(dt) { owed = Math.min(.5, owed + dt); if (owed >= 1 / FPS - .002) { owed = Math.max(0, owed - 1 / FPS); step(1 / FPS); } return shown; },
    // a carriage was heard coming from behind: there it is
    pass() { const c = coach(true, 5.6); if (clear(c)) coaches.push(c); },
    keep(b) { beat = b; },
    get people() { return people; }, get coaches() { return coaches; },
  };
}
