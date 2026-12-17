# Homebrew

Tinkering with browser synths: drone machines in the spirit of the Elta Solar 42 and
Teenage Engineering gear, with the tactile, hardware-like UI that Propellerhead Reason does so well.

Everything runs in the browser on the Web Audio API. No accounts, no build step (for now).

## Running

Open any `.html` file directly in a browser. Once the code is split into ES modules
or uses AudioWorklets, those need to be served over http (browsers block them on `file://`);
we'll add a one-command local server when we get there.

## Layout

- `prototypes/` frozen sketches, kept for reference and comparison by ear
  - `drone-box-v0.html` the first single-file demo
- `ROADMAP.md` design direction and phased feature plan
- `CLAUDE.md` working conventions for Claude sessions
