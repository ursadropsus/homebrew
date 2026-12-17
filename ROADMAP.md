# Roadmap (draft, open for debate)

## What we're making
A drone/ambient instrument that *feels* like hardware: you reach for a knob, it
responds with weight and precision, the panel tells you what's going on at a glance.
The first prototype already sounds good; what's missing is the feel and the depth.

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
6. **Physical control.** Web MIDI so a real controller can drive it (MIDI learn).
   This is the single biggest jump in tactility per line of code.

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
- [ ] Split into modules (engine, params, ui), local dev server
- [ ] Parameter registry

### 1. Tactile control kit
- [ ] Knob component (drag, fine, reset, wheel, keyboard, touch, readout)
- [ ] Toggle switch, LED, push button, segment/LCD display
- [ ] Faceplate styling: sections, labels, screws, materials
- [ ] Rebuild Drone box on the kit as a fixed-size panel that scales to the window

### 2. Sound depth
- [ ] Worklet oscillators (polyBLEP saw/square, sub-osc, PWM)
- [ ] Per-voice filter + ladder filter option with drive
- [ ] Better reverb (algorithmic/FDN, shimmer option), tape-style delay with wobble
- [ ] Chorus/ensemble, soft saturation on the master
- [ ] Noise source (wind/hiss layers)

### 3. Playability
- [ ] Web MIDI input + MIDI learn on every knob
- [ ] Computer keyboard playing for the lead voice
- [ ] Touch strip upgrades: glide amount, vibrato from vertical movement, latch
- [ ] Simple step sequencer / arpeggiator for the lead

### 4. A rack of devices (the Reason idea)
- [ ] Devices as self-contained modules sharing the control kit
- [ ] Flip to the back panel and patch cables between devices
- [ ] Modulation sources (LFOs, random/sample-and-hold, envelope follower) patchable anywhere

### 5. Keeping the results
- [ ] Record to WAV
- [ ] Preset files: export/import JSON, factory preset bank
- [ ] Installable/offline (PWA)

## Open questions
- Main target: desktop with mouse, tablet/touch, or both equally?
- Visual direction: Reason-photoreal, TE-flat, or a blend?
- Do you own a MIDI controller? (Changes how early phase 3 is worth doing.)
- One deep instrument first, or start the rack idea early?
