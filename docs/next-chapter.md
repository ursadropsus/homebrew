# Next chapter: physical modules, 3D, and a video layer

Written 2026-12-18, planned with the user the same day. Nothing here is built yet. Section 1 is what the
user wants and section 7 what was decided; section 9 is the first job. Sections 4 and 5 are still
proposals. `CLAUDE.md` has the working rules and code layout, `ROADMAP.md` what exists.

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

"No build step" survives: three.js would be vendored as ES modules. Blender may be used to make modules
(agreed), but never to run the app. It isn't installed: ask the user before installing it.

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

The test module is DELAY as a guitar pedal (decided; plan in section 9). Reason itself is a hint towards
pictures: its Rack Extension docs say 3D panels are deprecated in favour of high-resolution 2D ones.

### Frame budget (a proposal: the draw test checks it)
Target: 60 fps at 1080p on the Radeon 780M, with 20 modules, cables showing and sound running.

| | Budget per frame |
|---|---|
| Scripts on the page's main thread, everything together | 5 ms |
| of which module screens | 3 ms, as before |
| Graphics chip, everything together | 8 ms |
| Longest single freeze while sound is running | 50 ms (notes are scheduled 150 ms ahead) |

- Draw test: 20 pedals with every knob turning use 2.4 to 3.9 ms of script on the Radeon, inside the 5 ms.
- Today, 22 modules with the sound off cost about 2 ms of script per frame (p95 2.7 ms, measured
  2026-12-18 at 1920 x 1080). Painting cost is unknown: the test browser gave 2 frames in 1.5 s while
  reporting itself visible, so its frame rate can't be trusted. Use a normal browser window.
- Print the WebGL renderer name with every result; the test browser picked the RTX.
- One shared WebGL canvas, cut into regions at the place of HTML boxes, not one canvas per module.
- Loading images and models, and compiling shaders, also counts as a freeze: do it before it's needed.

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
| LFO | Signal generator with a round scope tube (built, section 14) | Big speed dial, the spot on the tube |
| ENVELOPE | Monitor under a deep hood (built, section 14) | Pull the curve itself |
| VOLUME FOLLOWER | Paper chart recorder (built, section 14) | Watch the pen |
| REVERB | Deep blue games console with a glowing core | Open the lid to make the room bigger |
| DELAY | Guitar pedal | Stomp to switch the echoes on and off |
| FILTER | 1U rack unit from a Taiwanese factory | One huge, heavy cutoff knob |
| CHORUS | Translucent candy plastic, turn-of-the-millennium | Thumbwheel |
| DRIVE | Cast iron slab with bolts (built, section 12) | Push the needle into the red |
| PITCH SHIFTER | Karaoke unit | Big up and down keys |
| FREEZE | Ice-blue handheld organiser | Tap the screen to catch a moment |
| MULTI-FX | DJ effects unit with a touch pad | Drag a finger across the pad |
| EQ | Hi-fi graphic equaliser | Sliders, dancing bars |
| COMPRESSOR | Grey studio box, yellowing label tape | Needle that ducks |
| Mixer and master | Two-channel scratch mixer grown wide | Faders; a crossfader |
| VIDEO (new) | Slab of black glass (built, section 13) | Drag the picture to scratch |
| TURNTABLE (new, maybe) | Direct-drive deck with a pitch slider | Scratch a sample with the mouse |

**Ways to make them feel like a pile of real gear:** different scales and thicknesses, scuffs and
price stickers, mismatched plugs (jack, RCA, mini-jack), cables with weight, modules resting on each
other, power lights that come on one after another, small mechanical sounds (off by default).

**Range of looks (decided):** bodies are free, and should feel like gear from different eras and places
while staying in our own style. 8-bit LED screens are common but not on everything: some modules should
be very basic and analogue, with a needle, a printed scale or just a lamp. Plain names stay on all.

**Order:** DELAY all the way to finished, then one per family to find the shared rules, then the rest.

### What "done" means for one module
1. **Body:** you can tell what object it is at a glance, with its name hidden.
2. **Gesture:** its one special touch works and changes something useful.
3. **Light:** its screen, needle or lamp shows what the sound is really doing.
4. **Controls:** every old parameter is there with the same id; drag, fine, reset, wheel, keys, tooltip and
   value readout work as before. Labels are sharp at 100% and 200% display scaling.
5. **Studio:** cables, undo, drag to move, lessons, selection and old saves work. Two of them side by side work.
6. **Comfort:** works with the keyboard alone and with `prefers-reduced-motion`.
7. **Cost:** within its share of the frame budget, and nothing drawn while it's off screen.
8. **Source:** the script that makes it is in the repo, so it can be made again; licences are noted.
9. **The user has played it** and is happy with it.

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

## 6. Order of work (agreed 2026-12-18)
1. **Draw test:** the DELAY pedal, three ways, in `lab/` (section 9). The user picks one.
2. **DELAY finished** in the studio, by the list in section 4.
3. **VIDEO, first version,** built in the chosen style: load, play, scrub, loops, cue points, pixel look,
   knob cables.
4. **Inkblot** listening to the rack; large view and second window.
5. **Modules family by family,** a few per session.
6. **TURNTABLE**, crossfader, clip blending, recording picture and sound.

## 7. Decisions (with the user, 2026-12-18)
| Question | Decision |
|---|---|
| What first? | Finish one existing module, before any video work |
| Space | Loose gear of any shape and size, not panels on rails |
| View | Mostly frontal with a slight side: a **shifted** view. Fronts stay flat, labels straight and knobs round; a strip of side and top shows and knobs stand up. Same angle for every object, so it can be dragged anywhere. Objects are not turned |
| Look | Free bodies from different eras and places, in our style. LED screens common, not everywhere |
| Blender | Planned for, scripted by Claude. Installing it still needs the user's OK |
| First module | DELAY as a guitar pedal |
| Footswitch | Echoes on / off; the last echoes ring out. Not tap tempo: DELAY follows the rack's tempo, so tapping would change drums and sequencers too |
| Computers | This laptop's Radeon is the target; the RTX is a bonus. No version for older machines |
| Video material | Short clips (under a minute), a part picked from a long video, and pictures it generates itself |
| Inkblot | Only when asked for: small on its own module, one button for large, full screen or a second window |
| DB-4 | Stays as it is, as the reference |
| How modules are drawn | **C, mixed:** a picture of the body from Blender, with knobs, footswitch, lamp and cables live in three.js, and labels, screens and the knob you grab in HTML |

Parked until there is something to look at:
- How much side and top shows, and where the light comes from: try it in the draw test.
- What replaces the rails behind loose gear (a wall, a board, cloth), and whether objects may overlap.
- Whether the mixer and master get a body too: yes, see section 21.

## 8. References to look at (for feel rather than copying)
Found by search and not tried out yet.

Drawing modules
- [Reason's Rack Extension docs](https://developer.reasonstudios.com/documentation/rack-extension-sdk/4.3.0/jukebox-readme): moved from 3D to high-resolution 2D panels
- [Plugin panels made in Blender](https://community.native-instruments.com/discussion/165/gui-design-adventures-in-blender/p20): how others work
- [Baked light in three.js](https://maverickframe.com/blog/baked-lighting-three-js/): render light once, paint it on the model
- [One canvas, many scenes](https://threejs.org/manual/en/multiple-scenes.html): HTML boxes mark where each scene is drawn
- [Clearcoat example source](https://github.com/mrdoob/three.js/blob/master/examples/webgl_materials_physical_clearcoat.html): car paint and lacquer
- [3DSynth](https://github.com/lnardon/3DSynth), [minimoog.js](https://github.com/kevin-chau/minimoog.js): playable 3D synths in the browser

Video and the inkblot
- [Resolume, video clips](https://resolume.com/support/en/7.18/video): cue points, clips stretched to beats; [beat snap](https://resolume.com/support/en/clips)
- [Roland P-10](https://cdm.link/2008/03/13/edirol-p-10-record-playback-mjpeg-on-removable-sd-cards/): 2008 video sampler, 12 pads and a small screen
- [EYESY](https://www.critterandguitari.com/eyesy): five knobs whose meaning changes per visual
- [Hydra](https://hydra.ojack.xyz/docs), [Butterchurn](https://github.com/jberg/butterchurn): feedback pictures driven by sound
- [WebCodecs](https://developer.mozilla.org/docs/Web/API/WebCodecs_API): decoding video frames in the browser

Objects: OP-1, TP-7 and Pocket Operators; MiniDisc, Discman, Walkman and CLIE; PS1, PS2 and first Xbox
shells; SL-1200, Numark scratch decks, two-channel scratch mixers.

## 9. First job: the DELAY pedal, three ways
**Done 2026-12-18. The user picked C, mixed.** Results at the end of this section, the next job in section 10.

Goal: choose how modules are drawn, from evidence. Everything stays in `lab/`; the studio doesn't change.

**The object.** A chunky cast-metal pedal in DELAY's deep teal, lightly scuffed, an invented maker. Five knobs
(echo time, repeats, brightness, left / right, amount), a small LED screen showing the echoes as now, a
lamp, a round metal footswitch, the in and out sockets on the front. It says DELAY.

**Steps**
1. Ask the user to OK installing Blender (say which version, where from, how big and where it goes).
   If the answer is no, do B without it and say what's missing.
2. `lab/pedal.html`: today's DELAY panel and A, B, C next to each other, all on one set of parameters, with a
   real `Delay` and a short test sound. A shared layout file gives every version the same positions.
3. Put the existing `<hb-knob>` on top, without its drawn cap, as the thing you grab. The picture
   underneath follows the parameter. Labels are HTML text in all three.
4. Build the three:
   - **A. Pictures:** Blender renders body, shadow, footswitch up / down, and a strip of frames per knob type.
     A strip, not one turning picture, so the highlight stays put while the knob turns.
   - **B. Live 3D:** vendored three.js, one shared canvas, real light.
   - **C. Mixed:** A's body, with knobs, lamp glow and reflections drawn live.
5. Footswitch: on / off in the lab page only. In the studio it becomes a new parameter that defaults to on,
   so old racks sound the same, and it closes the input so the last echoes ring out.
6. A "20 pedals" switch and a frame-time readout, then measure.

**The shifted view.** Use a parallel (orthographic) camera at a slight angle, then straighten the picture so
the front is exactly flat again. Light stays correct, and it's the same picture at any position. In three.js
the same correction goes into the camera's projection. Make side and top amounts adjustable in B.

**Measure** in a normal browser window, sound running, nothing else busy, once on each graphics chip. For
today's panel, A, B and C, with 1 and 20 pedals: script time, time between frames (median and p95), longest
freeze, size on disk, memory for images. Also note the work each took, and the work to change a colour.

**Judge** with the user: does it look like an object, are labels sharp at 100% and 200% scaling, how does
the knob feel, do cables look plugged in.

**Done when** the page works with mouse and keyboard without console errors, the numbers and the work per
version are in a table here, the user has picked one, and it's committed. If two are close, take the one
with less work per module: there are 22.

### Results (2026-12-18)
`lab/pedal.html` shows all of them, with sound, a "move all" switch and a view slider for B. The model is
`lab/pedal/make_pedal.py` (Blender 5.2.6 in `C:\Users\ursad\Tools\blender-5.2.6`); it writes the pictures for
A and C and the shapes for B and C, so all three are the same object.

20 pedals, Chrome window of 1904 x 985 at 100%, sound running, on the 75 Hz external screen, where 13.3 ms is
a perfect frame. Milliseconds, median / p95 of 240 frames, one run each:

| | Today | A pictures | B live 3D | C mixed |
|---|---|---|---|---|
| Radeon, still: between frames | 13.3 / 13.5 | 13.3 / 13.4 | 13.3 / 13.4 | 13.3 / 13.4 |
| Radeon, every knob turning: between frames | **26.7 / 40.1** | 13.4 / 26.7 | 13.3 / 13.5 | 13.3 / 13.5 |
| same, script only | 1.7 / 2.0 | 2.4 / 2.8 | 3.3 / 4.1 | 3.9 / 4.7 |
| same, worst frame | 53 | 27 | 27 | 27 |
| RTX, every knob turning: between frames | 26.7 / 39.9 | 13.3 / 13.4 | 13.3 / 13.4 | 13.3 / 13.4 |
| Radeon, no frame limit, every knob turning | 27 | 12.7 | 9.9 | 10.5 |
| Files for this module | none | 1.3 MB | 0.4 MB | 0.5 MB |
| Pictures in memory for this module | none | 37 MB | none | 3 MB |
| three.js, once for the whole rack | none | none | 2.3 MB | 2.3 MB |
| Changing the body colour | edit one line | render body again, 12 s | edit one line | render body again, 12 s |
| Changing a knob's look | edit CSS | render its sheet again, 30 to 50 s | edit the material | edit the material |

With one pedal there is no difference: all hold 75 fps on both chips.

What it says
- Speed doesn't decide it. All three keep up, and all are faster than today's panels when everything moves.
- The two chips score nearly the same, so in this test the limit is the browser painting labels, rings and
  screens, not the 3D. Simpler rings would help every version.
- The first time A's pictures appeared on 20 pedals there was one gap of about 0.2 s, longer than the 50 ms
  allowed. Pictures must be decoded before they're needed. B and C ran later in the sequence, so their
  first-time gaps (53 and 14 ms) can't be compared fairly.
- A's 37 MB is mostly knob sheets. Sharing a few knob types between modules would keep it down; 22 modules
  with their own would need about 800 MB.
- A's knobs turn in 100 steps of 2.7 degrees. B's and C's turn smoothly.
- B has no worn paint: that comes from Blender and would need its own texture work per module.
- Labels are sharp at 100% and 200% in all three, because they are HTML.

Work: the shapes, layout and controls were shared, and were most of it. Each new module needs its own shapes
in every version. After that A needs the longest renders (2.5 minutes for everything), B needs materials tuned
by eye to come near the Blender look, and C needs one body picture and reuses the live knobs.

Not measured: the graphics chip's own time, memory on the graphics chip, the laptop's own screen at 165 Hz, and
the pedal inside the full studio.

**Claude's recommendation: C.** It has the rendered body with its wear and soft shadows, knobs that turn
smoothly, and the smallest cost per module after B.

## 10. DELAY finished in the studio (built 2026-12-18, results at the end)
Goal: the pedal replaces DELAY's panel in the studio and passes the list in section 4. Other modules keep
their panels, so old and new stand side by side.

1. **Move the parts out of the lab:** three.js, the model script, the pictures and the live drawing get a
   permanent place that any module can use. The lab page keeps working from there.
2. **One renderer for the rack,** copying into a small canvas on each module, between its picture and its
   labels. (The plan was one canvas for the whole rack, but then modules couldn't overlap, dim or be dragged
   as one thing.) It draws only what changed.
3. **Footswitch:** new parameter `on` for DELAY, on by default, so old racks sound the same. Off closes the
   way into the echoes, the plain sound carries on and the last echoes ring out. Not movable by cables.
4. **Fit:** the pedal's own size on the rack's grid. Its sockets are the studio's sockets, so audio cables,
   knob cables and lessons find them. The small random tilt of panels has to go for pedals, or turn the live
   parts along with the picture.
5. **Load first:** decode pictures and compile shaders before the first pedal appears; no pause over 50 ms.
6. **Without WebGL** the module must still be playable, with plain knobs.
7. **Measure in the full studio** on both chips, sound running, with several pedals among other modules.

### Results
`devices/bodies/delay.js` is the module, `live.js` / `live-worker.js` draw the moving parts. Checked by mouse and
keyboard: knobs, footswitch, cables in and out, an LFO on a knob, dragging, undo, removing, racks saved before the
pedal (the taller pedal pushes neighbours down), and plain knobs while the graphics driver is gone. With the
footswitch off the echoes fell from 0.012 to 0.00002 in 5 s while the plain sound carried on.

22 modules, sound running, Chrome window of 1904 x 985 on the 75 Hz screen. Milliseconds between frames, median /
p95 of 300 frames, first of two runs:

| | Radeon, before | Radeon, now | RTX, before | RTX, now |
|---|---|---|---|---|
| 8 DELAYs, still | 13.3 / 13.4 | 13.3 / 13.5 | 13.3 / 13.5 | 13.3 / 13.4 |
| 8 DELAYs, every knob turning | 26.6 / 26.8 | 13.3 / 13.5 | 26.9 / 53.3 | 13.5 / 26.8 |
| same, script | 2.2 / 12.4 | 2.2 / 10.5 | 5.8 / 23.7 | 2.9 / 18.8 |
| longest gap when the first DELAY is added | 67 | 14 | 67 | 27 |

- The second run was noisier for both versions (the computer was in use): 40 / 53 before and 27 / 40 now on the
  Radeon, 27 / 40 now on the RTX; the RTX run of the old version gave no result.
- Script p95 is above the 5 ms budget, before and now: the module screens cause that, not the pedal.
- Drawing on the page itself froze it for 0.6 to 1.2 s at startup (graphics context, shaders). That is why the
  drawing lives in a worker. What is left at startup was there before.
- Not tested: the laptop's own screen at 165 Hz.

Also fixed: longer values under a knob pushed other knobs aside (up to 80 px). Readouts no longer take up width.

Still to look at with the user: how much the paint is worn, how much side shows, lamp brightness, and whether
the glowing rings around the knobs stay.

## 11. Makers: an identity for each device (user's direction, 2026-12-18)
The worn paint with bare metal showing on DELAY is a keeper, and DELAY is the template for what follows. The
user wants each device to have its own branded identity: bespoke lettering (no default-looking fonts) and
graphics such as lines, bars, squares or triangles that suit the device. Think of the rival corporations in
cyberpunk and EVE Online. Futuristic devices stand beside old-school ones: thick metal, analogue, unhackable.

How it works:
- The wordmark and graphics are our own vector drawings, printed on the body in Blender, so they chip and wear
  with the paint. Knob labels, the module number and readouts stay HTML: sharp, and readable first.
- The device keeps its plain name (DELAY). The maker's name is a small extra and never replaces it.
- A maker is a small kit: lettering, mark, one graphic idea, colours, materials, and how it treats wear.
- DELAY's graphic: one bar printed again and again, each thinner and fainter, like its echoes.

How many (user, 2026-12-18): about 6 to 10 makers, so some devices visibly belong together and share an
identity and a colour scheme.

### Built 2026-12-18
- `tools/lettering.py` draws every letter from a few strokes; a maker's style in `devices/makers/makers.json` sets
  weight, width, corners, cuts, slant and wobble. It writes two fonts per maker (label and display) and gives the
  same outlines to Blender.
- DELAY's maker is **Sundvakt**, coastal signal works: letters that dissolve into lines, stripes that thin out
  towards OUT, and a signal line into ECHO TIME. All printed on the body through `print` in its `layout.json`, so
  it chips with the paint. The lamp moved to the top to make room for the name.
- `lab/makers.html` sketches eight makers with all 22 devices: Sundvakt (DELAY, REVERB, DRONE), Grundwerk (DRIVE,
  COMPRESSOR, EQ), Vantis Orbital (PITCH SHIFTER, FREEZE, MULTI-FX), Pokko (DRUMS, LEAD, ARPEGGIATOR), Depot 44
  (SAMPLER, SEQUENCER, NOISE), Rattle & Son (TEXTURE, FILTER), Casa Lumen (POLY SYNTH, CHORUS), Institut K
  (ENVELOPE, LFO, VOLUME FOLLOWER).

A quick web search found no music brand with these names, except that Rattle & Son wasn't looked up.

**Agreed 2026-12-18:** the user wants to build on these eight makers. Every new body starts from its maker's
lettering, colours and graphic idea.

## 12. DRIVE by Grundwerk (built 2026-12-18)
The opposite of DELAY on purpose: a thick casting with a bolted plate, raised iron letters, steel knobs, no
screen and no glowing rings. Paint is gone along the edges of the plate.
- A needle meter shows how hard the distortion is being pushed. Around 0 dB it starts to bend the sound; the
  red part is clearly distorted. The needle rises quickly and falls slowly.
- TYPE is a pointer that turns to printed names: warm, tube, hard, fold. The chosen one turns yellow.
- Two cells wider than the old panel. The rising blocks from the sketch in `lab/makers.html` are not on it:
  the needle took their place.

Shared now, so the next body needs only its own folder, a short face file and its own shapes: `make.py` (Blender),
`body.js` (picture, knobs, sockets, footswitch), `live.js` + `live-worker.js` (moving parts), `bodies.css`.

Measured like DELAY: 22 modules, 4 DELAY and 4 DRIVE, 1904×985 at 75 Hz (13.3 ms is the best possible), two
runs. Typical time between frames, "before" being the last version with the old DRIVE panel:

| | Radeon before | Radeon now | RTX before | RTX now |
|---|---|---|---|---|
| One knob turning on one module | 13.3 | 13.3 | 13.3 | 13.3 |
| All their knobs turning | 26.6 / 26.7 | 13.3 | 26.7 / 13.4 | 13.3 |
| Longest gap when the first DRIVE is added | 80 / 40 | 14 | 53 / 67 | 15 |

The first module with a drawn panel still costs one gap of 67 to 80 ms, now that DRIVE no longer takes it.

Found on the way: DRIVE's TYPE and the LFO's SHAPE went back to their first choice whenever a rack was loaded.
The saves were right, only the loading dropped them. Fixed.

## 13. VIDEO by Vantis Orbital, first version (built 2026-12-18)
Black glass on a thin metal tray, hairlines and triangles, a 160 × 90 LED picture with the clip's sound drawn
under it, eight pads with little pictures.
- **Clip:** copied once into small pictures (160 × 90, 25 a second) plus its sound, up to a minute; a longer video
  gives its first minute, over 10 minutes is refused. Kept in the browser like recordings (about 50 MB for 28 s),
  so it is there after a reload and comes back with undo. The original file is never changed or kept.
- **Reading:** ordinary MP4 and MOV (H.264) are decoded straight from the file in a worker (`kit/clip-worker.js`).
  Everything else the browser can play (WebM, clips turned on their side) is played through quickly and copied.
- **Playing:** one playhead for picture and sound in `kit/worklets/clip.js`: any speed from −2 to 2, loops, jumps at an
  exact time, scratching. Each jump is a short crossfade. Pitch follows the speed, like tape.
- **FIT TO** changes the speed so one loop lasts 1 beat to 4 bars, and starts it again on the beat.
- **Loop:** runs between two cues, picked with LOOP FROM and LOOP TO, in either order; a knob cable can switch them. Moving
  a cue moves the loop. LOOP switches between the loop and the whole clip. SET TEMPO gives the rack the loop's tempo (4 beats, 2 bars…, whichever is nearest 100 bpm;
  pressed again: half or double time) and turns FIT TO on, so the loop stays exactly on the beat.
- **Cues:** A to H, flags on the sound in the screen. DROP CUE (or a double click on the sound) adds one, and the first two
  become the loop; FIND CUES puts the free ones on the strongest start of a sound in each eighth of the clip. Drag a flag to
  move it, right click takes it away. Pads or keys 1 to 8 jump, Shift + click (or Shift + key) moves a cue to where you are.
  A jump inside the loop stays in it; outside, a loop of the same length plays from there. JUMPS lets the beat do it, in order or at random.
- **Picture:** light, pixel size, seven colour looks, mirror, trails. After three strong flashes in a second the
  picture may only change slowly: fast flashing can trigger seizures. Always on. Tried with full black/white
  flashing at 2 to 25 a second: up to 3 a second passes, anything faster is steady after the first second.

Measured in Chrome, 1904×985 at 75 Hz, 22 modules with VIDEO among them, the user's 28 s clip in 1080p:

| | Radeon | RTX |
|---|---|---|
| Frames with the clip playing (median / 95%) | 13.3 / 13.5 ms | 13.3 / 13.9 ms |
| The same with every picture knob in use, jumping | 13.3 / 13.4 ms | 13.3 / 13.5 ms |
| Reading the clip while the rack plays | 3.7 s | 2.0 s |

All 701 pictures were compared with the original file: the same. The sound starts and peaks at the same times.
The first version only played the video through: 21 s, and some pictures were wrong or missing.

Not there yet: cues from a SEQUENCER, the picture as a source for knob cables, choosing a part of a long video,
blending two clips, a large view, recording picture and sound. HEVC clips were not tried.

## 14. Institut K: LFO, ENVELOPE, VOLUME FOLLOWER (built 2026-12-18)
The first whole family in one go. Pale chipped enamel on a dark steel case, a ruler along the bottom edge, bakelite
dials, one red dial per module for the knob that matters most, bat switches, a red jewel lamp that glows with the
movement. The lower half is the same on all three: four sockets on graph paper, each with its amount and the name of the knob it moves.
Each shows its movement differently:
- **LFO:** a round oscilloscope tube with a smooth green trace. SHAPE points at small drawings, the speed dial has a scale.
- **ENVELOPE:** an LED monitor. Its curve can be pulled: the top for ATTACK, the bend for DECAY and SUSTAIN, the end for RELEASE.
- **VOLUME FOLLOWER:** no screen. A pen writes the loudness on paper that runs between two rollers.

All three are 13 cells high instead of 18, so racks have more room. Old racks keep every module where it was.

New shared pieces: `toggles` (bat switches) and jacks with a `slot` (knob cables) in `layout.json`, the knob style `dial`,
`bodies/institut.py` (case) and `bodies/institut.js` (names around a knob, lamp). A maker's second module now costs a
layout, a few shapes and a short face file.

22 modules, nine of them from this family, sound running, Chrome 1904 x 985 at 75 Hz, one run. Milliseconds between frames, median / p95:

| | Radeon, before | Radeon, now | RTX, before | RTX, now |
|---|---|---|---|---|
| Everything running | 13.4 / 26.8 | 13.3 / 13.5 | 13.3 / 13.5 | 13.3 / 13.5 |
| and every knob of the nine turning | 26.6 / 40 | 13.3 / 26.6 | 26.5 / 26.9 | 13.3 / 26.6 |

## 15. Pokko: DRUMS, LEAD, ARPEGGIATOR (built 2026-12-19)
The toy family. Puffy coloured plastic on a cream tray (coral, sky blue, mint), big round corners, raised cream
names, a smiling mark and three arcs in the corner. Where the paint is worn, cream plastic shows instead of metal.
Knobs are eight-petal flowers; knobs with a few named positions are yellow drops that point. Switches are little
balls on a stick. Same size on the rack as before, so saved racks keep their layout.
- **DRUMS:** 96 gum keys that light up in their drum's colour. The round pads play a drum by hand and flash with the
  pattern. The face sleeps until the beat runs; then the kick opens its mouth, the snare makes it blink, the hi-hat
  moves its eyes. KIT has its names around it.
- **LEAD:** the touch strip is the biggest thing on it; the note names sit at its foot. SOUND is the big pink knob.
- **ARPEGGIATOR:** one wide screen with the running notes. ORDER has a little drawing per direction, so the direction
  pad from section 4 was not needed. Under its socket it says what it plays.

Measured like the others: 22 modules, 9 of them Pokko, 1904×985 at 75 Hz, one run. Milliseconds between frames,
typical / slowest 5%:

| | Radeon before | Radeon now | RTX before | RTX now |
|---|---|---|---|---|
| Playing | 13.3 / 13.5 | 13.3 / 13.5 | 13.3 / 13.5 | 13.3 / 13.9 |
| All their knobs turning | 13.4 / 26.8 | 13.3 / 13.5 | 13.4 / 26.7 | 13.3 / 13.4 |

While all knobs turn there is a single gap of 120 to 190 ms, with the old panels as well; its cause was not looked into.

## 16. Grundwerk: COMPRESSOR and EQ (built 2026-12-19)
With DRIVE, the second whole family. Same casting, bolts and iron letters; COMPRESSOR in machine green, EQ in red
primer. Neither has a screen: Grundwerk doesn't make them, so what the old screens showed had to move into the metal.
Same size on the rack as before.
- **COMPRESSOR:** the needle rests on 0 at the right and ducks to the left by the decibels it is turning down right
  now. Small amounts get more room on the scale. Its number is on a strip of old label tape.
- **EQ:** three heavy sliders, 78 px of travel, that move exactly with the mouse; where they stand is the curve. MID PITCH
  is a knob. The bulb over each slider glows with how much sound there is in its part (the middle one follows MID PITCH).
  The old screen's detailed picture of the sound is gone.
- **Sliders** are ordinary knobs to everything else: cables, undo, wheel, keys, double click and lessons work as before.
  Their shadow is drawn live, because it moves.

Measured like the others: 22 modules, 6 EQ and 3 COMPRESSOR with sound going through them, 1904×985 at 75 Hz, one run.
Milliseconds between frames, typical / slowest 5%:

| | Radeon before | Radeon now | RTX before | RTX now |
|---|---|---|---|---|
| Playing | 13.3 / 13.4 | 13.3 / 13.5 | 13.4 / 26.8 | 13.3 / 13.5 |
| All their knobs and sliders turning | 26.6 / 26.8 | 13.4 / 26.7 | 40 / 53.4 | 13.4 / 26.8 |

A single gap of 160 to 280 ms while playing showed up before and after alike; its cause was not looked into.

## 17. Sundvakt: REVERB and DRONE (built 2026-12-19)
With DELAY, the third whole family: enamelled steel with brass fittings from a ship. Same size on the rack as before.
- **REVERB:** a sonar behind a riveted porthole; its rings run on over the whole body and thin out. The middle of the
  screen is the moment a sound goes in, further out is later: the glow is the reverb dying away, orange rings are the
  echoes, white sparks are the shimmer, a faint ring marks every 5 seconds. A ping runs outwards (not with reduced
  motion). The picture is made anew only when a knob moves (0.04 ms a frame, 0.6 ms while one does).
- **DRONE:** a tall signal box: big pitch dial, its creature behind brass, and a foghorn whose slats thin out like the
  maker's sun. Four colours of buoy paint (red, blue, green, ochre) go round with the number, matching the creatures.
- DB-4 keeps its own panels and the old reverb screen.

Measured like the others: 22 modules, 6 DRONE and 2 REVERB, 1904×985 at 75 Hz, one run. Milliseconds between frames,
typical / slowest 5%:

| | Radeon before | Radeon now | RTX before | RTX now |
|---|---|---|---|---|
| Playing | 13.4 / 26.7 | 13.3 / 13.5 | 13.4 / 26.7 | 13.3 / 13.4 |
| All their knobs turning | 40.1 / 53.4 | 26.7 / 40.1 | 40 / 53.4 | 26.7 / 40.1 |

**Open: one hitch per visit.** Once after loading, adding a module holds the picture for 120 to 200 ms. Before this
family it came with the second module added, now with the first. Loading the 3D parts isn't the cause (that was done
seconds earlier), and no script runs long meanwhile. Not found yet; probably the same gap as in sections 15 and 16.

## 18. The last ten (built 2026-12-19)
Every module in the studio now has a body. All ten kept their size on the rack and all their settings.
- **Rattle & Son** (tin, painted twice, mended): **TEXTURE** is a cassette player; the screen is the cassette's label and
  the reels turn while it plays. Its knobs come from four different machines. **FILTER** has one huge knob for the cutoff.
- **Casa Lumen** (walnut, wine-red lacquer, brass): **POLY SYNTH** is a home organ with ivory keys; attack, decay, sustain
  and release are drawbars. **CHORUS** is a small cabinet with an oval window.
- **Depot 44** (army paint over red primer, stencils): **SAMPLER** is a field recorder with a big red button, **SEQUENCER**
  a board of rubber keys that light up, **NOISE** a pocket weather radio with its aerial folded in.
- **Vantis Orbital** (black glass): **PITCH SHIFTER** has two keys that move it one semitone, **FREEZE** a block of ice that
  glows while it holds, and the screen of **MULTI-FX** is a pad: sideways for speed, up and down for mix.

Measured like the others: 22 modules, one of each but VIDEO, 1904×985 at 75 Hz, one run. Milliseconds between frames,
typical / slowest 5%:

| | Radeon before | Radeon now | RTX before | RTX now |
|---|---|---|---|---|
| Playing | 13.3 / 13.5 | 13.3 / 13.8 | 13.3 / 13.9 | 13.3 / 13.9 |
| All knobs of the ten turning | 26.7 / 40.1 | 13.3 / 13.5 | 13.4 / 26.7 | 13.4 / 26.7 |

The hitch from section 17 is still there (80 to 120 ms, once, at the first module added).

## 19. Tapping the beat (built 2026-12-19)
TAP on DRUMS: four taps or more along with what you hear, the first on the "one". The drums keep quiet meanwhile. When the
taps stop, the rack takes their tempo, so the 16 steps last four taps, and the pattern starts on the "one". If a VIDEO is
playing, the taps teach it its beat (corrected by the hits in its sound) and it goes into SYNC; it plays on without a jump.

Checked with a made-up clip of 93.4 bpm and taps up to 60 ms late: found 93.4, drums within 3 ms of the clip. The test
video: tapped at 131.5 and 128.7 bpm, both times it found 130; tapped at half speed it found 65.
The pattern is always 16 steps: tapping sets how long they last, not how many there are.

## 20. BEAT REPEAT and CROSSFADER (built 2026-12-19)
- **BEAT REPEAT** (Sundvakt, "everything repeats and fades"): catches a slice on the beat and repeats it, by itself at the end of every
  few beats or bars, or by hand with the big key (held, or a short click to keep it on). The porthole is one bar, like a clock.
- **CROSSFADER** (Grundwerk): the first module with two inputs. The left half of the panel takes a cable for A, the right half for B.
  SWEEP crosses over by pitch instead of loudness; SWAP jumps to the mirrored position in time with the beat. A splitter wasn't
  needed: Shift-dragging an OUT already sends a sound to several places.

Checked offline, sample by sample: repeats land within a sample of the grid, also when the slice size changes halfway, and cuts make no clicks.

## 21. The mixer desk (built 2026-12-19)
A desk by Grundwerk instead of the flat white card. Upright channels side by side, because volume wants to go up and down: socket, reverb, pan,
MUTE (a key that sinks in and lights up), fader, level meter, and white tape with the names of what's plugged in. Seven fit next to each other;
the eighth starts a second bank. Below: the reverb bus and the master, with two needle meters, a CLIP lamp, TONE and a red volume fader.
New: the cable in a channel's socket can be dragged off, to another channel, an effect, or nothing.

The master's needles show loudness with 0 at about -12 dB, CLIP lights when the output passes 0.98.
Cost: under 0.01 ms per frame on the page, with 16 channels.

## 22. The top bar and the module list (built 2026-12-19)
The bar is one long Grundwerk plate with raised letters; the window shows as much of it as fits, plus its right end as a second plate. Keys sit in
openings with a steel rim: down under a finger, halfway while they're on, with a small lamp. KEY, TEMPO, SWING and the scene's sound are modelled knobs.
The list shows every module as a steel front with a small picture of the real thing (rendered from its body, knobs included). Category names are
embossed label tape; what's still locked is a blank front, screwed shut. The bar now fits windows down to 1280 px wide.

## 23. The last of the tactile pass (built 2026-12-19)
- **Vantis keys** (VIDEO, MULTI-FX, FREEZE's GRAB AGAIN, PITCH SHIFTER) are caps of dark glass that sink in and stay halfway in while they're on.
  VIDEO's cue pads stand out of their frames and go down too, also when they're played with the keys 1 to 8.
- **Switch sounds**: a knock for keys, a deeper one for footswitches and the module list, two quick touches for levers, a plug going in and out, a faint tick
  for every position of a stepped knob. Cue pads, drum names and the keys of POLY SYNTH and SAMPLER stay silent: they play something themselves.
  SWITCH SOUNDS next to the scene turns them off.

## 24. Light (built 2026-12-19)
From the impressionists: light is laid down in separate strokes of unmixed colour, shadows are blue and violet instead of black, and the same place looks
different as the light goes on (Monet's haystacks).
- **On the gear:** the fire, the bulbs or the sun light every module from where they are: strokes run round the lamp and get fewer with distance, edges that
  face it shine. Screens throw their own colour on their surroundings. A siren on the street passes over the rack in red and blue.
- **In the lens:** rays, a streak, a bit of rainbow and pale ghosts on the line through the middle; fainter while a module covers the lamp.
- **Music:** lows, middles and highs each move their own strokes, a hit runs over the rack as a ripple, highs make metal glint. Harmony sets a colour: related
  chords (circle of fifths) get related colours. Measured against the last ten seconds, so quiet pieces count as much as loud ones.
- **Over minutes:** after about four minutes of music the place has changed: northern lights over the camp, coloured clouds and more lit windows in the city,
  deeper colour over the sea. It fades after about a minute of silence.
- LIGHT next to the scene sets how much, 0% turns it off. Reduced motion: the light stands still.

Cost per picture (30 a second, RTX 5060, 22 modules): 1.5 to 2.7 ms without, 2.5 to 4.3 ms with light. The page's own frames stayed the same (12 ms typical,
22 to 24 ms slowest 5%). The Radeon has not been measured.
