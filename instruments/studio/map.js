// THE MAP (careers): the whole country on one sheet of paper, drawn in ink, and the place one is at painted in its own light (pictures: map/make.py).
// One cable is plugged in there, and only ever one. Over the paper it is in the hand: its plug is the mouse pointer (`hand`), away from the paper it goes back where it was.
// A click plugs it in, in about a tenth of a second (`slam`), and light races down it into the place. Nobody waits for that: the scene changes as the plug lands, the next click counts at once.
// A place under the mouse also shows the signs of its shops: one click on a sign goes there and in. The rack plays on meanwhile.
// Whoever pays what, and where one may go, is decided in travel.js; the shops are shop.js'.
import { KINDS } from '../../devices/creature.js';

const PAGE = new URL('../../map/page/', import.meta.url).href;
// where the signs of the shops hang, as parts of the sheet
const SIGNS = { lumen: [.570, .497], strip: [.690, .532], market: [.292, .338], alley: [.716, .352], orbit: [.690, .050], foundry: [.495, .190], beach: [.338, .532], paints: [.212, .760], tree: [.262, .098] };
// on which side the cable leaves the paper: an angle round its middle (0 = right, 90 = down)
const OUT = { coast: 92, foundry: 95, campfire: 176, balcony: 12, steppe: 2, beach: 104, pines: 184, cabin: 188, museum: 62, paris: 128, orbit: -38, house: 92 };
const HOUSE = { at: [.527, .572], r: .0072, mid: [.527, .56], wide: .03, tall: .05 };      // where a road ends for no reason
const NODES = 34, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (dt, k) => 1 - Math.exp(-dt * k), mix = (a, b, t) => a + (b - a) * t;

// travel: fee(id), label(id), can(id), places(), start(id), arrive(id), lacks(id), house() (travel.js) · shops(id) → [{ key, name, go }] · who(id): what is sold there
// shown(on): the map lies over everything, or is gone again
export function createMap({ travel, backdrop, till, shops, who, clicks, shown }) {
  const el = Object.assign(document.createElement('div'), { className: 'atlas', hidden: true });
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'the map');
  el.innerHTML = `<div class="paper"><img class="ink" alt="" draggable="false"><div class="lights"></div><div class="void" hidden></div><div class="spots"></div><canvas aria-hidden="true"></canvas><div class="signs"></div>
    <p class="fare"><b></b><small></small></p><div class="slip" hidden></div><p class="short" aria-live="polite"></p><button class="key back" title="back to the rack (esc)"><span>back</span></button></div>`;
  document.body.append(el);
  const $ = s => el.querySelector(s), sheet = $('.paper'), canvas = $('canvas'), g = canvas.getContext('2d'), slip = $('.slip'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let M = null, open = false, busy = false, over = null, here = null, W = 0, H = 0, came = false, leaving = 0, inside = false;
  const places = () => travel.places().filter(id => M[id]), spot = id => (id === 'house' ? HOUSE : M[id]), cabin = () => places().includes('cabin');

  // ---------- pictures ----------
  let loads = null; const lights = new Map();
  const load = () => (loads ??= (async () => {
    const r = await fetch(PAGE + 'map.json'); if (!r.ok) throw 0; M = await r.json(); $('.ink').src = PAGE + 'ink.webp'; await $('.ink').decode();
  })().catch(e => { loads = null; throw e; }));
  const lay = (name, box, cls = '') => { const i = new Image(); i.src = `${PAGE}${name}.webp`; i.alt = ''; i.draggable = false; i.className = cls; Object.assign(i.style, { left: box[0] * 100 + '%', top: box[1] * 100 + '%', width: box[2] * 100 + '%', height: box[3] * 100 + '%' }); return i; };
  function light(id) {      // the painted piece of a place, fetched when it is first wanted
    const name = id === 'pines' && cabin() && M['pines-cabin'] ? 'pines-cabin' : id; if (!M[name]) return null;
    if (!lights.has(name)) { const i = lay(name, M[name].box); $('.lights').append(i); lights.set(name, i); }
    return lights.get(name);
  }
  const shine = (id, v) => { const i = light(id); if (i) i.style.opacity = v; };

  // ---------- the cable ----------
  // its ends: the plug (head) and where it leaves the paper (an angle); between them a row of points, each on a spring to where it would like to lie
  const P = Array.from({ length: NODES }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })); let head = { x: .5, y: .5, lift: 0, a: 0, va: 0 }, out = 90, beads = [], frame = 0, last = 0, still = 0;
  // the hand: where the mouse is (parts of the sheet), whether it holds the plug, how far the plug is from being in it (1 = where `seat` says), how fast it goes (px/s)
  const hand = { on: false, x: 0, y: 0, away: 1, v: 0, px: 0 }, seat = { x: .5, y: .5, lift: 0 }; let slam = null, sparks = [], rings = [], heat = 0, lit = null;
  const edge = a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), k = Math.min(Math.abs(W / 2 / (c || 1e-6)), Math.abs(H / 2 / (s || 1e-6))) * 1.07; return [W / 2 + c * k, H / 2 + s * k]; };
  const size = () => .0092 * W;      // about half a plug's width
  const pin = () => (head.lift > .02 ? Math.min(1, head.lift * 1.6) * size() * 1.5 : 0), foot = () => [head.x * W, head.y * H - head.lift * size() * 4 + pin()];      // the tip of the plug: it swings round that
  const top = () => { const r = size(), [x, y] = foot(), l = r * 3.5 + pin(); return [x + Math.sin(head.a) * l, y - Math.cos(head.a) * l]; };
  function wish() {      // the way it lies at rest: up out of the plug, over, and down to the edge
    const [x, y] = top(), [ex, ey] = edge(out), far = Math.hypot(ex - x, ey - y), r = size(), dx = (ex - x) / far, dy = (ey - y) / far, b = Math.min(far * .3, W * .11), sway = far * .05;
    const c1 = [x + dx * r, y - r * 3 - b * .55], c2 = [mix(x, ex, .55) - dy * sway * 2, mix(y, ey, .45) + dx * sway * 2 - b * .25];
    return P.map((_, i) => { const t = i / (NODES - 1), u = 1 - t; return [u * u * u * x + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * ex, u * u * u * y + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * ey]; });
  }
  const settle = () => { const w = wish(); P.forEach((p, i) => { p.x = w[i][0]; p.y = w[i][1]; p.vx = p.vy = 0; }); };
  function move(dt) {
    const w = wish(); let most = 0;
    for (let n = Math.ceil(dt / .008), h = dt / n, k = 0; k < n; k++) for (let i = 0; i < NODES; i++) {
      const p = P[i]; if (i < 2) { p.x = w[i][0]; p.y = w[i][1]; p.vx = p.vy = 0; continue; }
      const a = P[i - 1], b = P[i + 1] ?? { x: w[i][0], y: w[i][1] }, wa = w[i - 1], wb = w[i + 1] ?? w[i], bx = (a.x + b.x) / 2 - (wa[0] + wb[0]) / 2 + w[i][0], by = (a.y + b.y) / 2 - (wa[1] + wb[1]) / 2 + w[i][1];      // its neighbours pull as much as its own place does
      p.vx += ((w[i][0] - p.x) * 90 + (bx - p.x) * 520 - p.vx * 11) * h; p.vy += ((w[i][1] - p.y) * 90 + (by - p.y) * 520 - p.vy * 11) * h; p.x += p.vx * h; p.y += p.vy * h; most = Math.max(most, Math.abs(p.vx) + Math.abs(p.vy));
    }
    return most;
  }
  const trace = (dx = 0, dy = 0) => { g.beginPath(); g.moveTo(P[0].x + dx, P[0].y + dy); for (let i = 1; i < NODES - 1; i++) g.quadraticCurveTo(P[i].x + dx, P[i].y + dy, (P[i].x + P[i + 1].x) / 2 + dx, (P[i].y + P[i + 1].y) / 2 + dy); g.lineTo(P.at(-1).x + dx, P.at(-1).y + dy); };
  const along = t => { const f = clamp(t) * (NODES - 1), i = Math.min(NODES - 2, f | 0), a = P[i], b = P[i + 1]; return [mix(a.x, b.x, f - i), mix(a.y, b.y, f - i)]; };
  const INK = '#1b1820';
  const glow = (x, y, r, c, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'transparent'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  function comet(b, r, thick) {      // a bit of light in the cable: white at its head, its colour in the tail
    const n = 12, at = k => along(1 - clamp(b.t - k * .024)); let p = at(0); if (b.t < 1) { glow(...p, r * 4.5, b.c, .4); glow(...p, r * 1.9, '#fff'); }
    for (let k = 1; k <= n; k++) { const q = at(k), f = 1 - k / (n + 1); g.globalAlpha = f * f; g.strokeStyle = k < 4 ? '#fffbe6' : b.c; g.lineWidth = thick * (.35 + f * 1.1); g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); p = q; } g.globalAlpha = 1;
  }
  function draw() {
    const k = canvas.width / W, r = size(), thick = r * .62; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    if (heat > .01) {      // the paper goes dark round it while light is on its way, but for the place it runs to
      g.fillStyle = `rgba(18, 10, 24, ${.5 * heat})`; g.fillRect(0, 0, W, H); const s = lit && M[lit];
      if (s) { g.save(); g.globalCompositeOperation = 'destination-out'; g.translate(s.mid[0] * W, s.mid[1] * H); g.scale(s.wide * W * 1.5, s.tall * H * 1.5); const q = g.createRadialGradient(0, 0, .2, 0, 0, 1); q.addColorStop(0, '#000'); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
      g.globalCompositeOperation = 'destination-out'; for (const b of beads) if (b.t > 0 && b.t < 1) glow(...along(1 - b.t), r * 8, '#000', .8); g.globalCompositeOperation = 'source-over';      // and it lights the paper it passes
    }
    const line = (c, w, dx, dy) => { trace(dx, dy); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    line('rgba(40, 26, 22, .13)', thick * 2.1, r * .5, r * (1.1 + head.lift)); line('rgba(40, 26, 22, .20)', thick * 1.3, r * .4, r * (.9 + head.lift));
    line(INK, thick * 1.55); line('#d9502c', thick); line('rgba(120, 28, 20, .55)', thick * .3, thick * .2, thick * .24); line('rgba(255, 196, 150, .75)', thick * .18, -thick * .15, -thick * .2);
    if (heat > .01) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = heat * .55; line('#ff7a2a', thick * .8); g.globalAlpha = 1; for (const b of beads) if (b.t > 0 && b.t < 1.3) comet(b, r, thick); g.globalCompositeOperation = 'source-over'; }
    // the plug, standing in its socket or over it
    const x = head.x * W, y = head.y * H - head.lift * r * 4, part = (w, a, b, c) => { g.beginPath(); g.roundRect(x - w, y - b, w * 2, b - a, Math.min(w, b - a) * .28); g.fillStyle = c; g.fill(); g.lineWidth = Math.max(1, r * .13); g.strokeStyle = INK; g.stroke(); };
    g.save(); const [tx, ty] = foot(); g.fillStyle = `rgba(40, 26, 22, ${.26 - head.lift * .12})`; g.beginPath(); g.ellipse(x + r * .5, head.y * H + r * .25, r * (1 + head.lift * .5), r * .5, 0, 0, 7); g.fill(); g.translate(tx, ty); g.rotate(head.a); g.translate(-tx, -ty);
    if (head.lift > .02) { const d = pin(); part(r * .3, -d, 0, '#d9a94a'); g.fillStyle = INK; g.fillRect(x - r * .3, y + d * .55, r * .6, r * .12); }
    part(r * .46, r * 2.5, r * 3.7, '#26232b'); part(r * .84, 0, r * 2.6, '#26232b'); part(r * .9, r * .45, r * .78, '#d9a94a'); part(r * .9, r * 1.8, r * 2.1, '#d9a94a'); g.fillStyle = 'rgba(255, 255, 255, .22)'; g.fillRect(x - r * .55, y - r * 1.7, r * .2, r * .85); g.restore();
    if (rings.length || sparks.length) g.globalCompositeOperation = 'lighter';
    for (const q of rings) { const f = 1 - q.t; if (q.t < 0) continue; g.globalAlpha = f * f; g.strokeStyle = q.c; g.lineWidth = r * .5 * f; g.beginPath(); g.ellipse(q.x, q.y, r * (1 + q.big * (1 - f * f)), r * (1 + q.big * (1 - f * f)) * .6, 0, 0, 7); g.stroke(); }
    for (const q of sparks) { g.globalAlpha = Math.min(1, q.t * 3); g.strokeStyle = q.c; g.lineWidth = r * .16; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * .028, q.y - q.vy * .028); g.stroke(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  // where the plug is: in the hand, in its socket (or over the place a sign or the keyboard is at), or on its way down
  function carry(dt) {
    if (slam) {
      slam.t = Math.min(1, slam.t + dt / slam.long); const e = slam.t * slam.t, f = slam.from; head.x = mix(f.x, slam.x, Math.min(1, e * 1.25)); head.y = mix(f.y, slam.y, Math.min(1, e * 1.25)); head.lift = f.lift * (1 - e * e); head.a = f.a * (1 - e);
      if (slam.t === 1) { Object.assign(seat, { x: slam.x, y: slam.y, lift: 0 }); Object.assign(head, { x: slam.x, y: slam.y, lift: 0, a: 0, va: 0 }); hand.on = false; hand.away = 1; const { ok } = slam; slam = null; ok(); } return;
    }
    const to = !hand.on && over && over !== here ? spot(over) : spot(here), lift = to === spot(here) ? 0 : .8, k = calm.matches ? 1 : soft(dt, 26), was = head.lift; if (!to) return;
    seat.x += (to.at[0] - seat.x) * k; seat.y += (to.at[1] - seat.y) * k; seat.lift += (lift - seat.lift) * k; hand.away += ((hand.on ? 0 : 1) - hand.away) * k; if (hand.away < .004) hand.away = 0; if (hand.away > .996) hand.away = 1;
    const r = size(); head.x = mix(hand.x, seat.x, hand.away); head.y = mix(hand.y + r * 2.5 / H, seat.y, hand.away); head.lift = mix(1, seat.lift, hand.away); if (head.lift < .01) head.lift = 0;
    if (!was && head.lift) clicks?.play('unplug', place()); else if (was && !head.lift) clicks?.play('plug', place());
    const v = calm.matches ? 0 : (hand.x - hand.px) * W / Math.max(dt, .004); hand.px = hand.x; hand.v += (v - hand.v) * soft(dt, 18);      // it hangs back a little as the hand goes
    head.va += ((clamp(-hand.v * .00042, -.55, .55) * (1 - hand.away) - head.a) * 210 - head.va * 15) * dt; head.a += head.va * dt;
  }
  const place = () => sheet.getBoundingClientRect().x + head.x * W;
  function race(dt) {      // light in the cable, and what it does where it arrives
    for (const q of beads) { const was = q.t; q.at += dt; q.t = Math.max(0, q.at / .26); if (was < 1 && q.t >= 1) q.land(); } beads = beads.filter(q => q.t < 1.3);
    heat += ((beads.length ? 1 : 0) - heat) * soft(dt, beads.length ? 24 : 7); if (!beads.length && heat < .01) heat = 0;
    for (const q of rings) q.t += dt / q.long; rings = rings.filter(q => q.t < 1);
    for (const q of sparks) { q.t -= dt; q.vy += H * 2.6 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } sparks = sparks.filter(q => q.t > 0);
    const d = (((OUT[here] ?? 90) - out) % 360 + 540) % 360 - 180; out += d * (calm.matches ? 1 : soft(dt, 8)); return Math.abs(d) > .3 || beads.length || heat || rings.length || sparks.length;
  }
  // the browser's own frames, not kit/frames.js: the plug is the mouse pointer, so every frame counts; nothing else on the page moves meanwhile
  function turn(now) {
    frame = 0; if (!open) return; const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now; carry(dt); const fast = move(dt), busy_ = race(dt); draw();
    still = fast < 2 && !slam && !busy_ && (hand.away === 0 || hand.away === 1) && Math.abs(head.a) + Math.abs(head.va) < .01 && Math.abs(hand.v) < 2 ? still + 1 : 0; if (still < 12) frame = requestAnimationFrame(turn);
  }
  const wake = () => { still = 0; if (!frame && open) { last = performance.now(); frame = requestAnimationFrame(turn); } };
  function fit() {
    if (!open) return; const r = sheet.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); W = sheet.offsetWidth; H = sheet.offsetHeight; if (!r.width) return; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); settle(); draw();
  }
  addEventListener('resize', fit);

  // ---------- who is where ----------
  function build() {
    here = backdrop.scene.id; $('.signs').replaceChildren(); $('.spots').replaceChildren(); el.classList.toggle('dark', travel.house()); el.classList.toggle('free', travel.free());
    if (cabin() && M.cabin && !$('.cabinink')) $('.paper').insertBefore(lay('cabin-ink', M.cabin.ink, 'cabinink'), $('.lights'));
    $('.void').hidden = !travel.house(); Object.assign($('.void').style, { left: HOUSE.mid[0] * 100 + '%', top: HOUSE.mid[1] * 100 + '%' });
    for (const id of [...places(), ...(travel.house() ? ['house'] : [])]) {      // for the keyboard, and for who can't see the drawing: the mouse goes by `under`
      const s = spot(id), b = Object.assign(document.createElement('button'), { className: 'spot' }); b.dataset.id = id; b.setAttribute('aria-label', called(id));
      Object.assign(b.style, { left: (s.mid[0] - s.wide * .8) * 100 + '%', top: (s.mid[1] - s.tall * .8) * 100 + '%', width: s.wide * 160 + '%', height: s.tall * 160 + '%' });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { hand.on = false; point(id); wake(); } }); b.addEventListener('click', e => { if (!e.detail) go(id); }); $('.spots').append(b);
    }
    for (const id of places()) shine(id, id === here ? 1 : 0);
    const s = spot(here) ?? M.campfire; head = { x: s.at[0], y: s.at[1], lift: 0, a: 0, va: 0 }; Object.assign(seat, { x: s.at[0], y: s.at[1], lift: 0 }); Object.assign(hand, { on: false, away: 1, v: 0 }); slam = lit = null; beads = []; rings = []; sparks = []; heat = 0; out = OUT[here] ?? 90; signs(); purse();
    for (const id of places()) light(id);      // all of them now: none may come late
  }
  const called = id => `${travel.name(id)}: ${id === here ? 'you are here' : travel.label(id).replace(/<[^>]+>/g, '')}`.replace(/: $/, '');
  const hung = id => (id && id !== 'house' ? shops(id).filter(s => SIGNS[s.key]) : []);
  function signs() {      // of the place one is at, and of the one under the mouse
    const want = [here, ...(over && over !== here ? [over] : [])].flatMap(id => hung(id).map((s, i) => ({ s, i, id }))), has = new Map([...$('.signs').children].map(b => [b.dataset.key, b]));
    for (const [k, b] of has) if (!want.some(w => w.s.key === k)) b.remove();
    for (const { s, i, id } of want) if (!has.has(s.key)) {
      const b = Object.assign(document.createElement('button'), { className: 'sign', textContent: s.name }); b.dataset.key = s.key; b.dataset.place = id; b.style.setProperty('--i', i); Object.assign(b.style, { left: SIGNS[s.key][0] * 100 + '%', top: SIGNS[s.key][1] * 100 + '%' });
      b.addEventListener('click', () => walk(id, s, b)); $('.signs').append(b);
    }
  }
  async function walk(id, s, b) {      // into a shop, wherever it is
    if (busy || inside) return; if (id !== here && !await go(id)) return;
    inside = true; clearTimeout(leaving); if (beads.length) await new Promise(ok => setTimeout(ok, 420)); inside = false; if (!open) return; came = false; close(); s.go(b);
  }
  const purse = (v = till.wallet.light) => { $('.fare b').textContent = Math.floor(v + 1e-6); $('.fare').style.setProperty('--c', KINDS.light.color); $('.fare small').textContent = travel.fareWords(); };
  // which place is under the mouse: the one whose light would reach furthest over it. On the way to a sign one is still at its place
  function under(e) {
    const b = e.target.closest('.sign, .back'); if (b) return b.dataset.place ?? null; const x = hand.x, y = hand.y; let best = null, near = 1.06;
    for (const b of $('.spots').children) { const s = spot(b.dataset.id), d = Math.hypot((x - s.mid[0]) / s.wide, (y - s.mid[1]) / s.tall) * (b.dataset.id === 'house' ? .8 : 1); if (d < near) { near = d; best = b.dataset.id; } }
    if (!best && hung(over).some(s => Math.abs(x - SIGNS[s.key][0]) < .075 && y > SIGNS[s.key][1] - .06 && y < SIGNS[s.key][1] + .035)) return over;
    return best;
  }
  function point(id) {
    if (busy) id = null; if (id === over) return; if (over && over !== here && over !== 'house') shine(over, 0); over = id; el.classList.toggle('points', !!id); slip.hidden = !id; signs(); if (id && id !== here) clearTimeout(leaving); if (!id) return;
    if (id !== here && id !== 'house') shine(id, .42);
    const s = spot(id), sold = who(id); slip.innerHTML = id === here ? '<b>you are here</b><small>back to your rack</small>' : `<b>${travel.name(id)}</b>${sold ? `<small>${sold}</small>` : ''}<span class="${travel.can(id) ? '' : 'lacks'}">${travel.label(id)}</span>`; slip.hidden = id !== here && !sold && !travel.label(id);      // a name alone is on the map already
    // below the place, or beside it where there is no room: above it are its signs, and the plug
    const low = s.mid[1] + s.tall < .84 && id !== 'pines', left = low ? clamp(s.mid[0], .12, .88) : s.mid[0] + s.wide * (s.mid[0] < .7 ? .95 : -.95); slip.dataset.side = low ? 'under' : s.mid[0] < .7 ? 'right' : 'left'; Object.assign(slip.style, { left: left * 100 + '%', top: (low ? s.mid[1] + s.tall * 1.02 : s.mid[1]) * 100 + '%' });
  }
  function feel(e) {
    const r = sheet.getBoundingClientRect(); hand.x = (e.clientX - r.x) / r.width; hand.y = (e.clientY - r.y) / r.height; if (slam) return null;
    const id = under(e); if (hand.away === 1) hand.px = hand.x; hand.on = !e.target.closest('.sign, .back') && id !== here; el.classList.toggle('holds', hand.on); point(id); wake(); return id;
  }
  sheet.addEventListener('pointermove', feel); sheet.addEventListener('pointerleave', () => { hand.on = false; el.classList.remove('holds'); point(null); wake(); });
  sheet.addEventListener('click', e => { if (!e.detail || e.target.closest('.sign, .back')) return; const id = feel(e); if (id) go(id); });
  let hush = 0; const tell = t => { $('.short').textContent = t; $('.short').classList.add('on'); clearTimeout(hush); hush = setTimeout(() => $('.short').classList.remove('on'), 3200); };

  // ---------- a journey ----------
  // → true as the plug lands; the light goes on after that by itself
  async function go(id) {
    if (busy) return false; if (id === here) { close(); return false; }
    const fee = travel.fee(id), before = till.wallet.light;
    if (!travel.pay(id)) { clicks?.play('unplug'); tell(travel.lacks(id)); head.va += 9; wake(); slip.classList.remove('nope'); void slip.offsetWidth; slip.classList.add('nope'); return false; }
    point(null); busy = true; clearTimeout(leaving); el.classList.remove('holds');
    const from = here, b = spot(id), far = Math.hypot(b.at[0] - head.x, (b.at[1] - head.y) * .625); wake();
    await new Promise(ok => { slam = { from: { ...head, lift: Math.max(head.lift, .6) }, x: b.at[0], y: b.at[1], t: 0, long: calm.matches ? .001 : .1 + Math.min(.16, far * .4), ok: () => { land(id, from, fee, before); ok(); } }; });
    return true;
  }
  function land(id, from, fee, before) {      // in the very frame it lands
    here = id; lit = id; clicks?.play('plug', place()); if (id !== 'house') { travel.start(id, from); came = true; } shine(from, 0); if (id !== 'house') shine(id, .5);
    for (const q of $('.spots').children) q.setAttribute('aria-label', called(q.dataset.id)); signs();
    charge(id, fee, before); if (id === 'house') { setTimeout(() => { el.classList.add('gone'); travel.enter(); }, 520); return; }      // busy for good: one is on the way in
    busy = false; leaving = setTimeout(close, 850);      // that was it: on to the place, unless the mouse goes looking for more
  }
  // what was paid comes down the cable, or just light, where nothing has to be paid
  function charge(id, fee, before) {
    const paid = Object.entries(fee).flatMap(([k, v]) => { const n = Math.min(v, 12); return Array.from({ length: n }, () => ({ k, v: v / n, c: KINDS[k].color })); }), all = paid.length ? paid : Array.from({ length: 6 }, () => ({ c: '#ffc45e', v: 0 })); let got = 0, left = before;
    const done = () => { if (here !== id) return; purse(); if (id !== 'house') { shine(id, 1); const i = light(id); i?.classList.remove('blaze'); void i?.offsetWidth; i?.classList.add('blaze'); } };
    if (calm.matches) { done(); return; }
    const [x, y] = [head.x * W, head.y * H], r = size(), n = NODES; P.forEach((p, i) => { p.vy -= Math.exp(-i / 9) * Math.sin(i * .55 + .6) * W * .5; });      // the cable feels it too
    for (let i = 0; i < 22; i++) { const a = Math.PI * (1.08 + .84 * Math.random()), v = W * (.07 + Math.random() * .2); sparks.push({ x, y, vx: Math.cos(a) * v * 1.3, vy: Math.sin(a) * v, t: .22 + Math.random() * .3, c: i % 3 ? '#ffb04a' : '#fff4d0' }); }
    rings.push({ x, y, t: 0, long: .32, big: 7, c: '#ffdf9a' }); sheet.classList.remove('thud'); void sheet.offsetWidth; sheet.classList.add('thud');
    beads = all.map((q, i) => ({ ...q, t: 0, at: -i * .24 / all.length, land() {
      got++; if (here !== id) return; if (q.k) { left -= q.v; if (q.k === 'light') purse(left); clicks?.play('coin', place(), .85 + got * .07); } if (id !== 'house') shine(id, .5 + .5 * got / all.length);
      if (got === all.length) { clicks?.play('charge', place()); rings.push({ x, y, t: 0, long: .5, big: 15, c: q.c }, { x, y, t: -.2, long: .5, big: 10, c: '#fff4d0' }); done(); }
    } }));
  }

  // ---------- there, and gone again ----------
  async function show() {
    if (open) { close(); return true; } try { await load(); } catch { return false; } if (open) return true;
    open = true; came = false; over = null; slip.hidden = true; el.hidden = false; el.classList.remove('gone'); build(); fit(); void el.offsetWidth; el.classList.add('on'); shown(true); wake(); clicks?.play('whoosh'); $('.back').focus({ preventScroll: true }); return true;
  }
  function close() {
    if (!open || busy) return; clearTimeout(leaving); open = false; point(null); el.classList.remove('on'); shown(false); setTimeout(() => { if (!open) el.hidden = true; }, 240); if (came && here !== 'pines') travel.arrive(here); came = false;      // the clearing says hello itself (tree.js)
  }
  $('.back').addEventListener('click', close); el.addEventListener('click', e => { if (e.target === el) close(); });
  addEventListener('keydown', e => { if (open && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  return { show, close, get open() { return open; }, get busy() { return busy; } };
}
