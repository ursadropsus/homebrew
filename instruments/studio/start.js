// The opening screen: TUTORIAL, CAREER or SANDBOX (modes.js), each with its own rack and progress, and a way to start one
// over. The studio (main.js) is only loaded once a mode is picked, so everything it stores lands in that mode.
// ?mode=… in the URL skips this screen.
import { MODES, mode, pick, started, reset, moveOldSaves, storeKey } from './modes.js';
import { warmCode, warmMode } from './warm.js';
import { onPhone, showPhone } from './phone.js';

moveOldSaves();
const el = document.getElementById('start'), list = document.getElementById('modes');
// ANOTHER LOOK AT EVERY VISIT (the user, 2027-01-02, who loved several of them): never the one from last time, and the modules are ink drawings one time and the
// real thing the next. What a look is stands at the top of start.css. ?look=poster&art=ink shows a certain one
const LOOKS = ['poster', 'clean', 'night'], ARTS = ['ink', 'real'], KEPT_LOOK = storeKey('homebrew.start.look'), asked = new URLSearchParams(location.search);
const was = (() => { try { return (localStorage.getItem(KEPT_LOOK) ?? '').split(' '); } catch { return []; } })(), any = list => list[Math.floor(Math.random() * list.length)];
const look = LOOKS.find(l => l === asked.get('look')) ?? any(LOOKS.filter(l => l !== was[0])), art = ARTS.find(a => a === asked.get('art')) ?? any(ARTS.filter(a => a !== was[1]));
try { localStorage.setItem(KEPT_LOOK, `${look} ${art}`); } catch {}
Object.assign(el.dataset, { look, art });
const real = t => art === 'real' && t !== 'slime';      // the career is a building site: a drawing until it's built
const picture = t => new URL(`../../devices/bodies/${t}/${real(t) ? 'thumb-cut' : 'sketch'}.webp`, import.meta.url).href;
// [module, left %, bottom %, width % of the drawing's box, turn]. Side by side, never overlapping: the ink is see-through
// the sketch's glass is empty: a slime drawn into it in the same ink
const GOO = `<svg class="goo" viewBox="0 0 120 82"><ellipse class="under" cx="62" cy="68" rx="56" ry="10.5"/><path class="body" d="M7 60C5 48 14 40 24 36C28 20 46 10 62 14C78 8 98 18 100 34C111 38 116 49 113 60C111 70 88 75.5 60 75.5C32 75.5 9 70 7 60Z"/>
  <path class="shade" d="M17 62L27 51M27 66L38 54M39 69L48 59M76 70L87 58M88 67L99 54M99 63L107 53M20 69Q36 74 58 74"/><circle cx="50" cy="38" r="4.5"/><circle cx="72" cy="38" r="4.5"/><circle class="shine" cx="51.5" cy="36.5" r="1.4"/><circle class="shine" cx="73.5" cy="36.5" r="1.4"/>
  <path class="mouth" d="M55 48Q61 53 67 48"/>
  <g class="hat" transform="rotate(-7 62 20)"><path d="M36 22C36 4 48 -6 62 -6C76 -6 88 4 88 22Z"/><path class="rib" d="M55 -5C54 4 54 14 55 21M69 -5C70 4 70 14 69 21"/><path d="M29 21Q62 15 95 21Q97 27 92 27Q62 21 32 27Q27 27 29 21Z"/></g></svg>`;
const DRAWN = {
  tutorial: [['blip', 6, 4, 28, -2], ['puff', 40, 4, 56, 3]],
  career: [['slime', 7, 6, 86, -1.5]],
  sandbox: [['drums', 1, 54, 47, -3], ['poly', 52, 56, 47, 2.5], ['delay', 23, 3, 26, -2], ['seq', 53, 4, 49, 2]],      // the corner below left is its sticker's
};
// HOW FAR EACH ONE IS (the user, 2027-01-02): a round sticker on what is mostly done, and a building site on what isn't: a crane still holds the last letter
// of the name on its hook, sets it down while the sheet is picked up and lifts it out again. A mode that is finished only needs its word changed here
const STATE = { tutorial: 'done', career: 'building', sandbox: 'done' };
const CONE = '<svg class="cone" viewBox="0 0 60 70"><path d="M26 4H34L48 58H12Z"/><path class="band" d="M21.5 22H38.5L41.7 34H18.3Z"/><path d="M4 58H56V66H4Z"/></svg>';
const STUCK = { done: '<span class="seal">Mostly<br>done<small>for now</small></span>', building: `${CONE}${CONE}<span class="slip">Under construction</span>` };
const SAID = { done: 'mostly done, for now', building: 'under construction' };
const CRANE = '<div class="crane" aria-hidden="true"><i class="tower"></i><i class="cab"></i><i class="boom"></i><i class="trolley"></i></div>';
const title = (name, state) => state === 'building' ? `<h2 class="lifted" data-ink="${name.slice(0, -1)}" aria-label="${name}">${name.slice(0, -1)}<span class="hang"><span class="load" data-ink="${name.at(-1)}"><svg class="hook" viewBox="0 0 20 24"><path d="M10 0V8a6.5 6.5 0 1 1 -6.5 6.5"/></svg>${name.at(-1)}</span></span></h2>` : `<h2 data-ink="${name}">${name}</h2>`;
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
const HEARD = 'Liquid Piano', listen = document.getElementById('listen');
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
  // each way to play is a whole sheet with its own modules, laid out by DRAWN
  const draw = () => {
    list.innerHTML = Object.entries(MODES).map(([m, { name, short, line }]) => `
      <div class="pickmode${m === last ? ' last' : ''}" data-mode="${m}">
        <button class="go" data-go="${m}" aria-label="${name}: ${line} (${SAID[STATE[m]]})"></button>
        ${STATE[m] === 'building' ? CRANE : ''}${title(name, STATE[m])}
        <p>${short}</p>
        <div class="drawn" aria-hidden="true">${DRAWN[m].map(([t, x, y, h, turn = 0]) => `<span class="sheetpic" style="left:${x}%;bottom:${y}%;width:${h}%;--turn:${turn}deg"><img${real(t) ? ' class="real"' : ''} src="${picture(t)}" alt="" draggable="false">${t === 'slime' ? GOO : ''}</span>`).join('')}${STUCK[STATE[m]]}</div>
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
