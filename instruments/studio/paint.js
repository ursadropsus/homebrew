// The brush: painting the modules by hand. PAINT on the scene plate takes out a palette; then the mouse is a brush (right button: the rag)
// until it is put away. The paint itself is devices/paintwork.js. What a module wears is opts.paint, a list of strokes as text, so undo,
// saving, codes and files carry it; the pictures here are only ever made from that list.
import { PAINTS, SIZES, FULL, Hand, Coat, ground, blob, canPaint } from '../../devices/paintwork.js';

const GLASS = 'hb-screen, hb-ribbon, hb-grid, textarea';      // stays clean: you couldn't read or play it any more
export function createPaint({ studio, els, rack, backdrop, button, say, fit, busy }) {
  const coats = new Map(), grounds = new Map(), reliefs = new Map();      // by module · by picture · by address
  let on = false, box = null, ring = null, paint = 1, size = 1, hands = null, last = null, frame = 0;

  // ---------- what a module needs to be painted ----------
  const shellOf = el => el?.querySelector(':scope > .shell');
  function placeOf(el) {
    const shell = shellOf(el), front = el.querySelector(':scope > .front'), left = parseFloat(shell.style.left), top = parseFloat(shell.style.top);
    return { shell, front, left, top, w: parseFloat(shell.style.width), h: parseFloat(shell.style.height), at: [Math.round(front.offsetLeft - left), Math.round(front.offsetTop - top + +(front.dataset.solid ?? 0))] };
  }
  async function groundOf(el, p) {
    const key = p.shell.src; if (grounds.has(key)) return grounds.get(key);
    const made = p.shell.decode().then(() => { const r = p.shell.getBoundingClientRect(), z = r.width / p.w || 1, bare = [...el.querySelectorAll(GLASS)].map(e => { const b = e.getBoundingClientRect(); return [(b.left - r.left) / z - 1, (b.top - r.top) / z - 1, b.width / z + 2, b.height / z + 2]; }).filter(b => b[2] > 4 && b[2] * b[3] < p.w * p.h * .7);
      return ground(p.shell, p.w, p.h, bare); });
    grounds.set(key, made); made.catch(() => grounds.delete(key)); return made;
  }
  // a module's own relief as numbers: four fronts side by side
  const reliefOf = url => { if (!reliefs.has(url)) reliefs.set(url, fetch(url).then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(b => {
    const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, b.width, b.height).data, data = new Uint8Array(b.width * b.height); for (let i = 0; i < data.length; i++) data[i] = d[i * 4]; return { w: b.width / 4, h: b.height, data }; }).catch(() => { reliefs.delete(url); return null; })); return reliefs.get(url); };

  // ---------- coats ----------
  // everything a coat is made of can change under it (a PIANO's other body): then it is made again
  const same = (c, el, p) => c.el === el && c.src === p.shell.src;
  async function dress(inst, el) {      // → the coat of a module, bare at first; its canvas goes in when there is something on it
    const p = placeOf(el), src = p.shell.src, g = await groundOf(el, p), url = p.front.dataset.relief, base = url ? await reliefOf(url) : null;
    if (els.get(inst.id) !== el || p.shell.src !== src) return null;
    const c = new Coat(g); Object.assign(c, { inst, el, src, url, base, at: p.at, p, labels: new Map(), key: `${url}#${inst.id}.${++made}` }); c.canvas.className = 'coat'; c.canvas.setAttribute('aria-hidden', 'true');
    Object.assign(c.canvas.style, { left: p.left + 'px', top: p.top + 'px', width: p.w + 'px', height: p.h + 'px' }); return c;
  }
  let made = 0;
  function wear(c) {      // on the module, in place of the one it had
    const old = coats.get(c.inst.id); if (old && old !== c) off(old); coats.set(c.inst.id, c); if (!c.canvas.isConnected) c.p.shell.after(c.canvas); shine(c, true);
  }
  function off(c) { c.canvas.remove(); for (const [e, [color, shadow]] of c.labels) { e.style.color = color; e.style.textShadow = shadow; } c.labels.clear(); backdrop.coat({ key: c.key, gone: true }); if (coats.get(c.inst.id) === c) coats.delete(c.inst.id); }
  // tell the light
  function shine(c, whole = false) {
    if (!c.base || coats.get(c.inst.id) !== c) return;
    const part = c.relief(c.base, c.at, whole); if (part) backdrop.coat({ key: c.key, w: c.base.w, h: c.base.h, ...part });
  }
  backdrop.coated(() => { const all = []; for (const c of coats.values()) if (c.base) { const part = c.relief(c.base, c.at, true); if (part) all.push({ key: c.key, w: c.base.w, h: c.base.h, ...part }); } return all; });

  // names stay readable: dark on light paint, light on dark
  function names(c) {
    const s = document.createElement('canvas'), k = .5; s.width = Math.ceil(c.p.w * k); s.height = Math.ceil(c.p.h * k); const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(c.canvas, 0, 0, s.width, s.height);
    const r = c.p.shell.getBoundingClientRect(), z = r.width / c.p.w || 1, walk = document.createTreeWalker(c.p.front, NodeFilter.SHOW_TEXT), seen = new Set();
    while (walk.nextNode()) {
      const e = walk.currentNode.parentElement; if (seen.has(e) || !walk.currentNode.textContent.trim() || e.closest(`${GLASS}, button, select, .val`)) continue; seen.add(e);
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
  const wanted = inst => (Array.isArray(inst.opts.paint) ? inst.opts.paint : []);
  let running = false, again = false;
  async function sync() {
    if (running) { again = true; return; } running = true;
    try {
      do {
        again = false;
        for (const [id, c] of [...coats]) if (els.get(id) !== c.el) off(c);
        for (const inst of [...studio.inst.values()]) {
          const el = els.get(inst.id), list = wanted(inst); let c = coats.get(inst.id); if (!shellOf(el) || hands?.has(inst.id)) continue;
          if (!list.length) { if (c && c.done.length) off(c); continue; }
          if (c && same(c, el, c.p) && c.done.length === list.length && c.done.at(-1) === list.at(-1)) continue;
          if (!canPaint()) return;
          const fresh = !(c && same(c, el, c.p) && c.done.length < list.length && c.done.every((s, i) => s === list[i])); if (fresh) c = await dress(inst, el); if (!c) { continue; }
          let t = performance.now(); for (const s of list.slice(c.done.length)) { c.add(s); if (performance.now() - t > 9) { await new Promise(r => setTimeout(r)); t = performance.now(); } }      // many strokes: a little at a time, unseen until all are there
          if (!studio.inst.has(inst.id) || els.get(inst.id) !== el) continue;
          if (fresh) wear(c); else shine(c); names(c);
        }
      } while (again);
    } catch (err) { console.warn('paint:', err); } finally { running = false; }
  }
  studio.addEventListener('change', () => queueMicrotask(sync)); studio.addEventListener('links', () => queueMicrotask(sync));

  // ---------- painting ----------
  const inside = (e, c) => { const r = c.canvas.isConnected ? c.canvas.getBoundingClientRect() : c.p.shell.getBoundingClientRect(), z = r.width / c.p.w || 1; return [(e.clientX - r.left) / z, (e.clientY - r.top) / z]; };
  const near = (e, R) => [...els].filter(([, el]) => { if (!shellOf(el)) return false; const b = el.getBoundingClientRect(); return e.clientX > b.left - R && e.clientX < b.right + R && e.clientY > b.top - R && e.clientY < b.bottom + R; });
  function press(e) {
    hands = new Map(); hands.with = e.button === 2 ? 0 : paint; last = e; touch(e);
  }
  // everything the brush reaches gets the same stroke
  function touch(e) {
    const p = hands.with, R = SIZES[size] * fit.k;
    for (const [id, el] of near(e, R)) {
      const inst = studio.inst.get(id); if (!inst || hands.has(id)) continue;
      if (p === 0 && !wanted(inst).length) continue;
      const h = { inst, el, c: null, hand: null, waits: [e], mine: hands }; hands.set(id, h);
      const have = coats.get(id), go = c => { h.c = c; if (!c) return; if (coats.get(id) !== c) wear(c); const w = h.waits; h.waits = null; for (const q of w) feed(h, q); if (h.over) lift(h); };
      if (have && same(have, el, have.p) && !running) go(have); else (running ? wait() : Promise.resolve()).then(() => { const c = coats.get(id); return c && same(c, el, c.p) ? c : dress(inst, el); }).then(go, err => console.warn('paint:', err));
    }
  }
  const wait = async () => { while (running) await new Promise(r => setTimeout(r, 20)); };
  function feed(h, e) {
    if (h.waits) { h.waits.push(e); return; } if (!h.c) return;
    const [x, y] = inside(e, h.c), M = SIZES[size] + 20, out = x < -M || y < -M || x > h.c.p.w + M || y > h.c.p.h + M, p = h.mine.with;
    if (out) { if (h.hand) finish(h); return; }
    if (h.hand?.full) finish(h);
    if (!h.hand) { if (wanted(h.inst).join('').length + (h.said ?? 0) > FULL && p) { if (!h.told) say('no room left on it', 'the rag takes paint off', 2200); h.told = true; return; } h.hand = new Hand(p, size, x, y); h.c.start(p, size, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.indexOf(h.hand.text[2]), ...h.hand.places[0]); return; }
    for (const q of h.hand.move(x, y)) h.c.go(...q);
  }
  function finish(h) { if (!h.hand) return; const [[x, y]] = h.hand.places; if (h.hand.places.length < 2 && (x < 0 || y < 0 || x > h.c.p.w || y > h.c.p.h)) { h.c.open = null; h.hand = null; return; }      // only brushed past
    h.c.end(); (h.new ??= []).push(h.hand.text); h.c.done.push(h.hand.text); h.hand = null; }
  function lift(h) {      // let go: now it's part of the rack
    if (h.waits) { h.over = true; return; } if (!h.c) return; finish(h);
    if (h.new?.length) { const bare = h.mine.with === 0 && h.c.clean; h.inst.opts.paint = bare ? [] : [...wanted(h.inst), ...h.new]; h.new = null; if (bare) { delete h.inst.opts.paint; off(h.c); } else { h.c.flush(); shine(h.c); names(h.c); } studio.dispatchEvent(new Event('links')); }
    else if (!h.c.done.length) off(h.c);
  }
  function release() { if (!hands) return; const all = hands; hands = null; last = null; for (const h of all.values()) lift(h); }
  // once a frame: what the hand did since goes onto the canvas and into the light
  function tick() { frame = 0; if (!on) return; if (hands) for (const h of hands.values()) if (h.c && !h.waits) { h.c.flush(); shine(h.c); } if (hands) frame = requestAnimationFrame(tick); }

  const onRack = e => e.target.closest?.('.case') && !e.target.closest('.paintbox');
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
      if (e.code === 'Escape') { eat(e); show(false); } else if (e.code === 'BracketLeft' || e.code === 'BracketRight') { eat(e); pick({ size: Math.max(0, Math.min(SIZES.length - 1, size + (e.code === 'BracketRight' ? 1 : -1))) }); }
    },
  };
  // double-click with the rag: all of it
  function bare(e) { for (const [id] of near(e, 0)) { const inst = studio.inst.get(id), c = coats.get(id); if (!inst || !wanted(inst).length) continue; delete inst.opts.paint; if (c) off(c); studio.dispatchEvent(new Event('links')); say('wiped clean', 'ctrl+z brings it back', 1800); } }

  // ---------- palette and brush ----------
  function follow(e) { const there = onRack(e) || hands, R = SIZES[size] * fit.k; ring.hidden = !there; ring.style.transform = `translate(${e.clientX - R}px, ${e.clientY - R}px)`; ring.classList.toggle('wipes', (hands ? hands.with : paint) === 0 || !!(e.buttons & 2)); }
  function pick({ paint: p = paint, size: s = size }) {
    paint = p; size = s; const d = SIZES[size] * 2 * fit.k; ring.style.width = ring.style.height = d + 'px'; ring.style.setProperty('--paint', PAINTS[paint].show?.[1] ?? (PAINTS[paint].ramp ? `rgb(${PAINTS[paint].ramp[2].map(v => Math.round(v * 255))})` : '#fff'));
    for (const b of box.querySelectorAll('[data-paint]')) b.setAttribute('aria-pressed', +b.dataset.paint === paint); for (const b of box.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', +b.dataset.size === size);
  }
  function build() {
    box = document.createElement('section'); box.className = 'paintbox'; box.setAttribute('aria-label', 'palette');
    const spot = i => { const a = Math.PI * (1.02 + (i - 1) / (PAINTS.length - 2) * 1.12); return `left:${(190 + Math.cos(a) * 138).toFixed(0)}px;top:${(110 + Math.sin(a) * 68).toFixed(0)}px`; };
    box.innerHTML = `<i class="wood"></i><i class="hole"></i>${PAINTS.map((p, i) => (i ? `<button class="dab" data-paint="${i}" aria-label="${p.name}" title="${p.name}${p.tip ? ': ' + p.tip : ''}" style="${spot(i)}"><canvas width="104" height="96"></canvas></button>` : '')).join('')}
      <div class="brushes">${SIZES.map((r, i) => `<button data-size="${i}" aria-label="${['small', 'middle', 'large'][i]} brush" title="${['small', 'middle', 'large'][i]} brush ([ and ])"><i style="--r:${[6, 11, 17][i]}px"></i></button>`).join('')}</div>
      <button class="rag" data-paint="0" title="${PAINTS[0].tip}">rag</button><button class="done" title="put the brush away (esc)">done</button>`;
    ring = document.createElement('div'); ring.className = 'paintring'; ring.hidden = true; document.body.append(box, ring);
    box.querySelectorAll('.dab').forEach(b => blob(b.firstElementChild, +b.dataset.paint));
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.paint) { pick({ paint: +b.dataset.paint }); say('paint', PAINTS[paint].name, 1200); } else if (b.dataset.size) pick({ size: +b.dataset.size }); else show(false); });
    // the palette is held where you like it
    box.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button')) return; const r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; box.setPointerCapture(e.pointerId);
      const move = q => Object.assign(box.style, { left: Math.max(-60, Math.min(innerWidth - 120, q.clientX - dx)) + 'px', top: Math.max(60, Math.min(innerHeight - 80, q.clientY - dy)) + 'px', right: 'auto', bottom: 'auto' }), up = () => { box.removeEventListener('pointermove', move); };
      box.addEventListener('pointermove', move); box.addEventListener('pointerup', up, { once: true }); box.addEventListener('pointercancel', up, { once: true }); });
  }
  // everything on the rack is looked at beforehand, one module at a time, so the first touch doesn't wait
  async function ready() { for (const el of [...els.values()]) { if (!on) return; if (!shellOf(el) || !el.isConnected || el.classList.contains('coming')) continue; const p = placeOf(el); if (grounds.has(p.shell.src)) continue; await new Promise(r => setTimeout(r, 30)); await Promise.all([groundOf(el, p), p.front.dataset.relief && reliefOf(p.front.dataset.relief)]).catch(() => {}); } }
  function show(want = !on) {
    if (want === on) return; if (want && !canPaint()) { say('no paint here', 'the browser has no WebGL', 2200); return; } if (!box) build(); on = want; release();
    document.body.classList.toggle('painting', on); box.hidden = !on; ring.hidden = true; button.setAttribute('aria-pressed', on); pick({});
    for (const [k, f] of Object.entries(events)) (on ? addEventListener : removeEventListener)(k, f, { capture: true });
    if (on) ready();
    if (on) say('the brush', 'paint on any module', 2000); else button.focus({ preventScroll: true });
  }
  button.addEventListener('click', () => show());
  queueMicrotask(sync);
  return { show, sync, coats, get on() { return on; },
    // the address of a painted module's relief, for the light; a body that has changed is painted again
    relief(id, url) { const c = coats.get(id); if (!c) return url; if (url !== c.url || c.src !== c.p.shell.src) { queueMicrotask(sync); return url; } return c.base ? c.key : url; } };
}
