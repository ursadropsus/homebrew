// What esc brings up wherever one walks about (the shops, TRACK WORLD): the controls of that place, two columns in the middle of the window,
// the mouse speed to set, and "Esc again to leave" (the user, 2027-01-02). Never there unless asked for. Looks: controls.css
// The mouse speed is one setting for all such places
const KEY = 'homebrew.studio.store.mouse', SPEEDS = [0.35, 0.5, 0.7, 0.85, 1, 1.25, 1.6, 2, 2.6], bound = v => Math.min(SPEEDS.length - 1, Math.max(0, v));
let pace = 4; try { pace = bound(Math.round(+(localStorage.getItem(KEY) ?? 4))) || 0; } catch {}
export const mouse = { get speed() { return SPEEDS[pace]; }, get words() { return `mouse speed ${pace + 1} of ${SPEEDS.length}`; } };
// − and + on the keyboard: how much to change, or 0
export const byKey = e => (/^(Minus|NumpadSubtract)$/.test(e.code) ? -1 : /^(Equal|NumpadAdd)$/.test(e.code) ? 1 : 0);
// rows: [what, how]; box: gets the class `menu` while it is up
export function createControls({ box, rows, leave }) {
  const el = Object.assign(document.createElement('div'), { className: 'smenu' }); el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'controls');
  el.innerHTML = `<dl>${[...rows, ['Mouse speed', '<button data-by="-1" aria-label="slower">−</button><output></output><button data-by="1" aria-label="faster">+</button>']].map(([what, how]) => `<div><dt>${what}</dt><dd>${how}</dd></div>`).join('')}</dl><button class="sleave">Esc again to leave</button>`;
  const tell = () => { el.querySelector('output').textContent = pace + 1; }, quicker = by => { pace = bound(pace + by); try { localStorage.setItem(KEY, pace); } catch {} tell(); };
  for (const b of el.querySelectorAll('[data-by]')) b.addEventListener('click', () => quicker(+b.dataset.by)); el.querySelector('.sleave').addEventListener('click', () => leave()); tell(); box.append(el);
  return { quicker, show: on => box.classList.toggle('menu', on) };
}
