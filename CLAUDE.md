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
  `ribbon.js` (mouse-played strip).
- `instruments/<name>/` real instruments: `params.js` (declarations), `engine.js`
  (audio, no DOM), `main.js` (wiring: keyboard, memory), `index.html` (panel).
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
- Respect `prefers-reduced-motion`; controls must work with mouse and keyboard.
- No external requests (fonts, CDNs): everything works offline.
- Line endings: LF (see `.gitattributes`).
