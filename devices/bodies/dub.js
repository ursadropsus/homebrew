// DUB VOICE by Depot 44. The window: your words, each with a lamp (a click on a word plays it, its lamp takes it out), and under them the tape: what was
// played runs off to the left, its repeats behind it, paler every time. Behind the slot are the real springs: a click kicks them. TALK is held or clicked.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { SIRENS, STYLES, TIMES } from '../dub.js';

const WHY = { none: ['no microphone', 'none is plugged in, or this browser can\'t use it'], refused: ['not allowed', 'the browser keeps the microphone shut: allow it beside the address'], loop: ['that would go in a circle', 'plug another sound into IN'], granted: ['ready', 'hold talk and say something'], busy: ['one moment', 'still listening'] };
const HANDS = { throw: 'hold it: whatever plays flies into the echo', drop: 'hold it: the voice is cut, only echo and springs go on', siren: 'hold it: a sound system siren · four kinds, a new one each time' };

export default await makeBody('dub', [28, 16], {
  extra: (L, n) => {
    const at = id => { const b = L.buttons.find(q => q.id === id); return `${place(b)};${raised(L, b.lift)}`; };
    return `<hb-screen class="desk" title="a click on a word plays it · its lamp takes it out" style="${place(L.screen)}"></hb-screen>
    <hb-screen class="tank" title="the springs: kick them" style="${place(L.tank)}"></hb-screen>
    <button class="cap talk" style="${at('talk')}" title="hold it and speak, let go and it's mixed · or click: starts, click again: stops · it hears the room, so keep the rack quiet or wear headphones"><span class="led"></span><span class="word">talk</span></button>
    ${Object.entries(HANDS).map(([id, tip]) => `<button class="cap hand h-${id}" data-hand="${id}" style="${at(id)}" title="${tip}">${id}</button>`).join('')}
    ${around(L, 'style', STYLES, 26)}${number('DUB VOICE', n, 'left:290px;top:60px')}`;
  },
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), dev = () => (inst.on() ? inst.dev : null), still = matchMedia('(prefers-reduced-motion: reduce)');
    pick(el, inst, 'style');
    const ready = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };

    // ---------- talk ----------
    const talk = $('.talk'); let down = 0, busy = null;
    const on = () => ['recording', 'asking'].includes(inst.dev?.state);
    const start = async () => { if (!ready()) return; host.focusOn?.(inst.id); const how = await inst.dev.record(); if (how !== 'ok' && WHY[how]) host.say(...WHY[how], 3200); };
    talk.addEventListener('pointerdown', e => { if (e.button) return; talk.setPointerCapture(e.pointerId); if (on()) { down = 0; inst.dev.finish(); return; } down = performance.now(); start(); });
    const up = () => { if (!down) return; const held = performance.now() - down; down = 0; if (held < 350) { if (on()) host.say('listening', 'click talk again to stop', 2200); } else inst.dev?.finish(); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) talk.addEventListener(ev, up);
    talk.addEventListener('click', e => { if (e.detail) return; if (on()) inst.dev.finish(); else start(); });          // from the keyboard

    // ---------- the three keys to mix with: only while they are held ----------
    let kind = 0;
    for (const b of el.querySelectorAll('.hand')) {
      const id = b.dataset.hand; let held = false;
      const press = () => { if (held || !ready()) return; held = true; b.classList.add('on'); if (id === 'siren') { kind = (kind % SIRENS.length) + 1; inst.dev.hold('siren', kind); host.say('siren', SIRENS[kind - 1], 1200); } else inst.dev.hold(id, true); };
      const free = () => { if (!held) return; held = false; b.classList.remove('on'); inst.dev?.hold(id, id === 'siren' ? 0 : false); };
      b.addEventListener('pointerdown', e => { if (e.button) return; b.setPointerCapture(e.pointerId); press(); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(ev, free);
      b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); press(); } }); b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); free(); } });
    }

    // ---------- the window ----------
    const desk = $('.desk'), TOP = 0.64, skips = i => Math.floor(p.skip.base / 2 ** i) % 2 === 1;
    const rows = n => (n > 12 ? 2 : 1), spots = (n, w, h) => { const r = rows(n), per = Math.ceil(n / r), cw = Math.min(w / per, w / 5); return Array.from({ length: n }, (_, i) => { const row = Math.floor(i / per), here = Math.min(per, n - row * per); return { x: (w - here * cw) / 2 + (i % per) * cw, y: row * h * TOP / r, w: cw, h: h * TOP / r }; }); };
    const lampY = q => q.y + q.h * 0.86;
    const find = e => { const d = dev(); if (!d) return null; const r = desk.getBoundingClientRect(), W = L.screen.w, H = L.screen.h, x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, i = spots(d.words.length, W, H).findIndex(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h); return i < 0 ? null : { i, lamp: y > lampY(spots(d.words.length, W, H)[i]) - 9 }; };
    desk.addEventListener('pointerdown', e => {
      if (e.button || !ready()) return;
      const f = find(e); if (!f) return;
      if (f.lamp) { p.skip.set(p.skip.base + (skips(f.i) ? -1 : 1) * 2 ** f.i, 'ui'); host.changed?.(); } else { inst.dev.word(f.i); if (skips(f.i)) host.say('left out', 'its lamp brings it back', 1600); }
    });
    desk.addEventListener('pointermove', e => { desk.style.cursor = find(e) ? 'pointer' : 'default'; });
    const glow = new Float32Array(32); let then = 0;
    desk.paint = (cx, w, h, u, now) => {
      const d = dev(), z = w / L.screen.w, W = L.screen.w, H = L.screen.h, dt = Math.max(0, Math.min(0.1, (now - then) / 1000)); then = now;
      if (inst.dev?.mic && !host.running) inst.dev.closeMic();             // the rack was stopped: let go of the microphone
      const state = d?.state ?? 'ready'; if (state !== busy) { busy = state; talk.classList.toggle('rec', state === 'recording'); talk.querySelector('.word').textContent = state === 'recording' ? 'listening' : 'talk'; }
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#14150f'; cx.fillRect(0, 0, W, H); cx.textAlign = 'center'; cx.textBaseline = 'middle';
      const t = d ? d.ac.currentTime - (d.ac.outputLatency || 0) : 0, line = H * TOP, words = d?.words ?? [];
      if (d) for (const q of d.log) if (t >= q.t && t < q.t + q.len) for (let k = q.w; k <= q.last; k++) glow[k] = 1;
      if (!words.length || state === 'recording') {
        const lv = state === 'recording' ? 1 : 0; cx.font = '13px "depot label"'; cx.fillStyle = lv ? '#ff7a4a' : '#c9c3a2';
        cx.fillText(lv ? 'LISTENING . . . SAY A FEW WORDS' : d ? 'HOLD TALK AND SAY A FEW WORDS' : inst.opts.sample ? 'PRESS START' : 'PRESS START, THEN HOLD TALK', W / 2, line * 0.52);
      } else spots(words.length, W, H).forEach((q, i) => {
        glow[i] *= Math.exp(-dt / 0.14); const out = skips(i), g = glow[i], mid = q.y + q.h * 0.42, tall = q.h * 0.34, b = words[i].bars, n = b.length, x0 = q.x + 5, bw = (q.w - 10) / n;
        cx.fillStyle = out ? '#4b4a3a' : `rgb(255, ${Math.round(150 + 90 * g)}, ${Math.round(80 + 140 * g)})`; if (g > 0.05) { cx.shadowColor = '#ff7a2c'; cx.shadowBlur = 14 * g * z; }
        for (let k = 0; k < n; k++) { const a = Math.max(0.8, b[k] * tall * (1 + 0.15 * g)); cx.fillRect(x0 + k * bw, mid - a, Math.max(0.8, bw * 0.62), a * 2); }
        cx.shadowBlur = 0; cx.beginPath(); cx.arc(q.x + q.w / 2, lampY(q), 3.4, 0, 7); cx.fillStyle = out ? '#2b2a20' : '#ffb35c'; cx.fill(); cx.strokeStyle = '#6b6750'; cx.lineWidth = 0.8; cx.stroke();
      });
      // the tape: now at the right, eight beats of it. Repeats are worked out from the knobs, as they sound
      const beat = 60 / (host.tempo?.value ?? 100), span = beat * 8, y = (line + H) / 2 + 2, half = (H - line) / 2 - 7, px = s => W - 14 - s / span * (W - 28);
      cx.fillStyle = '#3a2a1c'; cx.fillRect(0, y - half - 2, W, half * 2 + 4); cx.fillStyle = '#4d3826'; cx.fillRect(0, y - half - 2, W, 1.2); cx.fillRect(0, y + half + 0.8, W, 1.2);
      if (!d) { cx.setTransform(1, 0, 0, 1, 0, 0); return; }
      const gap = TIMES[p.time.option] * beat / 4, keep = Math.min(0.97, 0.9 * p.again.value + 0.1 * p.again.value ** 4), loud = p.echo.value;
      cx.save(); cx.beginPath(); cx.rect(0, y - half - 2, W, half * 2 + 4); cx.clip();
      for (const q of d.log) {
        const send = Math.max(q.send ?? 0, $('.h-throw').classList.contains('on') ? 1 : 0) * loud;
        for (let k = 0, a = 1; k < 24 && a > 0.05; a = k === 0 ? send * 0.9 : a * keep, k++) {
          const from = t - q.t - k * gap; if (from < 0) break; const to = Math.max(0, from - q.len); if (to > span) continue;
          const xa = px(from), xb = px(to), n = q.bars.length, part = Math.min(1, from / q.len), blur = k * p.wear.value * 0.05;
          cx.fillStyle = `rgba(255, ${Math.round(196 - 60 * Math.min(1, k / 5))}, ${Math.round(120 - 60 * Math.min(1, k / 5))}, ${(0.95 * a ** 0.8).toFixed(3)})`;
          const m = Math.max(3, Math.min(n, Math.round((xb - xa) / 2.6))); for (let j = 0; j < m; j++) { const v = q.bars[Math.floor(j / m * part * n)] * (1 - blur) * (0.45 + 0.55 * a); cx.fillRect(xa + (xb - xa) * j / m, y - half * v, Math.max(1, (xb - xa) / m * 0.6), half * 2 * v); }
        }
      }
      cx.restore(); cx.fillStyle = '#ff8a4a'; cx.fillRect(W - 15, y - half - 5, 2, half * 2 + 10);
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };

    // ---------- the springs ----------
    const tank = $('.tank'); let shake = 0, phase = 0, wave = [];
    tank.addEventListener('pointerdown', e => { if (e.button || !ready()) return; const r = tank.getBoundingClientRect(); inst.dev.kick(1); wave.push({ t: performance.now(), x: (e.clientX - r.left) / r.width, a: 1 }); });
    tank.paint = (cx, w, h, u, now) => {
      const z = w / L.tank.w, W = L.tank.w, H = L.tank.h, d = dev(), lv = Math.min(1, (d?.seen?.spring ?? 0) * 2.6), dt = 1 / 60; shake += (lv - shake) * (lv > shake ? 0.5 : 0.09); phase = now / 1000; wave = wave.filter(q => now - q.t < 1600);
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#0e0f0b'; cx.fillRect(0, 0, W, H); cx.lineCap = 'round';
      const calm = still.matches ? 0.25 : 1;
      for (let s = 0; s < 3; s++) {
        const y0 = H * (0.24 + s * 0.26), turns = 44 - s * 5, N = turns * 10, r = 5.2 - s * 0.5;
        const off = q => { let o = Math.sin(Math.PI * q) * shake * 4.5 * Math.sin(phase * (31 + s * 7) + q * 9) * calm; for (const v of wave) { const a = (now - v.t) / 1000, front = Math.abs(((q - v.x) + 8) % 2 - ((a * 2.6) % 2)); o += 6 * calm * Math.exp(-a * 3.2) * Math.exp(-((Math.min(front, 2 - front)) ** 2) * 60) * Math.sin(a * 60 + s); } return o; };
        for (const back of [true, false]) {
          cx.beginPath(); let pen = false;
          for (let i = 0; i <= N; i++) { const q = i / N, a = q * turns * Math.PI * 2, front = Math.cos(a) > -0.15; if (front === back) { pen = false; continue; } const x = 12 + q * (W - 24) + Math.cos(a) * 1.8, y = y0 + Math.sin(a) * r + off(q); if (pen) cx.lineTo(x, y); else cx.moveTo(x, y); pen = true; }
          cx.strokeStyle = back ? '#4a4c43' : `rgb(${Math.round(176 + 70 * shake)}, ${Math.round(178 + 50 * shake)}, ${Math.round(166 + 10 * shake)})`; cx.lineWidth = back ? 1 : 1.5; cx.stroke();
        }
        cx.fillStyle = '#77796d'; cx.fillRect(3, y0 - 2, 8, 4); cx.fillRect(W - 11, y0 - 2, 8, 4);
      }
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
