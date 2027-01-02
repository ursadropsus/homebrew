// The brush: painting the studio by hand. PAINT on the scene plate takes out a palette; then the mouse is a brush (right button: the rag)
// until it is put away. The paint itself is devices/paintwork.js. What a module wears is opts.paint, a list of strokes as text, so undo,
// saving, codes and files carry it; the pictures here are only ever made from that list.
// Whatever else can be painted (mixer strips, their covers, keys and knobs of the top bar, the rails) is a THING too, its strokes are in studio.paint.
// A stroke also paints what is loose on a thing: knobs (which take it along as they turn: live-worker.js) and pictures lying on it (a guitar, a boot, a lid).
import { PAINTS, SIZES, ROW, NAMES, sizeCode, FULL, Hand, Coat, ground, plain, blob, canPaint, read, letter } from '../../devices/paintwork.js';

const LOOSE = '.cellbars, .fdbow, .bcthing > img, .ppset, .khfront, .khhead, .khbow, .guitar, .tapper > img, .furnace > img, .grate, .pianolid > img, .footpic, .rv-lower, .rv-upper, .ram > img, .heartcap, .shuttle, .fatcap, .lambcharm > img';      // pictures that lie on a body
const art = f => new URL(`../../devices/bodies/${f}.webp`, import.meta.url).href, STEEL = 480, LONGBAR = 1900;      // px: how often the rails repeat · how far a stroke's numbers reach
const GLASS = 'hb-screen, hb-ribbon, hb-grid, textarea, .widekey > canvas:not(.coat)';      // stays clean: you couldn't read or play it any more
const tintOf = p => PAINTS[p].show?.[1] ?? (PAINTS[p].ramp ? `rgb(${PAINTS[p].ramp[2].map(v => Math.round(v * 255))})` : '#fff');
// the palette, for the brush here and for the pottery wheel: el, set({ paint, size }); wheel = a key that goes there, and the PAINT knob (how much of the paint is heard)
export function palette({ paint = 1, size = 1, say, pick, done, wheel = null }) {
  const box = document.createElement('section'); box.className = 'paintbox'; box.setAttribute('aria-label', 'palette');
  const spot = i => { const a = Math.PI * (1.02 + (i - 1) / (PAINTS.length - 2) * 1.12); return `left:${(190 + Math.cos(a) * 138).toFixed(0)}px;top:${(110 + Math.sin(a) * 68).toFixed(0)}px`; };
  box.innerHTML = `<i class="wood"></i><i class="hole"></i>${PAINTS.map((p, i) => (i ? `<button class="dab" data-paint="${i}" aria-label="${p.name}" title="${p.name}${p.tip ? ': ' + p.tip : ''}" style="${spot(i)}"><canvas width="104" height="96"></canvas></button>` : '')).join('')}
    <div class="brushes">${ROW.map(i => `<button data-size="${i}" aria-label="${NAMES[i]} brush" title="${NAMES[i]} brush ([ and ])"><i style="--r:${[6, 11, 17, 2.5][i]}px"></i></button>`).join('')}</div>
    <button class="rag" data-paint="0" title="${PAINTS[0].tip}">rag</button>${wheel ? '<button class="towheel" title="a pottery wheel that turns with the beat: paint a pot, a vase, a lamp">wheel</button><div class="paintheard" data-knob="paint.sound"></div>' : ''}<button class="done" title="put the brush away (esc)">done</button>`;
  const set = p => { paint = p.paint ?? paint; size = p.size ?? size; for (const b of box.querySelectorAll('[data-paint]')) b.setAttribute('aria-pressed', +b.dataset.paint === paint); for (const b of box.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', +b.dataset.size === size); pick({ paint, size }); };
  box.querySelectorAll('.dab').forEach(b => blob(b.firstElementChild, +b.dataset.paint)); queueMicrotask(() => set({}));
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.paint) { set({ paint: +b.dataset.paint }); say('paint', PAINTS[paint].name, 1200); } else if (b.dataset.size) set({ size: +b.dataset.size }); else if (b.classList.contains('towheel')) wheel({ paint, size }); else done(); });
  // the palette is held where you like it
  box.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button, .paintheard')) return; const r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; box.setPointerCapture(e.pointerId);
    const move = q => Object.assign(box.style, { left: Math.max(-60, Math.min(innerWidth - 120, q.clientX - dx)) + 'px', top: Math.max(60, Math.min(innerHeight - 80, q.clientY - dy)) + 'px', right: 'auto', bottom: 'auto' }), up = () => { box.removeEventListener('pointermove', move); };
    box.addEventListener('pointermove', move); box.addEventListener('pointerup', up, { once: true }); box.addEventListener('pointercancel', up, { once: true }); });
  return { el: box, set };
}
export function createPaint({ studio, els, rack, backdrop, button, say, fit, busy, wheel, dials }) {
  const coats = new Map(), grounds = new Map(), reliefs = new Map();      // by module · by picture · by address
  let on = false, pal = null, box = null, ring = null, paint = 1, size = 1, hands = null, last = null, frame = 0;

  // ---------- things: { id, el, inst (a module), kind, z } ----------
  const shellOf = el => el?.querySelector(':scope > .shell'), bar = document.querySelector('.bar'), plate = document.querySelector('.scenebar'), mixer = document.querySelector('#mixer'), wrap = rack.parentElement;
  const strips = document.createElement('div'), sheets = {}; strips.className = 'steelwork'; strips.setAttribute('aria-hidden', 'true');
  const sheet = (id, into, css) => { const e = sheets[id] ??= Object.assign(document.createElement('div'), { className: 'sheet' }); if (e.css !== css) e.style.cssText = e.css = css; if (e.parentElement !== into) into.prepend(e); return e; };
  function things() {
    const all = new Map(), add = (id, el, kind, more) => all.set(id, { id, el, kind, z: 1, ...more });
    for (const [id, el] of els) if (shellOf(el) && studio.inst.has(id)) add(id, el, 'body', { inst: studio.inst.get(id), z: fit.k, inside: wrap });
    for (const el of mixer.querySelectorAll('.strip')) if (shellOf(el)) add(el.dataset.row ?? el.dataset.bus ?? 'cover' + [...el.parentElement.children].indexOf(el), el, 'body', { inside: mixer });
    for (const el of mixer.querySelectorAll('.widekey')) add('desk' + el.dataset.desk, el, 'body', { inside: mixer });
    if (strips.parentElement !== rack) rack.prepend(strips);
    const n = Math.ceil(rack.offsetHeight / STEEL); add('head', sheet('head', rack, 'left:0;top:-10px;width:1080px;height:34px'), 'steel', { z: fit.k, inside: wrap });
    for (let i = 0; i < n; i++) add('rack' + i, sheet('rack' + i, strips, `left:0;top:${i * STEEL}px;width:1080px;height:${STEEL}px`), 'steel', { z: fit.k, inside: wrap });
    const w = bar.offsetWidth + 34, long = Math.min(w - 194, LONGBAR);
    for (const [id, x, wide] of [['bar', 0, long], ['barmid', LONGBAR, w - 194 - LONGBAR], ['barend', w - 194, 194]]) if (wide > 0) add(id, sheet(id, bar, `left:${x - 10}px;top:-8px;width:${wide}px;height:84px`), 'bar', { x, wide });
    add('scenebar', plate, 'nine');
    for (const el of document.querySelectorAll('.bar .dial, .scenebar .dial')) if (shellOf(el)) add('dial' + el.dataset.knob.replace(/\W/g, ''), el, 'body');
    for (const el of document.querySelectorAll('.bar .key[id], .scenebar .key[id]')) if (!el.closest('.guard')) add('key' + el.id, el, 'nine');
    return all;
  }
  const listOf = t => { const l = t.inst ? t.inst.opts.paint : studio.paint[t.id]; return Array.isArray(l) ? l : []; };
  const setList = (t, l) => { if (t.inst) { if (l) t.inst.opts.paint = l; else { delete t.inst.opts.paint; delete t.inst.opts.cover; studio.strokes(); } } else if (l) studio.paint[t.id] = l; else delete studio.paint[t.id]; };

  // ---------- what a thing needs to be painted ----------
  // where its picture lies (from its element's corner), and what that picture is called: another name, another ground
  function placeOf(t) {
    const { el } = t;
    if (t.kind === 'body') { const shell = shellOf(el), front = el.querySelector(':scope > .front'), left = parseFloat(shell.style.left), top = parseFloat(shell.style.top); return { shell, front, left, top, w: parseFloat(shell.style.width), h: parseFloat(shell.style.height), src: shell.src, at: front ? [Math.round(front.offsetLeft - left), Math.round(front.offsetTop - top + +(front.dataset.solid ?? 0))] : [0, 0] }; }
    if (t.kind === 'nine') { const cap = el === plate ? 3 : +(getComputedStyle(el).getPropertyValue('--cap').match(/body-(\d)/)?.[1] ?? 0); return { front: el === plate ? null : el, left: -4, top: -6, w: el.offsetWidth + 10, h: el.offsetHeight + 10, cap, src: `nine ${cap}`, stretch: true }; }
    const w = parseFloat(el.style.width), h = parseFloat(el.style.height); return { left: 0, top: 0, w, h, src: t.kind === 'bar' ? `bar ${t.x} ${w} ${t.id}` : t.id === 'head' ? 'head' : 'rails' };
  }
  const pictures = new Map(), picture = src => { if (!pictures.has(src)) { const i = new Image(); i.src = src; pictures.set(src, i.decode().then(() => i, err => { pictures.delete(src); throw err; })); } return pictures.get(src); };
  async function groundOf(t, p) {
    const { el } = t, key = p.stretch ? `${p.src} ${p.w} ${p.h}` : p.src; if (grounds.has(key)) return grounds.get(key);
    const made = (async () => {
      if (t.kind === 'body') { const pic = await picture(p.src), r = p.shell.getBoundingClientRect(), z = r.width / p.w || 1, bare = [...el.querySelectorAll(GLASS)].map(e => { const b = e.getBoundingClientRect(), w = b.width / z + 2, h = b.height / z + 2, c = getComputedStyle(e).borderTopLeftRadius, round = parseFloat(c) || 0; return [(b.left - r.left) / z - 1, (b.top - r.top) / z - 1, w, h, Math.min(w / 2, h / 2, c.includes('%') ? round / 100 * Math.min(w, h) : round && round + 1)]; }).filter(b => b[2] > 4 && b[2] * b[3] < p.w * p.h * .7); return ground(pic, p.w, p.h, bare); }
      if (t.kind === 'steel') return ground(await picture(art(t.id === 'head' ? 'rack/head' : 'rack/rails')), p.w, p.h);
      // put together as the page does it: the bar from its long picture, a key by stretching its middle
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(p.w * 2); c.height = Math.round(p.h * 2);
      if (t.kind === 'bar') { const pic = await picture(art('bar/body')); x.drawImage(pic, t.id === 'barend' ? pic.naturalWidth - c.width : t.x * 2, 0, c.width, c.height, 0, 0, c.width, c.height); }
      else { const pic = await picture(art('key/body-' + p.cap)), W = pic.naturalWidth, H = pic.naturalHeight, cuts = (n, a, b) => [[0, a], [a, n - a - b], [n - b, b]]; const X = cuts(W, 20, 24), Y = cuts(H, 24, 20), U = cuts(c.width, 20, 24), V = cuts(c.height, 24, 20); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) x.drawImage(pic, X[i][0], Y[j][0], X[i][1], Y[j][1], U[i][0], V[j][0], U[i][1], V[j][1]); }
      return ground(c, p.w, p.h);
    })();
    grounds.set(key, made); made.catch(() => grounds.delete(key)); return made;
  }

  // ---------- what is loose on it: { i (its number in a stroke), value() → 0..1 how far it is turned, map(value) → place on the thing → place on the part, coat } ----------
  const plains = new Map(), plainOf = (size, color) => { const k = size + color; if (!plains.has(k)) plains.set(k, plain(size, size, /^#[\da-f]{6}$/i.test(color ?? '') ? color : '#8a8a8a')); return plains.get(k); };
  async function partsOf(t, p) {
    const out = [], { skin } = t.el;
    if (skin) {
      const { L, lift } = skin, M = L.margin;
      const knob = (id, x, y, high, size, color, value = () => 0, move = () => [0, 0, 0]) => { size = Math.ceil(size); const [a, b] = lift(high), cx = M.left + x + a, cy = M.top + y + b, turned = v => { const [dx, dy, w] = move(v), c = Math.cos(w), s = Math.sin(w); return { X: cx + dx, Y: cy + dy, c, s }; };
        out.push({ i: out.length, id, size, skin, g: plainOf(size, color), value, reach(v, [x, y], R) { const q = turned(v); return Math.hypot(x - q.X, y - q.Y) < R + size / 2; }, map(v) { const q = turned(v); return ([x, y]) => { const dx = x - q.X, dy = y - q.Y; return [q.c * dx + q.s * dy + size / 2, q.c * dy - q.s * dx + size / 2]; }; } }); };
      for (const k of L.knobs) { const { r, h, travel, long = 0, across } = L.kinds[k.kind], way = v => travel * (v - .5); knob('k:' + k.id, k.x, k.y, h, travel ? Math.max(long, r * 2) + 10 : r * 2.6 + 4, L.colors[k.color], () => skin.norm[k.id] ?? 0, travel ? v => (across ? [way(v), 0, 0] : [0, -way(v), 0]) : v => [0, 0, (L.sweep[0] + L.sweep[1] * v) * Math.PI / 180]); }
      for (const q of L.pushes ?? []) knob('p:' + q.id, q.x, q.y, q.up, Math.max(q.w, q.h) + 8, L.colors[q.color]);
      if (L.switch) knob('s:', L.switch.x, L.switch.y, L.switch.up, L.switch.r * 2 + 8, L.colors.metal);
    }
    const front = p.shell && p.front, flat = front ? [...front.querySelectorAll(LOOSE)] : [];
    await Promise.all(flat.map(async (e, j) => {
      const box = [0, 0, 0, 0]; let q = e, sized = false; for (; q && q !== front; q = q.parentElement) { box[0] += parseFloat(q.style.left) || 0; box[1] += parseFloat(q.style.top) || 0; if (!sized && parseFloat(q.style.width)) { box[2] = parseFloat(q.style.width); box[3] = parseFloat(q.style.height); sized = true; } }
      if (!sized) return; box[0] += front.offsetLeft - p.left; box[1] += front.offsetTop - p.top;
      const img = e.tagName === 'IMG', src = e.bare ??= img ? e.src : getComputedStyle(e).backgroundImage.match(/url\("?(.+?)"?\)/)?.[1]; if (!src) return;
      const pic = await picture(src), g = grounds.get(src) ?? ground(pic, box[2], box[3]); grounds.set(src, g);
      const lid = e.closest('.pianolid'), hinge = front.offsetTop - p.top + (lid ? parseFloat(lid.style.transformOrigin.split(' ')[1]) : 0), L = skin?.L;
      const lean = v => { if (!lid) return [0, 1]; const a = 112 * (1 - (1 - v) ** 2.4) * Math.PI / 180, k = Math.cos(a) + L.view.top * Math.sin(a); return [-L.view.side * Math.sin(a), Math.abs(k) < .02 ? .02 : k]; };      // as in pianos.js
      out.push({ i: 63 - j, e, img, src, pic, g, value: () => (lid ? t.inst.p.lid.value : 0), map(v) { const [slant, tall] = lean(v); return ([x, y]) => { const Y = (y - hinge) / tall; return lid ? [x - slant * Y - box[0], hinge + Y - box[1]] : [x - box[0], y - box[1]]; }; },
        reach(v, at, R) { const [x, y] = this.map(v)(at); return x > -R && y > -R && x < box[2] + R && y < box[3] + R; },
        // in sight, and where it belongs: a shutter that is up is not there
        there(r, z) { if (!e.checkVisibility({ opacityProperty: true })) return false; if (lid) return true; const b = e.getBoundingClientRect(); return Math.abs((b.left + b.width / 2 - r.left) / z - box[0] - box[2] / 2) < 8 && Math.abs((b.top + b.height / 2 - r.top) / z - box[1] - box[3] / 2) < 8; } });
    }));
    return out;
  }
  const shot = (c, use) => c.toBlob(b => { if (b) use(URL.createObjectURL(b)); }, 'image/webp', .95);
  // the paint on a part, as it is now. A picture has it on a canvas above it while it is painted, then it goes into the picture itself, so it moves with it
  function showPart(q) {
    const c = q.coat; if (!c || (q.e ? false : !c.news)) return; c.news = null;
    if (!q.e) { q.skin.wear({ [q.id]: { size: q.size, w: c.canvas.width, data: c.color.getImageData(0, 0, c.canvas.width, c.canvas.width).data } }); return; }
    const s = c.canvas.style, f = getComputedStyle(q.e); if (!c.canvas.isConnected) { c.canvas.className = 'loosecoat'; q.e.after(c.canvas); picked(q, q.src); } Object.assign(s, { left: q.e.offsetLeft + 'px', top: q.e.offsetTop + 'px', width: q.e.offsetWidth + 'px', height: q.e.offsetHeight + 'px', transform: f.transform, transformOrigin: f.transformOrigin });
  }
  const picked = (q, src) => { const old = q.now; q.now = src === q.src ? null : src; if (q.img) q.e.src = src; else q.e.style.backgroundImage = `url("${src}")`; if (old) setTimeout(() => URL.revokeObjectURL(old), 4000); };
  function bake(q) {
    const c = q.coat; if (!c || !q.e) return; const turn = q.turn = (q.turn ?? 0) + 1, k = document.createElement('canvas'); k.width = c.g.W; k.height = c.g.H; const x = k.getContext('2d'); x.drawImage(q.pic, 0, 0); x.drawImage(c.canvas, 0, 0);
    shot(k, async url => { await Object.assign(new Image(), { src: url }).decode().catch(() => {}); if (q.turn !== turn || !q.coat) { URL.revokeObjectURL(url); return; } picked(q, url); requestAnimationFrame(() => requestAnimationFrame(() => { if (q.turn === turn) c.canvas.remove(); })); });
  }
  function strip(q) { if (!q.coat) return; q.turn = (q.turn ?? 0) + 1; if (q.e) { q.coat.canvas.remove(); if (q.now) picked(q, q.src); } else q.skin.wear({ [q.id]: null }); q.coat = null; }
  // pieces of the body's own picture that move (a cone, a chord key): away while the hand is there, then cut from the painted one
  const cutsOf = c => (c.cuts ??= c.p.shell ? [...c.el.querySelectorAll('.front *')].filter(e => e.style.backgroundImage.includes(c.src)) : []);
  function recut(c) {
    const all = cutsOf(c); if (!all.length) return; const turn = c.cutting = (c.cutting ?? 0) + 1, k = document.createElement('canvas'); k.width = c.g.W; k.height = c.g.H; const x = k.getContext('2d');
    picture(c.src).then(pic => { x.drawImage(pic, 0, 0); x.drawImage(c.canvas, 0, 0); shot(k, async url => { await Object.assign(new Image(), { src: url }).decode().catch(() => {}); if (c.cutting !== turn || coats.get(c.t.id) !== c) { URL.revokeObjectURL(url); return; } for (const e of all) e.style.backgroundImage = `url("${url}")`; if (c.cutout) URL.revokeObjectURL(c.cutout); c.cutout = url; }); });
  }
  // a module's own relief as numbers: four fronts side by side
  const reliefOf = url => { if (!reliefs.has(url)) reliefs.set(url, fetch(url).then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(b => {
    const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, b.width, b.height).data, data = new Uint8Array(b.width * b.height); for (let i = 0; i < data.length; i++) data[i] = d[i * 4]; return { w: b.width / 4, h: b.height, data }; }).catch(() => { reliefs.delete(url); return null; })); return reliefs.get(url); };

  // ---------- coats ----------
  // everything a coat is made of can change under it (a PIANO's other body): then it is made again
  const same = (c, t) => { if (c.el !== t.el) return false; const p = placeOf(t); return c.src === p.src && (p.stretch ? c.p.h === p.h : c.p.w === p.w); };
  async function dress(t) {      // → the coat of a thing, bare at first; its canvas goes in when there is something on it
    const { el } = t, p = placeOf(t); if (p.w < 12 || p.h < 12) return null; const g = await groundOf(t, p), url = t.inst && p.front?.dataset.relief, base = url ? await reliefOf(url) : null, parts = await partsOf(t, p);
    if (!el.isConnected || (t.inst && els.get(t.id) !== el) || placeOf(t).src !== p.src) return null;
    const c = new Coat(g); Object.assign(c, { t, el, src: p.src, url, base, at: p.at, p, parts, labels: new Map(), key: `${url}#${t.id}.${++made}` }); c.canvas.className = 'coat'; c.canvas.setAttribute('aria-hidden', 'true');
    Object.assign(c.canvas.style, { left: p.left + 'px', top: p.top + 'px', width: p.stretch ? 'calc(100% + 10px)' : p.w + 'px', height: p.h + 'px' }); return c;
  }
  // a whole stroke from its text; what it reached besides the body is written behind the dot
  function lay(c, text) {
    const s = read(text), go = (coat, f, far) => { coat.start(s.paint, s.size, s.dice, ...f(s.places[0]), far); for (const p of s.places.slice(1)) coat.go(...f(p)); coat.end(); };
    go(c, p => p, false); c.done.push(text);
    if (s.all) for (const [i, v] of s.parts) { const q = c.parts.find(q => q.i === i); if (!q || (!s.paint && !q.coat)) continue; go(q.coat ??= new Coat(q.g, !q.e), q.map(v), true); q.coat.used = true; }
  }
  let made = 0;
  const put = c => { if (!c.canvas.isConnected) { if (c.p.shell) c.p.shell.after(c.canvas); else c.el.prepend(c.canvas); } };
  function wear(c) {      // on the thing, in place of the one it had
    const old = coats.get(c.t.id); if (old && old !== c) off(old); coats.set(c.t.id, c); put(c); shine(c, true);
  }
  function off(c) {
    c.canvas.remove(); for (const q of c.parts) strip(q); c.cutting = (c.cutting ?? 0) + 1; for (const e of cutsOf(c)) e.style.backgroundImage = `url("${c.src}")`;
    for (const [e, [color, shadow]] of c.labels) { e.style.color = color; e.style.textShadow = shadow; } c.labels.clear(); if (c.base) backdrop.coat({ key: c.key, gone: true }); if (coats.get(c.t.id) === c) coats.delete(c.t.id); if (c.t.kind === 'steel') farSteel();
  }
  // the rack from far away (pullback.js) is made of pieces with the rails as their background: painted rails need a picture
  let steelWait = 0; const steelPics = new Map();
  function farSteel() {
    clearTimeout(steelWait); steelWait = setTimeout(async () => {
      const all = [...coats.values()].filter(c => c.t.kind === 'steel' && c.done.length), layers = []; let head = '';
      for (const c of all) { const had = steelPics.get(c); if (had?.n !== c.done.length || had.last !== c.done.at(-1)) { const url = await new Promise(ok => shot(c.canvas, ok)); if (had) URL.revokeObjectURL(had.url); steelPics.set(c, { url, n: c.done.length, last: c.done.at(-1) }); } const { url } = steelPics.get(c); if (c.t.id === 'head') head = `url("${url}") 0 0 / 1080px 34px no-repeat`; else layers.push(`url("${url}") 0 ${+c.t.id.slice(4) * STEEL}px / 1080px ${STEEL}px no-repeat`); }
      for (const [c, { url }] of [...steelPics]) if (!all.includes(c)) { URL.revokeObjectURL(url); steelPics.delete(c); }
      if (layers.length) rack.style.setProperty('--painted', [...layers, 'var(--steel)'].join(', ')); else rack.style.removeProperty('--painted'); if (head) rack.style.setProperty('--headpaint', head); else rack.style.removeProperty('--headpaint');
    }, 500);
  }
  // tell the light
  function shine(c, whole = false) {
    if (!c.base || coats.get(c.t.id) !== c) return;
    const part = c.relief(c.base, c.at, whole); if (part) backdrop.coat({ key: c.key, w: c.base.w, h: c.base.h, ...part });
  }
  backdrop.coated(() => { const all = []; for (const c of coats.values()) if (c.base) { const part = c.relief(c.base, c.at, true); if (part) all.push({ key: c.key, w: c.base.w, h: c.base.h, ...part }); } return all; });

  // names stay readable: dark on light paint, light on dark
  function names(c) {
    if (!c.p.front) return;
    const s = document.createElement('canvas'), k = .5; s.width = Math.ceil(c.p.w * k); s.height = Math.ceil(c.p.h * k); const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(c.canvas, 0, 0, s.width, s.height);
    const r = c.canvas.getBoundingClientRect(), z = r.width / c.p.w || 1, walk = document.createTreeWalker(c.p.front, NodeFilter.SHOW_TEXT), seen = new Set();
    while (walk.nextNode()) {
      const e = walk.currentNode.parentElement; if (seen.has(e) || !walk.currentNode.textContent.trim() || e.closest(`${GLASS}, select, .val`) || (e.closest('button') ?? c.el) !== c.el) continue; seen.add(e);
      const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
      const X = Math.max(0, Math.floor((b.left - r.left) / z * k)), Y = Math.max(0, Math.floor((b.top - r.top) / z * k)), d = x.getImageData(X, Y, Math.max(1, Math.round(b.width / z * k)), Math.max(1, Math.round(b.height / z * k))).data; let l = 0, a = 0;
      for (let i = 0; i < d.length; i += 4) { l += (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) * d[i + 3]; a += d[i + 3]; }
      const covered = a / (d.length / 4) / 255, was = c.labels.get(e);
      if (covered < .45) { if (was) { [e.style.color, e.style.textShadow] = was; c.labels.delete(e); } continue; }
      if (!was) c.labels.set(e, [e.style.color, e.style.textShadow]);
      const light = l / a > 90; e.style.color = light ? '#180d1c' : '#fff3d6'; e.style.textShadow = light ? '0 0 2px rgba(255,240,205,.75), 0 0 4px rgba(255,240,205,.6)' : '0 0 2px rgba(10,6,20,.8), 0 1px 3px rgba(10,6,20,.7)';
    }
  }

  // ---------- the rack's list and what is painted, brought together: after loading, undo, a code ----------
  let running = false, again = false;
  async function sync() {
    if (running) { again = true; return; } running = true;
    try {
      do {
        again = false; const all = things();
        for (const id of Object.keys(studio.paint)) if (/^ch\d+$/.test(id) && !studio.channels.some(c => c.id === id)) delete studio.paint[id];      // a channel that is gone takes its paint along
        for (const [id, c] of [...coats]) if (all.get(id)?.el !== c.el) off(c);
        for (const t of all.values()) {
          const list = listOf(t); let c = coats.get(t.id); if (hands?.has(t.id) || coming.has(t.id)) continue;
          if (!list.length) { if (c && c.done.length) off(c); continue; }
          const fits = c && same(c, t); if (fits) put(c);
          if (fits && c.done.length === list.length && c.done.at(-1) === list.at(-1)) continue;
          if (!canPaint()) return;
          const fresh = !(fits && c.done.length < list.length && c.done.every((s, i) => s === list[i])); if (fresh) c = await dress(t); if (!c) { continue; }
          let at = performance.now(); for (const s of list.slice(c.done.length)) { lay(c, s); if (performance.now() - at > 9) { await new Promise(r => setTimeout(r)); at = performance.now(); } }      // many strokes: a little at a time, unseen until all are there
          if (!t.el.isConnected || (t.inst && !studio.inst.has(t.id))) continue;
          if (fresh) wear(c); else shine(c); dry(c);
        }
      } while (again);
    } catch (err) { console.warn('paint:', err); } finally { running = false; }
  }
  // how much of a module is painted, 0..1: for its sound (studio.strokes)
  function cover(c) {
    if (!c.t.inst) return; const k = document.createElement('canvas'), w = k.width = 64, h = k.height = Math.max(8, Math.round(64 * c.p.h / c.p.w)), x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(c.canvas, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, { g } = c; let on = 0, all = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (g.mask[Math.floor((j + .5) / h * g.H) * g.W + Math.floor((i + .5) / w * g.W)] > 128) { all++; on += d[(j * w + i) * 4 + 3] / 255; }
    c.cover = all ? +(on / all).toFixed(2) : 0;
  }
  // it is written into the rack with the stroke; paint from before there was a sound to it: once the knob is turned up
  function tell() { if (!studio.heard.base) return; let n = 0; for (const c of coats.values()) if (c.t.inst && c.cover != null && c.t.inst.opts.cover == null) { c.t.inst.opts.cover = c.cover; n++; } if (n) studio.strokes(); }
  studio.heard.on(tell);
  // the hand is off: everything that is made from the finished paint
  function dry(c) { names(c); cover(c); tell(); for (const q of c.parts) if (q.coat) { showPart(q); bake(q); } recut(c); if (c.t.kind === 'steel') farSteel(); }
  studio.addEventListener('change', () => queueMicrotask(sync)); studio.addEventListener('links', () => queueMicrotask(sync));
  // keys come, go and get other words; the bar is as wide as the window
  let soon = 0; const later = () => { if (!Object.keys(studio.paint).length) return; clearTimeout(soon); soon = setTimeout(sync, 60); };
  const eye = new MutationObserver(ms => { if (ms.some(m => m.type === 'attributes' ? m.target.matches('.key') : [...m.removedNodes].some(n => n.className === 'coat'))) later(); }); for (const e of [bar, plate]) eye.observe(e, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'aria-pressed'] });
  addEventListener('resize', later); new ResizeObserver(later).observe(rack);

  // ---------- painting ----------
  const inside = (e, c) => { const r = c.spot ??= rectOf(c); return [(e.clientX - r.left) / r.zx, (e.clientY - r.top) / r.zy]; };
  const rectOf = c => { const e = c.el.getBoundingClientRect(), z = c.t.z, w = c.p.stretch ? e.width + 10 : c.p.w * z; return { left: e.left + c.p.left * z, top: e.top + c.p.top * z, zx: w / c.p.w, zy: z }; };
  const within = (e, b, R = 0) => e.clientX > b.left - R && e.clientX < b.right + R && e.clientY > b.top - R && e.clientY < b.bottom + R;
  // where everything is, looked up once per stroke: nothing moves meanwhile
  const scan = () => [...things().values()].map(t => ({ t, b: t.el.getBoundingClientRect(), clip: t.inside?.getBoundingClientRect() })).filter(q => q.b.width > 4 && q.b.height > 4);
  const near = (e, size, all) => all.filter(({ t, b, clip }) => within(e, b, size * t.z) && (!clip || within(e, clip)));
  // the rails are only painted where the hand isn't over a module
  const covered = (e, all, R) => all.some(({ t, b }) => t.inst && within(e, b, -R));
  function press(e) {
    hands = new Map(); hands.with = e.button === 2 ? 0 : paint; hands.all = scan(); last = e; touch(e);
  }
  // everything the brush reaches gets the same stroke
  function touch(e) {
    const p = hands.with, R = SIZES[size];
    for (const { t, clip } of near(e, R, hands.all)) {
      if (hands.has(t.id) || (p === 0 && !listOf(t).length)) continue;
      const h = { t, clip, c: null, hand: null, waits: [e], mine: hands }; hands.set(t.id, h);
      const have = coats.get(t.id), go = c => { h.c = c; if (!c) return; c.spot = null; if (coats.get(t.id) !== c) wear(c); if (cutsOf(c).length) { c.cutting = (c.cutting ?? 0) + 1; for (const x of c.cuts) x.style.backgroundImage = 'none'; } const w = h.waits; h.waits = null; for (const q of w) feed(h, q); if (h.over) lift(h); };
      if (have && !running && !coming.has(t.id) && same(have, t)) go(have); else coatFor(t).then(go).catch(err => console.warn('paint:', err));
    }
  }
  // the coat of a thing that has none ready: once, however many strokes ask for it, and with all that is on it already (or the rag would take it for bare)
  const coming = new Map();
  async function coatFor(t) {
    while (running && !coming.has(t.id)) await new Promise(r => setTimeout(r, 20));
    if (coming.has(t.id)) return coming.get(t.id); const have = coats.get(t.id); if (have && same(have, t)) return have;
    const p = (async () => { try { const c = await dress(t); if (c) { for (const s of listOf(t)) lay(c, s); wear(c); } return c; } finally { coming.delete(t.id); queueMicrotask(sync); } })();
    coming.set(t.id, p); return p;
  }
  function feed(h, e) {
    if (h.waits) { h.waits.push(e); return; } if (!h.c) return;
    const { c } = h, [x, y] = inside(e, c), M = SIZES[size] + 20, out = x < -M || y < -M || x > c.p.w + M || y > c.p.h + M || (h.clip && !within(e, h.clip)) || (h.t.kind === 'steel' && covered(e, h.mine.all, SIZES[size] * h.t.z)), p = h.mine.with;
    if (out) { if (h.hand) finish(h); return; }
    if (h.hand?.full) finish(h);
    if (!h.hand) {
      if (listOf(h.t).join('').length + (h.said ?? 0) > FULL && p) { if (!h.told) say('no room left on it', 'the rag takes paint off', 2200); h.told = true; return; }
      const hand = h.hand = new Hand(p, sizeCode(size, true), x, y), s = read(hand.text), r = { left: c.spot.left, top: c.spot.top }; h.dice = s.dice; h.size = s.size;
      h.loose = c.parts.filter(q => (p || q.coat) && (!q.there || q.there(r, c.spot.zy))).map(q => { const n = Math.round(Math.max(0, Math.min(1, q.value())) * 63); return { q, n, f: q.map(n / 63), on: false }; });      // as far turned as they are now
      c.start(p, h.size, h.dice, ...hand.places[0]); reach(h, hand.places[0]); return;
    }
    for (const q of h.hand.move(x, y)) { c.go(...q); reach(h, q); }
  }
  function reach(h, at) {      // knobs and pictures under the brush
    for (const l of h.loose) {
      if (l.on) { l.q.coat.go(...l.f(at)); continue; } if (!l.q.reach(l.n / 63, at, SIZES[h.size])) continue;
      l.on = true; const k = l.q.coat ??= new Coat(l.q.g, !l.q.e), all = h.hand.places.slice(0, h.hand.places.indexOf(at) + 1); k.start(h.mine.with, h.size, h.dice, ...l.f(all[0]), true); for (const p of all.slice(1)) k.go(...l.f(p));
    }
  }
  function finish(h) {
    if (!h.hand) return; const [[x, y]] = h.hand.places, on = h.loose.filter(l => l.on);
    if (h.hand.places.length < 2 && (x < 0 || y < 0 || x > h.c.p.w || y > h.c.p.h)) { h.c.open = null; for (const l of on) { l.q.coat.open = null; if (!l.q.coat.used) l.q.coat = null; } h.hand = null; return; }      // only brushed past
    h.c.end(); let text = h.hand.text; if (on.length) text += '.'; for (const l of on) { l.q.coat.end(); l.q.coat.used = true; text += letter(l.q.i) + letter(l.n); }
    (h.new ??= []).push(text); h.said = (h.said ?? 0) + text.length; h.c.done.push(text); h.hand = null;
  }
  function lift(h) {      // let go: now it's part of the rack
    if (h.waits) { h.over = true; return; } if (!h.c) return; finish(h); const { c, t } = h;
    if (h.new?.length) { const bare = h.mine.with === 0 && c.clean && c.parts.every(q => !q.coat || q.coat.clean); setList(t, bare ? null : [...listOf(t), ...h.new]); h.new = null; if (bare) off(c); else { c.flush(); shine(c); dry(c); if (t.inst) { t.inst.opts.cover = c.cover; studio.strokes(); } } studio.dispatchEvent(new Event('links')); }
    else if (!c.done.length) off(c); else recut(c);
  }
  function release() { if (!hands) return; const all = hands; hands = null; last = null; for (const h of all.values()) lift(h); }
  // once a frame: what the hand did since goes onto the canvas and into the light
  function tick() { frame = 0; if (!on) return; if (hands) for (const h of hands.values()) if (h.c && !h.waits) { h.c.flush(); shine(h.c); for (const l of h.loose ?? []) if (l.on && l.q.coat) { l.q.coat.flush(); showPart(l.q); } } if (hands) frame = requestAnimationFrame(tick); }

  const onRack = e => e.target.closest?.('.case, #mixer, .bar, .scenebar') && !e.target.closest('.paintbox, #paintkey');
  const eat = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  let clicked = 0;
  const events = {
    pointerdown(e) {
      if (!onRack(e) || (e.button !== 0 && e.button !== 2)) return; eat(e); if (hands) return;
      if (busy()) { say('not now', 'painting waits until this is over', 1800); return; }
      const wipes = e.button === 2 || paint === 0; if (wipes && e.timeStamp - clicked < 350) { clicked = 0; bare(e); return; } clicked = e.timeStamp;
      press(e); if (!frame) frame = requestAnimationFrame(tick);
    },
    pointermove(e) {
      follow(e); if (!hands) return; e.stopImmediatePropagation(); if (!(e.buttons & 3)) { release(); return; }
      const all = e.getCoalescedEvents?.() ?? []; for (const q of all.length ? all : [e]) { touch(q); for (const h of hands.values()) feed(h, q); } last = e;
    },
    pointerup(e) { if (hands) { eat(e); release(); } }, pointercancel() { release(); },
    click(e) { if (onRack(e)) eat(e); }, dblclick(e) { if (onRack(e)) eat(e); }, contextmenu(e) { if (onRack(e)) eat(e); },
    keydown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input, textarea')) return;
      if (e.code === 'Escape') { eat(e); show(false); } else if (e.code === 'BracketLeft' || e.code === 'BracketRight') { eat(e); pal.set({ size: ROW[Math.max(0, Math.min(ROW.length - 1, ROW.indexOf(size) + (e.code === 'BracketRight' ? 1 : -1)))] }); }
    },
  };
  // double-click with the rag: all of it
  function bare(e) {
    const hit = near(e, 0, scan()).sort((a, b) => a.b.width * a.b.height - b.b.width * b.b.height).find(({ t }) => listOf(t).length); if (!hit) return;
    const { t } = hit, c = coats.get(t.id); setList(t, null); if (c) off(c); studio.dispatchEvent(new Event('links')); say('wiped clean', 'ctrl+z brings it back', 1800);
  }

  // ---------- palette and brush ----------
  function follow(e) { const there = onRack(e) || hands, z = e.target.closest?.('.bar, .scenebar, #mixer') ? 1 : fit.k, R = SIZES[size] * z; ring.hidden = !there; if (ring.wide !== R) { ring.wide = R; ring.style.width = ring.style.height = R * 2 + 'px'; } ring.style.transform = `translate(${e.clientX - R}px, ${e.clientY - R}px)`; ring.classList.toggle('wipes', (hands ? hands.with : paint) === 0 || !!(e.buttons & 2)); }
  function pick(p = {}) { paint = p.paint ?? paint; size = p.size ?? size; ring.style.setProperty('--paint', tintOf(paint)); }
  function build() { pal = palette({ paint, size, say, done: () => show(false), pick, wheel }); box = pal.el; ring = document.createElement('div'); ring.className = 'paintring'; ring.hidden = true; document.body.append(box, ring); dials(box); }
  // everything is looked at beforehand, one thing at a time, so the first touch doesn't wait
  async function ready() { for (const t of [...things().values()]) { if (!on) return; if (!t.el.isConnected || t.el.classList.contains('coming') || !t.el.offsetWidth) continue; const p = placeOf(t); await new Promise(r => setTimeout(r, grounds.has(p.src) ? 0 : 30)); await Promise.all([groundOf(t, p), t.inst && p.front?.dataset.relief && reliefOf(p.front.dataset.relief), partsOf(t, p)]).catch(() => {}); } }
  function show(want = !on) {
    if (want === on) return; if (want && !canPaint()) { say('no paint here', 'the browser has no WebGL', 2200); return; } if (!box) build(); on = want; release();
    document.body.classList.toggle('painting', on); box.hidden = !on; ring.hidden = true; button.setAttribute('aria-pressed', on); pick({});
    for (const [k, f] of Object.entries(events)) (on ? addEventListener : removeEventListener)(k, f, { capture: true });
    if (on) ready();
    if (on) say('paint', 'paint on anything · or press WHEEL', 2200); else button.focus({ preventScroll: true });
  }
  button.addEventListener('click', () => show());
  queueMicrotask(sync);
  return { show, sync, pick: p => pal?.set(p), coats, get on() { return on; },
    // the address of a painted module's relief, for the light; a body that has changed is painted again
    relief(id, url) { const c = coats.get(id); if (!c) return url; if (url !== c.url || c.src !== c.p.shell?.src) { queueMicrotask(sync); return url; } return c.base ? c.key : url; } };
}
