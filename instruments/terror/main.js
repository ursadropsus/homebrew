// THE MODEL HOUSE, the page: hands on the sliders, the roof, the fire and the keys, and the light that follows the sound (docs/terror.md).
// The sound decides: whether the roof is open, on which chord, how far dread has come all arrive from the worklet (engine.state).
import { Engine } from './engine.js';
import { View } from './view.js';
const $ = id => document.getElementById(id), KEEP = 'homebrew.terror', clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEEP)) ?? {}; } catch { return {}; } })(), num = (x, d, a = 0, b = 1) => (Number.isFinite(x) ? clamp(x, a, b) : d);
const set = { road: num(saved.road, 0.35), dread: num(saved.dread, 0.15), key: Math.round(num(saved.key, 0, -5, 6)), crackle: num(saved.crackle, 0.4), keep: saved.keep ? 1 : 0, volume: num(saved.volume, 0.8) };
const engine = new Engine(), view = new View($('view')), stage = $('stage'); let lit = false, busy = false, held = false, lifted = !!saved.lifted, octave = 0, late;
const keep = () => { clearTimeout(late); late = setTimeout(() => { try { localStorage.setItem(KEEP, JSON.stringify({ ...set, lifted })); } catch {} }, 300); };
const tell = () => { const { volume, ...k } = set; engine.set(k, volume * volume * 1.56); keep(); };      // 0.8 = as it was mixed
const say = text => { const el = $('say'); if (text) el.textContent = text; el.classList.toggle('on', !!text); };

// ---------- the two sliders on the rail ----------
function slider(id) { const el = $(id); const show = () => { el.setAttribute('aria-valuenow', Math.round(set[id] * 100)); view.caps[id === 'road' ? 0 : 1] = set[id]; }, move = v => { set[id] = clamp(v); show(); tell(); };
  const at = e => { const [a, b] = view.place.sliders[id], r = stage.getBoundingClientRect(); return ((e.clientX - r.left) / r.width - a[0]) / (b[0] - a[0]); }; let off = null;
  el.addEventListener('pointerdown', e => { if (e.button) return; el.setPointerCapture(e.pointerId); const v = at(e); off = Math.abs(v - set[id]) < 0.05 ? set[id] - v : 0; move(v + off); }); el.addEventListener('pointermove', e => { if (off != null) move(at(e) + off); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => { off = null; });
  el.addEventListener('wheel', e => { e.preventDefault(); move(set[id] - Math.sign(e.deltaY) * (e.shiftKey ? 0.005 : 0.025)); }, { passive: false }); el.addEventListener('dblclick', () => move(id === 'road' ? 0.35 : 0));
  el.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); move(set[id] + d * (e.shiftKey ? 0.005 : 0.025)); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); move(e.key === 'Home' ? 0 : 1); } }); show(); }
function lay() { const p = view.place, put = (el, x0, y0, x1, y1) => Object.assign(el.style, { left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${(x1 - x0) * 100}%`, height: `${(y1 - y0) * 100}%` }); for (const id of ['road', 'dread']) { const [a, b] = p.sliders[id]; put($(id), a[0] - 0.014, a[1] - 0.033, b[0] + 0.014, a[1] + 0.033); }
  const h = p.hearth; put($('hearth'), h[0] - 0.02, h[1] - 0.03, h[2] + 0.02, h[3] + 0.015); const r = p.roof; put($('roof'), r[0], r[1] + 0.04, r[2], r[3]); }
function fit() { const r = stage.getBoundingClientRect(), k = Math.min(1.5, devicePixelRatio || 1), w = Math.min(2048, Math.round(r.width * k)); view.size(w, Math.round(w * 9 / 16)); }

// ---------- fire and roof ----------
async function light() { if (busy) return; if (lit) { engine.say({ stoke: 0.3 }); flare = 1; return; } busy = true; say('');
  try { tell(); await engine.start(); lit = true; heat = Math.max(heat, 0.3); flare = 1; $('roof').hidden = false; $('rec').disabled = $('out').disabled = false; if (!lifted) setTimeout(() => lit && !lifted && say('hold the roof, or space, and let go'), 14000); engine.loaded.catch(err => { console.error(err); say('the strings did not arrive: reload the page to try again'); }); }
  catch (err) { console.error(err); say(`no sound: ${err.message}`); } busy = false; }
async function dark() { if (!lit || busy) return; if (held) drop(); if (recording) await record(); lit = false; $('roof').hidden = true; $('rec').disabled = $('out').disabled = true; for (const n of down.values()) engine.say({ off: n }); down.clear(); engine.set({}, 0); setTimeout(() => { if (!lit) engine.stop(); }, 500); say('light the fire'); }
function lift() { if (!lit || held) return; held = true; engine.say({ hold: 1 }); say(''); }
function drop() { if (!held) return; held = false; engine.say({ open: 1 }); lifted = true; keep(); }
$('hearth').addEventListener('click', light); $('roof').addEventListener('pointerdown', e => { if (e.button) return; $('roof').setPointerCapture(e.pointerId); lift(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('roof').addEventListener(t, drop);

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
export function paint(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; const s = lit ? engine.state : null, k = view.k, go = (a, b, tau) => a + (b - a) * (1 - Math.exp(-dt / tau)), phase = s?.phase ?? 'road', hold = phase === 'hold', opened = phase === 'open';
  heat = go(heat, lit ? s?.heat ?? 0.5 : 0, lit ? 0.8 : 1.2); flare *= Math.exp(-dt / 0.7); const shiver = still ? 0 : Math.sin(t * 9.1) * 0.05 + Math.sin(t * 14.7 + 1) * 0.04 + Math.sin(t * 3.3) * 0.06;
  open = go(open, opened ? (0.22 + 0.78 * s.size) * (0.75 + Math.min(0.5, s.lv * 1.6)) : 0, opened ? 0.09 : phase === 'tail' ? 0.9 : 0.25); rise = go(rise, opened ? 0.35 + 0.65 * s.size : hold ? 0.09 : 0, opened ? 0.45 : phase === 'tail' ? 2.2 : hold ? 0.3 : 0.6);
  k.time = t % 1000; k.heat = heat; k.dread = go(k.dread, s?.d ?? 0, 0.4); k.pulse = s?.pulse ?? 0; const quiet = fall = go(fall, hold ? 1 : 0, 0.18); k.fire = (heat ** 1.3 * (1.5 + shiver) + flare * 0.8 * heat) * (1 - 0.7 * quiet); k.dim = go(k.dim, (lit ? 0.42 : 0.26) * (1 - 0.35 * k.dread + (still ? 0 : 0.05 * k.pulse * k.dread)) * (1 - 0.55 * quiet), 0.3); k.open = open; k.lift = rise * 0.24; k.tilt = still ? 0 : rise * (0.012 + 0.006 * Math.sin(t * 0.9)); k.dust = 1;
  const c = TINT[s?.chord ?? 3]; view.tint = view.tint.map((v, i) => go(v, c[i], 0.4)); view.draw(lit ? k.dread : 0); }
let was = 0; const frame = now => { requestAnimationFrame(frame); if (now - was < 24) return; was = now; paint(now); };
try { await view.load(); lay(); slider('road'); slider('dread'); names(); fit(); addEventListener('resize', fit); requestAnimationFrame(frame); document.body.classList.add('ready'); say('light the fire'); $('hearth').focus({ focusVisible: false }); } catch (err) { console.error(err); say(`the house did not load: ${err.message}`); }
window.house = { engine, view, set, paint };      // for the console
