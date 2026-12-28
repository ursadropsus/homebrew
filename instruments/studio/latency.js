// DELAY: from a key going down to the sound at the sound card. The key on the scene plate says how long that is; its card says where the time
// goes and has the size of the sound buffer. Waiting in the browser is measured on every note played by hand (how old the key press is when we
// get to it); buffer and sound card are what the browser reports. What comes after (a TV, a wireless headphone) nobody tells us.
// A buffer can't be changed while an AudioContext lives, so another size loads the page again. Below what the sound card allows in the shared
// mode of the system (10 ms on most Windows computers) nothing on a page can go.
const SIZES = [                                                             // stored by id
  { id: 'small', name: 'smallest', hint: 0, says: 'for playing live: least delay, and hits come through a little harder' },
  { id: 'normal', name: 'normal', hint: 'interactive', says: 'what the browser takes for playing live' },
  { id: 'steady', name: 'steady', hint: 0.02, says: 'about 20 ms: when the sound crackles' },
  { id: 'safe', name: 'steadiest', hint: 0.04, says: 'about 40 ms: for a very full rack, or an old computer' },
];
const ours = hint => (hint === 0 ? 0 : 6) + 3;                              // ms: OUTPUT's compressor looks 6 ms ahead (not with the smallest buffer), an instrument starts a note 3 ms on
const HEARD = 24;                                                           // so many notes back
const half = a => [...a].sort((x, y) => x - y)[a.length >> 1];

// again() = save and load the page anew
export function createLatency({ key, button, card, studio, again }) {
  let size = SIZES[1], timer = 0; const waits = [];
  try { size = SIZES.find(s => s.id === localStorage.getItem(key)) ?? size; } catch {}
  studio.hint = size.hint;

  const now = () => {
    const { ac } = studio; if (!ac || !ac.baseLatency) return null;
    const buffer = ac.baseLatency * 1000, out = (ac.outputLatency || 0) * 1000, wait = waits.length ? half(waits) : null;
    return { buffer, out, wait, worst: waits.length ? Math.max(...waits) : null, all: buffer + out + ours(size.hint) + (wait ?? 0) };
  };
  const ms = v => (v == null ? '–' : v < 10 ? v.toFixed(1) : Math.round(v)) + ' ms';
  const put = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  const row = (id, name) => `<div class="way"><span>${name}</span><b data-ms="${id}">–</b></div>`;
  card.innerHTML = '<h3>From key to sound <b data-ms="all">–</b></h3>'
    + row('wait', 'waiting in the browser') + row('ours', 'instrument and output') + row('buffer', 'sound buffer') + row('out', 'system and sound card')
    + '<p class="tip" role="status"></p><h4>Sound buffer</h4>'
    + SIZES.map(s => `<button data-size="${s.id}" aria-pressed="${s === size}"><b>${s.name}</b><small>${s.says}</small></button>`).join('')
    + '<p>Another size loads the page again. Your rack is kept.</p>';

  function show() {
    const n = now(); put(button.querySelector('.ms'), n ? Math.round(n.all) + ' ms' : 'delay'); if (!card.matches(':popover-open')) return;
    const at = id => card.querySelector(`[data-ms="${id}"]`);
    put(at('all'), n ? ms(n.all) : '–'); put(at('ours'), ms(ours(size.hint))); put(at('buffer'), ms(n?.buffer)); put(at('out'), ms(n?.out));
    put(at('wait'), n?.wait == null ? 'play a note' : `${ms(n.wait)} (up to ${ms(n.worst)})`);
    put(card.querySelector('.tip'), !n ? 'Press START to see it.'
      : n.wait > 12 || n.worst > 40 ? 'Your notes wait for the picture: a smaller window, or fewer modules in sight, helps.'
      : n.out > 90 ? 'Most of it is the system or the sound card. Wireless sound and TVs are slow: try a cable.'
      : size.id === 'small' && n.buffer > 9 ? 'This sound card gives a browser no smaller buffer than this.' : '');
  }
  // while it's open, twice a second; else now and then, only for the number on the key
  const go = () => { clearInterval(timer); show(); timer = setInterval(show, card.matches(':popover-open') ? 500 : 3000); };
  button.addEventListener('click', () => card.togglePopover({ source: button }));
  card.addEventListener('toggle', e => {
    button.setAttribute('aria-expanded', e.newState === 'open');
    if (e.newState === 'open') { const r = button.getBoundingClientRect(); card.style.left = `${Math.max(8, Math.min(innerWidth - card.offsetWidth - 8, r.right - card.offsetWidth))}px`; card.style.top = 'auto'; card.style.bottom = `${innerHeight - r.top + 16}px`; }
    go();
  });
  card.addEventListener('click', e => {
    const s = SIZES.find(s => s.id === e.target.closest('[data-size]')?.dataset.size); if (!s || s === size) return;
    try { localStorage.setItem(key, s.id); } catch { return; }              // nothing can be kept: a new page wouldn't know
    size = s; studio.hint = s.hint; for (const b of card.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', b.dataset.size === s.id);
    if (studio.ac) again(); else show();
  });
  go();
  return {
    now, waits,
    // a note by hand has been handed over: `stamp` = when its key went down (an event's timeStamp)
    played(stamp) { const w = performance.now() - stamp; if (!(w >= 0 && w < 2000)) return; waits.push(w); if (waits.length > HEARD) waits.shift(); },
  };
}
