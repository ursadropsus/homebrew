// CHOIR by AntiStar Techlogiq: nine puppet masks in the dark behind a window, a singer each: the front row's and back row's jaws fall as far as she has her mouth open, and
// her face trembles by what her voice does (the waver, a flick, a slide). Light comes up from below on the ones who sing: cold for the breath, candle light for many, red for open throats.
// The window is an instrument: held, across is the note and up is the waver, just like the touchpad on a GAMEPAD.
import { makeBody } from './body.js';
import { around, number, pick, place } from './names.js';
import { HARMONY } from '../choir.js';

const art = f => { const i = new Image(); i.src = new URL(`choir/${f}.webp`, import.meta.url).href; return i; }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), NOTES = 12, COLD = [120, 170, 255], CANDLE = [255, 186, 110], RED = [255, 74, 48], mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
export default await makeBody('choir', [24, 14], {
  extra: (L, n) => `<hb-screen class="choirloft" title="press and drag: across is the note, up is the waver" style="${place(L.town)}"></hb-screen>${around(L, 'harmony', Object.keys(HARMONY), 24)}${number('CHOIR', n, 'left:626px;top:378px')}`,
  mount(el, inst, host, L) {
    const { p } = inst, T = L.town, loft = el.querySelector('.choirloft'), still = matchMedia('(prefers-reduced-motion: reduce)'), faces = art('faces'), jaws = art('jaws'); pick(el, inst, 'harmony');
    // the hand on the window: the waver is put back where it was when it lets go
    let hand = null; const place_ = e => { const r = loft.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width), clamp(1 - (e.clientY - r.top) / r.height)]; };
    const touch = e => {
      const [x, y] = place_(e), v = x * NOTES - .5, d = clamp(Math.round(v), 0, NOTES - 1); p.waver.set(y ** 1.4, 'quiet');
      if (hand.d == null || (d !== hand.d && Math.abs(v - hand.d) > .6)) { const old = hand.name; hand.d = d; hand.name = `loft${inst.id}${hand.k = 1 - (hand.k ?? 0)}`; host.press(inst, hand.name, host.noteOf(inst, d)); if (old) host.lift(inst, old); }
    };
    const leave = () => { if (!hand) return; if (hand.name) host.lift(inst, hand.name); p.waver.set(hand.was, 'quiet'); hand = null; };
    loft.addEventListener('pointerdown', e => { if (e.button) return; if (!host.running || !inst.dev) { host.say('press space', 'to start'); return; } e.preventDefault(); loft.setPointerCapture(e.pointerId); hand = { was: p.waver.base }; touch(e); });
    loft.addEventListener('pointermove', e => { if (hand) touch(e); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) loft.addEventListener(k, leave); inst.unsubs.push(leave);

    const all = L.faces.map((q, i) => ({ ...q, i, x: q.x - T.x, y: q.y - T.y, jaw: 0, amp: 0, move: 0 })).sort((a, b) => a.s - b.s); let then = 0;
    loft.paint = (cx, w, h, u, now) => {
      const dt = clamp((now - then) / 1000, 0, .1), z = w / T.w, s = inst.on() ? inst.dev?.seen : null, v = s?.voices ?? p.voices.value, tint = v < .5 ? mix(COLD, CANDLE, v * 2) : mix(CANDLE, RED, v * 2 - 1); then = now;
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#030304'; cx.fillRect(0, 0, w, h); if (!faces.naturalWidth || !jaws.naturalWidth) return;
      cx.setTransform(z, 0, 0, z, 0, 0); const k = faces.naturalWidth / T.w, live = 1 - Math.exp(-dt / .05), { w: mw, h: mh, mouth } = L.mask;
      for (const q of all) {
        const amp = host.running ? s?.amp[q.i] ?? 0 : 0, want = amp * (.3 + .45 * (s?.open ?? 0) + .25 * v); q.jaw += (want - q.jaw) * live; q.amp += (amp - q.amp) * (1 - Math.exp(-dt / .12)); q.move += ((still.matches ? 0 : clamp(s?.bend[q.i] ?? 0, -2, 2)) * amp - q.move) * (1 - Math.exp(-dt / .02));
        const W = mw * q.s + 14, H = mh * q.s + 12, x = q.x - W / 2 + 5, y = q.y - H / 2 + 1, dy = -q.move * 2.6, tilt = q.move * .022 * (q.i % 2 ? 1 : -1), fall = q.jaw * 17 * q.s;
        cx.save(); cx.translate(q.x, q.y + dy); cx.rotate(tilt); cx.translate(-q.x, -q.y);
        cx.fillStyle = '#080507'; cx.beginPath(); cx.ellipse(q.x + 4, q.y + mouth * q.s + 8, 15 * q.s, 15 * q.s, 0, 0, 7); cx.fill();      // the dark in the mouth
        const lit = .2 + .8 * q.amp, cut = (img, dy) => { cx.globalAlpha = lit * (q.s < 1 ? .8 : 1); cx.drawImage(img, x * k, y * k, W * k, H * k, x, y + dy, W, H); }; cut(jaws, fall); cut(faces, 0);
        if (q.amp > .02) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = q.amp * (.35 + .3 * (s?.waver ?? 0)); const mx = q.x + 3, my = q.y + (mouth + 6) * q.s + fall * .5, r = 17 * q.s + fall * .6, g = cx.createRadialGradient(mx, my, 0, mx, my, r); g.addColorStop(0, `rgba(${tint}, .95)`); g.addColorStop(1, `rgba(${tint}, 0)`); cx.fillStyle = g; cx.fillRect(mx - r, my - r, r * 2, r * 2); }
        cx.restore();
      }
      // the light from below, on whoever is there, and the dark above
      const sung = all.reduce((a, q) => a + q.amp, 0) / 9; cx.globalCompositeOperation = 'multiply'; const g = cx.createLinearGradient(0, 0, 0, T.h), c = mix([150, 148, 170], tint, .55 * sung); g.addColorStop(0, `rgb(${c.map(x => Math.round(x * .42))})`); g.addColorStop(.62, `rgb(${c.map(x => Math.round(Math.min(255, x * 1.05)))})`); g.addColorStop(1, `rgb(${mix(c, [255, 255, 255], .3 * sung)})`); cx.fillStyle = g; cx.fillRect(0, 0, T.w, T.h);
      if (hand) { cx.globalCompositeOperation = 'lighter'; const x = (hand.d + .5) / NOTES * T.w, y = T.h * (1 - p.waver.value ** (1 / 1.4)), g = cx.createRadialGradient(x, y, 0, x, y, 40); g.addColorStop(0, `rgba(${tint}, .5)`); g.addColorStop(1, `rgba(${tint}, 0)`); cx.fillStyle = g; cx.fillRect(x - 40, y - 40, 80, 80); }
      cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
    };
  },
});
