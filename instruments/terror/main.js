// THE MODEL HOUSE, the page: hands on the sliders, the roof, the fire and the keys, and the light that follows the sound (docs/terror.md).
// The sound decides: whether the roof is open, on which chord, how far dread has come all arrive from the worklet (engine.state).
import { Engine } from './engine.js';
import { View } from './view.js';
import { Rite } from './rite.js';
import { Slate, BOX } from './slate.js';
const $ = id => document.getElementById(id), KEEP = 'homebrew.terror', clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEEP)) ?? {}; } catch { return {}; } })(), num = (x, d, a = 0, b = 1) => (Number.isFinite(x) ? clamp(x, a, b) : d);
const set = { road: num(saved.road, 0.35), dread: num(saved.dread, 0.15), key: Math.round(num(saved.key, 0, -5, 6)), crackle: num(saved.crackle, 0.4), keep: saved.keep ? 1 : 0, volume: num(saved.volume, 0.8) }; let sliders = !!saved.sliders, turn = num(saved.turn, 0, 0, 1e6) | 0, rite = new Rite(turn), known = !!saved.known;
const engine = new Engine(), view = new View($('view')), slate = new Slate($('salt')), stage = $('stage'); let lit = false, busy = false, held = false, lifted = !!saved.lifted, octave = 0, late;
const keep = () => { clearTimeout(late); late = setTimeout(() => { try { localStorage.setItem(KEEP, JSON.stringify({ ...set, lifted, sliders, turn, known })); } catch {} }, 300); };
const tell = () => { const { volume, ...k } = set; if (!sliders) Object.assign(k, { road: rite.road, dread: rite.dread, keep: 1 }); engine.set(k, volume * volume * 1.56); keep(); };      // 0.8 = as it was mixed
let hush; const say = (text, sec) => { clearTimeout(hush); if (sec) hush = setTimeout(() => say(''), sec * 1000); const el = $('say'); if (text) el.textContent = text; el.classList.toggle('on', !!text); };

// ---------- the two sliders on the rail ----------
function slider(id) { const el = $(id); const show = () => { el.setAttribute('aria-valuenow', Math.round(set[id] * 100)); view.caps[id === 'road' ? 0 : 1] = set[id]; }, move = v => { set[id] = clamp(v); show(); tell(); };
  const at = e => { const [a, b] = view.place.sliders[id], r = stage.getBoundingClientRect(); return ((e.clientX - r.left) / r.width - a[0]) / (b[0] - a[0]); }; let off = null;
  el.addEventListener('pointerdown', e => { if (e.button) return; el.setPointerCapture(e.pointerId); const v = at(e); off = Math.abs(v - set[id]) < 0.05 ? set[id] - v : 0; move(v + off); }); el.addEventListener('pointermove', e => { if (off != null) move(at(e) + off); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => { off = null; });
  el.addEventListener('wheel', e => { e.preventDefault(); move(set[id] - Math.sign(e.deltaY) * (e.shiftKey ? 0.005 : 0.025)); }, { passive: false }); el.addEventListener('dblclick', () => move(id === 'road' ? 0.35 : 0));
  el.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); move(set[id] + d * (e.shiftKey ? 0.005 : 0.025)); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); move(e.key === 'Home' ? 0 : 1); } }); show(); }
function lay() { const p = view.place, put = (el, x0, y0, x1, y1) => Object.assign(el.style, { left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${(x1 - x0) * 100}%`, height: `${(y1 - y0) * 100}%` }); for (const id of ['road', 'dread']) { const [a, b] = p.sliders[id]; put($(id), a[0] - 0.014, a[1] - 0.033, b[0] + 0.014, a[1] + 0.033); }
  const h = p.hearth; put($('hearth'), h[0] - 0.02, h[1] - 0.03, h[2] + 0.02, h[3] + 0.015); const r = p.roof; put($('roof'), r[0], r[1] + 0.04, r[2], r[3]); }
function fit() { const r = stage.getBoundingClientRect(), k = Math.min(1.5, devicePixelRatio || 1), w = Math.min(2048, Math.round(r.width * k)); view.size(w, Math.round(w * 9 / 16)); slate.size(w, Math.round(w * 9 / 16)); }

// ---------- fire and roof ----------
async function light() { if (busy) return; if (lit) { engine.say({ stoke: 0.3 }); flare = 1; return; } busy = true; say('');
  try { tell(); await engine.start(); lit = true; heat = Math.max(heat, 0.3); flare = 1; seat(); beats = null; $('rec').disabled = $('out').disabled = false; if (!sliders && !known) say('pour the mark in salt: start at the ring, follow the light'); if (sliders && !lifted) setTimeout(() => lit && !lifted && say('hold the roof, or space, and let go'), 14000); engine.loaded.catch(err => { console.error(err); say('the strings did not arrive: reload the page to try again'); }); }
  catch (err) { console.error(err); say(`no sound: ${err.message}`); } busy = false; }
async function dark() { if (!lit || busy) return; if (held) drop(); if (recording) await record(); lit = false; hand = null; anew(); seat(); $('rec').disabled = $('out').disabled = true; for (const n of down.values()) engine.say({ off: n }); down.clear(); engine.set({}, 0); setTimeout(() => { if (!lit) engine.stop(); }, 500); say('light the fire'); }
function lift() { if (!lit || held || !sliders) return; held = true; engine.say({ hold: 1 }); say(''); }
function drop() { if (!held) return; held = false; engine.say({ open: 1 }); lifted = true; keep(); }
$('hearth').addEventListener('click', light); $('roof').addEventListener('pointerdown', e => { if (e.button) return; $('roof').setPointerCapture(e.pointerId); lift(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('roof').addEventListener(t, drop);

// ---------- the ritual: salt on the slate, judged once per pulse ----------
let hand = null, beats = null, begun = 0, cam = 0;
const seat = () => { $('roof').hidden = !lit || !sliders; $('road').hidden = $('dread').hidden = !sliders; $('slate').hidden = sliders || !lit; $('hand').textContent = sliders ? 'play by salt' : 'play by sliders'; $('hand').setAttribute('aria-pressed', sliders); $('keep').hidden = !sliders; };
const anew = () => { rite = new Rite(turn); slate.ice = null; }, WORDS = { closer: null, hasty: 'too fast', away: 'it turns away', slips: 'it lets go', locked: null };
function answer(x) { if (x === 'hold') engine.say({ hold: 1 }); else if (x === 'let') { engine.say({ let: 1 }); slate.slide([rite.tag]); } else if (x === 'open') { engine.say({ open: 1 }); hand = null; rite.pouring = false; begun = performance.now(); known = true; turn++; keep(); say(''); } else if (x) { slate.touch(x); engine.say({ nod: 0.6 }); } }
function pour(p) { const a = hand; if (!a) return; const d = Math.hypot(p.x - a.x, p.y - a.y), n = Math.max(1, Math.ceil(d / 0.06)); for (let i = 1; i <= n && hand; i++) { const x = a.x + (p.x - a.x) * i / n, y = a.y + (p.y - a.y) * i / n; if (slate.at(...stagePlace(x, y)).on) slate.fall(x, y, rite.grain(x, y), 8, 0.05 + 0.02 * Math.min(2, d)); answer(rite.pour(x, y)); } if (hand) hand = p; }
const stagePlace = (x, y) => { const [a, b] = slate.px(x, y); return [a / slate.w, b / slate.h]; }, over = e => { const r = stage.getBoundingClientRect(); return slate.at((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
$('slate').addEventListener('pointerdown', e => { if (e.button || !lit || rite.stage === 'open' || !['road', 'tail'].includes(engine.state?.phase ?? 'road')) return; $('slate').setPointerCapture(e.pointerId); hand = over(e); rite.start(); pour(hand); });
$('slate').addEventListener('pointermove', e => { if (!hand) return; const all = e.getCoalescedEvents?.() ?? []; for (const c of all.length ? all : [e]) pour(over(c)); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('slate').addEventListener(t, () => { if (!hand) return; hand = null; answer(rite.lift()); });
// a pulse was heard: the house looks up
function look() { const r = rite.beat(); for (const l of r.took) slate.hold(l); slate.slide(r.fell); if (r.kind === 'locked') { engine.say({ stoke: 0.25 }); engine.say({ nod: 1 }); flare = 1; } if (rite.stage === 'ring' && r.kind === 'locked') say('now a circle round it all, in one line'); else if (rite.stage === 'marks' && (r.took.length || WORDS[r.kind])) say(r.kind === 'locked' ? 'it holds. The next mark starts at the ring' : WORDS[r.kind] ?? '', r.kind === 'locked' ? 6 : 2.5); tell(); }
$('hand').addEventListener('click', () => { if (rite.ring >= 0.5 && rite.stage === 'ring') engine.say({ let: 1 }); sliders = !sliders; hand = null; if (held) drop(); slate.clear(); anew(); seat(); tell(); say(''); });

$('over').addEventListener('click', () => { if (held) drop(); hand = null; sliders = false; known = lifted = false; turn = 0; slate.blown = false; slate.slide([...new Set(slate.grains.map(q => q.tag))]); slate.embers.clear(); anew(); if (lit) engine.say({ wake: 1 }); beats = null; seat(); tell(); say(lit ? 'a clean slate. Start at the ring, follow the light' : 'light the fire'); });

// ---------- keys ----------
const PIANO = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL'], down = new Map();
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (c === 'Escape') return note(false); if (c === 'Space') { if (!lit && document.activeElement?.closest?.('header, #set')) return; e.preventDefault(); if (!e.repeat) lit ? lift() : light(); return; } if (e.repeat) return;
  if (c === 'KeyX') light(); else if (c === 'KeyZ') octave = Math.max(-1, octave - 1); else if (c === 'KeyC') octave = Math.min(1, octave + 1); else { const i = PIANO.indexOf(c); if (i >= 0 && lit && !down.has(c)) { const n = i + 12 * octave; down.set(c, n); engine.say({ on: n }); } } });
const up = c => { if (down.has(c)) { const n = down.get(c); down.delete(c); if (![...down.values()].includes(n)) engine.say({ off: n }); } };
addEventListener('keyup', e => { if (e.code === 'Space') { if (held) e.preventDefault(); drop(); } up(e.code); }); addEventListener('blur', () => { drop(); for (const c of [...down.keys()]) up(c); });

// ---------- the corners ----------
const NAMES = ['A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯'], names = () => { $('key').textContent = NAMES[(set.key + 5 + 12) % 12]; $('keep').textContent = set.keep ? 'fire stays lit' : 'fire burns down'; $('keep').setAttribute('aria-pressed', !!set.keep); };
document.querySelectorAll('[data-key]').forEach(b => b.addEventListener('click', () => { set.key = clamp(set.key + +b.dataset.key, -5, 6); names(); tell(); })); $('keep').addEventListener('click', () => { set.keep = 1 - set.keep; names(); tell(); }); $('out').addEventListener('click', dark);
for (const id of ['volume', 'crackle']) { $(id).value = set[id]; $(id).addEventListener('input', () => { set[id] = +$(id).value; tell(); }); }
function note(on = $('note').hidden) { $('note').hidden = !on; $('how').setAttribute('aria-expanded', on); } $('how').addEventListener('click', () => note()); stage.addEventListener('pointerdown', () => note(false));
let recording = false; async function record() { const b = $('rec'); if (!recording) { await engine.record(); recording = true; b.textContent = 'stop recording'; } else { recording = false; b.textContent = 'record'; const a = document.createElement('a'); a.href = URL.createObjectURL(await engine.finish()); a.download = `model house ${new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace(/[T:]/g, '-')}.wav`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); } b.setAttribute('aria-pressed', recording); } $('rec').addEventListener('click', record);

// ---------- the light ----------
const TINT = [[1, 0.93, 0.8], [1, 0.84, 0.82], [1, 0.95, 0.7], [1, 1, 0.95]]; let last = 0, heat = 0, flare = 0, open = 0, rise = 0, fall = 0, t = 0;
engine.heard = s => { if (sliders || !lit) return; if (beats != null && s.beats !== beats && s.phase === 'road') look(); beats = s.beats; if (rite.stage === 'open' && s.phase === 'open' && !slate.blown) { slate.blown = true; slate.blow(); } if (s.phase === 'tail' && slate.blown) { slate.blown = false; anew(); tell(); } };
export function paint(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; const s = lit ? engine.state : null, k = view.k, go = (a, b, tau) => a + (b - a) * (1 - Math.exp(-dt / tau)), phase = s?.phase ?? 'road', hold = phase === 'hold', opened = phase === 'open';
  heat = go(heat, lit ? s?.heat ?? 0.5 : 0, lit ? 0.8 : 1.2); flare *= Math.exp(-dt / 0.7); const shiver = still ? 0 : Math.sin(t * 9.1) * 0.05 + Math.sin(t * 14.7 + 1) * 0.04 + Math.sin(t * 3.3) * 0.06;
  open = go(open, opened ? (0.22 + 0.78 * s.size) * (0.75 + Math.min(0.5, s.lv * 1.6)) : 0, opened ? 0.09 : phase === 'tail' ? 0.9 : 0.25); rise = go(rise, opened ? 0.35 + 0.65 * s.size : hold ? 0.09 : 0, opened ? 0.45 : phase === 'tail' ? 2.2 : hold ? 0.3 : 0.6);
  k.time = t % 1000; k.heat = heat; k.dread = go(k.dread, s?.d ?? 0, 0.4); k.pulse = s?.pulse ?? 0; const quiet = fall = go(fall, hold ? 1 : 0, 0.18); k.fire = (heat ** 1.3 * (1.5 + shiver) + flare * 0.8 * heat) * (1 - 0.7 * quiet); k.dim = go(k.dim, (lit ? 0.42 : 0.26) * (1 - 0.35 * k.dread + (still ? 0 : 0.05 * k.pulse * k.dread)) * (1 - 0.55 * quiet), 0.3); k.open = open; k.lift = rise * 0.24; k.tilt = still ? 0 : rise * (0.012 + 0.006 * Math.sin(t * 0.9)); k.dust = 1;
  // close to the bench while there is salt to pour; all the way out when it opens
  const far = sliders ? 0 : opened ? 0.12 : lit ? 1 : 0.55; cam = go(cam, far, opened ? 1.1 : 1.3); const e = cam; view.cam = [1 - 0.38 * e, sliders ? 0.874 + (view.cam[1] - 0.874) * Math.exp(-dt / 0.6) : go(view.cam[1], 0.99 - 0.4 * far, opened ? 1.1 : 1.3)]; k.rail = go(k.rail, sliders ? 1 : 0, 0.5); view.wins = view.wins.map((v, i) => go(v, sliders || opened || !lit ? 0 : (i < rite.n ? 0.5 : i === rite.n ? 0.22 * rite.part * rite.seen : 0) * (0.85 + 0.15 * k.pulse), 0.5));
  $('house').style.transform = `translate(0, ${(view.cam[1] - 0.874) * 100}%) scale(${view.cam[0]})`; slate.draw({ dt, up: slate.up = go(slate.up, !sliders && lit && !opened ? 1 : 0, opened ? 0.7 : 0.6), light: heat, pulse: k.pulse, seen: rite.seen, rite, cam: { s: view.cam[0], y: view.cam[1] }, help: known ? 0 : 0.8, gap: s?.gap ?? 1.25, still, frost: slate.cold = go(slate.cold ?? 0, !sliders && lit && phase === 'road' ? 1 : 0, 1) });
  const c = TINT[s?.chord ?? 3]; view.tint = view.tint.map((v, i) => go(v, c[i], 0.4)); view.draw(lit ? k.dread : 0); }
let was = 0; const frame = now => { requestAnimationFrame(frame); if (now - was < 24) return; was = now; paint(now); };
try { await view.load(); lay(); slider('road'); slider('dread'); names(); seat(); Object.assign($('slate').style, { left: `${BOX.x * 100}%`, top: `${BOX.y * 100}%`, width: `${BOX.w * 100}%`, height: `${BOX.h * 100}%` }); fit(); addEventListener('resize', fit); requestAnimationFrame(frame); document.body.classList.add('ready'); say('light the fire'); $('hearth').focus({ focusVisible: false }); } catch (err) { console.error(err); say(`the house did not load: ${err.message}`); }
window.house = { engine, view, set, paint, slate, get rite() { return rite; } };      // for the console
