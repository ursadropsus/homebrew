// CAMPFIRE CINEMA: a demo with a film shown in the place behind the rack, and a camera with a cut list.
// The film: the demo's VIDEO drives it, so it stops, jumps and runs backwards with the music. Its pictures go to the scene (scenes/film.js), which
// throws them on its screen and lights the place and the rack with them.
// The camera: what pullback.js can do (near, far, a lens over it), by the bar. A demo has
//   camera   { film: 'video1', file: its mp4 in demos/ (sharper than the VIDEO's own pictures), sheet: [from bar, to bar], shots: [shot, …] }
//   a shot   { at: bar, see, z: [size at the start, at the end], glide: over how many bars the camera moves here from the last shot (left out: a cut) }, see =
//            'place' the whole place, rack and all · 'film' the screen · 'rack' the rack standing there · a module's id · 'video1.speed' one of its knobs ·
//            ['seq1', 'bass1'] from one to the other. z = how much of the window's width it shows; left out: what suits it
// Everybody's own rack has a camera too, without a cut list (`wander`, HIDE ALL): it goes to who can be heard, who has just come in, along cables and to
// knobs that something turns, and back to the whole place in between. It cuts on a bar; when nothing gives a beat it glides. Its key on the remote stops it.
// Shots change exactly when their bar is heard. Without movement (reduced motion) every shot stands still.
import { framed } from '../../scenes/project.js';
import { SMALL } from '../../scenes/film.js';
import { fileOf } from './demos/clip.js';
import { isPlayer } from './studio.js';

const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = k => k * k * (3 - 2 * k), HOME = [.5, .5, 1];
const SHAPE = 2048 / 1296;

export function createCinema({ studio, backdrop, pull, els, rack, wrap, view, calm, key, button }) {
  let leaving = 0, rolling = false, show = null, player = null, frame = 0, seen = -1, sent = 0, hung = false, shot = -1, held = null, before = null, clears = 0;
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
  // ---------- the camera on its own ----------
  let roam = null, free = true;                          // roam: { see, z, from (the shot before, when it glides), since, long, glide, bars: left, bar, heat, quiet, seen, cut }
  try { free = localStorage.getItem(key) !== '0'; } catch {}
  const press = () => button?.setAttribute('aria-pressed', free); press();
  button?.addEventListener('click', () => { free = !free; press(); try { localStorage.setItem(key, free ? '1' : '0'); } catch {} });
  const muted = id => studio.silent(id);
  // hot = what can be heard or plays somebody, by id
  const warm = (id, v = 1) => { if (roam && studio.inst.has(id = id.split(':')[0]) && els.has(id)) roam.heat.set(id, Math.max(roam.heat.get(id) ?? 0, v)); };
  studio.addEventListener('sent', e => { if (roam) { warm(e.detail.from); roam.notes++; } });
  studio.addEventListener('struck', e => { if (roam) { warm(e.detail.from); roam.hits++; } });
  function listen(now) {
    if (now - roam.heard < 120) return;
    roam.heard = now;
    for (const id of els.keys()) {
      const was = roam.heat.get(id) ?? 0, l = muted(id) ? 0 : studio.level(id); roam.heat.set(id, Math.max(l > .015 ? .3 + Math.min(.7, l) : 0, was * .9));
      if (roam.heat.get(id) < .05) roam.quiet.set(id, (roam.quiet.get(id) ?? 99) + .12);                                   // silent for so many seconds
      else { if ((roam.quiet.get(id) ?? 0) > 6 && now - roam.began > 6000) roam.entered = { id, now }; roam.quiet.set(id, 0); }
    }
  }
  function next(now) {
    const bar = 240 / studio.tempo.value, loose = roam.hits + roam.notes < 3 * roam.passed, r = roam, old = r.seen.at(-1), pick = list => list[Math.floor(Math.random() * list.length)];
    // six to twelve seconds, a round number of bars; without a beat twice as long
    let bars = 1; while (bars * bar < 5.5) bars *= 2; if (loose && bars * bar < 9) bars *= 2;
    const hot = [...r.heat].filter(([id, v]) => v > .12 && els.has(id)).map(x => x[0]), far = ['place', 'stand'].includes(old), new_ = hot.filter(id => !r.seen.slice(-4).includes(id)), shots = [];
    const entered = r.entered && now - r.entered.now < 6000 && hot.includes(r.entered.id) && r.entered.id !== old ? r.entered.id : null; r.entered = null;
    if (entered) shots.push({ see: entered });
    else if (!hot.length || (!far && ++r.close > 1 + (hot.length > 3))) shots.push({ see: old === 'place' || Math.random() < .35 ? 'stand' : 'place' });
    else {
      for (const id of new_.length ? new_ : hot.filter(id => id !== old)) {
        shots.push({ see: id }, { see: id });
        const to = [...studio.wires.filter(w => w[0] === id).map(w => w[1]), ...(isPlayer(studio.inst.get(id).type) ? studio.seqTargets(id) : []).filter(Boolean).map(i => i.id)].filter(x => els.has(x) && x !== id);
        if (to.length) shots.push({ see: [id, pick(to)] });
        const knob = studio.running && studio.inst.get(id)?.opts.links?.find?.(Boolean); if (knob && els.get(knob.split('.')[0])?.querySelector(`[param="${knob}"]`)) shots.push({ see: knob });
      }
      if (!shots.length) shots.push({ see: 'place' });
    }
    const s = pick(shots); if (['place', 'stand'].includes(s.see)) r.close = 0;
    r.seen.push(Array.isArray(s.see) ? s.see[1] : s.see.split('.')[0]); go(s, now, { bars, long: bars * bar, glide: loose ? Math.min(4.5, bars * bar * .5) : 0 });
    r.hits = r.notes = r.passed = 0;
  }
  function go(s, now, { bars, long, glide }) { Object.assign(roam, { see: s.see, z: s.z, from: glide ? held : null, since: now, bars, long, glide, cut: !glide }); if (!glide) { document.body.classList.add('cutting'); clears = 2; } }
  const blend = (a, v, e) => ({ t: mix(a.t, v.t, e), scroll: a.t === 1 ? v.scroll : v.t === 1 ? a.scroll : mix(a.scroll, v.scroll, e), lens: v.lens.map((x, n) => (n === 2 ? a.lens[2] * (x / a.lens[2]) ** e : mix(a.lens[n], x, e))) });
  function wander(now) {
    const r = roam, on = free && studio.running;
    if (!r.began) { r.began = r.since = now; }
    if (on !== r.on) { r.on = on; r.bar = null; if (!on && r.see !== 'place') { go({ see: 'place' }, now, { bars: 0, long: 20, glide: 3.5 }); } if (!on) r.z = [1, 1]; else { Object.assign(r, { z: null, since: now, from: held, glide: 2 }); r.bars = Math.max(2, Math.ceil(9 * studio.tempo.value / 240)); r.long = r.bars * 240 / studio.tempo.value; } }
    if (on) {
      listen(now);
      const bar = Math.floor(barNow() + 1e-3);
      if (bar !== r.bar) { if (r.bar != null) { r.bars--; r.passed++; } r.bar = bar; if (r.passed && (r.bars <= 0 || (r.entered && now - r.since > 3500))) next(now); }
    }
    if (clears && !r.cut && !--clears) document.body.classList.remove('cutting');
    const cut = r.cut, secs = (now - r.since) / 1000; r.cut = false;
    let v = look(r, clamp(secs / r.long, 0, 1)); if (r.from && secs < r.glide) v = blend(r.from, v, soft(secs / r.glide)); held = v;
    return sway(v, now, cut, on ? 1 : 0);
  }
  // a hand holds it: never quite still
  let hand = 0;
  function sway(v, now, cut, much = 1) { hand += (much - hand) * .02; const a = now / 1000, q = v.lens[2] * .0035 * hand; return { ...v, cut, lens: [v.lens[0] + q * (Math.sin(a * .61) + .5 * Math.sin(a * 1.37 + 2)), v.lens[1] + q * (Math.sin(a * .47 + 1) + .5 * Math.sin(a * 1.13)), v.lens[2]] }; }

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
    // on everybody's own rack the wide shot leans towards where the rack stands, so it never leaves the picture
    if (see === 'place' && roam && pull.stands) { const q = s(1, .94), m = (pull.stands[0] + pull.stands[2]) / 2; return { t: 1, lens: [clamp(m, q / 2, 1 - q / 2), clamp(.56, q / 2, 1 - q / 2), q], scroll: 0 }; }
    if (see === 'place' || see === 'film') { const q = s(1, .94); return { t: 1, lens: [clamp(.53, q / 2, 1 - q / 2), clamp(.545, q / 2, 1 - q / 2), q], scroll: 0 }; }
    if (see === 'stand' && pull.stands) { const [x, y, X, Y] = pull.stands, q = clamp(Math.max(X - x, Y - y) * 1.35, .42, 1) * s(1, .9); return { t: 1, lens: [clamp((x + X) / 2, q / 2, 1 - q / 2), clamp((y + Y) / 2, q / 2, 1 - q / 2), q], scroll: 0 }; }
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
    if (s.glide && before && bar < s.at + s.glide) v = blend(before, v, soft((bar - s.at) / s.glide));
    held = v;
    return sway(v, now, cut && !s.glide);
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
    get on() { return (!!show || !!roam || performance.now() < leaving) && !!pull.cam && !!backdrop.scene.stand; },
    // HIDE ALL, without a demo that has a camera of its own (with = is one to go along?)
    hidden(on, with_ = true) {
      if (show) return;
      if (on && with_ && !calm.matches) { hand = 0; held = { t: 1, lens: HOME, scroll: 0 }; roam = { see: 'place', z: [1, 1], since: 0, long: 20, glide: 0, from: null, on: false, bars: 0, bar: null, began: 0, heard: 0, heat: new Map(), quiet: new Map(), seen: ['place'], close: 0, hits: 0, notes: 0, passed: 0 }; document.body.classList.add('filming', 'roaming'); pull.direct(wander); }
      else if (roam) { roam = null; leaving = performance.now() + 350; pull.direct(null); document.body.classList.remove('filming', 'cutting'); if (!document.body.classList.contains('staged')) document.body.classList.remove('roaming'); }      // the light goes out where it was
    },
    // the camera goes out to the first shot (a promise: it's there) and waits; roll() with the first bar. HIDE ALL's remote (or esc) gives the page back, and the film goes on behind it
    play(which) {
      this.stop(); if (roam) this.hidden(false); show = which; shot = -1; seen = -1; held = before = null; hung = false;
      document.body.classList.add('filming'); document.body.classList.remove('roaming'); pull.direct(direct, { rack: .44, cables: .28, sepia: 0 }); view(true); rolling = false; frame = requestAnimationFrame(run);
      return new Promise(ok => setTimeout(ok, calm.matches ? 300 : 4000));
    },
    roll() { rolling = true; },
    stop() {
      if (!show) return;
      cancelAnimationFrame(frame); show = null; leaving = performance.now() + 350; backdrop.film({ hang: 0, dark: true }); view(false); pull.direct(null);
      if (player) { player.pause(); URL.revokeObjectURL(player.src); player.removeAttribute('src'); player = null; }
      document.body.classList.remove('filming', 'cutting');
    },
    get shot() { return shot; }, get roam() { return roam; },
  };
}
