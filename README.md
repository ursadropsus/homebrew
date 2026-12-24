# Homebrew

Tinkering with browser synths: drone machines in the spirit of the Elta Solar 42 and
Teenage Engineering gear, with the tactile, hardware-like UI that Propellerhead Reason does so well.

**Play it: https://ursadropsus.github.io/homebrew/** (desktop browser, mouse and keyboard)

Everything runs in the browser on the Web Audio API. No accounts, no build step (for now).

## Running

ES modules and AudioWorklets need http (browsers block them on `file://`), so run the
local server from the project folder:

```powershell
.venv\Scripts\python tools\serve.py
```

then open http://127.0.0.1:8420/. The server uses only Python's standard library and a
venv inside this folder. First time only, create it with:

```powershell
python -m venv .venv
```

## Making music with an AI

You can write songs here together with an AI: it plays along, carries a song on, or answers with one of its own.
[Making music together](docs/making-music-together.md) says how, for both of you.

## Layout

- `instruments/studio/` the studio: a rack you fill with devices, cable up and mix
- `instruments/drone-box/` DB-4, the drone box rebuilt on the kit
- `kit/` shared controls (knob, display), parameter registry, panel styling
- `lab/` test benches, e.g. `lab/knobs.html`
- `tools/serve.py` local dev server
- `prototypes/` frozen sketches, kept for reference and comparison by ear
  - `drone-box-v0.html` the first single-file demo
- `ROADMAP.md` design direction and phased feature plan
- `CLAUDE.md` working conventions for Claude sessions

## License

[0BSD](LICENSE): do whatever you like with the code, pictures and sounds, no credit needed.
The exceptions: three.js in `kit/three/`, which is MIT and keeps its own license file, and the video clips
in `instruments/studio/demos/`, which are the author's own work and not free to reuse (all rights reserved), and the Urdu font there (SIL Open Font License).
The orchestra recordings in `devices/recordings/` come from VSCO 2 Community Edition by Versilian Studios, which is public domain (CC0).
The old voices in `devices/tapes/` belong to others: most are public domain in the US, one is CC BY 4.0 (First Sounds). Its [README](devices/tapes/README.md) says what holds for each.
