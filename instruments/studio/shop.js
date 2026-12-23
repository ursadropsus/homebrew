// SHOP (docs/career.md): the place you are in becomes a shop. The page fades as with HIDE ALL and the modules this place sells
// stand in the picture, each on a spot of its own, with a sign beside it: name, price in points, maker, what it does.
// Buying is main.js's (buy); this only shows, and says what happened.
import { SCENES } from '../../scenes/scenes.js';
import { SHOPS, PRICES, TRY, soldAt, priceOf, missing } from './career.js';
import { KINDS, known } from '../../devices/creature.js';
import { FACES, getReady } from '../../devices/faces.js';

// Where things stand is the scene's: `make.py -- --only shop` renders stands into it (shop.webp, see blend.py) and writes
// shop.json: the camera, and for every stand where its top is in the picture and how high a module looks there. The cheapest
// module gets the first stand. light: how the place lights the modules (a CSS filter); glow: the colour of a lit sign; shade: how dark it is behind a sign; sign: signs smaller (crowded places).
const PLACES = {
  campfire: { shade: .3, light: 'brightness(.82) sepia(.28) saturate(1.15)', glow: '255, 170, 90' },
  balcony: { sign: .8, shade: .75, light: 'brightness(.86) sepia(.15)', glow: '255, 190, 120' },
  beach: { shade: .35, light: 'brightness(.9) sepia(.2) saturate(1.1)', glow: '255, 150, 100' },
  orbit: { sign: .78, shade: .4, light: 'brightness(.88) saturate(.95)', glow: '200, 220, 255' },
  foundry: { shade: .3, light: 'brightness(.78) sepia(.3)', glow: '255, 120, 50' },
  coast: { shade: .45, light: 'brightness(.88) saturate(1.1) hue-rotate(-8deg)', glow: '255, 90, 180' },
};
const WIDEST = 1.9;      // a module's picture is at most this many times as wide as high (shop.css: max-width), so wide ones are drawn lower
const MODULE = 0.3, SIGN = 0.85, TURN = 0.4;      // a module's height in metres; a sign's size against its natural size there; how far signs are turned (radians)

// the CSS matrix that lays an element of w × h px onto four points on the window (top left, top right, bottom right, bottom left)
function matrix(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  return `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`;
}
// a place's stands and camera, as Blender had them
const STANDS = {};
async function stands(id) {
  if (!STANDS[id]) {
    let p = { spots: [] };
    try { p = await (await fetch(new URL(`../../scenes/${id}/shop.json`, import.meta.url))).json(); } catch {}
    STANDS[id] = { ...p, camera: { height: 1.5, pitch: 0, lens: 26, ...p.camera, A: 2048 / 1296 } };
  }
  return STANDS[id];
}

// where the picture lies in the window: the same sums as framed() in scenes/project.js (change them together)
function frame(w, h, A = 2048 / 1296) {
  const tall = 0.89; let cw = 0.975, ch = cw * A * h / w;
  if (ch > tall) { cw *= tall / ch; ch = tall; }
  const x = Math.min(1 - cw - 0.0125, Math.max(0.0125, (1 - cw) * 0.5 + (0.975 - cw) * 0.24));
  return { cw, ch, x, y: tall - ch + 0.01 };
}
const onWindow = ([u, v], F) => [(u - F.x) / F.cw, (v - F.y) / F.ch];

const placeName = id => SCENES.find(s => s.id === id)?.name ?? id;
const chips = (price, short = {}) => Object.entries(price).map(([k, v]) => `<i style="--c:${KINDS[k].color}" data-kind="${k}" class="${short[k] ? 'short' : ''}">${v}<em>${KINDS[k].label}</em></i>`).join('');

// el: the shop's element; place(): the scene id; till: the points; owned(): what this career has; buy(type) → { ok, text, more }
// shown(on): the page hides or comes back
// land(type): puts a bought module on the rack and gives its element; clicks: the switch sounds (clicks.js)
// free(type): this one is the first visit's present (nothing to pay)
export function createShop({ el, place, till, owned, buy, shown, makers, land, clicks, free = () => false }) {
  let open = false, here = null, hint = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  el.innerHTML = `<img class="stands" alt="" draggable="false"><header class="sign"><small>for sale at</small><h2></h2><p></p></header><div class="goods"></div>
    <div class="purse"></div><p class="news" aria-live="polite"></p>
    <button class="key leave" title="back to the rack (esc)"><span>leave</span></button>`;
  const goods = el.querySelector('.goods'), news = el.querySelector('.news');
  el.querySelector('.leave').addEventListener('click', () => close());
  addEventListener('keydown', e => { if (open && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  addEventListener('resize', () => open && lay());

  const forSale = id => (SHOPS[id] ?? []).flatMap(m => makers()[m]?.devices ?? []).filter(t => PRICES[t] && FACES[t])
    .sort((a, b) => worth(PRICES[a]) - worth(PRICES[b]));
  const worth = p => Object.values(p).reduce((a, b) => a + b, 0);

  let cam = null, relay = null;
  async function build() {
    here = place(); const S = await stands(here); cam = S.camera;
    const img = el.querySelector('.stands'); img.src = new URL(`../../scenes/${here}/shop.webp`, import.meta.url).href;
    const P = PLACES[here], list = forSale(here);
    el.querySelector('.sign h2').textContent = placeName(here);
    el.querySelector('.sign p').textContent = (SHOPS[here] ?? []).map(m => makers()[m]?.name).filter(Boolean).join(' · ');
    el.style.setProperty('--lit', P?.light ?? 'none');
    el.style.setProperty('--glow', P?.glow ?? '255, 255, 255');
    el.style.setProperty('--shade', P?.shade ?? .35);
    goods.innerHTML = '';
    list.forEach((type, i) => {
      const face = FACES[type], at = soldAt(type), spot = S.spots[i] ?? { at: [0.1 + i * 0.1, 0.8], tall: 0.08 };
      const g = document.createElement('div');
      g.className = 'good'; g.dataset.type = type; g.style.setProperty('--i', i);
      g.innerHTML = `<button class="thing" aria-label="${face.model}: buy"><span class="shadow"></span><img src="${new URL(`../../devices/bodies/${type}/thumb.webp`, import.meta.url).href}" alt="" draggable="false"></button>
        <div class="tag"><p class="top"><b>${face.model}</b><span class="price"></span></p><small class="maker">${at?.name ?? ''}</small>
          <span class="line">${face.blurb ?? ''}</span><span class="state"></span></div>`;
      g.spot = spot;
      g.querySelector('.thing img').addEventListener('load', () => { clearTimeout(relay); relay = setTimeout(lay, 30); });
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
    Object.assign(el.querySelector('.stands').style, { left: `${-F.x / F.cw * W}px`, top: `${-F.y / F.ch * H}px`, width: `${W / F.cw}px`, height: `${H / F.ch}px` });
    const seen = ([x, y, z]) => { const dz = z - cam.height, ahead = y * c + dz * s, up = dz * c - y * s;
      return [(0.5 + x / ahead / wide - F.x) / F.cw * W, (0.5 - up / ahead / wide * cam.A - F.y) / F.ch * H]; };
    const at = (X, Y, a) => { const u = F.x + X / W * F.cw, v = F.y + Y / H * F.ch, r = (u - 0.5) * wide, q = (0.5 - v) * wide / cam.A;
      return [r * a, a * (c - q * s), cam.height + a * (s + q * c)]; };
    const list = [...goods.children], taken = [];
    for (const g of list) {
      const [x, y] = onWindow(g.spot.at, F), h = Math.round(g.spot.tall / F.ch * H);
      Object.assign(g.style, { left: `${x * 100}%`, top: `${y * 100}%` });
      g.style.setProperty('--h', h + 'px');
      g.classList.toggle('left', x >= 0.5);
    }
    for (const g of list) {      // what each module's picture really covers (drawn at the bottom of its box, as wide as it may be)
      const img = g.querySelector('.thing img'), r = img.getBoundingClientRect(), q = img.naturalWidth ? img.naturalWidth / img.naturalHeight : 1;
      const w = Math.min(r.height * WIDEST, r.height * q), hh = w / q, mid = (r.left + r.right) / 2;
      taken.push([mid - w / 2, r.bottom - hh, mid + w / 2, r.bottom]);
    }
    for (const g of list) {
      const tag = g.querySelector('.tag'), h = parseFloat(g.style.getPropertyValue('--h'));
      const X = parseFloat(g.style.left) / 100 * W, Y = parseFloat(g.style.top) / 100 * H, inward = X < W / 2;
      const a = MODULE * focal / h, P = at(X, Y, a), k = a / focal * SIGN * (PLACES[here]?.sign ?? 1);
      // where the module's picture really ends: a wide one is drawn lower than a square one
      const img = g.querySelector('.thing img'), top = MODULE * (img.naturalWidth ? Math.min(1, WIDEST * img.naturalHeight / img.naturalWidth) : 1) + MODULE * 0.08;
      // the sign above its module, reaching towards the middle (or away from it, if that's where there's room), turned the same
      // way; drawn at the size it has now, so it grows upwards when it says more
      g.sign = (lift, left) => {
        const turn = (inward ? 1 : -1) * TURN * (left === inward ? 1 : 0.35), R = [Math.cos(turn) * k, Math.sin(turn) * k, 0];
        const w = tag.offsetWidth, ht = tag.offsetHeight, start = left ? -0.18 * w : -0.82 * w;
        const corner = (px, py) => seen([P[0] + R[0] * (start + px), P[1] + R[1] * (start + px), P[2] + top + lift + (ht - py) * k]);
        const quad = [corner(0, 0), corner(w, 0), corner(w, ht), corner(0, ht)];
        g.classList.toggle('left', !left);
        tag.style.transform = matrix(w, ht, quad);
        return quad;
      };
      const free = quad => {
        const xs = quad.map(q => q[0]), ys = quad.map(q => q[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        return b[0] > 0 && b[2] < W && !taken.some(t => b[0] < t[2] + 4 && b[2] > t[0] - 4 && b[1] < t[3] + 4 && b[3] > t[1] - 4) && b;
      };
      let lift = 0, side = inward, box = null;
      for (let n = 0; n < 24 && !box; n++) {
        for (const s of [inward, !inward]) if (!box && (box = free(g.sign(lift, s)))) side = s;
        if (!box) lift += tag.offsetHeight * k * 0.2;
      }
      if (!box) { const q = g.sign(lift = 0, side = inward), xs = q.map(v => v[0]), ys = q.map(v => v[1]); box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
      g.lift = lift; g.side = side;
      g.sign(lift, side);
      taken.push(box);
    }
  }
  // the mouse near a thing or its sign: it says more (and the sign grows where it stands)
  function near(g, on) {
    if (g.classList.contains('near') === on) return;
    g.classList.toggle('near', on);
    if (on) getReady([g.dataset.type]);      // it may be bought: then it flies onto the rack
    g.sign?.(g.lift, g.side);
  }
  // prices, what's missing, what's owned: called every second while open
  let shape = '';
  function mark() {
    if (!open || paying) return;
    const mine = new Set(owned());
    el.querySelector('.purse').innerHTML = known(till.wallet).map(k => [k, KINDS[k]]).map(([k, { label, color }]) => `<span data-kind="${k}" style="--c:${color}"><i></i><b>${Math.floor(till.wallet[k])}</b><em>${label}</em></span>`).join('');
    for (const g of goods.children) {
      const type = g.dataset.type, gift = !mine.has(type) && free(type), price = priceOf(type), gap = gift ? {} : missing(till.wallet, price), have = mine.has(type);
      g.classList.toggle('owned', have);
      g.classList.toggle('afford', !have && !Object.keys(gap).length);
      g.classList.toggle('free', gift);
      g.querySelector('.price').innerHTML = have ? '' : gift ? '<i class="onhouse">free</i>' : chips(price, gap);
      const mins = Math.max(0, ...Object.entries(gap).map(([k, v]) => v / Math.max(0.01, till.rate[k])));
      g.querySelector('.state').textContent = have ? 'yours' : gift ? 'first visit: on the house' : !Object.keys(gap).length ? 'click to buy'
        : Object.keys(gap).map(k => `${gap[k]} more ${KINDS[k].label}`).join(', ') + (mins < 60 ? ` · about ${Math.max(1, Math.round(mins))} min` : ' · feed your creatures');
    }
    // tags change size when what they say changes: put them up again then
    const now = [...goods.children].map(g => g.className.replace(' near', '') + g.querySelector('.price').textContent).join();
    if (now !== shape) { shape = now; lay(); }
  }
  // Buying (docs/career.md, Spending): the points leave the purse as motes and fly into the sign, which counts down to nothing;
  // YOURS is stamped on it; the shop goes, the module flies from its stand onto the rack, and a card says what it is and what
  // to try first. The purchase itself is done at once (buy): all this only shows it. Every step is motion, and a click hurries it.
  let paying = false;
  async function pay(type, g) {
    if (paying) return;
    if (g.classList.contains('owned')) { tell(`${FACES[type].model} is already yours`); return; }
    const gift = free(type), was = { ...till.wallet }, r = buy(type);
    if (!r.ok) { tell(r.text, r.more); g.classList.remove('nope'); void g.offsetWidth; g.classList.add('nope'); return; }
    paying = true; news.classList.remove('on');
    const quick = calm.matches, hurry = () => { fast = true; for (const a of moving) a.playbackRate = 5; };
    let fast = quick; const moving = new Set();
    el.addEventListener('pointerdown', hurry);
    near(g, true); g.classList.add('paying');
    if (!gift) await motes(priceOf(type), was, g, moving, () => fast);
    g.classList.add('owned', 'stamped'); g.classList.remove('afford', 'paying');
    clicks?.play('stamp', g.querySelector('.tag').getBoundingClientRect().x);
    await rest(fast ? 150 : 1000);
    el.removeEventListener('pointerdown', hurry);
    const from = g.querySelector('.thing img'), box = from.getBoundingClientRect();
    paying = false;
    close();
    const to = land(type);
    if (to) await fly(from, box, to, fast);
    card(type, r.gifts ?? [], r.free && placeName(here));
  }
  const rest = ms => new Promise(ok => setTimeout(ok, ms));
  // the motes: from each pot of the purse into the sign's price, kind after kind; the purse and the price count down as they land
  async function motes(price, was, g, moving, fast) {
    const purse = el.querySelector('.purse'), left = { ...was };
    let n = 0;
    for (const [k, v] of Object.entries(price)) {
      const pot = purse.querySelector(`[data-kind="${k}"]`), chip = g.querySelector(`.price i[data-kind="${k}"]`);
      const count = Math.min(v, 14), each = v / count; let owed = v;
      const a = pot.querySelector('i').getBoundingClientRect(), landed = [];
      for (let i = 0; i < count; i++) {
        const b = chip.getBoundingClientRect(), m = document.createElement('span');
        m.className = 'coin'; m.style.setProperty('--c', KINDS[k].color);
        const x0 = a.x + a.width / 2, y0 = a.y + a.height / 2, dx = b.x + 6 - x0, dy = b.y + b.height / 2 - y0;
        Object.assign(m.style, { left: x0 + 'px', top: y0 + 'px' }); el.append(m);
        const up = -60 - Math.random() * 70, side = (Math.random() - 0.5) * 80;
        const anim = m.animate([{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 0 },
          { transform: `translate(calc(-50% + ${dx * 0.3 + side}px), calc(-50% + ${dy * 0.3 + up}px)) scale(1.2)`, opacity: 1, offset: 0.35 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: 1 }],
          { duration: 760, delay: i * 70, easing: 'cubic-bezier(.45, 0, .4, 1)', fill: 'both' });
        if (fast()) anim.playbackRate = 5;
        moving.add(anim);
        landed.push(anim.finished.then(() => {
          moving.delete(anim); m.remove();
          owed = Math.max(0, Math.round(owed - each)); left[k] = Math.max(0, left[k] - each);
          chip.firstChild.textContent = owed; chip.classList.remove('got'); void chip.offsetWidth; chip.classList.add('got');
          pot.querySelector('b').textContent = Math.floor(left[k] + 1e-6);
          clicks?.play('coin', b.x, 1 + (n++) * 0.035);
        }));
      }
      await Promise.all(landed);
      pot.querySelector('b').textContent = Math.floor(till.wallet[k]);
    }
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
    if (goods.querySelector('.good.free')) setTimeout(() => tell('your first visit: one of these is on the house', 'anything marked FREE · pick the one you want'), 700);
    el.classList.toggle('calm', calm.matches);
    requestAnimationFrame(() => el.classList.add('open'));
    ticking = setInterval(mark, 1000);
    const g = focus && goods.querySelector(`.good[data-type="${focus}"]`);
    (g?.querySelector('.thing') ?? el.querySelector('.leave')).focus({ preventScroll: true });
    if (g) { near(g, true); setTimeout(() => near(g, false), 2400); }
    return true;
  }
  function close() {
    if (!open || paying) return;
    open = false; clearInterval(ticking);
    el.classList.remove('open');
    news.classList.remove('on');
    setTimeout(() => { if (!open) el.hidden = true; }, 450);
    shown(true);
  }
  return { show, close, get open() { return open; }, has: id => !!PLACES[id] && !!SHOPS[id], tell };
}

// the module flies from its stand to where it now stands on the rack (the rack is coming back meanwhile)
function fly(img, box, to, fast) {
  const ghost = img.cloneNode(); ghost.className = 'flying';
  Object.assign(ghost.style, { left: box.x + 'px', top: box.y + 'px', width: box.width + 'px', height: box.height + 'px' });
  document.body.append(ghost);
  to.scrollIntoView({ block: 'nearest' });
  const t = to.getBoundingClientRect(), k = Math.min(t.width / box.width, t.height / box.height);
  const dx = t.x + t.width / 2 - (box.x + box.width / 2), dy = t.y + t.height / 2 - (box.y + box.height / 2);
  to.style.opacity = '0';
  const a = ghost.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .45}px, ${dy * .45 - 120}px) scale(${(1 + k) / 2}) rotate(-4deg)`, offset: .5 },
    { transform: `translate(${dx}px, ${dy}px) scale(${k})`, opacity: 1 }], { duration: fast ? 300 : 1100, easing: 'cubic-bezier(.5, 0, .3, 1)', fill: 'both' });
  return a.finished.then(() => { ghost.remove(); to.style.opacity = ''; to.classList.remove('arriving'); void to.offsetWidth; to.classList.add('arriving'); });
}
// what was bought: its name, what it does, the one thing to try first, and any gift. Stays until clicked, or long enough to read
function card(type, gifts, welcome) {
  const face = FACES[type], c = document.createElement('div');
  c.className = 'boughtcard'; c.setAttribute('role', 'status');
  c.innerHTML = `<span class="stampmark">yours</span><b>${face.model}</b><small>${soldAt(type)?.name ?? ''}</small><p>${face.blurb ?? ''}</p>`
    + (welcome ? `<p class="gift"><em>on the house</em>for your first visit to ${welcome}</p>` : '')
    + (TRY[type] ? `<p class="try"><em>try first</em>${TRY[type]}</p>` : '')
    + gifts.map(g => `<p class="gift"><em>and a gift</em>${FACES[g.type].model}: ${g.why}. It's in your module list.</p>`).join('');
  document.body.append(c);
  requestAnimationFrame(() => c.classList.add('on'));
  const go = () => { c.classList.remove('on'); setTimeout(() => c.remove(), 500); removeEventListener('pointerdown', go, true); };
  setTimeout(() => addEventListener('pointerdown', go, true), 300);
  setTimeout(go, 5200 + gifts.length * 3000);
}
