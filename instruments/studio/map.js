// THE MAP (careers): the whole country on one sheet of paper, drawn in ink, and the place one is at painted in its own light (pictures: map/make.py).
// One cable is plugged in there, and only ever one. A click on another place pulls it out, swings it over and plugs it in; the LIGHT a journey costs
// runs along it into the socket, and with every bit that arrives the place gets brighter. The rack plays on meanwhile.
// Whoever pays what, and where one may go, is decided in travel.js; the shops are shop.js'.
import { raf } from '../../kit/frames.js';
import { KINDS } from '../../devices/creature.js';

const PAGE = new URL('../../map/page/', import.meta.url).href;
// where the signs of the shops hang, as parts of the sheet
const SIGNS = { lumen: [.570, .497], strip: [.690, .532], market: [.292, .338], alley: [.716, .352], orbit: [.690, .050], foundry: [.495, .190], beach: [.338, .532], paints: [.212, .760], tree: [.262, .098] };
// on which side the cable leaves the paper: an angle round its middle (0 = right, 90 = down)
const OUT = { coast: 92, foundry: 95, campfire: 176, balcony: 12, steppe: 2, beach: 104, pines: 184, cabin: 188, museum: 62, paris: 128, orbit: -38, house: 92 };
const HOUSE = { at: [.527, .572], r: .0072, mid: [.527, .56], wide: .03, tall: .05 };      // where a road ends for no reason
const NODES = 34, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;

// travel: fee(id), label(id), can(id), places(), start(id), arrive(id), lacks(id), house() (travel.js) · shops(id) → [{ key, name, go }] · who(id): what is sold there
// shown(on): the map lies over everything, or is gone again
export function createMap({ travel, backdrop, till, shops, who, clicks, shown }) {
  const el = Object.assign(document.createElement('div'), { className: 'atlas', hidden: true });
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'the map');
  el.innerHTML = `<div class="paper"><img class="ink" alt="" draggable="false"><div class="lights"></div><div class="void" hidden></div><div class="spots"></div><canvas aria-hidden="true"></canvas><div class="signs"></div>
    <p class="fare"><b></b><small></small></p><div class="slip" hidden></div><p class="short" aria-live="polite"></p><button class="key back" title="back to the rack (esc)"><span>back</span></button></div>`;
  document.body.append(el);
  const $ = s => el.querySelector(s), sheet = $('.paper'), canvas = $('canvas'), g = canvas.getContext('2d'), slip = $('.slip'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let M = null, open = false, busy = false, over = null, here = null, W = 0, H = 0, came = false, leaving = 0;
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
  const P = Array.from({ length: NODES }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })); let head = { x: .5, y: .5, lift: 0 }, out = 90, beads = [], frame = 0, last = 0, still = 0;
  const edge = a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), k = Math.min(Math.abs(W / 2 / (c || 1e-6)), Math.abs(H / 2 / (s || 1e-6))) * 1.07; return [W / 2 + c * k, H / 2 + s * k]; };
  const size = () => .0092 * W;      // about half a plug's width
  const top = () => { const r = size(); return [head.x * W, head.y * H - r * 3.5 - head.lift * r * 4]; };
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
  function draw() {
    const k = canvas.width / W, r = size(), thick = r * .62; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    const line = (c, w, dx, dy) => { trace(dx, dy); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    line('rgba(40, 26, 22, .13)', thick * 2.1, r * .5, r * (1.1 + head.lift)); line('rgba(40, 26, 22, .20)', thick * 1.3, r * .4, r * (.9 + head.lift));
    line(INK, thick * 1.55); line('#d9502c', thick); line('rgba(120, 28, 20, .55)', thick * .3, thick * .2, thick * .24); line('rgba(255, 196, 150, .75)', thick * .18, -thick * .15, -thick * .2);
    for (const b of beads) if (b.t > 0 && b.t < 1) {
      const [x, y] = along(1 - b.t), q = g.createRadialGradient(x, y, 0, x, y, r * 2.2); q.addColorStop(0, '#fffbe6'); q.addColorStop(.22, b.c); q.addColorStop(1, 'transparent'); g.globalCompositeOperation = 'screen'; g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 2.2, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(x, y, thick * .62, 0, 7); g.fill();
    }
    // the plug, standing in its socket or over it
    const x = head.x * W, y = head.y * H - head.lift * r * 4, part = (w, a, b, c) => { g.beginPath(); g.roundRect(x - w, y - b, w * 2, b - a, Math.min(w, b - a) * .28); g.fillStyle = c; g.fill(); g.lineWidth = Math.max(1, r * .13); g.strokeStyle = INK; g.stroke(); };
    g.fillStyle = `rgba(40, 26, 22, ${.26 - head.lift * .12})`; g.beginPath(); g.ellipse(x + r * .5, head.y * H + r * .25, r * (1 + head.lift * .5), r * .5, 0, 0, 7); g.fill();
    if (head.lift > .02) { const d = Math.min(1, head.lift * 1.6) * r * 1.5; part(r * .3, -d, 0, '#d9a94a'); g.fillStyle = INK; g.fillRect(x - r * .3, y + d * .55, r * .6, r * .12); }
    part(r * .46, r * 2.5, r * 3.7, '#26232b'); part(r * .84, 0, r * 2.6, '#26232b'); part(r * .9, r * .45, r * .78, '#d9a94a'); part(r * .9, r * 1.8, r * 2.1, '#d9a94a'); g.fillStyle = 'rgba(255, 255, 255, .22)'; g.fillRect(x - r * .55, y - r * 1.7, r * .2, r * .85);
  }
  function turn(now) {
    frame = 0; if (!open) return; const dt = Math.min(.3, (now - last) / 1000 || .016); last = now; const fast = move(dt); draw(); still = fast < 2 && !busy && !beads.length ? still + 1 : 0; if (still < 4) frame = raf(turn);
  }
  const wake = () => { still = 0; if (!frame && open) { last = performance.now(); frame = raf(turn); } };
  function fit() {
    if (!open) return; const r = sheet.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); W = sheet.offsetWidth; H = sheet.offsetHeight; if (!r.width) return; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); settle(); draw();
  }
  addEventListener('resize', fit);

  // ---------- who is where ----------
  function build() {
    here = backdrop.scene.id; $('.signs').replaceChildren(); $('.spots').replaceChildren(); el.classList.toggle('dark', travel.house());
    if (cabin() && M.cabin && !$('.cabinink')) $('.paper').insertBefore(lay('cabin-ink', M.cabin.ink, 'cabinink'), $('.lights'));
    $('.void').hidden = !travel.house(); Object.assign($('.void').style, { left: HOUSE.mid[0] * 100 + '%', top: HOUSE.mid[1] * 100 + '%' });
    for (const id of [...places(), ...(travel.house() ? ['house'] : [])]) {      // for the keyboard, and for who can't see the drawing: the mouse goes by `under`
      const s = spot(id), b = Object.assign(document.createElement('button'), { className: 'spot' }); b.dataset.id = id; b.setAttribute('aria-label', `${travel.name(id)}: ${id === here ? 'you are here' : travel.label(id).replace(/<[^>]+>/g, '')}`);
      Object.assign(b.style, { left: (s.mid[0] - s.wide * .8) * 100 + '%', top: (s.mid[1] - s.tall * .8) * 100 + '%', width: s.wide * 160 + '%', height: s.tall * 160 + '%' });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) point(id); }); b.addEventListener('click', e => { if (!e.detail) go(id); }); $('.spots').append(b);
    }
    for (const id of places()) shine(id, id === here ? 1 : 0);
    const s = spot(here) ?? M.campfire; head = { x: s.at[0], y: s.at[1], lift: 0 }; out = OUT[here] ?? 90; signs(); purse();
  }
  function signs() {
    $('.signs').replaceChildren(...shops(here).filter(s => SIGNS[s.key]).map((s, i) => { const b = Object.assign(document.createElement('button'), { className: 'sign', textContent: s.name }); b.style.setProperty('--i', i); Object.assign(b.style, { left: SIGNS[s.key][0] * 100 + '%', top: SIGNS[s.key][1] * 100 + '%' });
      b.addEventListener('pointerenter', () => point(null)); b.addEventListener('click', () => { if (busy) return; came = false; close(); s.go(b); }); return b; }));
  }
  const purse = (v = till.wallet.light) => { $('.fare b').textContent = Math.floor(v + 1e-6); $('.fare').style.setProperty('--c', KINDS.light.color); $('.fare small').textContent = travel.fareWords(); };
  // which place is under the mouse: the one whose light would reach furthest over it
  function under(e) {
    if (e.target.closest('.sign, .back')) return null; const r = sheet.getBoundingClientRect(), x = (e.clientX - r.x) / r.width, y = (e.clientY - r.y) / r.height; let best = null, near = 1.06;
    for (const b of $('.spots').children) { const s = spot(b.dataset.id), d = Math.hypot((x - s.mid[0]) / s.wide, (y - s.mid[1]) / s.tall) * (b.dataset.id === 'house' ? .8 : 1); if (d < near) { near = d; best = b.dataset.id; } }
    return best;
  }
  function point(id) {
    if (busy) id = null; if (id === over) return; if (over && over !== here && over !== 'house') shine(over, 0); over = id; el.classList.toggle('points', !!id); slip.hidden = !id; if (!id) return;
    if (id !== here && id !== 'house') shine(id, .42);
    const s = spot(id), sold = who(id); slip.innerHTML = id === here ? '<b>you are here</b><small>back to your rack</small>' : `<b>${travel.name(id)}</b>${sold ? `<small>${sold}</small>` : ''}<span class="${travel.can(id) ? '' : 'lacks'}">${travel.label(id)}</span>`;
    const low = s.mid[1] < .5; slip.classList.toggle('low', low); Object.assign(slip.style, { left: clamp(s.mid[0], .1, .9) * 100 + '%', top: clamp(s.mid[1] + s.tall * (low ? 1.02 : -1.02), .05, .95) * 100 + '%' });
  }
  sheet.addEventListener('pointermove', e => point(under(e))); sheet.addEventListener('pointerleave', () => point(null));
  sheet.addEventListener('click', e => { if (!e.detail) return; const id = under(e); if (id) go(id); });
  let hush = 0; const tell = t => { $('.short').textContent = t; $('.short').classList.add('on'); clearTimeout(hush); hush = setTimeout(() => $('.short').classList.remove('on'), 3200); };

  // ---------- a journey ----------
  let quick = 1; const hurry = () => { if (busy) quick = 5; }; addEventListener('pointerdown', hurry, true);
  const over_ = (ms, fn) => new Promise(ok => { let t = 0, was = performance.now(); const step = now => { t = Math.min(1, t + (now - was) * quick / ms); was = now; fn(t); wake(); t < 1 && open ? raf(step) : ok(); }; raf(step); });
  async function go(id) {
    if (busy) return; if (id === here) { close(); return; }
    const fee = travel.fee(id), before = { ...till.wallet };
    if (!travel.pay(id)) { clicks?.play('unplug'); tell(travel.lacks(id)); slip.classList.remove('nope'); void slip.offsetWidth; slip.classList.add('nope'); return; }
    point(null); busy = true; quick = calm.matches ? 50 : 1; el.classList.add('going'); $('.signs').replaceChildren(); clearTimeout(leaving);
    const from = here, a = { ...head }, b = spot(id), turnBy = ((OUT[id] - out) % 360 + 540) % 360 - 180, from_ = out, far = Math.hypot(b.at[0] - a.x, (b.at[1] - a.y) * .625), px = () => sheet.getBoundingClientRect().x + head.x * W;
    clicks?.play('unplug', px()); await over_(260, t => { head.lift = ease(t); shine(from, 1 - t * .6); });
    await over_(620 + far * 1100, t => { const e = ease(t); head.x = mix(a.x, b.at[0], e); head.y = mix(a.y, b.at[1], e) - Math.sin(Math.PI * e) * .07; head.lift = 1 + Math.sin(Math.PI * e) * .5; out = from_ + turnBy * e; shine(from, .4 * (1 - clamp(t * 2))); });
    await over_(150, t => { head.lift = 1 - t * t; }); head.lift = 0; here = id; clicks?.play('plug', px()); for (const p of P) p.vy += 60 * (Math.random() - .3);
    if (id !== 'house') { travel.start(id, from); came = true; }
    // what was paid comes down the cable
    const paid = Object.entries(fee).flatMap(([k, v]) => { const n = Math.min(v, 15); return Array.from({ length: n }, () => ({ k, v: v / n, c: KINDS[k].color })); }), all = paid.length ? paid : [{ c: '#ffd58a', v: 0 }]; let got = 0, left = before.light;
    beads = all.map((q, i) => ({ ...q, t: 0, late: i * .09 })); const long = .75 + all.length * .09;
    await over_(long * 1000, t => { for (const q of beads) { const was = q.t; q.t = clamp((t * long - q.late) / .74); if (!was && q.t && q.k === 'light') { left -= q.v; purse(left); } if (was < 1 && q.t >= 1) { got++; clicks?.play('coin', px(), .8 + got * .05); if (id !== 'house') shine(id, got / all.length); } } });
    beads = []; purse(); if (id !== 'house') shine(id, 1); busy = false; el.classList.remove('going'); wake();
    if (id === 'house') { el.classList.add('gone'); travel.enter(); return; }
    for (const q of $('.spots').children) q.setAttribute('aria-label', `${travel.name(q.dataset.id)}: ${q.dataset.id === here ? 'you are here' : travel.label(q.dataset.id).replace(/<[^>]+>/g, '')}`);
    signs(); if (!shops(id).length || id === 'pines') leaving = setTimeout(close, 1100);      // nothing more to pick here: on to it
  }

  // ---------- there, and gone again ----------
  async function show() {
    if (open) { close(); return true; } try { await load(); } catch { return false; } if (open) return true;
    open = true; came = false; over = null; slip.hidden = true; el.hidden = false; el.classList.remove('gone'); build(); fit(); void el.offsetWidth; el.classList.add('on'); shown(true); wake(); clicks?.play('whoosh'); $('.back').focus({ preventScroll: true }); return true;
  }
  function close() {
    if (!open || busy) return; clearTimeout(leaving); open = false; point(null); el.classList.remove('on'); shown(false); setTimeout(() => { if (!open) el.hidden = true; }, 380); if (came && here !== 'pines') travel.arrive(here); came = false;      // the clearing says hello itself (tree.js)
  }
  $('.back').addEventListener('click', close); el.addEventListener('click', e => { if (e.target === el) close(); });
  addEventListener('keydown', e => { if (open && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  return { show, close, get open() { return open; }, get busy() { return busy; } };
}
