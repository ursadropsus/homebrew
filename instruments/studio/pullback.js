// THE PULL-BACK: HIDE ALL in a place that has room for the rack (`stand` in scenes/scenes.js). The rack doesn't fade: the camera
// moves away from it, until it stands in the place, still playing, cables and all. Coming back is the same way in.
// The real page is what gets small, nothing is copied: the rack and the cables' drawing get the same transform, and cables.js
// takes it off again when it measures sockets (`cam`). Depth comes from scenes: what is close to the camera slides past
// it (`dolly`, 1 = at the rack, 0 = the whole place in view), and the rack follows the mouse as the ground it stands on does.
// A tall rack unfolds on the way: it is cut into bays that end up side by side (`plan`), so it stays large and leaves the sky free.
// A demo with a camera of its own (cinema.js) uses the same machine: `direct(fn)`, fn(now) → { t: how far out, lens: [middle x, y, size]: the part of the
// window that is seen, scroll: how far down the rack }. The lens works on rack, cables and place alike.
import { framed, askew, zoomed, glance } from '../../scenes/project.js';
import { slower, raf, wakeAll } from '../../kit/frames.js';
import { fit } from './fit.js';

const OUT = 3.6, BACK = 2.2, DIM = 0.28, WAIT = 0.9;      // seconds: the way out, the way back, the lights on the rack going down before it, and how long it waits at most for pictures out of sight
const LEG = 40, SHAPE = 2048 / 1296;           // legs under the rack, in its px · every place's picture is this wide for its height
const TALL = 0.56, WIDE = 0.64;                // no higher and no wider than these shares of the window
const TINY = 0.45;                             // smaller than this, what moves on the modules moves 30 times a second: the camera gets the other frames
const GAP = 70, MOST = 5;                      // between two bays, in the rack's px · how many at most

export function createPullback({ backdrop, wrap, rack, calm }) {
  const body = document.body, make = cls => { const el = document.createElement('div'); el.className = `standing ${cls}`; el.setAttribute('aria-hidden', 'true'); el.hidden = true; return el; };
  const under = make('under'), front = make('front');
  wrap.before(under); body.append(front);
  let dir = null, shade = {}, lens = [.5, .5, 1], from = null, back = 1, laid = -1;      // back: how far the lens is on its way home, from = what it was
  const HOME = [.5, .5, 1], RISE = 1.4;
  let on = false, going = 0, t = 0, cam = null, scroll = 0, last = 0, busy = false, timer = 0;
  const mouse = [0, 0], goal = [0, 0], tip = [0, 0, 0], tipGoal = [0, 0, 0]; let r = 0, shot = 1;      // tip: a tilted GAMEPAD (scenes/project.js); r = how askew the picture stands, shot = how far in that is
  addEventListener('pointermove', e => { goal[0] = e.clientX / innerWidth * 2 - 1; goal[1] = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  let tall = TALL, spot = null;                             // the scene's `stand` it stands on now
  let follow = null;                           // draws the cables where the rack is now (cables.js)
  let plans = 0, bays = null;                             // { cuts: where each bay starts (px down the rack), h: how high they all are, far: their size out there, parts, sig }
  const devs_ = rack.getElementsByClassName('dev'), all = () => [...rack.querySelectorAll(':scope > :is(.dev, .junk)')], sigOf = () => rack.style.height + '|' + devs_.length + '|' + innerWidth + 'x' + innerHeight;
  // how many bays make it largest, and where to cut: at the top of a module, where the fewest others hang over the cut
  function plan() {
    fold();
    const s = spot, W = innerWidth, H = innerHeight, f = framed([W, H], SHAPE), w = rack.offsetWidth, devs = [...rack.querySelectorAll(':scope > .dev')].map(el => [el.offsetTop, el.offsetTop + el.offsetHeight]).sort((a, b) => a[0] - b[0]);
    const end = Math.max(0, ...devs.map(d => d[1]));
    let best = null;
    for (let n = 1; n <= MOST; n++) {
      const cuts = [0];
      for (let i = 1; i < n; i++) {
        const goal = end / n * i, tops = devs.map(d => d[0]).filter(y => y > cuts.at(-1) + 200), cost = y => Math.abs(y - goal) + 1.5 * Math.max(0, ...devs.filter(d => d[0] < y).map(d => d[1] - y));
        if (tops.length) cuts.push(tops.reduce((a, y) => cost(y) < cost(a) ? y : a));
      }
      if (cuts.length < n) break;
      const h = n === 1 ? rack.offsetHeight : Math.max(...cuts.map((c, i) => Math.max(...devs.filter(d => d[0] >= c && d[0] < (cuts[i + 1] ?? Infinity)).map(d => d[1])) - c)) + 60;
      const far = Math.min(s.wide / f.cw * W / w, Math.min(WIDE, s.room[1] - s.room[0]) * W / (n * (w + GAP) - GAP), tall * H / (h + LEG));
      if (!best || far > best.far * 1.06) best = { cuts, h, far };
    }
    bays = best; plans++;
    const n = bays.cuts.length, step = w + GAP, bayOf = y => bays.cuts.findLastIndex(c => y >= c);
    // the steel behind the modules, a piece per bay; before they part they look like the one rack
    const frames = bays.cuts.map(c => { const el = document.createElement('div'); el.className = 'bay'; el.style.cssText = `top:${c}px;height:${bays.h}px`; el.innerHTML = `<i style="top:${-c}px;height:${c + bays.h}px;clip-path:inset(${c}px 0 0)"></i><b></b>`; return el; });
    rack.prepend(...frames); bays.heads = frames.map(f => f.lastChild);
    const way = i => [(i - (n - 1) / 2) * step, -bays.cuts[i]];
    bays.parts = [...frames.map((el, i) => [el, ...way(i)]), ...all().map(el => [el, ...way(Math.max(0, bayOf(el.offsetTop)))])];
    bays.sig = sigOf(); bays.shift = new Map(bays.parts.map(([el, dx, dy]) => [el, [dx, dy]])); laid = -1;
    const each = html => bays.cuts.map((_, i) => `<div style="left:${way(i)[0]}px">${html}</div>`).join('');
    under.innerHTML = each('<i class="shadow"></i><i class="leg"></i><i class="leg r"></i>');
    front.innerHTML = each('<i class="sand"></i><i class="sand r"></i>');
  }
  function fold() {
    for (const [el] of bays?.parts ?? []) if (el.className === 'bay') el.remove(); else el.style.translate = '';
    bays = null;
  }
  const cables = () => document.querySelector('svg.cables');

  let cut = false, stood = null, was = null, due = false;      // was: what the last drawing showed; due: the next one is waiting for the modules
  // how far, in px, the picture has moved since it was drawn
  const drift = () => { const z = lens[2], W = innerWidth, H = innerHeight; return t !== was.t || scroll !== was.scroll ? Infinity : (Math.abs(lens[0] - was.lens[0]) * W + Math.abs(lens[1] - was.lens[1]) * H + Math.abs(z - was.lens[2]) * W / 2 + (Math.abs(mouse[0] - was.mouse[0]) * W + Math.abs(mouse[1] - was.mouse[1]) * H) * .012 + Math.abs(r - was.r) * W * .5 + Math.abs(shot - was.shot) * W * .5) / z; };
  function lay() {
    const s = spot;
    if (!s) return;
    const page = document.scrollingElement;
    if (page.scrollTop || page.scrollLeft) page.scrollTo(0, 0);      // something asked to be scrolled into view
    if (bays?.sig !== sigOf()) plan();         // also when a demo ends meanwhile, or the window changes
    const W = innerWidth, H = innerHeight, f = framed([W, H], SHAPE), left = wrap.offsetLeft + rack.offsetLeft, top = wrap.offsetTop + rack.offsetTop, w = rack.offsetWidth, { h, far } = bays;
    // moving away at an even pace makes things small quickly at first: size = 1 / distance. Everything else follows from the size
    const e = t * t * t * (t * (6 * t - 15) + 10), K = fit.k, k = 1 / (1 / K + (1 / far - 1 / K) * e), near = far < K ? (k - far) / (K - far) : 1 - e;      // K: the size it has on the page
    const half = far * (bays.cuts.length * (w + GAP) - GAP) / 2 / W, mid = Math.max(s.room[0] + half, Math.min(s.room[1] - half, (s.at[0] - f.x) / f.cw));
    const x = (1 - K) * wrap.offsetLeft * near + ((mid - mouse[0] * s.depth * .012 / f.cw) * W - far * (left + w / 2)) * (1 - near);
    const low = s.at[1] + Math.min(2, bays.cuts.length - 1) * (s.step ?? 0);                  // several stand a little closer
    const y = (1 - K) * wrap.offsetTop * near + ((low - f.y - mouse[1] * s.depth * .004) / f.ch * H - far * (top - scroll + h + LEG)) * (1 - near);
    { const low_ = (low - f.y) / f.ch; stood = [mid - half, low_ - far * (h + LEG) / H, mid + half, low_]; }
    const out = 1 - Math.max(0, near), z = lens[2] * (1 + (shot - 1) * out), askew_ = r * out, turn = askew_ ? `translate(${W / 2}px, ${H / 2}px) rotate(${askew_}rad) translate(${-W / 2}px, ${-H / 2}px) ` : '';      // at the rack only the place tips; out there all of it, half as far, or the rack would leave the window
    cam = { x: (x - (lens[0] - z / 2) * W) / z, y: (y - (lens[1] - z / 2) * H) / z, k: k / z, r: askew_ };
    rack.style.transformOrigin = `${-left}px ${-top}px`;             // the window's corner
    rack.style.transform = `${turn}translate(${cam.x}px, ${cam.y}px) scale(${cam.k}) translate(0, ${-scroll}px)`;
    if (near !== laid) bays.heads.forEach((b, i) => { b.style.opacity = i ? Math.min(1, (1 - near) * 4) : 1; });      // the other bays get their bar on top as they part
    if (near !== laid) for (const [el, dx, dy] of bays.parts) el.style.translate = `${dx * (1 - near)}px ${dy * (1 - near)}px`;
    const svg = cables();
    if (svg) svg.style.transform = `${turn}translate(${cam.x}px, ${cam.y}px) scale(${cam.k})`;
    const cords = document.querySelector('.cords');                  // drawn at the right size, not scaled
    if (cords && !(turn === '' && !cords.style.rotate)) cords.style.rotate = askew_ ? askew_ + 'rad' : '';
    for (const el of [under, front]) {
      el.style.width = w + 'px';
      el.style.transform = `${turn}translate(${cam.x + cam.k * left}px, ${cam.y + cam.k * (top - scroll + h)}px) scale(${cam.k})`;
      el.style.opacity = Math.max(0, 1 - near * 2.5);
    }
    laid = near; was = { t, scroll, lens: [...lens], mouse: [...mouse], r, shot };
    slower(cam.k < TINY ? 33 : 0);
    if (busy) for (const el of [rack, svg, cords]) el?.style.setProperty('--away', (1 - near).toFixed(2));
    backdrop.dolly(near, true); backdrop.led([r, shot]); backdrop.lens(lens, cut); cut = false;
    follow?.();
  }
  function clear() {
    clearTimeout(timer);
    if (!body.classList.contains('staged')) { body.classList.remove('pulling'); return; }
    t = 0; cam = null; busy = false; lens = HOME; body.classList.toggle('pulling', !body.classList.contains('viewing')); back = 1; laid = -1; slower(0); backdrop.led(null); backdrop.lens(HOME, true); document.querySelector('.cords')?.style.removeProperty('rotate');
    rack.style.transform = rack.style.transformOrigin = '';
    fold();
    if (cables()) cables().style.transform = '';
    under.hidden = front.hidden = true;
    body.classList.remove('staged', 'moving', 'relit', 'roaming', 'cutting');
    wrap.scrollTop = scroll;
    backdrop.dolly(1);
    timer = setTimeout(() => body.classList.remove('pulling'), 180);      // the light has to hear where everything is now, then it comes up again
  }
  // where it is to stand, and in what light
  function settle() {
    spot = backdrop.scene.stand; tall = dir ? .61 : TALL; fold();
    for (const el of [under, front]) for (const [k, v] of Object.entries(spot.look)) el.style.setProperty('--' + k, v);
    light();
  }
  // how dark it gets on the way (--away): `shade` is what a camera wants instead, whose light on the rack comes on out there. Set once, so nothing jumps on the way out or back
  function light() {
    body.classList.toggle('edged', !dir); rack.style.setProperty('--edge', spot.look.edge);      // without its light at least a bright edge
    const { dark, sepia } = spot.look, s = dir ? { rack: dark * .8, cables: .14, sepia: sepia * .6, ...shade } : { rack: dark, cables: dark, sepia };
    for (const [el, d, c] of [[rack, s.rack, s.sepia], [cables(), s.cables, dir ? 0 : sepia], [document.querySelector('.cords'), s.cables, dir ? 0 : sepia]]) { el?.style.setProperty('--dark', d); el?.style.setProperty('--sepia', c); }
  }
  // there: drawn anew at the size it has now (a rack that is only scaled down looks grainy), then the light comes on
  function there() {
    busy = false; body.classList.remove('moving'); if (!dir) return;
    body.classList.add('cutting', 'relit'); let n = 3; const next = () => { if (--n) requestAnimationFrame(next); else body.classList.remove('cutting'); }; requestAnimationFrame(next);
  }
  // what is out of sight is there before the camera moves: its pictures unpacked, its screens and knobs drawn
  const ready = () => { wakeAll(); return Promise.all([...rack.querySelectorAll('img')].map(img => { img.decoding = 'sync'; return img.complete && img.naturalWidth ? img.decode().catch(() => {}) : null; })); };
  function begin() {
    if (body.classList.contains('staged')) return;
    settle();
    scroll = wrap.scrollTop;                   // out of its frame the rack isn't scrolled: lay() keeps it where it was
    body.classList.add('staged'); body.classList.remove('relit'); for (const el of [rack, cables(), document.querySelector('.cords')]) el?.style.setProperty('--away', 0);
    under.hidden = front.hidden = false;
  }
  function frame(now) {
    if (!cam && !busy) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    for (const i of [0, 1]) mouse[i] += (glance(goal[i], tipGoal[i] * (i ? -1 : 1)) - mouse[i]) * (1 - Math.exp(-dt * 2.5));      // as the place does (stage-worker.js)
    tip.forEach((v, i) => { tip[i] += (tipGoal[i] - v) * (1 - Math.exp(-dt * (i === 2 ? 14 : 5))); if (Math.abs(tip[i]) < .002 && !tipGoal[i]) tip[i] = 0; }); r = calm.matches ? 0 : askew(tip, now) * .5; shot = calm.matches ? 1 : zoomed(r, tip, innerWidth / innerHeight);
    if (!on && back < 1) {                     // out of a shot: the lens opens and the rack is where it can be scrolled to
      back = Math.min(1, back + dt / RISE); const e = back * back * (3 - 2 * back); lens = from.lens.map((v, i) => v + (HOME[i] - v) * e); scroll = from.scroll + (from.to - from.scroll) * e;
    }
    if (busy) {
      t = Math.max(0, Math.min(1, t + (on ? dt / OUT : -dt / BACK)));
      if (!on && t === 0 && back === 1) { clear(); return; }
      if (on && t === 1) { lay(); there(); return; }
    }
    const s = on && !busy && dir?.(now);
    if (s) { ({ t, lens, scroll } = s); cut ||= !!s.cut; }
    // Moving the rack makes the browser sort all its layers again, however little it moves. Far away the camera drifts by a tenth of a pixel
    // per frame: then it goes along with what moves on the modules (kit/frames.js), and the frames between cost next to nothing
    if (cam?.k < TINY && !busy && !cut && back === 1 && was && drift() < .5) { if (!due) { due = true; raf(() => { due = false; if (cam) lay(); }); } return; }
    lay();
  }
  const run = () => { const idle = !cam && !busy; busy = true; body.classList.add('moving'); last = performance.now(); if (idle) requestAnimationFrame(frame); };

  return {
    follow(fn) { follow = fn; },
    tip(v) { if (!calm.matches) v.forEach((q, i) => { tipGoal[i] = q; }); },      // a GAMEPAD is tilted: [right, forward, shake]
    get on() { return on; },
    direct(fn, look = {}) { dir = fn; shade = look; if (fn && spot && body.classList.contains('staged')) light(); if (on && !fn) { t = Math.max(t, .001); lens = HOME; run(); } },
    // for the light on a rack that is filmed: how far it reaches, and where a module stands now, in the rack's own px
    get span() { if (!cam || !bays) return null; const far = 1 - Math.max(0, laid), xs = bays.parts.map(p => p[1] * far); const x = Math.min(0, ...xs), end = Math.max(0, ...xs); return { x, w: rack.offsetWidth + end - x, h: far > .5 ? bays.h : rack.offsetHeight }; },
    get stands() { return stood; },            // where the rack stands out there: left, top, right, bottom, shares of the window
    shift(el) { const s = cam && bays?.shift?.get(el), far = 1 - Math.max(0, laid); return s ? [s[0] * far, s[1] * far] : [0, 0]; },
    get cam() { return cam; },
    // while this key stays the same, nothing has moved on the rack itself; scroll = how far down it the camera is
    get still() { return cam && bays ? { key: `${plans} ${laid.toFixed(3)}`, scroll } : null; },
    // out to the place, if it has room for the rack
    out() {
      if (on || !backdrop.scene.stand) return;
      on = true; clearTimeout(timer);
      body.classList.add('pulling');
      if (calm.matches) { begin(); t = 1; run(); return; }
      if (cam) { begin(); run(); return; }
      const mine = ++going, go = () => { if (mine !== going || !on || cam) return; going++; begin(); run(); };
      timer = setTimeout(go, WAIT * 1000); Promise.all([ready(), new Promise(r => setTimeout(r, DIM * 1000))]).then(go);
    },
    back() {
      if (!on) { if (body.classList.contains('staged')) clear(); return; }
      on = false; clearTimeout(timer); body.classList.remove('relit');
      if (cam && dir) { from = { lens, scroll, to: Math.max(0, Math.min(scroll, rack.offsetHeight - (innerHeight - wrap.offsetTop) / fit.k)) }; back = 0; }
      if (!cam || calm.matches) clear(); else run();
    },
    // another place while everything is hidden: the rack is there, or it isn't
    moved(viewing) {
      if (!viewing) return;
      clearTimeout(timer);
      if (backdrop.scene.stand && on && cam) {                      // from place to place: it fades with the old one and is there when the new one is
        if (spot === backdrop.scene.stand) { body.classList.add('pulling'); return; }
        body.classList.remove('pulling');
        timer = setTimeout(() => { settle(); t = 1; busy = true; last = performance.now(); body.classList.add('pulling'); }, 950);
      } else if (backdrop.scene.stand && !on) { clear(); clearTimeout(timer); on = true; begin(); t = 1; run(); requestAnimationFrame(() => body.classList.add('pulling')); }
      else if (!backdrop.scene.stand && on) { on = false; busy = false; body.classList.remove('pulling'); timer = setTimeout(clear, 950); }
    },
    to(v) { t = v; lay(); },                   // for looking at one moment of it (console)
  };
}
