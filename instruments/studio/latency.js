// DELAY: from a key going down to the sound at the sound card. The key on the scene plate says how long that is; its card says where the time
// goes and has what a music program has in its audio settings: which way the sound goes, the size of the buffer in samples, and what is kept in hand.
// Waiting in the browser is measured on every note played by hand (how old the key press is when we get to it); the rest is what the browser
// or the sound helper (direct.js) report. What comes after (a TV, a wireless headphone) nobody tells us.
// Through the helper the sliders work while it plays. Through the browser a buffer can't be changed while an AudioContext lives: another size loads the page again.
import { createDirect, LOCAL } from './direct.js';

const SIZES = [128, 160, 192, 256, 384, 480, 512, 768, 1024, 1536, 2048], SAFE = [0, 16, 32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024];
const WAYS = [
  { id: 'browser', name: 'browser', says: 'nothing extra needed' },
  { id: 'shared', name: 'helper', says: 'beside other programs' },
  { id: 'exclusive', name: 'helper alone', says: 'least delay: other programs are silent while the rack runs. Shared while you record the screen' },
];
const HEARD = 24;                                                           // so many notes back
const half = a => [...a].sort((x, y) => x - y)[a.length >> 1], near = (list, v) => list.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(list[b] - v) ? i : b), 0);

// which way a studio's sound goes, as set here before: gives it its context(). Also for a page without the card (piper/)
export function soundWay({ key, studio, say }) {
  const set = { out: 'browser', size: null, safety: 96 };      // size null = what the browser takes by itself
  try { const older = localStorage.getItem(key.replace(/sound$/, 'buffer')); if (older === 'small') set.size = 128; Object.assign(set, JSON.parse(localStorage.getItem(key)) ?? {}); } catch {}
  if (!WAYS.some(w => w.id === set.out) || !LOCAL) set.out = 'browser';
  const keep = () => { try { localStorage.setItem(key, JSON.stringify(set)); return true; } catch { return false; } }, viaHelper = () => set.out !== 'browser';
  const direct = createDirect({ studio, say, get: () => ({ ...set, size: set.size ?? 128 }) });
  studio.quick = viaHelper() || (set.size ?? 1e9) <= 256;                    // somebody plays live: OUTPUT doesn't wait 6 ms to look ahead (pipout.js)
  studio.context = async () => (viaHelper() && await direct.context()) || new AudioContext({ latencyHint: set.size ? set.size / 48000 : 'interactive' });
  return { set, keep, viaHelper, direct };
}

// again() = save and load the page anew
export function createLatency({ key, button, card, studio, again, say }) {
  const { set, keep, viaHelper, direct } = soundWay({ key, studio, say }), waits = []; let timer = 0, helper = null, base = 0, lost = 0;

  const now = () => {
    const { ac } = studio; if (!ac || !ac.baseLatency) return null;
    const buffer = ac.baseLatency * 1000, out = (ac.outputLatency || 0) * 1000, wait = waits.length ? half(waits) : null, ours = (studio.quick ? 0 : 6) + 3;      // OUTPUT's look ahead, and an instrument starts a note 3 ms on
    return { buffer, out, wait, ours, worst: waits.length ? Math.max(...waits) : null, all: buffer + out + ours + (wait ?? 0) };
  };
  const ms = v => (v == null || Number.isNaN(v) ? '–' : v < 10 ? v.toFixed(1) : Math.round(v)) + ' ms', put = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  const row = (id, name) => `<div class="way"><span>${name}</span><b data-ms="${id}">–</b></div>`, slide = (id, name, list, title) => `<label class="slide" title="${title}"><span>${name}</span><b data-ms="${id}">–</b><input type="range" min="0" max="${list.length - 1}" step="1" data-slide="${id}"></label>`;
  card.innerHTML = '<h3>From key to sound <b data-ms="all">–</b></h3>'
    + row('wait', 'waiting in the browser') + row('ours', 'instrument and output') + row('buffer', 'working it out') + row('out', 'on the way to the sound card')
    + (LOCAL ? `<h4>Sound goes through</h4><div class="ways" role="group">${WAYS.map(w => `<button data-way="${w.id}">${w.name}</button>`).join('')}</div><p class="says"></p>` : '<h4>Sound</h4>')
    + slide('size', 'buffer size', SIZES, 'samples handed over at a time: smaller = less delay, larger = safer') + slide('safety', 'kept in hand', SAFE, 'samples always waiting beside the buffer, for when the browser is late. After a dropout it grows by itself for a while')
    + '<div class="way card"><span data-ms="is">–</span></div><div class="way lost"><span>dropouts</span><b data-ms="lost">0</b><button data-clear title="count from 0 again">reset</button></div><p class="tip" role="status"></p>';
  const $ = s => card.querySelector(s), at = id => $(`[data-ms="${id}"]`), size = $('[data-slide="size"]'), safety = $('[data-slide="safety"]');

  function show() {
    const n = now(), s = direct.live ? direct.stats : null, rate = studio.ac?.sampleRate ?? 48000; put(button.querySelector('.ms'), n ? Math.round(n.all) + ' ms' : 'delay');
    if (!card.matches(':popover-open')) return;
    for (const id of ['all', 'ours', 'buffer', 'out']) put(at(id), n ? ms(n[id]) : '–'); put(at('wait'), n?.wait == null ? 'play a note' : `${ms(n.wait)} (up to ${ms(n.worst)})`);
    for (const b of card.querySelectorAll('[data-way]')) b.setAttribute('aria-pressed', b.dataset.way === set.out); put($('.says'), s?.filming ? 'a recording is running: shared, so that it hears you' : WAYS.find(w => w.id === set.out).says);
    const real = s && s.mode !== 'closed' ? s.block : n ? Math.round(n.buffer * rate / 1000) : set.size; if (document.activeElement !== size || !size.matches(':active')) size.value = near(SIZES, set.size ?? real ?? 480);
    put(at('size'), `${SIZES[size.value]} samples · ${ms(SIZES[size.value] / rate * 1000)}`); safety.closest('label').hidden = !viaHelper(); if (!safety.matches(':active')) safety.value = near(SAFE, set.safety); put(at('safety'), s && s.cushion > SAFE[safety.value] ? `${SAFE[safety.value]}, now ${s.cushion} samples` : `${SAFE[safety.value]} samples · ${ms(SAFE[safety.value] / rate * 1000)}`);
    put(at('is'), !studio.ac ? '' : s && s.mode !== 'closed' ? `${s.rate} Hz · ${s.bits ? s.bits === 32 ? '24' : s.bits : 'float'} bit · blocks of ${s.block} · ${ms(s.card)} in the card` : `${rate} Hz · blocks of ${Math.round((n?.buffer ?? 0) * rate / 1000)}`);
    const play = studio.ac?.playbackStats, gone = s ? s.dropped : (play?.underrunEvents ?? play?.fallbackFramesEvents ?? 0) - base; put(at('lost'), String(Math.max(0, gone))); card.classList.toggle('lossy', gone > lost); lost = gone;
    put($('.tip'), viaHelper() && helper === false ? 'The sound helper isn\'t running. Start Homebrew with its icon, or run tools/sound/start.py, then load the page again. If Windows blocks it (Smart App Control), BROWSER is the way that works.'
      : viaHelper() && studio.ac && !direct.live ? 'Sound goes through the browser for now. Load the page again to try the helper.' : !n ? 'Press START to see it.'
      : n.wait > 12 || n.worst > 40 ? 'Your notes wait for the picture: a smaller window, or fewer modules in sight, helps.'
      : n.out > 90 ? 'Most of it is the system or the sound card. Wireless sound and TVs are slow: try a cable.'
      : s && s.mode !== 'closed' && s.block > (set.size ?? 128) ? `This sound card takes no blocks smaller than ${s.block}.`
      : !s && set.size && n.buffer * rate / 1000 > set.size * 1.2 ? `This sound card gives a browser no less than ${Math.round(n.buffer * rate / 1000)}.` : !viaHelper() ? 'Another size loads the page again. Your rack is kept.' : '');
  }
  // while it's open, twice a second; else now and then, only for the number on the key
  const go = () => { clearInterval(timer); show(); timer = setInterval(show, card.matches(':popover-open') ? 400 : 3000); };
  const reload = () => { if (!keep()) return; if (studio.ac) again(); else { studio.quick = viaHelper() || (set.size ?? 1e9) <= 256; show(); } };
  button.addEventListener('click', () => card.togglePopover({ source: button }));
  card.addEventListener('toggle', e => {
    button.setAttribute('aria-expanded', e.newState === 'open');
    if (e.newState === 'open') { const r = button.getBoundingClientRect(); card.style.left = `${Math.max(8, Math.min(innerWidth - card.offsetWidth - 8, r.right - card.offsetWidth))}px`; card.style.top = 'auto'; card.style.bottom = `${innerHeight - r.top + 16}px`; if (viaHelper() && !direct.live) direct.there().then(v => { helper = v; show(); }); }
    go();
  });
  card.addEventListener('click', async e => {
    if (e.target.closest('[data-clear]')) { if (direct.live) await direct.ask('clear'); else { const p = studio.ac?.playbackStats; base = p?.underrunEvents ?? p?.fallbackFramesEvents ?? 0; } lost = 0; show(); return; }
    const w = e.target.closest('[data-way]')?.dataset.way; if (!w || w === set.out) return;
    if (w !== 'browser' && !await direct.there()) { helper = false; put($('.tip'), 'The sound helper isn\'t running. Start Homebrew with its icon, or run tools/sound/start.py. If Windows blocks it (Smart App Control), BROWSER is the way that works.'); return; }
    const was = set.out; set.out = w; helper = true; if (direct.live && w !== 'browser') { keep(); direct.changed(); show(); } else if (was !== w) reload();      // from one to the other helper way: at once
  });
  size.addEventListener('input', () => { set.size = SIZES[size.value]; put(at('size'), `${set.size} samples · ${ms(set.size / (studio.ac?.sampleRate ?? 48000) * 1000)}`); });
  size.addEventListener('change', () => { set.size = SIZES[size.value]; if (direct.live) { keep(); direct.changed(); } else reload(); });
  safety.addEventListener('input', () => { set.safety = SAFE[safety.value]; if (direct.live) direct.ask('cushion ' + set.safety); show(); }); safety.addEventListener('change', keep);
  for (const s of [size, safety]) s.addEventListener('keydown', e => e.stopPropagation());
  go();
  return {
    now, waits, direct, set,
    // a note by hand has been handed over: `stamp` = when its key went down (an event's timeStamp)
    played(stamp) { const w = performance.now() - stamp; if (!(w >= 0 && w < 2000)) return; waits.push(w); if (waits.length > HEARD) waits.shift(); },
  };
}
