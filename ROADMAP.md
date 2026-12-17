# Roadmap (draft, open for debate)

## What we're making
A drone/ambient instrument that *feels* like hardware: you reach for a knob, it
responds with weight and precision, the panel tells you what's going on at a glance.
The first prototype already sounds good; what's missing is the feel and the depth.

## Decisions (2026-12-17)
- **Platform:** desktop browser, mouse and keyboard. No touch, no MIDI hardware
  (the user has none), so on-screen controls must carry all the tactility.
- **Look:** Teenage Engineering aesthetic (flat aluminium grey, bold coloured knob
  caps, small precise labels, black display) with Reason-style embodiment
  (depth, shadows, pressed states, consistent knob physics, live readouts).
- **Tooling:** no build step; ES modules served by `tools/serve.py` from a
  project-local `.venv` (stdlib only), so nothing touches other Python envs.

## Design principles: what makes Reason feel tactile
1. **Knobs, not web sliders.** Vertical drag with a consistent travel distance,
   Shift for fine control, double-click to reset to default, mouse wheel, arrow keys.
   A value readout appears while you turn, and the knob has an arc showing its range.
2. **Everything has a home on the panel.** Fixed layout, silkscreened labels, grouped
   sections with boxed outlines, like a real faceplate. No scrolling page of controls.
3. **Feedback everywhere.** LEDs that pulse with the LFO, meters, the scope, a display
   that shows the last-touched parameter's name and value.
4. **Hardware materials.** Painted metal, screws, subtle shadows and highlights.
   Decide: photoreal (Reason) vs. flat-graphic (Teenage Engineering). They can mix:
   TE-style flat colour with Reason-style depth on the controls.
5. **Smooth everything.** Every parameter change ramps; nothing clicks or zips.
6. ~~Physical control via Web MIDI.~~ Out of scope for now (no hardware).
   Instead: precise mouse physics, wheel, keyboard, and a computer-keyboard "piano".

## Architecture decisions to make early
- **Parameter registry.** Each parameter is declared once: id, label, range, curve
  (linear/log), default, unit, formatter. Knobs, presets, randomize, MIDI learn and
  automation all read from it. The prototype half-does this (`GL` array); make it
  the backbone.
- **Engine / UI split.** Audio engine module knows nothing about the DOM.
- **AudioWorklet DSP** for the things native nodes do poorly: anti-aliased
  "analog" oscillators, a ladder filter with drive, gentle saturation. This is where
  the sound gets noticeably warmer.
- **Files and serving.** Move from one HTML file to ES modules + a tiny local
  server (Python's `http.server` or similar). No framework, no bundler until it hurts.

## Phases

### 0. Foundation
- [x] Git repo, prototype archived
- [x] Local dev server (project-local venv)
- [x] Parameter registry (`kit/params.js`)
- [x] Split the Drone box into modules (engine, params, ui) — `instruments/drone-box/`

### 1. Tactile control kit
- [x] Knob component (drag, fine, reset, wheel, keyboard, readout) — `lab/knobs.html`
- [x] Display (last-touched parameter + scope)
- [x] Push key with LED, toggle binding, stepped knobs, ribbon (`kit/ribbon.js`)
- [x] Faceplate styling: a dark rack case of themed devices (own plate colour, model
  sticker with pixel icon, screws); look = cute-robot 8-bit toy, physical hardware
- [x] 8-bit screens (`kit/pixel.js`, `<hb-screen px>`): FX, texture and lead animations,
  robot mascot on the main display (mouth = scope)
- [x] Macro device: four big relative knobs (bloom, shine, wobble, fuzz) steering groups
- [x] Light pass: LED dot-matrix screens everywhere, glow when powered (device borders,
  LED knob rings, LCD readouts, boot flicker), voice cards with a creature + LED ladder
  reacting to their own amplitude, JP labels / serials / vents / warning stripes
- [x] Physical pass: integrated full-width LED windows (bezel, lip, glass glare, vignette),
  LED types per family (round / VFD mesh / CRT scanlines / square) with tinted backing,
  surface materials (powder coat, brushed, crinkle, gloss, ribbed cartridge), chunky plate
  bevels, knurled knobs on machined skirts, studio light, glow that pulses with each module
- [ ] Ideas for later look passes: patch cables draped between modules (or a flip-around
  back panel), analogue VU needles on PIP-OUT, a vinyl mascot figurine sitting on the rack,
  per-family knob caps (chicken-head on FX, rubber on voices), tiny UI click sounds on knob
  detents and key presses, a pixel 'boot sequence' on power-on, WebGL bloom for real glow
- [x] Module screens (`kit/screen.js`): chord ruler with ratios, filter curve over the live
  spectrum with breath band, space tail (reverb/echo/shimmer), stereo meter, layer activity
- [x] Hover any control to read it on the display; colour-coded section tags; `?` help card
- [x] Rebuild Drone box on the kit as a fixed-size panel that scales to the window (DB-4)

### 2. Sound depth
- [ ] Worklet oscillators (polyBLEP saw/square, sub-osc, PWM)
- [ ] Per-voice filter + ladder filter option with drive
- [x] Lush pass: long rendered-impulse reverb with decay control and crossfade, shimmer
      (octave-up AudioWorklet shifter in the reverb loop), ensemble chorus, air noise layer,
      tilt EQ, filter modes (LP/BP/HP), Surprise moods (dark/warm/bright/space)
- [x] Texture layers: three slots loading generative textures (glass, stars, choir, bowl,
      overtones, waves, radio, crackle, data), each with level/motion/tone, kept in key
      by the drone's home note and the lead scale (`instruments/drone-box/textures.js`)
- [x] Lead sound library: classic, theremin, flute, strings, vox, synth, glass, kalimba,
      whale, with a per-patch colour macro; [ ] cycles (`leads.js`)
- [x] Global FX: two master-chain slots (phaser, flanger, tape, resonator, ring, crush,
      orbit) with mix/motion/tone; keys 8-9 (`fx.js`, `kit/worklets/crusher.js`)
- [ ] More textures (ideas: whale song, rain on glass, pulsar ticks, distant engine hum,
      formant 'radio voice', field-recording style birds), maybe per-layer filter/send
- [ ] Algorithmic/FDN reverb with modulated tail; tape-style delay with wobble
- [ ] Soft saturation on the master

### 3. Playability
- [x] Computer keyboard playing for the lead voice (scale-mapped rows or piano layout)
- [x] Ribbon: scale zones or free slide, vibrato from vertical position, glide, hold
- [ ] Simple step sequencer / arpeggiator for the lead

### 4. A rack of devices (the Reason idea)
- [ ] Devices as self-contained modules sharing the control kit
- [ ] Flip to the back panel and patch cables between devices
- [ ] Modulation sources (LFOs, random/sample-and-hold, envelope follower) patchable anywhere

### 5. Keeping the results
- [x] Record to WAV (24-bit stereo, `kit/recorder.js`)
- [x] Memory slots (store + slot, localStorage)
- [x] Undo/redo of any change (`kit/history.js`), autosave of the current sound, init
- [ ] Preset files: export/import JSON, factory preset bank
- [ ] Installable/offline (PWA)

## Next up (agreed 2026-12-17)
1. Modulation: shared slow movers (sine/tri/smooth random/ramp, down to minutes per
   cycle); hold a mover key + drag any knob to set its sweep; knob rings show range and
   a live moving dot. Needs base vs modulated value in the param registry. Replaces the
   hard-wired breath LFO.
2. Voice editor: select a voice, a shared edit section shows deep params (wave morph,
   harmonics/brightness, detune, octave/sub, swell time, per-voice filter, drive).

## Open questions
- One deep instrument first, or start the rack idea early?
