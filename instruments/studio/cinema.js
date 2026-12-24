// CAMPFIRE CINEMA: a demo with a film shown in the place behind the rack, and a camera with a cut list.
// The film: the demo's VIDEO drives it, so it stops, jumps and runs backwards with the music. Its pictures go to the scene (scenes/film.js), which
// throws them on its screen and lights the place and the rack with them.
// The camera: what pullback.js can do (near, far, a lens over it), by the bar. A demo has
//   camera   { film: 'video1', file: its mp4 in demos/ (sharper than the VIDEO's own pictures), sheet: [from bar, to bar], shots: [shot, …] }
//   a shot   { at: bar, see, z: [size at the start, at the end], glide: over how many bars the camera moves here from the last shot (left out: a cut) }, see =
//            'place' the whole place, rack and all · 'film' the screen · 'rack' the rack standing there · a module's id · 'video1.speed' one of its knobs ·
//            ['seq1', 'bass1'] from one to the other. z = how much of the window's width it shows; left out: what suits it
// Shots change exactly when their bar is heard. Without movement (reduced motion) every shot stands still.
import { framed } from '../../scenes/project.js';
import { SMALL } from '../../scenes/film.js';
import { fileOf } from './demos/clip.js';

const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = k => k * k * (3 - 2 * k), HOME = [.5, .5, 1];
const SHAPE = 2048 / 1296;

export function createCinema({ studio, backdrop, pull, els, rack, wrap, view, calm }) {
  let rolling = false, show = null, player = null, frame = 0, seen = -1, sent = 0, hung = false, shot = -1, held = null, before = null, clears = 0;
  const bars = Object.assign(document.createElement('div'), { className: 'filmbars' }); bars.setAttribute('aria-hidden', 'true'); document.body.append(bars);
  const tiny = new OffscreenCanvas(...SMALL), tg = tiny.getContext('2d', { willReadFrequently: true });
  // the demo's bar as it is heard, with the part in between
  const barNow = () => { const t = (studio.ac?.currentTime ?? 0) - (studio.ac?.outputLatency || 0), h = studio.beat.heard.findLast(x => x.t <= t); return h ? (h.s + Math.min(1, (t - h.t) / (15 / studio.tempo.value))) / 16 : 0; };

  // ---------- the film ----------
  // The file itself plays along silently when the VIDEO runs forwards at a normal speed: that is the sharper picture. Whenever it isn't
  // where it should be (after a jump, or backwards) the VIDEO's own small pictures are shown: they are always right.
  function feed(now) {
    const inst = studio.inst.get(show.camera.film), dev = inst?.dev, clip = dev?.clip;
    if (!player) { const file = fileOf(show.camera.file); if (file) player = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(file) }); }
    if (!clip || !studio.running || !inst.p.play.value) { if (seen !== -2) { seen = -2; backdrop.film({ dark: true }); } player?.pause(); return; }
    const pos = dev.heard(), i = clamp(Math.floor(pos * clip.fps), 0, clip.n - 1), v = dev.head.speed, blocks = inst.p.pixels.value > 2 ? clip.w * 2.6 / inst.p.pixels.value : 0;      // finer than on the VIDEO's own little screen
    let sharp = false;
    if (player?.readyState >= 2 && v > .3 && v < 2.5) {
      if (player.paused) player.play().catch(() => {});
      const off = pos - player.currentTime;
      if (Math.abs(off) > .3 && !player.seeking) player.currentTime = Math.min(clip.body, pos + .08);
      player.playbackRate = clamp(v * (1 + clamp(off * .8, -.15, .15)), .25, 4); sharp = !player.seeking && Math.abs(off) < .09;
    } else player?.pause();
    if (i === seen || now - sent < 30) return;
    seen = i; sent = now;
    const at = i * clip.w * clip.h * 4, own = new ImageData(new Uint8ClampedArray(clip.data.buffer, clip.data.byteOffset + at, clip.w * clip.h * 4), clip.w, clip.h), mine = show;
    // the colours of the light: from the small picture, a tenth of a millisecond
    const small = new Uint8Array(SMALL[0] * SMALL[1] * 4), sx = clip.w / SMALL[0], sy = clip.h / SMALL[1], N = 4;
    for (let y = 0, o = 0; y < SMALL[1]; y++) for (let x = 0; x < SMALL[0]; x++, o += 4) { const s = [0, 0, 0];
      for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const q = (Math.floor((y + (b + .5) / N) * sy) * clip.w + Math.floor((x + (a + .5) / N) * sx)) * 4; for (let k = 0; k < 3; k++) s[k] += own.data[q + k]; }
      for (let k = 0; k < 3; k++) small[o + k] = s[k] / (N * N); small[o + 3] = 255; }
    createImageBitmap(sharp ? player : own).then(pic => { if (show === mine) backdrop.film({ pic, small, blocks }, [pic]); else pic.close(); }).catch(() => {});
  }

  // ---------- the camera ----------
  // where something is on the page when the camera is near and the rack isn't scrolled: [middle x, middle y, w, h]
  function placeOf(id) {
    const [dev, knob] = id.split('.'), home = els.get(dev), el = (knob && home?.querySelector(`[param="${id}"]`)) || home;
    if (!el) return null;
    let x = wrap.offsetLeft + rack.offsetLeft, y = wrap.offsetTop + rack.offsetTop;
    for (let e = el; e && e !== rack; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return [x + el.offsetWidth / 2, y + el.offsetHeight / 2, el.offsetWidth, el.offsetHeight, !!knob];
  }
  // one shot at a moment of it (k: 0..1) → what the camera does
  function look({ see, z }, k) {
    const W = innerWidth, H = innerHeight, near = ([x, y], s) => ({ t: 0, lens: [clamp(x / W, s / 2, 1 - s / 2), .5, s], scroll: y - H / 2 });
    if (Array.isArray(see)) {
      const [a, b] = see.map(placeOf); if (!a || !b) return { t: 1, lens: HOME, scroll: 0 };
      const e = soft(clamp(k * 1.25 - .12, 0, 1)), s = mix(...(z ?? [.52, .52]), k); return near([mix(a[0], b[0], e), mix(a[1], b[1], e)], s);
    }
    const s = (a, b) => mix(...(z ?? [a, b]), k), f = framed([W, H], SHAPE), S = backdrop.scene.stand?.screen;
    if (see === 'film' && S) {
      const w = S.w / f.cw, h = S.h / f.ch, fit = Math.max(w, h) * s(1.12, 1.02); return { t: 1, lens: [(S.x + S.w / 2 - f.x) / f.cw, (S.y + S.h * .53 - f.y) / f.ch, fit], scroll: 0 };
    }
    if (see === 'place' || see === 'film') { const q = s(1, .94); return { t: 1, lens: [clamp(.53, q / 2, 1 - q / 2), clamp(.545, q / 2, 1 - q / 2), q], scroll: 0 }; }
    if (see === 'rack') { const q = s(.72, .62), { at, room } = backdrop.scene.stand; return { t: 1, lens: [clamp((room[0] + room[1]) / 2 + .05, q / 2, 1 - q / 2), clamp((at[1] - f.y) / f.ch - q * .42, q / 2, 1 - q / 2), q], scroll: 0 }; }
    const p = placeOf(see); if (!p) return { t: 1, lens: HOME, scroll: 0 };
    const fit = p[4] ? .30 : clamp(Math.max(p[2] / W, p[3] / (H * .82)) * 1.12, .42, 1); return near(p, clamp(s(fit, fit * .92), .2, 1));
  }
  function direct(now) {
    if (!show) return null;
    const { shots } = show.camera, bar = rolling ? Math.max(0, barNow()) : 0, i = Math.max(0, shots.findLastIndex(s => s.at <= bar + 1e-3)), s = shots[i], end = shots[i + 1]?.at ?? show.bars, long = Math.max(.25, end - s.at);
    const cut = i !== shot; if (cut) { before = held; shot = i; if (!s.glide) { document.body.classList.add('cutting'); clears = 2; } } else if (clears && !--clears) document.body.classList.remove('cutting');
    if (calm.matches) return { ...look(s, 1), cut };
    let v = look(s, clamp((bar - s.at) / long, 0, 1));
    if (s.glide && before && bar < s.at + s.glide) { const e = soft((bar - s.at) / s.glide); v = { t: mix(before.t, v.t, e), scroll: mix(before.scroll, v.scroll, before.t === 1 ? 1 : v.t === 1 ? 0 : e), lens: v.lens.map((x, n) => (n === 2 ? before.lens[2] * (x / before.lens[2]) ** e : mix(before.lens[n], x, e))) }; }
    held = v;
    // a hand holds it: never quite still
    const a = now / 1000, q = v.lens[2] * .0035; return { ...v, cut: cut && !s.glide, lens: [v.lens[0] + q * (Math.sin(a * .61) + .5 * Math.sin(a * 1.37 + 2)), v.lens[1] + q * (Math.sin(a * .47 + 1) + .5 * Math.sin(a * 1.13)), v.lens[2]] };
  }
  function run(now) {
    if (!show) return;
    frame = requestAnimationFrame(run);
    if (!rolling) return;
    const [from, to] = show.camera.sheet, bar = barNow(), down = studio.running && bar >= from && bar < to;
    if (down !== hung) { hung = down; backdrop.film({ hang: down ? 1 : 0 }); }
    feed(now);
  }
  return {
    get on() { return !!show && !!pull.cam && !!backdrop.scene.stand?.screen; },
    // the camera goes out to the first shot (a promise: it's there) and waits; roll() with the first bar. HIDE ALL's remote (or esc) gives the page back, and the film goes on behind it
    play(which) {
      this.stop(); show = which; shot = -1; seen = -1; held = before = null; hung = false;
      document.body.classList.add('filming'); pull.direct(direct); view(true); rolling = false; frame = requestAnimationFrame(run);
      return new Promise(ok => setTimeout(ok, calm.matches ? 300 : 4000));
    },
    roll() { rolling = true; },
    stop() {
      if (!show) return;
      cancelAnimationFrame(frame); show = null; backdrop.film({ hang: 0, dark: true }); view(false); pull.direct(null);
      if (player) { player.pause(); URL.revokeObjectURL(player.src); player.removeAttribute('src'); player = null; }
      document.body.classList.remove('filming', 'cutting');
    },
    get shot() { return shot; },
  };
}
