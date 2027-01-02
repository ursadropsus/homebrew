// Homebrew studio: wiring for the page. Browser (add devices) · chaotic rack (place, drag,
// remove) · mixer (channel strips, space bus, master) · keyboard · autosave.
import { awake } from './awake.js';
import { mountKit, bindToggle, fmt, getParam, createHistory, pixelText, textWidth } from '../../kit/kit.js';
import { bus } from '../../kit/params.js';
import { Studio, TYPES, splitId, isSource, isEffect, isPlayable, isPlayer, isSynth, hasTwo, noBus, handsOn } from './studio.js';
import { createCables, portsFor } from './cables.js';
import { createPullback } from './pullback.js';
import { fit, createFit } from './fit.js';
import { STARTER } from './starter.js';
import { raf } from '../../kit/frames.js';
import { createDesk, preloadDesk } from './desk.js';
import { createClicks } from './clicks.js';
import { createMidi } from './midi.js';
import { tapper } from '../../devices/tap.js';
import { createLatency } from './latency.js';
import { mountDials, preloadDials } from './bar.js';
import { FACES, GROUPS, nameOf, getReady } from '../../devices/faces.js';
import { unwrapped, madeToo } from '../../devices/gifts.js';
import { allOpen, setOpen, unwrapped as openedGifts } from '../../devices/wrapped.js';
import { createTree } from './tree.js';
import { helpFor } from '../../devices/help.js';
import { dress } from '../../devices/dress.js';
import { celebrate } from '../../devices/painters.js';
import { PHENOMENA, watchPhenomena, snapshotRack } from './phenomena.js';
import { readProgress, writeProgress, storeKey } from './progress.js';
import { mode, modeKey, racks, shelved, MODES } from './modes.js';
import { createPantry } from './pantry.js';
import { COLOURS, colour, cubes, lockedIn, sugarOf } from './colours.js';
import { SUGARS } from '../../devices/sugars.js';
import { UNDER, under } from '../../devices/sugar.js';
import { FIRST, ALWAYS, GIFTS, WITH, welcomes, knackOf, soldAt, priceOf, giftOf, missing as short, say as sayPrice, loadMakers, makersNow } from './career.js';
import { createShelf } from './shelf.js';
import { createShop } from './shop.js';
import { createTravel } from './travel.js';
import { createMap } from './map.js';
import { KINDS } from '../../devices/creature.js';
import { BRIEF } from '../../devices/brief.js';
// which way this page plays (picked on the opening screen, start.js): its own rack, finds, points and scene
const MODE = mode();
let till = null;      // the points (till.js), set once the page is built
const OWNED_FIRST = FIRST;      // what a career starts with (career.js)
import { createRibbons } from './ribbons.js';
import { fullRow, touches } from '../../devices/tinygame.js';
import { rowOf } from '../../devices/tiny.js';
import { createVisuals } from './visuals.js';
import { restScreens } from '../../kit/screen.js';
import { createBuild } from '../../devices/bodies/tinygame.build.js';
import { LESSONS } from './lessons.js';
import { BASICS, BUTTONS, TOPICS, PRACTICE, isPractice } from './basics.js';
import { PAGES } from './pages.js';
import { ACTS } from './acts.js';
import { tapeOf, cutOut } from '../../devices/cassette.js';
import { level } from '../../kit/samples.js';
import { Book } from './book.js';
import { toCode, fromCode, looksLikeCode, missing } from './code.js';
import { createJars } from './jars.js';
import { createInside } from './inside.js';
import { createRefill } from './refill.js';
import { createSong } from './song.js';
import { createLabels } from './labels.js';
import { tellKitchen, lookOf } from '../../devices/bodies/label.js';
import { createPaint, palette } from './paint.js';
import * as pots from './pots.js';
import { createOutside, ROOM } from './outside.js';
import { toFile, fromFile, download, ENDING } from './project.js';
import { homePage, SECTIONS } from './home.js';
import { SCALES, keyOf } from '../../devices/melody.js';
import { NOTES } from '../../devices/sprout.js';
import { DEMOS, FILMS, lengthOf, createConductor } from './demo.js';
import { createPassages, crossOf } from './passages.js';
import { createTries } from './tryit.js';
import { recordingsOf, samplesOf } from '../../devices/jar.js';
import { makeProjector } from './projector.js';
import { createCinema } from './cinema.js';
import { createWindow } from './window.js';
import { createBackdrop, LEVEL, LIGHT, SCENES } from '../../scenes/scenes.js';
import { createTill } from './till.js';
import { createArrival } from './arrive.js';

const $ = id => document.getElementById(id);
const studio = new Studio({ space: storeKey('') });
const hides = s => (!!s.apart && MODE !== 'career' && !setOpen(0)) || (!!s.gift && !openedGifts().includes(s.gift));      // the snowy clearing: a career's, until the first three presents there are unwrapped; and a place that is a present
const snows = () => !allOpen() && !backdrop.scene.apart && (MODE === 'career' || setOpen(0));      // something under the tree waits, and one isn't there
const backdrop = createBackdrop({ host: studio, scroller: $('rackwrap'), rack: $('case'), covers: [...document.querySelectorAll('.bar, .scenebar, #mixer')], key: modeKey('homebrew.studio.scene'), hides: s => hides(s) });      // before mountKit: it has a knob
mountDials(document, studio);
mountKit();
const display = $('display'), caseEl = $('case'), mixerEl = $('mixer');
const say = (a, b, ms = 1400) => display.show(a, b, null, ms);
studio.say = say;
studio.place = () => backdrop.scene.id; studio.pantry = createPantry({ quiet: () => !!demo });      // the sugar: which kind the ants find here, and what the player has
studio.nameOf = nameOf;
const COLS = 36, G = 30;
const els = new Map();          // inst id → section element
// modules well out of sight rest (.away, studio.css): with a big rack they are most of the page
const rests = new IntersectionObserver(list => { for (const e of list) e.target.classList.toggle('away', !e.isIntersecting); }, { root: $('rackwrap'), rootMargin: '240px' });
tellKitchen({ nameFor: t => FACES[t]?.model ?? t, sounds: t => !!TYPES[t] && isSource(t) });      // what the label of a jar says is in it
let demo = null;                // while a demo plays: { which, all, rack, on, scene, beam }, rack, on and scene are what to put back afterwards
let selected = null;            // { kind: 'dev' | 'bus', id }
let adding = false;             // while the player adds one device: it's placed near what it's plugged to

// stable pseudo-random per id
const seed = (s, k = 0) => { let h = 2166136261 ^ k; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; return ((Math.imul(h, 1274126177) ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------- placement: a coarse grid with gravity; sizes come from each family ----------
// a family's form factor, grown by whole cells if this browser's fonts need more room
const fitted = {};
const sizeOf = inst => fitted[inst.type] ?? FACES[inst.type].size;
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const boxOf = inst => ({ x: inst.x, y: inst.y, w: sizeOf(inst)[0], h: sizeOf(inst)[1] });
function fits(box, skip) {
  if (box.x < 0 || box.x + box.w > COLS || box.y < 0) return false;
  for (const o of studio.inst.values()) if (o !== skip && o.x != null && overlaps(box, boxOf(o))) return false;
  return true;
}
// a SUGAR JAR's place below an ANT FARM that hasn't got one: { x, y }, if it is free and no further than `far` cells from x, y
function belowAnts(inst, x, y, far = 2) {
  if (inst.type !== 'sugar') return null; const [w, h] = sizeOf(inst), all = [...studio.inst.values()], open = all.filter(f => f.type === 'ants' && f.x != null && !all.some(j => j !== inst && j.type === 'sugar' && under(f, j)));
  const at = open.map(f => ({ x: f.x + UNDER[0], y: f.y + UNDER[1], w, h })).filter(q => (x == null || Math.abs(q.x - x) <= far && Math.abs(q.y - y) <= far) && fits(q, inst)); return at[0] ?? null;
}
const ribbons = createRibbons({ studio, sizeOf, caseEl, G, say, nameOf, fits, settled: () => gameComes() });
// TINY GAME isn't in the list: it puts itself together beside the five TINY boxes when the last one clicks in, and comes apart when their row does.
// How far the player is (levels, tunes, their own patterns) is kept for the next time.
const GAME = modeKey('homebrew.studio.game'), theGame = () => [...studio.inst.values()].find(i => i.type === 'tinygame');
const build = createBuild({ studio, caseEl, els, G, clicks: () => clicks });
function gameComes() {
  const row = fullRow(studio); if (!row && ribbons.pairs().length > 1) build.ready(); if (!row) return false;
  if (asleep && studio.inst.has(asleep)) { studio.inst.get(asleep).p.on.set(1, 'ui'); asleep = trying = null; beacon(); }      // the box that was dragged in on the manual's page slept until now
  if (theGame()) return false;
  const [w, h] = FACES.tinygame.size, xs = row.map(i => i.x), ys = row.map(i => i.y), L = Math.min(...xs), T = Math.min(...ys), R = Math.max(...row.map(i => i.x + sizeOf(i)[0])), B = Math.max(...row.map(i => i.y + sizeOf(i)[1])), low = Math.max(...[...studio.inst.values()].map(i => i.y + sizeOf(i)[1])); let best = null;
  // the gap the row leaves, else the nearest free place; nothing moves for it
  for (let y = Math.max(0, T - h); y <= low; y++) for (let x = 0; x + w <= COLS; x++) if (fits({ x, y, w, h })) { const out = Math.max(0, L - x) + Math.max(0, x + w - R) + Math.max(0, T - y) + Math.max(0, y + h - B), cost = out * 3 + Math.min(...row.map(i => Math.abs(i.x + sizeOf(i)[0] - x) + Math.abs(i.y - y))) - ([...studio.inst.values()].some(i => i.type === 'gamepad' && touches(i, { x, y })) ? 20 : 0); if (!best || cost < best.cost) best = { x, y, cost }; }
  const opts = kept4game(); if (demo) delete opts.mine;      // on a page's rack the player's own patterns are other ones
  const inst = studio.add('tinygame', { id: 'tinygame1', n: 1, opts, x: best.x, y: best.y }), el = els.get(inst.id);
  const hint = ribbons.plugs().length ? 'your GAMEPAD plays it: each colour you finish gives its box a new part' : [...studio.inst.values()].some(i => i.type === 'gamepad') ? 'sort the sand · drag your GAMEPAD right below it and it plays too' : 'sort the sand: each colour you finish gives its box a new part';
  build.come(inst, () => say('TINY GAME', hint, 4200)); el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  say('all five together', 'something is putting itself together', 4000); return true;
}
// after any change: without the whole row there is no game
function gameGoes() { const g = theGame(); if (g) build.ready(); if (!g || loading || (demo && !shown()) || fullRow(studio)) return; const { x, y } = g; studio.remove(g.id); build.go(x * G, y * G); say('TINY GAME came apart', 'join all five again: it goes on where you were', 3200); }
// RIDE, its second cartridge: over the whole window, loaded when its start is first held. While it runs the page behind rests
// borrowed: a ride is changing the TINY boxes for a while: nothing is saved or undone until they have their own parts back
let ride = null, riding = false, borrowed = false; const rideLoads = () => (ride ??= import('../../devices/bodies/tinygame.ride.js').then(({ createRide }) => createRide({ studio, say, power: setPower, borrow: on => { if (on === borrowed) return; borrowed = on; if (!demo) history.hold(on); }, rest: on => { riding = on; document.body.classList.toggle('riding', on); restScreens(on); backdrop.rest(on); } })));
caseEl.addEventListener('hb-ride', async e => { const { inst, screen, go, off } = e.detail, r = await rideLoads().catch(() => { ride = null; say('RIDE did not load', 'try again in a moment', 2500); }); if (!r) return; if (off) r.forget(); else if (go) { if (song?.on) setPower(false); if ((!demo || shown()) && !viewing) { r.open(inst, screen); if (window.studio) window.studio.ride = r; } } else r.ready(); });
// TRACK WORLD: the rack's track as a place to walk about in, over the whole window like RIDE; loaded when its key is first pressed
let land = null; const landLoads = () => (land ??= import('../../devices/bodies/world.view.js').then(({ createWorld }) => createWorld({ studio, isSource, sizeOf, nameOf, say, power: setPower, color: inst => chipColor(inst), rest: on => { riding = on; document.body.classList.toggle('riding', on); restScreens(on); backdrop.rest(on); } })));
caseEl.addEventListener('hb-world-near', () => { if (!demo && !viewing) landLoads().then(w => w.ahead()).catch(() => { land = null; }); });      // so the key has less to wait for
caseEl.addEventListener('hb-world', async e => { if (demo || viewing) return; const w = await landLoads().catch(() => { land = null; say('TRACK WORLD did not load', 'try again in a moment', 2500); }); if (!w) return; if (window.studio) window.studio.world = w; w.open(e.detail.key); });
// SWARM from inside: a ship's cabin over the whole window while the rack plays on; loaded when FULL VIEW is first pressed
let ship = null; const toShip = async id => {
  const w = await (ship ??= import('../../devices/bodies/swarm.view.js').then(({ createCockpit }) => createCockpit({ studio, say, power: setPower, rest: on => { riding = on; document.body.classList.toggle('riding', on); restScreens(on); backdrop.rest(on); } }))).catch(() => { ship = null; say('the full view did not load', 'try again in a moment', 2500); }), inst = studio.inst.get(id);
  if (!w || !inst || viewing || riding) return; if (window.studio) window.studio.ship = w; w.open(inst);
};
caseEl.addEventListener('hb-swarm', e => toShip(e.detail.id));
// THE WEE PIPER: a demo that is played as a battle over the whole window; esc shows its rack, the key at the bottom goes back in
let war = null; const warLoads = () => (war ??= import('../../piper/battle.view.js').then(({ createBattle }) => createBattle({ studio, say, rest: on => { riding = on; document.body.classList.toggle('riding', on); restScreens(on); backdrop.rest(on); } })));
async function toBattle(mine) {
  const w = await warLoads().catch(() => { war = null; say('the battle did not load', 'try again in a moment', 2500); }); if (!w || demo !== mine || viewing) return; if (window.studio) window.studio.battle = w; mine.door?.remove(); if (!studio.running) await setPower(true);
  mine.war = w; w.open(() => { if (demo !== mine) return; mine.door = Object.assign(document.createElement('button'), { className: 'battlekey', textContent: 'back to the battle' }); mine.door.addEventListener('click', () => toBattle(mine)); document.body.append(mine.door); });
}
function leaveBattle(d) { const w = d?.war; if (d) d.war = null; w?.close(); d?.door?.remove(); }
// on the manual's page too: how far one is belongs to the game, only the patterns to a rack
const kept4game = () => { try { return JSON.parse(localStorage.getItem(GAME)) ?? {}; } catch { return {}; } };
function keepGame() { const g = theGame(); if (!g || loading || (demo && !shown())) return; const { level, sand, veil, got, best, game, at, tracks, tops, tunes } = g.opts, mine = demo ? kept4game().mine : g.opts.mine; try { localStorage.setItem(GAME, JSON.stringify({ level, sand, veil, got, best, mine, game, at, tracks, tops, tunes })); } catch {} }
// a whole rack without places: first spot scanning top-down, left-right; some devices keep a cell of air beside them
function autoPlace(inst) {
  const [w, h] = sizeOf(inst), shy = seed(inst.id, 7) < 0.4 ? 1 : 0;
  for (let y = 0; ; y++) for (let x = 0; x + w <= COLS; x++) {
    if (fits({ x, y, w: Math.min(COLS - x, w + shy), h }, inst) || fits({ x, y, w, h }, inst) && x + w === COLS) { inst.x = x; inst.y = y; return; }
  }
}
// what a device is plugged to: audio cables either way, who it plays, who plays it, what it listens to (whole modules, placed ones)
function kin(inst) {
  const id = inst.id, near = [];
  for (const [a, b] of studio.wires) { if (splitId(a)[0] === id) near.push(b); if (splitId(b)[0] === id) near.push(a); }
  if (isPlayer(inst.type)) near.push(...studio.seqTargets(id).map(t => t.id));
  for (const o of studio.inst.values()) if (o !== inst && isPlayer(o.type) && o.opts.target && studio.seqTargets(o.id).some(t => splitId(t.id)[0] === id)) near.push(o.id);
  if (Array.isArray(inst.opts?.hears)) near.push(inst.opts.hears[0]);
  return [...new Set(near.map(n => studio.inst.get(splitId(String(n))[0])).filter(o => o && o !== inst && o.x != null))];
}
// one device added by the player: the gap that keeps its cables short and stays where the player is looking.
// What is on the rack already never moves for it; with no gap left, it goes below.
function placeNear(inst) {
  const [w, h] = sizeOf(inst), wrap = $('rackwrap');
  const hook = belowAnts(inst); if (hook) { inst.x = hook.x; inst.y = hook.y; return; }
  const game = inst.type === 'gamepad' && !ribbons.plugs().length && theGame(), dock = game && [game.y + sizeOf(game)[1], game.y - h].find(y => y >= 0 && fits({ x: game.x, y, w, h }, inst)); if (game && dock != null) { inst.x = game.x; inst.y = dock; return; }      // a GAMEPAD goes where it plays TINY GAME
  const placed = [...studio.inst.values()].filter(o => o !== inst && o.x != null);
  if (!placed.length) return autoPlace(inst);
  let near = kin(inst); if (!near.length && ribbons.isTiny(inst)) near = placed.filter(ribbons.isTiny);
  if (!near.length && selected?.kind === 'dev') near = [studio.inst.get(selected.id)].filter(o => o && o !== inst && o.x != null);
  const top = wrap.scrollTop / G, rows = Math.max(h, wrap.clientHeight / G - 1);
  const mid = near.length ? { x: near.reduce((a, o) => a + o.x + sizeOf(o)[0] / 2, 0) / near.length, y: near.reduce((a, o) => a + o.y, 0) / near.length }
    : { x: w / 2, y: Math.ceil(top) };                                              // nothing to be near: from the top left of the view, as the rack fills
  // (heights are compared by their tops, so modules side by side line up)
  const apart = (a, b) => Math.max(0, b.x - a.x - a.w, a.x - b.x - b.w) + Math.max(0, b.y - a.y - a.h, a.y - b.y - b.h);
  const bottom = Math.max(0, ...placed.map(o => o.y + sizeOf(o)[1]));
  let best = null;
  for (let y = 0; y <= bottom; y++) for (let x = 0; x + w <= COLS; x++) {
    const box = { x, y, w, h };
    if (!fits(box, inst)) continue;
    if (ribbons.isTiny(inst) && placed.some(o => ribbons.isTiny(o) && o.y < y + h && y < o.y + sizeOf(o)[1] && (o.x + sizeOf(o)[0] === x || x + w === o.x))) continue;
    if (ribbons.isTiny(inst) && placed.some(o => ribbons.isTiny(o) && o.x === x && (o.y + sizeOf(o)[1] === y || y + h === o.y))) continue;      // beside another one only by hand: that joins them
    const c = { x: x + w / 2, y };
    let cost = near.length ? Math.min(...near.map(o => apart(box, boxOf(o)))) * 1.5 + Math.hypot(c.x - mid.x, c.y - mid.y) * 0.25
      : Math.hypot((c.x - mid.x) * 0.3, c.y - mid.y);
    cost += Math.max(0, top - y, y + h - top - rows) * 0.6;                         // out of view
    if (x + w < COLS && !fits({ x, y, w: w + 1, h }, inst)) cost += 0.3;      // a little air beside it, when there's room
    if (ribbons.isTiny(inst) && near.length && !near.some(o => ribbons.isTiny(o) && o.y === y)) cost += 5;       // in one row with the others, a cell apart
    if (!best || cost < best.cost) best = { x, y, cost };
  }
  inst.x = best.x; inst.y = best.y;
}
// a drop that only just catches a neighbour means the free spot beside it: the nearest one, at most two cells away each way.
// Dropped squarely on something it stays where it is, and pushes (resolve)
function beside(inst, x, y) {
  const [w, h] = sizeOf(inst); let best = { x, y }, far = 9;
  if (fits({ x, y, w, h }, inst)) return best;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const d = Math.abs(dx) + Math.abs(dy) * 1.01; if (d < far && fits({ x: x + dx, y: y + dy, w, h }, inst)) { far = d; best = { x: x + dx, y: y + dy }; } }
  return best;
}
// after a drop: anything the moved device now covers gets pushed down, cascading
function resolve(moved) {
  const order = [...studio.inst.values()].filter(o => o !== moved).sort((a, b) => a.y - b.y || a.x - b.x);
  const placed = [moved];
  for (const o of order) {
    while (placed.some(p => overlaps(boxOf(o), boxOf(p)))) o.y++;
    placed.push(o);
  }
}

// ---------- devices on the rack ----------
function renderDevice(inst) {
  const face = FACES[inst.type], el = document.createElement('div');
  const q = local => inst.p[local].id;
  el.className = face.body ? `dev ${face.body}` : 'section dev';
  Object.assign(el.dataset, { id: inst.id, type: inst.type, family: face.family, theme: face.theme(inst.n), model: nameOf(inst),
    icon: face.icon, jp: face.jp, deco: face.deco, serial: inst.id });
  el.innerHTML = `${face.body ? '' : `<h3><i>${String(inst.n).padStart(2, '0')}</i>${face.label}</h3>`}<button class="x" title="remove (del)" aria-label="remove">✕</button>${face.body ? face.html(q, inst.n) + portsFor(inst.type) : portsFor(inst.type) + face.html(q, inst.n)}`;
  caseEl.append(el);
  if (!face.body) dress(el);
  el.querySelectorAll('[data-toggle]').forEach(b => bindToggle(b, inst.p[b.dataset.toggle.slice(inst.prefix.length + 1)]));
  inst.on = () => studio.running && !!inst.dev;
  inst.meter = () => studio.channelOf(inst.id)?.dev?.meter ?? null;
  face.mount(el, inst, studio);
  for (const knob of el.querySelectorAll('hb-knob')) knob.title = helpFor(inst.type, knob.getAttribute('param').slice(inst.prefix.length + 1));
  if (!face.body && !fitted[inst.type]) {   // measure the panel's natural size once per type
    const [c, r] = face.size;
    Object.assign(el.style, { width: c * G - 6 + 'px', height: 'auto', left: '0', top: '0' });
    const needH = el.offsetHeight, needW = el.scrollWidth;
    fitted[inst.type] = [Math.max(c, Math.ceil((needW + 6) / G)), Math.max(r, Math.ceil((needH + 8) / G))];
  }
  if (!face.body) {           // a little crooked, the same way every time (bodies stand straight: their light comes from one side)
    el.style.setProperty('--rot', ((seed(inst.id, 1) - 0.5) * 1.1).toFixed(2) + 'deg');
    el.style.setProperty('--dx', Math.round((seed(inst.id, 2) - 0.5) * 5) + 'px');
    el.style.setProperty('--dy', Math.round((seed(inst.id, 3) - 0.5) * 4) + 'px');
  }
  el.querySelector('.x').addEventListener('click', e => { e.stopPropagation(); removeDevice(inst.id); });
  bindDrag(el, inst);
  els.set(inst.id, el); rests.observe(el);
  position(inst);
}
function position(inst) {
  const el = els.get(inst.id), [w, h] = sizeOf(inst);
  Object.assign(el.style, { left: inst.x * G + 'px', top: inst.y * G + 'px', width: w * G - 6 + 'px', height: h * G - 6 + 'px' });
}
function layoutAll() {
  // saved spots first (pushed down if anything overlaps), then new devices fall into gaps
  const placed = [];
  for (const inst of [...studio.inst.values()].filter(i => i.x != null).sort((a, b) => a.y - b.y || a.x - b.x)) {
    inst.x = Math.min(inst.x, COLS - sizeOf(inst)[0]);
    while (placed.some(p => overlaps(boxOf(inst), boxOf(p)))) inst.y++;
    placed.push(inst);
  }
  for (const inst of studio.inst.values()) if (inst.x == null) (adding ? placeNear : autoPlace)(inst);
  for (const inst of studio.inst.values()) if (els.has(inst.id)) position(inst);
  const bottom = Math.max(0, ...[...studio.inst.values()].map(i => i.y + sizeOf(i)[1]));
  caseEl.style.height = Math.max((bottom + 5) * G, caseEl.parentElement.clientHeight - 46) + 'px';
  junk(bottom + 2);
  ribbons.render();
}

// stray hardware in the gaps: bolts, cable ties, stickers; nothing big enough to look like a module that is in the way. All of it hangs on a rail: one runs through the last of every four rows
const onRail = y => y % 4 === 3;
const STICKERS = [['WARRANTY VOID', '#ffd23f'], ['♥ 2045', '#ff8fc7'], ['DO NOT OPEN', '#ff4f7b'], ['QC PASSED', '#3fd28b'], ['TOKYO', '#6fe3ff'], ['v0.2', '#fffdf6'], ['ハッピー', '#c48cff']];
function junk(rows) {
  caseEl.querySelectorAll('.junk').forEach(j => j.remove());
  const used = [];
  for (const o of studio.inst.values()) used.push(boxOf(o));
  const free = (x, y, w = 1, h = 1) => x + w <= COLS && !used.some(b => overlaps({ x, y, w, h }, b));
  // souvenirs: one sticker per discovered phenomenon, each in a free spot of its own
  for (const ph of PHENOMENA.filter(ph => found?.[ph.id])) {
    for (let k = 0; k < 400; k++) {
      const x = Math.floor(seed(ph.id, k) * (COLS - 3)), y = Math.floor(seed(ph.id, k + 999) * rows);
      if (!free(x, y, 3, 1) || k < 300 && !onRail(y)) continue;                     // on the steel, unless that is full
      const el = document.createElement('i');
      el.className = 'junk sticker souvenir' + (ph.id === fresh ? ' fresh' : '');
      el.textContent = '★ ' + ph.tag;
      el.title = ph.name;
      el.style.setProperty('--c', ph.color);
      el.style.setProperty('--r', ((seed(ph.id, 5) - 0.5) * 16).toFixed(1) + 'deg');
      Object.assign(el.style, { left: x * G + 4 + 'px', top: y * G + (onRail(y) ? 11 : 7) + 'px' });
      used.push({ x, y, w: 3, h: 1 });
      caseEl.append(el);
      break;
    }
  }
  // a sparse machine has little junk: it accumulates as the rack fills up
  let n = 0;
  const cap = studio.inst.size < 3 ? 0 : Math.min(16, Math.round((studio.inst.size - 2) * 1.5));
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
    if (!onRail(y) || !free(x, y) || n >= cap) continue;
    const r = seed(`${x},${y}`, 11), el = document.createElement('i');
    const put = (cls, dx, dy) => { el.className = 'junk ' + cls; Object.assign(el.style, { left: x * G + dx + 'px', top: y * G + dy + 'px' }); };
    if (x < 1 || x > COLS - 2) continue;                       // the posts
    if (r < 0.10) { put('screw', 3, 7); el.style.setProperty('--r', Math.round(r * 5000) + 'deg'); }
    else if (r < 0.13 && free(x, y - 1)) put('tie', 3, -11);
    else if (r < 0.16 && free(x, y, 3, 1)) {
      const [txt, c] = STICKERS[Math.floor(seed(`${x}${y}`, 3) * STICKERS.length)];
      el.className = 'junk sticker'; el.textContent = txt; el.style.setProperty('--c', c);
      Object.assign(el.style, { left: x * G + 4 + 'px', top: y * G + 11 + 'px', transform: `rotate(${(r - 0.145) * 240}deg)` });
    } else continue;
    n++;
    caseEl.append(el);
  }
}

// drag a device by its plate (not by its controls); a click without moving selects it
function bindDrag(el, inst) {
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('hb-knob, a, button, textarea, hb-ribbon, hb-screen, hb-grid, .pads, .mkhands, .pianokeys, .pianolid, .hall, .x')) return;
    e.preventDefault();
    // the rack scrolls under the hand (wheel, or holding it near an edge): the module stays with the hand, in rack coordinates
    const wrap = $('rackwrap'), start = { x: e.clientX, y: e.clientY, ix: inst.x, iy: inst.y, scroll: wrap.scrollTop };
    let moved = false, ghost = null, last = e, edge = 0;
    el.setPointerCapture(e.pointerId);
    const move = ev => {
      last = ev;
      const dx = (ev.clientX - start.x) / fit.k, dy = (ev.clientY - start.y) / fit.k + wrap.scrollTop - start.scroll;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved) { moved = true; el.classList.add('dragging'); ghost = document.createElement('div'); ghost.className = 'ghost'; caseEl.append(ghost); edge = requestAnimationFrame(near); }
      const [w, h] = sizeOf(inst);
      el.style.left = start.ix * G + dx + 'px'; el.style.top = start.iy * G + dy + 'px';
      inst.dropX = Math.max(0, Math.min(COLS - w, Math.round(start.ix + dx / G)));
      inst.dropY = Math.max(0, Math.round(start.iy + dy / G));
      const joins = ribbons.near(inst, inst.dropX, inst.dropY, COLS) ?? belowAnts(inst, inst.dropX, inst.dropY), spot = joins ?? beside(inst, inst.dropX, inst.dropY); inst.dropX = spot.x; inst.dropY = spot.y; ghost.classList.toggle('joins', !!joins);
      Object.assign(ghost.style, { left: inst.dropX * G + 'px', top: inst.dropY * G + 'px', width: w * G - 6 + 'px', height: h * G - 6 + 'px' });
      // room below to drag into
      const need = (inst.dropY + h + 5) * G;
      if (parseFloat(caseEl.style.height) < need) caseEl.style.height = need + 'px';
    };
    const scrolled = () => move(last);
    // near the top or bottom of the view the rack scrolls by itself, faster the closer to the edge
    const near = () => {
      const r = wrap.getBoundingClientRect(), zone = Math.min(90, r.height / 5), y = last.clientY;
      const push = y < r.top + zone ? -(r.top + zone - y) / zone : y > r.bottom - zone ? (y - r.bottom + zone) / zone : 0;
      if (push) wrap.scrollTop += Math.sign(push) * Math.ceil(Math.min(1, Math.abs(push)) ** 2 * 22);
      edge = requestAnimationFrame(near);
    };
    wrap.addEventListener('scroll', scrolled, { passive: true });
    const up = () => {
      cancelAnimationFrame(edge);
      wrap.removeEventListener('scroll', scrolled);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      if (!moved) { select({ kind: 'dev', id: inst.id }); return; }
      el.classList.remove('dragging');
      ghost.remove();
      const were = ribbons.pairs(), plugs = ribbons.plugs(), jars = [...studio.inst.values()].filter(j => j.type === 'sugar'), mine = inst.type === 'ants' && jars.find(j => under(inst, j)), hung = f => [...studio.inst.values()].some(a => a.type === 'ants' && under(a, f)), was = inst.type === 'sugar' && hung(inst); inst.x = inst.dropX; inst.y = inst.dropY;
      // an ANT FARM takes its SUGAR JAR along, if there is room for it
      if (mine) { const [w, h] = sizeOf(mine), q = { x: inst.x + UNDER[0], y: inst.y + UNDER[1], w, h }; if (q.x + w <= COLS && fits(q, mine)) { mine.x = q.x; mine.y = q.y; } else say('the SUGAR JAR stays behind', 'no room for it below the ants there', 2600); }
      resolve(inst);
      if (inst.type === 'sugar' && hung(inst) !== was) { document.dispatchEvent(new CustomEvent('hb-cable', { detail: { on: !was, x: innerWidth / 2 } })); say(was ? 'the jar is off' : 'the jar hangs under the ants', was ? 'no sugar falls into it here' : 'set to CARRY, they fill it', 2600); }
      layoutAll();
      ribbons.moved(were, inst.id); ribbons.plugged(plugs);
      edited();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}

function select(s) {
  if (s?.kind === 'dev') s = { ...s, id: splitId(s.id)[0] };
  if (s?.kind === 'dev' && !studio.inst.has(s.id)) s = null;
  selected = s;
  document.querySelectorAll('.selected, .selected-target').forEach(e => e.classList.remove('selected', 'selected-target'));
  if (s?.kind === 'dev') {
    els.get(s.id)?.classList.add('selected');
    mixerEl.querySelector(`.chip[data-id="${s.id}"]`)?.classList.add('selected');
    const inst = studio.inst.get(s.id);
    say(nameOf(inst), studio.isAudio(inst.id) ? 'selected · new effects plug in after it' : 'selected · del removes it', 1800);
  } else if (s?.kind === 'bus') {
    mixerEl.querySelector(`[data-bus="${s.id}"]`)?.classList.add('selected-target');
    say(s.id === 'space' ? 'reverb bus' : 'master', 'selected · new effects go here', 1800);
  }
}

function addDevice(type) {
  adding = true;
  try { return addOne(type); } finally { adding = false; }
}
function addOne(type) {
  let where, opts, between = null;
  if (FACES[type].family === 'player') {
    // plays the selected lead or sampler, else one that nothing like it plays yet, else nothing: adding a module never adds another
    const all = [...studio.inst.values()], leads = all.filter(i => isSynth(i.type) || (i.type === 'sprout' && i.id === selected?.id));
    const busy = new Set(all.filter(i => i.type === type).flatMap(i => studio.seqTargets(i.id).map(t => t.id)));
    const part = i => { const p = TYPES[i.type].picked?.(i.p); return !i.parts.size ? i : p ? i.parts.get(p) : [...i.parts.values()].find(s => !all.some(q => isPlayer(q.type) && studio.seqTargets(q.id).includes(s))) ?? i; };      // an ORCHESTRA: the section picked, or one that has nothing to play yet
    // CHORDS, LOOM, ANT FARM and PIANO ROLL (a piano first): rather something that plays several notes at once (CHORDS: and the BASS as well)
    const full = ['chords', 'loom', 'ants', 'roll'].includes(type) && ([...(type === 'roll' ? ['pianos', 'piano'] : []), 'poly', 'pianos', 'guitar', 'banjo', 'piano', 'orchestra', 'strike', 'sampler'].map(k => leads.find(l => l.type === k && !busy.has(l.id))).find(Boolean));
    const lead = leads.find(l => l.id === selected?.id) ?? (full || leads.find(l => !busy.has(l.id) && !all.some(i => i.type === 'chords' && studio.seqTargets(i.id).includes(l))) || leads.find(l => !busy.has(l.id)));
    opts = { target: lead && (type !== 'sugar' || lead.id === selected?.id) ? part(lead).id : 'none' };      // a SUGAR JAR plays nobody unasked
    const low = lead && type === 'chords' && leads.find(l => ['bass', 'robot', 'upright'].includes(l.type) && l !== lead && !busy.has(l.id));
    if (low) opts.also = [low.id];
    // CHANCE, PHRASING and SCALER go between a player and all it plays: the selected one, the one that plays what is selected, or the newest
    const plays = i => studio.seqTargets(i.id), from = handsOn(type) && all.filter(i => isPlayer(i.type) && !handsOn(i.type) && plays(i).length && !plays(i).some(t => t.type === type));
    const player = from && (from.find(i => i.id === selected?.id) ?? from.find(i => plays(i).some(t => splitId(t.id)[0] === selected?.id)) ?? from.at(-1));
    if (player) { const [first, ...also] = plays(player).map(t => t.id); opts = { target: first, ...(also.length && { also }) }; between = player.id; }
  } else if (ribbons.isTiny({ type }) && !(type === 'tinyfx' && selected)) {
    // a TINY box comes by itself; TINY EFFECTS goes behind something only if that is selected
  } else if (isEffect(type)) {
    // behind the selected device, else behind the newest sound
    const sel = selected?.kind === 'dev' && studio.isAudio(selected.id) ? selected.id : null;
    const last = [...studio.inst.values()].findLast(i => isSource(i.type))?.id;
    if (noBus(type) && (selected?.kind === 'bus' || (sel && studio.busOf(sel)))) where = null;        // it's for several cables, not for a bus
    else if (selected?.kind === 'bus') where = { bus: selected.id };
    else if (sel && studio.busOf(sel)) where = { bus: studio.busOf(sel) };
    else if (sel) where = { after: isSource(studio.inst.get(sel).type) ? studio.endOf(sel) : sel };
    else if (type === 'nebula') where = { bus: 'space' };
    else if (last) where = { after: studio.endOf(last) };
  }
  const inst = studio.add(type, { where, opts });
  if (between) studio.aim(between, [inst.id]);
  if (opts?.target && opts.target !== 'none') for (const t of [opts.target, ...(opts.also ?? [])]) studio.suits(t, NOTES);
  // a second SEQUENCER comes with a part that goes with the first
  if (type === 'seq' && studio.hookFor(inst.id)) inst.join?.();
  const ch = studio.channelOf(inst.id);
  say(`${nameOf(inst)} added`, type === 'midikeys' ? 'press MIDI on the plate below, then LEARN on it if a knob does nothing' : type === 'gamepad' ? ribbons.plugs().length ? 'it plays TINY GAME · its sockets play instruments and turn knobs' : 'brass sockets play instruments, steel ones turn knobs' : FACES[type].family === 'mover' ? 'drag OUT 1 to any knob' : type === 'tapper' ? 'tap it four times or more' : type === 'timer' ? 'drag its ON to a MUTE in the mixer' : type === 'sugar' ? ([...studio.inst.values()].some(f => f.type === 'ants' && under(f, inst)) ? 'it hangs under the ants: set them to CARRY' : 'drag it to the middle, right below an ANT FARM') : type === 'world' ? 'press WALK IN when something plays' : ribbons.isTiny(inst) && !where ? 'drag it beside another TINY box: they click together' : type === 'split' ? 'drag B, C and D wherever the sound should go too' : type === 'combine' ? 'plug more sounds into B, C and D' : hasTwo(type) ? 'plug a second sound into B' : type === 'sampler' ? 'press sample to record' : type === 'video' ? 'drop a video on it' : opts?.target === 'none' ? 'drag its OUT to an instrument' : opts?.target ? `plays ${nameOf(studio.seqTarget(inst.id))}` : where?.after ? `plugged in after ${nameOf(studio.inst.get(where.after))}` : where?.bus === 'space' ? 'on the reverb bus' : ch ? `on mixer channel ${ch.id.slice(2)}` : 'on the master', 1800);
  const el = els.get(inst.id);
  el?.classList.add('arriving');
  setTimeout(() => el?.classList.remove('arriving'), 900);
  if (!shown()) els.get(inst.id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });      // beside the manual the rack stays put
  return inst;
}
function removeDevice(id) {
  const inst = studio.inst.get(id);
  if (!inst) return;
  if (selected?.id === id) selected = null;
  studio.remove(id);
  say(`${nameOf(inst)} removed`, 'ctrl+z brings it back', 1800);
}

// keep the DOM in step with the studio's devices and channels
studio.addEventListener('change', () => {
  for (const [id, el] of els) if (!studio.inst.has(id)) { rests.unobserve(el); el.remove(); els.delete(id); }
  if (selected?.kind === 'dev' && !studio.inst.has(selected.id)) selected = null;
  for (const inst of studio.inst.values()) if (!els.has(inst.id)) renderDevice(inst);
  layoutAll();
  renderMixer();
  clearKey();
  queueMicrotask(gameGoes);
  edited();
});
studio.addEventListener('links', () => { keepGame(); edited(); });

// ---------- browser ----------
// in a career: what has been bought (and given), but everything while practising the basics; elsewhere everything
const practising = () => MODE === 'career' && inside.practising;
const unlocked = () => new Set([...(MODE === 'career' && !practising() ? [...(progress.owned ?? OWNED_FIRST), ...Object.keys(WITH).filter(t => progress.owned?.includes(WITH[t])), ...ALWAYS] : Object.keys(TYPES)), ...unwrapped()]);
let freshTypes = new Set();
// ---------- the card: the one window. Shows, in order of priority:
//   news   a discovery that just happened (stays until "next")
//   page   a module's page (pages.js), a tip (basics.js), or a section (home.js)
//   lesson the basics, or an exploration (lessons.js), a step at a time
//   menu   the contents; can be closed, and opened again from the top bar
const questEl = $('quest'), questBody = $('questbody');
const news = [];
// ---------- motor: the machine turns knobs itself, visibly; touching one takes it back ----------
const motors = new Map();     // param → stop()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function glide(moves, ms = 2800) {
  moves = moves.filter(([p, v]) => p && v != null);
  for (const [p, to] of moves) {
    motors.get(p)?.();
    const knob = document.querySelector(`hb-knob[param="${p.id}"]`);
    const from = p.norm, target = p.toNorm(to), t0 = performance.now();
    let live = true;
    const off = p.on((v, _, src) => { if (src !== 'motor' && src !== 'mod') stop(); });   // a hand on the knob wins
    function stop() { live = false; off(); motors.delete(p); knob?.classList.remove('motor'); }
    motors.set(p, stop);
    if (reduced) { p.setNorm(target, 'motor'); stop(); continue; }
    knob?.classList.add('motor');
    const step = now => {
      if (!live) return;
      const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      p.setNorm(from + (target - from) * e, 'motor');
      if (k < 1) requestAnimationFrame(step); else stop();
    };
    requestAnimationFrame(step);
  }
  return moves.length;
}
let doneNote = '';                     // one line: what was just completed
const firstLine = s => s.split(/(?<=\.)\s/)[0];
// the manual (book.js): the left page shows the module a step is about, the right page is written here
const book = new Book(questEl);
// BACK and FORWARD: the pages somebody was on, in the order they were on them (not the order of the steps), as in a browser. Kept until the page is loaded again
const trail = []; let at = -1, turning = 1;      // turning: which way the next page turns
const placeOf = () => (page ? { key: `page:${page}:${leaf}`, page, leaf, name: leaf === 'about' ? calledPage() : `${calledPage()}, ${leaf === 'try' ? 'things to try' : 'the games'}` } : topic ? { key: `topic:${topic.id}`, topic, name: topic.title }
  : lesson() ? { key: `${progress.lesson.id}:${progress.lesson.step}`, lesson: { ...progress.lesson }, name: `${lesson().title}, step ${progress.lesson.step + 1}` } : part ? { key: `part:${part}`, part, name: SECTIONS[part].name } : { key: 'home', name: 'the first page' });
function visit() {
  const p = placeOf(), here = trail[at];
  $('questhome').setAttribute('aria-disabled', p.key === 'home');
  if (here?.key !== p.key) { if (here) here.top = questBody.scrollTop; trail.splice(++at, Infinity, p); if (trail.length > 200) { trail.shift(); at--; } }
  for (const b of questEl.querySelectorAll('[data-trail]')) {
    const to = trail[at + +b.dataset.trail], word = +b.dataset.trail < 0 ? 'back' : 'forward';
    b.setAttribute('aria-disabled', !to); b.title = to ? `${word} to: ${to.name}` : word; b.setAttribute('aria-label', b.title);
  }
}
// HOME: from anywhere to the first page
function goHome() {
  news.length = 0; doneNote = ''; page = topic = part = null; progress.lesson = null; progress.menu = 'open'; saveProgress();
  if (shown()) endDemo();
  renderQuest();
}
function retrace(by) {
  if (news.length) { if (by < 0) { news.length = 0; renderQuest(); } return; }      // from a new find: to the page it lay on
  const to = trail[at + by]; if (!to) return;
  trail[at].top = questBody.scrollTop; at += by; turning = by; doneNote = '';
  page = to.page ?? null; leaf = to.leaf ?? 'about'; topic = to.topic ?? null; part = to.part ?? null; progress.lesson = to.lesson ? { ...to.lesson } : null;
  if (!to.lesson) { progress.menu = 'open'; saveProgress(); }
  if (shown() && shown() !== page) endDemo();      // a module's rack goes with its page
  if (to.lesson) beginStep(true); else renderQuest();
  turning = 1; questBody.scrollTop = to.top ?? 0;
}
const chapterOf = les => (les === BASICS ? 'The basics' : 'Explorations');
// modules that just opened, in a sentence: a few by name, never a list of them all
const inWords = types => (types.length > 3 ? `${types.length} new modules` : types.map(t => FACES[t].model).join(', ').replace(/, ([^,]*)$/, ' and $1'));
function renderQuest() {
  const item = shown() ? null : news[0], les = lesson();
  questEl.hidden = !item && !page && !topic && !les && !menuOpen();
  questEl.classList.toggle('news', !!item);
  questEl.classList.remove('hot');
  const note = doneNote ? `<div class="donenote">${doneNote}</div>` : '';
  if (!item && !questEl.hidden) visit();
  $('questearlier').hidden = !!(item || page || topic || !progress.lesson?.step);
  if (item) {
    // a find gets the page until read
    const { ph, opened } = item;
    questEl.style.setProperty('--c', ph.color);
    for (const b of questEl.querySelectorAll('[data-trail="-1"], #questhome')) b.setAttribute('aria-disabled', false);
    book.page({ key: 'find:' + ph.id, head: `New find · No. ${PHENOMENA.indexOf(ph) + 1}`, chapter: 'Finds', n: 40 + PHENOMENA.indexOf(ph),
      art: `<div class="found"><i class="sticker" style="--c:${ph.color}">★ ${ph.tag}</i><span>A sticker for it is now on your rack.</span></div>` });
    questBody.innerHTML = `<div class="chapter">New find</div><b>${ph.name}</b><p>${firstLine(ph.lore)}</p>
      ${opened.length ? `<p class="opens">Now in the list: ${inWords(opened)}</p>` : ''}
      <button class="tear" id="questnext">${news.length > 1 ? `next page (${news.length - 1} more)` : 'turn the page'}</button>`;
    $('questnext').addEventListener('click', () => { news.shift(); renderQuest(); });
    questEl.classList.remove('folded');
  } else if (page) {
    modulePage(note);
  } else if (topic) {
    topicPage();
  } else if (les) {
    // the basics wait for somebody to turn the page, an exploration goes on by itself
    const k = progress.lesson.step, s = les.steps[k], basic = les === BASICS, through = seen || (basic && passed);      // through: the page may be drawn again after its last tick (a find, a demo's end)
    book.page({ key: les.id + ':' + k, head: `Step ${k + 1} of ${les.steps.length}`, chapter: chapterOf(les), aim: s.draw ?? s.aim, art: s.art, n: basic ? 2 + k : 20 + k, aside: basic && s.aim?.[1] !== '.console', dir: turning });
    questBody.innerHTML = `${note}<div class="chapter">${les.title}</div><b>${s.title}</b><p>${s.text}</p><ul class="checks" id="questchecks"></ul>
      <p class="astray" id="astray" hidden>${MODE === 'tutorial' || inside.practising ? 'Something of the practice rack is missing. Ctrl+Z brings it back, or <button data-practice>set it up again</button>.' : 'This page is about the practice rack. <button data-practice>Set it up</button> to try it.'}</p>
      ${s.more ? sections(s.more, les.id + k, false) : ''}
      <div class="foot${basic ? ' stay' : ''}"><button class="tear" id="lessonquit">${basic ? 'first page' : '‹ by idea'}</button><button class="tear${through ? ' ready' : ''}" id="lessonskip">${through ? onward() : 'skip this step'}</button></div>`;
    $('lessonquit').addEventListener('click', () => { doneNote = ''; leaveLesson(); });
    $('lessonskip').addEventListener('click', () => { doneNote = ''; nextStep(); });
    if (book.turned) questBody.scrollTop = 0;
  } else {
    // the first page, or one of the sections behind it (home.js)
    const S = SECTIONS[part], { left, right } = S ? S.page({ got: progress.lessons }) : homePage({ got: progress.lessons, at: progress.basics });
    book.page({ key: S ? `part:${part}` : 'menu', dir: turning, head: S?.name ?? 'Explore', chapter: 'Manual', n: S?.n ?? 0, art: left, aside: S?.aside });
    questBody.innerHTML = S ? note + right : `<div class="contents home">${right}${note}</div>`;
    if (book.turned) questBody.scrollTop = 0;
  }
  foldLabel();
  sense();
}
// ---------- a module's page: looked up in the manual, with a rack of its own to hear it in (pages.js) ----------
// That rack is a demo like any other (the player's own waits, nothing is saved or earned), but the book stays open beside it and START and STOP don't end it.
let page = null, topic = null, part = null, trying = null, asleep = null;      // the module whose page is open · a tip · a section (home.js) · the knob its last try turned
const shown = () => (demo?.which.manual ?? null), calledPage = (type = page) => PAGES[type].name ?? FACES[type].model;
// two spreads: 'about' (what it is, its parts lettered, sections that open) and 'try' (things to try, numbered, with what they turn drawn beside them); the TINY boxes have a third, 'games'
let leaf = 'about';
const unfolded = new Map();      // which sections somebody has opened or shut: they stay so when the page is written anew
const sections = (more, name, first = true) => more.map(([title, html], i) => { const id = `${name}:${i}`; return `<details class="more" data-more="${id}"${unfolded.get(id) ?? (first && !i) ? ' open' : ''}><summary>${title}</summary><div>${html}</div></details>`; }).join('');
const aimOf = t => t.aim ?? Object.keys(t.set)[0] ?? '.';      // what a try is about
const marksOf = P => {      // the first knob of each try: on the module itself, on a channel of the mixer, or the bus it adds something to
  const all = P.tries.map((t, i) => [i + 1, ...aimOf(t).split('.')]), on = test => all.filter(([, who]) => test(who)).map(([n, who, id]) => [n, P.rack ? `${who}.${id}` : id]), strip = who => who === 'tempo' || /^ch\d+$/.test(who);
  return [on(who => (P.rack ? who && !strip(who) : who === P.show)), all.filter(([, who]) => strip(who)).map(([n, who, id]) => [n, id ?? who]), P.tries.findIndex(t => t.adds) + 1, null, P.rack && standing(P), P.drawn ?? !!P.top];
};
// where the modules of a page's rack stand, for a drawing of all of it
const standing = P => (P.stands ??= fromCode(P.code, studio).then(doc => [...doc.devices.map(d => ({ ...d, ...(P.lay?.[d.id] && { x: P.lay[d.id][0], y: P.lay[d.id][1] }) })).filter(d => d.y < (P.top ?? Infinity)).map(d => ({ ...d, ...P.tries.find(t => t.brings === d.id)?.to })), ...(P.gaps ?? [])].map(({ id, type, x, y, gap }) => ({ id, type, x: x * G, y: y * G, ...(gap && { gap: gap.map(v => v * G) }) }))));
const letters = P => { const all = TYPES[page].params({}); return P.parts.map(([id, text, name], i) => ['abcdefgh'[i], id, text, name ?? all.find(q => q.id === id)?.label ?? id]); };
// TIPS AND TRICKS and WHAT THE BUTTONS DO (basics.js): words, sections that open, and on the left a drawing or the key it is about, which also gets the ring
const sectionOf = T => (BUTTONS.includes(T) ? 'buttons' : 'tips');
function topicPage() {
  const T = topic, from = sectionOf(T), list = from === 'buttons' ? BUTTONS : TOPICS, n = list.indexOf(T), next = list[n + 1], [label, where] = T.key ?? [], name = SECTIONS[from].name;
  book.page({ key: 'topic:' + T.id, head: name, chapter: 'Manual', n: SECTIONS[from].n + 1 + n, dir: turning, aim: T.draw ? ['dev', T.draw] : null,
    art: T.art ?? (T.key ? `<div class="thekey"><span>${label}</span><p>${where}</p></div>` : undefined) });
  questBody.innerHTML = `<b>${T.title}</b>${T.words.map(w => `<p>${w}</p>`).join('')}
    ${sections(T.more, T.id)}
    <div class="foot stay"><button class="tear" data-part="${from}">‹ ${name.toLowerCase()}</button>${next ? `<button class="tear" data-topic="${next.id}">${next.title} ›</button>` : ''}</div>`;
  if (book.turned) questBody.scrollTop = 0;
}
function modulePage(note) {
  const P = PAGES[page], on = shown() === page, name = calledPage(), about = leaf === 'about', key = `module:${page}:${leaf}`, turned = book.key !== key;
  if (leaf === 'games') { gamesPage(P, key, turned); return; }
  book.page({ key, head: about ? name : P.build?.[0] ?? 'Things to try', aside: !!P.build && !about, art: about ? P.art : undefined, chapter: about ? GROUPS.find(g => g[1].includes(page))?.[0] ?? 'Modules' : name, n: 60 + 2 * Object.keys(PAGES).indexOf(page) + !about,
    stay: true, dir: about && book.key === `module:${page}:try` ? -1 : turning,
    aim: about && P.art ? null : about ? ['page', page, letters(P).map(([no, id]) => [no, id]), [], 0, letters(P)] : ['page', page, ...marksOf(P)] });
  const mine = on ? `<button class="tear" data-leave>back to my rack</button>${$('codekey').hidden ? '' : '<button class="tear" data-take>keep this rack</button>'}` : '<button class="tear" data-part="modules">‹ all modules</button>';
  questBody.innerHTML = about ? `${note}<b>${name}</b>${P.words.map(w => `<p>${w}</p>`).join('')}
    ${on ? '' : `<button class="hear" data-show>▶ ${P.build ? 'build a track' : 'hear it, and try things'}</button>`}
    ${sections(P.more, page)}
    <p class="with">Goes well with ${P.next.map(([t, why]) => `<b>${FACES[t].model}</b>, which ${why}`).join(', and ')}.</p>
    <div class="foot stay">${mine}<button class="tear" data-leaf="try">${P.build ? 'build a track' : 'things to try'} ›</button></div>`
    : `${note}<b>${P.build?.[0] ?? 'Things to try'}</b><p>${P.build?.[1] ?? P.intro ?? 'Press one and the machine does it for you while you listen. Press it again and it goes back. Or turn the knobs yourself.'}</p>
    ${on ? '' : '<button class="hear" data-show>▶ hear it</button>'}
    <ol class="tries">${P.tries.map((t, i) => (t.act ? `<li class="act" data-act="${t.act}" data-is="waits"><b>${t.title}</b><small>${t.text}</small><i aria-live="polite"></i>${t.fly ? `<button class="tear fly" data-fly="${t.act}">${t.fly}</button>` : ''}</li>${P.tries[i + 1]?.act ? '' : '<li class="over"><button class="tear" data-top hidden>start the tape over</button></li>'}` : `<li><button data-try="${i}" aria-pressed="false"><b>${t.title}</b><small>${t.text}</small></button></li>`)).join('')}</ol>
    <div class="foot stay"><button class="tear" data-leaf="about">‹ what ${P.name ? 'they are' : 'it is'}</button>${mine}${P.games ? '<button class="tear ready" data-leaf="games" hidden>what is that? ›</button>' : ''}</div>`;
  if (turned) questBody.scrollTop = 0;
  sensePage(); senseActs();
}
// what comes at the end of the TINY boxes' page, once it is there
function gamesPage(P, key, turned) {
  const [title, words, more, art] = P.games;
  book.page({ key, head: title, chapter: calledPage(), n: 61 + 2 * Object.keys(PAGES).indexOf(page), stay: true, aside: true, dir: turning, art });
  questBody.innerHTML = `<b>${title}</b>${words.map(w => `<p>${w}</p>`).join('')}${sections(more, page + ':games', false)}
    <div class="foot stay"><button class="tear" data-leaf="try">‹ back to the boxes</button>${theGame() ? '<button class="tear ready" data-away>shut the book and play</button>' : ''}</div>`;
  if (turned) questBody.scrollTop = 0;
}
questBody.addEventListener('toggle', e => { const id = e.target.dataset?.more; if (id && e.target.isConnected) unfolded.set(id, e.target.open); }, true);
// save codes hold no recordings: what a page's SAMPLER or DUB VOICE begins with is cut from one of the TAPE PLAYER's tapes (`takes` in pages.js). Without the tape they are simply empty
async function lend(P, rack) {
  for (const [id, { tape, a, b, up = 1 }] of Object.entries(P.takes ?? {})) {
    const to = rack.devices.find(d => d.id === id), t = to && await tapeOf(tape).wait, key = 'page.' + id; if (!t) continue;
    const l = cutOut(t, a, b, 48000), r = l.slice(); level(l, r);
    try { await studio.samples.put(key, { l, r, rate: Math.round(48000 * up), body: Math.max(0.05, (b - a) / up - 0.15) }); to.opts = { ...to.opts, sample: key }; } catch { /* no room in the browser */ }
  }
}
const showPage = async type => {
  const P = PAGES[type], rack = await fromCode(P.code, studio);
  for (const d of rack.devices) if (P.lay?.[d.id]) [d.x, d.y] = P.lay[d.id];
  const place = id => { const [who, k] = id.split('.'); return k ? [(rack.devices.find(d => d.id === who) ?? rack.channels.find(c => c.id === who))?.params, k] : [rack.panel, who]; };      // (no dot: a dial of the top bar, TEMPO)
  for (const [id, v] of Object.entries(P.from ?? {})) { const [on, k] = place(id); on[k] = v; }
  await lend(P, rack);
  P.start = Object.fromEntries(P.tries.flatMap(t => t.keeps ?? Object.keys(t.set ?? {})).map(id => { const [on, k] = place(id); return [id, on?.[k]]; }));
  if (P.build) {      // it begins with the first one only; the others come one by one (bringIn)
    P.whole = Object.fromEntries(rack.devices.map(d => [d.id, d])); const id = P.tries[0].brings, ch = rack.wires.find(w => /^ch\d+$/.test(w[1]))[1];
    rack.devices = [P.whole[id]]; rack.channels = rack.channels.filter(c => c.id === ch); rack.wires = [[id, ch]];
  }
  trying = heldKeys = asleep = null; leaf = 'try';
  await startDemo({ title: calledPage(type), manual: type, jam: true, rack, bars: 1, page: () => ({ set: {} }), score: [{ at: 0, name: 'your own rack waits for you', show: P.acts ? P.tries[0].aim.split('.')[0] : P.show, set: {}, turn: {} }] });
  if (P.acts && shown() === type) startActs(P);
};
// a page whose first entries happen by themselves, in their order and their own time (acts.js). Whoever is on is brought into sight
let acts = null;
function startActs(P) {
  const c = studio.conductor; if (!c) return;
  const run = acts = ACTS[P.acts](studio, (aim, what, sub) => {
    if (acts !== run) return;
    const el = els.get(aim.split('.')[0]), wrap = $('rackwrap'); if (trying !== aim && el) { let top = -12; for (let e = el; e && e !== wrap; e = e.offsetParent) top += e.offsetTop; wrap.scrollTo({ behavior: reduced ? 'auto' : 'smooth', top }); }
    trying = aim; beacon(); if (what) say(what, sub, 3200);
  });
  const own = c.step; c.step = (s, t, dur) => { own(s, t, dur); if (studio.conductor === c) { run.step(s, t, dur); if (s % 2 === 0) senseActs(); } }; senseActs();
}
function senseActs() {
  const P = PAGES[page], on = shown() === page && !!acts; if (!P?.acts) return;
  questBody.querySelectorAll('[data-act]').forEach(li => {
    const [far, words] = (on && acts.how[li.dataset.act]) || [0, ''], is = far >= 1 ? 'done' : on && far > 0 ? 'now' : 'waits', i = li.querySelector('i');
    if (li.dataset.is !== is) li.dataset.is = is; const says = is === 'now' && !studio.running ? 'stopped: START begins at the top again' : words; if (i.textContent !== says) i.textContent = says; li.style.setProperty('--far', far.toFixed(2));
  });
  questBody.querySelectorAll('[data-fly]').forEach(b => { if (b.hidden !== !on) b.hidden = !on; });
  const wait = !(on && acts.done), again = questBody.querySelector('[data-top]'); if (again && again.hidden !== !on) again.hidden = !on;
  questBody.querySelectorAll('[data-try]').forEach(b => { if (b.disabled !== wait) b.disabled = wait; });
}
// an ARPEGGIATOR needs a key held down, and no save code holds keys: the page presses one (steps of the scale above the rack's KEY), HOLD keeps it
let heldKeys = null;
function holdKeys(keys = heldKeys ?? PAGES[shown()]?.keys) {
  heldKeys = keys ?? null;
  for (const [id, d] of Object.entries(keys ?? {})) { const arp = studio.inst.get(id), to = arp && studio.seqTarget(id); if (arp?.dev && to) { arp.dev.press('page', keyOf(studio.home(), studio.tuning(to)).degreeHz(d)); arp.dev.lift('page'); } }
}
// is a try turned up? Read off the knobs, so it is right too when a hand turned them
const begun = (P, id) => P.start?.[id] ?? getParam(id)?.default;
// a try that adds a module is on while there is one on the reverb bus
const added = t => studio.spaceFx.find(id => studio.inst.get(id)?.type === t.adds.type);
// (a knob that turns smoothly counts for the try it is nearest to, if several use it; one that a try leaves where the rack begins says nothing about it)
// a key on a module's panel by its name, however its maker marked it. One that is held (`holds` in a try: WAIT, WRECK IT) goes down and up as under Enter
const panelKey = (id, k) => els.get(id)?.querySelector(`[data-${k}], [data-do="${k}"], [data-sec="${k}"], [data-hand="${k}"], [data-key="${k}"], .k-${k}, .sw${k}`);
const leanOn = (id, k, on) => panelKey(id, k)?.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'Enter', cancelable: true }));
const leaning = (id, k) => { const key = panelKey(id, k)?.classList; return !!key && (key.contains('busy') || key.contains('on')); };
// GROOVE MAKER's BUILD with a ROBOT VOICE held back meanwhile: let go in the last bar of the roll, so that both drop on the same beat
function dropWith(drums, bass) {
  const dev = studio.inst.get(drums)?.dev, b = dev?.building, rack = demo; if (!b) { leanOn(bass, 'hold', false); return; }
  leanOn(bass, 'hold', true);
  const look = setInterval(() => { if (demo === rack && studio.running && dev.building === b && dev.lastS < b.to * 16 - 12) return; clearInterval(look); if (demo === rack) leanOn(bass, 'hold', false); }, 40);
}
// SOUNDS LIKE on an ORCHESTRA (`like` in a try): a whole orchestra picked from its list, as by hand. P.like = the one the rack begins with
const dressed = P => panelKey(P.show, 'like');
const isOn = (P, t) => (t.like ? dressed(P)?.value === t.like : t.holds ? leaning(P.show, t.holds) : t.act || (t.press && !t.keeps) ? false : t.kick ? Math.abs(studio.tempo.value - t.set.tempo) < Math.abs(studio.tempo.value - begun(P, 'tempo')) : t.brings ? studio.inst.has(t.brings) && (!t.to || rowOf(studio, t.brings).length > 1) : t.keys ? heldKeys === t.keys : t.press ? t.keeps.some(id => getParam(id) && getParam(id).base !== begun(P, id)) : t.maness ? studio.busOf(P.show) === 'master' : t.adds ? !!added(t) : Object.entries(t.set).every(([id, v]) => { const p = getParam(id); if (p?.options || !p) return p?.base === v; const off = x => Math.abs(p.norm - p.toNorm(x)); if (Math.abs(p.toNorm(v) - p.toNorm(begun(P, id))) < 0.004) return true; return off(v) < off(begun(P, id)) && !P.tries.some(o => o.set?.[id] != null && off(o.set[id]) < off(v)); }));
function sensePage() {
  if (!shown()) return;
  const onward = questBody.querySelector('[data-leaf="games"]'); if (onward && onward.hidden === !!theGame()) { onward.hidden = !theGame(); onward.parentNode.firstElementChild.hidden = !onward.hidden; }
  questBody.querySelectorAll('[data-try]').forEach(b => { const on = String(isOn(PAGES[page], PAGES[page].tries[b.dataset.try])); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); });
}
// knobs are turned while one watches; switches and knobs with steps go there at once
const turnTo = (moves, ms) => { const at = moves.filter(([p]) => p); at.filter(([p]) => p.options).forEach(([p, v]) => p.set(v, 'motor')); at.filter(([p]) => p.leaps).forEach(([p, v]) => p.set(v, 'motor')); glide(at.filter(([p]) => !p.options && !p.leaps), ms); };
// the book keeps its size and its place, and covers part of a tall module: what is being tried moves up to where it can be seen
function inSight(watch) {
  const wrap = document.querySelector('.rackwrap'), el = (watch && els.get(PAGES[page].show)?.querySelector(`[data-${watch}]`)) ?? wrap.querySelector('.dev .beacon'); if (!el) return;
  const r = el.getBoundingClientRect(), top = wrap.getBoundingClientRect().top + 24, low = book.aside ? wrap.getBoundingClientRect().bottom - 40 : questEl.getBoundingClientRect().top - 40, by = r.bottom > low ? r.bottom - low : r.top < top ? r.top - top : 0;
  if (by) wrap.scrollBy({ behavior: reduced ? 'auto' : 'smooth', top: by / fit.k });
}
// a page that is built up box by box (the TINY boxes): each one comes with its settings from the page's code and is clicked onto the row. The last one (`to`) the player drags there by hand
async function bringIn(P, i) {
  const mine = demo, rest = ms => new Promise(r => setTimeout(r, reduced ? 0 : ms)), row = P.tries.filter(t => !t.to).map(t => t.brings), last = P.tries[i], has = id => studio.inst.has(id);
  if (isOn(P, last) && studio.inst.size === 1) { trying = last.brings; beacon(); return; }      // the first one is there from the start: pressing it must not leave an empty rack
  if (isOn(P, last)) { trying = null; removeDevice(last.brings); beacon(); return; }
  for (const t of P.tries.slice(0, i + 1)) {
    if (has(t.brings)) continue;
    const { type, n, opts, params, x, y } = P.whole[t.brings], [w, h] = FACES[type].size, k = row.indexOf(t.brings), before = row.slice(0, Math.max(0, k)).findLast(has), after = k >= 0 && row.slice(k + 1).find(has);
    const ahead = before ?? (k >= 0 && P.tries.find(q => q.to && has(q.brings) && rowOf(studio, q.brings).length > 1)?.brings), spot = t.from ?? { x, y };
    const inst = studio.add(type, { id: t.brings, n, opts, params: { ...params, ...(t.to && { on: 0 }) }, ...(fits({ ...spot, w, h }) ? spot : {}), ...(ahead && { where: { after: ahead } }) }), el = els.get(inst.id);
    if (!ahead && after) studio.plug(inst.id, after);
    el?.classList.add('arriving'); setTimeout(() => el?.classList.remove('arriving'), 900);
    if (ahead || after) { document.dispatchEvent(new CustomEvent('hb-cable', { detail: { on: true, x: el.getBoundingClientRect().left } })); say(`${nameOf(inst)} clicked on`, 'one row, one machine', 2200); }
    trying = t.brings; beacon();
    if (t !== last) { await rest(420); if (demo !== mine) return; }
  }
  trying = last.brings; beacon(); inSight(); sensePage(); slotHere();
  if (last.to) asleep = last.brings;
  if (last.to) say(`your turn: ${nameOf(studio.inst.get(last.brings))}`, 'drag it by its case to the dashed outline', 6000); else gameComes();
}
// where the box one drags belongs: an outline on the rack until it is there
let slotEl = null;
function slotHere() {
  const t = shown() && PAGES[shown()].tries.find(t => t.to), want = !!t && studio.inst.has(t.brings) && !isOn(PAGES[shown()], t);
  if (want === !!slotEl) return;
  if (!want) { slotEl.remove(); slotEl = null; return; }
  const [w, h] = FACES[PAGES[shown()].whole[t.brings].type].size;
  slotEl = Object.assign(document.createElement('div'), { className: 'ghost slothere', innerHTML: '<b>here</b>' }); slotEl.setAttribute('aria-hidden', 'true');
  Object.assign(slotEl.style, { left: t.to.x * G + 'px', top: t.to.y * G + 'px', width: w * G - 6 + 'px', height: h * G - 6 + 'px' }); caseEl.append(slotEl);
}
// a whole band changes its tempo at once: on a half bar, with a holler of BARN CROWD's (`who`) that starts before it and lands exactly there.
// Not before two bars were heard, since only then can one feel it. The last step before it gets the new settings, so the next one is the first at the new pace
function kickOff(moves, who) {
  const c = studio.conductor; if (!c || c.kick) return;
  if (!('kick' in c)) { const own = c.step; c.step = (s, t, dur) => {
    own(s, t, dur); const k = c.kick; if (!k) return;
    if (k.at == null) { k.at = Math.ceil(Math.max(s + 1 + (k.who ? 1.1 / dur : 0), k.who ? 32 : 0) / 8) * 8; if (k.who) studio.inst.get(k.who)?.dev?.hit('holler', t + (k.at - s) * dur, 1); }
    if (s >= k.at - 1) { c.kick = null; k.moves.forEach(([id, v]) => getParam(id)?.set(v, 'motor')); }
  }; }
  c.kick = { moves, who };
}
async function tryOut(i) {
  const type = page, P = PAGES[type], t = P.tries[i];
  if (shown() !== type) { await showPage(type); if (shown() !== type) return; }
  else if (!studio.running) await setPower(true);
  if (t.brings) { const b = questBody.querySelectorAll('[data-try]')[i]; if (b && b.offsetTop + b.offsetHeight > questBody.scrollTop + questBody.clientHeight - 60) questBody.scrollTo({ top: b.offsetTop - 60, behavior: reduced ? 'auto' : 'smooth' }); await bringIn(P, i); return; }
  const back = isOn(P, t);
  if (!back) turnTo(Object.entries(t.needs ?? {}).filter(([id, v]) => getParam(id)?.base < v).map(([id, v]) => [getParam(id), v]), 1200);
  if (t.adds) {      // as a hand would: click the plate, then pick the effect
    trying = 'space'; beacon();
    if (back) { removeDevice(added(t)); select(null); return; }
    select({ kind: 'bus', id: 'space' });
    const rack = demo;
    setTimeout(() => {
      if (demo !== rack || added(t)) return;
      select({ kind: 'bus', id: 'space' });
      const inst = addDevice(t.adds.type);
      for (const [k, v] of Object.entries(t.adds.set)) inst.p[k].set(v);
      select(null);
    }, reduced ? 0 : 900);
    return;
  }
  if (t.keys) { holdKeys(back ? P.keys : t.keys); trying = aimOf(t); beacon(); inSight(); sensePage(); return; }
  if (t.holds) { leanOn(P.show, t.holds, !back); trying = aimOf(t); beacon(); inSight(); sensePage(); return; }      // pressed once it stays down, pressed again it's let go
  if (t.like) { const box = dressed(P); box.value = back ? P.like : t.like; box.dispatchEvent(new Event('change')); }
  if (t.press) {      // a key on the module: pressed as a hand would, and what it changed is put back
    if (back) t.keeps?.forEach(id => getParam(id)?.set(begun(P, id), 'motor')); else panelKey(P.show, t.press)?.click();
    if (t.set) turnTo(Object.entries(t.set).map(([id, v]) => [getParam(id), back ? begun(P, id) : v]));
    if (t.with) dropWith(P.show, t.with);
    trying = aimOf(t); beacon(); inSight(); return;
  }
  if (t.kick) { kickOff(Object.entries(t.set).map(([id, v]) => [id, back ? begun(P, id) : v]), !back && t.kick); trying = aimOf(t); beacon(); return; }
  if (t.maness) studio.maness(P.show);
  turnTo(Object.entries(t.set).map(([id, v]) => [getParam(id), back ? t.back?.[id] ?? begun(P, id) : v]), back ? undefined : t.slow);
  trying = aimOf(t); beacon(); inSight(t.watch);
}
questEl.addEventListener('click', e => {
  if (e.target.closest('a.hear')) setPower(false);      // off to the piper's game, in another tab: two musics at once would be one too many
  const b = e.target.closest('button'), d = b?.dataset;
  if (!d) return;
  if (b.id === 'questhome') { if (b.getAttribute('aria-disabled') !== 'true') goHome(); }
  else if (d.trail) { if (b.getAttribute('aria-disabled') !== 'true') retrace(+d.trail); }
  else if (b.id === 'questearlier') { progress.lesson.step--; doneNote = ''; turning = -1; beginStep(true); turning = 1; }
  else if ('away' in d) putAway();
  else if (d.page) { page = d.page; topic = null; leaf = 'about'; doneNote = ''; renderQuest(); }
  else if (d.leaf) { leaf = d.leaf; renderQuest(); }
  else if ('top' in d) { if (studio.running) { acts.top(); studio.inst.get(PAGES[page].tries[0].aim.split('.')[0])?.dev?.allNotesOff(); } else setPower(true); senseActs(); }
  else if (d.fly) { if (!studio.running) setPower(true); acts?.go(d.fly); }
  else if (d.try) tryOut(+d.try);
  else if ('show' in d) showPage(page);
  else if ('leave' in d) endDemo();
  else if (d.topic) { topic = [...BUTTONS, ...TOPICS].find(t => t.id === d.topic); page = null; doneNote = ''; renderQuest(); }
  else if ('basics' in d) startBasics();
  else if ('home' in d) goHome();
  else if ('practice' in d) { if (inside.practising) replaceRack(PRACTICE); else inside.practice(PRACTICE); }
  else if (d.part) { part = d.part; page = topic = null; doneNote = ''; renderQuest(); }
  else if (d.lesson) startLesson(d.lesson);
  else if ('take' in d) { replaceRack(studio.doc()); setPower(true); say('on your rack', 'ctrl+z brings back what was there', 2800); }
});
// ---------- the basics and the explorations, step by step ----------
const menuOpen = () => progress.menu === 'open' || (!progress.menu && MODE === 'tutorial');
const lesson = () => [BASICS, ...LESSONS].find(l => l.id === progress.lesson?.id) ?? null;
const lessonStep = () => lesson()?.steps[progress.lesson.step] ?? null;
let memo = null, played = [], passed = 0, ticked = new Set();       // how things were when the step began · notes since · when it was passed
const lessonCtx = (rack = snapshotRack(studio)) => ({ studio, rack, m: memo, played, tips: wondered.size, away: questEl.classList.contains('folded') });
// what somebody has asked by resting the mouse on it: anything with a tooltip, as long as the browser needs to show it
const wondered = new Set(); let resting = 0;
addEventListener('pointerover', e => { clearTimeout(resting); const el = e.target.closest?.('[title]:not([title=""])'); if (el && !questEl.contains(el)) resting = setTimeout(() => wondered.add(el), 700); });
studio.addEventListener('press', e => { played.push(e.detail); if (played.length > 200) played.shift(); });
// again: a step somebody was on before. Its ticks are kept, and one that was left behind (`seen`) never goes on by itself: it's there to be read
const kept = new Map(), stepKey = () => `${progress.lesson.id}:${progress.lesson.step}`; let seen = false;
const onward = () => (progress.lesson.step < lesson().steps.length - 1 ? 'turn the page ›' : 'finish ›');
function beginStep(again = false) {
  const les = lesson(), was = again && kept.get(stepKey());
  played = []; passed = 0; memo = null; ticked = new Set(); wondered.clear(); seen = again && (was?.done ?? true);
  if (again) {
    ticked = was?.ticked ?? ticked; memo = was?.memo ?? lessonStep().start?.(lessonCtx()) ?? null; passed = seen ? 1 : 0;
    kept.set(stepKey(), { ticked, memo, done: seen }); saveProgress(); renderQuest(); return;
  }
  const there = s => s && !s.start && s.checks(lessonCtx()).every(c => c.ok);      // nothing left to do in this step
  if (les === BASICS) progress.basics = Math.max(progress.basics ?? 0, progress.lesson.step); else while (there(lessonStep())) progress.lesson.step++;      // the basics are for reading too: no page is passed over
  if (!lessonStep()) { finishLesson(); return; }
  lessonStep().enter?.(lessonCtx());
  memo = lessonStep().start?.(lessonCtx()) ?? null;
  kept.set(stepKey(), { ticked, memo, done: false });
  saveProgress();
  renderQuest();
}
// on the practice rack: where it still stands the steps go on, else it is put in front of the player's own (inside.js)
function startBasics() {
  const there = isPractice(studio) && (inside.practising || (MODE === 'tutorial' && progress.basics != null));
  if (!there && !inside.practice(PRACTICE)) return;
  startLesson('basics', progress.basics ?? 0);
}
function startLesson(id, step = 0) { page = topic = null; progress.lesson = { id, step }; doneNote = ''; questEl.classList.remove('folded'); beginStep(); }
function nextStep() {
  const was = kept.get(stepKey()); if (was) was.done = true;
  progress.lesson.step++;
  const next = lessonStep() && kept.get(stepKey());
  beginStep(!!next && seen);      // after leafing back: on through pages one knows, up to the step one had come to
}
function finishLesson() {
  const les = lesson(); for (const [k, was] of kept) if (k.startsWith(les.id + ':')) was.done = true;
  (progress.lessons ??= {})[les.id] = Date.now(); if (les === BASICS) delete progress.basics;
  doneNote = `✓ ${les.title}: done. ${les.end}`;
  celebrate();
  say('well done', les.title, 2600);
  leaveLesson();
}
function leaveLesson() { part = lesson() && lesson() !== BASICS ? 'ideas' : null; progress.lesson = null; progress.menu = 'open'; saveProgress(); renderQuest(); }
// devices that arrive during a step join what it compares against
studio.addEventListener('change', () => { const s = !demo && lessonStep(); if (s?.start && memo && typeof memo === 'object' && !Array.isArray(memo)) { memo = { ...s.start(lessonCtx()), ...memo }; const was = kept.get(stepKey()); if (was) was.memo = memo; } });
$('lessons').addEventListener('click', () => {
  const open = !questEl.hidden && !questEl.classList.contains('folded');
  if (lesson() || page || topic || part) questEl.classList.toggle('folded', open);
  else { progress.menu = open ? 'closed' : 'open'; questEl.classList.remove('folded'); saveProgress(); }
  renderQuest();
});
function senseLesson(list) {
  const basic = lesson() === BASICS, checks = lessonStep().checks(lessonCtx());
  if (basic) {      // what was done stays done, whatever is tried afterwards
    checks.forEach((c, i) => { if (c.ok) ticked.add(i); c.ok ||= ticked.has(i); });
    const lost = !isPractice(studio) && progress.lesson.step < BASICS.steps.length - 4; if ($('astray').hidden === lost) $('astray').hidden = !lost;
  }
  const html = checks.map(c => `<li class="${c.ok ? 'ok' : 'todo'}">${c.label}</li>`).join('');
  if (list.innerHTML !== html) list.innerHTML = html;
  const ok = checks.every(c => c.ok);
  questEl.classList.toggle('hot', ok);
  if (seen) return;
  if (!ok) { passed = 0; return; }
  if (basic) { if (!passed) { passed = 1; celebrate(1200); $('lessonskip').textContent = onward(); $('lessonskip').classList.add('ready'); } return; }
  passed ||= performance.now();
  if (performance.now() - passed < 900) return;      // long enough to see the last box tick
  doneNote = `✓ ${lessonStep().title}: done.`;
  celebrate(1200);
  nextStep();
}
// live part of the card: the checklist with current values
function sense() {
  slotHere();
  if (shown()) { sensePage(); senseActs(); }
  if (demo) return;
  const list = $('questchecks'); if (!news.length && lesson() && list) senseLesson(list);
}
setInterval(sense, 150);
function foldLabel() {
  const folded = questEl.classList.contains('folded'), les = lesson();
  $('questfold').innerHTML = !folded ? 'put away' : `<span>MANUAL</span><small>${page ? calledPage() : topic ? SECTIONS[sectionOf(topic)].name : les ? `${les === BASICS ? 'the basics' : 'exploring'} · step ${progress.lesson.step + 1} of ${les.steps.length}` : part ? SECTIONS[part].name : 'the first page'}</small>`;
}
const putAway = () => {
  const folded = questEl.classList.toggle('folded');
  $('questfold').setAttribute('aria-expanded', !folded);
  foldLabel();
};
$('questfold').addEventListener('click', putAway);
addEventListener('keydown', e => {
  if (e.code !== 'KeyB' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || questEl.hidden || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  putAway();
});
// the beacon: a soft ring on whatever the objective is about
let beaconOn = null;
function aimAt(g) {
  if (shown() && trying) return trying === 'tempo' ? document.querySelector('[data-knob="tempo"]') : trying === 'space' ? mixerEl.querySelector('[data-bus="space"]') : !trying.includes('.') ? els.get(trying) : trying.endsWith('.maness') ? els.get(PAGES[page].show)?.querySelector('.tsamaness') : document.querySelector(`hb-knob[param="${trying}"], [data-toggle="${trying}"]`) ?? panelKey(...trying.split('.'));
  if (!g?.aim || demo) return null;
  const placed = g.then && [...studio.inst.values()].some(i => i.type === g.aim[1]);      // its module is there: on to what comes next
  const [kind, type, local, which] = placed ? g.then : g.aim;
  if (kind === 'sel') return document.querySelector(type);
  const order = $('browser').querySelector(`.item[data-type="${type}"]`);
  if (kind === 'order') return order;
  const all = [...studio.inst.values()].filter(i => i.type === type);
  const inst = which === 'first' ? all[0] : all.at(-1);
  if (!inst) return order;     // nothing to turn yet: point at where to order one
  if (kind === 'dev') return els.get(inst.id);
  return els.get(inst.id)?.querySelector(`hb-knob[param="${inst.id}.${local}"]`) ?? els.get(inst.id);
}
function beacon() {
  const el = aimAt(shown() || news.length ? {} : topic ?? (page ? {} : lessonStep()));
  book.dodge(el);
  if (el === beaconOn) return;
  beaconOn?.classList.remove('beacon');
  el?.classList.add('beacon');
  beaconOn = el;
  if (el?.matches('.item') ? listing.folded : !peeking && !listing.chosen && listing.folded !== tight()) foldShelf(el?.matches('.item') ? false : undefined);
  shelfside.aim(el?.matches('.item') ? el : null);
}
// the module list: pictures without names (icon.webp), grouped by what they do or by who makes them; the card, the field and the strip are shelf.js. It folds away to see the scene
const SHELF = storeKey('homebrew.studio.shelf'), listing = { by: 'type', folded: false, chosen: false, show: 'all' };      // show: in a career, 'all' or only 'mine' · chosen: the player folded or opened it
try { Object.assign(listing, JSON.parse(localStorage.getItem(SHELF))); } catch {}
if (listing.folded) listing.chosen = true;      // from before there was `chosen`: it was only ever folded by hand
const NARROW = 1700, tight = () => innerWidth < NARROW && !beaconOn?.matches('.item') && lesson() !== BASICS;      // a narrow window: the list starts folded, so the rack stays large. It opens when the manual points into it, and for the basics: then the book lies beside the rack and not on its sockets
const keepShelf = () => { try { localStorage.setItem(SHELF, JSON.stringify(listing)); } catch {} };
let MAKERS = null;      // [name, line, accent, types], in the order of makers.json
const readMakers = () => fetch(new URL('../../devices/makers/makers.json', import.meta.url)).then(r => r.json()).then(madeToo).then(m => {
  MAKERS = Object.values(m).filter(v => v?.devices).map(v => [v.name, v.line, v.colors.accent, v.devices]);
  if (listing.by === 'maker') renderBrowser();
}).catch(() => {});
readMakers();
function shelfGroups() {
  if (listing.by !== 'maker' || !MAKERS) return GROUPS.map(([title, types]) => ({ title, types }));
  const listed = new Set(GROUPS.flatMap(g => g[1]));      // a JAR is made, not ordered
  return MAKERS.map(([title, line, accent, types]) => ({ title, line, accent, types: types.filter(t => listed.has(t)) }));
}
const picture = (type, name) => new URL(`../../devices/bodies/${type}/${name}.webp`, import.meta.url).href;
const tintOf = type => GROUPS.find(g => g[1].includes(type))?.[2] ?? '#5c626b';      // what a module does, also when sorted by maker
const shelfside = createShelf({ picture, tell: type => ({ type, name: FACES[type].model, blurb: FACES[type].blurb, after: FACES[type].after, tint: tintOf(type), maker: MAKERS?.find(m => m[3].includes(type))?.[0] ?? '',
  foot: unlocked().has(type) ? '<em>click to add</em>' : saleWords(type) }) });
let peeking = false;      // a folded list that is open only to find something (seek): it lies over the rack and folds again afterwards
function foldShelf(folded = peeking ? false : listing.chosen ? listing.folded : tight()) {
  if (!peeking) { listing.folded = folded; if (listing.chosen) keepShelf(); }
  document.body.classList.toggle('shelf-folded', folded);
  $('shelffold').setAttribute('aria-expanded', !folded);
  $('shelffold').title = folded ? 'show the module list' : 'fold the module list away';
  dispatchEvent(new Event('resize'));
  shelfside.rest();
}
// to the field that finds a module, from anywhere
const LENS = '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M6.8 1.8a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM10.4 10.4 14.4 14.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
function seek() {
  if (viewing) return;
  if (listing.folded && !peeking) { peeking = true; document.body.classList.add('peek'); foldShelf(false); }
  const f = $('browser').querySelector('.find'); f.focus(); f.select();
}
function unseek() { if (!peeking) return; peeking = false; document.body.classList.remove('peek'); foldShelf(true); }
addEventListener('pointerdown', e => { if (peeking && !e.target.closest('#browser')) unseek(); }, true);
function renderBrowser() {
  const b = $('browser'), open = unlocked();
  const top = b.querySelector('.shelflist')?.scrollTop ?? 0;
  b.innerHTML = `<div class="shelfhead"><span class="sort" role="group" aria-label="group the modules by">${['type', 'maker'].map(k => `<button class="key" data-by="${k}" aria-pressed="${listing.by === k}">by ${k}</button>`).join('')}</span>`
    + `<button class="key fold" id="shelffold" aria-controls="browser"><span aria-hidden="true">‹</span><i>modules</i></button><button class="key seek" id="seek" title="find a module: type lfo, drum, reverb… ( / )" aria-label="find a module">${LENS}</button>`
    + (MODE === 'career' ? `<span class="sort show" role="group" aria-label="which modules to show">${[['all', 'all', 'every module: yours, and the ones for sale with their price and shop'], ['mine', 'yours', 'only the modules you have']].map(([k, w, tip]) => `<button class="key" data-show="${k}" aria-pressed="${listing.show === k}" title="${tip}">${w}</button>`).join('')}</span>` : '')
    + `<input class="find" type="search" placeholder="find a module: lfo…" title="type what you're looking for · Enter adds the first one · / brings you here" aria-label="find a module: Enter adds the first one" spellcheck="false" autocomplete="off"></div>`
    + `<nav class="strip" aria-label="groups of modules"></nav><div class="shelflist"></div><div class="modulecard" aria-hidden="true" hidden></div>`;
  const list = b.querySelector('.shelflist'), strip = b.querySelector('.strip');
  for (const k of b.querySelectorAll('[data-show]')) k.addEventListener('click', () => { listing.show = k.dataset.show; keepShelf(); renderBrowser(); });
  for (const k of b.querySelectorAll('[data-by]')) k.addEventListener('click', () => { listing.by = k.dataset.by; keepShelf(); renderBrowser(); });
  $('seek').addEventListener('click', seek);
  b.querySelector('.find').addEventListener('keydown', e => { if (e.code === 'Escape') unseek(); });
  $('shelffold').addEventListener('click', () => { if (peeking) { unseek(); return; } listing.chosen = true; foldShelf(!listing.folded); });
  const career = MODE === 'career' && !practising(), selling = career && listing.show !== 'mine';
  for (const { title, line, accent, types } of shelfGroups()) {
    if (!types.some(t => open.has(t) || (selling && FACES[t]))) continue;
    const group = document.createElement('section'), tiles = document.createElement('div');
    group.className = 'group'; tiles.className = 'tiles';
    group.innerHTML = `<h4 class="tape"${accent ? ` style="--accent: ${accent}"` : ''}>${title}</h4>${line ? `<small class="line">${line}</small>` : ''}`;
    for (const type of types) {
      const face = FACES[type];
      if (!open.has(type)) { if (selling && face) tiles.append(forSale(type)); continue; }
      const it = tile(type);
      if (freshTypes.has(type)) it.classList.add('fresh');
      for (const e of ['pointerenter', 'focus']) it.addEventListener(e, () => getReady([type]), { once: true });
      it.addEventListener('click', () => { freshTypes.delete(type); it.classList.remove('fresh'); addDevice(type); unseek(); });
      tiles.append(it);
    }
    group.append(tiles); list.append(group);
    const go = document.createElement('button'), lead = tiles.firstChild.dataset.type;
    go.className = 'go'; go.title = title; go.setAttribute('aria-label', title); go.style.setProperty('--tint', tintOf(lead));
    go.innerHTML = `<img src="${picture(lead, 'icon')}" alt="" draggable="false">`;
    go.addEventListener('click', () => { list.scrollTop += group.getBoundingClientRect().top - list.getBoundingClientRect().top; });
    strip.append(go);
  }
  list.insertAdjacentHTML('beforeend', '<p class="nothing" hidden>nothing by that name</p>');
  shelfside.take(b);
  list.scrollTop = top;
  markPrices();
  foldShelf();
  document.querySelectorAll('.beacon').forEach(e => e.classList.remove('beacon'));
  beaconOn = null; beacon();
}

// ---------- a career: modules to buy (career.js). Until the shops in the scenes are built, the list sells them ----------
const placeName = id => SCENES.find(s => s.id === id)?.name ?? id;
function tile(type) {
  const it = document.createElement('button');
  it.className = 'item'; it.dataset.type = type; it.style.setProperty('--tint', tintOf(type));
  it.setAttribute('aria-label', FACES[type].model); it.setAttribute('aria-description', FACES[type].blurb);
  it.innerHTML = `<img src="${picture(type, 'icon')}" alt="" draggable="false">`;
  return it;
}
function forSale(type) {
  const face = FACES[type], gift = giftOf(type), it = tile(type);
  it.classList.add('forsale');
  it.addEventListener('click', () => {
    const at = soldAt(type, backdrop.scene.id);
    if (WITH[type]) say(face.model.toLowerCase(), `comes along with the ${FACES[WITH[type]].model}`, 2400);
    else if (gift) say(face.model.toLowerCase(), 'a gift: it comes by itself', 2200);
    else if (at?.scene === backdrop.scene.id) { const w = shopOf(at); w.go(it); say(face.model.toLowerCase(), at.picked ? 'on a table at the night market' : `in here: ${at.name}`, 3200); }
    else if (at) say(face.model.toLowerCase(), `sold by ${at.name} at ${placeName(at.scene)}`, 2600);
  });
  return it;
}
// can it be bought here and now? gap = what's still missing
function offer(type) {
  const at = soldAt(type, backdrop.scene.id), price = priceOf(type);
  if (!at || !price || !till) return null;
  const free = freeHere(type), gap = free ? {} : short(till.wallet, price), local = at.scene === backdrop.scene.id;
  return { free, at, price, gap, local, afford: local && !Object.keys(gap).length };
}
// what the card says about one that isn't yours yet
function saleWords(type) {
  const gift = giftOf(type), o = offer(type);
  if (WITH[type]) return `<em class="gift">free</em> it comes along with the ${FACES[WITH[type]].model}`;
  if (gift) return `<em class="gift">a gift</em> after your ${['first', 'second', 'third', 'fourth', 'fifth'][gift.after - 1]} purchase: ${gift.why}`;
  if (!o) return '';
  if (o.free) return '<em>free</em><span class="where yes">your first one here is on the house</span>';
  const mins = Math.max(0, ...Object.entries(o.gap).map(([k, v]) => v / Math.max(0.01, till.rate[k])));
  const where = !o.local ? `at ${placeName(o.at.scene)}` : o.afford ? o.at.picked ? 'at the market here' : 'in the shop here' : mins < 60 ? `about ${Math.max(1, Math.round(mins))} min` : 'feed your creatures';
  return `<span class="tag">${Object.entries(o.price).map(([k, v]) => `<i class="${o.gap[k] ? 'short' : ''}" style="--c:${KINDS[k].color}">${v}</i>`).join('')}</span><span class="where${o.afford ? ' yes' : ''}">${where}</span>`;
}
// the lamp on what can be bought here and now: called often, it only changes classes (and the words on an open card)
function markPrices() {
  if (MODE !== 'career' || !till) return;
  for (const it of $('browser').querySelectorAll('.forsale')) {
    const o = offer(it.dataset.type);
    it.classList.toggle('here', !!o?.local);
    it.classList.toggle('afford', !!o?.afford);
  }
  shelfside.again();
}
// buying, from the shop: says what happened ({ ok, text, more }) for the shop to show
function buy(type) {
  const face = FACES[type], gift = giftOf(type), at = soldAt(type, backdrop.scene.id), price = priceOf(type);
  if (gift) return { ok: false, text: `${face.model} is a gift`, more: 'it comes by itself' };
  if (!at || !price) return { ok: false, text: 'not for sale' };
  if (at.scene !== backdrop.scene.id) return { ok: false, text: `sold at ${placeName(at.scene)}` };
  const free = freeHere(type);
  if (!free && !till.spend(price)) return { ok: false, text: 'not yet', more: `${face.model}: ${sayPrice(short(till.wallet, price))} to go` };
  if (free) (progress.welcomed ??= []).push(at.scene);
  own(type); for (const t in WITH) if (WITH[t] === type) freshTypes.add(t);
  progress.bought = (progress.bought ?? 0) + 1;
  const gifts = GIFTS.filter(g => progress.bought >= g.after && !progress.owned.includes(g.type));
  gifts.forEach(g => own(g.type));
  saveProgress();
  shelf = unlocked();
  renderBrowser();
  return { ok: true, gifts, free, text: `${face.model} is yours`, more: gifts.length ? gifts.map(g => `and a gift: ${FACES[g.type].model}. ${g.why[0].toUpperCase() + g.why.slice(1)}.`).join(' ')
    : `from ${at.name} · it's in your module list now` };
}
// the first visit's present (career.js WELCOME): one module at this place, if it isn't too dear, until one is taken
function freeHere(type) { const at = soldAt(type, backdrop.scene.id); return MODE === 'career' && !!at && at.scene === backdrop.scene.id && !progress.welcomed?.includes(at.scene) && welcomes(type); }
function own(type) { if (!progress.owned.includes(type)) progress.owned.push(type); freshTypes.add(type); }

// ---------- mixer ----------
const chipColor = inst => getComputedStyle(els.get(inst.id) ?? document.body).getPropertyValue('--glow').trim() || '#ccc';
const desk = createDesk({ studio, el: mixerEl, nameOf, color: chipColor, select, show: id => els.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) });
// the MIXING DESK (mixdesk.js): the mixer over the whole window, in front of the place, while the rack plays on; loaded when its key is first pressed
let bigDesk = null; async function toMixdesk() {
  const w = await (bigDesk ??= import('./mixdesk.js').then(({ createMixdesk }) => createMixdesk({ studio, nameOf, power: setPower, mastering: toMasterdesk, key: storeKey('homebrew.studio.mixdesk'), remove: removeDevice, lamp: () => backdrop.lamp,
    effects: () => { const have = unlocked(), first = ['eq', 'comp', 'drive', 'delay']; return [...new Set([...first, ...GROUPS.find(g => g[0] === 'effects')[1]])].filter(t => TYPES[t] && isEffect(t) && !noBus(t) && have.has(t)).map(type => ({ type, name: FACES[type].model, brief: BRIEF[type] })); },
    rest: on => { riding = on; document.body.classList.toggle('desking', on); restScreens(on); } }))).catch(err => { console.error(err); bigDesk = null; say('the mixing desk did not load', 'try again in a moment', 2500); });
  if (!w || viewing || riding) return; if (window.studio) window.studio.mixdesk = w; w.open();
}
mixerEl.addEventListener('hb-mixdesk', toMixdesk);
// the MASTERING DESK (masterdesk.js): the last step, for the whole mix
let lastDesk = null; async function toMasterdesk() {
  const w = await (lastDesk ??= import('./masterdesk.js').then(({ createMasterdesk }) => createMasterdesk({ studio, power: setPower, key: storeKey('homebrew.studio.masterdesk'), lamp: () => backdrop.lamp, mixing: toMixdesk, rest: on => { riding = on; document.body.classList.toggle('desking', on); restScreens(on); } }))).catch(err => { console.error(err); lastDesk = null; say('the mastering desk did not load', 'try again in a moment', 2500); });
  if (!w || viewing || riding) return; if (window.studio) window.studio.masterdesk = w; w.open();
}
mixerEl.addEventListener('hb-masterdesk', toMasterdesk);
function renderMixer() { desk.render(); if (selected) select(selected); }

// ---------- sound-reactive glow (as in DB-4): sources by their level, effects by their channel ----------
let outLvl = 0, lastPulse = 0;
const outBuf = new Float32Array(256), lastQ = new Map();
function pulse(now) {
  raf(pulse);
  if (riding) return;
  backdrop.paint?.(studio.forPaint());
}
function glow(now) {
  raf(glow);
  if (riding || now - lastPulse < 50) return;
  lastPulse = now;
  if (studio.running && studio.meters) {
    studio.meters[0].getFloatTimeDomainData(outBuf);
    let s = 0;
    for (const x of outBuf) s += x * x;
    outLvl = Math.max(Math.min(1, Math.max(0, (20 * Math.log10(Math.sqrt(s / outBuf.length) + 1e-6) + 50) / 40)), outLvl - 0.03);
  } else outLvl = 0;
  for (const [id, el] of els) {
    const inst = studio.inst.get(id), ch = studio.channelOf(id);
    const v = inst.level ? inst.level() : ch ? desk.levelOf(ch)() : outLvl * 0.7;
    const q = Math.round(v * 20) / 20;
    if (lastQ.get(el) !== q) { lastQ.set(el, q); el.style.setProperty('--pulse', q); }
  }
  { const h = studio.forHands(); backdrop.hands(h); pull.tip(h ? [...h.lean, h.shake] : [0, 0, 0]); } backdrop.choir(studio.forChoir());
  backdrop.light(lamps(), now, { ...studio.forLight(), dark: studio.running ? studio.darkest() : null }, reliefs, turns, cinema.on ? pull.span : null);
}
studio.addEventListener('repeat', e => backdrop.repeat(e.detail));
studio.addEventListener('glitch', e => backdrop.glitch(e.detail));
// for the light on the rack: where every module (its body, not the air around it: glass on a stand isn't lit) and its screen is, the colour it glows in, and how bright
let paint = null;      // the brush (paint.js)
// the pottery wheel (devices/bodies/wheel.view.js): over the window, in front of the place, while the rack plays on; loaded when WHEEL on the palette is first pressed
const outside = createOutside({ backdrop, pots });      // painted pieces that stand in the places
let pottery = null; const toWheel = async p => {
  const w = await (pottery ??= import('../../devices/bodies/wheel.view.js').then(({ createWheel }) => createWheel({ studio, backdrop, palette, pots, outside: { ...outside, ROOM }, say, locked: (dial, i) => MODE === 'career' && lockedIn(progress.colours ?? [], dial, i), power: setPower, kept: storeKey('homebrew.studio.wheel'), rest: on => { riding = on; document.body.classList.toggle('potting', on); restScreens(on); } }))).catch(() => { pottery = null; say('the wheel did not load', 'try again in a moment', 2500); });
  if (!w || viewing || riding) return; paint.show(false); if (window.studio) window.studio.wheel = w; w.open(p, q => { paint.show(true); paint.pick(q); });
};
const screens = new WeakMap(); let reliefs = [], turns = [];      // turns: which of its parts stand turned (body.js), as [id, list]; reliefs: the address of each one's relief.webp, in the same order
function lamps() {
  const list = new Float32Array(els.size * 12);
  let i = 0;
  reliefs = []; turns = [];
  const now = performance.now(), ox = cinema.on ? pull.span?.x ?? 0 : 0;
  for (const [id, el] of els) {
    const inst = studio.inst.get(id);
    if (!inst) continue;
    let s = screens.get(el);
    if (!s) {
      const r = el.getBoundingClientRect(), z = r.width / el.offsetWidth || 1, inside = e => { const q = e.getBoundingClientRect(); return [(q.left - r.left) / z, (q.top - r.top) / z, q.width / z, q.height / z]; };      // z: the rack may stand far away
      const screen = el.querySelector('hb-screen, .board'), front = el.querySelector(':scope > .front'), solid = +(front?.dataset.solid ?? 0), f = front && inside(front), c = /^#(..)(..)(..)$/.exec(chipColor(inst)) ?? [0, 'cc', 'cc', 'cc'];
      screens.set(el, s = { front, body: f && [f[0], f[1] + solid, f[2], f[3] - solid], screen: screen ? inside(screen) : [0, 0, 0, 0], glow: [1, 2, 3].map(k => (parseInt(c[k], 16) / 255) ** 2) });
    }
    const [mx, my] = cinema.on ? pull.shift(el) : [0, 0], x = (parseFloat(el.style.left) || 0) + mx - ox, y = (parseFloat(el.style.top) || 0) + my, on = studio.running && inst.p.on?.value !== 0;
    const [bx, by, bw, bh] = s.body ?? [0, 0, parseFloat(el.style.width) || 0, parseFloat(el.style.height) || 0], [sx, sy, sw, sh] = s.screen;
    reliefs.push(el.classList.contains('building') || el.classList.contains('coming') ? null : paint?.relief(id, s.front?.dataset.relief ?? null) ?? s.front?.dataset.relief ?? null); turns.push(el.turns ? [id, el.turns] : null);
    list.set([x + bx, y + by, bw, bh, x + sx, y + sy, sw, sh, ...s.glow, on && !arrival.asleep(el, now) ? 0.10 + 0.34 * (lastQ.get(el) ?? 0) + arrival.flare(el, now) : 0], i++ * 12);
  }
  return list.subarray(0, i * 12);
}
raf(pulse); raf(glow);

// ---------- power ----------
let song = null;                // the jar shelf playing (song.js)
let wanted = false;             // on or off as last asked for: starting takes a moment
async function setPower(on) {
  if (!on && demo && !shown()) { endDemo(false); return; }
  if (!on) song?.halt();
  wanted = on;
  if (on) { await studio.start(); if (!wanted) { studio.stop(); return; } display.analyser = studio.analyser; }
  else { studio.stop(); setTimeout(() => { if (!studio.running) stopRec(); }, 350); }      // after the fade
  awake(on);
  if (on && shown()) holdKeys();
  if (on) arrival.wake();
  document.body.classList.toggle('powered', on);
  $('rpower').setAttribute('aria-pressed', on);
  $('power').setAttribute('aria-pressed', on);
  $('power').children[1].textContent = on ? 'stop' : 'start';
  backdrop.power();
}
$('power').addEventListener('click', () => setPower(!studio.running));
document.addEventListener('visibilitychange', () => { if (!document.hidden && studio.running) awake(true); });      // the browser lets go of it when the page is hidden
display.face = () => ({ awake: studio.running, happy: studio.running && [...studio.inst.values()].some(i => i.dev?.held?.length), ouch: false });

// ---------- keyboard: notes go to the selected lead or sampler, else the first one ----------
const HOME = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'];
const UPPER = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'];
const PIANO = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16, Quote: 17 };
const leadTarget = (chosen = selected?.kind === 'dev' ? selected.id : null) => {
  // a selected player (ARPEGGIATOR, SEQUENCER...) has no sound: the keys go to what it plays
  const s = chosen && studio.inst.get(chosen), lead = s && isPlayable(s.type) && s.type !== 'arp' ? s : (s && isPlayer(s.type) && studio.seqTarget(s.id)) || [...studio.inst.values()].find(i => isSynth(i.type));
  const part = lead && !splitId(lead.id)[1] && TYPES[lead.type].picked?.(lead.p);           // the section its keyboard is set to
  return part ? lead.parts.get(part) : lead;
};
function keyHz(code, lead) {
  const T = studio.tuning(lead), K = keyOf(studio.home(), T), s = SCALES[T.scale.option];
  if (!s) return code in PIANO ? K.semiHz(PIANO[code]) : null;
  let i = HOME.indexOf(code);
  if (i >= 0) return K.degreeHz(i);
  i = UPPER.indexOf(code);
  return i >= 0 ? K.degreeHz(s.length + i) : null;
}
// one undo for everything: knobs, cables, adding, removing and moving devices, whole racks
const history = createHistory({ exclude: [LEVEL, LIGHT], take: () => studio.doc(), put: doc => studio.apply(doc), onSettle: () => { save(); refill.run(); } });
const edited = () => { if (!loading) history.touch(); };
// what an undo step was about
function kindOf([a, b]) {
  const pick = f => [a, b].map(d => JSON.stringify(f(d))), differ = f => { const [x, y] = pick(f); return x !== y; };
  const n = b.devices.length - a.devices.length;
  if (differ(d => d.devices.map(x => x.id).sort())) return Math.abs(n) === 1 ? (n > 0 ? 'device back' : 'device taken out') : 'rack';
  if (differ(d => [d.wires.map(String).sort(), d.spaceFx, d.masterFx, d.devices.map(x => [x.id, x.opts.links?.filter(Boolean).length ? x.opts.links : null, x.opts.fan, x.opts.presses, x.opts.target, x.opts.also])])) return 'cable';
  if (differ(d => [d.paint, d.devices.map(x => x.opts.paint)])) return 'paint';
  if (differ(d => d.devices.map(x => [x.id, x.x, x.y]))) return 'move';
  return 'knobs';
}
const playing = new Map();
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyZ' || e.code === 'KeyY')) {
    e.preventDefault();
    if (shown()) { say('not in here', 'turn a knob back by hand, or press the same thing in the manual again', 2600); return; }
    if (demo) { endDemo(); return; }
    const redo = e.code === 'KeyY' || e.shiftKey, ok = redo ? history.redo() : history.undo();
    say(redo ? 'redo' : 'undo', ok ? '✓ ' + kindOf(ok) : 'nothing to ' + (redo ? 'redo' : 'undo'), 900);
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); if (!e.repeat && !$('codekey').hidden) saveFile(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const c = e.code;
  if (e.key === '/') { e.preventDefault(); seek(); return; }
  if (c === 'Space') { if (e.target.closest?.('button')) return; e.preventDefault(); if (!e.repeat) setPower(!studio.running); return; }
  if (c === 'Delete' || c === 'Backspace') { if (selected?.kind === 'dev') { e.preventDefault(); removeDevice(selected.id); } return; }
  if (c === 'Escape') { select(null); for (const i of studio.inst.values()) i.dev?.allNotesOff?.(); return; }
  if (c === 'KeyC' && e.shiftKey) { say('cables', cables.style(!cables.cords) ? 'new: weight and light' : 'as they were', 1800); return; }
  if (c === 'KeyL' && e.shiftKey) { say('light', backdrop.relief() ? 'real: on what stands out' : 'as it was', 1800); return; }
  if (c === 'KeyC') { $('cables').click(); return; }
  if (/^Digit[1-8]$/.test(c)) {           // the cues of the selected VIDEO, else the first one
    const sel = selected?.kind === 'dev' && studio.inst.get(selected.id), v = sel?.type === 'video' ? sel : [...studio.inst.values()].find(i => i.type === 'video');
    if (v && !e.repeat) v.cue(c.at(-1) - 1, e.shiftKey);
    return;
  }
  const lead = leadTarget();
  if (!lead || keyHz(c, lead) == null) return;
  e.preventDefault();
  if (!e.repeat && playKey(c, inst => keyHz(c, inst))) latency.played(e.timeStamp);
});
// a note by hand, from the computer's keys or a MIDI keyboard: hzOf(the instrument it goes to), loud 0..1 (left out = as ever),
// own = the module this player keeps, whatever is selected (several people at one rack). true = it plays
function playKey(id, hzOf, loud, own = null) {
  const chosen = (own && studio.inst.has(own) ? own : null) ?? (selected?.kind === 'dev' ? selected.id : null), lead = leadTarget(chosen), arp = chosen && studio.inst.get(chosen)?.type === 'arp' ? chosen : null;
  if (!lead) return false;
  if (!studio.running || !lead.dev) { say('press space', 'to start'); return false; }
  if (lead.type === 'sampler' && !lead.dev.buf) { say('press sample first', 'it records what is playing', 2500); return false; }
  if (arp && !studio.seqTarget(arp)) { say('plays nothing yet', 'plug its NOTES into an instrument', 2500); return false; }
  const hz = hzOf(lead);
  studio.press(lead, id, hz, arp, loud);
  playing.set(id, lead);
  say(nameOf(lead), fmt.note(hz), 900);
  return true;
}
function liftKey(id) { const l = playing.get(id); if (l) { studio.lift(l, id); playing.delete(id); } }
addEventListener('keyup', e => liftKey(e.code));
addEventListener('blur', () => { for (const id of [...playing.keys()]) if (!id.startsWith('midi')) liftKey(id); });      // a MIDI keyboard is heard behind other windows too
const latency = createLatency({ key: storeKey('homebrew.studio.sound'), button: $('delay'), card: $('delaycard'), studio, say, again: () => { endDemo(); save(); try { sessionStorage.setItem('homebrew.back', MODE); } catch {} location.reload(); } });      // how long from a key to its sound, and the way it goes
// STOP, PLAY, REC, TAP, BACK and FORWARD on a MIDI keyboard, as long as no cable is in them (devices/midikeys.js)
const keyTaps = tapper(studio, () => {}, { idle: true, then: 'the whole rack follows' });
function midiPress(id) {
  if (id === 'play' || id === 'stop') { if (studio.running !== (id === 'play')) setPower(id === 'play'); return true; }
  if (id === 'rec') { if (!demo) rec(); return true; } if (id === 'tap') { if (!demo) keyTaps.tap({ timeStamp: performance.now() }); return true; }
  if (id !== 'back' && id !== 'on') return false;
  const all = [...studio.inst.values()].filter(i => i.x != null && isPlayable(i.type)).sort((a, b) => a.y - b.y || a.x - b.x); if (!all.length) return true;      // from one instrument to the next
  const at = selected?.kind === 'dev' ? all.findIndex(i => i.id === selected.id) : -1, to = all[(at + (id === 'on' ? 1 : at < 0 ? 0 : -1) + all.length) % all.length]; select({ kind: 'dev', id: to.id }); els.get(to.id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); say(nameOf(to), 'plays now', 1500); return true;
}
const midi = createMidi({ played: t => latency.played(t), button: $('midi'), press: midiPress, store: modeKey('homebrew.studio.midi'), wanted: storeKey('homebrew.studio.midi.on'), studio, play: playKey, lift: liftKey, say, may: () => !demo,
  chosen: () => (selected?.kind === 'dev' && studio.inst.has(selected.id) ? { id: selected.id, name: nameOf(studio.inst.get(selected.id)) } : null),
  pad: (track, loud) => {                    // drum pads: the selected DRUMS, else the first one
    const sel = selected?.kind === 'dev' && studio.inst.get(selected.id), d = sel?.type === 'drums' ? sel : [...studio.inst.values()].find(i => i.type === 'drums'); if (!d) return false;
    if (studio.running && d.dev) d.dev.hit(track, undefined, loud); else say('press space', 'to start'); return true;
  } });
studio.midiOn = () => $('midi').getAttribute('aria-pressed') === 'true';
caseEl.addEventListener('pointerdown', e => { if (e.target === caseEl) select(null); });
// a video file dropped on a VIDEO goes in there, a sound file on a DISC PLAYER; anywhere else it gets a new one. A video dropped on a DISC PLAYER gives it only its sound
addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
addEventListener('drop', e => {
  const f = e.dataTransfer?.files[0];
  if (!f) return;
  e.preventDefault();
  if (f.name.endsWith(ENDING)) { if ($('codekey').hidden) say('not in a career', 'files open in SANDBOX and TUTORIAL', 2500); else loadFile(f).catch(err => say("can't open this", err.message, 3500)); return; }
  const there = studio.inst.get(e.target.closest?.('.dev')?.dataset.id);
  const type = f.type.startsWith('video/') ? (there?.type === 'disc' ? 'disc' : 'video') : f.type.startsWith('audio/') || /\.(wav|mp3|ogg|flac|m4a|aac|opus)$/i.test(f.name) ? 'disc' : null;
  if (!type) { say('not sound or video', 'drop a sound or video file here', 2500); return; }
  if (!unlocked().has(type)) { say('not yet', `you don't own a ${FACES[type].model}`, 2500); return; }
  if (there?.type !== type) addDevice(type);
  (there?.type === type ? there : [...studio.inst.values()].findLast(i => i.type === type))?.open(f);
});

// ---------- saves ----------
for (const knob of document.querySelectorAll('.bar hb-knob, .scenebar hb-knob')) knob.title = helpFor('top', knob.getAttribute('param'));
const CURRENT = modeKey('homebrew.studio.current');
let loading = false;
function save() { if (!loading && !demo && !borrowed) try { localStorage.setItem(CURRENT, JSON.stringify(studio.doc())); } catch {} }
// a switch stepped on by a controller's button or an LFO is no step for undo, but it is kept once it has been still for a moment. During a demo or a ride the rack isn't the player's
let stepped = 0;
bus.addEventListener('pressed', () => { clearTimeout(stepped); stepped = setTimeout(() => { if (loading || demo || borrowed) return; history.amend(); save(); }, 800); });
function load(doc) {
  loading = true;
  els.forEach(el => el.remove()); els.clear();
  studio.load(doc);
  loading = false;
  layoutAll();
  save();
}

// clearing or loading a whole rack is one step back with ctrl+z, like anything else
function replaceRack(doc) {
  endDemo();
  select(null);
  load(doc); arrival.again();
  history.touch();
  queueMicrotask(clearKey);      // once that step is on record
}
function clearKey() {
  const empty = !studio.inst.size;
  $('clearguard').hidden = $('lessons').hidden = $('codekey').hidden = $('jarkey').hidden = $('rec').hidden = false;
  if (MODE === 'career') {
    $('codekey').hidden = true;                  // codes are for SANDBOX (a career will take them as loans)
    $('jarkey').hidden ||= !progress.owned?.includes('jar');      // INTO A JAR is the JAR's: bought at NEON COAST
  }
  jars.state();
  $('clear').disabled = $('clearcover').disabled = empty && !history.canUndo;
  $('clear').textContent = empty && history.canUndo ? 'undo' : 'clear rack';
  const g = $('clearguard');
  g.classList.toggle('bare', empty);            // UNDO needs no cover
  if (empty) g.classList.remove('open');
  $('clear').tabIndex = empty || g.classList.contains('open') ? 0 : -1;
}
// CLEAR RACK sits under a flip-up cover, like a switch on hardware that shouldn't be hit by accident: lift it, then press.
// It closes by itself a moment after the mouse leaves.
const guard = $('clearguard');
let shut = 0, sweeping = false;
function shutCover() { clearTimeout(shut); guard.classList.remove('open'); if (studio.inst.size) $('clear').tabIndex = -1; }
$('clearcover').addEventListener('click', () => {
  guard.classList.add('open');
  $('clear').tabIndex = 0;
  $('clear').focus({ preventScroll: true });
  clearTimeout(shut); shut = setTimeout(shutCover, 5000);
});
guard.addEventListener('pointerenter', () => clearTimeout(shut));
guard.addEventListener('pointerleave', () => { if (guard.classList.contains('open')) { clearTimeout(shut); shut = setTimeout(shutCover, 1400); } });
$('clear').addEventListener('click', async () => {
  if (sweeping) return;
  endDemo();
  if (!studio.inst.size) { if (history.undo()) say('undo', 'your rack is back', 1800); return; }
  sweeping = true;
  try { await sweepOut(); } finally { sweeping = false; }
  shutCover();
  replaceRack(studio.blank());
  say('rack cleared', 'ctrl+z brings it back', 2600);
});
// the cables drop first, then the modules fall out of the rack, top to bottom
function sweepOut() {
  const devs = [...els.values()], wires = document.querySelector('.cords') ?? document.querySelector('svg.cables');
  if (!devs.length) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tops = devs.map(el => el.offsetTop), first = Math.min(...tops), span = Math.max(1, Math.max(...tops) - first);
  wires?.classList.add('dropping');
  devs.forEach((el, i) => {
    el.style.setProperty('--late', calm ? '0s' : `${(0.08 + (tops[i] - first) / span * 0.34 + seed(el.dataset.id, 3) * 0.07).toFixed(3)}s`);
    el.style.setProperty('--tilt', `${(seed(el.dataset.id, 5) * 9 - 4.5).toFixed(1)}deg`);
    el.classList.add('leaving');
  });
  return new Promise(r => setTimeout(() => { wires?.classList.remove('dropping'); r(); }, calm ? 220 : 880));
}

// ---------- demos: the studio plays a track by itself (demo.js), then the player's rack comes back ----------
// Meanwhile nothing is saved, recorded for undo or counted as a discovery or a step in the manual.
// all: one after another. From one demo to the next the player's rack stays put away
async function startDemo(which, all = false) {
  if (song.on) setPower(false);
  const mine = { which, all, rack: demo?.rack ?? studio.doc(), on: demo?.on ?? wanted, scene: demo?.scene ?? backdrop.scene.id, folded: demo?.folded }, { title, rack, ready } = which;
  leaveBattle(demo); if (which.battle) warLoads().catch(() => { war = null; });
  if (demo) { studio.conductor?.stop(); studio.conductor = null; demo.cross?.remove(); demo.beam?.stop(); cinema.stop(); studio.stop(); } else history.hold(true);
  demo = mine;
  getReady(rack.devices.map(d => d.type));
  if (which.camera && which.score[0].scene && which.score[0].scene !== backdrop.scene.id) { backdrop.set(which.score[0].scene); showScene(); }      // the place first, then the camera
  select(null);
  load(rack); arrival.again(); mine.folded ??= questEl.classList.contains('folded'); if (which.tries) questEl.classList.add('folded');      // (the manual would lie over the buttons)
  document.body.classList.add('demo'); document.body.classList.toggle('manual', !!which.manual); if (which.manual) { questEl.classList.remove('folded'); renderQuest(); }
  renderDemos(); beacon(); visuals.again();
  await setPower(true);                   // also starts counting at step 0
  if (demo !== mine) return;              // stopped while the sound was starting
  if (ready) {
    say(title, 'the players are sitting down', 6000);
    await Promise.race([Promise.all([ready(studio), which.camera && cinema.play(which)]), new Promise(r => setTimeout(r, which.camera ? 30000 : 8000))]);      // a sheet without its film would be nothing to look at
    if (demo !== mine) return;
    studio.restart();
  }
  if (which.camera) cinema.roll();
  if (which.beam) mine.beam = makeProjector(studio, which.beam, { calm: reduced });
  if (which.passages) {                   // somebody plays it, and calls up its parts
    mine.cross = crossOf(which, k => studio.callUp(k));
    studio.conductor = createPassages(studio, which, { onPart: (k, p, again) => { mine.cross.playing(k); if (!again) say(title, p.name, 3000); }, onNext: k => mine.cross.waits(k) });
    if (which.scene && which.scene !== backdrop.scene.id) { backdrop.set(which.scene); showScene(); }
  } else if (which.tries) { studio.conductor = createTries(studio, which, { els, wrap: $('rackwrap'), reduced, leave: () => endDemo() }); $('rackwrap').scrollTo({ top: 0 }); say(title, which.score[0].name, 6000); }
  else studio.conductor = createConductor(studio, which, { onPart: part => {
    say(title, part.name, 4000);
    if (part.scene && part.scene !== backdrop.scene.id) { backdrop.set(part.scene); showScene(); }
    const el = els.get(part.show), wrap = $('rackwrap');
    if (!el || mine.still || pull.cam) return;
    // the manual wants it at the very top. Only the rack scrolls: scrollIntoView would push the whole page up as well
    if (which.manual) { let top = -12; for (let e = el; e && e !== wrap; e = e.offsetParent) top += e.offsetTop; wrap.scrollTo({ behavior: reduced ? 'auto' : 'smooth', top }); }      // (offsets, not rects: it may still be falling into its place)
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  }, onEnd: () => { if (which.jam) return; const next = mine.all && DEMOS.slice(DEMOS.indexOf(which) + 1).find(d => !d.jam); if (next) startDemo(next, true); else endDemo(); } });
  if (which.battle) toBattle(mine);
}
// on: should the player's own rack sound afterwards? As it was before, unless they pressed stop
function endDemo(on = demo?.on) {
  if (!demo) return;
  const { rack, scene, folded } = demo;
  leaveBattle(demo);
  studio.conductor?.stop(); demo.cross?.remove(); cinema.stop();
  if (scene !== backdrop.scene.id) { backdrop.set(scene); showScene(); }
  studio.conductor = null;
  demo.beam?.stop();
  studio.stop();
  select(null);
  load(rack);
  demo = null; visuals.again();
  history.hold(false);
  document.body.classList.remove('demo', 'manual'); trying = null; if (folded === false) questEl.classList.remove('folded');
  renderDemos();
  setPower(on);
  clearKey(); renderQuest();
  say('your rack is back', page ? 'just as you left it' : 'the demo is over', 2600);
}
// the view follows the music until the player takes over
for (const type of ['wheel', 'pointerdown']) $('rackwrap').addEventListener(type, () => { if (demo) demo.still = true; }, { passive: true });
// the list under the DEMOS key (a popover: the browser opens and closes it)
function renderDemos() {
  const time = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`, now = demo?.which;
  $('demo').setAttribute('aria-pressed', !!demo);
  // three columns, so that all of it is in sight in any window (the user, 2027-01-02: it went off the page). A line has room for about 38 letters
  const groups = [['to listen to', d => !d.jam && !FILMS.includes(d)], ['to play yourself', d => d.jam], ['with film', d => FILMS.includes(d)]];
  const row = d => `<button data-demo="${DEMOS.indexOf(d)}"${d === now ? ' class="now" aria-current="true"' : ''}><b>${d.title}</b><small>${d.about}</small><i>${d === now ? 'playing' : d.jam ? d.hands : time(lengthOf(d))}</i></button>`;
  $('demos').innerHTML = groups.map(([name, is]) => `<section><h4>${name}</h4>${DEMOS.filter(is).map(row).join('')}</section>`).join('')
    + `<footer><button data-demo="all"><b>play them all</b><i>${time(DEMOS.reduce((a, d) => a + (d.jam ? 0 : lengthOf(d)), 0))}</i></button>${demo ? '<button data-demo="stop" class="stop"><b>stop, back to my rack</b></button>' : ''}</footer>`;
}
$('demos').addEventListener('beforetoggle', e => {
  if (e.newState !== 'open') return;
  const r = $('demo').getBoundingClientRect();
  $('demos').style.left = `${Math.max(8, Math.min(innerWidth - Math.min(860, innerWidth - 16) - 8, r.left))}px`; $('demos').style.top = `${r.bottom + 14}px`;
});
$('demos').addEventListener('click', e => {
  const pick = e.target.closest('button')?.dataset.demo;
  if (!pick) return;
  $('demos').hidePopover();
  if (pick === 'stop') endDemo(); else startDemo(pick === 'all' ? DEMOS.find(d => !d.jam) : DEMOS[+pick], pick === 'all');
});
renderDemos();

// ---------- jars: the whole rack recorded into one loop, kept with the rack it came from (devices/jar.js) ----------
let filling = null;
const jarKey = $('jarkey'), jarSay = jarKey.querySelector('.say');
function jarDone() { jarSay.textContent = 'jars'; jarKey.classList.remove('filling'); jarKey.style.removeProperty('--fill'); jars.progress(null); }
function stopFilling() { if (!filling) return; filling.cancel(); filling = null; jarDone(); say('jar', 'not filled', 1800); }
// records the rack → what the shelf keeps (jars.js), or null. swap: the jar takes the rack's place at once
async function fillJar(bars, { swap, name }) {
  if (filling) return null;
  if (demo) { say('not now', 'stop the demo first: a jar holds your own rack', 2600); return null; }
  if (!studio.inst.size) return null;
  if (song.on) setPower(false);
  const warm = !studio.running;
  if (warm) { await setPower(true); await new Promise(r => setTimeout(r, 250)); }
  if (!studio.running || filling) return null;
  const take = (filling = studio.fill(bars, { warm }));
  // the glass fills with light as the bars go in
  jarKey.classList.add('filling');
  const show = () => {
    const now = studio.ac.currentTime, k = Math.max(0, Math.min(1, (now - take.at) / take.len)).toFixed(3), left = `${Math.max(0, Math.ceil(take.at + take.len - now))} s`;
    jarSay.textContent = now < take.at ? 'waiting for the bar' : `filling · ${left}`;
    jarKey.style.setProperty('--fill', k); jars.progress(k, now < take.at ? 'from the next bar' : left);
  };
  const tick = setInterval(show, 100); show();
  say('jar', `${bars} bars from the next one · keep playing`, 2400);
  const got = await take.done;
  clearInterval(tick);
  if (filling !== take) return null;
  filling = null;
  jarDone();
  if (!got) { say('jar', 'nothing was heard: is something playing?', 2800); return null; }
  const sample = 'jar' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), recipe = studio.doc(), jar = { sample, bars, bpm: got.bpm, phase: got.phase };
  try { await studio.samples.put(sample, { l: got.l, r: got.r, rate: got.rate, body: got.body }); } catch { say('jar', 'not filled: the browser has no room left', 2800); return null; }
  if (swap) replaceRack(studio.jarDoc(recipe, { ...jar, name }));
  return { ...jar, recipe };
}
// a jar from the shelf onto the rack: at a spot, or where there is room. On a channel as flat as in jarDoc, so it sounds as its rack did;
// the first thing on an empty rack brings its tempo and key along
function putJar({ sample, bars, bpm, phase, name, recipe, redo, look, paint }, spot) {
  if (demo) { say('not now', 'stop the demo first', 2200); return; }
  const first = !studio.inst.size;
  adding = true;
  let inst;
  try {
    if (first) { const { key, tempo, swing } = recipe.panel; studio.keyHz.set(key); studio.tempo.set(tempo); studio.swing.set(swing); }
    inst = studio.add('jar', { opts: { sample, recipe, bars, bpm, phase, name, ...(redo && { redo }), ...(look && { label: look }), ...(paint && { labelPaint: paint }) } }); if (redo) queueMicrotask(() => refill.run());
  } finally { adding = false; }
  const row = studio.channelOf(inst.id); for (const [k, v] of Object.entries({ level: 1, send: 0, pan: 0 })) row?.p[k].set(v);
  if (spot) { Object.assign(inst, beside(inst, spot.x, spot.y)); resolve(inst); layoutAll(); edited(); }      // where it's dropped it stays; what is under it makes room
  select({ kind: 'dev', id: inst.id });
  const el = els.get(inst.id); el?.classList.add('arriving'); setTimeout(() => el?.classList.remove('arriving'), 900);
  el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  const off = !first && Math.abs(bpm - studio.tempo.value) > 0.5;
  say(name, off ? `made at ${Math.round(bpm)} bpm: it keeps that speed, and starts again on the bar` : 'on the rack · OPEN goes inside it', off ? 4200 : 2600);
}
const labels = createLabels({ say, longest: 24 });
const jars = createJars({ label: labels.open, song: () => song && { on: song.on, play: async id => { const why = busyNow(); if (why) { say('not now', why, 2400); return; } await song.play(id); jars.state(); }, stop: () => setPower(false) }, open: (jar, recipe) => inside.enterShelf(jar, recipe), ask: () => queueMicrotask(() => refill.run()), studio, el: $('jarshelf'), key: modeKey('homebrew.studio.jars'), button: jarKey, say, fill: fillJar, stop: stopFilling, put: putJar, tint: tintOf,
  note: hz => fmt.note(hz).replace(/-?\d+$/, ''),
  rackAt: (x, y) => {      // the spot whose middle is under the hand
    const w = $('rackwrap').getBoundingClientRect(), r = caseEl.getBoundingClientRect(), [cols, rows] = FACES.jar.size;
    if (x < Math.max(w.left, r.left) || x > r.right || y < w.top || y > w.bottom) return null;
    return { x: Math.max(0, Math.min(COLS - cols, Math.round((x - r.left) / fit.k / G - cols / 2))), y: Math.max(0, Math.round((y - r.top) / fit.k / G - rows / 2)) };
  } });
song = createSong({ studio, jars: jars.list, now: jars.now, power: setPower, say });
// a jar whose rack was changed is recorded again in the background (refill.js): not a step of its own for undo
const refill = createRefill({ studio, shelf: jars.jobs, fresh: inst => { history.amend(); save(); say(nameOf(inst), 'recorded again', 1800); }, failed: inst => say(nameOf(inst), 'could not be recorded again: it keeps its old sound', 3600) });
const busyNow = () => (demo ? 'stop the demo first' : filling ? 'a jar is being filled' : borrowed || riding ? 'finish what is running first' : '');
// OPEN on a jar (devices/bodies/jar.js): its rack takes the place of this one until it's closed (inside.js)
const inside = createInside({ studio, el: $('injar'), key: modeKey('homebrew.studio.inside'), history, say, nameOf, soon: refill.soon,
  keepShelf: jars.keepRack, free: () => { const why = busyNow(); if (why) say('not now', why, 2400); else if (song.on) setPower(false); return !why; },
  swap: doc => { select(null); history.hold(true); load(doc); history.hold(false); },
  entered: () => { arrival.again(); $('rackwrap').scrollTop = 0; clearKey(); if (MODE === 'career') renderBrowser(); }, mayKeep: MODE !== 'career',
  done: id => { if (lesson() === BASICS && !inside.practising) leaveLesson(); if (MODE === 'career') renderBrowser(); arrival.again(); if (id) { select({ kind: 'dev', id }); els.get(id)?.scrollIntoView({ block: 'nearest' }); } queueMicrotask(clearKey); refill.run(); } });
// a click on the label of a jar on the rack
caseEl.addEventListener('hb-label', e => { const jar = studio.inst.get(e.detail); if (!jar || demo) return; labels.open(jar.labelled(), got => { const i = studio.inst.get(jar.id); if (!i) return; Object.assign(i.opts, { name: got.name, label: got.look }); if (got.paint.length) i.opts.labelPaint = got.paint; else delete i.opts.labelPaint; studio.dispatchEvent(new Event('links')); studio.dispatchEvent(new Event('change')); }); });
studio.addEventListener('links', () => { for (const i of studio.inst.values()) i.relabel?.(); });
caseEl.addEventListener('hb-open', e => inside.enter(e.detail));
// COPY: the same jar once more, switched off (two at once would only be louder), under the next free letter
caseEl.addEventListener('hb-copy', e => {
  const jar = studio.inst.get(e.detail), why = busyNow(); if (!jar) return; if (why) { say('not now', why, 2400); return; }
  const { n, index, paint: _, labelPaint, label, ...opts } = JSON.parse(JSON.stringify(jar.opts)), base = nameOf(jar).toLowerCase().replace(/ [b-z]$/, '').slice(0, 22), names = new Set([...studio.inst.values()].map(i => nameOf(i).toLowerCase()));
  const letter = [...'bcdefghijklmnopqrstuvwxyz'].find(c => !names.has(`${base} ${c}`)) ?? 'z';
  select({ kind: 'dev', id: jar.id }); adding = true; let inst;
  try { inst = studio.add('jar', { opts: { ...opts, name: `${base} ${letter}`, ...(label && { label: [label[0], label[1] + 3 & 7] }) }, params: { on: 0, level: jar.p.level.base, tone: jar.p.tone.base } }); } finally { adding = false; }
  const from = studio.channelOf(jar.id), row = studio.channelOf(inst.id); for (const k of ['level', 'send', 'pan']) row?.p[k].set(from?.p[k].base ?? (k === 'level' ? 1 : 0));
  select({ kind: 'dev', id: inst.id }); els.get(inst.id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); refill.run();
  say(nameOf(inst), 'switched off for now · OPEN it and change it a little', 3200);
});
caseEl.addEventListener('hb-shelve', async e => {
  const jar = studio.inst.get(e.detail); if (!jar || demo) return;
  const { sample, bars, bpm, phase, recipe, redo, label, labelPaint } = jar.opts, name = nameOf(jar).toLowerCase();
  if (redo) { say(name, 'in a moment: it is being recorded again', 2400); return; }
  jars.toggle(true); if (jars.holds(sample)) { say(name, 'is on the shelf already', 2200); return; }
  if (await jars.shelve({ name, sample, bars, bpm, phase, ...(label && { look: label }), ...(labelPaint && { paint: labelPaint }), recipe: JSON.parse(JSON.stringify(recipe)) })) say(name, 'on the shelf', 2200);
});

// ---------- save code: the rack as a line of text (code.js) ----------
const codeBox = $('codebox'), codeIn = $('codein');
async function openCode() {
  codeBox.hidden = false;
  codeIn.value = $('codewhy').textContent = $('filewhy').textContent = ''; $('codeload').disabled = true;
  const shelf = await jars.pack(), jarsToo = $('codejars'); jarsToo.hidden = !shelf.length; $('codeout').value = '';
  const code = await toCode(studio, jarsToo.getAttribute('aria-pressed') === 'true' ? shelf : null), files = [...studio.inst.values()].filter(i => recordingsOf(i.opts).length && !(i.type === 'jar' && i.opts.recipe)).map(nameOf);
  $('codeout').value = code; $('codesize').textContent = `${code.length} characters`;
  const painted = Object.keys(studio.paint).length || [...studio.inst.values()].some(i => i.opts.paint || i.opts.labelPaint) || shelf.some(j => j.paint);
  $('codenote').textContent = [files.length && `Not in the code: what ${files.join(', ')} recorded or loaded. Sound and video are too big for text. The settings and cues are in it, and the names of video files.`,
    (shelf.length || [...studio.inst.values()].some(i => i.type === 'jar' && i.opts.recipe)) && 'Jars go along as the racks they hold, and record themselves again where the code is loaded.',
    painted && 'Your painting is not in the code: a file keeps it.'].filter(Boolean).join(' ');
  $('codeout').scrollTop = 0; $('filesave').focus();
}
$('codejars').addEventListener('click', e => { const b = e.currentTarget; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); openCode(); });
function closeCode() { codeBox.hidden = true; $('codekey').focus(); }
async function loadCode(text) { await bring(await fromCode(text, studio)); }
async function bring({ shelf, ...doc }) {
  replaceRack(doc); const jarred = shelf && await jars.unpack(shelf), mine = jarred && jars.aside();
  // a jar without its sound is recorded from the rack it holds
  const lost = await missing(studio), empty = lost.map(g => studio.inst.get(g.id)).filter(i => i?.type === 'jar' && i.opts.recipe);
  for (const i of empty) i.opts.redo = 1; if (empty.length) { history.amend(); save(); refill.run(); }
  const gone = lost.filter(g => !empty.some(i => i.id === g.id)), first = gone[0] && studio.inst.get(gone[0].id);
  if (first) say(`${nameOf(first)} needs its ${first.type === 'video' ? 'video' : 'recording'}`, gone[0].wants ? `open ${gone[0].wants}` : 'it is not on this computer', 5000);
  else say('rack loaded', jarred ? `and ${shelf.length} jar${shelf.length === 1 ? '' : 's'}${mine ? ' · yours are set aside at the end of the shelf' : ''}` : 'ctrl+z brings yours back', jarred ? 4200 : 2600);
}
// the same rack as a file, with its recordings (project.js)
let saving = false;
async function saveFile() {
  if (saving) return;
  if (demo) { say('not now', 'stop the demo first: this saves your own rack', 2600); return; }
  saving = true; say('saving…', '', 4000);
  try {
    const { blob, lost } = await toFile(studio, await jars.pack());
    download(blob, ENDING);
    say('saved', lost ? `${lost} recording${lost === 1 ? ' was' : 's were'} not on this computer` : `in your downloads · ${blob.size > 1e6 ? (blob.size / 1e6).toFixed(1) + ' MB' : Math.ceil(blob.size / 1e3) + ' KB'}`, 3200);
  } catch (err) { console.warn(err); say('not saved', 'it is too big for this browser', 3200); }
  saving = false;
}
async function loadFile(f) { say('opening…', f.name, 4000); await bring(await fromFile(f, studio)); }
$('filesave').addEventListener('click', saveFile);
$('fileopen').addEventListener('click', () => $('filein').click());
$('filein').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try { await loadFile(f); closeCode(); } catch (err) { $('filewhy').textContent = `Can't open this: ${err.message}.`; }
});

// ---------- REC: what is heard, as a WAV ----------
const recKey = $('rec'), LONGEST_TAKE = 20 * 60;      // s: it is all kept in memory
let taking = 0;      // the timer that shows how long it has been
async function rec() {
  if (taking) { stopRec(); return; }
  if (!studio.running) await setPower(true);
  if (!studio.running || taking) return;
  studio.recorder.start(); recKey.setAttribute('aria-pressed', true);
  const show = () => { const s = Math.floor(studio.recorder.seconds); recKey.children[1].textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= LONGEST_TAKE) stopRec(); };
  taking = setInterval(show, 250); show();
  say('recording', 'press again to stop', 2000);
}
async function stopRec() {
  if (!taking) return;
  clearInterval(taking); taking = 0;
  const long = recKey.children[1].textContent;
  recKey.setAttribute('aria-pressed', false); recKey.children[1].textContent = 'rec';
  download(await studio.recorder.stop(), '.wav');
  say('recorded', `${long} · a WAV in your downloads`, 3200);
}
recKey.addEventListener('click', rec);
addEventListener('beforeunload', e => { if (taking) e.preventDefault(); });

$('codekey').addEventListener('click', openCode);
$('codecopy').addEventListener('click', async () => {
  $('codeout').select();
  try { await navigator.clipboard.writeText($('codeout').value); } catch { document.execCommand('copy'); }
  $('codecopy').textContent = 'copied'; setTimeout(() => { $('codecopy').textContent = 'copy'; }, 1500);
});
codeIn.addEventListener('input', () => { $('codewhy').textContent = ''; $('codeload').disabled = !codeIn.value.trim(); });
$('codeload').addEventListener('click', async () => { try { await loadCode(codeIn.value); closeCode(); } catch (err) { $('codewhy').textContent = `Can't load this: ${err.message}.`; } });
codeBox.addEventListener('click', e => { if (e.target === codeBox) closeCode(); });
codeBox.addEventListener('keydown', e => {                 // typing here plays no notes and undoes no knobs
  e.stopPropagation();
  if (e.code === 'Escape') closeCode();
  if (e.code === 'Enter' && e.target === codeIn) { e.preventDefault(); if (codeIn.value.trim()) $('codeload').click(); }
});
// a code pasted anywhere on the page
addEventListener('paste', e => {
  const text = e.clipboardData?.getData('text') ?? '';
  if (e.target.closest?.('textarea, input') || !looksLikeCode(text) || practising()) return;
  e.preventDefault();
  loadCode(text).catch(err => say("can't load this code", err.message, 3500));
});

// ---------- cables ----------
// a knob's full name: "FILTER 1 cutoff", "mixer 2 level"
function describe(id) {
  const [dev, local] = id.split('.'), inst = studio.inst.get(dev), name = getParam(id)?.label.replace(/ \d+$/, '') ?? local;
  return inst ? `${nameOf(inst)} ${name}` : dev === 'master' ? `master ${name}` : dev.startsWith('ch') ? `mixer channel ${dev.slice(2)} ${name}` : name;
}
const pull = createPullback({ backdrop, wrap: $('rackwrap'), rack: caseEl, calm: matchMedia('(prefers-reduced-motion: reduce)') });      // HIDE ALL where the rack can stand in the place
const cinema = createCinema({ studio, backdrop, pull, els, rack: caseEl, wrap: $('rackwrap'), view: on => { if (viewing !== on) view(on); }, calm: matchMedia('(prefers-reduced-motion: reduce)'), key: storeKey('homebrew.studio.camera'), button: $('rcam') });      // demos with a film in the place and a camera
const cables = createCables({ studio, els, say, describe, nameOf, cam: () => pull.cam, still: () => pull.still, ribboned: ribbons.joined, lamp: () => backdrop.lamp, follow: pull.follow });
till = createTill({ studio, els, till: $('till'), quiet: () => !!demo || !!studio.singing || practising(), boost: kind => (knackOf(progress.origin)?.double === kind ? 2 : 1) });
if (MODE === 'career') { loadMakers().then(() => { renderBrowser(); markPrices(); }); setInterval(markPrices, 1000); }
studio.focusOn = id => { select({ kind: 'dev', id }); els.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
const CABLES = storeKey('homebrew.studio.hideCables');
function showCables(on) {
  document.body.classList.toggle('no-cables', !on);
  $('cables').setAttribute('aria-pressed', on);
  try { localStorage.setItem(CABLES, on ? '' : '1'); } catch {}
}
showCables(localStorage.getItem(CABLES) !== '1');
$('cables').addEventListener('click', () => showCables(document.body.classList.contains('no-cables')));

// ---------- the place behind the rack ----------
// ---------- hide all: only the scene, and a small remote to come back ----------
let viewing = false, still = 0;
function view(on) {
  viewing = on;
  if (on) { cinema.hidden(true, !demo?.beam); pull.out(); } else { pull.back(); cinema.hidden(false); }
  document.body.classList.toggle('viewing', on);
  $('remote').hidden = $('viewshield').hidden = !on; visuals.view(on);
  if (on) { wake(); $('rback').focus({ preventScroll: true }); } else $('viewkey').focus({ preventScroll: true });
  dispatchEvent(new Event('resize'));
}
function wake() { still = performance.now(); document.body.classList.remove('still'); }
$('viewkey').addEventListener('click', () => { paint.show(false); view(true); });
createWindow({ key: $('viewkey'), studio, backdrop, sizeOf, tint: tintOf, busy: () => viewing || riding, calm: matchMedia('(prefers-reduced-motion: reduce)') });
paint = createPaint({ studio, els, rack: caseEl, backdrop, button: $('paintkey'), say, fit, wheel: toWheel, dials: el => mountDials(el, studio), busy: () => !!demo || !!borrowed || document.body.classList.contains('arriving') });
// the films the music mixes (not over a demo that has a film or a camera of its own)
const visuals = createVisuals({ studio, backdrop, remote: $('remote'), key: storeKey('homebrew.studio.visuals'), allowed: () => !demo?.which.beam && !demo?.which.camera, calm: matchMedia('(prefers-reduced-motion: reduce)') });
$('rback').addEventListener('click', () => view(false));
$('rprev').addEventListener('click', () => { backdrop.next(-1, true); showScene(); });
$('rnext').addEventListener('click', () => { backdrop.next(1, true); showScene(); });
$('rpower').addEventListener('click', () => setPower(!studio.running));
addEventListener('pointermove', () => viewing && wake());
addEventListener('keydown', e => {
  if (!viewing) return;
  wake();
  if (e.code === 'Escape') { e.stopImmediatePropagation(); view(false); }
  if (e.code === 'Space' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); setPower(!studio.running); }
}, true);
setInterval(() => { if (viewing && performance.now() - still > 3000 && !$('remote').matches(':hover, :focus-within:focus-visible')) document.body.classList.add('still'); }, 500);
// its screen: the scene's name going by, and the level of the whole mix
$('remotescreen').paint = (cx, w, h, u, now, col) => {
  const name = backdrop.scene.folder ? backdrop.scene.name : 'no scene', tw = textWidth(name) + 12;
  const x = textWidth(name) <= w - 4 ? Math.round((w - textWidth(name)) / 2) : Math.round(w - (now / 70) % (tw + w));
  pixelText(cx, name, x, 2, 1, col.fg);
  const n = Math.round(outLvl * (w - 4));
  cx.fillStyle = col.acc; cx.fillRect(2, h - 3, n, 2);
  cx.fillStyle = col.dim; cx.fillRect(2 + n, h - 3, w - 4 - n, 2);
};
// a career: the stands (shop.js), what a place sells set out in the scene: PARIS' paint seller, and every shop that can't be walked into here (no WebGL). The rack is scrolled to the top meanwhile, so the picture is where the spots were read
let keptScroll = 0;
// the paint seller in PARIS (colours.js): paints and tools for the pottery wheel, for the sugar that lies pressed in the SUGAR JAR's tray
const colours = () => progress.colours ?? [], paintSeller = {
  list: () => COLOURS.map(c => c.id), name: id => colour(id).name, line: id => colour(id).blurb, maker: id => (colour(id).dial === 'finish' ? 'paint' : id === 'comb' ? 'a tool' : 'a stamp'), try: id => colour(id).try,
  pic: id => new URL(`../../scenes/paris/goods/${id}.webp`, import.meta.url).href, who: () => 'the paint seller · he takes sugar cubes', owned: colours, free: () => false, stays: true, land: () => $('paintkey'),
  price: id => { const [s, n] = colour(id).price; return { [s]: n }; }, color: k => sugarOf(k).color, label: k => sugarOf(k).name, say: cubes, motes: v => Math.max(4, Math.round(v * 14)),
  get wallet() { return Object.fromEntries(Object.entries(studio.pantry.purse).map(([i, n]) => [SUGARS[i].id, n])); },
  kinds() { const w = this.wallet; return SUGARS.map(s => s.id).filter(k => w[k] > 0); },
  none: '<em>no sugar cubes yet: ants carry it home, a SUGAR JAR under the ANT FARM collects it</em>',
  chips: price => Object.entries(price).map(([k, v]) => `<i class="lump" style="--c:${sugarOf(k).color}" data-kind="${k}">${cubes(v)}<em>${sugarOf(k).name}</em></i>`).join(''),
  missing(price) { const w = this.wallet; return Object.fromEntries(Object.entries(price).map(([k, v]) => [k, v - (w[k] ?? 0)]).filter(([, v]) => v > 1e-6)); },
  short: gap => Object.keys(gap).map(k => { const at = placeName(sugarOf(k).scene); return `ants find it at ${at}`; }).join(', '),
  buy(id) {
    const c = colour(id), [s, n] = c.price; if (!studio.pantry.spend(SUGARS.indexOf(sugarOf(s)), n)) return { ok: false, text: 'not yet', more: `${c.name} costs ${n < 1 ? 'half a cube' : 'a cube'} of ${sugarOf(s).name}: ants find it at ${placeName(sugarOf(s).scene)}` };
    (progress.colours ??= []).push(id); saveProgress(); return { ok: true };
  },
};
// a shop one walks about in (shops/shop.view.js), loaded when its key is pressed. The rack is stopped meanwhile; what is bought in there goes on it on the way out
let store = null, bag = []; const toStore = async (id, key) => {
  const s = await (store ??= import('../../shops/shop.view.js').then(({ createStore }) => createStore({ say, failed: () => shop.show(), rest: on => { riding = on; document.body.classList.toggle('riding', on); restScreens(on); backdrop.rest(on); },
    what: t => { const mine = (progress.owned ?? []).includes(t); const price = priceOf(t), free = !mine && freeHere(t), gap = mine || free || !price ? {} : short(till.wallet, price), missing = Object.entries(gap);
      return { name: FACES[t].model, line: BRIEF[t] ?? '', can: !mine && !!price && !missing.length, free, price: mine || !price ? '' : free ? 'free' : Object.entries(price).map(([k, v]) => `<i class="${gap[k] ? 'short' : ''}">${v} ${KINDS[k].label}</i>`).join(''),
        state: bag.some(b => b.type === t) ? 'Yours. It will be on your rack when you leave' : mine ? 'Yours already' : free ? 'Your first one here is on the house' : '',
        rows: mine || free || !price ? [] : Object.entries(price).map(([k, v]) => [KINDS[k].label.replace(/^./, c => c.toUpperCase()), v, Math.floor((till.wallet[k] ?? 0) + 1e-6)]) }; },
    buy: t => { const r = buy(t); if (r.ok) { bag.push({ type: t, r }); clicks.play('stamp', innerWidth / 2); r.more = r.gifts.map(g => `and a gift: ${FACES[g.type].model}`).join(' · '); } return r; },
    left: () => { const list = bag; bag = []; shop.brought(list); },
    quiet: async () => { const ran = studio.running; if (ran) await setPower(false); return () => { if (ran && !studio.running) setPower(true); }; } }))).catch(() => { store = null; say('the shop did not load', 'here is what it sells', 2500); shop.show(); });
  if (!s || riding) return; if (window.studio) window.studio.store = s; s.open(id, key);
};
const WALKS = { coast: [{ name: 'Casa Lumen', key: 'lumen', go: key => toStore('lumen', key) }, { name: 'the late shift', key: 'strip', makers: ['veloura', 'fosforo'], go: key => toStore('strip', key) }], campfire: { name: 'the night market', key: 'market', go: key => toStore('market', key) }, balcony: { name: 'the back alley', key: 'alley', go: key => toStore('alley', key) }, orbit: { name: 'the trading post', key: 'orbit', go: key => toStore('orbit', key) }, foundry: { name: 'the iron cathedral', key: 'foundry', go: key => toStore('foundry', key) }, beach: { name: 'the beach settlement', key: 'beach', go: key => toStore('beach', key) } };
const shopOf = at => { const all = [WALKS[at.scene]].flat(); return all.find(w => w.makers?.includes(at.maker)) ?? all[0]; };      // who sells it, where a place has several shops
const shop = createShop({ el: $('shop'), walks: WALKS, trades: { paris: paintSeller }, place: () => backdrop.scene.id, owned: () => progress.owned ?? [], buy, makers: makersNow, free: freeHere,
  land: type => { const inst = addDevice(type); freshTypes.delete(type); renderBrowser(); return inst && els.get(inst.id); },
  clicks: { play: (...a) => clicks.play(...a) },
  till: { get wallet() { return till.wallet; }, get rate() { return till.rate; } },
  shown: on => {
    const wrap = $('rackwrap');
    backdrop.dolly(on ? 1 : 0);                      // the stands are where the whole place is seen from
    if (!on) { keptScroll = wrap.scrollTop; wrap.scrollTop = 0; } else wrap.scrollTop = keptScroll;
    document.body.classList.toggle('shopping', !on); backdrop.stand({ hide: !on });
  } });
// the snowy clearing: up to the tree, and what is under it (tree.js). What was unwrapped joins the studio while it runs
const tree = createTree({ el: $('tree'), backdrop, clicks: { play: (...a) => clicks.play(...a) },
  welcome: async type => { await studio.learn(type); await readMakers(); shelf = unlocked(); freshTypes.add(type); renderBrowser(); showScene(); },
  land: type => { const inst = addDevice(type); freshTypes.delete(type); renderBrowser(); return inst && els.get(inst.id); },
  visit: id => { backdrop.set(id); showScene(); say('scene', backdrop.scene.name); },
  shown: on => {
    const wrap = $('rackwrap'); backdrop.dolly(on ? 1 : 0);
    if (!on) { keptScroll = wrap.scrollTop; wrap.scrollTop = 0; } else wrap.scrollTop = keptScroll;
    document.body.classList.toggle('shopping', !on); backdrop.stand({ hide: !on });
  } });
$('treekey').addEventListener('click', () => tree.show());
function showScene() {
  $('scenename').textContent = backdrop.scene.name; document.body.classList.toggle('no-scene', !backdrop.scene.folder);
  if (shop.open && !shop.has(backdrop.scene.id)) shop.close();
  $('treekey').hidden = MODE === 'career' || !backdrop.scene.apart; $('scene').classList.toggle('snowed', snows() || (MODE === 'career' && !!backdrop.scene.apart && !allOpen()));      // in a career the map has a sign for it
  $('treekey').classList.toggle('waits', !allOpen());
  pull.moved(viewing);
}
const clicks = createClicks({ key: storeKey('homebrew.studio.clicks'), button: $('clicks') });
clicks.via = () => latency.direct.ac;      // through the sound helper they go its way too
const arrival = createArrival({ els, wrap: $('rackwrap'), cables, clicks, place: () => !!backdrop.scene.folder, calm: matchMedia('(prefers-reduced-motion: reduce)') });      // how it all comes up, and START
// The way into the dollhouse (../terror, a page of its own): the rack falls silent, everything goes black, and the house is there.
// Paid once, it stays open in this mode until that is started over. Coming back starts the studio in the mode one left, with the rack as it was
const HOUSE_OPEN = modeKey('homebrew.studio.house');
function enterHouse() {
  try { localStorage.setItem(HOUSE_OPEN, '1'); } catch {}
  const night = Object.assign(document.createElement('div'), { className: 'nightfall' });
  document.body.append(night); void night.offsetWidth; night.classList.add('on');
  endDemo(false); setPower(false); save();
  setTimeout(() => { location.href = `../terror/?from=${MODE}${storeKey('') ? '&bench' : ''}`; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 2200);
}
addEventListener('pageshow', e => { if (e.persisted) document.querySelector('.nightfall')?.remove(); });      // back with the browser's own key
// the scene key opens the list of places (travel.js); in a career going to one costs LIGHT. The remote of HIDE ALL still steps through them
let atlas = null; const atlasNow = () => (atlas ??= createMap({ travel: travel.desk, backdrop, till, clicks, who: id => (id === 'paris' ? 'the paint seller' : id === 'pines' ? (allOpen() ? 'the tree is still lit' : 'somebody left something under a tree') : id === 'cabin' ? 'the fire is lit, and somebody is asleep' : travel.who(id)),
  shops: id => (id === 'paris' ? [{ key: 'paints', name: 'the paint seller', go: () => shop.show() }] : id === 'pines' ? [{ key: 'tree', name: 'the tree', go: () => tree.show() }] : [WALKS[id] ?? []].flat()),
  shown: on => { document.body.classList.toggle('mapping', on); restScreens(on); } }));      // a career's map (map.js)
const travel = createTravel({ map: MODE === 'career' ? () => { const m = atlasNow(); if (window.studio) window.studio.atlas = m; return m; } : null, paid: MODE === 'career', dark: { found: () => !!localStorage.getItem(HOUSE_OPEN), enter: enterHouse },
  key: $('scene'), backdrop, makers: makersNow, clicks, tillEl: $('till'),
  till: { get wallet() { return till.wallet; }, spend: p => till.spend(p) }, hides, wayKey: modeKey('homebrew.studio.wayback'), go: id => { backdrop.set(id); showScene(); if (MODE !== 'career') say('scene', backdrop.scene.name); if (backdrop.scene.apart && (MODE === 'career' || !allOpen())) setTimeout(() => { if (backdrop.scene.apart) tree.show(); }, 2600); }, free: () => !!knackOf(progress.origin)?.free });
if (MODE === 'career') { $('rprev').hidden = $('rnext').hidden = true; $('scene').title = 'the map: where you are, where else you can go, and the shops'; $('scene').querySelector('span').textContent = 'map'; }
if (snows()) setTimeout(() => say('it is snowing', 'press the scene key', 6000), 2500);
$('scene').addEventListener('click', () => travel.open());
showScene();

// ---------- discoveries ----------
let found = null, fresh = null;
const logList = $('loglist'), logEl = $('log');
const when = ms => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
function renderLog() {
  const n = Object.keys(found).length;
  $('logcount').textContent = `${n}/${PHENOMENA.length}`;
  $('logkey').setAttribute('aria-pressed', n > 0);
  logList.innerHTML = PHENOMENA.map((ph, i) => found[ph.id]
    ? `<li class="got" style="--c:${ph.color}"><span class="no">${String(i + 1).padStart(2, '0')}</span><span class="tag">★ ${ph.tag}</span><b>${ph.name}</b><small class="jp">${ph.jp}</small><p>${ph.lore}</p><time>${when(found[ph.id].at)}</time></li>`
    : `<li class="unknown"><span class="no">${String(i + 1).padStart(2, '0')}</span><span class="tag">not yet</span><b>${ph.name}</b><p>to find it: ${ph.hint}</p></li>`).join('');
}
const toggleLog = (show = logEl.hidden) => { logEl.hidden = !show; };
$('logkey').addEventListener('click', () => toggleLog());
logEl.addEventListener('click', e => { if (e.target === logEl) toggleLog(false); });
addEventListener('keydown', e => { if (e.code === 'Escape' && !logEl.hidden) { toggleLog(false); e.stopImmediatePropagation(); } }, true);
// a discovery: in-world feedback right away (sweep, cheering creatures, sticker, display),
// and its story goes into the card, where it waits to be read
function discover(ph) {
  fresh = ph.id;
  celebrate();
  say('discovery!', ph.name, 4000);
  const now = unlocked(), opened = [...now].filter(t => !shelf.has(t));
  shelf = now;
  opened.forEach(t => freshTypes.add(t));
  if (lesson()) doneNote = `★ New find: ${ph.name}. ${firstLine(ph.lore)}`;      // don't interrupt a step
  else news.push({ ph, opened });
  caseEl.classList.remove('eureka'); void caseEl.offsetWidth; caseEl.classList.add('eureka');
  renderBrowser();
  renderLog();
  layoutAll();
  renderQuest();
}
found = watchPhenomena(studio, discover, () => !!demo || practising());
renderLog();

// ---------- what is kept about the player (progress.js) ----------
const firstRun = !readProgress();
const progress = readProgress() ?? {};
if (MODE === 'career') progress.owned ??= [...OWNED_FIRST];
// what the will left (will.js): taken in once, on the career's first run. The heirloom counts as a purchase for the gifts
const origin = (() => { try { return MODE === 'career' && firstRun ? JSON.parse(localStorage.getItem(modeKey('homebrew.studio.origin'))) : null; } catch { return null; } })();
if (origin && !progress.origin) {
  progress.origin = origin;
  if (origin.heirloom && !progress.owned.includes(origin.heirloom)) progress.owned.push(origin.heirloom);
  progress.bought = Math.max(progress.bought ?? 0, 1);
}
let shelf = unlocked();
const saveProgress = () => writeProgress(progress);
setInterval(() => { if (!demo) beacon(); }, 400);
if (MODE !== 'career') renderBrowser();      // (a career draws it once its makers are in)
function newMachine() {
  const drone = { id: 'blip1', type: 'blip', n: 1, opts: { ownShape: true, on: 1, hz: 55, level: 0.7, wave: 2 } };
  // a career starts with a DRONE plugged into a SLIME: press start, and points come in from the first second
  if (MODE === 'career') load({ devices: [drone, { id: 'slime1', type: 'slime', n: 1, opts: { on: 1, seed: 0 } }], channels: [{ id: 'ch1', sources: ['blip1'], fx: ['slime1'] }] });
  else if (MODE === 'sandbox') load(STARTER);
  else { load(PRACTICE); progress.basics = 0; }      // it begins with a page that says hello (below), then the basics, and their rack is the player's from the start
  if (MODE === 'career' && origin?.heirloom && TYPES[origin.heirloom]) for (const type of [origin.heirloom, ...Object.keys(WITH).filter(t => WITH[t] === origin.heirloom)]) { addDevice(type); freshTypes.add(type); }      // the heirloom is on the rack, next to them, with what belongs to it (the ANT FARM's SUGAR JAR)
  history.reset();
}
// the mode's key on the top bar goes back to the opening screen (start.js), where another mode can be picked or one started over
$('modekey').querySelector('span:last-child').textContent = MODES[MODE].name;
$('modekey').addEventListener('click', () => { endDemo(); save(); location.reload(); });
addEventListener('resize', () => { if (!peeking && !listing.chosen && listing.folded !== tight() && $('shelffold')) foldShelf(); });
createFit({ wrap: $('rackwrap'), rack: caseEl, changed: () => { if (studio.inst.size) layoutAll(); } });
try {
  const saved = JSON.parse(localStorage.getItem(CURRENT));
  if (!firstRun && saved?.devices) {
    load(saved);
    say('studio', 'rack restored');
    // recordings this rack no longer uses are forgotten (only here: never after a failed load)
    studio.samples.keepOnly([...racks().flatMap(r => samplesOf(r)), ...shelved()]).catch(() => {});      // any mode's rack and shelf keep their recordings
  } else { inside.forget(); newMachine(); }
} catch { inside.forget(); newMachine(); }
saveProgress();      // so the opening screen knows this mode has begun
history.reset();
clearKey(); refill.run();
if (lesson()) beginStep(); else if (MODE === 'tutorial') { if (progress.basics === 0 && !progress.lessons?.basics) part = 'hello'; renderQuest(); }
Promise.all([preloadDesk(), preloadDials()]);
arrival.first();
// HEAR IT PLAY on the opening screen (start.js): this demo, as soon as the studio is there
const asked = document.body.dataset.demo && DEMOS.find(d => d.title === document.body.dataset.demo);
if (asked) { delete document.body.dataset.demo; startDemo(asked); }
window.studio = { midi, latency, labels, cinema, visuals, arrival, studio, cables, backdrop, pull, clicks, paint, select, load, discover, build, inside, refill, jars, song };
