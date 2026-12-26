# Working notes for Claude

## Project
Browser synth playground (Web Audio). Drone/ambient instruments, hardware-style UI.
See `ROADMAP.md` for direction; keep it updated when plans change. The next big step (module redesign,
3D, video layer) is written up in `docs/next-chapter.md`. Creatures (the economy) are proposed in `docs/creatures.md`, the career and its shops in `docs/career.md`.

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
  `grid.js` (step buttons for patterns), `history.js` (undo/redo + settle callback used for autosave), `pixel.js` (3×5 font, sprites),
  `recorder.js` (WAV capture), `device.js` (Device base, `declare` params under a prefix,
  `Graph` of cables with click-free fades and normalled inputs, rack save format v2),
  `worklets/` (AudioWorklet processors: pitch shifter, recorder).
- `devices/` reusable audio devices (no DOM), mostly one class per file. Panels show plain names; code
  and saves keep the original type names: blip = DRONE (+ VoiceShape), puff = FILTER, air = NOISE,
  ensemble = CHORUS, nebula = REVERB, pipout = OUTPUT, melody = LEAD, sprout = TEXTURE, zap = MULTI-FX, house = GROOVE MAKER, drawpad = DRAWPAD.
  Newer: lfo, env (ENVELOPE), arp (ARPEGGIATOR), poly (POLY SYNTH), pitch (PITCH SHIFTER), follow (VOLUME FOLLOWER), freeze, repeat (BEAT REPEAT), cross (CROSSFADER, `crossfader.js`), sampler, singer, chords (CHORDS, `chordkeys.js`), chance (CHANCE), phrase (PHRASING), guitar (ACOUSTIC GUITAR), pianos (PIANO; FELT PIANO is `piano`), trem (TREMOLO, `tremolo.js`), drums, seq (SEQUENCER, plays a lead or sampler), and delay / drive / eq / comp in `effects.js`.
  Naming rule: say what it does (no cute or cryptic names); every knob gets a line in `help.js`.
  A device has `static params(opts)` (LOCAL ids), builds its nodes in the constructor,
  exposes `ins`/`outs` ports (audio · cv · note) and re-applies via `watch()`.
  Params are declared at page load; audio nodes only exist after the first start.
  Libraries, each = a class + one entry in an export map (with a measured level trim):
  `textures.js` (layer textures), `leads.js` (lead patches), `fx.js` (effects).
  Params have `base` (where the knob is set) and `value` (base + movement from LFO cables). Devices read `value`;
  anything that saves or shows the setting reads `base`. Movement reaches `p.on` with source 'mod'; params that are
  costly to change get `mod: false`. Stepped params can't be modulated unless they say `mod: true` (they jump between steps).
  New entries go at the END of a map: params store the option index, so inserting
  mid-list would change what users' saved slots load.
- `instruments/<name>/` real instruments: `params.js` (the RACK of devices + CABLES, macros),
  `engine.js` (hosts the devices: context, running, key services), `main.js` (wiring:
  keyboard, memory), `index.html` (panel). DB-4 uses bare/legacy prefixes (`cutoff`,
  `v1.pitch`, `lead.*`) so ids never changed. Saves are v2 rack docs (`saveDoc`); old flat
  slots convert on load (backup kept in `homebrew.dronebox.slots.v1-backup`).
  `visuals.js` draws the module screens (read-only: params + engine analyser taps).
  `toys.js` draws the 8-bit screens; `sprites.js` holds pixel art. Device look comes from
  `data-theme` (plate colour) + `data-model`/`data-icon` (sticker) on each section.
  Macros (`MACROS` in params.js) move targets relatively and ignore 'restore'/'reset' sources.
  Look: 'Japanese boutique instrument from 2045': serious hardware, kawaii details, LED screens.
  Each theme sets --plate and --glow; `body.powered` turns the light on. `<hb-screen px>` paints
  into an LED cell grid (keep paint cheap: all screens ~3 ms/frame total).
  `window.db4` exposes engine + params for console debugging.
- `instruments/studio/` the modular rack: `studio.js` (host: instances, channels, space bus, master;
  cables derived from the layout by diffing), `main.js` (page: placement, drag, mixer, keys,
  autosave in `homebrew.studio.current`). Device panels come from `devices/faces.js` (size in
  30 px cells per family + markup + screen wiring); screens from `devices/painters.js`, looks from
  `devices/devices.css`, nameplates from `devices/dress.js`. Removing a device unplugs it (cables
  fade), disposes it after the fade and `undefine`s its params. The host is also the clock: it calls
  `step(s, t, dur)` on devices per 16th note, ~150 ms ahead; schedule sound at exactly `t`. Phenomena (`phenomena.js`) are pure
  checks over a rack snapshot; found ones persist in `homebrew.discoveries`. Never score taste.
  Lessons (`lessons.js`): data only; each step has text, an aim for the beacon and live `checks(c)`. Quote knob labels
  exactly as the panel shows them. Never add to `GOALS`: it would re-lock finished players.
  Both are shown in the MANUAL (`book.js` + `book.css`): a book on the desk over the rack. `renderQuest` (main.js) writes the right page; the left page
  is the ink drawing of what the step's `aim` points at (`devices/bodies/<type>/sketch.webp`, the part circled from its `layout.json`). B or its tab puts it away (shut, its spine lies on the shelf above the scene plate); open, it can be dragged by its cover or paper (kept in `homebrew.studio.book`) and still steps aside on the next page.
  Earlier steps can be leafed back to. Type: Bainsley and ZF2334 in `instruments/studio/fonts` (licences beside them); no Inter, Roboto, Space Grotesk or system fonts.
  MODES (`modes.js`, picked on the opening screen `start.js`, which loads `main.js` only then): TUTORIAL, CAREER, SANDBOX. Each keeps its own rack,
  progress, finds, wallet and scene: store those with `modeKey()` (TUTORIAL has the old keys); anything shared (look, shelf, clicks) with `storeKey()`.
  A new kept key goes in `KEPT`, so start over clears it. `?mode=…` skips the opening screen. A career owns `progress.owned` (`docs/career.md`); prices, shops and gifts are `career.js`; SHOP (`shop.js`) shows a place's goods on stands rendered into its scene (`make.py -- --only shop` → `shop.webp` + `shop.json`, `shop()` in `scenes/blend.py`), signs laid out with the scene's camera. Buying plays out in `pay()` there; journeys (LIGHT) are `travel.js`; a place's first visit gives one module up to `WELCOME` points free (`freeHere`, `progress.welcomed`).
  Hear it play first (`#listen` in `start.js`): goes into the mode played last (a new visitor: SANDBOX) and leaves a demo's title in `body.dataset.demo`, which `main.js` starts as soon as it's there.
  A new SANDBOX starts with `starter.js`, the user's own rack (two ANT FARMS playing two ACOUSTIC GUITARS; their save code, 2026-12-25), the same as if the code had been pasted: it's the player's, nothing ends. It must not trigger a find by itself. TUTORIAL and CAREER start with their one DRONE: leave that (the user, 2026-12-25: part of the career's arc). CLEAR RACK stays empty.
  PHONES (`phone.js`, `phone.css`): a touch device without a mouse first gets a page saying this needs a computer, with the link to send on; nothing large is fetched before OPEN IT HERE ANYWAY. The pointer decides, never the width.
  NARROW WINDOWS (`fit.js`): the rack is 1080 px wide and is shrunk by CSS `zoom` (`fit.k`, `--fit`) until all of it is in sight; under 1700 px the module list starts folded, unless the player has opened or folded it (`listing.chosen`); the manual opens it when a step points into it.
  Sizes from `getBoundingClientRect` are what is seen, `offset…`, `client…` and `scrollTop` are the rack's own px: whatever mixes the two needs `fit.k`. Never a `transform` for this: it would cut the light (`cast`) off from what it lights.
  THE ARRIVAL (`arrive.js`): the place fades up, modules are set down one by one, cables fall in (`cables.arrive`); a click, key or the wheel ends it at once (`finish()`). `again()` = only the modules, when a demo or code replaces the rack.
  `wake()` on START: `--wake` per module = when the current gets there (screens, rings, a flare in the front light, a spark in each cable). Body classes `arriving`, `dark`, `landing`, `waking`; looks in studio.css. Reduced motion: none of it.
  `warm.js` brings the studio in behind the opening screen. A new file that looks up the mode as it loads belongs in its `FETCHED` (only fetched), never in or under `RUN`.
  A new career begins with the will (`will.js`, `will.css`): a letter over the ink drawing of a workshop (`will/make.py`, Blender → `workshop.webp` + `workshop.json`); its blanks
  pick an heirloom (`HEIRLOOMS`), a knack (`KNACKS`, read with `knackOf`: a till `boost` or free journeys) and the first place. Kept in `progress.origin`.
  Pacing (`progress.js`): goals + unlocks derived from discoveries; steps in `homebrew.studio.progress` (`sandbox` is set from the mode). Device boxes grow to fit their measured content (`fitted` in main.js).
  Player keys go through `host.press/lift(inst, id, hz)`, never straight to `dev.noteOn`, so an ARPEGGIATOR can take them. With a player selected the keys go to what it plays, and a selected ARPEGGIATOR comes before others on the same instrument (`leadTarget` in main.js, `first`).
  Sources report notes and hits with `host.noted?.()` / `host.struck?.()` (optional: DB-4 has neither); envelopes listen.
  Bases to extend: `Player` (sequencer.js: timed notes on a target), `Mover` (lfo.js: value + four cable outputs)
  and `Voices` (voices.js: several notes at once, chords, hold).
  Audio routing: `studio.wires` = [from device, to effect or row]. Change it with `plug/unplug/toBus/remove`; `changed()`
  then runs `tidy()` (a row for every loose end, no empty rows) and rewires only what differs. Bus effects are plain lists.
  A CROSSFADER has two inputs (`hasTwo`): a wire into the second is `[from, to, 'b']`. Code that rebuilds wires must carry that third part along.
  Docs without `wires` are the older format (`modern()` converts them).
  Undo (`kit/history.js`) covers the whole rack doc; `studio.apply(doc)` changes only what differs. Fire `change` or
  `links` after structural edits so they're recorded. Several `changed()` in one action: wrap in `batch()`.
  Cables (`cables.js`) draws and handles audio, note and knob cables; a Mover's `opts.links[slot]` = param id; the host adds them up in `modulate()` (50×/s).
  How they look is `cords.js`: one WebGL canvas over the page for all of them (tube, shadow, light, ends), drawn only when something on it changed, a stencil keeps shadows on the modules, `backdrop.lamp` lights them.
  Weight = the two middle points of a cable on springs round `bend()`; a cable that was in the hand hands its movement on (`move`), one let go of falls, scrolling never makes them swing. In the pull-back it's `pullback.js` that has them drawn (`follow`).
  The older SVG drawing stays as what there is without WebGL; shift+C (or `studio.cables.style(false)`) shows it, to compare. Both get the same list from `turn()`.
  Light on the cables (`light()` there, `carry()` for WebGL): every note a `Player` sends (`host.sent`) is a spark that lands at the instrument exactly when it's heard (`studio.heardAt`),
  a drum hit (`struck` event) leaves the OUT as it's heard, audio cables glow with `studio.level(id)` (an analyser tap on the OUT), knob cables carry a bead at the Mover's value.
  Juice only ever adds motion: never freeze or hold frames (no hit-stop), it would look like the sound stutters.
  A cable in hand lights up what it fits (`canplug`, colour `--held`) and a tag at its end says what letting go does; `target()` decides both.
  A knob cable dropped anywhere on a panel takes the nearest knob that fits. VOLUME FOLLOWER's IN sets LISTENS TO (a mixer channel);
  `opts.hears` = [source, row] keeps it on that sound when it's re-plugged (`studio.hear`, `keepHearing`).
  SAVE CODE (`code.js`): the rack doc minus everything at its default, deflated, as text. So never change a param's default, and a new key
  in a device's `opts` that isn't a number or boolean must be added to `OPTS` there, or codes drop it. Codes come from strangers: `rebuild()` checks all of it.
  SAVE / LOAD (`project.js`): the same rack as a file with its recordings and clips (`.homebrew`; ctrl+S, or dropped on the page). It goes through `slim()` and `rebuild()` of `code.js`, so what is said above counts for files too;
  a recording with a new kind of field needs it in `checked()`, or files drop it. REC (top bar) = the mix as a WAV, all in memory, 20 minutes at most.
  DEMOS (`demo.js` = the list and what conducts them, one file each in `demos/`): a rack plus a score that plays itself, picked from the list under the DEMOS key. New ones go in `DEMOS`; one written around a film goes in `FILMS` (grouped last, marked with a green V).
  Undead Orchestra, Flower, Flicker, Samiya and Astra are written around clips (`demos/undead.mp4`, `demos/flower.mp4`, `demos/flicker.mp4`, `demos/samiya.mp4`, `demos/astra.mp4`), the project author's own work and not under 0BSD (`demos/README.md`). `demos/clip.js` reads the clip into memory
  and hands it to the VIDEO; `roll`, `halt` and `cuts` in a score start, stop and cut a VIDEO exactly on the beat. `notes` play an instrument directly, for long notes (a SEQUENCER starts them again on every step).
  Flower's film has no tempo: its chords are written down by the moment (`CHART`) and a VOLUME FOLLOWER on it moves the conductor. Flicker's beat was straightened to 122 BPM before it went in, so `cuts` can call a word on any 16th.
  `beam` in a demo = the projector (`projector.js`): its VIDEO's film large over the rack, the lyrics (Urdu, our letters, meaning; timed on the film's own clock, so they follow every jump)
  and effects by bar (`fx`: film, red, dust, bolt, strings, snake, fire, embers, stars, rings, thread; `whale` = the bars it swims across). `lines` can be left out. One canvas in ~3 px dots; only a picture. The Urdu font is in `demos/fonts` (OFL). See `demos/samiya.js`. Another clip only goes in if the author says it's theirs.
  CAMPFIRE CINEMA (`cinema.js`): `camera` in a demo = its film on a sheet in the place, and a cut list (Flower is the first). `shots` = [{ at: bar, see: 'place' | 'film' | 'rack' | a module's id | one of its knobs | [from, to], z, glide }].
  The camera is the pull-back's machine (`pull.direct(fn)` → { t, lens, scroll }); the lens is applied to rack, cables and scene alike (`backdrop.lens`). `scenes/film.js` runs in the worker: the film as a texture (with the flash limit: keep it on), the sheet, the beam (`SCREEN`, shared shader code)
  and its colours, a second lamp in `light.js` (`film`, `filmL`, `filmR`). A scene can show a film if its look has `film = true` and its stand a `screen`; only CAMPFIRE does. While it's filmed (`filmed` in the room message) `cast` is see-through where no module is, so the light can stay on a rack that is moved and scaled; `pull.span` / `shift` say where its bays are.
  The sharp picture is the mp4 playing along silently, the VIDEO's small ones step in after jumps and backwards. Such a demo waits up to 30 s for its film. esc gives the page back, HIDE ALL returns to the camera.
  On anybody's own rack (HIDE ALL without such a demo) the same camera goes by itself: `wander` in `cinema.js`, class `roaming`. It opens on the whole place, then cuts on bars to who can be heard, who just came in,
  along a cable or to a knob an LFO turns, never the same one twice running, and back out; with few notes and hits it glides. Stopped, or with the remote's camera key off (`homebrew.studio.camera`), it stands still. Reduced motion: the plain pull-back.
  FAR AWAY EVERYTHING IS IN SIGHT, so nothing rests: any change in a module, and any movement of the rack, makes the browser sort all its layers again (10 ms and more with 40 modules). So whatever moves on a module uses `raf` / `caf` from `kit/frames.js`, never the
  browser's own `requestAnimationFrame`: all of it lands in the same frames, 30 times a second while the rack is tiny (`TINY` in pullback.js), and a camera that drifts by less than half a pixel goes along with them. Sockets are measured once a second there (`place` in cables.js, `pull.still`).
  `studio.cinema.roam` in the console shows what it's doing. Works in every scene with a `stand`; looks brighter than a filmed demo, since no film lights it.
  VISUALS (`visuals.js`, a key on the remote of HIDE ALL): the author's films mixed live by any rack, over the whole window, with a toggle per film (`FILMS`). `tools/visuals.py` cuts them into moments (24 small frames in one webp, folder `visuals/`; not under 0BSD).
  Four voices = the modules that can be heard, else bands of the mix; a note or hit jumps inside its voice's moment. One voice LEADS with most of the picture (`g`; the others share the rest by loudness); `cut()` hands the lead on, on the beats of a plan (`PLANS`, slow to busy by `pace`), each time to the film that has waited longest,
  so no film stays for long (the user's wish, 2026-12-25). MIX goes through all `SHAPES`, two of which exist only there: the whole film unfolded and four bands. `studio.visuals.now` shows it, `.shape =` sets one. `LOOKS` grows at the END. Hits move, they never light up, and `follow` smooths the light: after a change count flashes again
  (under a quarter of the picture may change by a tenth three times a second), and test the counter on a real strobe first. count saturated red on its own too. `FILMS` grows at the END (a film added later is on for everybody); at most `ROOM` moments are loaded, shared among the films that are on, and take turns (`swap`). Off for demos with a `beam` or `camera`. While it covers the window the scene rests (`body.visualising`).
  A score can also move note cables (`plays`), and `ready` waits for an ORCHESTRA's recordings. Check a new one with `lab/ears.js`: as loud as the others, and loud parts really louder than quiet ones. With a film that is a song, the song leads: chords and strings about 15 dB under it, few notes, nothing ringing on top of the voice. `studio.conductor.step()` runs just before the devices get the same step, so steps and knobs
  it writes are heard exactly there. While it plays (`demo` in main.js) nothing is saved, undone or discovered; `endDemo()` puts the player's rack back, and
  anything that replaces the rack must call it first. They are original pieces: borrow a style, never notes, samples or sounds from someone's track.
  Recordings live in IndexedDB (`kit/samples.js`); `opts.sample` holds the id, unused ones are dropped on page load.
  Mixer (`desk.js`): an upright strip per channel, seven in a bank, covers over unused places; below them the reverb bus and master. `render()` keeps
  the strips it has and only rewrites the names on the tape. Volumes are vertical faders. "Row" in code = a channel; the page always says channel.
  Bodies: `channel`, `master`, `bus` and `blank` (the last two are only pictures). A channel's socket holds its cable: drag it off to move the sound.
  Top bar, scene plate and module list: `bar.css` (all their looks) + `bar.js` (knobs: an element with `data-knob="param"`). Bodies `bar`, `key` (five
  paints, `glass` is for Vantis' `.slim` keys), `well`, `dial`; key and well are stretched with border-image, so a key fits any text. A new module needs its picture for the list:
  `make.py -- <name> --only thumb` (also after changing how a module looks; with `--variant 0` if it has variants), and its ink drawing for the manual: `--only sketch`.
  ICONS (`devices/bodies/icons.py`, `make.py -- <name> --only icon` → `icon.webp`): a close-up of the one thing you know a module by, for the module list, which shows pictures without names (`lab/list.html` compares them with the thumbs).
  One function per module: light its screen with what the page really draws there, but bolder (`glow`, `pixels`, `haze`), then `icon(at, span, side, top, roll)`. It has to read at 60 px next to its neighbours, in grey too; some of the ground should show round the body, for the group's tint. A new module needs one.
  The list (`renderBrowser` in main.js + `shelf.js`): three icons in a row, no names. `shelf.js` has the card beside it (name, maker, words, price), the find field (Enter adds the `.best` one; typing there plays no notes; `ALSO` = what musicians call things: a new module gets its words there; `/` or the lens on the folded list goes there, `seek()` in main.js) and `aim()`:
  what the manual asks for is scrolled into sight and its card opens by itself, so a text can say "click DRONE in the list". The card lies inside `#browser`, so it hides with it. For sale (career): grey, half lit when sold here, colour and a green lamp when it can be paid (`offer`, `saleWords`).
  The list groups by what modules do (`GROUPS` in faces.js, each with its tint, which a tile keeps when sorted by maker) or by who makes them (`makers.json`, in its order); it folds to a tab; in a career ALL / YOURS shows the modules for sale or only your own (`listing.show`); all of it is kept in
  `homebrew.studio.shelf`. HIDE ALL (scene plate) fades the whole page but the scene and a small Vantis remote (`view()` in main.js; esc comes back).
  THE PULL-BACK (`pullback.js`): in a scene with a `stand` (`STANDS` in scenes.js: spot, room, light; a new scene needs one, else the page just fades) HIDE ALL moves the camera away instead, until the real rack stands in the place, still playing.
  Rack and cables get one transform, which `cables.js` takes off again when it measures (`cam`); a tall rack is cut into bays side by side (`plan`). The scene's `dolly` (1 = at the rack, 0 = whole place, also in the shop)
  moves its layers by depth. The rack itself is modelled too (`devices/bodies/rack`, `--only extras`): `rails` repeats every 480 px (`loop`), and a rail runs through the last of every four rows (`onRail`), where all loose hardware hangs. A transformed rack can't have the `castlight` over it (its gaps would turn black), so that goes out first.
  Switch sounds (`clicks.js`): computed, in an audio context of their own, so never in a recording. It listens to presses on any button; things that
  play something themselves are in `SILENT`. Stepped knobs send `hb-notch`, `cables.js` sends `hb-cable`. On or off: `homebrew.studio.clicks`.
  SOLO: a channel's setting like MUTE; with any on, only those are heard, a muted one too. Whatever counts only when heard asks `studio.silent(id)` or `studio.hushed(ch.p)`, never MUTE itself.
- `devices/bodies/` the modelled body of every studio module. Shared: `make.py` (Blender; `make.py -- drive` writes that
  module's `body.webp` + `shapes.glb`; needs `C:\Users\ursad\Tools\blender-5.2.6`), `body.js` (`makeBody(type, size, { extra, mount })`
  = picture, live parts, HTML knobs, sockets, footswitch), `bodies.css` (one class per maker). Per module: `<name>/layout.json`
  (positions, sizes, colours, print; lamp, switch, screen, `toggles` = bat switches and jacks with a `slot` = knob cables are optional), `<name>/parts.py` (its own shapes) and `<name>.js`.
  Add a new body to the face in `faces.js`. Pictures and shapes load when a module is needed (`getReady(types)`: mouse over it in the list or shop, a demo; a body on the rack asks by itself), never all at the start. Moving parts are drawn with three.js (`kit/three`) in
  `live-worker.js`, never on the page itself (it would freeze at startup); `live.js` is the page's side.
  Modules of one maker share code: `institut.py` (case, run by each parts.py) + `institut.js` (lamp), `pokko.py` (shell, windows, ball switches),
  `grundwerk.py` (casting, plate, bolts, iron letters) + `grundwerk.js` (needle meter, `frames()` for things that move with the sound).
  `sundvakt.py` (steel box, brass rims, rivets; DELAY is older and has its own), `rattle.py` (tin, patches, tape), `lumen.py` (walnut, lacquer, brass),
  `kleinkram.py` (Kleinkram: painted die-cast boxes, embossed tape), `depot.py` (army steel, rubber keys, `rod`), `vantis.py` (black glass; VIDEO is older and has its own), `saaz.py` (Saaz Ghar: tun wood board, bone inlay and letters, rosewood, gourd), `tenger.py` (Tenger: orange lacquer, painted fretwork, stitched felt, brass; meant for more instruments of the steppe), `entoto.py` (Entoto Electric: burgundy lacquer, brass, felt; hand drums, horn bells), `nightjar.py` (Nightjar Hi-Fi: painted plywood, steel corners, black speaker cones), `fosforo.py` (Fosforo: black with fluorescent ink, coloured floors, chrome; `curve()` and `plank()` for free outlines), `levee.py` (Levee & Daughters: porch boards in flaking paint, black tin, nickel), `deadshift.py` (Dead Shift: cast concrete with formwork holes, rolled steel, bolts), `veloura.py` (Veloura: black lacquer, chrome rim and letters, violet velvet strip), `platinchen.py` (Platinchen: bare circuit boards on a battery box).
  Keys you play (POLY SYNTH, SAMPLER) = `devices/pads.js`: keys in the picture, names and light in HTML (`raised()` in `names.js` moves them to the key's top).
  `pushes` in a layout = keys that travel (MUTE): up, low (on) and down (under a finger) are heights; `makeBody`'s `box` is for a body that isn't on the rack.
  `variants` in a layout = the same body in other paint: one picture each (`make.py -- blip --only body --variant 1`), picked by the module's number.
  A slider is an `hb-knob` with `slide` (travel) and `cap` (length) in px; in a layout: a kind with `style: fader`, `travel`, `long`;
  `across` lays it on its side. `switch.id` = the setting a footswitch turns (default `on`).
  `title.style` in a layout changes the maker's lettering for that one title (`space`, `swap` = other strokes for a letter that comes out broken).
  `names.js` is for every maker: names around a stepped knob, the module's number, `place()` for a layout rectangle.
  Keys of a step grid are in the picture; `kit/grid.js` lies over them and only draws the light (`hb-grid` rules in `bodies.css`).
- TEXTURE: `devices/sprout.js` (texture → gate → chop → out) over `devices/textures.js`. Textures are made live, not played back: SPEED and notes
  bend every node through `Tape` (wired only once used). A node made in a texture goes through `osc()` / `filter()` / `noise()` (follow speed and notes)
  or `bent()` (an event: follows speed; its note comes from `hz()`). Its IN works like VOLUME FOLLOWER's (`opts.hears` + `from`); a cable sets PLAYS (`studio.suits`).
  It's playable but never picked by itself (`isSynth`), so older racks keep their LEAD. Use `host.tuning(inst)` for scale and octave: a TEXTURE has none.
- VIDEO: `devices/video.js` (device: region, cues, jumps), `kit/worklets/clip.js` (the playhead), `kit/clips.js` + `kit/clip-worker.js`
  (file → small pictures + sound), `kit/picture.js` (pixel size, looks, mirror, trails, flash limit; keep the limit on).
  Cues A to H are `opts.cues` (8 places, null = not there), changed only by `put()` in `bodies/video.js`. The loop runs between the cues in `from` and `to`
  (`ends()` in `devices/video.js`); `start` and `length` are the old loop, kept only so `convert()` can turn older racks into cues.
  Never call a class `empty` inside a module: the page removes `.empty` from the rack.
  A jump scheduled ahead carries only its loop (a, b), never speed or play, or it undoes what the player did meanwhile.
  SYNC: `opts.beat` = { bpm, at } is the clip's own tempo at 1× and where a bar starts, refined from a loop by `trueBeat` (clips.js).
  With it on, the loop snaps to whole beats (`onBeat`) and `hold()` puts the playhead where it belongs on every beat of the rack,
  to 2 ms (copies of one sound further apart sound hollow). Set the beat only through `match`, `takeTempo`, `tapped` or `folded`.
  TAP (`devices/tap.js`, the button is on DRUMS): taps → tempo and where the "one" is. With a VIDEO playing the clip learns it
  (`tapped`) and the rack's clock moves to the clip (`studio.align`), never the other way round. `align` only counts steps up.
  The face shows the clip without a device (before the first start); clips are stored and cleaned up like samples (`opts.sample`).
- BEAT REPEAT: `devices/repeat.js` + `kit/worklets/repeat.js`. The page only sends where a slice starts (on the grid, up to 4 s ago) and how long it goes on;
  the worklet plays the first pass live and reports every repeat with its exact time (`dev.heard`, for the screen).
- DRUMS: `devices/drums.js` (beats A to D, play order, hard / soft steps, GRAB), `devices/drumkit.js` (`SOUNDS` and `KITS`: both lists only grow
  at the END; a kit names one sound per drum, and a drum's own SOUND overrules it), `kit/hits.js` (finds hits in a piece of sound and says kick, snare or hi-hat).
  Beat A keeps the old ids (`kick`), the others add a letter (`kickB`), `…Feel` holds hard and soft. Defaults must keep older racks sounding the same;
  how a newly added module starts is `FRESH` in `studio.js`. PUMP = `studio.duck()`: the `dip` gain of every other mixer row and of the reverb's return.
  IN works like VOLUME FOLLOWER's (`opts.hears` + `from`). GRAB reads a VIDEO's loop straight from the clip, anything else is recorded for a bar.
  In a layout, a knob with `each` is one knob for several settings (one drum at a time); the others are hidden.
- `scenes/` the place behind the rack: CAMPFIRE, BALCONY (city at night), BEACH, ORBIT (a station window over a ringed planet, drawn as spheres and a disc in
  the shader), FOUNDRY (a cast-iron hall in a storm: haze rendered in Blender, lightning = `pop`, thunder follows), NEON COAST (`coast/`: a hotel roof by the sea,
  the pool's water is worked out in the shader over the deck picture). Look at a scene alone and measure it in `lab/scene.html?scene=…` (`backdrop.pop()` to fire its event). `scenes.js` = the `SCENES` list and the page side (choice and
  level in `homebrew.studio.scene`); `stage-worker.js` draws in its own thread at 30 fps and holds the shader code all share. A scene is a folder:
  `make.py` (Blender, with the shared `blend.py`) → layers as webp + `place.json` (camera, brightness, positions), `look.js` (its shader and
  what moves), `sound.js` (built from `scenes/sound.js`). New scenes go at the end of the list.
  Pure atmosphere: the sound goes straight to the speakers, never into recordings, and a scene is not part of the rack doc or undo.
  Lights that change are separate pictures added on top (fire left / right, windows a / b, signs). `projector()` (JS) and `ray()` (shader) use
  Blender's camera, so live things (cars, waves) sit right in the picture. Sound leads, picture follows: `onPop` starts a spark, siren or wave.
  Light in front (`light.js`, same worker, two canvases of its own): `cast` lies in the rack (`color-dodge`, scrolls with it) and lights each module from the
  scene's `lamp` (returned by `frame()`; only its `.front` is lit, and of a body with a `base` only the stand, never the air round the glass), `flare` lies over the window. Strokes = `dabs()`, the harmony's colour = `tone()`, both also usable in a `look.js`.
  REAL LIGHT (shift+L: the older light, to compare): every module has a `relief.webp` (`make.py -- <name> --only relief`; again after every change to its shapes; ORCHESTRA takes four minutes, the others under half a one): which way
  the front faces, how shiny, how high, one pixel per CSS px. `light.js` lights it by that (`RELIEF_F` into `cast`) and mirrors the lamp in what shines (`GLEAM_F` into `gleam`, a canvas over the rack that adds light and lays shadows). A new module needs one; without it, it gets the older light.
  In a layout `relief` names the extras that belong in it (never ones that move about) and `relief_flat` = windows onto a picture of its own. Pointers and switches turn in a copy of the relief (`el.turns` in `body.js`, `TURN_F`), redrawn only when one moves: a change must be a new list. `tongue: 1` on a lamp = it's a flame.
  On a computer that has been slow for five seconds the worker goes back to the older light for a minute at a time (`plainTill`); Chrome with `--use-angle=swiftshader --enable-unsafe-swiftshader` shows it.
  `ear.js` listens to the mix (bands, hits, harmony, `unfold` = minutes of music); shaders get it as `music` and `mood`, `frame()` as `m`. Keep it subtle and at most
  three hits a second. Set `studio.backdrop.ear.unfold = 1` in the console to see a late state. Knob LIGHT = `scene.light` (0 = off, stored with the scene).
  BEAT REPEAT reaches the place through `host.repeated()` → `backdrop.repeat()` → `replay.js` (in the worker): what the scene drew in the last seconds is kept as
  numbers, and each repeat shows the moments its sound came from, plus one ring of light per repeat (gap = slice length). So `frame()` must return fresh
  objects, never ones it changes later. Slices under 0.34 s repeat movement only: brightness is held (a look's `steady` names its brightness values), or it would strobe.
  FREEZE and DELAY (`scenes/hold.js`, fed about 20 times a second by `studio.forLight()` from each device's `light()`): FREEZE stops the world's own time (`frame()` gets
  dt 0) and every new moment lets it catch up in one jump; DELAY puts copies of the lamp and the dots where its echoes are. Only what can be heard counts.
  After changing a shader open `lab/light-shaders.html`: one bad shader can take WebGL away from the whole browser (a vec2 `?:` did).
  In the console: `studio.backdrop.cost()` measures a frame, `.skip(seconds)` jumps ahead.
  PARIS (`scenes/paris/`): a painted boulevard after the rain, in stop-motion, 12 steps a second (the user's choice, 2026-12-26; the rack stays smooth). `life.js` = who is about, only numbers: a fresh list per step, so BEAT REPEAT and FREEZE can show an older one;
  two thirds of the walkers keep time with the rack (`beat` in a look: the page says once a second where the beat is). `painter.js` lays them into the street and goes over all of it with one brush, broader where the eye shouldn't rest; half of that per frame. A look with `files` and `painter` gets such a pass of its own (`hire` in stage-worker.js).
  The rack stands in the road at about x -2.3, y 11: keep carriages and people out of there. No shop: a career can go there but not begin there (`will.js` offers only places in `SHOPS`). All of it is ours, modelled and painted by `make.py` + `paint/` (run with Blender's own Python, five minutes, steps kept in a work folder); no old painting is in it.
  Its terrace and carriages are CC0 recordings (`README.md` there: sources; `sounds.py` cuts them): the user found computed voices and hooves weak, so take real ones for such things. They are kept low and dull on purpose: hooves and voices draw the ear, so matching a scene's loudness to the others isn't enough. A carriage is nearest `NEAR` seconds into its file, and `onPop` follows a second later. Look out for motors and horns: a spectrogram shows them.
- `devices/makers/` the invented companies: `makers.json` (lettering styles, colours, who makes what) → fonts, written by
  `tools/lettering.py` (run it after changing a style; stdlib only, also used by the Blender scripts to print on bodies). `untangle()` keeps outlines from crossing
  themselves: Blender's fill turns a crossing into a dark notch in the letter (bodies printed before 2026-12-21 may still show one on R, P or A).
- STRIKE: `devices/strike.js` (the module), `devices/bodies/strike.js` (the stage), `devices/objects.js` = the things (string, bar, plate, bell, skin, tube) as tables of modes: pitch, shape, fading.
  `kit/worklets/strike.js` rings them; hits are messages with an exact time (`at`, `hz`, `kind`, `force`, `where`, `around`), and any input strikes the last notes.
  `where` is 0 at the edge and 1 in the middle on everything. High modes are fed by low ones (`bloom`) one way only: never back, or it feeds itself.
  Its IN works like VOLUME FOLLOWER's (`opts.hears` + `from`), but takes the sound straight from the module, before its channel: muted DRUMS still strike it.
  The thing, what holds it and the hitters are pictures of their own: `extras` in a layout (`make.py -- strike --only extras`), each showing only the parts
  in its `show`; the body's picture leaves them out. The page bends them with the modes the worklet reports (`dev.swing`). Reading a place off the stage = `under()`, back = `spot()`.
  Only for measuring: `lab/strike.html`; after a change run `torture()` and `levels()` from `lab/strike.js` in the console (it renders faster than real time, no speaker).
- SEQUENCER's FIT: `devices/sequencer.js` (`along` = following, `starts` / `sounds` / `chords` = being followed), `devices/harmony.js` (pure sums: a chord per half bar from the hook's notes,
  then `bend`, `bass`, `beside`). The hook is the first SEQUENCER that is `alone` (`studio.hookFor`). Patterns are never rewritten, only bent while they play; the grid lights what really sounds (`heard`).
  What chance decides for a step is kept in `turn(k)`, so a second voice hears the same. A new one added next to another gets a part of its own (`inst.join`, `partFor`). Default `alone`: older racks don't change.
- CHORDS: `devices/chordkeys.js` (`KINDS`, `LAYINGS`, `EVERY`, `WAYS` grow at the END) + `devices/bodies/chords.js`. A `Player` with an order of up to eight places (`s1`..`s8`, -1 = the one before goes on); a pressed key (`hand`) counts until the order's next place.
  What it plays is decided when the step is heard (`due`), so a key pressed just before still counts. Who gets what: a BASS, a ROBOT VOICE or the low strings the root, an instrument without `many` the top note, an ARPEGGIATOR the chord as held keys, others all of it.
  `studio.chordsNow()` = the CHORDS that says the chords: a SEQUENCER with FIT follows it (`led` in `along`), and `studio.harmony()` gives its scale.
- CHANCE: `devices/chance.js`, both sides of a note cable: playable (`noteOn`/`noteOff`) and a `Player`. Never a sound source, so never picked by itself. Whoever needs the instrument itself asks `studio.behind(inst)`, and `studio.circles()` keeps notes from going round.
  Added from the list it goes between a player and what it plays; removed, the cable closes again. ROUND's dice are a hash of `seed`, step and how manieth note (`throwOf`).
- PHRASING (type `phrase`, Casa Lumen): `devices/phrasing.js` + `devices/bodies/phrase.js`, both sides of a note cable like CHANCE (`handsOn(type)` = those two; ask it, not the type). `read(src, s)` = the notes round a step cut into phrases, `shift` = how late a note is, `weight` = how loud: pure sums, chance as a hash of the step, so the picture draws what will be played.
  To join notes and breathe it has to know what comes: a SEQUENCER says so (`ahead(s)`, undefined while it follows somebody), other players are remembered until they go round (`period`). A key played by hand goes through as it comes. With all knobs at 0 the notes are exactly those that were sent. It can only be about 18 ms early: players hand a note over 25 ms before it sounds.
  Every sound gets a name of its own and the old one is let go a little after the new one starts: that is what makes a BANSURI slide. `GROUPS` grows at the END.
- TREMOLO: `devices/tremolo.js` + `kit/worklets/trem.js`: the turn is counted from the rack's steps (`{ s, t, dur }`, even ones only, SWING moves the odd ones), so it's on the beat to the sample. The lamp on its body shows the real gain per side.
- Adding a module adds that one module and moves nothing (the user's wish, 2026-12-23): `addOne` in main.js never spawns another, `placeNear` takes a free gap or goes below. A player is plugged into what is selected or a free instrument that's already there, else it stays loose (`opts.target` = 'none').
- Who a player plays: `studio.seqTargets(id)` = all of them (`opts.target`, then `opts.also`), `seqTarget(id)` = the first, whose scale counts. Everybody gets the same notes, each in its own octave
  (`Player.everyone`). Change it with `aim(id, ids)`, `aimAlso`, `aimNot`, `aimInstead`, never by writing the opts. A player sounds through `play()` (one note at a time) or `ring()` (hits that overlap).
  A note cable always adds; pulled out at the instrument's end it's that one cable, to another instrument, another player or away.
- MARBLES: `devices/marbles.js` (a `Player`: the fall, hits, timing), `devices/bodies/marbles.js` (board, pieces, picture). The physics has fixed small steps and no dice, so the same
  start is the same fall; only CHANCE adds luck. Marbles are worked out ahead and hits scheduled exactly; the picture runs a little faster or slower between hits so it lands on the sound.
  Pieces are params (`k1` kind, `x1`, `y1`, `t1` turn, up to `PIECES`), so saving, codes and undo need nothing extra. Changing a piece recomputes what hasn't sounded yet (`again()`).
  Never change the physics' numbers lightly: saved boards would play other tunes.
- RIPPLES: `devices/ripples.js` (who reaches which stone when), `kit/worklets/ripples.js` (one line per stone, written ahead, so the starting place can change between two hits),
  `devices/bodies/ripples.js` (the water). Stones pass sound on round a circle: each gives 1 and gets 1 in all, so it dies away whatever the distances. A full matrix is NOT safe with ways of different length.
  Its own drops are `DROP_SOUNDS` (tables of tones and noise; grows at the END), played by `drip()`. `water` at its defaults is the drop from before there was a choice.
  Who hits something at a place tells the host: `host.landed(id of what sounds, x, y, t)`; every RIPPLES that sound runs through starts its ring there.
- PINBALL: `devices/pinball.js` (table, ball, flippers, sound), `devices/bodies/pinball.js` (picture and hands). Family `instrument`, but it also sends notes: ask `isPlayer(type)`, not the family.
  It plays another instrument only when plugged in (`seqTarget` gives null otherwise). Drum sounds come from `Hits` in `drumkit.js`, shared with DRUMS.
  A ball is worked out a little ahead; `rewind()` redoes it from where it is seen when a flipper, bumper or knob changes, and a hit is final only about 25 ms before it sounds.
  Hits wait for the beat, flippers never do. The walls are both in `pinball.js` and in its `layout.json`: change them together.
- ORCHESTRA: `devices/orchestra.js` (`INSTRUMENTS`, `SECTIONS`: grows at the END), `kit/worklets/players.js` (every player of a note has an own string, seat and vibrato), `devices/bodies/orchestra.js` (stage).
  Built in steps, see `docs/new-modules.md`. Who sits where is `seats` in its layout, shared by the page and Blender; the stage is real 3D seen from above (`SEEN` in `parts.py`), rendered `alone` (without the body).
  The plate picked (`keys`) says who the knobs and the keyboard are for; with EVERYONE a knob moves all sections, keeping their distance.
  `struck` sections (percussion, harp) read the same seven settings their own way: `…Players` = who plays, `…Vib` = ring, `…How` = their own `ways`. Instruments with `modes` are banks of ringing tones.
  A new section must be `late` (default of `…Join` 0, on through `Orchestra.fresh`), or older racks would change. The same goes for any new setting: its default changes nothing.
  Recordings: `devices/recordings` (CC0 only; made by `tools/orchestra-recordings.py` with Blender's Python), loaded by `kit/recordings.js` when a section's REAL is up, kept once in the worklet.
  `startTape` plays them (neighbouring notes at the same time = a section; `jump` finds a place to go on instead of a loop), `startMade` the made players; REAL fades between them. Until a recording is there the made ones play.
  The recordings called `plain` (no vibrato) are taken for long notes when VIBRATO is low. `trill` in a message = how many times as high the other note is (`above()` takes it from the scale).
  `wave` on an instrument = the shape a made one starts from (woodwinds: 3 hollow, 4 nearly pure).
  `MEANS` turns the words on HOW into messages for the worklet. Its desk: `SLOTS` plug-ins per strip (`devices/plugins.js`: grows at the END; a class as in `fx.js` + what SHAPE does), `all…` = the whole orchestra, after the hall.
  `TEMPLATES` name only what differs from a new module; after changing one, compare loudness with the others. In the worklet never raise something that can be a hair below 0 to a power: NaN.
  Played by hand on the stage, by moving over it (`hover`) or with the button down: `touch` (waits for the next step the clock gives out, see `steps`), `lock` / `free`. Who is locked in is `opts.locked` = [part, seat, who, step, when (0..31)],
  read afresh on every step (with CLICK on `hold` a lasting note is only started again when its pitch or HOW changes), so undo, codes and other racks need nothing else. `lines` = what they play now. A new seat goes at the END of its section in `seats`, or saved ones would move.
  `pitch()` takes the scale from `studio.harmony()` (what a SEQUENCER plays in right now) and of scales with seven notes only five, so that any mixture sounds well.
  Anything on a module that is played with the mouse and isn't a button must be in the list in `bindDrag` (main.js), or a press also drags the module and takes the mouse away. Test with real mouse events, not made ones.
- Parts of a module: a device class with `static parts` gets little instruments inside it, each with an address like `orchestra1:high` (`splitId`, `Rack` and `partsOf` in `studio.js`; sockets `notes:high`, `out:high`).
  `studio.inst.get()` finds a part, `values()` gives whole modules only. Wires, targets, `opts.hears` and save codes take the address. A part without a cable in its OUT plays in the module's own mix (`split()`).
- TANPURA: `devices/tanpura.js` + `kit/worklets/tanpura.js` (four delay-line strings plucked in a round the worklet times itself; the jawari = a string that
  gets a little shorter while it swings away from the bridge, so each pluck blooms; the pluck = a soft pad for the bloom + a short snap for the attack) + `devices/bodies/tanpura.js`
  (strings drawn live from `L.strings`). Sa = the rack's KEY. Notes (playable like a TEXTURE: only when plugged in or selected) pluck three note strings in the worklet,
  timed to the sample, in its own SCALE; shown as one thin fifth string. Letting go of a note damps it. In the studio the round is played by `step()` on the
  rack's clock (whole 8ths, softer while notes are played); the worklet's own round only runs until the first `pluck` message (offline renders). Offline renders get notes through `processorOptions.notes` (messages come too late there).
  `FIRST` (Pa, Ma, Ni, Sa) grows at the END. Raags are in `SCALES` (melody.js) after the Western ones; five-note ones need a `PARENT` in harmony.js.
- BANSURI: `devices/bansuri.js` + `kit/worklets/bansuri.js` (a waveguide flute: a jet delay with a curve drives a bore delay; one note at a time, timed to the sample:
  `meend` slides, `kan` = a quick touch of the scale note above first, `andolan` sways). Its pitch comes from a measured fit (`SLOPE`, `EXTRA`, and the open end's
  filter delay taken off in `length()`): after changing anything in the loop, measure again (within ±8 cents from 196 to 1400 Hz at every brightness).
  `devices/bodies/bansuri.js` draws fingers on the holes the note closes (`CLOSED`, by semitones above Sa). Saaz Ghar draws its own B (`swap` in makers.json).
- TABLA: `devices/tabla.js` (`TAALS` = theka by matra + where sections start, grows at the END; `BOLS` = which strokes a bol is; `write(cycle)` = one cycle's
  strokes by step: theka, DENSITY, then a fill or a tihai at its end, from a seeded random per cycle) + `kit/worklets/tabla.js` (`STROKES`: modes per stroke; dry ones stop
  their drum). One matra = a quarter note and the cycle counts from the rack's step 0, so taals of 6, 7 or 10 cross bar lines on purpose. The dayan is Sa between 200 and 400 Hz.
  Hits reach envelopes as kick (bayan) / snare / hat. `devices/bodies/tabla.js` writes the bols on the strip (class `now`: never `lit`, a global style takes it).
- GROOVE MAKER (type `house`, once HOUSE DRUMS): `devices/house.js` (`VOICES`, `STYLES`: both grow at the END; a style is lanes = [drum, the ENERGY it comes in at, 16 steps]; `hitsAt(bar, i)`
  works out one step from the rules, with chance as a hash of bar and step, so a rack plays the same groove again) + `kit/worklets/house.js` (twelve drum circuits made
  live: falling-sine kick, six-square metal for hats and crash, burst clap; tambourine, snap, scrape and zap are noise only, so no groove carries a tune; DRIVE and the sweep filters over the whole kit). SECTION changes from the
  next bar; BUILD is a key, not a setting (undo records every setting): a roll up to the next four-bar line at least two bars away, then the drop. FEEL moves drums apart
  in time (`LATE`, swing of the style). `devices/bodies/house.js`: the floor lights per drum (class `playing`, never `lit`), tiles hit a drum.
- BASS: `devices/bass.js` (`SOUNDS`, in the order of `VOICES` in the worklet: both grow at the END) + `kit/worklets/bass.js` (a clean sine sub that nothing touches, and a body at twice the
  rate through a ladder filter and DRIVE; both on one phase. A new sound's body must add to the sub, not cancel it: compare its level with SUB at 0 and up, and turn `trim` negative if it's upside down).
  A note without a loudness has no accent; from `PLAIN` (0.72) to 1 it grows. A note while another is held slides (`tie`). `devices/bodies/bass.js`: the velvet is an `hb-ribbon`, how it was stroked
  is a small map (`nap`) drawn over the picture; `bite()` = how high the finger is.
- VOICE RECORDER (type `tape`): `devices/tape.js` + `kit/worklets/tape.js` (recording, layers, playing and its own effects, all in one worklet) + `devices/bodies/tape.js` (the disc is drawn live: one turn = 1 to 4 s of the take).
  Takes are a `Book` (`bookOf(opts, samples)`), shared by device and panel, so they show before the first start. `opts.takes` = six places, each null or [take, layer, layer...] as recording ids; whatever keeps, cleans up or
  copies recordings asks `recordingsOf(opts)` (`jar.js`), never `opts.sample` alone, or the clean-up on page load deletes the player's takes. Trim = params `a1 b1`...`a6 b6` (parts of the take).
  In the worklet `pos` is where the take should be, `at` where it is read; SPEED moves the one, PITCH the other, and `splice()` brings them together where the wave fits. A layer is written where the playhead was `late` seconds ago (`trail`).
  IN TIME: rounds start from `step()`, a whole number of 16ths (`ROUNDS`). Notes play the take (`ratio`) or, by KEYS PLAY, a piece per scale step (`pieceOf`; words = `wordsIn`). IN = `opts.hears` + `from` as on STRIKE, 0 = the microphone.
  The microphone is asked for on the first REC or LISTEN only, let go after 20 s idle; LISTEN is never saved. `CHARACTERS`, `LOOPS`, `KEYS` grow at the END. To test without a real microphone, replace `navigator.mediaDevices.getUserMedia` with a made stream.
  LOOP EDITOR: the lit part of the wave is the loop, picked by dragging across it; keep it that direct and the keys few (the user found a version with 17 keys too much). `setEnds` is the only way to move the ends (IN TIME = whole steps, `inSteps`),
  letting go refines the end to where the wave fits (`refine`, `seamNear`; shift = exact) and shows the join close up. TRIM and CUT OUT go through `Book.cut(i, keep, level)`: new recordings under new ids, layers cut along, the old ones kept until
  the page is loaded again so undo finds them (`recent`). Change a take and its ends together with `dev.atOnce(change, by)` (`by` = how far the playhead's place moved, null = from the start), or the worklet hears half of it.
  In the worklet a loop turns round in `turn()`: the old round goes on as `ghost` under the new one for `seam` seconds. REC makes no switch sound (`SILENT`), and `polish` leaves out the first and last 0.12 s of a microphone take: that's the mouse button.
  The body is seven slabs on one tray (`slabs`, `contacts` in its layout).
- SINGER: `devices/speech.js` (text → syllables: `WORDS` = exceptions, `RULES` = spelling rules in order, numbers, stress; `[HH AH L OW1]` = by sounds, `~` = hold), `kit/worklets/phones.js` (every speech sound as numbers,
  `shape()` = a syllable as moments: head, vowel, tail; shared by page and worklet), `kit/worklets/singer.js` (five singers, each a pulse and noise through resonances; the vowel falls on the note, so consonants start before it when there's time),
  `devices/singer.js` (`MOODS`, `SPEAKS`, `RHYTHMS` grow at the END; `tell()` = a line as notes when it speaks by itself; `next` = the syllable the next note takes). The line is `opts.words`, shown only as text; no words = `FIRST`.
  LOOP: `loopOf()` = the line as a round of whole 16ths (`-` a rest, `~` a hold, LENGTH cuts it; free rhythm is stretched to fit), sung by `sing(k, t, dur)` a step at a time from `step()`, after all players gave out their notes (a microtask).
  While it loops, notes only steer the pitch (`follow`, `tune` to the worklet) and stay until a round without any. `tight` = the vowel must fall on its step: consonants are squeezed. `dice` = the same GLITCH every round. `auto` (once SPEAKS) only turns itself into LOOP.
  `devices/bodies/singer.js`: a transparent text field over the same words in HTML (the sung one lit), the round as blocks on the paper's edge (`.lane`: a click edits the `-` in the text, nothing else is stored), and the hologram.
  The hologram: `singer/head.py` (Blender: a sculpted volume cut down to facets → `head.json`: corners with jaw and lip weights) + `singer/holo.js` (lit and sorted by hand in a coarse 2D canvas, about 2 ms, 30 times a second; no WebGL). The voice moves its mouth, the knobs show on it. Imperfect speech is part of its charm (the user): tune by ear.
  To measure clearness: words as WAV files (with a trace of noise: perfect silence confuses it) to Windows' `System.Speech` recogniser with a fixed list of words.
- TAPE PLAYER (type `cassette`, Institut K): `devices/cassette.js` (`TAPES` = the voices with all that their card says, grows at the END) + `kit/worklets/reel.js` (a tape under a head: everything is speed, by motor or by hand) + `devices/bodies/cassette.js`.
  Recordings in `devices/tapes` (others' voices: sources and licences in its README, never one without), cut, levelled and split into `phrases.json` by `tools/voice-tapes.py`. The credit on the card must always be readable in full (one tape is CC BY).
  The mark = params `a`, `b` (s; b 0 = none), cleared when the tape changes. The panel holds the tape itself (`tapeOf`, at most two kept), so it shows before the first start. `give(type)` hands the mark to a DUB VOICE, VOICE RECORDER or SAMPLER through their own `keep()`, as if recorded there.
- RADIO CHATTER (type `chatter`, Perigee): `devices/chatter.js` (`VOICES` grows at the END; `SAID` = where on the TAPE PLAYER's Apollo tape somebody speaks clearly; `place()` = the next call, `at(s)` = the machines at a step, chance as a hash) + `kit/worklets/chatter.js` (seven kinds of sound, the radio they come through, echo and hall)
  + `kit/worklets/mumble.js` (a sentence in a made-up language from a seed, shared by page and worklet so both know its length). DISTANCE is both the wait for an answer and how bad the radio is. `log` drives the window. It is not in `talking()`: bands don't make room for it, it is background.
- SPACE BAND (type `space`, Perigee): built like ETHIO JAZZ BAND. `devices/space.js` (`VIBES` = who the players are and how they play, `TUNES` = eight bars of chords and melody; both grow at the END, and every tune must go with every vibe; `at(s)`) + `kit/worklets/space-band.js` (`TRIM` = the balance per vibe, measured from the sketches the user liked:
  measure again after a change) + `devices/bodies/space.js` (the window is a theremin: `ladder()` = the notes the hand is drawn to). ORBIT takes two bars per chord above 96 BPM (`slow`). The lead is one voice for the band's whole life; its gate is never shut, so the hand works with the player out. LIFT-OFF = `liftAt`, WEIGHTLESS = `float`: neither is a setting.
  `kit/worklets/space.js` = `Hall` (eight delays, always under 1), `Two` (a two-pole filter), `Hiss`: shared by both. `lab/space.js` measures both. `perigee.py` = foil, bolts, keys in wells.
- ACCOMPANIST (type `band`): `devices/band.js` (microphone, IN, the notes it sends on) + `kit/worklets/band.js` (the ear and all four players in one worklet) + `devices/bodies/band.js` (sixteen strings = the overtones, drawn live; a click plucks one).
  The ear: `hear()` finds the low note 100 times a second, `overtones()` how strong each overtone is; the whistle = one standing far out of its neighbours. `think()`: the GROUND is the low note that is held, everything is tuned to it (`tune` 1: moved to the rack's nearest note); `mel` = the melody.
  `warm` (0..1) grows while someone sings and falls after 2.6 s of silence: it lets harp and drum in and out. In a breath `reply()` gives the last notes back on the beat. Rhythm comes from the rack (`beat` messages), never from the voice.
  It extends `Player` but sounds by itself, like PINBALL (`SOUNDS_TOO` in studio.js): it plays another instrument only when plugged in. MIC is never remembered and let go when the rack stops. Through loud speakers it hears itself and never ends (from about a tenth of its own level): headphones.
  To measure: a made throat singer (one overtone lifted far over the others) in an OfflineAudioContext, with `processorOptions.beats`: every whistle must come out right, plain vowels must give none.
- DUB VOICE (type `dub`, Depot 44): `devices/dub.js` (the talk, its words, and the engineer who plays them) + `kit/worklets/dub.js` (one piece at a time → wobble → radio → out, with sends to a tape echo and three springs; siren, static; it also records) + `devices/bodies/dub.js`.
  The talk is one recording (`opts.sample`); its words are found again on every load (`wordsIn` in tape.js), `skip` = the ones left out, a bit each. TALK takes the microphone or IN (`opts.hears` + `from`), let go after 20 s idle or when the rack stops.
  The engineer: `cell()` writes two bars from STYLE and the knobs, with chance as a hash (`SLOTS` = where a style puts something and how BUSY it must be for that, `WAYS` = its pitches, rolls and sends), `seedOf()` = which two bars come now (SURPRISE), `give()` plays one piece so that the word's loud part, not its start, falls on the beat.
  `STYLES`, `TIMES`, `RATES`, `SIRENS` grow at the END. THROW, DROP and SIREN count only while held and are no settings. REPEATS at full goes round for good: a tanh on the tape keeps it bounded; after a change in the loops run many random pieces with everything up.
  Class names on a body share one page with everything else (`.drop` was taken by the shop's coins and ate the clicks): give generic ones a prefix.
- RIDDIM SECTION (type `riddim`, Nightjar Hi-Fi): `devices/riddim.js` (`BEATS`, `RIDDIMS` = chords + bass line, `CHOPS`: grow at the END; `unitAt(u)` = everything that starts in a unit, chance as a hash; `mix(four, dub)` = who the engineer
  leaves in for four bars) + `kit/worklets/riddim.js` (four players made live, their gates, one tape echo, two springs, the record being pulled back) + `devices/bodies/riddim.js`. It counts in units, 16 to a reggae bar: two per 16th of the rack below 110 BPM, else one.
  PULL UP moves `origin` (the step the riddim counts from) to a bar line at least a second away. ROOM reads what a DUB VOICE is doing (`talking()` in `dub.js`). Its players are parts with an OUT only (`cables.js` draws NOTES sockets only for playable types); echo and springs always stay in the module's mix.
  The cones are cut-outs of the body's own picture, scaled over it. `kit/worklets/springs.js` = `Spring` (shared with DUB VOICE) and `Tape`: both loops are bounded by a tanh.
- ETHIO JAZZ BAND (type `ethio`, Entoto Electric): built like RIDDIM SECTION. `devices/ethio.js` (`TUNES` = scale, chords, bass and melody that belong together, `BEATS`, `SOUNDS`, `WHO`: grow at the END; `at(s)` = everything that starts at a step, `soloAt(bar)` = an improvised bar,
  four of them one idea; `soloist(round)` = who has the eight bars) + `kit/worklets/ethio.js` (five players, tape wear, a small room) + `devices/bodies/ethio.js` (stages, bars to strike: `.vbar`). Bass and chords are in half-tones, melodies in steps of the scale: a new tune must stay in its scale.
  `lilt` puts places 1 and 2 of a beat on the thirds, so three-to-a-beat grooves are written on the same 16 places. `kit/worklets/struck.js` = `Hit`, the drum sound both bands use; `talking()` in `dub.js` = what a DUB VOICE is doing.
- CHICHA BAND (type `chicha`, Fosforo): built like ETHIO JAZZ BAND. `devices/chicha.js` (`TUNES`, `GROOVES`, `WHO`, `TIMES`: grow at the END; `at(u)` = everything that starts at a unit, `soloAt`, `drumsAt`) + `kit/worklets/chicha.js` (güiro = a click per ridge, transistor organ,
  strings that slide, the pedals WAH, FUZZ, TREMOLO, ECHO in that order, two springs) + `devices/bodies/chicha.js`. It counts in units: two per step below 66 BPM, half of one from 132 on. The guitar by hand = `hand(n, bend)`, one more string with the same pedals;
  its gate is never shut, only the guitarist stops (as with the vibraphone of ETHIO JAZZ BAND). The strings are SVG over the picture, the neck is `.fretneck`. `lab/chicha.js` measures levels, tuning and random settings; its `band()` runs a band's rules without a rack.
- DELTA BLUES (type `delta`, Levee & Daughters): `devices/delta.js` (`FORMS`, `FEELS`, `GUITARS`: grow at the END; `LICKS` = what the glass plays, in thirds of a beat and half-tones above the root, x.4 = the blue note, which SORROW lowers; `lickAt` = which lick a bar gets, chance as a hash;
  `strings()` = a lick as plucks, slides, shakes and damps on the string with the least way to go) + `kit/worklets/delta.js` (`Wire` = a string with a glass on it, `BODIES` = the two guitars, a boot, a harmonica, the porch). It counts in slow beats of three thirds (`steps`: 4, 8 or 16 steps of the rack each).
  `hand(s, fret, how)` = the player's own glass (six more strings, never shut by the gate); `pull()` draws it to a good note. The two guitars are `extras` in its layout, swapped by the page; the boot too, so it can tap.
- ACOUSTIC GUITAR (type `guitar`, Levee & Daughters): `devices/guitar.js` (`KINDS`, `HANDS`, `RATES` grow at the END; `shapeOf(notes, near)` = the grip a guitarist takes for a chord, frets per string, -1 = not played; `place()` = the string for a single note) + `kit/worklets/guitar.js` (six strings, one note each, playing recordings;
  PICK AT is a comb read from the recording itself) + `devices/bodies/guitar.js`. No riffs of its own: a SEQUENCER, CHORDS, LOOM or the keyboard plays it. RIGHT HAND works only while a chord is held (`picked`) and decides 22 ms before a step (`pickAt`): after CHORDS, which hands its chord over 25 ms ahead, so keep that order.
  By hand: `touch` = a string of the chord under the hand (`under()`), `press` / `lifted` = a finger on the neck. Recordings: `devices/recordings/guitar-*.ogg` + `guitars.json` (CC0, made by `tools/guitar-recordings.py`), loaded by `recordGuitar`. `lab/guitar.js` measures tuning, knobs and random settings.
- INDUSTRIAL BAND (type `industrial`, Dead Shift): `devices/industrial.js` (`STYLES` = which layer comes in at which pressure (`need`) and the piano's notes, `RIFFS`, `BUILDS`: grow at the END; `now(u)` = pressure and cuts of a bar, `at(u, cut, slam)` = everything that starts at a place,
  chance as a hash) + `kit/worklets/industrial.js` (seven layers and YOURS, each with its own output; `MIX` and `Teeth` = the balance and brightness the user approved: measure again after a change) + `devices/bodies/industrial.js`. Slow styles take two steps per place at fast tempos (`fast`).
  CUT closes gates in the worklet (outputs 0 to 4), never the volumes, so it is undone by itself. Its IN works like STRIKE's (`opts.hears` + `from`) and goes only through YOURS.
  In a layout a colour of your own must not be called like one `make.py` or a knob already makes (`red`, `black`): Blender renames the second one and the page doesn't know it. `deep_ink: 1` = the dark ink is lettering (for the manual's drawing).
- CAPTIVE (type `captive`, Dead Shift): `devices/captive.js` (`VOICES`, `EVERY`, `RHYTHMS`, `WITH` grow at the END; `phrasesOf(line)`, `speak(t, b16)` = one phrase, worked out at the bar and said a few steps later, because first consonants need the time; `mood` = RESTLESS after the band's pressure) + three `hb-singer` nodes (one mouth each,
  with `whisper`, which only this module sets: at 0 SINGER is the same to the last sample, `same()` in `lab/captive.js` checks it) + `kit/worklets/captive.js` (`Air` = the vocoder that turns IN into a whisper, then one of three cages). `hb-singer` takes its first settings as `processorOptions.notes: [{ set }]`, not `set`: those are gone after 30 ms.
  `log` is what a DUB VOICE has, so bands make room for it (`talking()`). It is playable, but never picked by itself (`isPlayable`, not `isSynth`). The user liked the whispers and not the shouts: keep it quiet.
  `devices/bodies/captive.js` + `captive/head.py` (a head of its own → `head.json`) + `captive/holo.js` (drawn like SINGER's; part 5 = iron). The bars and the lock are one extra, so they can rattle.
- WRECKER (type `wreck`, Dead Shift): `devices/wrecker.js` (`WAYS`, `GROWS`, `LOOPS` grow at the END) + `kit/worklets/wreck.js` (all of it: `now(st)` = damage of a bar, `turn()` = what a 16th gets, `slice()` = one strip; chance is a hash of the place in the pattern and `seed`). It counts from the rack's steps like TREMOLO, delays nothing,
  and only reads what has already been heard (a strip that runs faster must start further back). It evens out what comes in (`pre`) and makes the result as loud as the input (`g`), so a new way needs no trim. Where two pieces meet the step fades out (`jump`).
  `devices/bodies/wreck.js`: the boombox is one picture (an extra) drawn again in rows, strips or blocks; the ram is another. `paints` in a layout = colours a parts.py uses on a knob besides the knob's own, or the page draws them white. `lab/wrecker.js` measures timing, levels and random settings.
- ROBOT VOICE (type `robot`, Dead Shift): `devices/robot.js` (`MOUTHS`, `WAHS` grow at the END; `step()` tells the mouth its next shape; WORDS uses SINGER's `speech.js` and `shape()`, `opts.words` = the card, a syllable per note) + `kit/worklets/robot.js` (falling saws with every second pulse taken away (SPLIT),
  a mouth of underdamped springs that overshoots (WET), overdrive, and a clean sine sub on the same phase that nothing touches). `TRIM` makes the three mouths equally loud (measured). VOICE to RHYTHM (`morph`) is one sound all the way: never make it two that fade.
  WAIT is a key, not a setting (`hold(on)`): the low end goes, the voice climbs, and let go it drops on the next bar line (`{ drop: at }`). There is no silent gap before the drop, on purpose: the sub's return is what hits. A chord instrument gives it the root, like BASS.
  `devices/bodies/robot.js`: the jaw's halves are `extras`, moved by what the worklet reports (`seen`), clipped by `.rv-maw`. `lab/robot.js` measures levels, random settings and where the drop lands. The user approved the three mouths from sketches.
- GLITCHER (type `glitch`, Pokko): `devices/glitcher.js` (`TUNES`, `LOOPS` grow at the END; `scale()` = the rack's notes, most important first) + `kit/worklets/glitch.js` (`Ear` = note detectors at an eighth of the rate that tune themselves to the music (`bend`), `pick()` = the notes of the likeliest chord, two if the third is a guess, `ahead()` = what came next the last time round;
  `turn()` = what a 16th gets, chance as a hash like WRECKER's; three layers, one echo, then as loud as the input). The user approved the three layers from sketches made with these numbers. `lab/glitcher.js` measures levels, tuning and random settings.
  Where its notes come from, in this order: somebody who knows the chord and is in what comes in, the ear, anybody else in the rack, the scale. Knowing = `says(s)` on a device (the chord on step s, half-tones above the key, root first): every new band needs one. `studio.chordFor(id, s)` finds it.
  PIXELS walk a ladder of chord notes from where the last one ended. Never crush them with a sample-hold (it adds tones out of tune): their volume and triangles go in steps instead. After a change run `harmony()` and `hearing()` in the lab.
  Every glitch goes to the page with its time (`log` for the pet on its screen, `host.glitched()` → `backdrop.glitch()` → `scenes/glitch.js`). That one works on the finished picture (copied once a frame, only while something glitches) and draws only inside the spots, so scenes needn't know about it.
  A spot rests half a second after a glitch: keep that, it is what stops it from flashing. Little pictures are `ART` (8 × 8). Its shader is in `lab/light-shaders.html` too.
  `glitch/parts.py` has `stepped()` and `traced()`: outlines made of pixels. A part that is an extra must be named in the layout's `thumb` and `sketch`, or it is missing in the list, the shop and the manual.
- LOOM (type `loom`, Tenger): `devices/loom.js` + `devices/bodies/loom.js`. A `Player` that weaves: threads are notes, a row of the cloth is a step. `ORDERS` (which group a thread hangs in, which pedal comes next), `RATES`, `TURNS`, `PLAYS` and `WEAVES` grow at the END; `p1`..`p8` = the groups
  a pedal lifts, a bit each; `pulled` = threads taken out. `row(r)` = the threads row r lifts, pure sums and no dice, so the panel draws the cloth of a resting loom with the same code. ROWS plucks every thread that goes up (an instrument without `many` gets the one nearest to its last note), PATTERN one of them, the nearest to the last.
  `tuned()` = what the threads are: the chord (`studio.chordFor`) and scale notes that don't rub against it. A row is decided when it is heard (`later`), so a pedal pressed just before still counts (`hand`). `log` = the rows woven, for the picture. `HOME_RATE` = the row length that goes along when the mode changes.
- PIANO ROLL (type `roll`, Casa Lumen): `devices/roll.js` (a `Player` with a clock of its own) + `devices/rollplay.js` (pure sums: `play()` = a phrase as a pianist plays it, `dream()` = what DREAM makes of the piece, chance as a hash) + `devices/bodies/roll.js` (the paper: its holes are really cut out, the brass bar in the body's picture shows through).
  Pieces are `devices/rolls/*.js`, written by `tools/roll-scores.py` from Mutopia's MIDI files (README there: sources; only with a licence of their own, a dead composer isn't enough). The phrase table in the tool (where, how loud, how slow) is by hand, from the score. `PIECES`, `TIMES`, `KEYS`, `THENS` grow at the END.
  The user picked this way of playing (FEELING at full) from three recordings and liked DREAM "a lot", with softer highs and nothing sour (2026-12-26): after a change run `lab/rolls.js` (`sour()` = clashes DREAM made itself: has to be 0; `dreams()` counts all of them, Debussy's own too, which last longer as it slows down).
  It works in `before()`, so the others know its chord on the same step (`says`). A PIANO gets its foot too: `led()` in `pianos.js`, only while PEDAL is WITH THE CHORDS; `lift` = louder with the colour of a soft note, `calm` = the pedal's and keys' own noises kept in proportion. Other instruments hold their notes until the pedal would change; one with a single voice gets the tune.
  Where it is = `opts.place` (a phrase). IN TIME: an eighth is a step pair of the rack, phrases begin and end on the beat.
  HOLD = `opts.bar` (counted from 1) and BARS go round: `round()` = one time round, always a whole number of beats (`roundOf`, nearest to the piece's own pace, PACE pulls it) and begun on a beat (`wait`); inside it only BREATH decides (`round` in `play()`: it runs ahead and gives the time back on its last note, measured
  from how Lamb's "Angelica" loops bar 27; only the manner, none of their sound). Every round is the same performance unless DREAM is up. Pressed while playing it finishes that bar first (`part`), let go the piece goes on with the bar after. With HOLD off nothing may differ from before: compare `play()` with the last commit. The last tune note has the end of a round to itself and rings into the next one (`ringing`: the user missed that against "Angelica", 2026-12-26). `dry()` in `lab/rolls.js` runs a roll without a rack.
  The lamb with a wing (`charm` in its layout, an extra, `.lambcharm`) hangs at bar 27, the bar "Angelica" goes round in: a click holds it (the user's wish, a bow to Lamb; our own drawing).
- ANT FARM (type `ants`, Casa Lumen): `devices/ants.js` + `devices/bodies/ants.js` (`board.js` for the pieces: `k1 x1 y1`, crumb or stone). A `Player`; one set of crumbs for all three ways to live (`PLAYS`, `RATES`, `ROUNDS` grow at the END): TRAIL (`scent`, a number per way from crumb to crumb), CARRY (`liked`, `piles`), DIG (`dug` = a tree: chamber → where it was dug from).
  `way(a, b)` = how a path swings round stones, shared by the sums and the picture; `paces()` = how long it takes. An ant decides at the moment it arrives, so a crumb moved just before still counts; `hops` + `where()` = where it is now, on the audio clock. Chance is a row of dice from `seed`. `wipe(x, y)` = a finger over the ground. A new one is empty (`Ants.fresh`, through `FRESH` in `studio.js`), as is NEW FARM; SCATTER lays out a random one.
  Method names of a device are shared with the studio and `Player` (`tick`, `rest`, `rung`, `hit`, `turn`, `start`...): check before naming a new one, a clash is silent.
- GADGETS: small helpers by Kleinkram (`kleinkram.py` = box, screws, name on tape, lamp keys; a paint of its own per gadget: `colors` in the layout). COMBINER (type `combine`): `devices/combiner.js`, gains only. `SOCKETS` in `studio.js` = the audio inputs of effects that have several
  (CROSSFADER, COMBINER): a wire into any but the first is `[from, to, 'b' / 'c' / 'd']`, and `hasTwo` means "several". Dropped on its panel, a cable takes the first free socket. Such effects never go on a bus (`noBus`).
  SPLITTER (type `split`): OUT A is the module's own `out`, B to D are parts (`split1:b`), silent until plugged in; `hasOuts` = an effect like that. `upstream()` follows a part to its module, or a loop through it would go unseen.
  Who listens by mixer channel asks `studio.listen(n, opts)` / `sampleSource(n, opts)`: with a SPLITTER's OUT in its IN it gets just that OUT (`oneOut`). Lamp keys: `devices/bodies/kleinkram.js`.
  TAPPER (type `tapper`, family `tool`: no sound, no sockets, no settings) uses `tap.js` with `idle`, so taps count while the rack is stopped too. Its button's cap is an extra.
  In the shop all gadgets lie on one stand: a spot in a scene's `shop([...])` with a fourth number is a stall for that many small things (`[x, y, size, n]`; the cheapest goods get the first spots). One more gadget = n + 1.
- TINY boxes (types `tinydrums`, `tinytune`, `tinybass`, `tinynoise`, `tinyfx`, by Platinchen): `devices/tiny.js` (all five; `KITS`, `SOUNDS`, `WAYS`, `BASSES`, `EFFECTS` grow at the END) + `kit/worklets/tiny.js` + `devices/bodies/platinchen.js` / `.py` (shared page side and board). Each works alone; side by side in one row they click together.
  Joined = an ordinary cable, left OUT into right IN, made or taken away only by a drop by hand (`instruments/studio/ribbons.js`: `near` snaps, `moved` joins and parts, `render` draws the ribbon instead of the cable). Loading and undo never join anything. A new one arrives a cell apart, so nothing joins by itself.
  `rowOf(host, id)` = the boxes of a row, left to right, also over a long cable. Shared in a row: `pat` and `song` (the panel sets them on all), the kick that `duck`s the tunes, the dog that walks through the screens. The last box carries the row's sound.
  Four boxes fill the rack's width, so a row can fold: above and below, only a row's last box joins another row's first (`fold`), whichever way round they stand.
  TINY BASS counts its notes from the chord (`pitch`): FOLLOW = the TINY TUNE in its row, else `studio.chordFor`. `major` is one setting for the whole row. TINY NOISES' sounds are lines of numbers in `kit/worklets/oddments.js` (`g` = measured loudness: run `noises()` in the lab after a change; new sets at the END).
  On the page `noteKeys` (keys that are notes) and `pads` (keys to hold) in `platinchen.js` are shared. A saw under a sine sub must run the same way as the sine, or they cancel.
  All but TINY EFFECTS have `static passes`: a source that sound also goes through, so both `isSource` and `isEffect` say yes. Code that means only one of them must ask for both; they never go on a bus (`noBus`).
  A pattern is packed: a drum = 16 bits, notes and effects four steps to a param (base 16 and 17). In the effects worklet everything that plays with time reads one buffer (`read`), one at a time; echo and hall ring on after the key. `lab/tiny.js` measures levels, tuning, each effect and random presses.
- TINY GAME (type `tinygame`, family `tool`, no settings): not in the list. `gameComes()` in main.js puts it beside the row when a drop by hand joins the fifth TINY box, `gameGoes()` takes it away when no row has all five (`fullRow`). How far the player is stays in `homebrew.studio.game` (per mode).
  `devices/sand.js` = the rules (`deal(level)`: always the same, always solvable; `solve` = the hint), `devices/tinytunes.js` = the tunes (`WORLDS`: grows at the END and never changes, racks remember tunes by number; after the written ones each box draws its part from one of them),
  `devices/tinygame.js` = `Match` (the game; `bar()` hands out what is due, called from `before(s)`, a clock hook that runs before any device's `step`, so a part changes exactly on the half bar; stopped, the panel calls it), `devices/bodies/tinygame.js` + `.css` = the picture (`Glass` = one bottle's grains, a real falling-sand grid).
  Whatever part of the player's own it replaces is kept in `opts.mine` first (YOUR OWN in the list of tunes). It has no sound: pours play on the TINY TUNE. Mouse and keyboard only, so its body has no buttons; the words on the screen (BACK, AGAIN, HINT, TUNES) are the controls.
  A pour counts in `Match` at once; the picture catches up (`pourings`, several at a time, `free` = may this one begin), so the player never waits. Few clicks on purpose: a bottle with one place to go (`places`) pours on one click, and when only like onto like is left (`rest`) it finishes by itself.
  `devices/bodies/tinygame.places.js` = the place behind the bottles per written tune (`worldOf`): darker than the sand, in the order of `WORLDS`. `loosen` lifts loose grains over the ones that stay: without it a pour hangs until its safety stop.
  Its body: `tinygame/parts.py`, every piece a part of its own. `pieces` in its layout = the body taken apart: `make.py -- tinygame --only pieces` → one sheet (`pieces.webp` + `pieces.json`); render it again whenever the body changes.
  `devices/bodies/tinygame.build.js` = how it puts itself together (`come`, 28 units from a beat on, 4 to a beat, on the rack's clock; `PIECES` = who lands when) and flies home (`go`): one canvas over the rack, while the module is there but unseen (`.building`). Every landing is a `clicks` sound, and a note or hit of its TINY box while the rack runs.
  Movement comes from the time alone, so `studio.build.show.paint(seconds)` in the console shows any moment. `inst.boot()` = the screen starting. A click on it skips; with reduced motion the module is simply there. To test the game, tie `performance.now` to the time given to `screen.paint`, or its double-click guard eats clicks.
  Two cartridges (`opts.game`: 0 = SAND, 1 = RIDE), each an extra of the body; a click on it (`.gamecart`) or G changes it. A third needs a picture, a piece for `pieces`, and its own screen in `tinygame.js`.
- RIDE (TINY GAME's second cartridge): `devices/ride.js` = the tracks, the road, the rules and the sound, `devices/bodies/tinygame.ride.js` = the picture over the whole window (one WebGL2 canvas, all glowing lines in one call; loaded when its start is first held).
  `Road` makes each bar from the boxes' patterns ahead of time: the tune = lights (lane by pitch), snares = walls and hurdles, kicks = gates, chords = hills and colours, noises = figures, TINY EFFECTS' cuts = red marks. A wall never stands where a light within half a second is: keep that, or following the tune hurts.
  `TRACKS` (grows at the END) = three tunes each, a place, what one meets first and how often. `Road.plan` says from which bar a box plays which tune; `view(type, b)` = its settings there, so the road is right before the boxes have changed. `before(s)` changes them, each at a big gate (`swaps`).
  Meanwhile the player's own settings are in `kept` and undo and saving are held (`borrow` in main.js); `close()` puts all back. Whatever ends a ride must go through it. After a change compare every setting before and after a ride: none may differ.
  In `opts`: `at` (track chosen; the number after the last = free ride on one's own tune), `tracks` (finished), `tops` (best points by name), `tunes` (passed there, a bit each: they join the list, ask `match.has(n)`).
  Hands: steer, `leap` (space, click), `under` (S or the right button: a dive under green beams, the sound under water), `boost` (W: burns energy, doubles points, echoes).
  Speed is energy, never tempo: `s.gap` (units per step) stretches the road, so all stays on the beat. A light is decided 30 ms before its step so its extra note is exactly on it; a jump always lands on an eighth.
  Its effects are a `Chain` spliced behind the row's last box, between `last` and `tail` (`leave()` in `tiny.js`, `thru` turned down meanwhile), so the player's settings are never touched. After a change compare the level with and without.
  In: only by holding (`HOLD`), so never by a stray click. Out: esc, the key at the top right, another window in front, the rack stopping; `close()` puts everything back. While it's on, `body.riding` hides the page, `restScreens`, `backdrop.rest` and `cables.js` stop drawing.
  The preview pane may give only a frame a second: to test, call `studio.ride.show.paint(performance.now())` from a MessageChannel loop.
- TRACK WORLD (type `world`, family `tool`, no settings): a gadget whose key opens the rack's track as a canyon of basalt columns in a mirror lake at night. The song itself is the land, not the modules (the user, 2026-12-26: pictures of modules looked flat; its spectrogram is a structure too). Walking and looking is all there is: never add another mechanic without asking.
  Its body (Kleinkram): `devices/bodies/world/parts.py` = the canyon as a diorama behind a window, two pictures of the same thing (`canyon`, `canyon-lit`); `devices/bodies/world.js` lets the lit one through by band, bass on the left, from the mix's analyser. Render body and extras without `thumb` in the same call: a thumb changes the scale of what comes after it.
  `devices/world/song.js`: `songOf` renders about 44 s of the rack (whole bars) in a hidden page (`world/render.html`, which uses `lab/room/offline.js`: a render takes the page's timers, so never in the studio's own page) while the rack plays on; `world/quarry.js` (a worker) takes the mix apart: a gain left and right per sound (least squares), the rest (reverb, width) as a sound of its own, so all together is the mix again; and a grid per sound, how loud by 16th and half-tone.
  The first time online costs downloads, so they come before the key is pressed: `fetchAhead` in `devices/bodies/world.js` (files, five seconds after it's on the rack) and `ahead()` in `song.js` (the hidden page renders a moment of the rack; only while the rack is stopped or the mouse is at the key). That page keeps recordings unpacked (`keepRecordings` in `kit/recordings.js`, up to 130 MB: a piano is 84).
  What remains is the render, about 5 times as fast as real; two thirds of it can be one REVERB (a 7 s convolution). Stopping less often than every 512 frames gains nothing and changes the take.
  `Round` plays that render as a loop in an audio context of its own. So land and sound are the same take, the live rack is stopped meanwhile and never touched, and started again on leaving. The last song is kept: walking in again with the same rack is instant.
  `devices/world.js`: `Land` = grids → columns (1 m along = a 16th, across = pitch from the water outwards: bass on the left, treble on the right; a kick stands in the water on both sides, `GAP` stays free), `World` = walking, what is lit (`walked`: the rock keeps its light where one has been; all = dawn), `mix()` = how each sound is heard. The canyon is a round: everything goes by `way()` or `mod`, never by plain differences.
  `devices/bodies/world.view.js` = the picture and hands (three.js on the page, loaded when the key is pressed, `body.riding` as for RIDE), `hb-world` in main.js opens it. `bend()` is there twice (JS and shader): change both. A frame = the world upside down into the mirror (`flip` -1), the world with the water, then `Lens` (glow, film). About 5 ms at 1920 × 1080; on a slow computer it draws fewer pixels.
  `lab/world.js`: `dry()` walks round made-up songs in about a second (run it after changing a number), `stroll()` walks the open world with its picture (the preview pane draws only once a second), `clean()` checks that the rack is as it was.
- SEQUENCER's hard and soft steps: the param `feel`, bits as in DRUMS (`feelOf`, `withFeel`). Without any, notes carry no loudness, as before; once a step is hard, the plain ones play at 0.72 so it stands out.
- SITAR: `devices/sitar.js` + `kit/worklets/sitar.js` (one main string, two chikari strings and eleven tarafs, all delay-line strings with a jawari whose depth follows
  pitch). Mono: a new note replucks, or is pulled (`slide`: the string's length glides, no pluck) or plucked on the fret below and pulled up (`from`). Slides are an ornament:
  at most two in a row. The tarafs are tuned to the SCALE from the Sa an octave up and only listen (fed by the main string, never feeding back). CHIKARI strokes come from
  `step()` while it is being played; the worklet drops one that lands within 25 ms of a pluck. `devices/bodies/sitar.js` draws the strings live: the finger behind the fret
  of `seen.base` (semitones above the open string, Ma below Sa; `frets` / `fret_x` in its layout), bent sideways as far as the note is pulled.
- FELT PIANO: `devices/piano.js` + `kit/worklets/piano.js` (every note a sum of the struck string's own modes: overtones a little sharp (stiffness),
  each dying at its own pace; the first ones as two strings a hair apart, one fading early, so a note beats and falls in two stages. The hammer's
  contact time (longer when soft, through felt, and in the bass) sets how far up the overtones reach. Dampers per note below key 89, the PEDAL lifts
  them all and frees 24 quiet open strings that only listen). Levels across the keyboard and against a DRONE are measured: re-measure after changing
  the modes. `devices/bodies/piano.js` draws strings, dampers, felt strip and hammers live and plays the keys with the mouse (`.pianokeys`, in `bindDrag`'s list).
- PIANO (type `pianos`, Casa Lumen): `devices/pianos.js` (`PIANOS`, `PEDALS` grow at the END) + `kit/worklets/pianos.js` (recordings at several strengths, dampers, pedal, strings that ring along, lid, room) + `devices/bodies/pianos.js`. An upright and a concert grand from CC0 recordings
  (`devices/recordings/piano-*.ogg` + `pianos.json`, made by `tools/piano-recordings.py`, loaded by `recordPiano`; the grand's 11.6 MB only when it is chosen). `foot(down, at)` = the pedal; WITH THE CHORDS lifts it at each change of `studio.chordFor`. `lab/pianos.js` measures tuning, levels and random settings.
  INSTRUMENT swaps the whole body: `variants` 0 and 1 in its layout are the two pianos (not paint by number), each with its own `relief`, and one more with the lid shut (`--only relief --variant 1 --with lid1 --as relief-1-shut`, `lid0` / `relief-shut` for the upright). After a change to its shapes render both of everything.
  Where the strings run is `strings` in the layout, shared by Blender and the page. The page draws only what moves: hammers, dampers, ringing strings, keys. The lid is a flat picture under a matrix worked out from its angle and the shared view; keys struck near their front edge are louder (`host.press(…, loud)`).
- JAR: `devices/jar.js` + `devices/bodies/jar.js` (glass on a Casa Lumen base, fireflies drawn live). Filling one (`fillJar` in main.js) records the
  whole mix for 2 to 16 bars with `studio.fill()` (taken after the master's insert and volume, divided by the volume, the seam folded over the start by `seal()`),
  then it goes on the shelf; with SWAP WITH RACK `jarDoc()` also replaces the rack with it, on a flat channel. `opts.recipe` is the rack it came from (jars nest); OPEN = `studio.opened()`, which puts it back
  where the jar stood, renaming ids that are taken. The loop follows the rack's bars (`opts.phase`), never stretched by tempo. Save codes carry the recipe
  (`slimOf`, checked by `rebuild` again), not the sound; `samplesOf()` finds every recording a rack needs, jars inside jars included.
  THE JAR SHELF (`instruments/studio/jars.js`, the JARS key on the top bar): a plank along the bottom of the rack (pictures: `devices/bodies/shelf`, `--only extras`) where jars collect while the rack stays. One per mode, not part of the rack doc, undo, codes or files.
  The list is `homebrew.studio.jars`; each jar's rack lies beside the recordings under `shelf.<id>`. The clean-up on page load keeps what `shelved()` (modes.js) names: every recording a new kind of jar needs has to be in its `needs`. `putJar` (main.js) sets one down; the first on an empty rack brings its tempo and key.
  `opts.name` = what the player calls it (`nameOf` shows it all over the page, so `code.js` refuses letters that mean something in HTML). "Shelf" in `shelf.js` and `.shelf…` is the MODULE LIST, not this.
- DRAWPAD: `devices/drawpad.js` (a `Mover` whose outputs differ: `out(slot)` = ACROSS, UP (-1..1), WHEEL, PRESS (0..1), and `reach(d, slot)`; `modulate()` and the
  cable beads use `out` when a Mover has it) + `devices/bodies/drawpad.js` (Vantis glass; the pad is an `hb-screen`, the mouse sets params `x` / `y`, the wheel `z`).
  SPRING is a damped spring worked out in `advance()`; LOOP writes what is drawn while held into `opts.path` (4 bars × 16 × `RES` points of [x, y, press], 0..100, null = not drawn)
  and plays it back while the hand is off. Fire `links` after drawing so undo and saving see it.
  SCENE (`light`): every frame `studio.forPaint()` → `backdrop.paint()` → the worker's `scenes/brush.js`, which turns the spot into a long-exposure trail and
  sparkler sparks among the scene's own dots (so FREEZE, DELAY and BEAT REPEAT act on it). Where the square hangs: `look.paint` in a scene, else `PAINTS` in stage-worker.js.
- Pieces on a board (MARBLES, RIPPLES, PINBALL): `devices/bodies/board.js` has the mouse, tray and keys; pieces are params `k1 x1 y1 (t1)`.
- Loudness of a note: `noteOn(id, hz, at, loud)`, 0..1, left out = 1 = as ever. A new instrument takes it too. `many = true` on an instrument = every note has its own voice.
- DISC PLAYER (type `disc`, Pokko): `devices/disc.js` plays whole tracks from `devices/discs` (the author's own, all rights reserved: README there;
  `TRACKS` grows at the END, each with its measured tempo and a trim to about -24 LUFS). Only the playing track is decoded (`load()`, shared, at most two kept).
  It starts on a beat while the rack runs, keeps its place when stopped, hands over at the end by ORDER; SYNC = rack tempo over the track's (half or double, nearest).
  `devices/bodies/disc.js` spins the disc (HTML over the window) at the speed it plays. In a career it's always owned (`ALWAYS`).
- CREATURES (`docs/creatures.md`): SLIME (an effect), FIREFLIES (a mover) and POLYP (an instrument) live in glass on Casa Lumen stands and turn what they hear into points.
  `devices/creature.js` = `SPECIES` (diet, kind of point, words; grows at the END), `KINDS` (the points), `Taste` (what a sound is made of: bands, hits, pulse, held, change)
  and `Belly` (appetite, fullness, points). A creature eats only while fed (`studio.fed`: a cable into an effect's IN, or a listening IN like VOLUME FOLLOWER's), on, and running.
  `instruments/studio/till.js` runs the tasting at 40/s and keeps the wallet (`homebrew.studio.wallet`: not in rack docs, undo or codes; nothing during a demo) and the till on the top bar.
  Never score taste: a diet is only what can be measured. Drawn live by one worker for all (`devices/bodies/critter-worker.js`, WebGL2, a fragment shader per species in
  `bodies/<species>/look.js`, in layout px with y up and the bodies' shifted view); `creatures.js` there = glass over it, still under it (shown when it can't be drawn), eyes, blinking, sleep.
  Container shapes and the stand are shared in `bodies/vessels.py`; a glass extra with `clear` loses plain glass's grey veil (else it washes out the creature). After changing a creature's shader open `lab/critters.html`
  (it compiles them, then shows each on its stand, awake; `?asleep`). New creatures get `opts.seed` (0 for the first: it looks as drawn).
  TICKLING (`devices/tickle.js`, SLIME only so far): pure rules (`Tickle`) + `pitchOf`. A tone sliding over the creature's spot (`spotOf(seed)`: note and pace, for life, so never change that sum)
  is a stroke; excited, it wants them faster; full = an EARGASM (twice the points 30 s, then a rest). `felt` = how the last stroke was, `mood` = faster (it rocks at the pace it wants) or slower (it flinches); words, drops and the rattling glass are `instruments/studio/thrills.js` (pictures only). A parked LFO must never get there: after changing a number, run `feel()` over many speeds and depths.
- THE BRUSH (BRUSH on the scene plate): `instruments/studio/paint.js` (palette, mouse, undo) + `devices/paintwork.js` (strokes, dabs, `Coat` = the paint on one module) + `paint.css`. What a module wears is `opts.paint` = strokes as text (colour, size, dice, places 6 px apart); the pictures are only ever made from that,
  the same dabs every time, so never change what a stroke draws lightly: people's paintings would look different. `PAINTS` and `SIZES` grow at the END. Broad dabs land at the hand, finer ones some places behind it, where the picture underneath has edges (`ground()`: `need`, `way`). One hidden WebGL canvas draws for all.
  The light: `relief()` mixes the paint's thickness into the module's own relief and sends it part by part (`backdrop.coat` → `coats` in `light.js`, address = the relief's + `#`); a new scene asks for all of them (`coated`). Screens, ribbons and grids stay clean (`GLASS`), names turn dark or light to stay readable (`names`).
  Everything can be painted: `things()` = modules, mixer strips and covers, reverb bus, master, top bar (`bar`, `barmid`, `barend`), scene plate, their keys and knobs, the rails (`rack0`.. = a sheet per 480 px, `head`). What isn't a module keeps its strokes in `studio.paint` (`paint` in the rack doc, `b` in a code); a channel that goes takes its paint along.
  A stroke whose size has `ALL` added also paints what is loose on a thing (`partsOf`): knobs, faders, keys and the footswitch (`el.skin` from `body.js`; the paint lies on their 3D shapes in `live-worker.js`, so it turns with them) and pictures (`LOOSE`: a guitar, a boot, a lid; the paint is baked into the picture). Behind the dot of its text: which parts it reached (63 downwards = pictures)
  and how far each was turned then, so it comes back in the same place. So the order of `knobs`, `pushes` and of loose pictures in a body must not change. Strokes without `ALL` are older and leave parts alone. A module's new loose picture goes in `LOOSE`; pieces cut from `shell.src` are found by themselves. Not reached: what is drawn into a canvas (STRIKE's things, WRECKER's boombox, marbles) and RIDE's cartridge.
  A stroke painted live and the same one laid from its text must give the same picture: after a change compare them (paint, `load(doc)`, compare the pixels of `studio.paint.coats`). `coatFor` prepares a thing once and with all its strokes: a coat without them would look bare to the rag, which then deletes the painting.
  PAINT IS HEARD (the PAINT knob beside SOUND and LIGHT = `studio.heard`, param `paint.sound`, kept as `panel.heard`, 0 by default so older racks stay as they were): `studio.strokes()` puts `kit/worklets/strokes.js` right behind the OUT of a painted module and makes it that OUT (`out.node`), so cables, meters and recordings get it;
  only once it is needed, and for parts only with a cable of their own. Whoever reads an OUT asks `outs.out.node` afresh. How much = the knob times `opts.cover` (0..1, how much of the module is painted, measured by `cover()` in `paint.js` when a stroke ends). The effect keeps the bass and a little of the line itself, adds no delay to them, and is as loud as what comes in;
  chance has a seed per module, so the listening room hears the same twice. `lab/strokes.js` measures it. The user picked "broken strokes" from three sketches.
  The scene plate is as wide as the mixer: with a career's SHOP key BRUSH and HIDE ALL stand one above the other (`.pair`).
  The user approved this look from stills and then by hand (2026-12-26). `scenes/brush.js` is something else (DRAWPAD's light).
- PRESENTS (Christmas 2026, built for the author as a surprise; both sets opened and kept): modules lie wrapped under the tree in SNOWY CLEARING (`scenes/pines/`), and every new player gets to unwrap them, so don't name them in
  anything a player sees before that (page, list, manual, shop). The scene has `apart`: only a career offers it (`hides` in main.js), the other modes once the first three are open; the journey is free. No date is attached to it.
  `devices/wrapped.js` = which are open (`homebrew.presents`: one key for all modes, not in `KEPT`, so starting over leaves it), `devices/gifts.js` = `join()` adds an open one to `TYPES`, `FACES`, `HELP` and the makers (whatever derives anything from those lists has to import it first),
  `devices/gifts/<type>.js` = help, face and maker of each. `instruments/studio/tree.js` = shaking, the bow, the paper, the receipt; `rustle.js` = its noises. Types: `gifta`, `giftb`, `giftc` (never rename them, racks are saved with them); each has `devices/<type>.js`, `kit/worklets/<type>.js`, `devices/bodies/<type>`.
  They come in sets of three (`SETS`): the next stands there once the one before is open (`setNow`), and what is open stays open. The second set was made on the night of 2026-12-24. The author has opened both and loved them. `THINGS` = presents that aren't modules (`giftf`): their `gift` has a `thing` instead of a device,
  and `unwrapped()` in `gifts.js` leaves them out (the one in `wrapped.js` doesn't). `WRAPS` in `tree.js` = pictures and names of the boxes; the clearing gets the other set's pictures by `tell({ set })` (`sets` in its look, `wear` in the stage worker: a shader has no room for more pictures). New boxes: `scenes/pines/make.py -- --only boxes --set 2` and `--only close --set 2`.
- OVERTONE ORGAN (type `gifta`, Institut K): twelve resonances on the overtones of one low note (`TONES`), each levelled to what feeds it; a source that sound can also go through (`passes`), playable but never picked by itself. `TUNES` = lines in overtone numbers (grows at the END).
  The GROUND follows the chord (`studio.chordFor`); over a minor one the overtones that would rub move to a neighbour (`MINOR`).
- TYPEWRITER (type `giftb`, Sundvakt): a `Player` that also sounds by itself (`sends`). The text is the groove, a character a step: `compile()` = text → steps, `key()` = what a letter does; the alphabet is at the top of `devices/giftb.js`. Never change what a letter plays: people's words would become other tunes. `MACHINES` grows at the END.
- GAMELAN (type `giftc`, Lontar): built like the bands in a box, five parts with an OUT each. `PIECES` = only the slow core tunes (grows at the END); figures, gongs, kettles and drums are worked out from them in `at(u)`, chance as a hash. Every key is there twice (SHIMMER = how fast a pair beats); TUNED off = the bronze's own scales. BREAK = `breakAt`, the next whole bar.
- SNOW GLOBE (type `giftd`, Casa Lumen): an effect: `devices/giftd.js` + `kit/worklets/giftd.js` (keeps the last eight seconds; shaken, they fly up as grains and each rings on a chord note where it lands) + `devices/bodies/giftd.js` (the flakes are drawn live between two extras: what is in the globe, and its glass; the mouse shakes it). After a change measure it in the listening room: the ice is quickly too loud.
- MUSIC BOX (type `gifte`, Kukuk & Son): `devices/gifte.js` (`NAMES`, `RATES`, `WAYS`, `LONGS`, `COMBS` grow at the END; `crank`, `place`) + `kit/worklets/gifte.js` (twenty teeth) + `devices/bodies/gifte.js` (paper to punch, a crank to turn). A strip = columns and holes (`devices/strips.js`, grows at the END); `opts.paper` = the player's own, column * 20 + tooth.
  NINE DAYS is the history of this repository: `tools/making-strip.py` wrote `devices/making.json` from the log once. Don't write it again: racks use it.
- CABIN (`scenes/cabin/`): the place `giftf` opens (`gift` in `SCENES`: `hides` keeps it off every list before that; free to go to). The room is three pictures of itself (snow light, fire, small lamps); window, snow, fire, candle flames, steam and the cat's breath are drawn in its look. The cat's ear answers loud hits. `make.py -- --only cat` for the cat alone, `--only key` for the picture of the key.
- `index.html` in the root only passes visitors on to the studio's opening screen (and holds what a shared link shows: `share.jpg`, `icon.svg`, `icon.png`). The workshop's own list of pages is `lab/index.html`.
- `lab/` test benches for kit components. `ears.html` + `ears.js` measure how a recording feels (tempo, swing, density, bands, contrast between parts), never its
  notes: capture a running studio with `capture()` and call `analyse()` to check a mix or an arrangement that you can't hear.
- LISTENING ROOM (`lab/room.html`, `docs/listening-room.md`): how Claude listens. A rack as text → rendered without a speaker (`room/offline.js`: the real studio on an offline context, with the page's timers, clock and
  chance replaced, so the same seed gives the same sound; matches the live studio within 0.3 dB) → `await room.hear(text)` says what it sounds like and draws it (look at a screenshot). `room.compare(a, b)`, `room.modules()`, `room.about('BASS')`, `room.code(text)` = a save code.
  Use it before showing the user any new sound; it's quicker than a page of its own in `lab/`. A new module works in it by itself; one that has a new kind of `opts` cable needs a line in `room/text.js`. One that waits for a download says so with `loading` (true, or 'on its way' on a part).
  `room/taste.json` = what the user said about sounds, measured. Add to it when they like or reject one (`room.measured()` measures all again). It's an aid, not a target.
- MAKING MUSIC TOGETHER (`docs/making-music-together.md`): how a person and an AI share a song (second ears, play along, carry on, answer, play to a film). When somebody shares a song, read it first and settle which of these it is.
- `prototypes/` frozen sketches.

## Workflow
- Branch `main`, public at https://github.com/ursadropsus/homebrew, which GitHub Pages serves at
  https://ursadropsus.github.io/homebrew/ (from a subfolder: paths must be relative). Commit each completed, verified
  change with a clear message; small commits over big ones. Then push: a push is live for everyone within minutes.
- Everything in the repo is public: no personal files, logs or other people's samples. License 0BSD; anything
  borrowed needs a license that allows it, noted beside it.
- Prototypes in `prototypes/` are frozen: copy forward instead of editing, so old
  versions stay playable for A/B listening.
- New modules are built straight in the studio, with their Blender body: that's where the user tests them. No test pages of their own (`lab/` is for measuring).
- Verify changes in the built-in browser before committing: page loads, no console
  errors, controls respond. Audio itself can't be heard by Claude, so say what the
  user should listen for.

## Code conventions
- Plain HTML/CSS/JS, no framework, no build step unless we decide otherwise.
- All parameter changes go through `setTargetAtTime`/ramps, never hard jumps (clicks).
- Keep the audio engine separate from UI code; the UI reads/writes parameters,
  it doesn't own audio nodes.
- Speed: things that are there by the hundred (ticks, rings, labels) never get a CSS `opacity`, `filter` or `will-change`: each becomes a layer of its own that costs on every frame. Use `stroke-opacity` or a colour with alpha.
  Measure with the rack playing, one thing at a time, several rounds: single readings differ by 10 points.
  Modules scrolled well out of sight rest (`.away`, set by `rests` in main.js; `content-visibility` in studio.css). Measuring or `checkVisibility` inside one wakes it: on every frame go through `rectOf` in `cables.js`.
  A CSS variable that changes while playing is registered with `inherits: false` (`--pulse` in kit.css), or each change restyles everything inside the module.
- Every parameter is declared once in the registry; UI and engine subscribe to it.
- Never rename or remove a param id: users' memory slots store values by id. New params
  get their defaults when an older slot loads.
- Respect `prefers-reduced-motion`; controls must work with mouse and keyboard.
- No external requests (fonts, CDNs): everything works offline.
- Feedback loops (shimmer, delay) need a DelayNode in the cycle, a soft clipper, and flat filters
  (lowpass/highpass Q is in dB: use −3, a peak lifts the loop past unity); after
  touching one, check stability by maxing its params and watching analyser RMS for ~20 s.
- In a worklet, don't count time with `currentFrame` alone: Chrome sometimes repeats it for a block and then catches up. Count blocks
  yourself and take the larger one (`this.at` in `repeat.js`). One NaN silences every filter after it until the page is reloaded.
- Line endings: LF (see `.gitattributes`).
