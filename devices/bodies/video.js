// VIDEO: black glass by Vantis Orbital. The screen shows the clip with its sound drawn under it; drag the
// picture to scratch, click the sound to go there. Eight pads hold the cues, each with its own picture.
import { makeBody } from './body.js';
import { pixelText } from '../../kit/kit.js';
import { readClip, clipOf, keepClip } from '../../kit/clips.js';
import { makePicture } from '../../kit/picture.js';

const TALL = 90, WAVE = 92;                                  // LED rows: the picture, then the sound from here
const tip = i => `jump here (key ${i + 1}) · shift + click: put this cue where you are now`;

export default await makeBody('video', [20, 14], {
  extra: (L, n) => `
    <hb-screen px="2" tabindex="0" role="slider" aria-label="position in the clip" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" title="drag the picture to scratch · click the sound to go there · arrow keys" style="left:${L.screen.x}px;top:${L.screen.y}px;width:${L.screen.w}px;height:${L.screen.h}px"></hb-screen>
    ${Array.from({ length: 8 }, (_, i) => `<button class="cue" data-i="${i}" title="${tip(i)}" aria-label="cue ${i + 1}" style="left:${L.pads.x + i * L.pads.step}px;top:${L.pads.y}px;width:${L.pads.w}px;height:${L.pads.h}px"><canvas width="${L.pads.w * 2}" height="${L.pads.h * 2}"></canvas><i>${i + 1}</i></button>`).join('')}
    <div class="keys" style="left:24px;top:298px;width:320px">
      <button class="slim run" aria-label="play"><span class="led"></span>play</button>
      <button class="slim" data-mark="start" title="the loop starts where the clip is now">loop start</button>
      <button class="slim" data-mark="end" title="the loop ends where the clip is now, and starts repeating">loop end</button>
      <button class="slim looping" title="repeat the loop, or play the whole clip"><span class="led"></span>loop</button>
      <button class="slim tempo" title="the whole rack takes its tempo from this loop · press again for half or double time">set tempo</button>
      <button class="slim sync" title="run at the rack's tempo, loop whole beats, and keep the bars together with the other clips"><span class="led"></span>sync</button>
    </div>
    <button class="slim copy" title="a second VIDEO with the same clip, loop, cues and settings, in time with this one" style="left:282px;top:353px">duplicate</button>
    <button class="slim open" title="pick a video file (it stays on this computer) · or drop one on the rack" style="left:192px;top:353px">open video</button>
    <input type="file" accept="video/*" hidden><span class="clipname" style="left:440px;top:370px;width:112px;text-align:right"></span>
    <span class="number" aria-label="VIDEO ${n}" style="left:362px;top:370px">no. ${n}</span>`,
  mount(el, inst, host, L) {
    const { p } = inst, $ = s => el.querySelector(s), screen = $('hb-screen'), pads = [...el.querySelectorAll('.cue')], file = $('input[type=file]');
    const draw = makePicture(), spare = document.createElement('canvas');
    let clip = null, shownId, peaks = null, reading = null, gone = false, thumbs = '', last = 0, sig = '', image = null, lit = null;
    inst.unsubs.push(() => { gone = true; });

    // ---------- the clip ----------
    const name = () => { $('.clipname').textContent = reading ? 'reading…' : clip ? clip.name.replace(/\.\w+$/, '') : ''; $('.clipname').title = clip?.name ?? ''; };
    const follow = () => {                                  // which clip belongs here may change with an undo or another rack
      const id = inst.opts.sample;
      if (id === shownId) return;
      shownId = id;
      if (!id) { take(null); return; }
      clipOf(host.samples, id).then(c => { if (!gone && inst.opts.sample === id) take(c ?? null); }).catch(() => {});
    };
    const take = c => {
      clip = c; thumbs = sig = ''; image = null; name();
      peaks = c && Float32Array.from({ length: 160 }, (_, k) => { let m = 0; for (let i = Math.floor(k / 160 * c.l.length), z = Math.floor((k + 1) / 160 * c.l.length); i < z; i += 7) m = Math.max(m, Math.abs(c.l[i])); return m; });
    };
    inst.open = async f => {
      if (reading) { host.say('one moment', 'still reading the last one'); return; }
      reading = { k: 0, pic: null }; name(); host.focusOn?.(inst.id); host.say('reading video', f.name, 2500);
      try {
        const c = await readClip(f, (k, pic) => Object.assign(reading, { k, pic }), () => gone);
        if (!c || gone) return;
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        keepClip(id, c);
        let kept = true;
        try { await host.samples.put(id, c); } catch { kept = false; }
        if (gone) return;
        inst.opts.sample = id; delete inst.opts.cues; delete inst.opts.beat; p.sync.set(0, 'mark');
        inst.dev?.recall();
        host.changed();
        host.say(...(!kept ? ['not saved', 'storage is full: it is gone after a reload'] : [c.cut ? 'first minute loaded' : 'video loaded', inst.on() ? 'keys 1 to 8 jump' : 'press space to start']), 2800);
      } catch (err) { host.say("can't use that", err.message, 3500); }
      finally { reading = null; name(); }
    };
    $('.open').addEventListener('click', () => file.click());
    file.addEventListener('change', () => { const f = file.files[0]; file.value = ''; if (f) inst.open(f); });

    // ---------- play, cues ----------
    const run = $('.run'), showRun = () => run.setAttribute('aria-pressed', !!p.play.value);
    run.addEventListener('click', () => p.play.set(p.play.value ? 0 : 1, 'ui'));
    inst.unsubs.push(p.play.on(showRun)); showRun();
    const cues = () => inst.opts.cues ?? clip?.marks ?? [];
    const ready = () => { if (!clip) host.say('no video yet', 'press open video, or drop one on the rack', 2500); else if (!inst.on()) host.say('press space', 'to start'); else return true; return false; };
    inst.cue = (i, set) => {
      if (!ready()) return;
      if (set) { const at = inst.dev.position(); inst.opts.cues = Object.assign([...cues()], { [i]: Math.round(Math.min(clip.body - 0.05, at) * 1000) / 1000 }); host.dispatchEvent(new Event('links')); host.say(`cue ${i + 1}`, `set to ${at.toFixed(1)} s`); } else inst.dev.cue(i);
    };
    // ---------- the loop ----------
    const press = (b, fn) => {                              // on the press, not the release: timing matters here
      b.addEventListener('pointerdown', e => { if (!e.button) fn(e); });
      b.addEventListener('keydown', e => { if (e.code === 'Enter' && !e.repeat) fn(e); });
    };
    const looping = $('.looping'), hasLoop = () => p.length.base < 0.999 || p.start.base > 0;
    const showLoop = () => { looping.setAttribute('aria-pressed', !!p.loop.value && hasLoop()); $('[data-mark=end]').classList.toggle('next', !p.loop.value && p.length.base >= 0.999); };
    for (const q of [p.loop, p.start, p.length]) inst.unsubs.push(q.on(showLoop));
    showLoop();
    for (const b of el.querySelectorAll('[data-mark]')) press(b, () => {
      if (!ready()) return;
      const which = b.dataset.mark, s = inst.dev.mark(which), beats = inst.dev.beat && inst.dev.region().beats, bpm = inst.dev.tempos()[0]?.bpm;
      if (s) host.say(`loop ${s.toFixed(2)} s`, beats ? `in sync: ${lasts(beats)}` : bpm ? `set tempo makes it ${Math.round(bpm)} bpm` : 'repeating', 2800);
      else if (which === 'start') host.say('loop start set', 'now press loop end', 2500);
      else host.say('too short', 'let it play on a little first', 2500);
    });
    press(looping, () => { if (!ready()) return; if (hasLoop()) p.loop.set(p.loop.value ? 0 : 1, 'ui'); else host.say('no loop yet', 'press loop start, then loop end', 2500); });
    press($('.tempo'), () => {
      if (!ready()) return;
      if (!inst.dev.looped) { host.say('no loop yet', 'press loop start, then loop end', 2500); return; }
      const t = inst.dev.takeTempo();
      if (t) host.say(`tempo ${Math.round(t.bpm)} bpm`, t.fit ? `in sync · the loop is ${t.fit} long · again: half or double` : 'every clip in sync comes along', 3200); else host.say('no tempo fits', 'make the loop longer or shorter', 2500);
    });
    // ---------- in time with the rest ----------
    const lasts = n => (n < 1 ? `1/${Math.round(1 / n)} beat` : n < 4 ? `${n} beat${n > 1 ? 's' : ''}` : `${n / 4} bar${n > 4 ? 's' : ''}`);
    const sync = $('.sync'), fit = el.querySelector(`hb-knob[param="${p.fit.id}"]`);
    const showSync = () => { const on = !!p.sync.value && !!inst.opts.beat; if (sync.getAttribute('aria-pressed') === String(on)) return; sync.setAttribute('aria-pressed', on); fit.classList.toggle('inactive', on); };
    const match = () => {                                   // false: there's nothing to go by yet
      const m = inst.dev.match();
      if (!m) { host.say('no loop yet', 'loop a few whole beats first, then press sync', 3200); return false; }
      host.dispatchEvent(new Event('links'));               // also remembers the beat for undo
      host.say(m.took ? `in sync · ${m.bpm} bpm` : 'in sync', m.took ? 'the tempo comes from this loop' : inst.dev.looped ? `the loop is ${lasts(inst.dev.region().beats)} at ${Math.round(m.bpm)} bpm` : `whole clip at ${Math.round(m.bpm)} bpm`, 3200);
      return true;
    };
    inst.unsubs.push(p.sync.on(showSync)); showSync();
    press(sync, () => { if (!ready()) return; if (p.sync.value && inst.opts.beat) { p.sync.set(0, 'ui'); host.say('sync off', 'the clip runs freely', 2000); } else match(); });
    $('.copy').addEventListener('click', () => {
      if (!clip) { ready(); return; }
      const dev = inst.on() && inst.dev;
      if (dev && !dev.beat && (dev.looped || inst.opts.beat)) match();
      const copy = host.duplicate(inst.id), on = p.sync.value && inst.opts.beat;
      host.focusOn?.(copy.id);
      host.say(`VIDEO ${copy.n} added`, on ? 'in sync · give it another loop' : !dev ? 'press space to start, then sync on both' : 'loop both, then press sync on both', 3200);
    });
    // pads act on the press, not the release
    for (const [i, b] of pads.entries()) {
      b.addEventListener('pointerdown', e => { if (!e.button) inst.cue(i, e.shiftKey); });
      b.addEventListener('keydown', e => { if (e.code === 'Enter' && !e.repeat) inst.cue(i, e.shiftKey); });
    }

    // ---------- hands on the screen ----------
    const at = e => { const r = screen.getBoundingClientRect(), k = screen.offsetWidth / r.width; return { x: (e.clientX - r.x) * k / 2, y: (e.clientY - r.y) * k / 2 }; };
    let hand = null;
    const move = e => { const q = at(e), end = clip.body; inst.dev.scrub(Math.max(0, Math.min(end, hand.wave ? q.x / 160 * end : hand.from + (q.x - hand.x) / 40))); };
    const free = () => { if (hand) { hand = null; inst.dev?.scrub(null); screen.classList.remove('held'); } };
    screen.addEventListener('pointerdown', e => {
      if (e.button || !ready()) return;
      const q = at(e);
      hand = { x: q.x, wave: q.y >= WAVE - 1, from: inst.dev.position() };
      screen.setPointerCapture(e.pointerId); screen.classList.add('held'); move(e);
    });
    screen.addEventListener('pointermove', e => { if (hand && clip && inst.dev) move(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) screen.addEventListener(ev, free);
    let nudge = 0;
    screen.addEventListener('keydown', e => {
      const d = { ArrowRight: 0.1, ArrowLeft: -0.1 }[e.code];
      if (!d || !ready()) return;
      e.preventDefault();
      inst.dev.scrub(Math.max(0, Math.min(clip.body, (inst.dev.held ?? inst.dev.position()) + d * (e.shiftKey ? 5 : 1))));
      clearTimeout(nudge); nudge = setTimeout(() => inst.dev?.scrub(null), 250);
    });
    // a file dropped on it
    el.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); el.classList.add('dropping'); } });
    el.addEventListener('dragleave', () => el.classList.remove('dropping'));
    el.addEventListener('drop', () => el.classList.remove('dropping'));        // the page picks it up (main.js)

    // ---------- drawing ----------
    const still = (cx, i, x, y, w, h) => {                   // one untouched picture, scaled
      const size = clip.w * clip.h * 4;
      spare.width = clip.w; spare.height = clip.h;
      spare.getContext('2d').putImageData(new ImageData(clip.data.subarray(i * size, (i + 1) * size), clip.w, clip.h), 0, 0);
      cx.drawImage(spare, x, y, w, h);
    };
    const frameOf = s => Math.max(0, Math.min(clip.n - 1, Math.floor(s * clip.fps)));
    screen.paint = (cx, w, h, u, now, c) => {
      follow(); showSync();
      const dt = Math.min(0.1, (now - last) / 1000), dev = inst.on() && inst.dev.clip === clip ? inst.dev : null; last = now;
      if (reading) {
        if (reading.pic) cx.putImageData(reading.pic, (w - reading.pic.width) >> 1, (TALL - reading.pic.height) >> 1);
        cx.fillStyle = '#12303a'; cx.fillRect(0, WAVE + 3, w, 4); cx.fillStyle = c.acc; cx.fillRect(0, WAVE + 3, Math.round(w * reading.k), 4);
        return;
      }
      if (!clip) {
        pixelText(cx, 'no video', w / 2, 38, 1, c.dim, 'center'); pixelText(cx, 'drop a file here or press open', w / 2, 48, 1, c.fg, 'center');
        return;
      }
      const start = p.start.base * clip.body, pos = dev ? dev.position() : start, i = frameOf(pos);
      const knobs = { light: p.light.value, pixels: Math.round(p.pixels.value), look: p.look.value, mirror: p.mirror.value, trails: p.trails.value };
      const s = `${i} ${Object.values(knobs)}`;
      if (s !== sig || !image || knobs.trails > 0.005 || performance.now() - moved < 1500) {
        if (s !== sig) { sig = s; moved = performance.now(); }
        image = draw(clip.data, i * clip.w * clip.h * 4, clip.w, clip.h, knobs, dt);
      }
      cx.putImageData(image, (w - clip.w) >> 1, (TALL - clip.h) >> 1);
      // the sound, the loop, the cues and the playhead
      const r = dev ? dev.region() : p.loop.value ? { a: start, b: p.length.value < 0.999 ? Math.min(clip.body, start + p.length.value * clip.body) : clip.body } : { a: 0, b: clip.body }, X = s => Math.round(s / clip.body * (w - 1)), x0 = X(r.a), x1 = Math.max(x0 + 1, X(r.b));
      for (let x = 0; x < w; x++) { const v = Math.max(1, Math.round(Math.sqrt(peaks[x]) * 4)); cx.fillStyle = x >= x0 && x <= x1 ? c.acc : '#2a3a48'; cx.fillRect(x, WAVE + 5 - v, 1, v * 2); }
      // the ends of the loop; dim while it is off
      if (hasLoop()) {
        const s0 = p.loop.value ? x0 : X(start), s1 = p.loop.value ? x1 : X(Math.min(clip.body, start + p.length.base * clip.body));
        cx.fillStyle = p.loop.value ? '#cfe8ff' : '#6f8aa5'; cx.fillRect(s0, WAVE, 1, 11); cx.fillRect(s0, WAVE + 10, 3, 1);
        if (p.length.base < 0.999) { cx.fillRect(s1, WAVE, 1, 11); cx.fillRect(s1 - 2, WAVE + 10, 3, 1); }
      }
      cx.fillStyle = '#ffd23f'; for (const q of cues()) if (q != null) cx.fillRect(X(q), WAVE, 1, 2);
      cx.fillStyle = '#ffffff'; cx.fillRect(X(pos), WAVE - 1, 1, 11);
      const pc = Math.round(pos / clip.body * 100); if (pc !== told && now - toldAt > 250) { told = pc; toldAt = now; screen.setAttribute('aria-valuenow', pc); screen.setAttribute('aria-valuetext', pos.toFixed(1) + ' seconds'); }
      // the pads: pictures when the cues change, light on the one that plays
      const key = shownId + cues().join();
      if (key !== thumbs) { thumbs = key; pads.forEach((b, k) => { const cv = b.firstChild, g = cv.getContext('2d'), q = cues()[k]; g.clearRect(0, 0, cv.width, cv.height); if (q != null) { const z = Math.max(cv.width / clip.w, cv.height / clip.h); g.filter = 'brightness(1.5)'; still(g, frameOf(q), (cv.width - clip.w * z) / 2, (cv.height - clip.h * z) / 2, clip.w * z, clip.h * z); } }); }
      const on = dev ? (dev.wait ?? dev.hit) : -1, k = `${on} ${dev?.wait != null}`;
      if (k !== lit) { lit = k; pads.forEach((b, j) => { b.classList.toggle('on', j === on); b.classList.toggle('waits', j === on && dev?.wait != null); }); }
    };
    let moved = 0, told = -1, toldAt = 0;
    const off = setInterval(() => { if (!clip && thumbs) { thumbs = ''; pads.forEach(b => b.firstChild.getContext('2d').clearRect(0, 0, 999, 999)); } }, 500);
    inst.unsubs.push(() => clearInterval(off));
  },
});
