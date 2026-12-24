// The arrival: how the studio comes up after a way to play is picked. The place fades up out of the dark, the modules are set down on the
// rack one after another (each lands with a knock and settles), the cables fall into their sockets, bar, list and mixer slide in.
// Then START: current runs through the rack from the key outwards, and screens, rings and strips come on as it gets to them.
// Nobody has to wait for any of it: a click, a key or the wheel and everything is where it belongs. Only pictures: the sound starts when
// it always did. body.arriving = it goes on, body.dark = only the dark so far, body.landing = no cables yet, body.waking = START.
// start.js sets the first two, so nothing shows half built.
const KNOCK = 235, FALL = 470, LONGEST = 4000;      // ms: from letting go to touching down · until it lies still · longest wait for the place

export function createArrival({ els, wrap, cables, clicks, place, calm }) {
  const body = document.body, start = document.getElementById('start'), will = document.getElementById('will');
  let timers = [], moves = [], busy = false;
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const shows = el => { const r = el.getBoundingClientRect(), w = wrap.getBoundingClientRect(); return r.bottom > w.top && r.top < w.bottom; };
  const row = () => [...els.values()].filter(shows).map(el => ({ el, y: parseFloat(el.style.top) || 0, x: parseFloat(el.style.left) || 0 })).sort((a, b) => a.y - b.y || a.x - b.x).map(o => o.el);
  // everything where it belongs, now
  function finish() {
    if (!busy) return;
    busy = false;
    timers.forEach(clearTimeout); timers = [];
    moves.forEach(m => m.finish()); moves = [];
    body.classList.remove('arriving', 'dark', 'landing');
    for (const el of els.values()) el.classList.remove('landed');
    for (const e of ['pointerdown', 'keydown', 'wheel']) removeEventListener(e, touched, true);
  }
  function touched(e) { if (!e.repeat) finish(); }
  function open() { busy = true; for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, touched, { capture: true, passive: true }); }

  function setDown(el) {
    el.classList.add('landed');
    moves.push(el.animate([
      { translate: '0 -54px', scale: 1.05, opacity: 0, easing: 'cubic-bezier(.45, 0, .9, .6)' },
      { opacity: 1, offset: .2, easing: 'cubic-bezier(.45, 0, .9, .6)' },
      { translate: '0 0', scale: 1, opacity: 1, offset: KNOCK / FALL, easing: 'cubic-bezier(.1, .6, .4, 1)' },
      { translate: '0 -4px', offset: .7, easing: 'cubic-bezier(.6, 0, .9, .5)' },
      { translate: '0 0', scale: 1, opacity: 1 }], { duration: FALL }));
    const r = el.getBoundingClientRect(), big = Math.min(1, r.width * r.height / 300000);
    // before the first click a browser plays nothing, and would play it all at once later
    if (navigator.userActivation?.hasBeenActive ?? true) later(() => clicks.play('stomp', r.x + r.width / 2, 1.15 - .4 * big), KNOCK);
  }
  // the modules in sight, one after another; one whose picture isn't there yet waits for it, the others don't
  function land(gap) {
    const all = row(), step = Math.min(gap, 1000 / Math.max(1, all.length)), since = performance.now();
    let open = all.length, last = 0;
    for (const el of els.values()) if (!all.includes(el)) el.classList.add('landed');
    const done = () => { later(() => { body.classList.remove('landing'); cables.arrive(x => { if (navigator.userActivation?.hasBeenActive ?? true) clicks.play('plug', x); }); }, KNOCK); later(finish, FALL + 900); };
    if (!open) { done(); return; }
    all.forEach((el, i) => {
      const go = () => {
        const now = performance.now();
        if (el.isConnected && ((el.classList.contains('coming') && now - since < LONGEST) || now - last < step * .8)) { later(go, 40); return; }
        last = now; setDown(el); if (!--open) done();
      };
      later(go, i * step);
    });
  }
  // the first time, out of the dark
  function first() {
    if (calm.matches) { body.classList.remove('arriving', 'dark'); return; }
    body.classList.add('arriving', 'dark', 'landing'); open();
    const since = performance.now();
    (function wait() {
      const covered = !start.hidden || (will && !will.hidden), there = !place() || body.classList.contains('in-scene');
      if (covered || (!there && performance.now() - since < LONGEST)) { later(wait, 40); return; }
      body.classList.remove('dark');                                  // the place fades up ...
      later(() => land(130), place() ? 650 : 200);                    // ... and before it has quite, the first module comes down
    })();
  }
  // another rack in place of this one (a demo, a save code): only the modules, and quicker
  function again() {
    finish();
    if (calm.matches || body.classList.contains('viewing') || !els.size) return;
    body.classList.add('arriving', 'landing'); open(); land(70);
  }

  // ---------- START ----------
  let waking = 0, woken = null;
  // how much a module flares up as the current gets to it, 0..1: the light in front adds it to what its screen gives off
  const flare = (el, now) => { const at = woken?.get(el), t = at == null ? -1 : (now - at) / 1000; return t < 0 ? 0 : Math.min(1, t / .06) * Math.exp(-t * 3.2); };
  // still in the dark: not there yet
  const asleep = (el, now) => woken?.get(el) > now;
  // call it before body.powered is set: a screen that is lit anyway (paper, a window) must not go dark first
  function wake() {
    if (calm.matches || body.classList.contains('powered') || body.classList.contains('viewing')) return;
    const key = document.getElementById('power').getBoundingClientRect(), from = [key.x + key.width / 2, key.bottom];
    const far = el => { const r = el.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - from[0], r.y + r.height / 2 - from[1]); };
    const all = [...row(), ...wrap.ownerDocument.querySelectorAll('#mixer .strip')].map(el => ({ el, d: far(el) })), near = Math.min(...all.map(o => o.d)), most = Math.max(near + 1, ...all.map(o => o.d));
    for (const { el, d } of all) {
      el.style.setProperty('--wake', `${Math.round(40 + 1000 * (d - near) / (most - near))}ms`);
      for (const s of el.querySelectorAll('hb-screen')) s.classList.toggle('asleep', getComputedStyle(s).filter !== 'none');
    }
    body.classList.add('waking'); woken = new Map(all.map(({ el }) => [el, performance.now() + parseFloat(el.style.getPropertyValue('--wake'))]));
    cables.current(el => el && parseFloat(el.style.getPropertyValue('--wake')));
    clearTimeout(waking); waking = setTimeout(() => { body.classList.remove('waking'); woken = null; for (const s of document.querySelectorAll('.asleep')) s.classList.remove('asleep'); }, 2100);
  }
  return { first, again, wake, finish, flare, asleep };
}
