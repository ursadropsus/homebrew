// THE JAR SHELF: a walnut plank along the bottom of the rack where filled jars collect. Filling one records the rack and leaves it standing
// (or puts the jar in its place, so it plays on without a gap); a click or a drag puts a jar on the rack, beside whatever is there.
// A shelf belongs to its mode, not to the rack: no undo, not in save codes or files. What is kept:
//   homebrew.studio.jars = { open, swap, jars: [{ id, name, sample, bars, bpm, phase, key (Hz), types, needs: every recording it holds, tail: how it rings out ('' = not at all, none = not made yet), redo: 1 = its rack was changed, rev: which state of its rack }] }
// Its order is a song: PLAY goes through it from left to right (song.js). Jars are moved along it by hand, copied (the copy stands beside), and opened (inside.js) right here.
//   and beside the recordings, under shelf.<id>, the rack each one came from ({ recipe }): too big for localStorage.
import { LENGTHS, samplesOf } from '../../devices/jar.js';

const ART = f => new URL(`../../devices/bodies/shelf/${f}.webp`, import.meta.url).href, LONGEST = 24;
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// fill(bars) records → { sample, bars, bpm, phase, recipe } or null; put(jar, spot) sets it down on the rack; tint(type), note(hz), rackAt(x, y) → a spot on the rack or null
export function createJars({ studio, el, key, button, say, fill, stop, put, tint, note, rackAt, song, open, ask }) {
  const read = () => { try { const s = JSON.parse(localStorage.getItem(key)); return { open: !!s?.open, swap: !!s?.swap, jars: Array.isArray(s?.jars) ? s.jars : [] }; } catch { return { open: false, swap: false, jars: [] }; } };
  // always from what is stored now: another window may have filled one meanwhile
  const change = fn => { const s = read(); fn(s); try { localStorage.setItem(key, JSON.stringify(s)); return true; } catch { return false; } };
  let busy = false, gone = null, fresh = null;

  el.innerHTML = `<div class="jarrow"><div class="shelfjar newjar" role="group" aria-label="fill a jar"><img src="${ART('jar')}" alt="" draggable="false"><span class="glowing"></span>
      <div class="filler"><b></b><span class="lengths">${LENGTHS.map(n => `<button class="key" data-bars="${n}">${n}</button>`).join('')}<button class="key" data-stop hidden>stop</button></span>
      <button class="key swap" title="off: the rack stays as it is · on: the jar takes the rack's place and plays on without a gap"><span class="led"></span>swap with rack</button></div></div><div class="full"></div></div><button class="key playall" data-play><span class="led"></span><span class="say">play</span></button>
    <div class="plank" style="border-image-source:url(${ART('plank')})"></div>`;
  const $ = s => el.querySelector(s), full = $('.full'), empty = $('.newjar'), words = $('.filler b');

  // one light per module that went in, in the colour of what it does
  const lights = j => (j.types ?? []).slice(0, 12).map((t, i) => { const a = i * 2.4 + j.id.charCodeAt(j.id.length - 1), r = 5 + (i % 4) * 6; return `<i style="--c:${tint(t)};left:${(48 + Math.cos(a) * r * 1.15).toFixed(1)}px;top:${(52 + Math.sin(a) * r * .75).toFixed(1)}px;--d:${-(i * .7) % 4}s"></i>`; }).join('');
  function render() {
    const { open, swap, jars } = read(), key = document.activeElement?.closest?.('.shelfjar')?.dataset.id;
    el.hidden = !open || button.hidden; button.setAttribute('aria-pressed', !el.hidden); document.body.classList.toggle('jars-out', !el.hidden);
    $('.swap').setAttribute('aria-pressed', swap);
    full.innerHTML = jars.map(j => `<div class="shelfjar" data-id="${j.id}"><button class="take" aria-label="put ${esc(j.name)} on the rack" title="click or drag it onto the rack · drag it along the shelf to move it (shift + ← →) · ${[...new Set(j.types)].length ? j.types.length + (j.types.length === 1 ? ' module' : ' modules') + ' in it' : ''}">
        <img src="${ART('jar')}" alt="" draggable="false">${lights(j)}</button>
        <input value="${esc(j.name)}" maxlength="${LONGEST}" aria-label="name of this jar" title="click to rename it" spellcheck="false" autocomplete="off"><small>${j.bars} bars · ${Math.round(j.bpm)} bpm · ${note(j.key)}</small>
        <span class="tools"><button data-from aria-label="play from ${esc(j.name)} on" title="play the shelf from here">▸</button><button data-open title="go inside: change the rack it holds, then close it again">open</button><button data-copy title="the same jar once more, right beside this one">copy</button></span><button class="off" aria-label="take ${esc(j.name)} off the shelf" title="take it off the shelf">×</button></div>`).join('')
      + (gone ? `<div class="shelfjar gone"><button class="key" data-back>put ${esc(gone.jar.name)} back</button></div>` : '');
    if (key) full.querySelector(`[data-id="${key}"] .take`)?.focus({ preventScroll: true });
    if (fresh) { const f = full.querySelector(`[data-id="${fresh}"]`); fresh = null; f?.classList.add('landing'); f?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    state();
  }
  // what changes with the rack: which jars stand on it, and whether there is anything to fill one with
  function state() {
    if (el.hidden === (read().open && !button.hidden)) return render();      // the key came or went (career, tutorial)
    if (el.hidden) return;
    const out = new Set([...studio.inst.values()].filter(i => i.type === 'jar').map(i => i.opts.sample)), any = studio.inst.size > 0;
    for (const j of read().jars) full.querySelector(`[data-id="${j.id}"]`)?.classList.toggle('out', out.has(j.sample));
    if (!busy) words.textContent = any ? 'fill · bars' : 'nothing to fill it with';
    for (const b of el.querySelectorAll('[data-bars]')) { b.disabled = !any; b.hidden = busy; b.title = `record ${b.dataset.bars} bars of the rack (${Math.round(b.dataset.bars * 240 / studio.tempo.value)} s), from the next bar on`; }
    $('[data-stop]').hidden = !busy; const p = $('.playall'), on = song()?.on; p.disabled = !on && !read().jars.length; p.setAttribute('aria-pressed', !!on); p.children[1].textContent = on ? 'stop' : 'play'; p.title = on ? 'stop' : 'play the shelf from left to right, each jar once · your rack is quiet meanwhile'; mark();
  }
  // the jar that is heard now: { id, len (s), since (ms) }; its glass fills with light as it goes
  let heard = null;
  function mark(move) {
    for (const j of full.querySelectorAll('.playing')) if (j.dataset.id !== heard?.id || j.dataset.since !== String(heard.since)) { j.classList.remove('playing'); j.querySelector('.glowing')?.remove(); }
    const j = heard && full.querySelector(`[data-id="${heard.id}"]`); if (!j) return;
    if (!j.matches('.playing')) { const g = document.createElement('span'); g.className = 'glowing'; g.style.animation = `hb-pour ${heard.len}s linear ${(heard.since - performance.now()) / 1000}s both`; j.classList.add('playing'); j.dataset.since = heard.since; j.querySelector('.take').append(g); }
    if (move) j.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }
  const now = s => { heard = s && { id: s.id, len: s.len, since: performance.now() }; state(); mark(true); };
  const rackOf = id => studio.samples.get(`shelf.${id}`).then(k => k?.recipe ?? null).catch(() => null), metaOf = id => read().jars.find(j => j.id === id), rev = () => newId();
  const needs = (j, recipe) => [...new Set([j.sample, j.tail, ...samplesOf(recipe)])].filter(Boolean);
  function moveTo(id, at) { change(s => { const i = s.jars.findIndex(j => j.id === id); if (i < 0) return; const [j] = s.jars.splice(i, 1); s.jars.splice(at > i ? at - 1 : at, 0, j); }); render(); }
  async function copy(id) { const j = metaOf(id), recipe = await rackOf(id); if (!j || !recipe) { if (j) say(j.name, 'the rack it came from is not on this computer any more', 3200); return; } const { id: _, key, types, needs: __, ...rest } = j; if (await shelve({ ...rest, recipe }, id)) { say(j.name, 'copied · OPEN the copy and change it a little', 2800); ask(); } }
  // what was changed inside one (inside.js); anew: it sounds different now
  async function keepRack(id, recipe, anew) {
    try { await studio.samples.put(`shelf.${id}`, { recipe }); } catch { say('not kept', 'the browser has no room left', 3200); return; }
    change(s => { const j = s.jars.find(j => j.id === id); if (!j) return; Object.assign(j, { key: recipe.panel.key, types: recipe.devices.map(d => d.type) }); if (anew) { Object.assign(j, { redo: 1, rev: rev(), bpm: recipe.panel.tempo }); delete j.tail; } j.needs = needs(j, recipe); });
    render(); ask();
  }
  // for refill.js: jars changed since they were recorded come first, then endings, which only a song needs
  const jobs = {
    async work(fits) {
      const { open, jars } = read(), j = jars.find(j => j.redo && fits(j)) ?? ((open && jars.length > 1) || song()?.on ? jars.find(j => j.tail == null && !j.redo && fits(j)) : null); if (!j) return null;
      const recipe = await rackOf(j.id); if (!recipe) { change(s => { const k = s.jars.find(k => k.id === j.id); if (k) { delete k.redo; k.tail = ''; } }); return this.work(fits); }
      return { id: j.id, rev: j.rev, recipe, bars: j.bars, tail: !j.redo };
    },
    show(id, k) { const t = full.querySelector(`[data-id="${id}"] small`); if (t) t.textContent = `recording · ${Math.round(k * 100)}%`; },
    async done(job, got) {
      const j = metaOf(job.id); if (!j || j.rev !== job.rev) return;
      if (got?.recipe) await studio.samples.put(`shelf.${job.id}`, { recipe: got.recipe });
      const { recipe = job.recipe, ...now } = got ?? {}; if (!got && job.tail) return;
      change(s => { const j = s.jars.find(j => j.id === job.id); if (!j || j.rev !== job.rev) return; Object.assign(j, now); if (!job.tail) delete j.redo; j.needs = needs(j, recipe); });
      if (!job.tail) { render(); say(j.name, got ? 'recorded again' : 'could not be recorded again: it keeps its old sound', got ? 1800 : 3600); }
    },
  };
  const toggle = (open = el.hidden) => { change(s => { s.open = open; }); render(); if (open) ask(); };
  button.addEventListener('click', () => toggle());

  // how far the filling is: k 0..1, and what to say meanwhile (null = done)
  function progress(k, text) {
    if (busy !== (k != null)) { busy = k != null; empty.classList.toggle('filling', busy); state(); }
    empty.style.setProperty('--fill', k ?? 0); if (busy) words.textContent = text;
  }
  // a jar onto the shelf: { name, sample, bars, bpm, phase, recipe } → is it there now?
  async function shelve({ recipe, ...rest }, after) {
    const id = newId(), jar = { id, rev: rev(), ...rest, key: recipe.panel.key, types: recipe.devices.map(d => d.type), needs: needs(rest, recipe) };
    const names = new Set(read().jars.map(j => j.name)), base = jar.name.replace(/ [b-z]$/, '').slice(0, LONGEST - 2); if (names.has(jar.name)) jar.name = `${base} ${[...'bcdefghijklmnopqrstuvwxyz'].find(c => !names.has(`${base} ${c}`)) ?? 'z'}`;      // a changed one keeps its name on the rack
    let kept = true;
    try { await studio.samples.put(`shelf.${id}`, { recipe }); kept = change(s => { const i = s.jars.findIndex(j => j.id === after); s.jars.splice(i < 0 ? s.jars.length : i + 1, 0, jar); }); } catch { kept = false; }
    if (!kept) { say('not on the shelf', 'the browser has no room left', 3200); return false; }
    fresh = id; render(); ask(); return true;
  }
  async function fillOne(bars) {
    const { swap, jars } = read();
    let n = 1; while (jars.some(j => j.name === `jar ${n}`)) n++;
    const got = await fill(bars, { swap, name: `jar ${n}` });
    if (!got) return;
    if (await shelve({ ...got, name: `jar ${n}` })) say(`jar ${n}`, swap ? 'took the rack\'s place, and stands on the shelf' : 'on the shelf · your rack is as it was', 3000);
  }
  async function take(id, spot) {
    const jar = read().jars.find(j => j.id === id);
    if (!jar) return;
    const kept = await studio.samples.get(`shelf.${id}`).catch(() => null);
    if (!kept || !(await studio.samples.has(jar.sample).catch(() => false))) { say(jar.name, 'its recording is not on this computer any more', 3200); return; }
    put({ ...jar, recipe: kept.recipe }, spot);
  }

  let last = 0;
  el.addEventListener('click', e => {
    const b = e.target.closest('button'), id = e.target.closest('[data-id]')?.dataset.id;
    if (!b) return;
    if (b.dataset.bars) fillOne(+b.dataset.bars);
    else if ('stop' in b.dataset) stop();
    else if ('play' in b.dataset) { if (song().on) song().stop(); else { song().play(); ask(); } }
    else if ('from' in b.dataset) { song().play(id); ask(); }
    else if ('copy' in b.dataset) copy(id);
    else if ('open' in b.dataset) rackOf(id).then(r => (r ? open(metaOf(id), r) : say(metaOf(id).name, 'the rack it came from is not on this computer any more', 3200)));
    else if (b.matches('.swap')) { change(s => { s.swap = !s.swap; }); render(); }
    else if ('back' in b.dataset) { const { jar, at } = gone; gone = null; change(s => { s.jars.splice(at, 0, jar); }); render(); }
    else if (b.matches('.off')) { change(s => { const at = s.jars.findIndex(j => j.id === id); if (at >= 0) gone = { jar: s.jars.splice(at, 1)[0], at }; }); render(); }      // its recording stays until the page is loaded again
    else if (b.matches('.take') && !carried && performance.now() - last > 450) { last = performance.now(); take(id); }      // a double click is still one jar
  });
  for (const type of ['change', 'focusout']) el.addEventListener(type, e => {
    if (!e.target.matches('input')) return;
    const id = e.target.closest('[data-id]')?.dataset.id, name = e.target.value.replace(/'/g, '’').replace(/[<>&"`]/g, '').trim().slice(0, LONGEST);      // (code.js refuses these letters)
    if (!name) e.target.value = read().jars.find(j => j.id === id)?.name ?? '';
    else change(s => { const j = s.jars.find(j => j.id === id); if (j) j.name = name; });
  });
  el.addEventListener('keydown', e => {      // typing a name plays no notes
    const way = { ArrowLeft: -1, ArrowRight: 1 }[e.code], held = e.shiftKey && way && e.target.matches('.take') && e.target.closest('[data-id]').dataset.id;
    if (held) { const list = read().jars, i = list.findIndex(j => j.id === held), to = i + way; if (to >= 0 && to < list.length) moveTo(held, way > 0 ? to + 1 : to); full.querySelector(`[data-id="${held}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); e.preventDefault(); e.stopPropagation(); return; }
    if (!e.target.matches('input')) return;
    e.stopPropagation();
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Escape') e.target.blur();
  });
  el.addEventListener('wheel', e => { const r = $('.jarrow'); if (r.scrollWidth > r.clientWidth && !e.deltaX) { r.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

  // ---------- carried onto the rack ----------
  let carried = false;
  full.addEventListener('pointerdown', e => {
    const from = e.target.closest('.take');
    carried = false;
    if (!from || e.button) return;
    const id = from.parentElement.dataset.id, x0 = e.clientX, y0 = e.clientY; let hand = null, at = null;
    const move = ev => {
      if (!hand && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!hand) { carried = true; hand = from.cloneNode(true); hand.className = 'jarhand'; document.body.append(hand); from.parentElement.classList.add('lifted'); }
      hand.style.transform = `translate(${ev.clientX - 50}px, ${ev.clientY - 56}px)`; at = along(ev); hand.classList.toggle('fits', at != null || !!spotAt(ev)); gap(at);
    };
    const end = ev => {
      for (const [t, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) removeEventListener(t, f);
      if (!hand) return;
      gap(null); hand.remove(); from.parentElement.classList.remove('lifted');
      const spot = ev.type === 'pointerup' && spotAt(ev);
      if (spot) take(id, spot); else if (at != null && ev.type === 'pointerup') moveTo(id, at);
      setTimeout(() => { carried = false; });      // after the click that follows
    };
    for (const [t, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) addEventListener(t, f);
  });
  // carried along the shelf: before which jar it would stand; the row gives way there, and goes along at its ends
  const along = e => { const r = el.getBoundingClientRect(), row = $('.jarrow'), q = row.getBoundingClientRect(); if (e.clientY < r.top + 20 || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) return null; if (e.clientX > q.right - 50) row.scrollLeft += 14; else if (e.clientX < q.left + 50) row.scrollLeft -= 14; const list = [...full.querySelectorAll('[data-id]')], i = list.findIndex(j => { const b = j.getBoundingClientRect(); return e.clientX < b.x + b.width / 2; }); return i < 0 ? list.length : i; };
  const gap = at => { [...full.querySelectorAll('[data-id]')].forEach((j, i, all) => { j.classList.toggle('before', i === at); j.classList.toggle('after', at === all.length && i === at - 1); }); };
  const spotAt = e => { const r = el.getBoundingClientRect(); return e.clientY > r.top + 20 && e.clientX > r.left && e.clientX < r.right ? null : rackAt(e.clientX, e.clientY); };

  studio.tempo.on(state);
  render();
  return { state, toggle, progress, shelve, now, keepRack, jobs, list: () => read().jars, holds: sample => read().jars.some(j => j.sample === sample) };
}
