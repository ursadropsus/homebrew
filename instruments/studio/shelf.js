// The module list's quick parts: the card beside it that says what a picture is, the field that finds a module, and the strip of groups.
// main.js (renderBrowser) draws the list itself and hands over the pieces each time.
// The card stands still for whatever the mouse or the keyboard is on. With neither, it stays with the module the manual asks for, so its name and picture are learned together.

// What musicians call things, where neither name nor description says it: only for the field, never shown. Say what a module really does
const ALSO = {
  drums: 'drum machine kick snare hihat hat clap tom 808 909 beatbox pump sidechain ducking percussion', house: '4x4 techno edm kick snare hat clap 909 drum machine', broken: 'broken beat breakbeat trip hop glitch drum machine kick snare idm downtempo', tinydrums: 'kick snare hat drum machine', tabla: 'percussion hand drum',
  blip: 'oscillator vco synth ambient sustained tone', melody: 'mono monosynth keyboard oscillator', poly: 'polyphonic synthesizer keyboard oscillator', bass: 'sub 303 acid synth', choir: 'voices vocal women singers vocoder chant harmony bulgarian enka ritual', disc: 'wav mp3 file import load song backing track audio cd', harmonizer: 'mic microphone vocal vocals voice vocoder harmonies harmony autotune auto-tune pitch correction choir', robot: 'dubstep neuro growl talkbox', air: 'wind white pink hiss', sprout: 'atmosphere ambient soundscape',
  puff: 'cutoff resonance lowpass vcf wah sweep', ensemble: 'flanger detune stereo width', nebula: 'hall room shimmer space ambience', delay: 'dub echo repeats', drive: 'overdrive saturation fuzz distortion clipper', eq: 'equalizer equaliser tone', comp: 'compressor limiter glue dynamics',
  zap: 'multi effects bitcrusher bit crusher ring mod modulator flanger auto-pan', pitch: 'octave harmony harmonizer transpose', freeze: 'sustain hold infinite granular', repeat: 'stutter looper glitch', cross: 'crossfade dj fader blend', wreck: 'glitch chop', swarm: 'glass break shatter crack horror tension riser scary drone granular rain', tsalal: 'silence mute gate gater stutter chop trance gate rest pause dropout', trem: 'autopan panning gate',
  lfo: 'modulation modulator oscillator automation', env: 'adsr attack decay release modulation sidechain ducking', follow: 'envelope follower sidechain ducking modulation', midikeys: 'controller keylab arturia novation akai launchkey midi faders pads knobs split sustain pedal pitch bend mod wheel aftertouch', gamepad: 'controller joystick playstation dualsense ps5 xbox haptic thumbstick motion tilt', drawpad: 'xy pad kaoss automation modulation',
  timer: 'automation automate wire clock countdown alarm delay mute solo button press trigger arrangement seconds bars oni',
  seq: 'sequencer step pattern notes', arp: 'arpeggio', chords: 'harmony progression', chance: 'random probability generative', scaler: 'quantizer quantize quantise modes church mode key blues phrygian lydian locrian dorian mixolydian aeolian ionian', marbles: 'random generative physics', ants: 'random generative', sugar: 'candy food feed cube ants slime', roll: 'debussy classical clair de lune arabesque pianola player piano score midi', loom: 'generative arpeggio pattern', phrase: 'humanize humanise legato',
  sampler: 'record sampling', tape: 'mic microphone vocal looper sampler', dub: 'mic microphone vocal', band: 'mic microphone vocal', singer: 'vocal speech synthesis text to speech tts lyrics', captive: 'vocoder vocal', polyp: 'vocal',
  orchestra: 'violin viola cello brass horn trumpet woodwind harp timpani strings', pianos: 'keyboard keys steinway', piano: 'keyboard keys', bansuri: 'wind woodwind', upright: 'double bass contrabass standup walking slap pluck jazz bluegrass country folk irish hoedown hootenanny', crowd: 'clap claps clapping hands stomp stomps foot boots beer mug mugs glass clink cheers holler yeehaw shout whoop people party bluegrass irish hoedown hootenanny percussion drums', fiddle: 'violin strings bow bowed irish celtic folk bluegrass country jig reel hoedown hootenanny', banjo: 'pluck picked strings irish folk bluegrass country roll hoedown hootenanny', pipes: 'bagpipe pipe pipes highland scottish scotland irish ireland uilleann gaida bulgarian balkan bulgaria reed wind woodwind chanter drone celtic folk jig reel march harmony duet', khuur: 'morin khuur violin cello strings bow bowed mongolian mongolia tuva erhu igil', strike: 'percussion physical modelling modeling mallet', space: 'theremin ambient', combine: 'mixer sum merge', split: 'mult multiple send', world: 'game walk canyon 3d explore visualizer visualiser spectrogram landscape', tapper: 'bpm tap tempo',
};

// tell(type) → { type, name, maker, tint, blurb, foot } (foot = html: price and place, or "click to add")
export function createShelf({ tell, picture }) {
  let box, list, card, find, query = '', on = null, aimed = null;

  function show(tile, small) {
    on = tile;
    const t = tell(tile.dataset.type), r = tile.getBoundingClientRect(), b = box.getBoundingClientRect();
    const html = `<span class="p"><img src="${picture(t.type, 'thumb')}" alt=""></span><b>${t.name}</b>${small ? '' : `<small>${t.maker}</small><p>${t.blurb}</p>${t.after ? `<p class="after">${t.after}</p>` : ''}`}<span class="foot">${t.foot}</span>`;
    if (card.dataset.html !== html) { card.dataset.html = html; card.innerHTML = html; }
    card.classList.toggle('small', !!small);
    card.style.setProperty('--tint', t.tint); card.hidden = false;
    const top = Math.max(b.top + 6, Math.min(innerHeight - card.offsetHeight - 8, r.top + r.height / 2 - card.offsetHeight / 2));
    card.style.left = b.right + 6 + 'px'; card.style.top = top + 'px';
    card.style.setProperty('--at', r.top + r.height / 2 - top + 'px');
  }
  // nobody points at anything: the card goes, or back to what the manual asks for (as long as that is in sight)
  function rest() {
    on = null;
    const r = aimed?.isConnected && !aimed.hidden && aimed.getBoundingClientRect(), l = list?.getBoundingClientRect();
    if (r && r.height && r.top > l.top - 20 && r.bottom < l.bottom + 20) show(aimed, true); else if (card) card.hidden = true;
  }
  // only what fits the words stays, in its place and order; a group without any goes
  function sift() {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let hits = 0;
    for (const g of list.querySelectorAll('.group')) {
      let n = 0;
      for (const it of g.querySelectorAll('.item')) {
        const t = tell(it.dataset.type), text = `${t.name} ${t.maker} ${t.blurb} ${ALSO[t.type] ?? ''}`.toLowerCase();
        it.hidden = !words.every(w => text.includes(w));
        if (!it.hidden) n++;
      }
      g.hidden = !n; hits += n;
    }
    box.classList.toggle('sifting', !!words.length);
    list.querySelector('.nothing').hidden = !!hits || !words.length;
    // the best of them, which Enter adds: a name that starts with the words, then a name with them, then what musicians call it, then whoever mentions them soonest
    const fit = it => { const t = tell(it.dataset.type), n = t.name.toLowerCase().indexOf(words[0]); return n === 0 ? 0 : n > 0 ? 1 : ALSO[t.type]?.includes(words[0]) ? 1.5 : 2 + (t.blurb.toLowerCase().indexOf(words[0]) + 1 || 999); };
    const all = words.length ? [...list.querySelectorAll('.item:not([hidden])')].map(it => [fit(it), it]).sort((a, b) => a[0] - b[0]) : [];
    list.querySelector('.item.best')?.classList.remove('best');
    all[0]?.[1].classList.add('best');
    return all[0]?.[1] ?? null;
  }
  const clear = () => { query = ''; if (find) find.value = ''; if (list) sift(); };

  return {
    rest,
    // the pieces of a list just drawn
    take(el) {
      const typing = !!find && document.activeElement === find;
      box = el; list = el.querySelector('.shelflist'); card = el.querySelector('.modulecard'); find = el.querySelector('.find');
      find.value = query; on = null; aimed = null;
      for (const type of ['pointerover', 'focusin']) list.addEventListener(type, e => {
        const it = e.target.closest('.item');
        if (it) show(it); else if (!e.target.closest('.tiles')) rest();      // the gaps between pictures don't count
      });
      list.addEventListener('pointerleave', rest); list.addEventListener('focusout', rest);
      list.addEventListener('scroll', () => { if (!on || on === aimed) rest(); }, { passive: true });
      find.addEventListener('input', () => { query = find.value; list.scrollTop = 0; const first = sift(); if (first) show(first); else rest(); });
      find.addEventListener('blur', rest);
      find.addEventListener('keydown', e => {      // typing here plays no notes and undoes no knobs
        e.stopPropagation();
        if (e.code === 'Escape') { clear(); find.blur(); }
        if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); const it = sift(); if (it) { clear(); find.blur(); it.click(); } }
      });
      sift();
      if (typing) find.focus();
    },
    // the tile the manual points at (null = none): brought into sight, and its card opens by itself
    aim(tile) {
      aimed = tile;
      if (tile?.hidden || tile?.closest('.group')?.hidden) clear();
      if (tile) {
        const r = tile.getBoundingClientRect(), l = list.getBoundingClientRect();
        if (r.height && (r.top < l.top + 10 || r.bottom > l.bottom - 10)) list.scrollTop += r.top - l.top - l.height / 3;
      }
      if (!on || !on.isConnected || card?.classList.contains('small')) rest();      // small = it opened by itself, for the step before
    },
    // prices and minutes changed while the card is open
    again() { if (on?.isConnected && !card.hidden) show(on, on === aimed && card.classList.contains('small')); },
  };
}
