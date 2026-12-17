// DB-4 drone box: wires the panel, computer keyboard, ribbon and memory to the engine.
import { mountKit, fitPanel, fmt, snapshot, restore } from '../../kit/kit.js';
import { P, SCALES, VOLATILE } from './params.js';
import { Engine } from './engine.js';

mountKit();
fitPanel(document.getElementById('panel'));

const $ = id => document.getElementById(id);
const display = $('display');
const engine = new Engine();

// ---------- power ----------
async function setPower(on) {
  if (on) {
    await engine.start();
    display.analyser = engine.analyser;
  } else engine.stop();
  $('power').setAttribute('aria-pressed', on);
  $('power').firstChild.nextSibling.textContent = on ? 'stop' : 'start';
}
$('power').addEventListener('click', () => setPower(!engine.running));
const needPower = () => display.show('press space', 'to start', null, 1400);

// ---------- computer keyboard ----------
// Scale mode: home row = scale degrees, top row = the same an octave up, so every key fits.
// Free mode: classic piano layout (A = root, W = sharp, S = 2nd, …).
const HOME = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'];
const UPPER = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'];
const PIANO = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8,
                KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16, Quote: 17 };

function keyHz(code) {
  const s = engine.ac && engine.scale();
  if (!engine.ac) return HOME.includes(code) || UPPER.includes(code) || code in PIANO ? 0 : null;
  if (!s) return code in PIANO ? engine.semiHz(PIANO[code]) : null;
  let i = HOME.indexOf(code);
  if (i >= 0) return engine.degreeHz(i);
  i = UPPER.indexOf(code);
  return i >= 0 ? engine.degreeHz(s.length + i) : null;
}

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const c = e.code, onButton = e.target.closest?.('button');
  if (c === 'Space') {
    if (onButton) return; // let the focused key do its own thing
    e.preventDefault();
    if (!e.repeat) setPower(!engine.running);
    return;
  }
  if (/^Digit[1-4]$/.test(c)) { if (!e.repeat) P[`v${c.slice(5)}.on`].set(P[`v${c.slice(5)}.on`].value ? 0 : 1); return; }
  if (c === 'KeyZ' || c === 'KeyX') { P['lead.oct'].nudge(c === 'KeyX' ? 1 : -1); return; }
  if (c === 'Backquote') { if (!e.repeat) P['lead.hold'].set(P['lead.hold'].value ? 0 : 1); return; }
  if (c === 'Escape') { disarm(); engine.allNotesOff(); P['lead.hold'].set(0); return; }
  const hz = keyHz(c);
  if (hz == null) return;
  e.preventDefault();
  if (e.repeat) return;
  if (!engine.running) return needPower();
  engine.noteOn(c, hz);
  display.show('lead', fmt.note(hz));
});
addEventListener('keyup', e => engine.running && engine.noteOff(e.code));
addEventListener('blur', () => engine.ac && engine.held.length && engine.allNotesOff()); // no stuck notes

// ---------- ribbon ----------
const ribbon = $('ribbon');
const RIBBON_SEMIS = 24;
function ribbonHz(x) {
  const s = engine.scale();
  if (!s) return engine.semiHz(x * RIBBON_SEMIS);
  const zones = s.length * 2 + 1; // two octaves of scale degrees + top root, equal-width zones
  return engine.degreeHz(Math.min(zones - 1, Math.floor(x * zones)));
}
function drawMarks() {
  const s = SCALES[P['lead.scale'].option], marks = [];
  if (!s) for (let i = 0; i <= RIBBON_SEMIS; i++) marks.push({ x: i / RIBBON_SEMIS, major: i % 12 === 0 });
  else {
    const zones = s.length * 2 + 1;
    for (let d = 0; d < zones; d++) marks.push({ x: (d + 0.5) / zones, major: d % s.length === 0 });
  }
  ribbon.setMarks(marks);
}
P['lead.scale'].on(drawMarks);
drawMarks();
let lastRibbonNote = '';
ribbon.addEventListener('hb-ribbon', e => {
  const { x, y, gate } = e.detail;
  if (!engine.running) { if (gate) needPower(); return; }
  if (!gate) { engine.noteOff('ribbon'); engine.vibrato(0); lastRibbonNote = ''; return; }
  const hz = ribbonHz(x);
  engine.noteOn('ribbon', hz);
  engine.vibrato(y);
  const name = fmt.note(hz);
  if (name !== lastRibbonNote) { display.show('lead', name); lastRibbonNote = name; }
});

// ---------- memory: STORE then a slot saves; a slot alone loads ----------
const KEY = 'homebrew.dronebox.slots';
const readSlots = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const store = $('store');
let armed = false;
function disarm() { armed = false; store.classList.remove('armed'); }
function renderSlots() {
  const s = readSlots();
  document.querySelectorAll('[data-slot]').forEach(b => b.querySelector('.led').classList.toggle('on', !!s[b.dataset.slot]));
}
store.addEventListener('click', () => {
  armed = !armed;
  store.classList.toggle('armed', armed);
  if (armed) display.show('store', 'pick a slot', null, 4000);
});
document.querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => {
  const n = b.dataset.slot, s = readSlots();
  if (armed) {
    const snap = snapshot();
    VOLATILE.forEach(id => delete snap[id]);
    s[n] = snap;
    try { localStorage.setItem(KEY, JSON.stringify(s)); display.show('stored', `slot ${n}`); }
    catch { display.show('store failed', 'browser blocked it'); }
    disarm();
    renderSlots();
  } else if (s[n]) {
    restore(s[n]);
    display.show('loaded', `slot ${n}`);
  } else display.show(`slot ${n}`, 'empty');
}));
renderSlots();

// ---------- surprise ----------
const CHORDS = [[1, 1.5, 2, 3], [1, 1.25, 1.5, 2], [1, 1.2, 1.5, 1.8], [1, 4 / 3, 2, 8 / 3], [1, 1.125, 1.5, 2.25]];
const rnd = (a, b) => a + Math.random() * (b - a);
$('surprise').addEventListener('click', () => {
  const root = rnd(40, 80), chord = CHORDS[(Math.random() * CHORDS.length) | 0];
  chord.forEach((r, i) => {
    const n = i + 1;
    P[`v${n}.pitch`].set(root * r * (1 + (Math.random() - 0.5) * 0.01));
    P[`v${n}.on`].set(i < 2 || Math.random() > 0.35 ? 1 : 0);
    P[`v${n}.level`].set(rnd(0.35, 0.75));
    P[`v${n}.wave`].set((Math.random() * 3) | 0);
  });
  P.spread.set(rnd(2, 22)); P.drift.set(rnd(0.2, 0.9)); P.cutoff.set(rnd(300, 2800));
  P.res.set(rnd(1, 11)); P.breath.set(rnd(0.02, 0.22)); P.depth.set(rnd(0.2, 0.9));
  P.reverb.set(rnd(0.35, 0.95)); P.echo.set(rnd(0, 0.5));
  display.show('surprise', fmt.note(P['v1.pitch'].value) + ' drone');
});

// handle for poking at it from the devtools console
window.db4 = { engine, P };
