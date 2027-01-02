# Roadmap (draft, open for debate)

What all of it is for, and what to ask of anything new: `docs/heart-of-the-game.md`.

## Feedback from YouTube (2026-12-26)
What the first players said, and what came of it.
- [x] "Once I made a jar I couldn't open it": OPEN was only visible with the mouse on the lid. It always is now, and a double click anywhere on the jar opens it
- [x] "Lacks a search": it was folded away with the module list on most laptops. A lens on the folded list, the / key, and it knows what musicians call things (kick, mic, oscillator, sidechain)
- [x] "Save projects as files, and exporting": SAVE / LOAD (a file with its recordings) and REC (a WAV)
- [x] "A solo toggle on the tracks"
- [x] A shelf for jars: a filled jar goes there and the rack stays, so one can clear it and build the next vibe; name them, click or drag them onto the rack together, SWAP WITH RACK does what INTO A JAR did (2026-12-26)
- [x] Jars you can go into: OPEN takes you inside, CLOSE THE JAR records it again by itself, COPY makes another one to vary a little (2026-12-27). The way there: the user wants to build songs from jars as sections, duplicated and slightly changed
- [x] The jar shelf as a song (2026-12-27): PLAY goes through the jars from left to right, echoes ring over the joins; jars are moved, copied and opened right on the shelf. The user wants it simple: copying is repeating, the order is the song. Asked for by a player on YouTube too. Wait for how it feels before adding anything (perhaps: jars that stand aside, one change made in all the later ones, playing the shelf live and keeping it)
- [x] Jars as homemade jam (2026-12-27, the user's idea): a label with the name large and what it contains, six shapes, eight papers, painted with the brush; the whole shelf goes along in save codes and files. Wait for how it feels before adding to it
- [ ] Beside it, for another feel in the hand: a sequencer with a timeline, clips to copy and drag, and a piano roll inside them (the user, 2026-12-27). Not planned in detail yet

## Automation: wires that press buttons (planned with the user 2027-01-02)
Small boxes that sense, wait, decide and press, as in Oxygen Not Included: a sequencer made of events instead of bars. The plan, its reasons and what is open: `docs/automation.md`
- [x] Wires and buttons: signals on the clock, a wire that ends in a glass hand, TIMER, MUTE and SOLO as the first buttons (2027-01-02). Reaction awaited
- [ ] A chain: wires that hold notes and press keys, SOUND SENSOR, BAR SENSOR
- [ ] The sleep machine, all night, with a dark screen
- [ ] LOGIC, MEMORY, SLOW HAND: a sequencer of one's own
- [ ] The BUILDER, which has to clear away as it grows

## The Wee Piper (2026-12-29)
Two Pipers and a Horse as a battle: a tiny piper, a huge fight, and what is played is the story. No winning, no score. `docs/wee-piper.md`
- [x] A page of its own, `piper/`, with only the sound engine and the modules it plays (2026-12-30)
- [x] Pipes that follow the two sticks, close up (2026-12-30)
- [x] The wall: a sleepy piper in the snow, a pipe and an eye for each stick (2026-12-30)
- [x] The wall as the opening shot: a hush, a first note that wakes the fort, one long pull-out to a silhouette and the title (2026-12-30). Reaction awaited
- [x] The art direction is clay and stop-motion, on the wall and in the battle, with a fort built by hand (2026-12-30)
- [x] A drummer who follows him and shouts "Horses!": riders wait on a knoll, a door opens in the wall of tin, and the fiddle sends them. Choosing the moment is the skill, and no moment is wrong (2026-12-30). Reaction awaited
- [ ] More calls (hold, forward, hush), a battle that goes through gathering, press, turn and break, the player's own phrase as the signal; the drummer as the teacher on the wall
- [ ] The teacher as somebody one sees, and a morning song of its own
- [x] First playable sketch, as a demo in the list. Tested with a made controller only
- [x] Second version after they played it: rolls on through gaps, four places on the arrows, stillness, buttons that call things, fuller beats, depth of field, weather, lettering of its own. The glen is the gathering before the fight, the keep the clash, a crash per pitch
- [x] Third version, after "super fun to play with": from far away it is a slab of earth on a table by candlelight (R1; it opens and ends there), a dog that sings along, a thumb out of the sky, sparks, a tin on the lens, triggers and light bar, and the words are a lay now
- [ ] After the user has played that: how it feels in the hands, loudness of drums and tin, what to keep of a song; then real bodies

## Playing together (2026-12-27)
A friend with a MIDI keyboard, a second one with a game controller, each on a module of their own.
- [x] MIDI input: notes with loudness, pedal, knobs, drum pads, and a keyboard that keeps its own module. A real one (KeyLab 61 mk3) plays since 2026-12-28
- [x] DELAY key: how long from a key to its sound, where the time goes, and the size of the sound buffer. With Microsoft's own sound driver and SMALLEST about 18 ms in all; with the sound helper (tools/sound) and the card to itself about 14
- [ ] After a real keyboard: how loudness feels, pitch bend, whether knobs should wait until they meet the one on the screen
- [x] MIDI KEYBOARD: a real keyboard as a module: keys (two instruments with a split), nine knobs, nine sliders, twelve pads, wheels, pedal and transport buttons, each with a socket for notes and one for a knob; LEARN for keyboards it doesn't know. Tested with made-up messages only (2026-12-28)
- [ ] The pitch wheel bends the notes themselves (so far it turns knobs or plays steps)
- [x] GAMEPAD: the controller itself on the rack, two sockets at every stick, trigger, single key, the touchpad, tilt and shake: one for notes, one for a knob. NOTES makes the touchpad's notes wider. Two layouts (PS5, Xbox), which change by themselves. The user's real DualSense works over Bluetooth (first version, 2026-12-27)
- [x] HARMONIZER by Veloura: sing into it and be a choir on the notes of a chord, with your own voice brought in tune; one dial goes from a choir of you through a tight machine to glass (2026-12-29, all three picked by the user from sketches). Tested with a recorded voice only
- [x] HARMONIZER hears a whole song too (HEARS: ONE VOICE or WHOLE SONG): a vocoder that stays open, with the chord read from the music (the user, 2026-12-30)
- [x] DISC PLAYER plays a sound file of your own (OPEN, or drop it on the page), to sing a second layer over somebody (the user, 2026-12-29); of a video, however long, it takes the sound (2026-12-30)
- [ ] After real singing: how CORRECT feels, whether the chord it finds by itself is a good one, how the delay is with headphones
- [x] CHOIR by AntiStar Techlogiq: nine masks that sing, from a breath to open throats, shaken by WAVER; a CATHEDRAL kit for DRUMS (great drum, big hand drum, hard wood, two bells); passages: parts of a demo called up with the arrows of a GAMEPAD, on the next bar; the demo Ghost in the Controller (2026-12-28)
- [x] GAMEPAD, more plugs: pushing, winding and clicking a stick, touchpad press, pinch and second finger, the two small keys, each way of tilting by itself; IN TIME (notes wait for the beat) and CHORD (notes of the chord the rack is on); it hits DRUMS, which have a crash now. The demo CHAOS MACHINE has a cable in nearly every socket (first version, 2026-12-27)
- [x] GAMEPAD plays TINY GAME: right above or below it they click together, SAND and RIDE both, with nothing to plug in (first version, 2026-12-28). Tested with a made controller only
- [ ] After a real one: which way tilt goes, how strong the rumble and triggers are, delay over Bluetooth. Perhaps: finer vibration from the sound itself, its light bar in the cable's colour

## The model house: a slice of terror (agreed with the user 2026-12-23)
A page of its own for awe-inspiring terror, played through objects in a dark model house. Plan and rules: `docs/terror.md`.
- [x] Three recorded sketches: breathing reed, pulse and sour strings, radiant release. All three approved (2026-12-23)
- [x] Step 1: the parlour with fire and roof; ROAD, DREAD and RELEASE live (`instruments/terror`)
- [x] Sigils in salt that go round as loops, a tide of dread, rooms after each release, a house that carries on by itself (first version, waiting for the user's ears)
- [x] The way there: FIREFLIES fed by Dead Shift turn black and make DARKNESS, which pays for a journey to the Dollhouse (2026-12-24, `docs/creatures.md` 6c)
- [ ] SALT SLATE, the reed and the sour strings as rack modules, the house as a scene
- [x] Step 2a: the ritual, rough: marks poured in salt on the pulse raise dread and choose the road, a circle opens the house
- [ ] Step 2b: after the user has played it: tune the feel, model slate, sack and salt; candles
- [ ] Step 3: the spirit board
- [ ] Step 4: more rooms, more chords, the workbench

## Campfire cinema (2026-12-24)
A film on a bedsheet between the trees, its light on the place and the rack, and a camera with a cut list. First demo: Flower (loved).
- [x] The same camera by itself on anybody's rack: HIDE ALL follows who can be heard, on the bar
- [x] VISUALS: the author's films as a sampler that any rack mixes (three looks, a toggle per film). Built 2026-12-24, all three looks kept. Since 2026-12-25 it cuts between the films on the beat, and MIX goes through all looks, whole films and films side by side

Next: the author's own footage
in sharper clips, other places' screens (the building across BALCONY, FOUNDRY's smoke, a drive-in at NEON COAST), sound and picture that change each other.

## Real light (2026-12-24)
- [x] Three modules (REVERB, ACOUSTIC GUITAR, MULTI-FX) know the shape and shine of their fronts: shadows that move with the flame, the fire mirrored in black glass, lightning that rakes over the rack. shift+L compares
- [x] Every module, after the user liked the three; pointer and switch shadows turn along; eases off on slow computers
- [ ] Shadows from one module onto the next, sliders' own shadows

## Next chapter (planned with the user 2026-12-18)
Modules become loose gear with their own bodies, from different eras and places, seen straight on with a
slight side; then a video layer. Decisions, frame budget and what "done" means: `docs/next-chapter.md`.
- [x] Draw test: the DELAY pedal three ways in `lab/pedal.html`, measured (2026-12-18). Picked: a Blender picture of the body with live 3D knobs, lamp and cables
- [x] DELAY finished in the studio, with a footswitch for echoes on / off (2026-12-18, results: section 10)
- [x] Makers: eight invented companies, each with its own lettering, marks and colours, shared by a few devices (section 11). DELAY's is printed on the pedal, all are sketched in `lab/makers.html` (agreed 2026-12-18)
- [x] DRIVE by Grundwerk: a cast iron slab with a needle meter and no screen; bodies now share their code (2026-12-18, section 12)
- [x] VIDEO by Vantis Orbital, first version: load, scratch, loops that fit the tempo, eight cues, pixel looks, knob cables (2026-12-18, section 13)
- [x] VIDEO: buttons for loop start, loop end and loop, and the rack's tempo taken from the loop (2026-12-18)
- [ ] VIDEO, next: cues played by a SEQUENCER, the picture as a source for knob cables (light, movement, colour), picking a part of a long video, large view
- [ ] Inkblot: a picture that grows from the whole track; small on its module, large when asked for
- [x] LFO, ENVELOPE and VOLUME FOLLOWER by Institut K: the whole family that moves knobs (2026-12-18, section 14)
- [x] Polish, first round: cables with weight, lighter big racks, the arrival (2026-12-24). Next: one interface family, handling, light tying it together
- [x] Easier cables: what fits glows, a tag says where it goes, drop anywhere on a panel, sounds plug into VOLUME FOLLOWER (2026-12-19)
- [x] VIDEO: SYNC (clips share tempo and bars, whichever part they loop) and DUPLICATE (2026-12-19)
- [x] DRUMS, LEAD and ARPEGGIATOR by Pokko: the whole toy family (2026-12-19, section 15)
- [x] COMPRESSOR and EQ by Grundwerk, with DRIVE the whole family; EQ has real sliders (2026-12-19, section 16)
- [x] REVERB and DRONE by Sundvakt, with DELAY the whole family; DRONE in four colours of paint (2026-12-19, section 17)
- [x] The last 10 modules: Rattle & Son, Casa Lumen, Depot 44 and the rest of Vantis Orbital. Every module in the studio now has a body (2026-12-19, section 18)
- [x] DRUMS: an OUT for every drum, and a cable dropped on an empty place in the mixer makes a new channel (2026-12-29)
- [x] DRUMS: TAP the beat along with a VIDEO; the 16 steps then last four taps and start on the "one" (2026-12-19)
- [x] Scenes behind the rack instead of black, with their own sound: campfire under the stars (2026-12-19). The rails stay; devices may cover the scene, it only sets the mood
- [x] Scenes: a balcony over a city at night (live traffic, windows, rarely a siren) and a beach at sunset (each wave you hear is the one you see) (2026-12-19)
- [x] DRUMS, much bigger: 31 sounds to swap per drum, 6 kits, PUNCH and PUMP, four beats with a play order, hard and soft steps, and GRAB: a beat out of a VIDEO or any other sound (2026-12-19)
- [x] VIDEO: cues A to H are flags on the waveform you can drag, and the loop runs from one cue to another (2026-12-19)
- [x] TEXTURE you can cable into: SPEED like tape, PLAYS on drums, beats, notes or a plugged sound, RISE and FALL, CHOP; SEQUENCER and the keyboard play it (2026-12-19)
- [x] SAVE CODE: the whole rack as one line of text to copy, paste and send (2026-12-19)
- [x] BEAT REPEAT (stutters by hand or as a fill) and CROSSFADER (two inputs, sweep, swaps on the beat) (2026-12-19)
- [x] DEMO: the studio plays an original track by itself, turning its own knobs; your rack comes back afterwards (2026-12-19)
- [ ] More effects: VOCODER, GRAINS, SPRING or PLATE REVERB; later several modules in one box with four big knobs
- [x] Mixer as a real desk: upright channels with a fader, a key for MUTE and a level meter, two needle meters on the master (2026-12-19)
- [x] MIXING DESK: the mixer over the whole window, sixteen channels at a time, with a large screen (BALANCE, CROWDING, STAGE), hints, LOW CUT, mixes A to D made equally loud, other ears (2027-01-02); redone the same day: planet and constellations inlaid, lit by the place, hints that say a thing once; then rebuilt in layers, with real depth, one row of keys and a picture of its own in each window
- [x] MASTERING DESK beside it: four stages (TONE, GLUE, WIDTH, LOUDNESS), each with a picture of what it does, a guide that has you turn the real dials, one at a time, with the rest of the desk darkened, recipes that listen first and say why, before and after equally loud, a song to compare with, and WHOLE SONG: record or open, trim, fade, save (2027-01-02)
- [x] Bespoke keys to the two desks under the mixer, with live windows; longer names on the channels' tape, a roomier scene plate
- [ ] For the MASTERING DESK later: several songs side by side, to make them equally loud
- [ ] For the MIXING DESK later: fader moves that are recorded, real MIDI faders on it, a band in a box unfolded into its players
- [ ] Modules that show what they do as FILTER does: EQ, COMPRESSOR and DRIVE first
- [x] Top bar and module list as hardware: a steel plate with keys that sink in and modelled knobs; a small picture of every module in the list (2026-12-19)
- [x] Keys that travel on VIDEO, MULTI-FX, FREEZE and PITCH SHIFTER, and small switch sounds with an off switch (2026-12-19)
- [x] Light: the scene's lamp on the gear in painted strokes, lens flares, and places that change the longer the music goes on (2026-12-19)
- [x] Module list: bigger pictures and names in two columns, sounds in smaller groups, sorted by type or by maker, folds away; HIDE ALL leaves only the scene and a small remote (2026-12-22)
- [x] Icons: a close-up of its most telling part for every module, screens lit (2026-12-24, `lab/list.html`)
- [x] Module list without names: three icons in a row, a tint per group, an instant card beside it, a strip of groups, a find field; prices on the card and a green lamp on what a career can pay for, and the manual opens the card of what it asks for (2026-12-24)
- [x] The pull-back: on the BEACH, HIDE ALL draws the camera back until your own rack stands in the sand, still playing; tall racks unfold side by side (2026-12-22)
- [x] The pull-back in every scene: by the campfire, on the balcony's ledge, on the desk in orbit, up on the foundry's gallery, across the pool at the neon coast (2026-12-22)
- [x] The rack itself modelled in Blender: steel posts, perforated rails, a bar on top, feet; loose bolts, plates and ties hang on the rails instead of in the air (2026-12-22)
- [x] PARIS, AFTER THE RAIN: a painted street in stop-motion, with walkers who keep time with the rack (2026-12-26). Ideas that go with it: a brush that turns modules into paint, a piano roll of Debussy with a DREAM knob
- [x] Scenes: a station window over a ringed planet, a cathedral-like foundry in a storm, a neon hotel roof by the sea; more life in the old ones (smoke and fireflies, searchlights and a train, sun rays and gulls) (2026-12-22)
- [x] BEAT REPEAT in the light: the place replays the moments that are heard again, and every repeat leaves a ring of light (2026-12-20)
- [x] FREEZE and DELAY in the light: the place freezes over and thaws, echoes are copies of the light to the left and right (2026-12-20)
- [x] STRIKE: a string, bar, plate, bell, skin or tube to hit, pluck, bow or scrape, in the studio (2026-12-20). Played and approved
- [x] MARBLES: marbles fall on pegs and bars you place, every hit is a note, as loud as it lands (2026-12-20). Played and approved
- [x] RIPPLES: an echo made of rings on water, stones you place are the echoes, and drops with eight sounds of their own (2026-12-20). Played and approved
- [x] PINBALL: a table that plays itself until you take the flippers, every bumper is a drum or a bell (2026-12-20). Played and approved
- [x] ORCHESTRA, step 1: the stage over the full width of the rack, high and low strings, a conductor, and NOTES and OUT sockets for every section (2026-12-20)
- [x] ORCHESTRA, step 2: percussion (timpani, tubular bells, bass drum, cymbals, gong), harp, celesta and glockenspiel, and a key per section to play along with everyone or not (2026-12-20)
- [x] ORCHESTRA, step 3: brass (horns, trumpets, trombones, tuba); real recordings (CC0) mixed with the made players; REAL, MADE OF, SIZE, SLOW and LOOSE per section; a mixing desk with two plug-ins per strip; fourteen templates (2026-12-20)
- [x] ORCHESTRA, step 4: woodwinds (flutes, oboes, clarinets, bassoons), made and recorded, with trills to the next note of the scale (2026-12-20)
- [x] ORCHESTRA, the stage as an instrument: what you play by hand lands on the beat and in the scale that is heard, a click locks a player in (2026-12-20)
- [x] SEQUENCERs that go together: FIT bends a tune to the chords of the first one (in harmony, as bass, second voice, answers), and a newly added one brings a part that fits (2026-12-20)
- [x] One SEQUENCER (or ARPEGGIATOR, MARBLES, PINBALL) plays as many instruments as you plug in (2026-12-20)
- [x] Several demos, picked from a list: Bop Bop Boots, and Small Tune, Big Room (an ORCHESTRA that follows one tune) (2026-12-20)
- [x] A demo written around a video: Undead Orchestra, live players in front of a clip (2026-12-20)
- [x] Flower: a demo around music without a beat, where everything follows the film's swells (2026-12-21)
- [x] Flicker: a demo that starts as one pattern on a SEQUENCER and ends with a song, cut up on its own words (2026-12-21)
- [x] Samiya: a demo with a projector: film, lyrics (Urdu, romanised, translated) and effects over the rack; VIDEO got the colours red ink and outlines (2026-12-21)
- [x] Astra: a demo under the author's film of a glowing map; the projector got stars, rings, a thread between the modules and a whale (2026-12-21)
- [x] JAR: the whole rack recorded into one loop in a glass jar (fireflies glow with it), the rack it came from kept inside; OPEN brings it back, jars go in jars (2026-12-21)
- [ ] JAR, next: takes A to D for variety, a row of jars to start on the beat (a launcher), jarring part of the rack (refilling from the recipe when a code arrives without its sound: done 2026-12-27)
- [x] TANPURA by a new maker, Saaz Ghar: four strings plucked round and round with a jawari bridge, Sa on the rack's KEY; raags in every scale list (2026-12-21)
- [x] FELT PIANO by Casa Lumen: an upright with felt between hammers and strings, made from the string's own modes, no recordings, with its demo Late Light (2026-12-21; the demo was taken out 2026-12-22)
- [x] Demos trimmed and reordered: Marbles and Pinball first, then Flower; Bop Bop Boots and Small Tune, Big Room taken out (2026-12-21)
- [x] A new module lands next to what it's plugged to, or where you're looking, and pushes others down rather than taking a far-off gap; a dragged module stays under the hand while the rack scrolls, and scrolls it near the edges (2026-12-21)
- [x] INTO A JAR is a glass jar of its own that fills with light while it records; CLEAR RACK sits under a flip-up cover and the modules fall out of the rack; the DB-4 rack key is gone (2026-12-21)
- [x] HOUSE DRUMS by Veloura (a new maker): drums for house and dance music made from modelled analog circuits, steered by STYLE, ENERGY, sections, BUILD and drop, VARIETY and FEEL; a glass floor that lights per drum (2026-12-21)
- [x] HOUSE DRUMS is now GROOVE MAKER (it is more than house drums); its percussion is noise only (tambourine, snap, scrape, zap), so no groove carries a tune (2026-12-21)
- [x] Demo LATE SHIFT: the author's rack of drones, orchestra, marbles and GROOVE MAKER as the peak, with a score that grows into it (room, pulse, strings, break, BUILD, drop); scores can press BUILD (2026-12-21)
- [x] Demos: Evening in Bhupali (the four Saaz Ghar instruments, written as notes; taken out 2026-12-22) and Marbles and Pinball (the author's own rack from a JAR, in steps) (2026-12-21)
- [x] SITAR by Saaz Ghar: main string pulled into notes (meend), eleven sympathetic strings tuned to the scale, chikari up to jhala; the finger and the bend drawn on the neck (2026-12-21)
- [x] TABLA by Saaz Ghar: bayan and dayan made live, five taals with theka, density, fills and tihais landing on sam; bols lit on a strip (2026-12-21)
- [x] BANSURI by Saaz Ghar: made live (breath, meend, kan, andolan); fingers on six holes that open as it plays (2026-12-21). No CC0 bansuri notes found; CC BY with credit would be an option
- [ ] ORCHESTRA, step 5: moving sections on the stage (plan in `docs/new-modules.md`)
- [x] BASS by Veloura: a clean sub under a squelching, dirty body, six sounds, played by stroking velvet; SEQUENCER got hard and soft steps (2026-12-22). Approved by the user
- [x] VOICE RECORDER by Vantis Orbital: six takes from the microphone or the rack, a disc to scratch and throw, speed and pitch apart, layers, words on the keys, its own character, echo and room (2026-12-22). Liked by the user, who missed control over loops: now with a LOOP EDITOR (drag across the wave to pick the loop, whole steps with IN TIME, joins smoothed by themselves, TRIM, CUT OUT and CLEAR TAKE with undo) and a body of docked sub-modules
- [x] SINGER by Institut K: type a line and every note sings its next syllable, or it says the line by itself; from almost human to cold machine, with a low-poly hologram of its head in a box, and a LOOP locked to the beat (2026-12-22)
- [x] ACCOMPANIST by Tenger: sing (or throat sing) into it and a small band plays along, tuned to your voice; the overtones are strings you see (2026-12-22). Tried and approved by the user
- [x] DUB VOICE by Depot 44: say a few words and it mixes them by itself, as dub, dubstep, pirate radio or jungle, with tape echo, springs and a siren (2026-12-22). Liked by the user
- [x] RIDDIM SECTION by Nightjar Hi-Fi: a whole reggae rhythm section in a wall of speakers (drums, bass, skank, organ), mixed live as dub, with a fill, a pull-up and an OUT per player; it makes room for DUB VOICE (2026-12-22). "One of my favs yet"
- [x] ETHIO JAZZ BAND by Entoto Electric: drums, bass, organ, vibraphone and horns play six tunes in Ethiopian scales, take solos in turn, and you join in on the bars (2026-12-22). Heard and approved by the user
- [x] Modules load their picture and 3D parts when they're needed (the mouse is on them in the list, or they're on the rack), not all at the start: about 20 MB less per visit, so the list can keep growing (2026-12-23)
- [x] CHORDS by Pokko: seven big keys, one chord of the scale each, and an order they come round in; plays synths and the bass together, and sequencers that FIT follow it (2026-12-23). To be heard by the user
- [x] CHANCE by Rattle & Son: dice between a player and what it plays; they can be frozen into a pattern (2026-12-23). To be heard by the user
- [x] TREMOLO by Sundvakt: a ship's lamp that shines as loud as the sound (2026-12-23). To be heard by the user
- [x] CHICHA BAND by Fosforo: psychedelic cumbia from Peru, with a guitar you play and slide yourself and four pedals under it (2026-12-23). To be heard by the user
- [x] DELTA BLUES by Levee & Daughters: slow slide guitar with a stomping boot and a harmonica, over a real twelve-bar form; a steel and a wooden guitar to switch between (both picked by the user from recordings), and a glass you slide yourself (2026-12-23). To be heard by the user
- [x] INDUSTRIAL BAND by Dead Shift: seven layers of machines, dirt and guitars that pile up with one PRESSURE wheel, a CUT key that leaves only a worn piano, and an IN that burns your own sound with them (three styles, all picked by the user from recordings) (2026-12-23). To be heard by the user
- [x] CAPTIVE by Dead Shift, the INDUSTRIAL BAND's companion: a rougher version of SINGER's head behind bars that whispers the words you type in three voices, speaks in the band's cuts, and turns any voice plugged into it into a whisper (2026-12-23). The user: "works great"
- [x] WRECKER by Dead Shift: an effect that destroys any sound on the beat, as a press, a shredder or a meltdown, worse from bar to bar and then whole again, with a boombox that suffers along (2026-12-23). To be heard by the user
- [x] GLITCHER by Pokko: cheerful glitches in tune with what they hear (pixel bleeps, candy scratch, hopping crumbs), and the place behind the rack glitches along: slipping bands, chunky pixels, little hearts, stars and cats (2026-12-23). To be heard by the user
- [x] GADGETS, a new group in the module list for small helpers, by a new maker, Kleinkram. The first: COMBINER, four sounds in and one cable out, nothing done to them (2026-12-23). The second: SPLITTER, one sound in and four OUTs, each with its own level (2026-12-23). The third: TAPPER, the rack's tempo by tapping (2026-12-23); a V2 could also play tempo changes by itself (steps, ramps, a tempo per part). Next ideas: BIG BUTTON, SWITCHER, TUNER, METRONOME
- [x] Blues, lydian and locrian in every SCALE knob: with dorian, phrygian and mixolydian, and major and minor, all church modes are there (2026-12-29, a friend's idea)
- [x] SCALER by Kleinkram: goes into a note cable and lets only the notes of one scale through, for instruments without a SCALE of their own (2026-12-29, the user's idea). To be heard by the user
- [ ] Many more modules: another 50 is fine (the user, 2026-12-23). Later: V2 versions of modules (more features, a little dearer), and a new way to browse the list. Bodies become more bespoke over time, so modules don't share 3D models
- [ ] More bands in a box (see `docs/new-modules.md`)
- [x] LOOM by Tenger: a sequencer that weaves. Threads are notes, eight pedals lift them, and the cloth grows as it plays; ROWS plays small chords, PATTERN a melody that follows the shapes (the user liked both sketches), in tune with whatever band plays (2026-12-23). To be heard by the user
- [x] PIANO ROLL by Casa Lumen: Debussy's Clair de Lune and First Arabesque on the PIANO, phrased and pedalled as a pianist would, on paper that runs over a brass bar; DREAM lets the piece wander off into echoes, rain and other tunes of its own (2026-12-26, the user picked the playing and DREAM from recordings). Next of this family: the brush that turns modules into paint. HOLD (2026-12-26) keeps a bar going round on the beat with the piano still free inside it, after Lamb; next: an ARPEGGIATOR that finds the notes a held bar has in common, and a track of our own from it
- [x] BROKEN BEAT by Casa Lumen: a drummer's sentence instead of a grid. One hook that swells and eases off, single hits that step aside for odd guests, and a turn that slows down into the next round; goes round with a bar held on PIANO ROLL. The lamb there now turns the PIANO into a grand in a large hall (2026-12-26, from six sketches). Next: an ARPEGGIATOR that finds the notes a held bar shares; a track of our own
- [x] The brush: PAINT on the scene plate takes out a palette, and any module can be painted by hand, with strokes that catch the scene's light (2026-12-26).
- [x] Paint everything: mixer, top bar, scene plate, rails, and the loose parts of every module; paint on a knob turns with it (2026-12-26)
- [ ] A way to save and share the painting by itself (save codes hold only the music since 2026-12-27; files hold both)
- [x] Less work per frame (needles and level marks drawn in canvases, fast screens capped), HIDE ALL without flicker or pop-in, and a key of its own: a window onto your rack in the place (2026-12-27)
- [x] Paint that is heard: a painted module's sound breaks into soft strokes, more the more of it is painted. The PAINT knob on the palette sets how much; 0 turns it off (2026-12-26)
- [x] The pottery wheel: WHEEL on the palette. Five shapes turn in time with the rack in front of the place, with dials for how long a time round takes, how it moves, what the brush does (a line, or dabs on beats, drums or notes) and how many hands paint; WATCH paints it again, every pot stays on a shelf (2026-12-27, waiting for the user's hands)
- [x] A kettle and a mug (spout and handles take paint too), a plate seen from above, a front door that stands in the place, and a fine brush (2026-12-27, waiting for the user's hands)
- [ ] More things to paint: a guitar, a lantern, a skateboard, a teapot set; then a canvas, blank or with a pencil sketch of the place or the rack
- [ ] Painted pieces stand in the places: a pot on the balcony, the door in the Paris street
- [ ] The Salon in PARIS hangs whatever is brought to it, with a brass plate (title, date, what was playing); nothing is judged
- [x] New dials PAINT (metal, glow, runny) and TOOL (comb, five stamps) on the wheel (2026-12-27, waiting for the user's hands: which of them are free and which the shop sells is still open)
- [x] SET IT OUT: painted pieces stand in all ten places, lit by their fire, lamps and sun (2026-12-27, waiting for the user's hands)
- [ ] More paints and tools: watercolour, glitter, beetle's back, chalk, enamel; sponge, splatter, scraper, gold leaf (the user, 2026-12-27: the palette "feels limited", the shop is where it grows)
- [x] The paint seller's stall in PARIS: metal, glow, runny, the comb and four stamps for sugar cubes, each for the sugar of another place (2026-12-27, the user: "sugar cubes sounds good"; waiting for their hands). Only careers buy; the other modes have all of it
- [ ] The paint seller, next: he also takes paintings and what ants dig, and has more to sell. Minerals could give a paint its colour and sugar its behaviour
- [x] ANT FARM by Casa Lumen: ants that find a tune, three ways (the user wanted all three sketches): TRAIL settles into one round, CARRY plays runs on the way home, DIG grows a nest of notes. Crumbs and stones to move, trails to wipe away (2026-12-23). To be heard by the user
- [x] TAPE PLAYER by Institut K: ten old voices from the Moon back to 1860, each with a card that says who, when and thanks to whom; a reel to turn by hand, phrases to mark, and keys that hand the mark to DUB VOICE, VOICE RECORDER or SAMPLER (2026-12-23). To be heard by the user
- [x] RADIO CHATTER by Perigee, a new maker: a ground station and a ship talk across space (Apollo voices, the same backwards, or a made-up language), with six machines around them, each on a knob and a key (2026-12-23). To be heard by the user
- [x] TSALAL MACHINE by AntiStar Techlogiq, a new maker: a sequencer the other way round that plays silence into any sound. A town of 32 houses, a dark one is a silent step; notes cut holes; HUNGER eats by itself; the place behind the rack goes dark with it (2026-12-27, the user's idea, built while they watched a film). MANESS puts it over the whole mix (the user's idea and name). To be heard and tried by the user
- [ ] From the same list of the user's (2026-12-27): a better look for ANT FARM, zen gardens with sand, a game controller as a gadget with note and knob outputs, a gadget that presses buttons and flips switches (on the beat, or when a movement passes a line), and a quilt as the theme of a whole world
- [x] SPACE BAND by Perigee: ORBIT, VOYAGE and MOON LOUNGE, six tunes, a window you play the melody on, LIFT-OFF and WEIGHTLESS (2026-12-23). To be heard by the user
- [x] TINY DRUMS, TINY TUNE and TINY EFFECTS by Platinchen: pocket boxes that click together into one when they stand side by side (2026-12-23). The user likes them
- [x] TINY BASS (goes along with the tune's chords) and TINY NOISES (three sets of sixteen); a row of TINY boxes can fold above and below (2026-12-23). To be heard by the user
- [x] TINY GAME: sort coloured sand on a console that comes when all five TINY boxes are joined; each sorted colour gives its box a new part (built 2026-12-23, with its modelled body and the assembly: the boxes throw out its pieces, which slam together on the beat)
- [x] RIDE: TINY GAME's second cartridge, a wireframe race over the whole window along a road made of the TINY boxes' patterns; how you ride is an effect on the music (first version 2026-12-23, the user is to try it). Later perhaps: riding other racks with plain beat gates
- [ ] TRACK WORLD: a gadget that opens the rack's track as a 3D place to walk about in (2026-12-26). Tried so far: towers to climb (too much of a game: only walking and looking), modules as monuments in a mirror lake (decent, but flat pictures, and rising from the water wasn't captivating). Now the song itself is the land: a canyon of basalt columns made of its spectrogram, in the same lake, with a curtain of light where the music is. The user: "it looks great". It has its body (Kleinkram, the canyon as a diorama behind a window), its place in the list and in the beach shop. Other shapes that were offered: a cathedral (the loop as a round building), hanging sheets.
- [x] RIDE's tracks: city, canyon and tunnel, each through three tunes with the boxes changing over at big gates; dive (S), boost (W), points, a free ride (2026-12-23, after the user found one looping tune wore thin)
- [x] ACOUSTIC GUITAR by Levee & Daughters: a nylon and a steel guitar from CC0 recordings, for sequencing rather than riffs; holds chords the way a guitarist does, strums and picks, or is strummed by hand (2026-12-24, the user picked both guitars from sketches)
- [x] PIANO by Casa Lumen: an old upright and a concert grand from CC0 recordings, seen from inside with the lid open: hammers, dampers and strings move with every note, the pedal follows the harmony (2026-12-25; the user picked both out of six and the open body)
- [x] PHRASING by Casa Lumen: stands between a player and an instrument and plays the tune in phrases (joined, shaped, with breaths, a note left out, a turn), so a SEQUENCER doesn't sound like boxes (2026-12-24; the user picked it by ear from sketches on BANSURI, SITAR and guitar, after a strumming hand had made no difference)
- [x] ROBOT VOICE by Dead Shift: a deep bass with a steel jaw that growls, says your words or drips, turns from one long voice into a rhythm, and holds everything back until it drops on the bar (2026-12-24). First of the big beat modules, after three sketches the user liked. To be heard by the user
- [ ] More big beat modules, in this order: DROP-INS (a spoken line that lands just before the drop), BREAKBEAT, an IN on ROBOT VOICE for your own voice
- [x] Demo FAR SIDE (`demos/farside.js`): the author's rack with two ANT FARMs on guitars, a LOOM on a choir and RADIO CHATTER, as a flight round the Moon (2026-12-24)
- [ ] RIDE next: a barrel roll (double A or D) that smashes a wall, forks (drum route or melody route), more tracks (open sky, storm)
- [x] HORSEHEAD FIDDLE by Tenger: two bowed fiddles on a switch, herder and concert, both picked by the user from sketches; a LOOM plays it in long bows (2026-12-26)
- [x] DROWNED MUSEUM, a scene: a tank under a tree of life, fired by the drums, and somebody who runs from pillar to pillar on the beat; the hands on a controller steer both. Painted over with one brush, stone tumbling as you tilt, its lamp in your eyes. STILLNESS, a fifth passage in the Ghost demo (2026-12-28)
- [x] The CHOIR in DROWNED MUSEUM: its masks as huge holograms, as high as the note; stones float while it sings, the tank rears up.
- [ ] Sound gaps when everything in Ghost in the Controller is mashed in HIDE ALL (bursts of 50 to 370 ms a second, measured 2026-12-28; older than the holograms). REVERB is the heaviest, then the two CHOIRs.
- [x] BAGPIPES by Blackthorn: Highland, uilleann and gaida on a switch, two pipers in harmony for the two sticks of a GAMEPAD, each can play by itself and be steered; buttons step switches on (2026-12-28)
- [x] Demo Two Pipers and a Horse: BAGPIPES on the sticks, a HORSEHEAD FIDDLE on the touchpad, a BARN CROWD on the arrows, opened ready to play (2026-12-28)
- [ ] More switches with `press` on older modules (DRUMS' beats, SEQUENCER patterns...), so a controller's buttons can step them too
- [x] STEPPE, a scene: a night camp with a fire, a horse at its stall and riders thundering past in the distance (2026-12-26; instead of the view from the saddle)
- [x] FIDDLE and BANJO by Levee & Daughters: real recordings, notes from any cable, four original tunes to play by themselves (2026-12-26)
- [x] For the same hootenanny, taking notes or beats: UPRIGHT BASS (root and fifth, walking, long notes, slap) and BARN CROWD (boots, hands, beer mugs, hollers)
- [ ] HORSEHEAD FIDDLE: make GALLOP in BOWING clearly audible (the user hears little difference, 2026-12-26)
- [ ] BELL TOWER (change ringing), see `docs/new-modules.md`
- [ ] After that: pick one from the ideas in `docs/new-modules.md`
- [ ] TURNTABLE, crossfader, clip blending, recording picture and sound
- [x] CREATURES, first three: SLIME (sound goes through its goo and sings vowels), FIREFLIES (fall into step with the beat, move four knobs) and POLYP (hums the chords); fed, they make SLIME, LIGHT and WARMTH points, counted in a till on the top bar (2026-12-22)
- [ ] Shops to walk about in: CASA LUMEN is there to walk, look and pick up (2027-01-01, waiting for the user's feet). Buying inside works. The CAMPFIRE's night market is the second one (2027-01-01). The third, a back alley with Pokko's junk shop and Depot 44 under the CITY BALCONY, is the third (2027-01-01), with shut doors left for other makers. Then: sounds, unboxing, the next shops The fourth, a trading post in ORBIT (Perigee, Vantis, Institut K), can be walked too (2027-01-01); the user liked its stills ("perfect. Darkness is spot on"), the walkable version waits for their feet. The fifth, an iron cathedral in the FOUNDRY (Grundwerk, Dead Shift, Entoto Electric, AntiStar), can be walked too, stairs and all (2027-01-01); the user liked its stills ("no notes really"), the walkable version waits for their feet. Thunder comes with the sounds. The sixth, a small settlement at the BEACH at first light (Sundvakt, Kleinkram, Platinchen, Nightjar), can be walked too (2027-01-01) and waits for the user's feet. The seventh, Fosforo's print shop and Veloura's club at NEON COAST, is the second door there (2027-01-01): the user liked its stills ("wonderful"), the walkable version waits for their feet. Every place with a shop can be walked now
  - What one holds has a card in Barlow since 2027-01-02 (name, one line, Cost · Have · Left, all centred; the user picked it from stills). Since the same day each module also says in one line what it is. Price tags on the shelves: dropped, the label says it already (the user).
- [x] THE MAP of the career: one drawn world behind the MAP key, one cable plugged in where you are, shop signs that lead straight in (`docs/career.md`; 2027-01-01)
- [ ] A quiet settings page that lists the controls and lets one change them (the how-to lines on the page went on 2027-01-02)
- [ ] After the map: what TUTORIAL and SANDBOX get, and sorting the other controls of the top bar and scene plate
- [ ] CAREER: an opening screen (TUTORIAL, CAREER, SANDBOX), modules bought in shops that are the scenes, travel for LIGHT, loans (`docs/career.md`)
- [x] Tickling: SLIME has a secret spot; slide a tone over it, faster and faster, for an EARGASM (twice the points for a while). It rocks, flinches or melts, and says so (2026-12-22)
- [ ] Tickling for FIREFLIES (rhythms) and POLYP (swells); found spots in the manual
- [x] SUGAR: a SUGAR JAR under the ANT FARM collects what the ants bring home in CARRY, another sugar in every place, in layers; pressed into cubes that SLIME eats: each of the eight changes its sound for 32 bars, KEEP holds a mix (2026-12-27; "works well!", the last five sounds built the same day)
- [ ] SUGAR, next: a confectioner in PARIS that takes sugar and other things for something that isn't modules (sweets = kept mixes? pigments for the brush?); nectar from TRAIL for FIREFLIES, minerals from DIG for POLYP; sugar of their own for SNOWY CLEARING and CABIN
- [ ] CREATURES, next: food chains and colonies, more species (`docs/creatures.md`)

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
      by the drone's home note and the lead scale (`devices/textures.js`)
- [x] Lead sound library: classic, theremin, flute, strings, vox, synth, glass, kalimba,
      whale, rubber, toy, with a per-patch colour macro; [ ] cycles (`leads.js`)
- [x] Global FX: two master-chain slots (phaser, flanger, tape, resonator, ring, crush,
      orbit) with mix/motion/tone; keys 8-9 (`fx.js`, `kit/worklets/crusher.js`)
- [ ] More textures (ideas: whale song, rain on glass, pulsar ticks, distant engine hum,
      formant 'radio voice', field-recording style birds), maybe per-layer filter/send
- [ ] Algorithmic/FDN reverb with modulated tail; tape-style delay with wobble
- [ ] Soft saturation on the master

### 3. Playability
- [x] Computer keyboard playing for the lead voice (scale-mapped rows or piano layout)
- [x] Ribbon: scale zones or free slide, vibrato from vertical position, glide, hold
- [x] Step sequencer for the lead (studio: SEQUENCER); [x] arpeggiator (studio)

### 4. A rack of devices (the Reason idea, but chaotic) — see "Modular rack plan" below
- [x] Devices as self-contained, multi-instance modules sharing the control kit
      (`devices/`, `kit/device.js`; DB-4 is now a fixed rack of them, save format v2)
- [~] Studio page (`instruments/studio/`): device browser, chaotic rack, mixer + master; DB-4 as a rack preset
  - [x] Rack: family-sized devices on a 30 px grid, gravity placement with some gaps, seeded tilt,
        steel rails + junk (screws, ties, stickers, blanking plates) in dead space, drag to move
        (overlapped devices get pushed down), click selects, del removes, autosave
  - [x] Mixer: a channel per source (level, pan, mute, send to the space bus), effects insert on
        the selected channel or bus, space bus (wet-only NEBULA), master with inserts + meter
  - [ ] Device browser → hardware shop (gamification slice 2: session Bits, sandbox switch)

### Gamification: the rack as a habitat of embodied entities (agreed 2026-12-17)
Each module is a bespoke apparatus embodying an entity (a MoMoo synth-goblin, a Reverb-Ghost from
Oooloo IX); the player brings them into co-existence. Never judge musical quality: reward first-time,
programmatic discoveries. Blend of playground + laboratory; challenges optional; sandbox always on hand.
- [x] Slice 1: discovery engine (`instruments/studio/phenomena.js`): 12 phenomena checked over params
      + routing, held a few seconds while running; a find = display + toast + light sweep + creatures
      cheer + a souvenir sticker in the rack; catalogue overlay (found lore / unknown hints), persistent
- [x] Pacing (`instruments/studio/progress.js`): a new machine boots with one BLIP and one goal;
      first steps (wake, tune, add a voice), then phenomena on a main path, each unlocking one device
      type (fifth → PUFF → NEBULA → SPROUT → MELODY → ZAP; side finds: unison → WOBBLE, sub → HUSH).
      Goal card on the shelf, sealed crates show what's still locked, junk grows with the rack.
      New machine keeps discoveries; sandbox opens everything (and the DB-4 rack preset)
- [x] Specimens: modules are specimens you order in; the shelf is a specimen list (catalogue
      numbers, "order", sealed ones counted as unclassified). The objective floats mid-right over the
      rack (foldable), a beacon rings what it's about, and the page reveals itself in stages
      (`REVEAL` in progress.js): first only the BLIP, the start key and the objective
- [x] One window: discoveries play out inside the objective card (stay until "next"). The tutorial
      is linear: finishing it unlocks every specimen and says so once (no cryptic leads).
      A big "restart tutorial" key resets rack + discoveries. `?bench` = separate test storage.
- [x] Devices, not UI (studio): DIN silkscreen type (Bahnschrift) + receipt mono instead of
      Arial; knob readouts wake on touch; one name per device; light in LEDs/screens, not halos;
      parts drawer instead of blurb cards; mixer is one console; the helper is a printed receipt
- [x] DB-4 joins in: the shared layer is `body.hw` in kit/kit.css (help is a printed reference card)
- [x] Plain names (2026-12-18): devices are called what they are (DRONE, TEXTURE, NOISE, LEAD, FILTER,
      CHORUS, REVERB, MULTI-FX), each with a one-line description in the list; knobs say what they do and
      have tooltips (`devices/help.js`); discoveries have plain names and say how to get them. Type names
      in code and param ids are unchanged (blip, puff, nebula…), because saves store them.
- [x] The machine takes the controls: after key steps it eases the patch into a musical place
- [ ] Next on that road: tutorial steps printed as they happen (a roll
      that scrolls), device-specific readouts on their own screens instead of shared LCD pills
- [ ] Slice 2: session Bits earned by discoveries, browser becomes a hardware shop (prices, UNKNOWN
      hardware, a small random starting machine), sandbox switch; catalogue + racks persist, economy resets
- [ ] Slice 3: an inhabitant in every apparatus (name, home planet, spec line, likes/dislikes)
- [ ] Later: visitors with loose requests (combinations of detectors), compatibility qualities between
      entity families, mutation dial, power budget per machine, combinatorial discoveries (only once
      the loop proves fun)
  - [ ] Structural undo (add/remove/move), named rack saves, recording, help card
  - [ ] Drag devices from the browser into a spot; reorder effects in a chain
- [ ] Flip to the back panel and patch cables between devices
- [x] LFO + cables (2026-12-18): four outputs, drag a cable onto any continuous knob (mixer too); the knob keeps
      its setting, a ring shows the reach and a dot the current position. Cables hang over the front; C hides them
- [x] SAMPLER (2026-12-18): records the rack itself (whole mix or one channel, in bars, from the next bar), plays
      it back on the keys, pads or a SEQUENCER: freeze / in time / tape / once, with chords. Kept in IndexedDB
- [x] ENVELOPE (2026-12-18): same cables, set off by notes, drum hits, beats or bars; negative amounts duck
- [x] ARPEGGIATOR (2026-12-18): sits between the player's keys and a LEAD or SAMPLER; chords from one key, hold
- [x] Audio cables (2026-12-18): every sound and effect has sockets; each sound gets its own mixer row; a sound can
      feed several places, an effect can take several sounds; note cables from SEQUENCER and ARPEGGIATOR;
      knob cables also fit stepped knobs that allow it (chord, octave, semitones, speeds)
- [x] One undo for everything: knobs, cables, adding, removing, moving, clearing (2026-12-18)
- [x] FREEZE effect, and a lesson on plugging things together (2026-12-18)
- [x] POLY SYNTH, PITCH SHIFTER, VOLUME FOLLOWER (2026-12-18)
- [x] Lessons (`instruments/studio/lessons.js`, 2026-12-18): after the tutorial, six short ones to pick in any order
- [ ] Tutorial and lessons, a new round (the user, 2026-12-24: "due some love and further content"; later): it was written before most modules existed. Until then the opening screen is stamped ALPHA GAMEPLAY
  - [x] The manual has a page per module that launches a rack of its own: REVERB is the pilot, with the user's rack (2026-12-31)
  - [x] LEARNING THE BASICS instead of the old opening tutorial: nine steps on a practice rack, in every mode; GOOD TO KNOW, eight pages (saving, recording, microphone, MIDI, modes, places, painting, keyboard); nothing is locked in TUTORIAL any more (`instruments/studio/basics.js`, 2026-12-31)
  - [ ] The seven older explorations redone in the manner of the pages
  - [ ] Pages for all the others, in batches by group (92 modules, five done; 18 still need their ink drawing); then concepts (one OUT into several places, knobs that move, order of effects) and an index of sounds one might want
  - [x] One page for all five TINY boxes, a track built up box by box; the player drags the last one in and TINY GAME arrives, with a page for its two games (2027-01-01).
  - [x] RIPPLES, from the author's rack: one piano note a bar that four stones turn into a tune; the TINY boxes share one tile under EXPLORE BY MODULE (2027-01-01).
  - [x] FIDDLE, BANJO, UPRIGHT BASS and BARN CROWD, four pages from one rack of the author's: a tune that ambles at 80 until somebody hollers and the whole barn goes at 120; the LOOM drives the fiddle wild (2027-01-01).
  - [x] RIDDIM SECTION, the first of the bands in a box: a tape is heard, a DUB VOICE cuts it, the band drops in, each in its own time; with how dub was born (2027-01-01).
  - [x] ETHIO JAZZ BAND: the band as it is, then the author's two detours for bass and drums, the vibraphone for the player's own hands, and how brass came to Addis Ababa (2027-01-01).
  - [x] CHICHA BAND, from a rack of Claude's this time (the author's changes to come): only the gourd at first, the players come in one by one until the chaos is a machine; then the pedals, then the mountains with a flute (2027-01-01).
  - [x] DELTA BLUES, from the author's rack: one man, his glass and his silences; at the very end a robot who has the blues too (2027-01-01).
  - [x] INDUSTRIAL BAND, from the author's rack: begins with the worn piano and climbs by hand to the peak they sent (2027-01-01).
  - [x] SPACE BAND, the author's rack and idea: it flies along with the Apollo 11 tape, lift-off and landing each on a bar line (2027-01-01).
  - [x] ACCOMPANIST, the author's rack with a robot as stand-in singer: how two notes come out of one throat, how to begin, and a friend at the REC key (2027-01-01).
  - [x] ACOUSTIC GUITAR, HORSEHEAD FIDDLE and BANSURI, three pages from one rack of Claude's, the caravan (the author's changes to come): a guitar that walks, a slow tune, a flute that answers (2027-01-01)
  - [x] GROOVE MAKER, ROBOT VOICE, SWARM and WRECKER, four pages from a second rack of Claude's, the drop: the BUILD key takes the robot along and both land on the same beat, keys that are held stay down until one presses again (2027-01-01). 58 of 92 modules have a page
  - [x] ORCHESTRA, CHOIR, SINGER and CAPTIVE, four pages from a third rack of Claude's, the ghost at the opera: chords, a harp, a choir, an aria about the lamps, and somebody in box five; an ORCHESTRA's whole sound can be picked by a page (2027-01-01). 62 of 92 modules have a page
  - [x] MARBLES, PINBALL and STRIKE, three pages from a fourth rack of Claude's, the arcade: a tune found by letting marbles fall down some 3000 boards, on a wooden bar, a bell, a string; a table that plays itself, or that you play (2027-01-01). 65 of 92 modules have a page
  - [x] TAPE PLAYER, RADIO CHATTER, TEXTURE, SAMPLER and DUB VOICE, five pages from a fifth rack of Claude's, the night radio: a slow song built round the man who sang "Au clair de la lune" in 1860 (2027-01-01). 70 of 92 modules have a page
  - [x] DISC PLAYER, CROSSFADER, PITCH SHIFTER and MULTI-FX, four pages from a sixth rack of Claude's, the DJ table: three LFOs scratch the talking phonograph of 1906 over the author's 35 Sixtet (2027-01-01). 74 of 92 modules have a page
  - [ ] The other 18, planned with the author (2027-01-01). One rack for several pages each: the terrarium (SUGAR JAR, SLIME, FIREFLIES, POLYP), your own voice (VOICE RECORDER, HARMONIZER), your hands (DRAWPAD, GAMEPAD, MIDI KEYBOARD). One page for SPLITTER, COMBINER and TAPPER; one each for BAGPIPES, BROKEN BEAT, VIDEO, TRACK WORLD. FELT PIANO waits, FOOD is only for testing
  - [ ] After the book: TUTORIAL as guided scenes in 3D that stage the same material. CAREER and SANDBOX have the manual alone; what it means for a career that a page lets you try anything is a later question
      (beat, play, cables, sampling, effects, mixing). They use the rack as it is, lock nothing, resume after a reload
- [x] Clear rack (after the tutorial): empties the rack, keeps discoveries; Ctrl+Z brings back a cleared or replaced rack

### 5. Keeping the results
- [x] Record to WAV (24-bit stereo, `kit/recorder.js`)
- [x] Memory slots (store + slot, localStorage)
- [x] Undo/redo of any change (`kit/history.js`), autosave of the current sound, init
- [ ] Factory preset bank (as save codes); a word that always builds the same random rack
- [ ] Installable/offline (PWA)

## Modular rack plan (agreed 2026-12-17)

**Look: Reason's scrolling rack, without Reason's standard.** Size is part of identity:
each *family* shares a form factor (like Pocket Operators vs OP-1 vs TP-7), but families
differ. The rack looks like things were thrown together: dead space exposing steel rails
and screw holes underneath, blank plates, modules not quite lining up.
- A coarse hidden grid (rail units across, rack units down) so placement snaps, but
  families pick odd sizes; each module gets a tiny seeded tilt/offset (never touching
  hit-testing) so the seams aren't perfect.
- Empty cells show the pseudo-rack: steel strips, holes, a stray screw, cable ties,
  the odd sticker. New modules drop into the first space they fit (Tetris gravity);
  drag to rearrange. The back panel mirrors the front, with cables in an overlay.
- Family form factors (first guess): voices = tall narrow cards; instruments = big
  slabs; effects = mid-size lab units; modulators = small pocket boxes; mixer/master =
  wide low strips; utilities = tiny blocks.
- At 1080p: device browser left (~280 px), rack centre (~1100 px, scrolls), mixer and
  master right (~450 px).

**Plumbing (invisible, the real work).**
- Devices as classes with per-instance params (`blip#2.pitch`), so copies run side by
  side with different settings.
- Typed ports: stereo audio, notes/gates, modulation (CV), clock. CV is native Web
  Audio: an audio-rate signal connected straight into an AudioParam.
- Graph manager: connect/disconnect/auto-route with click-free changes.
- Save format v2 = the rack (devices, positions, cables, params), with a converter that
  loads today's DB-4 slots.
- Screens sleep when off-screen or idle (one DB-4 already costs ~6.6 ms/frame).

**Categories and gaps** (what exists → what's missing, most useful first):
- Instruments: drone voices, lead, textures, ✓ drums, ✓ sampler (granular freeze, chords, sound files), ✓ poly synth → plucked/physical, FM/wavetable.
- Players: keyboard, ribbon, ✓ step sequencer, ✓ arpeggiator (with chords) → Euclidean, generative.
- Modulators: macros, ✓ LFO (with random steps and drift), ✓ envelope, ✓ volume follower → mod sequencer.
- Effects: filter, ensemble, reverb, echo, shimmer, 7 ZAP FX, ✓ drive, ✓ EQ, ✓ compressor,
  ✓ synced delay, ✓ pitch shifter, ✓ freeze.
- Mixing/mastering: hidden inside DB-4 → mixer (level/pan/sends/mute/solo), send/return
  buses, master (EQ, limiter, loudness), recorder as a device.
- Utilities: meter, ✓ clock (tempo + swing, starts with the machine) →
  splitter/merger, attenuator, scope, tuner.

**Phases.**
1. ✓ Fix knob-drag lag (cheap glow layers), then split DB-4 into device classes + ports +
   save v2. DB-4 must look and sound identical afterwards. (Done 2026-12-17.)
2. Studio page (DB-4 stays frozen and playable): chaotic rack layout, browser, add/remove/
   drag, auto-routing, mixer + master, rack save/load; DB-4 as a rack preset.
3. ✓ Cables and LFO (on the front panel, done 2026-12-18); envelope too; still to come: back panel — absorbs "Modulation".
4. ✓ Clock, step sequencer (done 2026-12-18, before phase 3), arpeggiator with chords.
5. New devices a few at a time. ✓ drums, delay, drive, EQ, compressor, LFO, sampler, envelope, arpeggiator, poly synth, pitch shifter, volume follower, freeze (2026-12-18).

## Earlier ideas still wanted (fold into the phases above)
1. Modulation (phase 3): shared slow movers (sine/tri/smooth random/ramp, down to minutes per
   cycle); hold a mover key + drag any knob to set its sweep; knob rings show range and
   a live moving dot. Needs base vs modulated value in the param registry. Replaces the
   hard-wired breath LFO.
2. Voice editor (with the voice device): select a voice, a shared edit section shows deep params (wave morph,
   harmonics/brightness, detune, octave/sub, swell time, per-voice filter, drive).

## Open questions
- ~~One deep instrument first, or start the rack idea early?~~ Rack first (see plan).
- Mixer on the right at 1080p, or a second rack column? (leaning mixer)

## Seen, not yet explained
- 2026-12-21: in the browser pane, a small grey/white shape at the top right of the rack (about x800–840, y85–120 at a 1280 px
  window), in the same place after reloads. Not a page element, so probably drawn by the scene or the light canvas. The user
  hasn't seen it in their own browser; look again only if it shows up there.
