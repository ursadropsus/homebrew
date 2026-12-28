// The opening screen: TUTORIAL, CAREER or SANDBOX (modes.js), each with its own rack and progress, and a way to start one
// over. The studio (main.js) is only loaded once a mode is picked, so everything it stores lands in that mode.
// ?mode=… in the URL skips this screen.
import { MODES, mode, pick, started, reset, moveOldSaves } from './modes.js';
import { warmCode, warmMode } from './warm.js';
import { onPhone, showPhone } from './phone.js';

moveOldSaves();
const el = document.getElementById('start'), list = document.getElementById('modes');
const sketch = t => new URL(`../../devices/bodies/${t}/sketch.webp`, import.meta.url).href;
// [module, left %, bottom %, width % of the drawing's box, turn]. Side by side, never overlapping: the ink is see-through
// the sketch's glass is empty: a slime drawn into it in the same ink, tinted with the sheet's second colour
const GOO = `<svg class="goo" viewBox="0 0 120 82"><ellipse class="under" cx="62" cy="68" rx="56" ry="10.5"/><path class="body" d="M7 60C5 48 14 40 24 36C28 20 46 10 62 14C78 8 98 18 100 34C111 38 116 49 113 60C111 70 88 75.5 60 75.5C32 75.5 9 70 7 60Z"/>
  <path class="shade" d="M17 62L27 51M27 66L38 54M39 69L48 59M76 70L87 58M88 67L99 54M99 63L107 53M20 69Q36 74 58 74"/><circle cx="50" cy="38" r="4.5"/><circle cx="72" cy="38" r="4.5"/><circle class="shine" cx="51.5" cy="36.5" r="1.4"/><circle class="shine" cx="73.5" cy="36.5" r="1.4"/>
  <path class="mouth" d="M55 48Q61 53 67 48"/></svg>`;
const DRAWN = {
  tutorial: [['blip', 6, 4, 28, -2], ['puff', 40, 4, 56, 3]],
  career: [['slime', 7, 6, 86, -1.5]],
  sandbox: [['drums', 1, 54, 47, -3], ['poly', 52, 56, 47, 2.5], ['delay', 10, 3, 26, -2], ['seq', 46, 4, 49, 2]],
};
const TAGS = { tutorial: 'work in progress' };      // a tag floating over the middle of a sheet
const go = m => {
  // a career that hasn't begun begins with the will (will.js): the opening screen gives way to it, and signing starts the studio
  if (m === 'career' && !started('career')) {
    pick(m);
    document.removeEventListener('keydown', keys);
    el.querySelector(`[data-mode="${m}"]`)?.classList.add('chosen');
    el.classList.add('leaving');
    const will = document.getElementById('will');
    setTimeout(() => { el.hidden = true; }, 900);
    import('./will.js').then(w => w.showWill(will, () => { load(); setTimeout(() => { will.hidden = true; }, 600); }));
    return;
  }
  pick(m);
  document.removeEventListener('keydown', keys);
  el.querySelector(`[data-mode="${m}"]`)?.classList.add('chosen');      // its sheet sweeps over the others, then the studio shows
  el.classList.add('leaving');
  setTimeout(() => { el.hidden = true; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
  load();
};
// HEAR IT PLAY: a demo in the mode played last (nobody's rack is touched: it comes back afterwards), or in a new sandbox
const HEARD = 'Late Shift', listen = document.getElementById('listen');
listen.addEventListener('click', () => {
  if (el.classList.contains('leaving')) return;
  const m = started(mode()) ? mode() : 'sandbox';
  document.body.dataset.demo = HEARD;      // main.js starts it
  go(m);
});
function keys(e) {
  if (e.key === 'Enter' && !e.target.closest?.('button, a')) { e.preventDefault(); go(mode()); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {      // from sheet to sheet
    const all = [...list.querySelectorAll('.go')], i = all.indexOf(document.activeElement);
    all[(i < 0 ? 0 : i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length].focus(); e.preventDefault();
  }
}

// a studio that fails to load says why (a dynamic import would swallow it)
// until it is there the page stays dark (arrive.js brings it up)
function load() { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.body.classList.add('arriving', 'dark', 'landing'); warmCode(); import('./main.js').catch(err => { console.error(err); document.body.classList.remove('arriving', 'dark', 'landing'); document.body.insertAdjacentHTML('beforeend', `<p class="broken">the studio didn't load: ${err.message}</p>`); }); }

function begin() {
  if (MODES[new URLSearchParams(location.search).get('mode')]) return load();
  try { const back = sessionStorage.getItem('homebrew.back'); sessionStorage.removeItem('homebrew.back'); if (back && back === mode()) return load(); } catch {}      // only the sound settings changed (latency.js): straight in again
  const last = mode();
  // each way to play is a whole sheet of paper with its own ink drawing (the modules' sketch.webp, laid out by DRAWN)
  const draw = () => {
    list.innerHTML = Object.entries(MODES).map(([m, { name, short, line }]) => `
      <div class="pickmode${m === last ? ' last' : ''}" data-mode="${m}">
        <button class="go" data-go="${m}" aria-label="${name}: ${line}"></button>
        <h2 data-ink="${name}">${name}</h2>
        <p>${short}</p>
        <div class="drawn" aria-hidden="true">${DRAWN[m].map(([t, x, y, h, turn = 0]) => `<span class="sheetpic" style="left:${x}%;bottom:${y}%;width:${h}%;--turn:${turn}deg"><img src="${sketch(t)}" alt="" draggable="false">${t === 'slime' ? GOO : ''}</span>`).join('')}</div>
        ${TAGS[m] ? `<span class="floattag">${TAGS[m]}</span>` : ''}
        <footer>${m === last && started(m) ? '<span class="stamp">last played</span>' : `<small>${started(m) ? 'in progress' : 'new'}</small>`}
        ${started(m) ? `<button class="over" data-over="${m}" title="clears this mode's rack, finds, points and place">start over</button>` : ''}</footer>
      </div>`).join('');
  };
  draw();
  if (!Object.keys(MODES).some(started)) el.querySelector('.hint').textContent = 'enter: begin with the tutorial · ← → to choose';
  list.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.go) return go(b.dataset.go);
    // starting over takes two clicks: the first one says what it will do
    const m = b.dataset.over;
    if (!b.classList.contains('sure')) {
      b.classList.add('sure');
      b.textContent = `sure? ${MODES[m].name} begins again`;
      clearTimeout(b.wait); b.wait = setTimeout(() => { b.classList.remove('sure'); b.textContent = 'start over'; }, 3500);
      return;
    }
    reset(m);
    draw();
    list.querySelector(`[data-mode="${m}"] footer`).innerHTML = '<small>started over: new</small>';
  });
  // the studio comes in while they choose: once the sheets lie still, with what the likeliest mode shows first; then what the mouse or keys are on
  const calmly = f => setTimeout(() => (window.requestIdleCallback ?? setTimeout)(f), 1100);
  if (document.readyState === 'complete') calmly(() => warmMode(last)); else addEventListener('load', () => calmly(() => warmMode(last)), { once: true });
  let over = 0;
  for (const ev of ['pointerover', 'focusin']) list.addEventListener(ev, e => { const m = e.target.closest('.pickmode')?.dataset.mode; clearTimeout(over); if (m) over = setTimeout(() => warmMode(m), 1200); });
  document.addEventListener('keydown', keys);
  el.hidden = false;
  list.querySelector(`[data-go="${last}"]`)?.focus({ preventScroll: true });      // the sheets are still sliding in: scrolling to one would leave the screen shifted
}
if (onPhone()) showPhone(begin); else begin();      // a phone is told first that this needs a computer
