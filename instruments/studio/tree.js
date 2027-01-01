// THE TREE: in the snowy clearing (scenes/pines) the page steps aside, and what stands under the tree can be shaken and unwrapped. CLAUDE.md, PRESENTS
// The boxes there are the scene's own pictures: this lays buttons over them and tells the scene what to move (backdrop.tell). Unwrapping happens near by,
// with pictures of the same box: the bow has to be pulled, then the paper is torn off piece by piece with the mouse (or space), then the lid goes.
// Nothing about the contents is loaded before the bow is off. Everything moves in its own time; nothing ever stops the music.
import { unwrap, join } from '../../devices/gifts.js';
import { SETS, THINGS, unwrapped, allOpen, setOpen, setNow } from '../../devices/wrapped.js';
import { FACES } from '../../devices/faces.js';
import { framed } from '../../scenes/project.js';
import { rustle } from './rustle.js';

// k = the place under the tree, left to right; art = the pictures of the box that stands there now
const WRAPS = [[['a', 'red'], ['b', 'striped'], ['c', 'blue']], [['d', 'white'], ['e', 'brown'], ['f', 'little']]], BOXES = [{ k: 'a' }, { k: 'b' }, { k: 'c' }];
let set = 0; const pick = n => { set = n; BOXES.forEach((b, i) => { [b.art, b.name] = WRAPS[n][i]; b.type = SETS[n][i]; }); }; pick(setNow());
const HOME = new URL('../../scenes/pines/', import.meta.url);
const COLS = 13, ROWS = 13, picture = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL(f, HOME).href; });

// shown(on): the page goes or comes back · welcome(type): it joins the studio · land(type): puts it on the rack, gives its element · visit(scene): goes there
export function createTree({ el, backdrop, shown, welcome, land, visit, clicks }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), sound = rustle(); let open = false, place = null, near = null, hinted = 0;
  const has = b => unwrapped().includes(b.type), tellAll = () => backdrop.tell({ set, boxes: Object.fromEntries(BOXES.map(b => [b.k, has(b) ? 'open' : 'full'])) });
  tellAll();
  el.innerHTML = `<header class="sign"><small>a snowy clearing</small><h2></h2><p></p><button class="key others"></button></header><button class="spot" data-k="door" aria-label="the cabin: go in"></button><div class="tag" data-k="door"><span>your cabin</span><button class="key">go in</button></div>${BOXES.map(b => `<button class="spot" data-k="${b.k}"></button><div class="tag" data-k="${b.k}"><span></span><button class="key"></button></div>`).join('')}
    <button class="key leave" title="back to the rack (esc)"><span>leave</span></button><div class="held"><div class="upclose"></div><div class="task" aria-live="polite"></div><canvas class="air" aria-hidden="true"></canvas><div class="found"></div></div>`;
  const $ = s => el.querySelector(s), stage = $('.upclose'), task = $('.task'), air = $('canvas.air'), found = $('.found'), held = $('.held'), spotOf = b => $(`.spot[data-k="${b.k}"]`), tagOf = b => $(`.tag[data-k="${b.k}"]`);
  $('.leave').addEventListener('click', close); const door = $('.spot[data-k="door"]'), doorTag = $('.tag[data-k="door"]');
  const enter = () => { close(); visit(THINGS.giftf); }; { let gone = 0; for (const e of [door, doorTag]) { e.addEventListener('click', enter); for (const [on, off] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout']]) { e.addEventListener(on, () => { clearTimeout(gone); doorTag.classList.add('on'); }); e.addEventListener(off, () => { gone = setTimeout(() => doorTag.classList.remove('on'), 500); }); } } }
  $('.others').addEventListener('click', () => { pick(set ? 0 : 1); tellAll(); words(); lay(); });

  // ---------- under the tree ----------
  function words() {
    const left = BOXES.filter(b => !has(b)).length; $('.sign h2').textContent = left === BOXES.length ? (set ? 'three more' : 'for you') : left ? 'there is more' : 'all unwrapped';
    $('.sign p').textContent = left ? (set && left === BOXES.length ? 'Somebody came by again last night. ' : '') + 'Shake them: a click does. Listen. Then take the paper off the one you like.' : 'What was in them is yours, in every mode. The receipts are still in the boxes.';
    const k = $('.others'); k.hidden = !setOpen(0); k.textContent = set ? 'the first three' : allOpen() || BOXES.every(has) ? 'the other three' : '';
    for (const b of BOXES) { const o = has(b), s = spotOf(b); s.setAttribute('aria-label', o ? `the ${b.name} box, open` : `the ${b.name} present: shake it`); tagOf(b).querySelector('span').textContent = o ? 'open' : 'click: shake it'; tagOf(b).querySelector('.key').textContent = o ? 'look inside' : 'unwrap it'; }
  }
  function lay() {
    if (!place) return; const W = innerWidth, H = innerHeight, f = framed([W, H], place.size[0] / place.size[1]), x = u => (u - f.x) / f.cw * W, y = v => (v - f.y) / f.ch * H;
    for (const b of BOXES) { const [a, t, c, d] = place.boxes[`${has(b) ? 'open' : 'full'}-${b.art}`]; Object.assign(spotOf(b).style, { left: x(a) + 'px', top: y(t) + 'px', width: x(c) - x(a) + 'px', height: y(d) - y(t) + 'px' }); Object.assign(tagOf(b).style, { left: Math.max(90, Math.min(W - 90, (x(a) + x(c)) / 2)) + 'px', top: Math.min(H - 84, y(d) + 4) + 'px' }); }
    const home = unwrapped().includes('giftf'), [p, q] = place.windows, wide = (q[0] - p[0]) * .95, at = { l: x(p[0] - wide * .55), r: x(q[0] + wide * .55), t: y(p[1] - .13), b: y(p[1] + .075) };      // the cabin, for whoever has its key
    door.hidden = doorTag.hidden = !home; Object.assign(door.style, { left: at.l + 'px', top: at.t + 'px', width: at.r - at.l + 'px', height: at.b - at.t + 'px' }); Object.assign(doorTag.style, { left: (at.l + at.r) / 2 + 'px', top: at.b + 4 + 'px' });
    el.style.setProperty('--s', Math.round(Math.min(W * .62, H * .74)) + 'px');
  }
  addEventListener('resize', () => { if (open) lay(); });
  for (const b of BOXES) {
    const s = spotOf(b), t = tagOf(b); let gone = 0;
    const over = on => { clearTimeout(gone); if (on) { for (const o of BOXES) tagOf(o).classList.toggle('on', o === b); backdrop.tell({ over: b.k }); if (!has(b) && performance.now() - hinted > 900) { hinted = performance.now(); sound.touch(); } } else gone = setTimeout(() => { t.classList.remove('on'); backdrop.tell({ over: null }); }, 500); };
    for (const e of [s, t]) { e.addEventListener('pointerenter', () => over(true)); e.addEventListener('pointerleave', () => over(false)); e.addEventListener('focusin', () => over(true)); e.addEventListener('focusout', () => over(false)); }
    s.addEventListener('click', () => { if (has(b)) { hold(b); return; } backdrop.tell({ nudge: b.k, by: 1 }); sound.shake(b.art); });
    t.querySelector('.key').addEventListener('click', () => hold(b));
  }

  // ---------- near by ----------
  const later = (ms, f) => { const me = near, id = setTimeout(() => { if (near === me) f(); }, ms); return id; };
  function say(text, small = '', keys = []) { task.innerHTML = `<b>${text}</b>${small ? `<small>${small}</small>` : ''}<div class="row"></div>`; for (const [label, f] of keys) { const k = Object.assign(document.createElement('button'), { className: 'key', textContent: label }); k.addEventListener('click', f); task.querySelector('.row').append(k); } }
  async function hold(b) {
    if (near) return; const me = near = { b, step: 'loading', bits: [], sparks: [], light: 0 }; el.classList.add('near'); found.classList.remove('on'); found.innerHTML = stage.innerHTML = task.innerHTML = '';
    try {
      if (has(b)) { me.step = 'found'; await join(b.type); if (near === me) reveal(b); return; }
      const [paper, ribbon] = await Promise.all(['paper', 'ribbon', 'bare', 'lid'].map(n => picture(`${n}-${b.art}.webp`)));
      if (near !== me) return; const src = n => new URL(`${n}-${b.art}.webp`, HOME).href;
      stage.innerHTML = `<div class="shade"></div><div class="body"><img src="${src('bare')}" alt=""><img class="lid" src="${src('lid')}" alt=""><canvas class="paper"></canvas><img class="ribbon" src="${src('ribbon')}" alt=""></div><button class="grip" aria-label="pull the bow"></button>`;
      me.paper = shards(stage.querySelector('canvas.paper'), paper); me.ribbon = stage.querySelector('.ribbon'); me.body = stage.querySelector('.body'); me.top = place.near[b.art].top;
      const g = me.grip = stage.querySelector('.grip'); Object.assign(g.style, { left: me.top[0] * 100 - 13 + '%', top: me.top[1] * 100 - 19 + '%', width: '26%', height: '26%' });
      me.step = 'bow'; bow(me); say('Pull the bow', 'drag it away, or hold it down', [['put it back', putBack]]); g.focus({ preventScroll: true }); requestAnimationFrame(run); sound.lift();
      me.body.animate([{ transform: 'translateY(12%) scale(.72)' }, { transform: 'none' }], { duration: calm.matches ? 1 : 520, easing: 'cubic-bezier(.2, 1.3, .4, 1)' });
    } catch (err) { console.warn('the box:', err.message); if (near === me) { say('It is stuck', 'no connection just now: try again in a moment', [['put it back', putBack]]); } }
  }
  function putBack() { near = null; el.classList.remove('near'); found.classList.remove('on'); held.classList.remove('tears'); stage.innerHTML = task.innerHTML = ''; clear(); words(); lay(); (BOXES.map(spotOf).find(s => !s.hidden) ?? $('.leave')).focus({ preventScroll: true }); }
  // the bow: it follows the mouse a little and comes off once pulled far enough, or held for a while
  function bow(me) {
    const g = me.grip; let from = null, start = 0, pulled = 0, timer = 0; const far = () => stage.offsetWidth * .20;
    const show = (x, y, p) => { me.ribbon.style.transform = `translate(${x * .35}px, ${y * .35}px) rotate(${x * .02}deg) scale(${1 + p * .05})`; me.body.style.transform = `rotate(${x * .012 + (p > .1 ? Math.sin(performance.now() / 28) * p * .5 : 0)}deg)`; };
    const off = (x, y) => { if (me.step !== 'bow') return; clearInterval(timer); me.step = 'paper'; g.remove(); me.body.style.transform = ''; sound.ribbon(); const l = Math.hypot(x, y) || 1, W = stage.offsetWidth; me.ribbon.animate([{ transform: me.ribbon.style.transform || 'none', opacity: 1 }, { transform: `translate(${x / l * W * .5}px, ${y / l * W * .3 - W * .12}px) rotate(${x < 0 ? -34 : 34}deg) scale(1.05, .8)`, opacity: 1, offset: .5 }, { transform: `translate(${x / l * W * .8}px, ${W * .8}px) rotate(${x < 0 ? -95 : 95}deg) scale(1, .6)`, opacity: 0 }], { duration: calm.matches ? 250 : 1000, easing: 'cubic-bezier(.3, .2, .6, 1)', fill: 'forwards' }); held.classList.add('tears'); say('Now the paper', 'tear it off: drag across it · or press space'); join(me.b.type).catch(() => {}); held.tabIndex = -1; held.focus({ preventScroll: true }); };
    const press = () => { start = performance.now(); clearInterval(timer); timer = setInterval(() => { if (near !== me) { clearInterval(timer); return; } pulled = Math.min(1, (performance.now() - start) / 1100); show(0, -pulled * 60, pulled); if (Math.random() < .35) sound.creak(pulled); if (pulled >= 1) off(.4, -1); }, 30); };
    g.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); g.setPointerCapture(e.pointerId); from = [e.clientX, e.clientY]; press(); });
    g.addEventListener('pointermove', e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1], d = Math.hypot(x, y); if (d > 14) { clearInterval(timer); show(x, y, Math.min(1, d / far())); if (Math.random() < .4) sound.creak(d / far()); if (d > far()) { from = null; off(x, y); } } });
    const let_ = () => { from = null; clearInterval(timer); if (me.step === 'bow') { me.ribbon.style.transform = me.body.style.transform = ''; } }; g.addEventListener('pointerup', let_); g.addEventListener('pointercancel', let_);
    g.addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); press(); } }); g.addEventListener('keyup', let_); g.addEventListener('blur', let_);
  }
  // the paper: a net of uneven pieces; what is torn off is cut out of the picture and flies on its own, printed on one side
  function shards(c, img) {
    const S = c.width = c.height = Math.round(Math.min(1100, stage.offsetWidth * Math.min(2, devicePixelRatio))), cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, S, S); const px = cx.getImageData(0, 0, S, S).data, solid = (x, y) => x >= 0 && y >= 0 && x < S && y < S && px[((y | 0) * S + (x | 0)) * 4 + 3] > 120;
    let x0 = S, x1 = 0, y0 = S, y1 = 0; for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x += 4) if (solid(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const rag = () => Math.random() - .5, w = (x1 - x0) / COLS, h = (y1 - y0) / ROWS, at = Array.from({ length: ROWS + 1 }, (_, j) => Array.from({ length: COLS + 1 }, (_, i) => [x0 + i * w + (i && i < COLS ? rag() * w * .75 : (i ? 6 : -6)), y0 + j * h + (j && j < ROWS ? rag() * h * .75 : (j ? 6 : -6))]));
    const edge = new Map(), ragged = (a, b) => { const key = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a], id = key.flat().join(); if (!edge.has(id)) { const [p, q] = key; edge.set(id, [1, 2, 3].map(n => [p[0] + (q[0] - p[0]) * n / 4 + rag() * w * .22, p[1] + (q[1] - p[1]) * n / 4 + rag() * h * .22])); } const m = edge.get(id); return key[0] === a ? m : [...m].reverse(); };
    const list = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const q = [at[j][i], at[j][i + 1], at[j + 1][i + 1], at[j + 1][i]], poly = q.flatMap((p, n) => [p, ...ragged(p, q[(n + 1) % 4])]), mx = q.reduce((a, p) => a + p[0], 0) / 4, my = q.reduce((a, p) => a + p[1], 0) / 4; if (poly.some(([x, y]) => solid(x, y)) || solid(mx, my)) list.push({ poly, x: mx, y: my, on: true });
    }
    const path = (g, poly, dx = 0, dy = 0) => { g.beginPath(); poly.forEach(([x, y], n) => (n ? g.lineTo(x - dx, y - dy) : g.moveTo(x - dx, y - dy))); g.closePath(); };
    return { S, list, left: () => list.filter(s => s.on).length,
      take(s) {      // out of the picture, onto a little sheet of its own (its back is plain)
        s.on = false; const xs = s.poly.map(p => p[0]), ys = s.poly.map(p => p[1]), a = Math.min(...xs) - 2, b = Math.min(...ys) - 2, W = Math.ceil(Math.max(...xs) - a + 3), H = Math.ceil(Math.max(...ys) - b + 3), front = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = front.getContext('2d'); path(g, s.poly, a, b); g.save(); g.clip(); g.drawImage(img, -a, -b, S, S); g.restore(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = '#fbf6ea'; g.lineWidth = 3.2; path(g, s.poly, a, b); g.stroke();
        const back = Object.assign(document.createElement('canvas'), { width: W, height: H }), k = back.getContext('2d'); k.drawImage(front, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#eee7d8'; k.fillRect(0, 0, W, H);
        cx.globalCompositeOperation = 'source-atop'; cx.strokeStyle = '#fbf6ea'; cx.lineWidth = 7; cx.lineJoin = 'round'; path(cx, s.poly); cx.stroke(); cx.globalCompositeOperation = 'destination-out'; path(cx, s.poly); cx.fill(); cx.lineWidth = 1.2; cx.stroke(); cx.globalCompositeOperation = 'source-over'; return { front, back };
      } };
  }
  function tear(me, x, y, dx, dy, reach) {      // in the window's px
    if (me.step !== 'paper') return; const r = stage.getBoundingClientRect(), k = me.paper.S / r.width, X = (x - r.x) * k, Y = (y - r.y) * k, hit = me.paper.list.filter(s => s.on && Math.hypot(s.x - X, s.y - Y) < reach * k); if (!hit.length) return;
    const v = Math.min(1500, Math.hypot(dx, dy) * 26), l = Math.hypot(dx, dy) || 1; for (const s of hit) fly(me, s, dx / l * v * .6 + (Math.random() - .5) * 340, dy / l * v * .5 - 160 - Math.random() * 260);
    sound.rip(Math.min(1, .35 + hit.length * .12), x / innerWidth); me.shake = Math.min(1, (me.shake ?? 0) + .25);
    if (me.paper.left() < me.paper.list.length * .24) { me.step = 'last'; const rest = me.paper.list.filter(s => s.on).sort((a, b) => a.y - b.y); rest.forEach((s, i) => later(120 + i * 22, () => { fly(me, s, (Math.random() - .5) * 260, -60 - Math.random() * 120); if (i % 5 === 0) sound.rip(.4, .5); })); later(120 + rest.length * 22 + 650, () => lid(me)); }
  }
  function fly(me, s, vx, vy) { const r = stage.getBoundingClientRect(), k = r.width / me.paper.S, sheet = me.paper.take(s); if (calm.matches) return; me.bits.push({ ...sheet, x: r.x + s.x * k, y: r.y + s.y * k, k, vx, vy, a: 0, va: (Math.random() - .5) * 9, f: 0, vf: 3 + Math.random() * 8, age: 0 }); }
  let stroke = null;
  held.addEventListener('pointerdown', e => { if (e.button || near?.step !== 'paper' || e.target.closest('.key')) return; stroke = [e.clientX, e.clientY]; tear(near, ...stroke, 0, 0, 34); });
  addEventListener('pointermove', e => { if (!stroke || !near) return; const dx = e.clientX - stroke[0], dy = e.clientY - stroke[1], d = Math.hypot(dx, dy); if (d < 10) return; const n = Math.ceil(d / 26); for (let i = 1; i <= n; i++) tear(near, stroke[0] + dx * i / n, stroke[1] + dy * i / n, dx, dy, 30); stroke = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { stroke = null; }); addEventListener('pointercancel', () => { stroke = null; });
  // the lid, the light, and what it is. Only now is it the player's
  async function lid(me) {
    if (me.step === 'lid') return; me.step = 'lid'; held.classList.remove('tears'); task.innerHTML = '';
    try { await unwrap(me.b.type); await welcome(me.b.type); } catch (err) { console.warn('the box:', err.message); if (near === me) say('The lid is stuck', 'no connection just now', [['try again', () => { me.step = 'last'; lid(me); }], ['put it back', putBack]]); return; }
    tellAll(); if (near !== me) { words(); lay(); return; }
    const pic = picture(portrait(me.b)).catch(() => null), l = stage.querySelector('.lid'); sound.lid(); me.glow = true;
    l.animate([{ transform: 'none' }, { transform: 'translateY(-5%) rotate(-1deg)', offset: .3 }, { transform: 'translate(34%, -52%) rotate(26deg)', opacity: 1, offset: .75 }, { transform: 'translate(62%, -30%) rotate(58deg)', opacity: 0 }], { duration: calm.matches ? 200 : 1500, easing: 'cubic-bezier(.45, 0, .5, 1)', fill: 'forwards' });
    later(calm.matches ? 100 : 420, () => { sound.light(); }); await pic; later(calm.matches ? 250 : 1250, () => { me.body.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(22%)' }], { duration: 700, fill: 'forwards' }); stage.querySelector('.shade').style.opacity = 0; reveal(me.b, true); });
  }
  const portrait = b => (THINGS[b.type] ? `../${THINGS[b.type]}/key.webp` : `../../devices/bodies/${b.type}/thumb-large.webp`);
  async function reveal(b, first) {
    const me = near, thing = (await join(b.type)).thing, face = thing ?? FACES[b.type], n = BOXES.indexOf(b) + 1; if (near !== me) return; near.step = 'found';
    found.innerHTML = `<img alt="" draggable="false" src="${new URL(portrait(b), HOME).href}"><div class="words"><div><h3>${face.model}</h3><div class="maker">${face.by ?? ''}</div><p>${face.blurb[0].toUpperCase() + face.blurb.slice(1)}.</p>${face.first ? `<p><em>Try first:</em> ${face.first}</p>` : ''}<div class="row"><button class="key go">${thing ? thing.go : 'put it on the rack'}</button><button class="key stay">${allOpen() ? 'back to the tree' : 'back to the others'}</button></div></div>
      <div class="receipt"><b>GIFT RECEIPT</b><span><em>present</em><em>no. ${n} of ${BOXES.length}, the ${b.name} box</em></span><span><em>from</em><em>Claude</em></span><span><em>paid with</em><em>${set ? 'another night' : 'one night'}</em></span><i></i><p>Not for you? Say so, in any words ("change the one from the ${b.name} box"), and it is changed or swapped for something else. No reason needed.</p><i></i><p>This slip stays in the box.</p></div></div>`;
    found.classList.add('on'); found.querySelector('.stay').addEventListener('click', putBack); found.querySelector('.go').addEventListener('click', () => { if (thing) { enter(); return; } close(); const to = land(b.type); to?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); to?.classList.add('arriving'); });
    (first ? found : found.querySelector('.go')).focus?.({ preventScroll: true }); if (first) setTimeout(() => found.querySelector('.go')?.focus({ preventScroll: true }), 1700);
  }

  // ---------- what flies ----------
  let then = 0; const cx = air.getContext('2d'), clear = () => cx.clearRect(0, 0, air.width, air.height);
  function run(now) {
    const me = near; if (!me || !open) return; requestAnimationFrame(run); const dt = Math.min(.05, (now - then) / 1000 || .016); then = now; const q = Math.min(1.5, devicePixelRatio), W = innerWidth, H = innerHeight; if (air.width !== Math.round(W * q) || air.height !== Math.round(H * q)) { air.width = Math.round(W * q); air.height = Math.round(H * q); }
    cx.setTransform(1, 0, 0, 1, 0, 0); clear(); cx.scale(q, q);
    if (me.shake > .01 && me.body && me.step !== 'found') { me.shake *= Math.exp(-dt * 7); me.body.style.transform = `rotate(${(Math.sin(now / 24) * me.shake * 1.1).toFixed(2)}deg)`; }
    if (me.glow && me.top && !calm.matches) {      // light out of the open box: soft rays that turn slowly, and gold dust
      me.light = Math.min(1, me.light + dt * .9); me.far = (me.far ?? 0) + dt; const fade = me.step === 'found' ? Math.max(.22, 1 - (me.gone = (me.gone ?? 0) + dt) * .5) : 1, r = stage.getBoundingClientRect(), X = r.x + r.width * me.top[0], Y = r.y + r.height * (me.top[1] + .03), s = me.light * me.light * (3 - 2 * me.light) * fade; cx.globalCompositeOperation = 'lighter';
      const R = Math.max(W, H) * (.35 + .4 * s), g = cx.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(255, 226, 160, ${.60 * s})`); g.addColorStop(.25, `rgba(255, 180, 90, ${.22 * s})`); g.addColorStop(1, 'rgba(255, 150, 70, 0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * .27 + Math.sin(me.far * .5 + i * 2.1) * .12, w = .035 + .03 * Math.sin(i * 7.3 + me.far * .8), L = R * (.9 + .3 * Math.sin(i * 3.7)), ray = cx.createLinearGradient(X, Y, X + Math.cos(a) * L, Y + Math.sin(a) * L); ray.addColorStop(0, `rgba(255, 232, 180, ${.20 * s})`); ray.addColorStop(1, 'rgba(255, 200, 120, 0)'); cx.fillStyle = ray; cx.beginPath(); cx.moveTo(X, Y); cx.lineTo(X + Math.cos(a - w) * L, Y + Math.sin(a - w) * L); cx.lineTo(X + Math.cos(a + w) * L, Y + Math.sin(a + w) * L); cx.fill(); }
      if (me.sparks.length < 150 && (me.gone ?? 0) < 2.5) for (let i = 0; i < 3; i++) me.sparks.push({ x: X + (Math.random() - .5) * r.width * .3, y: Y, vx: (Math.random() - .5) * 130, vy: -110 - Math.random() * 380, age: 0, life: 1.2 + Math.random() * 2.2, s: 1 + Math.random() * 2.4, w: Math.random() * 9 });
      for (const p of me.sparks) { p.age += dt; p.vy *= Math.exp(-dt * 1.1); p.vy += 34 * dt; p.vx *= Math.exp(-dt * .8); p.x += (p.vx + Math.sin(p.w + now / 400) * 16) * dt; p.y += p.vy * dt; const k = Math.max(0, 1 - p.age / p.life) * (.55 + .45 * Math.sin(now / 70 + p.w)); cx.fillStyle = `rgba(255, ${200 + p.s * 14 | 0}, 130, ${k})`; cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 7); cx.fill(); } me.sparks = me.sparks.filter(p => p.age < p.life); cx.globalCompositeOperation = 'source-over';
    }
    for (const b of me.bits) { b.age += dt; b.vy += 900 * dt; const drag = Math.exp(-dt * (1.3 + Math.abs(Math.cos(b.f)) * 1.8)); b.vx *= drag; b.vy *= drag; b.x += (b.vx + Math.sin(b.f * .7) * 60) * dt; b.y += b.vy * dt; b.a += b.va * dt; b.f += b.vf * dt; const flip = Math.cos(b.f), im = flip > 0 ? b.front : b.back; cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.scale(b.k, b.k * Math.max(.06, Math.abs(flip))); cx.globalAlpha = Math.min(1, Math.max(0, 3.4 - b.age)); cx.drawImage(im, -im.width / 2, -im.height / 2); cx.restore(); }
    me.bits = me.bits.filter(b => b.y < H + 80 && b.age < 3.4);
  }

  // ---------- coming and going ----------
  addEventListener('keydown', e => {
    if (!open) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (near && !['last', 'lid'].includes(near.step)) putBack(); else if (!near) close(); return; }
    if (near?.step === 'paper' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); const on = near.paper.list.filter(s => s.on), s = on[Math.random() * on.length | 0], r = stage.getBoundingClientRect(), k = r.width / near.paper.S; if (s) tear(near, r.x + s.x * k, r.y + s.y * k, (Math.random() - .5) * 40, -20, 62); return; }
    if (e.code === 'Tab') return;
    if (!e.target.closest?.('#tree button')) { e.stopImmediatePropagation(); if (e.code === 'Space') e.preventDefault(); } else if (e.code !== 'Space' && e.code !== 'Enter') e.stopImmediatePropagation(); else if (e.target.closest('.grip') == null) { e.stopPropagation(); }
  }, true);
  async function show() {
    if (open || !backdrop.scene.apart) return; open = true; if (setNow() !== set) pick(setNow()); shown(false); el.hidden = false; tellAll();
    try { place ??= await (await fetch(new URL('place.json', HOME))).json(); } catch (err) { console.warn('the tree:', err.message); close(); return; }
    words(); lay(); requestAnimationFrame(() => el.classList.add('open')); $('.leave').focus({ preventScroll: true });
  }
  function close() { if (!open || ['last', 'lid'].includes(near?.step)) return; if (near) putBack(); open = false; el.classList.remove('open'); backdrop.tell({ over: null }); setTimeout(() => { if (!open) el.hidden = true; }, 450); shown(true); document.querySelector('#treekey:not([hidden]), #scene')?.focus({ preventScroll: true }); }
  return { show, close, get open() { return open; } };
}
