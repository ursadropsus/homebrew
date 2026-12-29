// HARMONIZER by Veloura: the microphone in its front is the MIC key, and its velvet lights up while it listens. In the window every voice is a line of light at its height:
// yours white (with a thin thread where you really sang, before CORRECT), the chord pink, the low one blue, the high ones pale. HOLD keeps the chord ringing.
import { makeBody } from './body.js';
import { around, number, place, raised } from './names.js';

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), LONG = 150, PACE = 1 / 30, LOW = 33, TOP = 92;
const WHY = { none: ['no microphone', 'none is plugged in, or this browser can\'t use it'], refused: ['not allowed', 'the browser keeps the microphone shut: allow it beside the address'] };
const LINES = [['low', '86, 120, 255', 5], ['v0', '196, 92, 255', 3.4], ['v1', '232, 84, 226', 3.4], ['v2', '255, 79, 184', 3.4], ['v3', '255, 122, 160', 3.4], ['h0', '150, 226, 255', 2.2], ['h1', '190, 214, 255', 2.2], ['own', '255, 250, 240', 3]];

export default await makeBody('harmonizer', [26, 14], {
  extra: (L, n) => {
    const m = L.mic, z = L.holdkey, at = { x: m.x - m.w / 2, y: m.y - m.h / 2, w: m.w, h: m.h };
    return `<hb-screen class="hzwindow" title="every voice at its height: white is you, the thin thread is where you really sang" style="${place(L.window)}"></hb-screen>
    <i class="hzlight" style="${place(at)}"></i><button class="hzmic" aria-pressed="false" aria-label="microphone" title="sing into it: press to listen, press again to stop · put headphones on first, or it hears itself · asks for the microphone" style="${place(at)};${raised(L, 12)}"></button>
    <button class="hzhold" aria-pressed="false" title="keeps the vowel you are singing and goes on with the chord · sing on top of it, or play it with keys · again: lets go" style="${place({ x: z.x - z.w / 2, y: z.y - z.h / 2, w: z.w, h: z.h })};${raised(L, 4)}"><span>hold</span></button>
    ${around(L, 'sound', ['choir', 'tight', 'glass'], 35)}<span class="option hzears" style="left:${L.toggles[0].x + 17}px;top:${L.toggles[0].y - 9}px;transform:translate(0,-50%)">whole song</span><span class="option hzears" style="left:${L.toggles[0].x + 17}px;top:${L.toggles[0].y + 9}px;transform:translate(0,-50%)">one voice</span>${number('HARMONIZER', n, 'left:300px;top:38px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, mic = $('.hzmic'), light = $('.hzlight'), hold = $('.hzhold'), screen = $('.hzwindow'), names = [...el.querySelectorAll('.option[data-of="sound"]')];
    mic.addEventListener('click', async () => {
      if (!host.running || !inst.dev) { host.say('press space', 'to start'); return; }
      const on = !inst.dev.mic, how = await inst.dev.listen(on); if (how !== 'ok') host.say(...WHY[how], 3500); else if (on) host.say('listening', 'headphones on · sing, and hold some keys for the chord if you like', 3200);
    });
    hold.addEventListener('click', () => p.hold.set(p.hold.value ? 0 : 1, 'ui')); const held = () => hold.setAttribute('aria-pressed', !!p.hold.value), near = () => names.forEach((o, i) => o.classList.toggle('picked', Math.abs(p.sound.value - i / 2) < .13));
    // with a whole song SOUND goes from lush to clear
    const alone = p.sound.fmt, ears = [...el.querySelectorAll('.hzears')], which = () => { const on = !!p.song.value; ears.forEach((o, i) => o.classList.toggle('picked', on === !i)); ['choir', 'tight', 'glass'].forEach((t, i) => { names[i].textContent = on ? ['lush', '', 'clear'][i] : t; }); p.sound.fmt = on ? v => (v < .03 ? 'lush' : v > .97 ? 'clear' : `lush to clear, ${Math.round(v * 100)}%`) : alone; };
    inst.unsubs.push(p.hold.on(held), p.sound.on(near), p.song.on(which)); held(); near(); which();

    // what was sung in the last five seconds, newest last
    const past = [], glow = {}; let then = 0, owed = 0, lit = null, shine = 0, shown = -1;
    const note = m => NAMES[((Math.round(m) % 12) + 12) % 12];
    screen.paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, s = d?.seen, dt = clamp((now - then) / 1000, 0, .1), W = L.window.w, H = L.window.h, z = w / W; then = now;
      if (inst.dev?.mic && !host.running) inst.dev.listen(false);          // the rack was stopped: let go of the microphone
      const live = !!inst.dev?.mic; if (live !== lit) { lit = live; mic.setAttribute('aria-pressed', live); } shine += ((live ? .4 : 0) + (s && d ? Math.min(.6, s.loud * 1.6) : 0) - shine) * (1 - Math.exp(-dt / .08)); const q = Math.round(shine * 50) / 50; if (q !== shown) light.style.opacity = shown = q;
      const off = 69 + 12 * Math.log2(host.home() / 440), vol = s ? clamp(s.loud * 3) : 0, sings = !!s?.v, rings = sings || s?.held > .1, put = (v, on, k) => (d && on && v != null && k > .02 ? [v + off, k] : null), k = id => Math.sqrt(p[id].value);
      const one = s ? { own: put(s.own, sings, .3 + .7 * k('you')), sung: put(s.sung, sings, 1), low: put(s.low, rings, k('low')), v0: put(s.voices[0], rings, k('chord')), v1: put(s.voices[1], rings, k('chord')), v2: put(s.voices[2], rings, k('chord')), v3: put(s.voices[3], rings, k('chord')), h0: put(s.high[0], rings, k('high')), h1: put(s.high[1], rings, k('high')), vol } : {};
      owed += dt; for (; owed >= PACE; owed -= PACE) { past.push(one); if (past.length > LONG) past.shift(); }
      cx.setTransform(z, 0, 0, z, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.fillStyle = '#0c0814'; cx.fillRect(0, 0, W, H);
      const X = W - 46, step = (X - 10) / LONG, y = m => H - 8 - (m - LOW) / (TOP - LOW) * (H - 16), first = LONG - past.length; cx.lineCap = cx.lineJoin = 'round'; cx.textBaseline = 'middle'; cx.textAlign = 'left';
      // the key note in every octave, faintly
      cx.strokeStyle = 'rgba(243, 233, 255, .09)'; cx.lineWidth = 1; for (let m = off; m < TOP; m += 12) if (m > LOW) { cx.beginPath(); cx.moveTo(10, y(m)); cx.lineTo(X, y(m)); cx.stroke(); }
      cx.globalCompositeOperation = 'lighter'; const slip = owed / PACE;
      const trace = (id, rgb, wide, alpha) => {
        for (let pass = 0; pass < (id === 'sung' ? 1 : 2); pass++) {
          cx.lineWidth = pass ? wide * .42 : wide * 2.1; let open = false, last = 0;
          for (let part = 0; part < 5; part++) {      // fades towards the left, in five pieces
            const a = part * LONG / 5, b = (part + 1) * LONG / 5 + 1; cx.strokeStyle = `rgba(${rgb}, ${(alpha * (pass ? 1 : .26) * (.12 + .88 * ((part + 1) / 5) ** 1.5)).toFixed(3)})`; cx.beginPath(); open = false;
            for (let i = Math.max(a, first); i < b && i < LONG; i++) { const v = past[i - first]?.[id]; if (!v) { open = false; continue; } const px = 10 + (i - slip) * step, py = y(clamp(v[0], LOW, TOP)); if (open && Math.abs(v[0] - last) < 7) cx.lineTo(px, py); else { cx.moveTo(px, py); cx.lineTo(px + .1, py); } open = true; last = v[0]; } cx.stroke();
          }
        }
      };
      trace('sung', '255, 250, 240', 1, .45); for (const [id, rgb, wide] of LINES) trace(id, rgb, wide, .35 + .6 * Math.max(...past.slice(-3).map(q => q[id]?.[1] ?? 0), .3));
      // who sings now: a light at the front of the line, and the name of the note
      const used = []; for (const [id, rgb, wide] of [...LINES].reverse()) {
        const v = one[id], want = v ? v[1] * (.35 + .65 * vol) : 0; glow[id] = (glow[id] ?? 0) + (want - (glow[id] ?? 0)) * (1 - Math.exp(-dt / .05)); if (!v || glow[id] < .02) continue; const py = y(clamp(v[0], LOW, TOP)), r = 6 + wide * 2.4 * glow[id], g = cx.createRadialGradient(X, py, 0, X, py, r); g.addColorStop(0, `rgba(${rgb}, ${glow[id].toFixed(3)})`); g.addColorStop(1, `rgba(${rgb}, 0)`); cx.fillStyle = g; cx.fillRect(X - r, py - r, r * 2, r * 2);
        if (used.every(o => Math.abs(o - py) > 9)) { used.push(py); cx.font = '10px "veloura label"'; cx.fillStyle = `rgba(${rgb}, .95)`; cx.fillText(note(v[0]), X + 13, py); }
      }
      cx.globalCompositeOperation = 'source-over'; const words = (t, x, yy, a, al = 'left') => { cx.font = '9px "veloura label"'; cx.textAlign = al; cx.fillStyle = `rgba(243, 233, 255, ${a})`; cx.fillText(t, x, yy); };
      if (s?.chord && d && rings) words({ keys: 'CHORD: YOUR KEYS', rack: 'CHORD: THE RACK', you: 'CHORD: FROM YOUR NOTE', song: 'CHORD: FROM THE SONG' }[s.chord.from], 10, 11, .5); else if (d && p.by.option === 'keys' && sings) words('HOLD SOME KEYS FOR THE CHORD', 10, 11, .6);
      if (d && s?.waits) words(p.song.value ? 'HOLD: WAITS FOR SOUND' : 'HOLD: SING A LONG NOTE', X, 11, .7, 'right'); else if (d && s?.held > .5) words('HELD', X, 11, .7, 'right');
      if (!d || !d.listening) { const t = d ? 'PRESS THE MICROPHONE AND SING, OR PLUG A VOICE INTO IN' : 'PRESS START, THEN THE MICROPHONE'; cx.font = '11px "veloura label"'; cx.textAlign = 'center'; const m = cx.measureText(t).width / 2 + 12; cx.fillStyle = 'rgba(12, 8, 20, .85)'; cx.fillRect(W / 2 - m, H / 2 - 13, m * 2, 26); cx.fillStyle = '#ffb3df'; cx.fillText(t, W / 2, H / 2); }
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
