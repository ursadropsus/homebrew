// SHOP (docs/career.md): the place you are in becomes a shop. The page fades as with HIDE ALL and the modules this place sells
// stand in the picture, each on a spot of its own, with a sign beside it: name, price in points, maker, what it does.
// Buying is main.js's (buy); this only shows, and says what happened.
import { SCENES } from '../../scenes/scenes.js';
import { SHOPS, PRICES, soldAt, priceOf, missing } from './career.js';
import { KINDS } from '../../devices/creature.js';
import { FACES } from '../../devices/faces.js';

// Where things stand, read off each scene in a 16:9 window: [x, y of the spot they stand on (0..1 of the window), size].
// Turned into the picture's own coordinates (picture()), so they stay put in any window. The cheapest gets the first spot.
// light: how the place lights what stands in it (a CSS filter).
const PLACES = {
  campfire: { light: 'brightness(.82) sepia(.28) saturate(1.15)', glow: '255, 170, 90',
    spots: [[.36, .9, 1], [.8, .93, 1], [.21, .97, 1.05], [.49, .99, 1.1], [.92, .86, .9], [.09, .89, .95], [.67, .99, 1.15]] },
  balcony: { light: 'brightness(.86) sepia(.15)', glow: '255, 190, 120',
    spots: [[.44, .835, .8], [.54, .835, .8], [.2, .835, .8], [.63, .835, .8], [.84, .765, .75], [.95, .835, .8], [.765, .845, .8]] },
  beach: { light: 'brightness(.9) sepia(.2) saturate(1.1)', glow: '255, 150, 100',
    spots: [[.36, .9, 1], [.52, .96, 1.1], [.84, .95, 1.05], [.1, .93, 1.1]] },
  orbit: { light: 'brightness(.88) saturate(.95)', glow: '200, 220, 255',
    spots: [[.1, .81, .85], [.24, .815, .85], [.4, .82, .85], [.16, .74, .7], [.38, .745, .7], [.8, .745, .7], [.68, .82, .85], [.88, .815, .85]] },
  foundry: { light: 'brightness(.78) sepia(.3)', glow: '255, 120, 50',
    spots: [[.2, .86, 1], [.42, .81, .9], [.63, .83, .95], [.83, .88, 1.05]] },
  coast: { light: 'brightness(.88) saturate(1.1) hue-rotate(-8deg)', glow: '255, 90, 180',
    spots: [[.08, .86, .9], [.22, .95, 1.05], [.89, .87, .95], [.76, .94, 1.05], [.27, .8, .8], [.95, .96, 1], [.8, .79, .8]] },
};
const TALL = 0.105;      // height of a size-1 module, share of the window's height
const MODULE = 0.3, SIGN = 0.85, TURN = 0.4;      // a module's height in metres; a sign's size against its natural size there; how far signs are turned (radians)

// the CSS matrix that lays an element of w × h px onto four points on the window (top left, top right, bottom right, bottom left)
function matrix(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  return `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`;
}
// a place's camera, as Blender had it
const CAMERAS = {};
async function camera(id) {
  if (!CAMERAS[id]) {
    let p = {};
    try { p = await (await fetch(new URL(`../../scenes/${id}/place.json`, import.meta.url))).json(); } catch {}
    CAMERAS[id] = { height: 1.5, pitch: 0, lens: 26, ...p.camera, A: p.size ? p.size[0] / p.size[1] : 2048 / 1296 };
  }
  return CAMERAS[id];
}

// where the picture lies in the window: the same sums as frameOf() in scenes/stage-worker.js (change them together)
function frame(w, h, A = 2048 / 1296) {
  const tall = 0.89; let cw = 0.975, ch = cw * A * h / w;
  if (ch > tall) { cw *= tall / ch; ch = tall; }
  const x = Math.min(1 - cw - 0.0125, Math.max(0.0125, (1 - cw) * 0.5 + (0.975 - cw) * 0.24));
  return { cw, ch, x, y: tall - ch + 0.01 };
}
const REF = frame(16, 9);
const picture = ([sx, sy]) => [REF.x + sx * REF.cw, REF.y + sy * REF.ch];
const onWindow = ([u, v], F) => [(u - F.x) / F.cw, (v - F.y) / F.ch];

const placeName = id => SCENES.find(s => s.id === id)?.name ?? id;
const chips = (price, short = {}) => Object.entries(price).map(([k, v]) => `<i style="--c:${KINDS[k].color}" class="${short[k] ? 'short' : ''}">${v}<em>${KINDS[k].label}</em></i>`).join('');

// el: the shop's element; place(): the scene id; till: the points; owned(): what this career has; buy(type) → { ok, text, more }
// shown(on): the page hides or comes back
export function createShop({ el, place, till, owned, buy, shown, makers }) {
  let open = false, here = null, hint = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  el.innerHTML = `<header class="sign"><small>for sale at</small><h2></h2><p></p></header><div class="goods"></div>
    <div class="purse"></div><p class="news" aria-live="polite"></p>
    <button class="key leave" title="back to the rack (esc)"><span>leave</span></button>`;
  const goods = el.querySelector('.goods'), news = el.querySelector('.news');
  el.querySelector('.leave').addEventListener('click', () => close());
  addEventListener('keydown', e => { if (open && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  addEventListener('resize', () => open && lay());

  const forSale = id => (SHOPS[id] ?? []).flatMap(m => makers()[m]?.devices ?? []).filter(t => PRICES[t] && FACES[t])
    .sort((a, b) => worth(PRICES[a]) - worth(PRICES[b]));
  const worth = p => Object.values(p).reduce((a, b) => a + b, 0);

  let cam = null;
  async function build() {
    here = place(); cam = await camera(here);
    const P = PLACES[here], list = forSale(here);
    el.querySelector('.sign h2').textContent = placeName(here);
    el.querySelector('.sign p').textContent = (SHOPS[here] ?? []).map(m => makers()[m]?.name).filter(Boolean).join(' · ');
    el.style.setProperty('--lit', P?.light ?? 'none');
    el.style.setProperty('--glow', P?.glow ?? '255, 255, 255');
    goods.innerHTML = '';
    list.forEach((type, i) => {
      const face = FACES[type], at = soldAt(type), spot = P?.spots[i] ?? [0.1 + i * 0.12, 0.9, 1];
      const g = document.createElement('div');
      g.className = 'good'; g.dataset.type = type; g.style.setProperty('--i', i);
      g.innerHTML = `<button class="thing" aria-label="${face.model}: buy"><span class="shadow"></span><img src="${new URL(`../../devices/bodies/${type}/thumb.webp`, import.meta.url).href}" alt="" draggable="false"></button>
        <div class="tag"><p class="top"><b>${face.model}</b><span class="price"></span></p><small class="maker">${at?.name ?? ''}</small>
          <span class="line">${face.blurb ?? ''}</span><span class="state"></span></div>`;
      g.spot = { at: picture(spot), size: spot[2] };
      const thing = g.querySelector('.thing');
      thing.addEventListener('click', () => pay(type, g));
      for (const t of [thing, g.querySelector('.tag')]) {
        t.addEventListener('pointerenter', () => near(g, true));
        t.addEventListener('pointerleave', () => near(g, false));
      }
      g.querySelector('.tag').addEventListener('click', () => pay(type, g));
      thing.addEventListener('focus', () => near(g, true));
      thing.addEventListener('blur', () => near(g, false));
      goods.append(g);
    });
    shape = ''; mark();
  }
  // put each thing on its spot, and its tag beside it (towards the middle of the window)
  // Each tag is a sign standing upright in the place, just above its module and turned a little towards the middle, drawn
  // with the scene's own camera (place.json), so it recedes like the room does. How far away it stands follows from how big
  // the module looks (a module is about MODULE m tall). Signs are put up cheapest first; one that would cover a sign already
  // up (or a thing) stands higher.
  function lay() {
    if (!cam) return;
    const W = innerWidth, H = innerHeight, F = frame(W, H, cam.A), wide = 36 / cam.lens, c = Math.cos(cam.pitch), s = Math.sin(cam.pitch);
    const focal = W / F.cw / wide;
    const seen = ([x, y, z]) => { const dz = z - cam.height, ahead = y * c + dz * s, up = dz * c - y * s;
      return [(0.5 + x / ahead / wide - F.x) / F.cw * W, (0.5 - up / ahead / wide * cam.A - F.y) / F.ch * H]; };
    const at = (X, Y, a) => { const u = F.x + X / W * F.cw, v = F.y + Y / H * F.ch, r = (u - 0.5) * wide, q = (0.5 - v) * wide / cam.A;
      return [r * a, a * (c - q * s), cam.height + a * (s + q * c)]; };
    const list = [...goods.children], taken = [];
    for (const g of list) {
      const [u, y] = onWindow(g.spot.at, F), x = Math.min(0.94, Math.max(0.06, u)), h = Math.round(H * TALL * g.spot.size);
      Object.assign(g.style, { left: `${x * 100}%`, top: `${y * 100}%` });
      g.style.setProperty('--h', h + 'px');
      g.classList.toggle('left', x >= 0.5);
    }
    for (const g of list) { const r = g.querySelector('.thing img').getBoundingClientRect(); taken.push([r.left, r.top, r.right, r.bottom]); }
    for (const g of list) {
      const tag = g.querySelector('.tag'), h = parseFloat(g.style.getPropertyValue('--h'));
      const X = parseFloat(g.style.left) / 100 * W, Y = parseFloat(g.style.top) / 100 * H, left = X < W / 2;
      const a = MODULE * focal / h, P = at(X, Y, a), k = a / focal * SIGN, turn = (left ? 1 : -1) * TURN;
      const R = [Math.cos(turn) * k, Math.sin(turn) * k, 0];
      // the sign at a height above its module: drawn at the size it has now, so it grows upwards when it says more
      g.sign = lift => {
        const w = tag.offsetWidth, ht = tag.offsetHeight, start = left ? -0.18 * w : -0.82 * w;
        const corner = (px, py) => seen([P[0] + R[0] * (start + px), P[1] + R[1] * (start + px), P[2] + MODULE * 1.1 + lift + (ht - py) * k]);
        const quad = [corner(0, 0), corner(w, 0), corner(w, ht), corner(0, ht)];
        tag.style.transform = matrix(w, ht, quad);
        return quad;
      };
      let lift = 0, box;
      for (let n = 0; n < 16; n++) {
        const quad = g.sign(lift), xs = quad.map(q => q[0]), ys = quad.map(q => q[1]);
        box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        if (!taken.some(t => box[0] < t[2] + 4 && box[2] > t[0] - 4 && box[1] < t[3] + 4 && box[3] > t[1] - 4)) break;
        lift += tag.offsetHeight * k * 0.34;
      }
      g.lift = lift;
      taken.push(box);
    }
  }
  // the mouse near a thing or its sign: it says more (and the sign grows where it stands)
  function near(g, on) {
    if (g.classList.contains('near') === on) return;
    g.classList.toggle('near', on);
    g.sign?.(g.lift);
  }
  // prices, what's missing, what's owned: called every second while open
  let shape = '';
  function mark() {
    if (!open) return;
    const mine = new Set(owned());
    el.querySelector('.purse').innerHTML = Object.entries(KINDS).map(([k, { label, color }]) => `<span style="--c:${color}"><i></i><b>${Math.floor(till.wallet[k])}</b><em>${label}</em></span>`).join('');
    for (const g of goods.children) {
      const type = g.dataset.type, price = priceOf(type), gap = missing(till.wallet, price), have = mine.has(type);
      g.classList.toggle('owned', have);
      g.classList.toggle('afford', !have && !Object.keys(gap).length);
      g.querySelector('.price').innerHTML = have ? '' : chips(price, gap);
      const mins = Math.max(0, ...Object.entries(gap).map(([k, v]) => v / Math.max(0.01, till.rate[k])));
      g.querySelector('.state').textContent = have ? 'yours' : !Object.keys(gap).length ? 'click to buy'
        : Object.keys(gap).map(k => `${gap[k]} more ${KINDS[k].label}`).join(', ') + (mins < 60 ? ` · about ${Math.max(1, Math.round(mins))} min` : ' · feed your creatures');
    }
    // tags change size when what they say changes: put them up again then
    const now = [...goods.children].map(g => g.className.replace(' near', '') + g.querySelector('.price').textContent).join();
    if (now !== shape) { shape = now; lay(); }
  }
  function pay(type, g) {
    if (g.classList.contains('owned')) { tell(`${FACES[type].model} is already yours`); return; }
    const r = buy(type);
    tell(r.text, r.more);
    if (!r.ok) { g.classList.remove('nope'); void g.offsetWidth; g.classList.add('nope'); return; }
    g.classList.add('stamped');
    mark();
  }
  // a line under the sign: long enough to read, gone by itself
  function tell(text, more) {
    news.innerHTML = `<b>${text}</b>${more ? `<span>${more}</span>` : ''}`;
    news.classList.remove('on'); void news.offsetWidth; news.classList.add('on');
    clearTimeout(hint); hint = setTimeout(() => news.classList.remove('on'), more ? 6500 : 4000);
  }
  let ticking = null;
  async function show(focus) {
    if (!PLACES[place()]) return false;
    open = true;
    shown(false);
    el.hidden = false;      // before build: lay() measures the tags
    await build();
    el.classList.toggle('calm', calm.matches);
    requestAnimationFrame(() => el.classList.add('open'));
    ticking = setInterval(mark, 1000);
    const g = focus && goods.querySelector(`.good[data-type="${focus}"]`);
    (g?.querySelector('.thing') ?? el.querySelector('.leave')).focus({ preventScroll: true });
    if (g) { near(g, true); setTimeout(() => near(g, false), 2400); }
    return true;
  }
  function close() {
    if (!open) return;
    open = false; clearInterval(ticking);
    el.classList.remove('open');
    news.classList.remove('on');
    setTimeout(() => { if (!open) el.hidden = true; }, 450);
    shown(true);
  }
  return { show, close, get open() { return open; }, has: id => !!PLACES[id] && !!SHOPS[id], tell };
}
