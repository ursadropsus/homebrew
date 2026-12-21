// The opening screen: TUTORIAL, CAREER or SANDBOX (modes.js), each with its own rack and progress, and a way to start one
// over. The studio (main.js) is only loaded once a mode is picked, so everything it stores lands in that mode.
// ?mode=… in the URL skips this screen.
import { MODES, mode, pick, started, reset, moveOldSaves } from './modes.js';

moveOldSaves();
const el = document.getElementById('start'), list = document.getElementById('modes');
const go = m => {
  pick(m);
  document.removeEventListener('keydown', keys);
  el.classList.add('leaving');
  setTimeout(() => { el.hidden = true; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450);
  load();
};
function keys(e) {
  if (e.key === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); go(mode()); }
}

// a studio that fails to load says why (a dynamic import would swallow it)
function load() { import('./main.js').catch(err => { console.error(err); document.body.insertAdjacentHTML('beforeend', `<p class="broken">the studio didn't load: ${err.message}</p>`); }); }

if (MODES[new URLSearchParams(location.search).get('mode')]) load();
else {
  const last = mode();
  const draw = () => {
    list.innerHTML = Object.entries(MODES).map(([m, { name, line }]) => `
      <div class="pickmode${m === last ? ' last' : ''}" data-mode="${m}">
        <button class="key big" data-go="${m}"><span class="led${m === last ? ' on' : ''}"></span>${name}</button>
        <p>${line}</p>
        <small>${started(m) ? (m === last ? 'last played' : 'in progress') : 'new'}</small>
        ${started(m) ? `<button class="over" data-over="${m}" title="clears this mode's rack, finds, points and place">start over</button>` : ''}
      </div>`).join('');
  };
  draw();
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
    list.querySelector(`[data-mode="${m}"] small`).textContent = 'started over: new';
  });
  document.addEventListener('keydown', keys);
  el.hidden = false;
  list.querySelector(`[data-go="${last}"]`)?.focus();
}
