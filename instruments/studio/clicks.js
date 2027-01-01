// Small sounds of the hardware: keys, switches, cables, the notches of a stepped knob. Each is computed, not recorded: a short knock
// plus a few metal tones that die away at once. They have an audio context of their own, so they work before the rack is started
// and can't end up in a recording, a SAMPLER or the meters.
// body: the knock's pitch, how long (ms) and how loud it is; ring: [pitch, ms, loudness] of the tones; snap: noise [ms, loudness]
const SOUNDS = {
  down:   { vol: 0.5,  body: [210, 11, 0.8], ring: [[1750, 4, 0.3], [3150, 2.5, 0.2]], snap: [1.4, 0.35] },
  up:     { vol: 0.22, body: [330, 6, 0.5],  ring: [[2300, 3, 0.35], [4100, 2, 0.25]], snap: [0.9, 0.35] },
  front:  { vol: 0.6,  body: [135, 22, 1],   ring: [[920, 9, 0.2], [2350, 6, 0.14]], snap: [2, 0.3] },      // a steel front of the module list
  lever:  { vol: 0.5,  body: [260, 8, 0.6],  ring: [[2650, 7, 0.35], [4700, 4, 0.2]], snap: [1, 0.5], twice: 0.011 },
  stomp:  { vol: 0.65, body: [115, 26, 1],   ring: [[1400, 7, 0.22], [2900, 4, 0.14]], snap: [2.2, 0.4], twice: 0.016 },
  notch:  { vol: 0.13, body: [520, 3, 0.5],  ring: [[3400, 2, 0.5]], snap: [0.5, 0.4] },
  plug:   { vol: 0.6,  body: [165, 18, 0.9], ring: [[1850, 16, 0.22], [2780, 11, 0.16]], snap: [1.6, 0.45], twice: 0.024 },
  unplug: { vol: 0.42, body: [240, 12, 0.8], ring: [[2100, 10, 0.2]], snap: [1.2, 0.4] },
  coin:   { vol: 0.16, body: [880, 2, 0.25], ring: [[3700, 14, 0.5], [5550, 9, 0.28]], snap: [0.3, 0.15] },      // a point paid (career.js)
  stamp:  { vol: 0.75, body: [92, 34, 1],    ring: [[640, 8, 0.25], [1500, 4, 0.1]], snap: [3, 0.55], twice: 0.009 },
  grain:  { vol: 0.07, body: [2600, 2, 0.3], ring: [[5200, 3, 0.4], [7900, 2, 0.3]], snap: [2.5, 0.5] },      // sugar (devices/bodies/sugar.js): a load lands, a cube is pressed, a cube is eaten
  crunch: { vol: 0.4,  body: [180, 24, 0.6], ring: [[2100, 6, 0.2], [4300, 5, 0.2]], snap: [34, 0.6], twice: 0.05 },
  gulp:   { vol: 0.55, body: [150, 55, 1],   ring: [[310, 30, 0.35]], snap: [2, 0.1], twice: 0.09 },
  charge: { vol: 0.34, body: [110, 60, 0.9], ring: [[660, 70, 0.22], [990, 55, 0.18], [1980, 34, 0.1]], snap: [5, 0.2], twice: 0.012 },      // light arriving at a place on the map (map.js)
  whoosh: { vol: 0.3,  body: [70, 60, 0.4],  ring: [[260, 40, 0.15]], snap: [55, 0.5] },
};
export function compute(name, sr) {
  const { vol, body, ring, snap, twice = 0 } = SOUNDS[name], tones = [body, ...ring], n = Math.ceil(sr * (0.004 + twice + Math.max(...tones.map(t => t[1])) * 0.007)), x = new Float32Array(n);
  const hit = (at, k) => {
    for (let i = Math.round(at * sr), t = 0; i < n; i++, t++) {
      const ms = t / sr * 1000, rise = Math.min(1, ms / 0.25);
      let v = snap[1] * (Math.random() * 2 - 1) * Math.exp(-ms / snap[0]);
      for (const [hz, long, loud] of tones) v += loud * Math.sin(2 * Math.PI * hz * t / sr) * Math.exp(-ms / long);
      x[i] += v * k * rise * vol;
    }
  };
  if (twice) { hit(0, 0.45); hit(twice, 1); } else hit(0, 1);      // a switch touches, then falls into place
  const fade = Math.round(sr * 0.002); for (let i = 0; i < fade; i++) x[n - 1 - i] *= i / fade;
  return x;
}

const PRESS = 'button, .stomp, .lever', SILENT = '.taperec, .tkey.step, .tkey[data-k="kick"], .tkey[data-k="snare"], .tkey[data-k="hat"], .tkey[data-k="click"], [data-now], .reelhand, .taphere, .heartkey, .vbar, .fretneck, .bcthing, .khneck, .khdraw, .mickey, .cap.talk, .cap.hand, .speakkey, [data-layer], .jack, .pad, .chordkey, .treadle, .cue, .thingstage, .hall, .board, .piece, hb-grid .name, :disabled';      // these play something themselves, have a sound of their own, or a microphone is about to listen
export function createClicks({ key, button }) {
  let on = true, ac = null, out = null, rest = 0, last = 0, held = null;
  const made = new Map();
  try { on = localStorage.getItem(key) !== 'off'; } catch {}
  const show = () => button.setAttribute('aria-pressed', on);
  function play(name, x = innerWidth / 2, rate = 1) {
    if (!on) return;
    // the sound helper has the sound card (direct.js): then they go its way too, past everything that is recorded
    const other = api.via?.(); if (other) { if (other.state !== 'running') return; } else if (out && out.context !== ac) out = null;
    if (other ? out?.context !== other : !out) { if (other) { out = other.createGain(); out.gain.value = 0.3; out.connect(other.destination); } else { ac ??= new AudioContext({ latencyHint: 'interactive' }); out = ac.createGain(); out.gain.value = 0.3; out.connect(ac.destination); } }
    const cx = other ?? ac; if (!other) { if (ac.state !== 'running') ac.resume(); clearTimeout(rest); rest = setTimeout(() => ac.suspend(), 20000); }      // nothing pressed for a while: let the sound card rest
    if (!made.has(name)) made.set(name, Array.from({ length: 3 }, () => { const d = compute(name, cx.sampleRate), b = cx.createBuffer(1, d.length, cx.sampleRate); b.copyToChannel(d, 0); return b; }));
    const s = cx.createBufferSource(), g = cx.createGain(), p = cx.createStereoPanner();
    s.buffer = made.get(name)[Math.random() * 3 | 0]; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); g.gain.value = 0.85 + Math.random() * 0.15;      // never twice quite the same
    p.pan.value = (x / innerWidth - 0.5) * 0.6;
    s.connect(g).connect(p).connect(out); s.start(); s.onended = () => p.disconnect();
    api.played?.(name);
  }
  const kind = b => (b.matches('.lever') ? 'lever' : b.matches('.stomp') ? 'stomp' : b.matches('.item') ? 'front' : b.matches('.cell, .chip') ? 'notch' : 'down');
  const find = e => { const b = e.target.closest?.(PRESS); return b && !b.matches(SILENT) ? b : null; };
  const at = b => { const r = b.getBoundingClientRect(); return r.x + r.width / 2; };
  addEventListener('pointerdown', e => {
    const b = !e.button && find(e);
    if (!b) return;
    const k = kind(b); play(k, e.clientX); held = k === 'down' || k === 'front' ? b : null;
  }, true);
  addEventListener('pointerup', e => { if (held) play('up', e.clientX); held = null; }, true);
  addEventListener('pointercancel', () => { held = null; }, true);
  addEventListener('keydown', e => { if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) { const b = find(e); if (b) play(kind(b), at(b)); } }, true);
  addEventListener('hb-cable', e => play(e.detail.on ? 'plug' : 'unplug', e.detail.x), true);
  document.addEventListener('hb-small', e => play(e.detail.type, e.detail.x));
  addEventListener('hb-notch', e => { if (e.timeStamp - last > 24) { last = e.timeStamp; play('notch', at(e.target)); } }, true);
  button.addEventListener('click', () => { on = !on; try { localStorage.setItem(key, on ? 'on' : 'off'); } catch {} show(); if (on) play('up', at(button)); });
  show();
  const api = { play, get on() { return on; } };
  return api;
}
