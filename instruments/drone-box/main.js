// DB-4 drone box: wires the panel, computer keyboard, ribbon and memory to the engine.
import { mountKit, fitPanel, fmt, snapshot, restore, allParams, createHistory } from '../../kit/kit.js';
import { P, SCALES, VOLATILE, MACROS, saveDoc, toSnapshot, legacyToDoc } from './params.js';
import { Engine } from './engine.js';
import { mountVisuals } from './visuals.js';
import { mountToys } from './toys.js';

mountKit();
fitPanel(document.getElementById('panel'), { minScale: 0.8 });

const $ = id => document.getElementById(id);
const display = $('display');
const engine = new Engine();

// ---------- autosave + undo ----------
// the current sound is saved whenever it settles, and restored on load
const CURRENT = 'homebrew.dronebox.current';
try {
  const saved = JSON.parse(localStorage.getItem(CURRENT));
  if (saved) { restore(toSnapshot(saved)); display.show('DB-4', 'session restored', null, 1500); }
} catch {}
const history = createHistory({
  exclude: VOLATILE,
  onSettle: () => { try { localStorage.setItem(CURRENT, JSON.stringify(saveDoc())); } catch {} },
});
const resetAll = () => allParams().forEach(p => !VOLATILE.includes(p.id) && p.reset());

// macros steer their targets only when a person turns them; restores, resets (double-click)
// and undo move the macro knob alone, so the sound never jumps twice
Object.entries(MACROS).forEach(([id, m]) => {
  let prev = P[id].value;
  P[id].on((v, p, source) => {
    const d = (v - prev) / 2;
    prev = v;
    if (source === 'restore' || source === 'reset') return;
    for (const [t, w] of Object.entries(m.targets)) P[t].setNorm(P[t].norm + d * w);
  });
});

mountToys(engine, mountVisuals(engine));
// the robot on the display: asleep when off, happy while the lead plays, wincing on clips
let clipUntil = 0;
display.face = () => {
  if (engine.running && engine.meters) {
    const b = display._clipBuf ??= new Float32Array(256);
    engine.meters[0].getFloatTimeDomainData(b);
    if (b.some(x => Math.abs(x) > 0.98)) clipUntil = performance.now() + 900;
  }
  return { awake: engine.running, happy: engine.running && (engine.held?.length > 0 || P['lead.hold'].value), ouch: performance.now() < clipUntil };
};

// ---------- power ----------
async function setPower(on) {
  if (on) {
    await engine.start();
    display.analyser = engine.analyser;
  } else {
    engine.stop();
    // keep recording through the fade-out, then finish the file
    if (engine.recorder?.recording) setTimeout(() => engine.recorder.recording && toggleRec(), 700);
  }
  document.body.classList.toggle('powered', on); // the rack lights up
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

const help = $('help');
const toggleHelp = (show = help.hidden) => { help.hidden = !show; };
$('helpkey').addEventListener('click', () => toggleHelp());
help.addEventListener('click', e => { if (e.target === help) toggleHelp(false); });

addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyZ' || e.code === 'KeyY')) {
    e.preventDefault();
    const redo = e.code === 'KeyY' || e.shiftKey;
    const ok = redo ? history.redo() : history.undo();
    display.show(redo ? 'redo' : 'undo', ok ? '✓' : 'nothing to ' + (redo ? 'redo' : 'undo'), null, 900);
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '?') { toggleHelp(); return; }
  if (!help.hidden) { if (e.code === 'Escape') toggleHelp(false); return; }
  const c = e.code, onButton = e.target.closest?.('button');
  if (c === 'Space') {
    if (onButton) return; // let the focused key do its own thing
    e.preventDefault();
    if (!e.repeat) setPower(!engine.running);
    return;
  }
  if (/^Digit[1-9]$/.test(c)) {
    if (e.repeat) return;
    const d = +c.slice(5), p = P[d <= 4 ? `v${d}.on` : d <= 7 ? `L${d - 4}.on` : `FX${d - 7}.on`];
    p.set(p.value ? 0 : 1);
    return;
  }
  if (c === 'KeyZ' || c === 'KeyX') { P['lead.oct'].nudge(c === 'KeyX' ? 1 : -1); return; }
  if (c === 'BracketLeft' || c === 'BracketRight') { // cycle lead sounds, wrapping around
    const p = P['lead.patch'], n = p.options.length;
    p.set((p.value + (c === 'BracketRight' ? 1 : -1) + n) % n);
    return;
  }
  if (c === 'Backquote') { if (!e.repeat) P['lead.hold'].set(P['lead.hold'].value ? 0 : 1); return; }
  if (c === 'Escape') { disarm(); engine.allNotesOff(); P['lead.hold'].set(0); return; }
  const hz = keyHz(c);
  if (hz == null) return;
  e.preventDefault();
  if (e.repeat) return;
  if (!engine.running) return needPower();
  engine.noteOn(c, hz);
  display.show('lead', fmt.note(hz));
  heldX.set(c, keyX(c));
  glow();
});
addEventListener('keyup', e => {
  if (engine.running) engine.noteOff(e.code);
  if (heldX.delete(e.code)) glow();
});
addEventListener('blur', () => { // no stuck notes
  if (engine.ac && engine.held.length) engine.allNotesOff();
  heldX.clear();
  glow();
});

// ---------- ribbon ----------
const ribbon = $('ribbon');
const RIBBON_SEMIS = 24;
// where a computer-keyboard note sits on the ribbon, so held keys glow there
const heldX = new Map();
function keyX(code) {
  const s = SCALES[P['lead.scale'].option];
  if (!s) return code in PIANO && PIANO[code] <= RIBBON_SEMIS ? PIANO[code] / RIBBON_SEMIS : null;
  const zones = s.length * 2 + 1;
  let d = HOME.indexOf(code);
  if (d < 0) d = UPPER.indexOf(code) + s.length;
  return d >= 0 && d < zones ? (d + 0.5) / zones : null;
}
const glow = () => ribbon.setGlow([...heldX.values()].filter(x => x != null));
function ribbonHz(x) {
  const s = engine.scale();
  if (!s) return engine.semiHz(x * RIBBON_SEMIS);
  const zones = s.length * 2 + 1; // two octaves of scale degrees + top root, equal-width zones
  return engine.degreeHz(Math.min(zones - 1, Math.floor(x * zones)));
}
// guide lines with note names (they follow voice 1, the scale and the octave knob)
const noteName = hz => fmt.note(hz).split(' ')[0].replace(/-?\d+$/, '');
function drawMarks() {
  const s = SCALES[P['lead.scale'].option], marks = [];
  if (!s) for (let i = 0; i <= RIBBON_SEMIS; i++) {
    const label = i % 12 === 0 || i % 12 === 7 ? noteName(engine.semiHz(i)) : '';
    marks.push({ x: i / RIBBON_SEMIS, major: i % 12 === 0, label });
  } else {
    const zones = s.length * 2 + 1;
    for (let d = 0; d < zones; d++) marks.push({ x: (d + 0.5) / zones, major: d % s.length === 0, label: noteName(engine.degreeHz(d)) });
  }
  ribbon.setMarks(marks);
  glow();
}
['lead.scale', 'lead.oct', 'v1.pitch'].forEach(id => P[id].on(drawMarks));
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
// slots from before save format v2 are flat maps: convert them once, keeping a backup
(function migrateSlots() {
  const s = readSlots(), old = Object.keys(s).filter(n => s[n] && s[n].format !== 'homebrew-rack');
  if (!old.length) return;
  try {
    if (!localStorage.getItem(KEY + '.v1-backup')) localStorage.setItem(KEY + '.v1-backup', JSON.stringify(s));
    for (const n of old) s[n] = legacyToDoc(s[n]);
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
})();
const store = $('store');
let armed = false;
function disarm() { armed = false; store.classList.remove('armed'); }
function renderSlots() {
  const s = readSlots();
  document.querySelectorAll('[data-slot]').forEach(b => b.querySelector('.led').classList.toggle('on', !!s[b.dataset.slot]));
}
$('init').addEventListener('click', () => { resetAll(); display.show('init', 'all knobs reset · ctrl+z to undo', null, 2200); });
store.addEventListener('click', () => {
  armed = !armed;
  store.classList.toggle('armed', armed);
  if (armed) display.show('store', 'pick a slot', null, 4000);
});
document.querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => {
  const n = b.dataset.slot, s = readSlots();
  if (armed) {
    s[n] = saveDoc();
    try { localStorage.setItem(KEY, JSON.stringify(s)); display.show('stored', `slot ${n}`); }
    catch { display.show('store failed', 'browser blocked it'); }
    disarm();
    renderSlots();
  } else if (s[n]) {
    // slots saved before newer params existed: those fall back to their defaults
    resetAll();
    restore(toSnapshot(s[n]));
    display.show('loaded', `slot ${n}`);
  } else display.show(`slot ${n}`, 'empty');
}));
renderSlots();

// ---------- surprise, by mood ----------
// [lo, hi] = random range; lists = pick one. Chords are frequency ratios against the root.
const MOODS = {
  dark: {
    root: [36, 65], waves: [0, 1, 2, 2], fmode: [0],
    chords: [[1, 1.5, 2, 3], [1, 1.2, 1.5, 1.8], [1, 4 / 3, 2, 8 / 3], [1, 1.2, 1.5, 2.4]],
    cutoff: [250, 1400], res: [2, 11], breath: [0.02, 0.2], depth: [0.2, 0.9], spread: [2, 22], drift: [0.3, 0.9],
    ensemble: [0, 0.4], air: [0, 0.08], reverb: [0.4, 0.8], decay: [4, 9], shimmer: [0, 0.08],
    echo: [0, 0.5], time: [0.3, 1], tone: [-0.6, -0.1],
  },
  warm: {
    root: [45, 90], waves: [0, 1, 1, 2], fmode: [0],
    chords: [[1, 1.5, 2, 2.5], [1, 1.25, 1.5, 2], [1, 1.125, 1.5, 2.25], [1, 1.5, 2, 3]],
    cutoff: [600, 2500], res: [1, 5], breath: [0.02, 0.12], depth: [0.2, 0.6], spread: [3, 14], drift: [0.2, 0.6],
    ensemble: [0.3, 0.7], air: [0, 0.2], reverb: [0.5, 0.85], decay: [6, 12], shimmer: [0.05, 0.3],
    echo: [0.1, 0.45], time: [0.4, 1.1], tone: [-0.2, 0.3],
  },
  bright: {
    root: [65, 150], waves: [0, 0, 1, 1], fmode: [0],
    chords: [[1, 1.25, 1.5, 1.875], [1, 1.125, 1.5, 2], [1, 1.5, 2, 2.5], [1, 1.25, 1.5, 2.25], [1, 1.5, 1.875, 2.25]],
    cutoff: [2500, 8000], res: [0.7, 3], breath: [0.015, 0.06], depth: [0.1, 0.35], spread: [3, 12], drift: [0.1, 0.4],
    ensemble: [0.4, 0.8], air: [0.1, 0.4], reverb: [0.65, 0.95], decay: [9, 18], shimmer: [0.3, 0.65],
    echo: [0.1, 0.4], time: [0.4, 1.2], tone: [0.2, 0.6],
  },
  space: {
    root: [50, 120], waves: [0, 1, 1, 3], fmode: [0, 1, 1],
    chords: [[1, 1.5, 2, 3], [1, 1.125, 1.5, 1.6875], [1, 4 / 3, 16 / 9, 2.37], [1, 2, 3, 5]],
    cutoff: [700, 3500], res: [1, 4], breath: [0.012, 0.05], depth: [0.4, 0.85], spread: [8, 25], drift: [0.3, 0.7],
    ensemble: [0.5, 0.9], air: [0.2, 0.55], reverb: [0.75, 1], decay: [12, 20], shimmer: [0.45, 0.8],
    echo: [0.3, 0.6], time: [0.6, 1.4], tone: [0.1, 0.5],
  },
};
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
$('surprise').addEventListener('click', () => {
  const m = MOODS[P.mood.option], chord = pick(m.chords);
  // root snapped to a real note (A440), so the lead and anything you play along with stay in tune
  const root = 440 * 2 ** (Math.round(12 * Math.log2(rnd(...m.root) / 440)) / 12);
  chord.forEach((r, i) => {
    const n = i + 1;
    P[`v${n}.pitch`].set(root * r * (1 + (Math.random() - 0.5) * 0.01));
    P[`v${n}.on`].set(i < 2 || Math.random() > 0.35 ? 1 : 0);
    P[`v${n}.level`].set(rnd(0.35, 0.75) * (1 - i * 0.1)); // upper voices a little quieter
    P[`v${n}.wave`].set(pick(m.waves));
  });
  P.fmode.set(pick(m.fmode));
  for (const [k, v] of Object.entries(m)) if (P[k] && k !== 'fmode') P[k].set(rnd(...v));
  display.show(`surprise · ${P.mood.option}`, fmt.note(root) + ' drone');
});

// ---------- record to WAV ----------
const rec = $('rec');
let recTimer;
async function toggleRec() {
  if (!engine.running && !engine.recorder?.recording) return needPower();
  const r = engine.recorder;
  if (!r.recording) {
    r.start();
    rec.setAttribute('aria-pressed', 'true');
    recTimer = setInterval(() => {
      const s = r.seconds | 0;
      display.badge = `● REC ${String((s / 60) | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }, 250);
    return;
  }
  clearInterval(recTimer);
  display.badge = null;
  rec.setAttribute('aria-pressed', 'false');
  const blob = await r.stop();
  const d = new Date(), z = n => String(n).padStart(2, '0');
  const name = `db4-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.wav`;
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  display.show('saved', name, null, 3000);
}
rec.addEventListener('click', toggleRec);

// the wave knob only shapes the classic lead
const waveKnob = document.querySelector('hb-knob[param="lead.wave"]');
const syncWave = () => waveKnob.classList.toggle('inactive', P['lead.patch'].option !== 'classic');
P['lead.patch'].on(syncWave);
syncWave();

// handle for poking at it from the devtools console
window.db4 = { engine, P, history };
