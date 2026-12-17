# Working notes for Claude

## Project
Browser synth playground (Web Audio). Drone/ambient instruments, hardware-style UI.
See `ROADMAP.md` for direction; keep it updated when plans change.

Target: desktop browser, mouse + keyboard only (no touch, no MIDI). Look: Teenage
Engineering aesthetic with Reason-style tactile embodiment.

## Running
- Dev server: `.venv\Scripts\python tools\serve.py` → http://127.0.0.1:8420/
  (also the `homebrew` entry in `.claude/launch.json` for the browser pane).
- `.venv` is project-local, stdlib only. Never install into or use the user's other
  conda envs/venvs. Recreate with `C:\Users\ursad\miniconda3\python.exe -m venv .venv`.

## Layout
- `kit/` shared building blocks: `params.js` (parameter registry), `knob.js`,
  `display.js`, `kit.css` (design tokens + panel styling), `kit.js` (mount + fit),
  `ribbon.js` (mouse-played strip), `screen.js` (small OLED canvas for module visuals),
  `history.js` (undo/redo + settle callback used for autosave), `pixel.js` (3×5 font, sprites),
  `recorder.js` (WAV capture),
  `worklets/` (AudioWorklet processors: pitch shifter, recorder).
- `instruments/<name>/` real instruments: `params.js` (declarations), `engine.js`
  (audio, no DOM), `main.js` (wiring: keyboard, memory), `index.html` (panel).
  DB-4 libraries, each = a class + one entry in an export map (with a measured level trim):
  `textures.js` (layer textures), `leads.js` (lead patches), `fx.js` (master FX).
  New entries go at the END of a map: params store the option index, so inserting
  mid-list would change what users' saved slots load.
  `visuals.js` draws the module screens (read-only: params + engine analyser taps).
  `toys.js` draws the 8-bit screens; `sprites.js` holds pixel art. Device look comes from
  `data-theme` (plate colour) + `data-model`/`data-icon` (sticker) on each section.
  Macros (`MACROS` in params.js) move targets relatively and ignore 'restore'/'reset' sources.
  Look: 'Japanese boutique instrument from 2045': serious hardware, kawaii details, LED screens.
  Each theme sets --plate and --glow; `body.powered` turns the light on. `<hb-screen px>` paints
  into an LED cell grid (keep paint cheap: all screens ~3 ms/frame total).
  `window.db4` exposes engine + params for console debugging.
- `lab/` test benches for kit components.
- `prototypes/` frozen sketches.

## Workflow
- Local git only, branch `main`, no remote. Commit each completed, verified change
  with a clear message; small commits over big ones.
- Prototypes in `prototypes/` are frozen: copy forward instead of editing, so old
  versions stay playable for A/B listening.
- Verify changes in the built-in browser before committing: page loads, no console
  errors, controls respond. Audio itself can't be heard by Claude, so say what the
  user should listen for.

## Code conventions
- Plain HTML/CSS/JS, no framework, no build step unless we decide otherwise.
- All parameter changes go through `setTargetAtTime`/ramps, never hard jumps (clicks).
- Keep the audio engine separate from UI code; the UI reads/writes parameters,
  it doesn't own audio nodes.
- Every parameter is declared once in the registry; UI and engine subscribe to it.
- Never rename or remove a param id: users' memory slots store values by id. New params
  get their defaults when an older slot loads.
- Respect `prefers-reduced-motion`; controls must work with mouse and keyboard.
- No external requests (fonts, CDNs): everything works offline.
- Feedback loops (shimmer) need a DelayNode in the cycle and a soft clipper; after
  touching one, check stability by maxing its params and watching analyser RMS for ~20 s.
- Line endings: LF (see `.gitattributes`).
