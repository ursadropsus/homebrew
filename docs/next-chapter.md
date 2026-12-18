# Next chapter: physical modules, 3D, and a video layer

Written 2026-12-18 to start a fresh planning session. Nothing here is built, and only section 1 is
decided. Sections 2 onwards are proposals to argue with. `CLAUDE.md` has the working rules and code
layout, `ROADMAP.md` what exists.

## 1. What the user wants

**A. A video layer for VJing, mixing and sampling**
- Drop a video into the rack and get a low-res replay of it that works as a new layer.
- Sample it, skip around, play it, set cue points: highly manipulable, in the ways VJs find useful.
- It knows about our own sounds: it reacts to parameter changes as well as to the raw sound.
- It is also the visual feedback for the whole track: an unfolding Rorschach inkblot of
  digital / LED / 8-bit glory.

**B. A pass over every module, one at a time**
- Each module gets its own bespoke look, over several passes.
- What Reason does for each device, with the feel of what Teenage Engineering puts out.
- The feeling to capture: connecting physical modules.

**C. 3D, lighting and effects**
- Look at what others achieve with three.js and 3D models. More compute is acceptable.
- Seriously consider each module as its own 3D model, made in Blender if needed.
- It should feel like physically plugging three MiniDisc players into a 2007 two-channel mixer, a
  guitar delay pedal and a filter rack made in Taiwan: bootleg, crazy combinations of tech. Each
  one distinctive, so that every combination feels new. Each one useful, and tactile.

**The era.** Our 8-bit design meets the turn of the millennium, when analog and digital collided:
MiniDisc and Discman players, Walkmans, Sony's PEG handhelds (CLIÉ), PS1, PS2, the first Xbox, MP3
players, the Technics SL-1200 turntables every DJ had, Numark scratch decks with a scratch mixer,
and today's Pocket Operators. Collect those vibes into something fantastical and fun.

## 2. What must survive
- **Sound first.** Visuals never cause clicks or dropouts. Audio runs on its own thread, but the
  notes are scheduled from the page, about 150 ms ahead: a page frozen longer than that drops notes.
- **Playable with a mouse.** A knob stays easy to grab, turn finely, reset and read. Labels stay sharp.
- **Plain names.** A FILTER can look like a Taiwanese rack unit, but it still says FILTER.
- **Saves keep working.** New looks don't touch parameter ids or type names.
- **Offline.** No CDNs. Any library, model or texture lives in the repo, with its licence noted.
- **Homage, not copies.** Invented brands and shapes in the spirit of the era. No real logos, product
  names or exact replicas on the modules.
- **Keyboard control and `prefers-reduced-motion`** still work.

Two current rules are up for discussion: "no build step" (three.js can be vendored as ES modules, so
it may survive) and the Python-only tool setup (Blender is a separate program, not installed yet).

## 3. The big decision: how to draw the modules

| | How | Good | Bad |
|---|---|---|---|
| 1. CSS, taken further | Today's panels with richer materials and shapes | No new tools, sharp text, cheap | Never truly looks like an object |
| 2. Pre-rendered | Model in Blender, render the panel plus a strip of frames per knob, use as images | Best looking per effort, cheap to run; the classic way to make audio-plugin panels | Fixed light and angle; every change means a new render |
| 3. Live 3D rack | The whole rack is one three.js scene | Real light, reflections, cables with weight, camera moves | Text, mouse control and access get hard; heaviest; everything gets rebuilt |
| 4. Mixed | Pre-rendered or CSS bodies, with live 3D or shaders only where things move: a spinning disc, a tape, cables, glow | Most of the magic for part of the cost; one module at a time | Two ways of drawing that must match in light and colour |

**Suggestion: start with 4, and keep the HTML controls.** An invisible HTML knob stays on top as the
thing you grab, so parameters, undo, cables, tooltips and lessons keep working while the look changes
underneath. Modules can then be converted one by one, old and new side by side.

**Test before deciding.** Build the same module three ways (2, 3 and 4) in `lab/` and compare them in
the real browser: looks, sharpness of labels, feel of the knob, frame time with 20 modules, and hours
of work per module. That last number matters most: there are 22 modules.

Good test module: DELAY as a stompbox or SAMPLER as a MiniDisc recorder. Both have an obvious body,
a screen and something that moves.

### Questions for the tests
- Frame time: the screens were budgeted at about 3 ms per frame. What is the new budget? Measure in a
  normal browser window; the built-in test browser slows animation down when it is hidden.
- The laptop has an RTX 5060 and a Radeon 780M. Browsers often pick the weaker one, so design for the
  Radeon and treat the RTX as a bonus.
- One shared WebGL canvas, or a few? Browsers limit how many can be live (often around 16), so one per
  module won't scale.
- How do modules cast light on each other: real lights, or a cheap glow as now?

## 4. A body for every module (first guesses)

Each needs three things: a **body** (what object is this?), a **gesture** (the one thing that is a joy
to touch) and a **light** (what its screen or lamp does). The control layout should follow the object.

| Module | Object | Gesture |
|---|---|---|
| DRONE | Toy robot with a tube-radio speaker | Big tuning dial that clicks past notes |
| TEXTURE | Walkman with a see-through door | Swap the cassette to change the texture |
| NOISE | Pocket weather radio | Pull the aerial |
| LEAD | Slim monosynth with a ribbon | Slide along the ribbon |
| POLY SYNTH | Late-90s silver home keyboard | Chunky preset buttons, soft keys |
| DRUMS | Calculator-like pocket groovebox | Rubber keys that light up |
| SAMPLER | MiniDisc recorder | Disc slides in and spins up when recording |
| SEQUENCER | Grid toy with lit marbles | Press a marble into a hole |
| ARPEGGIATOR | Handheld game console | Direction pad picks the order |
| LFO | Lab signal generator | A needle or scope dot that really swings |
| ENVELOPE | Patient monitor | Pull the curve itself |
| VOLUME FOLLOWER | Old VU meter in a tin box | Watch the needle |
| REVERB | Deep blue games console with a glowing core | Open the lid to make the room bigger |
| DELAY | Guitar pedal | Stomp to tap the tempo |
| FILTER | 1U rack unit from a Taiwanese factory | One huge, heavy cutoff knob |
| CHORUS | Translucent candy plastic, turn-of-the-millennium | Thumbwheel |
| DRIVE | Scuffed metal fuzz box | Battery door, glowing valve |
| PITCH SHIFTER | Karaoke unit | Big up and down keys |
| FREEZE | Ice-blue handheld organiser | Tap the screen to catch a moment |
| MULTI-FX | DJ effects unit with a touch pad | Drag a finger across the pad |
| EQ | Hi-fi graphic equaliser | Sliders, dancing bars |
| COMPRESSOR | Grey studio box, yellowing label tape | Needle that ducks |
| Mixer and master | Two-channel scratch mixer grown wide | Faders; a crossfader |
| VIDEO (new) | Portable DVD player or tiny CRT | See section 5 |
| TURNTABLE (new, maybe) | Direct-drive deck with a pitch slider | Scratch a sample with the mouse |

**Ways to make them feel like a pile of real gear:** different scales and thicknesses, scuffs and
price stickers, mismatched plugs (jack, RCA, mini-jack), cables with weight, modules resting on each
other, power lights that come on one after another, small mechanical sounds (off by default).

**Suggested order:** one pilot module all the way to finished, then one per family to find the shared
rules, then the rest. Two or three passes: body and layout, then material and light, then
movement and small details.

## 5. The video layer

**Low-res is what makes this practical.** Decode the clip once into a stack of small frames in memory.
At 160 × 90 and 15 frames a second, a minute is about 52 MB, and every frame is instantly available:
jumping, reversing, looping and scratching need no video seeking, which is slow and imprecise.

**Device idea: VIDEO**
- **Load:** drop a file onto the rack or the device. Files stay on the computer.
- **Play:** speed (also backwards), loop in and out points, hold, scratch by dragging the picture.
- **Cue points:** 8 or so, set on the fly, named by thumbnail, on pads and keys. A SEQUENCER, DRUMS or
  the beat can trigger them; jumps can wait for the next beat or bar.
- **Picture:** LED grid, pixel size, palette, threshold to ink, mirror folds (the Rorschach), feedback
  trails, cut-up, blend with a second clip.
- **Sound:** the clip's own sound as a normal source with its own mixer row, following jumps and speed.
- **Cables in:** position, speed and all picture knobs take LFO, ENVELOPE and VOLUME FOLLOWER cables.
- **Cables out:** brightness, movement and colour as signals, so the picture can play the sound.

**The inkblot, or what the whole track looks like.** A visual that needs no clip: it grows from what
the rack is doing, and a clip can be poured into it. It could listen to:
- sound: level, bass / mid / treble, hits, per mixer row (meters exist for each row)
- events: notes, drum hits, beats (the host already reports these to ENVELOPEs)
- changes: knobs being turned, cables plugged in, devices added
- slow history: the shape keeps traces of the last minutes, so a track leaves its own drawing

**Output:** small on its module, large behind the rack, and full screen or in a second window for a
projector. Recording picture and sound together to a file comes later.

**To work out:** where to keep clips (they can be large, and browsers limit storage), which formats to
accept (ffmpeg is on this machine, but the app should not need it), long clips (load a part), and
keeping picture and sound in step. Strobing needs a limiter: fast full-screen flashes can trigger
seizures, so it should be on by default.

## 6. Suggested order
1. **Planning session:** look at references, answer section 7, agree what "done" means for a module.
2. **Draw test:** one module, three ways, measured (section 3). Decide.
3. **Pilot module** to a finished state, with its real controls, inside the studio.
4. **VIDEO, first version:** load, play, scrub, loops, cue points, pixel look, knob cables. It doesn't
   depend on the 3D decision, so it can also go first.
5. **Inkblot visual** listening to the rack; large view and second window.
6. **Modules family by family,** a few per session.
7. **TURNTABLE**, crossfader, clip blending, recording picture and sound.

## 7. Questions for the planning session
1. Which comes first: the video layer (new things to do) or the module looks (new feel)?
2. Is the rack seen straight on, slightly tilted, or can you move around it?
3. Does it stay a rack, or become a table covered in gear, where objects can have any shape?
4. How far from today's look may a module go? Is the 8-bit LED style kept on every screen as the thread
   that ties everything together?
5. Is it fine to install Blender, and who makes models: scripted by Claude, bought or free models with
   a suitable licence, or the user?
6. Does DB-4 stay as it is, as the reference?
7. Is this only for this computer, or should friends with weaker machines be able to run it?
8. Video: your own clips, generated material, or found footage? Roughly how long?
9. Does the inkblot sit behind the rack all the time, or only when asked for?

## 8. References to look at (with the user, for feel rather than copying)
- Rendered panels: Reason's rack and its back panel; plugins with photoreal hardware looks.
- Objects: Teenage Engineering's OP-1, TP-7 and Pocket Operators; MiniDisc recorders, Discman,
  Walkman, CLIÉ handhelds; PS1, PS2 and first Xbox shells and start-up screens.
- DJ gear: Technics SL-1200, Numark scratch decks, two-channel scratch mixers, early CD decks.
- VJ tools: Resolume (clip grid, effects, beat sync), hardware video samplers, video synths, feedback.
- three.js: official examples for product renders, baked light, bloom and cables; browser synths and
  product configurators that use it.
