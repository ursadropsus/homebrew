// VIDEO: black glass by Vantis Orbital. The screen shows the clip with its sound drawn under it; drag the
// picture to scratch, click the sound to go there. The cues A to H are flags on the sound: drag one and it moves. The loop
// runs between two of them (LOOP FROM, LOOP TO). Eight pads jump to them, each with its own picture.
import { makeBody } from './body.js';
import { pixelText } from '../../kit/kit.js';
import { readClip, clipOf, keepClip } from '../../kit/clips.js';
import { makePicture } from '../../kit/picture.js';
import { CUES, ends } from '../video.js';

const TALL = 90, WAVE = 92, FLAG = 84;                       // LED rows: the picture, the sound from here, the cues' flags from here
const tip = i => `cue ${CUES[i]}: jump there (key ${i + 1}) · not there yet: drops it where you are now · shift + click: moves it there · arrow keys: 10 ms · right click: takes it away`;

export default await makeBody('video', [20, 14], {
  extra: (L, n) => `
    <hb-screen px="2" tabindex="0" role="slider" aria-label="position in the clip" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" title="drag the picture to scratch · click the sound to go there · double click the sound: drop a cue · drag a flag: move it (shift: finer, wheel: 10 ms) · right click a flag: take it away" style="left:${L.screen.x}px;top:${L.screen.y}px;width:${L.screen.w}px;height:${L.screen.h}px"></hb-screen>
    <div class="flags" aria-hidden="true" style="left:${L.screen.x}px;top:${L.screen.y + FLAG * 2 - 2}px;width:${L.screen.w}px">${CUES.map(c => `<i hidden>${c}</i>`).join('')}</div>
    ${Array.from({ length: 8 }, (_, i) => `<button class="cue" data-i="${i}" title="${tip(i)}" aria-label="cue ${CUES[i]}" style="left:${L.pads.x + i * L.pads.step}px;top:${L.pads.y}px;width:${L.pads.w}px;height:${L.pads.h}px"><canvas width="${L.pads.w * 2}" height="${L.pads.h * 2}"></canvas><i>${CUES[i]}</i></button>`).join('')}
    <div class="keys" style="left:22px;top:299px;width:330px">
      <button class="slim run" aria-label="play"><span class="led"></span>play</button>
      <button class="slim dropcue" title="drop the next cue where the clip is now · the first two become the loop">drop cue</button>
      <button class="slim findcues" title="put the cues that are left on strong moments of the clip">find cues</button>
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
      clip = c; flown = thumbs = sig = ''; if (!c) flags.forEach(f => { f.hidden = true; }); image = null; name(); showLoop();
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
        inst.opts.sample = id;
        // the clip a save code asked for: its cues and loop are waiting for it
        const back = inst.opts.wants && !clip && cues().every(q => q == null || q < c.body);
        delete inst.opts.wants;
        if (!back) { inst.opts.cues = []; delete inst.opts.beat; p.sync.set(0, 'mark'); for (const k of ['from', 'to', 'start', 'length']) p[k].set(p[k].default, 'mark'); }
        inst.dev?.recall();
        host.changed();
        host.say(...(!kept ? ['not saved', 'storage is full: it is gone after a reload'] : [c.cut ? 'first minute loaded' : 'video loaded', inst.on() ? 'press drop cue twice to make a loop' : 'press space to start']), 2800);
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
    // cues change here and nowhere else. done: the change is finished (one step for undo)
    const put = (i, at, done = true) => {
      const list = Array.from({ length: CUES.length }, (_, k) => cues()[k] ?? null);
      list[i] = at == null ? null : Math.round(Math.max(0, Math.min(clip.body - 0.05, at)) * 1000) / 1000;
      inst.opts.cues = list;
      inst.dev?.recue();
      showLoop();
      if (done) host.dispatchEvent(new Event('links'));
    };
    const isEnd = i => p.from.base === i + 1 || p.to.base === i + 1;
    const loopLong = () => { const d = inst.dev, r = d?.looped && d.region(); return r ? (r.beats ? `the loop is ${lasts(r.beats)}` : `the loop is ${(r.b - r.a).toFixed(2)} s`) : ''; };
    const tell = (i, what) => host.say(`cue ${CUES[i]}${what ? ' ' + what : ''}`, [cues()[i] != null && `${cues()[i].toFixed(2)} s`, isEnd(i) && loopLong()].filter(Boolean).join(' · '), 2000);
    const drop = (i, at) => {
      if (i < 0) { host.say('all 8 cues are used', 'right click a flag to take one away', 2800); return; }
      const others = cues().flatMap((c, k) => (c == null || k === i ? [] : k));
      put(i, at, false);
      // the second cue closes the first loop by itself; after that the loop is the player's
      if (others.length === 1 && !p.from.base && !p.to.base && Math.abs(cues()[i] - cues()[others[0]]) > 0.05) {
        const [a, b] = [others[0], i].sort((x, y) => cues()[x] - cues()[y]);
        p.from.set(a + 1, 'mark'); p.to.set(b + 1, 'mark'); p.loop.set(1, 'mark');
        const bpm = !inst.dev?.beat && inst.dev?.tempos()[0]?.bpm;
        host.say(`loop ${CUES[a]} to ${CUES[b]}`, bpm ? `set tempo makes it ${Math.round(bpm)} bpm` : loopLong(), 2800);
      } else tell(i, 'dropped');
      host.dispatchEvent(new Event('links'));
    };
    const takeAway = i => { if (cues()[i] == null) return; put(i, null); host.say(`cue ${CUES[i]} gone`, 'ctrl+z brings it back', 1800); };
    const free_ = () => CUES.findIndex((_, i) => cues()[i] == null);
    const dip = b => { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 110); };      // pressed on the keyboard: the pad goes down too
    inst.cue = (i, set) => { dip(pads[i]); if (!ready()) return; if (set || cues()[i] == null) drop(i, inst.dev.heard()); else inst.dev.cue(i); };
    // a loop from before there were cues (START and LENGTH): its ends become cues
    const convert = () => {
      const { start, length } = p, old = start.base > 0 || length.base < 0.999, had = inst.opts.cues;
      if (had && !old) return;
      const list = Array.from({ length: CUES.length }, (_, k) => (had ?? (p.jumps.base ? clip.marks : []))[k] ?? null);
      if (old) {
        const a = start.base * clip.body, b = Math.min(clip.body, a + length.base * clip.body), spot = () => { const k = list.indexOf(null); return k < 0 ? 6 : k; };
        const ia = spot(); list[ia] = Math.round(a * 1000) / 1000; p.from.set(ia + 1, 'restore');
        if (length.base < 0.999) { const ib = list.indexOf(null) < 0 ? 7 : list.indexOf(null); list[ib] = Math.round(b * 1000) / 1000; p.to.set(ib + 1, 'restore'); }
      }
      inst.opts.cues = list;
      start.set(0, 'restore'); length.set(1, 'restore');
      for (const i of host.inst.values()) i.opts.links?.forEach((id, slot) => { if (id === start.id || id === length.id) host.link(i.id, slot, id === start.id ? p.from.id : p.to.id); });
      inst.dev?.recue();
      host.dispatchEvent(new Event('links'));
    };
    // ---------- the loop ----------
    const press = (b, fn) => {                              // on the press, not the release: timing matters here
      b.addEventListener('pointerdown', e => { if (!e.button) fn(e); });
      b.addEventListener('keydown', e => { if (e.code === 'Enter' && !e.repeat) fn(e); });
    };
    const looping = $('.looping'), hasLoop = () => !!clip && ends(p, cues(), clip.body).some;
    const showLoop = () => { looping.setAttribute('aria-pressed', !!p.loop.value && hasLoop()); $('.dropcue').classList.toggle('next', !!clip && cues().filter(c => c != null).length < 2 && !hasLoop()); };
    inst.unsubs.push(p.loop.on(showLoop));
    // turning FROM or TO passes over letters that aren't there
    for (const q of [p.from, p.to]) {
      let was = q.base;
      inst.unsubs.push(q.on((v, _, src) => {
        if (src === 'mod') return;
        if ((!src || src === 'ui') && clip && q.base && cues()[q.base - 1] == null) {
          const way = q.base > was ? 1 : -1; let k = q.base;
          while (k > 0 && k <= CUES.length && cues()[k - 1] == null) k += way;
          if (k > CUES.length) { k = was; host.say('no more cues', 'press drop cue, or double click the sound', 2500); }
          q.set(k, 'ui');
        }
        was = q.base; showLoop();
      }));
    }
    press($('.dropcue'), () => { if (ready()) drop(free_(), inst.dev.heard()); });
    $('.findcues').addEventListener('click', () => {
      if (!clip) { ready(); return; }
      let n = 0;
      for (const m of clip.marks) { const i = free_(); if (i >= 0 && !cues().some(c => c != null && Math.abs(c - m) < 0.15)) { put(i, m, false); n++; } }
      if (n) host.dispatchEvent(new Event('links'));
      host.say(n ? `${n} cues found` : 'nothing to add', n ? 'on the strongest moments' : 'all 8 cues are used, or already there', 2500);
    });
    press(looping, () => { if (!ready()) return; if (hasLoop()) p.loop.set(p.loop.value ? 0 : 1, 'ui'); else host.say('no loop yet', 'drop two cues', 2500); });
    press($('.tempo'), () => {
      if (!ready()) return;
      if (!inst.dev.looped) { host.say('no loop yet', 'drop two cues', 2500); return; }
      const t = inst.dev.takeTempo();
      if (t) host.say(`tempo ${Math.round(t.bpm)} bpm`, t.fit ? `in sync · the loop is ${t.fit} long · again: half or double` : 'every clip in sync comes along', 3200); else host.say('no tempo fits', 'make the loop longer or shorter', 2500);
    });
    // ---------- in time with the rest ----------
    const lasts = n => (n < 1 ? `1/${Math.round(1 / n)} beat` : n < 4 ? `${n} beat${n > 1 ? 's' : ''}` : `${n / 4} bar${n > 4 ? 's' : ''}`);
    const sync = $('.sync'), fit = el.querySelector(`hb-knob[param="${p.fit.id}"]`);
    const showSync = () => { const on = !!p.sync.value && !!inst.opts.beat; if (sync.getAttribute('aria-pressed') === String(on)) return; sync.setAttribute('aria-pressed', on); fit.classList.toggle('inactive', on); };
    const match = () => {                                   // false: there's nothing to go by yet
      const m = inst.dev.match();
      if (!m) { host.say('no loop yet', 'put two cues a few whole beats apart, then press sync', 3200); return false; }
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
      b.addEventListener('keydown', e => {
        if (e.code === 'Enter' && !e.repeat) inst.cue(i, e.shiftKey);
        const d = { ArrowRight: 0.01, ArrowLeft: -0.01 }[e.code], gone = e.code === 'Delete' || e.code === 'Backspace';
        if (!d && !gone || !clip) return;
        e.preventDefault(); e.stopPropagation();            // Delete must not take the whole module
        if (gone) takeAway(i); else if (cues()[i] != null) { put(i, cues()[i] + d * (e.shiftKey ? 0.1 : 1)); tell(i); }
      });
      b.addEventListener('contextmenu', e => { e.preventDefault(); if (clip) takeAway(i); });
    }

    // ---------- hands on the screen ----------
    const at = e => { const r = screen.getBoundingClientRect(), k = screen.offsetWidth / r.width; return { x: (e.clientX - r.x) * k / 2, y: (e.clientY - r.y) * k / 2 }; };
    let hand = null, flag = null, top = -1;                 // flag: the cue in hand; top: the one touched last lies on top
    const X = s => Math.round(s / clip.body * 159);
    // a flag's letter sits inside the loop: right of its pole, or left of it at the loop's end
    const leftOf = i => { const x = X(cues()[i]); return x > 152 || (x > 6 && hasLoop() && cues()[i] === ends(p, cues(), clip.body).b); };
    const flags = [...el.querySelectorAll('.flags i')];
    let flown = '';
    const showFlags = () => {
      const key = [cues().join(), p.from.base, p.to.base, p.loop.value, top, flag?.i].join('|');
      if (key === flown) return;
      flown = key;
      flags.forEach((f, i) => {
        f.hidden = !clip || cues()[i] == null;
        if (f.hidden) return;
        f.style.left = `${(X(cues()[i]) + (leftOf(i) ? -6 : 0)) * 2}px`;
        f.className = [isEnd(i) && 'end', isEnd(i) && !p.loop.value && 'dim', flag?.i === i && 'held'].filter(Boolean).join(' ');
        f.style.zIndex = i === top ? 2 : 1;
      });
    };
    const flagAt = q => {
      if (!clip || q.y < FLAG - 1) return -1;
      let best = -1, d = 3.1;
      for (const i of CUES.keys()) {
        if (cues()[i] == null) continue;
        const x = X(cues()[i]), from = leftOf(i) ? x - 6 : x, off = q.y < WAVE - 1 ? Math.max(from - q.x, q.x - from - 7, 0) : Math.abs(q.x - x - 0.5), k = off - (i === top ? 0.5 : 0);
        if (k < d) { d = k; best = i; }
      }
      return best;
    };
    // in SYNC a flag settles on the beat
    const settled = (s, fine) => { const b = inst.dev?.beat; if (!b || fine) return s; const per = 60 / b.bpm, k = b.at + Math.round((s - b.at) / per) * per; return k < 0 || k > clip.body - 0.05 ? s : k; };
    const move = e => { const q = at(e), end = clip.body; inst.dev.scrub(Math.max(0, Math.min(end, hand.wave ? q.x / 160 * end : hand.from + (q.x - hand.x) / 40))); };
    const free = () => {
      if (flag) { const f = flag; flag = null; screen.classList.remove('held'); if (f.held) inst.dev?.scrub(null); if (f.moved) host.dispatchEvent(new Event('links')); }
      if (hand) { hand = null; inst.dev?.scrub(null); screen.classList.remove('held'); } };
    screen.addEventListener('pointerdown', e => {
      if (e.button || !clip) { if (!e.button) ready(); return; }
      const q = at(e), i = flagAt(q);
      if (i >= 0) {
        top = i; flag = { i, x: q.x, to: cues()[i], moved: false, held: false };
        screen.setPointerCapture(e.pointerId); screen.classList.add('held'); tell(i);
        return;
      }
      if (!ready()) return;
      hand = { x: q.x, wave: q.y >= WAVE - 1, from: inst.dev.position() };
      screen.setPointerCapture(e.pointerId); screen.classList.add('held'); move(e);
    });
    screen.addEventListener('pointermove', e => {
      if (flag && clip) {
        const q = at(e), d = q.x - flag.x;
        if (!flag.moved && Math.abs(d) < 0.6) return;
        flag.x = q.x; flag.moved = true; flag.to = Math.max(0, Math.min(clip.body - 0.05, flag.to + d / 159 * clip.body * (e.shiftKey ? 0.1 : 1)));
        put(flag.i, settled(flag.to, e.shiftKey), false); tell(flag.i);
        if (inst.on() && !p.play.value) { flag.held = true; inst.dev.scrub(cues()[flag.i]); }      // standing still: see where it lands
      } else if (hand && clip && inst.dev) move(e);
      else screen.classList.toggle('onflag', flagAt(at(e)) >= 0);
    });
    screen.addEventListener('dblclick', e => { const q = at(e); if (clip && q.y >= WAVE - 1 && flagAt(q) < 0) drop(free_(), settled(q.x / 159 * clip.body, e.shiftKey)); });
    screen.addEventListener('contextmenu', e => { e.preventDefault(); const i = flagAt(at(e)); if (i >= 0) takeAway(i); });
    let turned = 0;
    screen.addEventListener('wheel', e => {
      const i = flagAt(at(e)), d = e.deltaY || e.deltaX;
      if (i < 0 || !d) return;
      e.preventDefault(); e.stopPropagation(); top = i;
      put(i, cues()[i] + (d < 0 ? 0.01 : -0.01) * (e.shiftKey ? 0.1 : 1), false); tell(i);
      clearTimeout(turned); turned = setTimeout(() => { if (!gone) host.dispatchEvent(new Event('links')); }, 400);
    }, { passive: false });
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
        const wants = inst.opts.wants;
        pixelText(cx, wants ? 'needs its video' : 'no video', w / 2, 38, 1, c.dim, 'center'); pixelText(cx, wants ? (wants.length > 38 ? wants.slice(0, 36) + '..' : wants) : 'drop a file here or press open', w / 2, 48, 1, c.fg, 'center');
        return;
      }
      if (!inst.opts.cues || p.start.base > 0 || p.length.base < 0.999) convert();
      const span = ends(p, cues(), clip.body), pos = dev ? dev.position() : flag ? cues()[flag.i] : span.a, i = frameOf(pos);
      const knobs = { light: p.light.value, pixels: Math.round(p.pixels.value), look: p.look.value, mirror: p.mirror.value, trails: p.trails.value };
      const s = `${i} ${Object.values(knobs)}`;
      if (s !== sig || !image || knobs.trails > 0.005 || performance.now() - moved < 1500) {
        if (s !== sig) { sig = s; moved = performance.now(); }
        image = draw(clip.data, i * clip.w * clip.h * 4, clip.w, clip.h, knobs, dt);
      }
      cx.putImageData(image, (w - clip.w) >> 1, (TALL - clip.h) >> 1);
      // the sound, the loop, the cues and the playhead
      const r = dev ? dev.region() : p.loop.value ? span : { a: 0, b: clip.body }, x0 = X(r.a), x1 = Math.max(x0 + 1, X(r.b));
      for (let x = 0; x < w; x++) { const v = Math.max(1, Math.round(Math.sqrt(peaks[x]) * 4)); cx.fillStyle = x >= x0 && x <= x1 ? c.acc : '#2a3a48'; cx.fillRect(x, WAVE + 5 - v, 1, v * 2); }
      // the cues: a pole through the sound and a flag with its letter. The loop's two are blue (dim while it is off)
      for (const i of [...CUES.keys()].sort((x, y) => (x === top) - (y === top))) {
        const q = cues()[i]; if (q == null) continue;
        const x = X(q), end = isEnd(i);
        cx.fillStyle = flag?.i === i ? '#ffffff' : end ? (p.loop.value ? '#7fe6ff' : '#5b87a0') : '#ffd23f';
        cx.fillRect(x, FLAG, 1, 18);
      }
      showFlags();
      cx.fillStyle = '#ffffff'; cx.fillRect(X(pos), WAVE - 1, 1, 11);
      const pc = Math.round(pos / clip.body * 100); if (pc !== told && now - toldAt > 250) { told = pc; toldAt = now; screen.setAttribute('aria-valuenow', pc); screen.setAttribute('aria-valuetext', pos.toFixed(1) + ' seconds'); }
      // the pads: pictures when the cues change, light on the one that plays
      const key = shownId + cues().join() + p.from.base + p.to.base;
      if (key !== thumbs) { thumbs = key; pads.forEach((b, k) => { b.classList.toggle('unset', cues()[k] == null); b.lastChild.textContent = (p.from.base === k + 1 ? '[ ' : '') + CUES[k] + (p.to.base === k + 1 ? ' ]' : ''); const cv = b.firstChild, g = cv.getContext('2d'), q = cues()[k]; g.clearRect(0, 0, cv.width, cv.height); if (q != null) { const z = Math.max(cv.width / clip.w, cv.height / clip.h); g.filter = 'brightness(1.5)'; still(g, frameOf(q), (cv.width - clip.w * z) / 2, (cv.height - clip.h * z) / 2, clip.w * z, clip.h * z); } }); }
      const on = dev ? (dev.wait ?? dev.hit) : -1, k = `${on} ${dev?.wait != null}`;
      if (k !== lit) { lit = k; pads.forEach((b, j) => { b.classList.toggle('on', j === on); b.classList.toggle('waits', j === on && dev?.wait != null); }); }
    };
    let moved = 0, told = -1, toldAt = 0;
    const off = setInterval(() => { if (!clip && thumbs) { thumbs = ''; pads.forEach(b => b.firstChild.getContext('2d').clearRect(0, 0, 999, 999)); } }, 500);
    inst.unsubs.push(() => clearInterval(off));
  },
});
