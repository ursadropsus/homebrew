// The place the rack stands in: a picture behind everything and its sound. Pure atmosphere: the sound goes straight to
// the speakers, so it is never in a recording, a SAMPLER or the meters, and neither is part of the rack or its undo.
// A scene = an entry here + a folder with its pictures (make.py), place.json, look.js (what moves)
// and sound.js. The drawing is in stage-worker.js.
import { define, fmt } from '../kit/params.js';
import { Ear } from './ear.js';
import { GROUNDS } from './grounds.js';
import { campfire } from './campfire/sound.js';
import { balcony } from './balcony/sound.js';
import { beach } from './beach/sound.js';
import { orbit } from './orbit/sound.js';
import { foundry } from './foundry/sound.js';
import { coast } from './coast/sound.js';
import { pines } from './pines/sound.js';
import { cabin } from './cabin/sound.js';
import { paris } from './paris/sound.js';
import { steppe } from './steppe/sound.js';
import { museum } from './museum/sound.js';

// gear: the light it throws on the devices, if it isn't the fire's (studio.css)
// stand: where the rack stands when everything else is hidden (pullback.js): at = its feet in the picture, wide = its width there, room = from
//   where to where in the window a rack of several bays may reach, depth = of that ground, as in the scene's look(), pull = how far the place
//   moves along with the camera, step = how much closer several bays stand, look = its light (custom properties, `.staged` in studio.css)
//   screen = where a film can be shown (film.js): a sheet's place in the picture, and its depth
const STANDS = {
  campfire: { at: [.398, .818], wide: .262, room: [.03, .53], depth: .62, pull: .6, step: .012, screen: { x: .578, y: .205, w: .262, h: .241, depth: .30 },
    look: { dark: .32, sepia: .18, edge: '1.6px -.6px .9px rgba(255, 142, 52, .85)', foot: '#4a3018', shadow: 'rgba(8, 5, 4, .60)', fall: 'perspective(700px) rotateX(48deg) skewX(-38deg)', long: '260px' } },
  balcony: { at: [.534, .766], wide: .24, room: [.10, .90], depth: 1, pull: .35,
    look: { dark: .34, sepia: .20, edge: '0 -1.5px .8px rgba(255, 222, 168, .75)', foot: 'transparent', shadow: 'rgba(8, 4, 3, .62)', fall: 'none', long: '46px' } },
  beach: { at: [.505, .822], wide: .262, room: [.18, .82], depth: .40, pull: 1, step: .018,
    look: { dark: .22, sepia: .14, edge: '0 -1.6px .8px rgba(255, 178, 104, .75)', foot: '#8d6250', shadow: 'rgba(24, 8, 14, .46)', fall: 'perspective(700px) rotateX(38deg)', long: '420px' } },
  orbit: { at: [.207, .770], wide: .25, room: [.04, .70], depth: 1, pull: .35,
    look: { dark: .28, sepia: 0, edge: '0 -1.5px .8px rgba(196, 226, 255, .85)', foot: 'transparent', shadow: 'rgba(3, 5, 9, .60)', fall: 'none', long: '54px' } },
  foundry: { at: [.315, .90], wide: .262, room: [.03, .585], depth: 1, pull: .35,
    look: { dark: .36, sepia: .18, edge: '1.6px -.4px .9px rgba(255, 138, 48, .85)', foot: 'transparent', shadow: 'transparent', fall: 'none', long: '0px' } },
  coast: { at: [.388, .694], wide: .25, room: [.06, .94], depth: .45, pull: .7,
    look: { dark: .24, sepia: 0, edge: '1px -1.4px .9px rgba(255, 112, 206, .90)', foot: 'transparent', shadow: 'rgba(22, 4, 34, .55)', fall: 'none', long: '60px' } },
  pines: { at: [.315, .850], wide: .25, room: [.03, .50], depth: .62, pull: .6, step: .012,
    look: { dark: .26, sepia: .04, edge: '1.4px -1px .9px rgba(255, 196, 128, .80)', foot: '#c3cde6', shadow: 'rgba(10, 16, 40, .50)', fall: 'perspective(700px) rotateX(48deg) skewX(-34deg)', long: '230px' } },
  cabin: { at: [.262, .800], wide: .25, room: [.03, .60], depth: .3, pull: .6, step: .012,
    look: { dark: .30, sepia: .16, edge: '1.6px -.6px .9px rgba(255, 150, 66, .80)', foot: 'transparent', shadow: 'rgba(10, 5, 2, .55)', fall: 'perspective(700px) rotateX(48deg) skewX(-40deg)', long: '220px' } },
  // in the road, where neither the carriages nor the people come (paris/life.js)
  paris: { at: [.370, .858], wide: .22, room: [.10, .90], depth: .5, pull: .6, step: .012,
    look: { dark: .30, sepia: .14, edge: '-1.4px -.8px .9px rgba(255, 184, 104, .80)', foot: 'transparent', shadow: 'rgba(12, 7, 26, .58)', fall: 'none', long: '64px' } },
  steppe: { at: [.258, .835], wide: .25, room: [.03, .46], depth: .62, pull: .6, step: .012,
    look: { dark: .32, sepia: .16, edge: '1.6px -.6px .9px rgba(255, 146, 56, .85)', foot: '#4d3a1a', shadow: 'rgba(8, 6, 4, .58)', fall: 'perspective(700px) rotateX(48deg) skewX(-40deg)', long: '250px' } },
  museum: { at: [.155, .845], wide: .22, room: [.02, .295], depth: .3, pull: .6, step: .012,
    look: { dark: .34, sepia: 0, edge: '1.4px -1.2px .9px rgba(196, 226, 240, .75)', foot: 'transparent', shadow: 'rgba(3, 8, 10, .60)', fall: 'none', long: '60px' } },
};
export const SCENES = [
  { id: 'none', name: 'none' },
  { id: 'campfire', name: 'campfire', folder: 'campfire/', sound: campfire },
  { id: 'balcony', name: 'city balcony', folder: 'balcony/', sound: balcony, gear: 'radial-gradient(ellipse 80% 45% at 45% 0%, rgba(255, 170, 90, .10), transparent)' },
  { id: 'beach', name: 'beach', folder: 'beach/', sound: beach, gear: 'radial-gradient(ellipse 70% 70% at 68% 30%, rgba(255, 130, 60, .13), rgba(255, 90, 60, .04) 60%, transparent)' },
  { id: 'orbit', name: 'orbit', folder: 'orbit/', sound: orbit, gear: 'radial-gradient(ellipse 60% 80% at 100% 15%, rgba(255, 236, 210, .11), rgba(150, 170, 255, .03) 60%, transparent)' },
  { id: 'foundry', name: 'foundry', folder: 'foundry/', sound: foundry, gear: 'radial-gradient(ellipse 70% 60% at 35% 100%, rgba(255, 110, 30, .12), rgba(255, 80, 20, .03) 60%, transparent)' },
  { id: 'coast', name: 'neon coast', folder: 'coast/', sound: coast, gear: 'radial-gradient(ellipse 70% 60% at 60% 40%, rgba(255, 80, 160, .11), rgba(120, 60, 255, .04) 60%, transparent)' },
  // apart: not on any list until it may be (`hides` in createBackdrop), and never where a career begins
  { id: 'pines', name: 'snowy clearing', folder: 'pines/', sound: pines, apart: true, gear: 'radial-gradient(ellipse 70% 60% at 75% 45%, rgba(255, 180, 90, .10), rgba(120, 160, 255, .05) 60%, transparent)' },
  // gift: nobody hears of it before that present is unwrapped (devices/wrapped.js)
  { id: 'cabin', name: 'cabin', folder: 'cabin/', sound: cabin, gift: 'giftf', gear: 'radial-gradient(ellipse 70% 60% at 80% 60%, rgba(255, 150, 60, .14), rgba(255, 110, 40, .04) 60%, transparent)' },
  { id: 'paris', name: 'Paris, after the rain', folder: 'paris/', sound: paris, gear: 'radial-gradient(ellipse 70% 60% at 22% 45%, rgba(255, 176, 92, .11), rgba(120, 90, 200, .04) 60%, transparent)' },
  { id: 'steppe', name: 'steppe', folder: 'steppe/', sound: steppe },
  // drums: its look wants to know every drum as it's heard, and what the hands on a GAMEPAD do (tell)
  { id: 'museum', name: 'drowned museum', folder: 'museum/', sound: museum, drums: true, gear: 'radial-gradient(ellipse 70% 60% at 50% 0%, rgba(176, 214, 235, .10), rgba(90, 140, 160, .03) 60%, transparent)' },
].map(s => ({ ...s, stand: STANDS[s.id] }));
export const LEVEL = 'scene.level', LIGHT = 'scene.light';

// { host: the studio, scroller: what scrolls, rack: what the light falls on, covers: elements a lamp can't be seen through,
//   key: where to remember the choice, hides(scene): this place isn't on offer here }. The light in front (light.js) also needs to know the modules: light(boxes), about 20 times a second
export function createBackdrop({ host, scroller, rack, covers = [], key, hides = () => false }) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key)) ?? {}; } catch {}
  const level = define({ id: LEVEL, label: 'sound', mod: false, min: 0, max: 1, default: 0.55, fmt: fmt.pct });
  const bright = define({ id: LIGHT, label: 'light', mod: false, min: 0, max: 1, default: 0.6, fmt: fmt.pct });
  if (saved.light != null) bright.set(saved.light, 'restore');
  if (saved.level != null) level.set(saved.level, 'restore');
  let scene = SCENES.find(s => s.id === saved.scene) ?? SCENES[1], worker = null, canvas = null, glow = null, cast = null, flare = null, gleam = null, ear = null, out = null, sound = null;
  let news = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const remember = () => { try { localStorage.setItem(key, JSON.stringify({ scene: scene.id, level: level.base, light: bright.base })); } catch {} };

  // ---------- picture ----------
  // A place comes up over the one before it, which stays until the new one has drawn itself: never a dark moment in between.
  // up = the place that is loading or showing (worker, canvas, glow, cast and flare are its parts), under = those it covers:
  // one, or a few when somebody clicks on while it still fades in
  let up = null, under = [];
  function drop(p) { if (!p || p.gone) return; p.gone = true; p.worker?.terminate(); for (const el of p.els) el.remove(); }
  // their light goes at once, their pictures when the fade of `by` is over: by that, not by the clock, as a busy page fades late
  function leave(by) {
    const old = under;
    const done = () => { if (up && up.els[0] !== by) return; old.forEach(drop); under = under.filter(p => !p.gone); };      // clicked on meanwhile: the next one clears up
    by.addEventListener('transitionend', done, { once: true });
    setTimeout(done, 5000);                                                           // should a fade ever not run
    for (const p of old) for (const el of p.els.slice(1)) { el.style.transition = 'opacity .6s'; el.style.opacity = 0; }
  }
  function hide() {
    under.forEach(drop); drop(up); under = [];
    up = worker = canvas = glow = cast = flare = gleam = null;
    document.body.classList.remove('in-scene');
  }
  function show() {
    if (up?.ready) under = [...under, up]; else drop(up);                              // clicked on before it was there: the last one seen stays
    if (under.length > 3) drop(under.splice(1, 1)[0]);                                // each one draws: never more than a few at once
    up = worker = canvas = glow = cast = flare = gleam = null;
    if (!scene.folder) { for (const p of under) p.els[0].classList.remove('on'); if (under.length) leave(under.at(-1).els[0]); document.body.classList.remove('in-scene'); return; }
    canvas = Object.assign(document.createElement('canvas'), { className: 'backdrop' });
    glow = Object.assign(document.createElement('div'), { className: 'sceneglow' });
    if (scene.gear) glow.style.background = scene.gear;
    cast = Object.assign(document.createElement('canvas'), { className: 'castlight' });
    flare = Object.assign(document.createElement('canvas'), { className: 'flare' });
    gleam = Object.assign(document.createElement('canvas'), { className: 'gleam' });
    for (const el of [canvas, glow, cast, flare, gleam]) el.setAttribute('aria-hidden', 'true');
    const me = up = { worker: null, els: [canvas, glow, cast, flare, gleam], ready: false }, mine = scene, light = glow;
    if (under.length) under.at(-1).els[0].after(canvas); else document.body.prepend(canvas);
    document.body.append(glow, flare); rack.append(cast, gleam);
    try {
      worker = me.worker = new Worker(new URL('stage-worker.js', import.meta.url), { type: 'module' });
      worker.onerror = e => { console.warn('no scene:', e.message); if (up === me) hide(); };
      worker.onmessage = ({ data: m }) => {
        if (up !== me) return;
        if (m.error) { console.warn('no scene:', m.error); hide(); return; }          // the plain dark room
        if (m.ready) { me.ready = true; me.els[0].classList.add('on'); if (mine.gear) light.style.opacity = 1; document.body.classList.add('in-scene'); leave(me.els[0]); }
        if (m.dull) { console.warn('no light in front:', m.dull); me.els[2].remove(); me.els[3].remove(); me.els[4].remove(); }
        if (m.glow) light.style.opacity = Math.round(m.glow * 50) / 50 * 0.8;
        if (m.lamp) me.lamp = m.lamp;
        if (m.cost) api.measured?.(m);
        if (m.piece) onPiece?.(m.piece);
      };
      const [off, a, b, c] = [canvas, cast, flare, gleam].map(c => c.transferControlToOffscreen());
      worker.postMessage({ canvas: off, cast: a, flare: b, gleam: c, size: area(), still: calm.matches, id: scene.id, near: near * (scene.stand?.pull ?? 0), screen: scene.stand?.screen, base: new URL(scene.folder, import.meta.url).href }, [off, a, b, c]);
      for (const c of coated()) worker.postMessage({ coat: c });                   // paint on the modules (paint.js)
      if (piecesHidden) worker.postMessage({ piece: { hide: true } }); standing();
      told = ''; holds = 'null'; beatAt = -1e4; scrolled(); lit(); if (news) worker.postMessage({ tell: news });
    } catch (err) { console.warn('no scene:', err.message); hide(); }
  }
  const area = () => [innerWidth, innerHeight].map(v => Math.round(v * devicePixelRatio));
  // a tall rack can be scrolled a long way: the place moves less and less, and never runs out of picture
  const scrolled = () => worker?.postMessage({ scroll: 1 - Math.exp(-scroller.scrollTop / 1400), ...(where && { room: { rack: [where[0], where[1] - scroller.scrollTop * zoom, where[2], where[3]] } }) });

  // ---------- light in front: what the worker needs to know about the rack and the music ----------
  let relief = true;                                                                  // real light on the fronts whose shape is known (relief.webp); off = as it was
  let coated = () => [], standing = () => {}, onPiece = null, piecesHidden = false;      // standing: whoever keeps the painted pieces sets them down again (outside.js)
  let turned = [], wasFilmed = false, wasSmall = false;      // filmed: the camera (cinema.js) has the rack: { x, w, h } = how far it reaches, in its own px
  let near = 1;                                                                       // the camera is close to the rack (dolly)
  let where = null, walls = [], lookAt = 0, zoom = 1, told = '', holds = 'null', echoed = false, painting = false;
  const lit = () => { const on = bright.value > 0; for (const c of [cast, flare, gleam]) if (c) c.hidden = !on; worker?.postMessage({ amount: bright.value * 1.5, ...(!on && { hold: null }) }); if (!on) holds = 'null'; };
  bright.on(() => { lit(); remember(); });
  let darkened = false;
  function light(boxes, now, { hold = null, echo = null, dark = null } = {}, maps = [], turns = [], filmed = null) {
    if (!worker || !(bright.value > 0)) return;
    if (host.running && !ear && host.analyser) ear = new Ear(host.analyser);
    if (calm.matches) for (let i = 11; i < boxes.length; i += 12) boxes[i] = boxes[i] > 0 ? 0.25 : 0;      // steady light
    if (ear && !calm.matches) worker.postMessage({ heard: ear.hear(now, host.running) });
    beat(now);
    if (dark ? !calm.matches : darkened) worker.postMessage({ dark }); darkened = !!dark;      // what a TSALAL MACHINE takes away (dark.js)
    // what FREEZE holds and DELAY echoes (hold.js)
    if (!calm.matches) {
      const text = JSON.stringify(hold);
      if (text !== holds) { holds = text; worker.postMessage({ hold: hold && { ...hold, at: hold.at + heardAt() } }); }
      if (echo || echoed) worker.postMessage({ echo });
      echoed = !!echo;
    }
    const small = document.body.classList.contains('staged');                         // standing in the place, small (pullback.js)
    if (!where || now - lookAt > 400 || small !== wasSmall || filmed || wasFilmed) {                                                           // the window's layout changes rarely
      lookAt = now;
      const r = rack.getBoundingClientRect();
      zoom = Math.min(small ? .999 : 1, Math.round(r.width / rack.offsetWidth * 1000) / 1000); wasSmall = small;      // on the page it is smaller in a narrow window (fit.js)
      where = [r.left, r.top + scroller.scrollTop * zoom, r.width, r.height];
      if (filmed) { zoom = r.width / rack.offsetWidth; where = [r.left + filmed.x * zoom, r.top + scroller.scrollTop * zoom, filmed.w * zoom, filmed.h * zoom]; }
      if (filmed || wasFilmed) for (const c of [cast, gleam]) Object.assign(c.style, filmed ? { left: filmed.x + 'px', width: filmed.w + 'px', height: filmed.h + 'px' } : { left: '', width: '', height: '' });
      wasFilmed = !!filmed;
      walls = filmed ? [] : covers.map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
    }
    const room = { size: [innerWidth, innerHeight], rack: [where[0], where[1] - scroller.scrollTop * zoom, where[2], where[3]], covers: walls, boxes, zoom, maps, turns, relief, filmed: !!filmed, away: small && !filmed }, text = JSON.stringify([room.size, room.rack, walls, zoom, relief, !!filmed, small]) + boxes.join() + maps.join(), moved = turns.length !== turned.length || turns.some((v, i) => v?.[1] !== turned[i]?.[1]);
    if (text !== told || moved) { told = text; turned = turns; worker.postMessage({ room }); }
  }
  // where the beat is, once a second and when it stops: who walks in PARIS keeps time with it
  let beatAt = 0, beating = false;
  function beat(now) {
    const last = host.running && host.beat?.heard.at(-1), stopped = !last && beating; if (!stopped && (!last || now - beatAt < 1000)) return;
    beatAt = now; beating = !!last; const dur = last && 15 / host.tempo.value; worker.postMessage({ beat: last ? { at: last.t + heardAt() - last.s % 16 * dur, dur } : null });
  }
  // from the sound's clock to the worker's: when something comes out of the speakers
  function heardAt() {
    const { ac } = host, o = ac.getOutputTimestamp?.(), rough = performance.now() / 1000 - ac.currentTime + (ac.outputLatency || 0);
    const exact = o?.performanceTime ? o.performanceTime / 1000 - o.contextTime : rough;
    return performance.timeOrigin / 1000 + (Math.abs(exact - rough) < 0.5 ? exact : rough);
  }
  // a BEAT REPEAT plays a slice again: the place and the light do too (replay.js), at the moment it comes out of the speakers
  function repeat({ t, end, from, ...m }) {
    if (!worker || calm.matches || !(bright.value > 0)) return;
    const shift = heardAt();
    worker.postMessage({ repeat: end != null ? { id: m.id, end: end + shift } : { ...m, slice: from, at: t + shift, from: from + shift } });
  }
  // a GLITCHER glitches: the place too (glitch.js), at the moment it is heard
  function glitch({ t, ...m }) { if (worker && !calm.matches && m.much > 0.01) worker.postMessage({ glitch: { ...m, at: t + heardAt() } }); }
  // a drum, for a place where drums do something: told now, with the moment it comes out of the speakers. And the hands on a controller, null once there are none
  host.addEventListener?.('struck', ({ detail: { t, track } }) => { if (worker && scene.drums && !calm.matches) worker.postMessage({ tell: { struck: { kind: track, at: t + heardAt() } } }); });
  // who sings, for a place where a CHOIR does something
  let singing = false; function choir(c) { if (!worker || !scene.drums || calm.matches || (!c && !singing)) return; singing = !!c; worker.postMessage({ tell: { sung: c } }); }
  let held = false, tipped = '0,0,0';
  function hands(h) { if (!worker || calm.matches) return;
    const tip = h ? [...h.lean, h.shake] : [0, 0, 0]; if (tip.join() !== tipped) { tipped = tip.join(); worker.postMessage({ tip }); }      // every place tips along
    if (!scene.drums) return; if (!(bright.value > 0)) beat(performance.now()); if (!h && !held) return; held = !!h; worker.postMessage({ tell: { hands: h } }); }
  scroller.addEventListener('scroll', scrolled, { passive: true });
  let sized = area().join(); addEventListener('resize', () => { const a = area(); if (a.join() === sized) return; sized = a.join(); worker?.postMessage({ resize: a }); });      // a new size empties the canvas: only when it is one
  let moved = 0;
  addEventListener('pointermove', e => {
    if (!worker || e.timeStamp - moved < 60) return;
    moved = e.timeStamp;
    worker.postMessage({ mouse: [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1] });
  }, { passive: true });
  calm.addEventListener('change', show);

  // ---------- sound: on while the rack is on ----------
  const loud = () => (host.running && scene.sound ? level.value ** 2 * 1.3 : 0);
  function listen() {
    if (!host.ac) return;
    if (!out) { out = host.ac.createGain(); out.gain.value = 0; out.connect(host.ac.destination); }
    if (host.running && scene.sound && !sound) {
      const g = host.ac.createGain(); g.connect(out);
      sound = { scene, g, ...scene.sound(host.ac, g, v => worker?.postMessage({ pop: v })) };
    }
    out.gain.setTargetAtTime(loud(), host.ac.currentTime, host.running ? 0.6 : 0.12);
  }
  function quiet() {
    const s = sound; sound = null;
    if (!s) return;
    s.g.gain.setTargetAtTime(0, host.ac.currentTime, 0.2);
    setTimeout(() => { s.dispose(); s.g.disconnect(); }, 1500);
  }
  level.on(() => { if (out) out.gain.setTargetAtTime(loud(), host.ac.currentTime, 0.05); remember(); });

  const api = {
    get scene() { return scene; },
    get picture() { return up?.ready ? up.els[0] : null; },                              // what it looks like right now, to copy from (window.js)
    coat(c) { worker?.postMessage({ coat: c }); }, coated(f) { coated = f; for (const c of f()) worker?.postMessage({ coat: c }); },      // a painted module's relief, or a part of it · all of them, for a new scene
    // painted pieces that stand here (pieces.js): what to tell the worker · where what it answers goes · who sets them down when a place comes up · can one stand here at all
    stand(m, give = []) { if (m.hide != null) piecesHidden = m.hide; worker?.postMessage({ piece: m }, give); }, placed(f) { onPiece = f; }, stands(f) { standing = f; f(); }, get grounds() { return GROUNDS[scene.id]; },
    light, repeat, glitch, hands, choir, relief(on = !relief) { relief = on; return on; }, get ear() { return ear; },
    // what lights the place, in px of the window, for things the page draws itself (the cables): null without a scene or with LIGHT at 0
    get lamp() { const l = up?.ready && up.lamp, k = Math.min(1.2, bright.value * 1.5); return l && k > 0 ? { x: l.at[0] * innerWidth, y: l.at[1] * innerHeight, reach: l.reach * innerWidth * 1.4, power: l.power * k, c: l.c } : null; },
    // where every DRAWPAD's spot is, every frame ([] once nobody paints): brush.js turns it into light in the place
    paint: list => { if (worker && !calm.matches && (list.length || painting)) worker.postMessage({ paint: list }); painting = list.length > 0; },
    set(id) { scene = SCENES.find(s => s.id === id) ?? SCENES[0]; quiet(); remember(); show(); listen(); },
    next(by = 1, places = false) {                                                      // places: only scenes that are a place (not 'none')
      let i = SCENES.indexOf(scene);
      do i = (i + by + SCENES.length) % SCENES.length; while ((places && !SCENES[i].folder) || hides(SCENES[i]));
      api.set(SCENES[i].id); return scene;
    },
    // how close the camera is to the rack, 1 to 0; now = exactly this, else it glides there. Only places with a stand move
    dolly(v, now = false) { if (v === near) return; near = v; if (scene.stand) worker?.postMessage({ near: v * scene.stand.pull, now }); },
    // the camera (cinema.js): the part of the window that is seen, [middle x, y, size]; cut = all at once
    led(v) { worker?.postMessage({ led: v }); },              // how askew the pull-back's camera stands, and how far in that is; null: the place tips by itself
    lens(v, cut = false) { worker?.postMessage({ lens: v, cut }); },
    film(m, give = []) { worker?.postMessage({ film: m }, give); },
    rest(on) { worker?.postMessage({ rest: on }); },                                    // nobody can see it (RIDE)
    // something only this place understands (its look's tell). `set` and `boxes` are remembered for when the place is shown again
    tell(m) { if (m.boxes) news = { set: m.set ?? news?.set ?? 0, boxes: { ...news?.boxes, ...m.boxes } }; worker?.postMessage({ tell: m }); },
    power: listen,                                                                     // after the rack is started or stopped
    skip: s => worker.postMessage({ test: { skip: s } }),                               // to look at a later moment
    pop: (v = 1) => worker?.postMessage({ pop: v }),                                     // what the scene does when its sound says so
    cost: (n = 60) => new Promise(ok => { api.measured = ok; worker.postMessage({ time: n }); }),
  };
  show();
  return api;
}
