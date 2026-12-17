# Working notes for Claude

## Project
Browser synth playground (Web Audio). Drone/ambient instruments, hardware-style UI.
See `ROADMAP.md` for direction; keep it updated when plans change.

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
- Respect `prefers-reduced-motion`; controls must work with mouse, touch and keyboard.
- Line endings: LF (see `.gitattributes`).
