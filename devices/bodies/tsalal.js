// TSALAL MACHINE by AntiStar Techlogiq: a small town at night behind the front. Every house is a step, the upper street the first bar, the lower one the second. The house that is
// heard burns brighter with the sound; where a house is dark there is silence, and while it lasts the dark comes up out of the ground around it and slowly sinks back.
// What the machine eats by itself goes out for that bar. The key, or a note, and all of the town goes under. Two pictures: the town, and its lights, put in house by house.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';

const art = f => { const i = new Image(); i.src = new URL(`tsalal/${f}.webp`, import.meta.url).href; return i; }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), COLS = 110;
export default await makeBody('tsalal', [24, 14], {
  extra: (L, n) => {
    const [b, m] = L.buttons, T = L.town, G = L.grid;
    return `<hb-screen class="tsatown" style="${place(T)}"></hb-screen><hb-grid class="tsahouses" style="left:${G.x}px;top:${T.y}px;width:${G.pitch * 16}px;height:${T.h}px"></hb-grid>
    <button class="cap tsahold" aria-label="silence" title="press and hold: nothing is left, for as long as you do · it comes back on the next step" style="${place(b)};${raised(L, b.lift)}">silence</button>
    <button class="cap tsamaness" aria-pressed="false" title="on: it takes everything, the whole mix · off: only what is plugged into its IN" style="${place(m)};${raised(L, m.lift)}">maness</button>
    ${around(L, 'grow', ['off', '4 bars', '8 bars', '16 bars'], 24)}${number('TSALAL MACHINE', n, 'left:626px;top:378px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, T = L.town, G = L.grid, still = matchMedia('(prefers-reduced-motion: reduce)'), key = $('.tsahold'), grid = $('.tsahouses'), street = r => (r ? p.b : p.a), out = (r, c) => !!(street(r).value >> c & 1);
    pick(el, inst, 'grow');
    grid.setup({ cols: 16, rows: ['first bar', 'second bar'], value: out, set: (r, c, on) => { const q = street(r); q.set(on ? q.base | 1 << c : q.base & ~(1 << c), 'ui'); } });
    grid.querySelectorAll('.cell').forEach(b => { b.title = 'click a house: its light goes out, and there is silence on that step'; }); inst.unsubs.push(p.a.on(() => grid.render()), p.b.on(() => grid.render()));
    let down = false; const press = () => { if (down) return; if (!host.running || !inst.dev) { host.say('press space', 'to start'); return; } if (!p.on.value) { host.say('it is off', 'the footswitch starts it', 2200); return; } down = true; inst.dev.hold(true); key.classList.add('busy'); }, lift = () => { if (!down) return; down = false; inst.dev?.hold(false); key.classList.remove('busy'); };
    key.addEventListener('pointerdown', e => { if (e.button) return; key.setPointerCapture(e.pointerId); press(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) key.addEventListener(k, lift); key.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } }); key.addEventListener('keyup', e => { if (e.key === 'Enter') lift(); }); inst.unsubs.push(lift);

    // MANESS: all that the rack plays goes through it
    const all_ = $('.tsamaness'), show = () => { const on = host.busOf(inst.id) === 'master'; if (all_.getAttribute('aria-pressed') !== String(on)) all_.setAttribute('aria-pressed', on); }; show(); host.addEventListener('change', show); inst.unsubs.push(() => host.removeEventListener('change', show));
    all_.addEventListener('click', () => { const on = host.maness(inst.id); show(); if (on) host.say('MANESS', 'everything goes through it now', 2600); else host.say('only what is plugged in', host.insOf(inst.id).length ? 'its cables are back' : 'give its IN a cable', 2600); });

    // the light of every house, cut out of the second picture with soft sides
    const town = art('town'), lights = art('lights'), SOFT = 11, wide = G.pitch + SOFT * 2, tall = [T.h * 0.5, T.h * 0.5], glow = new Float32Array(32).fill(0.5), rise = [new Float32Array(COLS), new Float32Array(COLS)]; let lamps = null, then = 0, heard = 0;
    const cut = () => Array.from({ length: 32 }, (_, i) => {
      const c = document.createElement('canvas'), x = c.getContext('2d'), r = i >> 4, z = lights.naturalWidth / T.w, sx = G.x - T.x + (i % 16) * G.pitch - SOFT + 3, sy = r ? tall[0] : 0; c.width = wide * z; c.height = tall[r] * z; x.drawImage(lights, -sx * z, -sy * z); x.globalCompositeOperation = 'difference'; x.drawImage(town, -sx * z, -sy * z);      // only what the lamps add
      x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, c.width, 0), e = SOFT * 2 / wide; g.addColorStop(0, 'transparent'); g.addColorStop(e, '#000'); g.addColorStop(1 - e, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); return { c, sx, sy, h: tall[r] };
    });
    $('.tsatown').paint = (cx, w, h, u, now) => {
      const dt = clamp((now - then) / 1000, 0, 0.1), t = now / 1000, z = w / T.w; then = now; cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#030304'; cx.fillRect(0, 0, w, h); if (!town.naturalWidth || !lights.naturalWidth) return; lamps ??= cut();
      const on = p.on.value && inst.on(), dev = on && host.running ? inst.dev : null, s = dev?.seen, step = dev ? host.heardStep() : -1, bars = p.bars.value + 1, at = step < 0 ? -1 : step % (bars * 16), closed = s?.c ?? 0, all = dev && (dev.held || dev.notes.size) ? closed : 0;
      heard += (clamp((s?.lv ?? 0) * 5) - heard) * (1 - Math.exp(-dt / 0.05));
      cx.setTransform(z, 0, 0, z, 0, 0); cx.globalAlpha = 0.62; cx.drawImage(town, 0, 0, T.w, T.h); cx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 32; i++) {
        const r = i >> 4, eaten = s && step >= 0 && s.bar % bars === r && s.eats.includes(i % 16), here = i === at, want = out(r, i % 16) || eaten ? 0 : r >= bars ? 0.16 : !on ? 0.35 : here ? 1 + 0.9 * heard * (1 - closed) : 0.78;
        glow[i] += (want - glow[i]) * (1 - Math.exp(-dt / (want > glow[i] ? (here ? 0.02 : 0.25) : 0.16))); if (glow[i] < 0.01) continue; const q = lamps[i]; const v = glow[i] * (still.matches ? 1 : 0.96 + 0.04 * Math.sin(t * (1.1 + i * 0.13) + i * 2.4)); cx.globalAlpha = Math.min(1, v); cx.drawImage(q.c, q.sx, q.sy, wide, q.h); if (v > 1.02) { cx.globalAlpha = v - 1; cx.drawImage(q.c, q.sx, q.sy, wide, q.h); }
      }
      // the dark: how high it stands along each street. It comes quickly and goes slowly
      cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; const mid = at < 0 ? 0 : (G.x - T.x + (at % 16 + 0.5) * G.pitch) / T.w * COLS, soft = still.matches;
      for (let r = 0; r < 2; r++) {
        const R = rise[r], foot = r ? T.h + 4 : G.ground[0] - T.y + 22, top = r ? 104 : 100, here = at >= 0 && at >> 4 === r; let any = 0;
        for (let k = 0; k < COLS; k++) { const far = (k - mid) / (COLS / 16), want = Math.max(all, here && closed > 0.02 ? closed * Math.exp(-far * far * 0.55) : 0, (s?.q ?? 0) ** 2 * 0.45); R[k] += (want - R[k]) * (1 - Math.exp(-dt / (want > R[k] ? (soft ? 0.4 : 0.05) : 0.45))); if (R[k] > any) any = R[k]; }
        if (any < 0.015) continue;
        for (let q = 0; q < 4; q++) {      // four sheets of it, the front one lowest: a soft edge without a blur
          cx.fillStyle = `rgba(2, 2, 4, ${[0.34, 0.45, 0.6, 0.85][q]})`; cx.beginPath(); cx.moveTo(-4, foot);
          for (let k = 0; k < COLS; k++) { const v = R[k], x = k / (COLS - 1) * T.w, rough = soft ? 0 : Math.sin(k * 0.71 + t * 0.9 + q * 2) * 0.5 + Math.sin(k * 0.29 - t * 0.63 + q) * 0.7 + Math.sin(k * 1.9 + t * 1.7) * 0.25; cx.lineTo(x, foot - v * (top * (1.08 - q * 0.13)) - v * (1 - v * 0.6) * rough * 13); }
          cx.lineTo(T.w + 4, foot); cx.closePath(); cx.fill();
        }
      }
      if (at >= 0) { const x = G.x - T.x + (at % 16 + 0.5) * G.pitch, y = at > 15 ? T.h - 4 : G.ground[0] - T.y + 24; cx.fillStyle = closed > 0.5 ? '#e9e6df' : '#ffb35a'; cx.fillRect(x - 5, y, 10, 1.5); }      // where the beat is
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
