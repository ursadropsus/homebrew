# New modules: ideas

Written 2026-12-20 as the start for a fresh session. **Picked by the user the same day: STRINGS & BARS and
STRIKE (STRINGS & BARS) and MARBLES, both built (next section). Everything else is still a proposal.**
`CLAUDE.md` has the working rules, `ROADMAP.md` what exists.

## Picked: STRINGS & BARS and MARBLES

**Settled with the user, 2026-12-20:** the first one is called **STRIKE**. String, bell and plate matter most. MARBLES starts
on the beat when it's added (the knob still goes to free).

**How we work, settled with the user, 2026-12-20:** a module is built straight in the studio with its Blender body, and tested there. No separate test pages.

**STRIKE is in the studio (2026-12-20):** by Casa Lumen, a small stage with the thing on it. Click the thing to hit it there; with bow and scrape, hold and drag.
Notes come from the keys, SEQUENCER or ARPEGGIATOR, and IN lets any sound strike it. The engine is `kit/worklets/strike.js`, the things are in `devices/objects.js`;
`lab/strike.js` measures (`levels()`, `bowing()`, `torture()`). Played and approved by the user.

**MARBLES is in the studio (2026-12-20):** by Pokko, a dark board with a lane per note. Drag pegs and bars, pull a bar's end to turn it, throw a piece off the board,
take new ones from the tray, click an empty spot and a marble falls from there. Pieces sit freely, without a grid: the lanes already say which note a place plays.
NEW BOARD makes a few dozen and keeps the liveliest. Notes now carry how loud they are. Played and approved by the user.
Not done: a marble's landing place also being where a STRIKE is hit.
- Its picture costs about 0.1 ms per frame while it swings, 0.5 at most. 2.5 minutes of random knobs and notes on two of them, one striking the other: no NaN.
- A new thing needs its levels measured (`trim`, `bowed`, `scraped`): hits land near -18 dB, bow and scrape near -17.
- A bow finds its own pitch. `wide` and `hold` decide whether that is the note played; check with `bowing()`.
- Measured: ten notes cost 4 to 11% of one core, bowed up to 15%. 16 minutes of random knobs, hits and input: no NaN.

They are two modules that also belong together: marbles are what hits the strings and bars. Each must be good alone.
The rest of this section is a starting point, not decided; settle the open questions with the user first.

**1. STRINGS & BARS first** (working name), because MARBLES sounds best with something to hit.
- One engine for all objects: a bank of ringing modes per note, in a worklet. An object (string, bar, plate, bell, skin, tube)
  is a table: how the modes are tuned, how long each rings, how loud. New objects go at the END of the list.
- What the player sets: the object, what hits it (soft mallet, stick, pluck, bow or scrape), where it is hit, how hard, how long it
  rings, how bright, the size. Where it's hit changes which modes sound, so moving that knob should be a joy by itself.
- It takes notes like LEAD and POLY SYNTH (`PLAYABLE` in `studio.js`: keys, SEQUENCER, ARPEGGIATOR), several at once.
- Its IN: any sound strikes it. DRUMS into it = the beat played on a gong.
- Gesture: click the object itself to hit it, where you click. The picture shows it swinging in its real modes.

**2. MARBLES**
- Marbles fall on pegs and bars the player places; every hit is a note in the scale. A `Player` (`sequencer.js`), so its cable plays any instrument.
- The movement has to be worked out ahead (about 150 ms) and the hits scheduled at their exact time. The picture then follows the sound.
- Same start, same fall: no dice in the physics, so a pattern can be repeated, saved and undone. A little chance only as a knob.
- Hits can stay free or be pulled to the beat (a knob between the two). How hard a marble lands is how loud the note is.
- Gesture: drag pegs, drop a marble with the mouse. Place them freely or on a loose grid: try both.
- Today notes carry no loudness (`press(inst, id, hz)`): look at how to add it without changing how the other instruments sound.

**Together:** a marble's landing place could also be where the bar is hit. In the scene, each hit can throw a small light.

**Done means:** the checklist in `docs/next-chapter.md` section 4, no NaN after minutes of knobs turned at random, and the user has played it.

**Ask first:** the name of the first one (plain: says what it does); which objects matter most; marbles free or on the beat by default.

## Picked next: RIPPLES and PINBALL (2026-12-20)

Both must work alone; together, a hit on the table starts a ring at the same spot in the water.

- **RIPPLES is in the studio**, by Sundvakt: a tray of water, up to eight stones. Every sound that comes in drops a ring, every stone it reaches plays it.
  Distance = time and loudness, left to right = where you hear it. Hits from MARBLES start their ring where they landed (FOLLOW HITS), everything else at the buoy.
  Click the water for a drop: eight sounds with PITCH, RANGE, BEND, LENGTH and TONE (added after the user played it: the fixed blip was too little).
  Played and approved otherwise.
- **PINBALL is in the studio**, by Rattle & Son: up to twelve bottle-cap bumpers (kick, snare, hi-hat, clap, tom, bell), two flippers, a plunger, up to four balls.
  Works alone with the kits of DRUMS and its own bells; its NOTES cable lets the bells play a STRIKE or synth instead. Hits start rings in RIPPLES. Played and approved by the user.
  Not done: balls don't hit each other, and with several balls each one is flipped by itself (PLAYS ITSELF), so a raised flipper can pass a ball it isn't meant for.
- Runners-up: PENDULUMS (weights that drift apart and line up again) and SPRING (a spring reverb to pull and kick).

## Picked next: ORCHESTRA (2026-12-20)

A whole orchestra in a box over the full width of the rack, by Casa Lumen, built in steps the user plays in between. Six sections as on a real stage,
seen from behind the conductor, each with its own NOTES (in) and OUT. Computed players and recordings of real ones (since step 3), in any mixture.

1. **In the studio:** stage, HIGH STRINGS (violins, violas), LOW STRINGS (cellos, basses), conductor, hall, sockets per section and for everyone. To be played by the user.
2. **In the studio:** PERCUSSION (timpani, tubular bells, bass drum, cymbals, gong) around the back, HARP AND KEYS (harp, celesta, glockenspiel) on the left.
   WHO picks one of them or shares the notes out by pitch. Rolls, sweeps, and clicking an instrument on the stage plays just that one. To be played by the user.
3. **In the studio:** BRASS behind the middle. With it, at the user's wish, richer sound and more variety: recordings from VSCO 2 CE (CC0, `devices/recordings`),
   blended with the made players by REAL; MADE OF, SIZE, SLOW and LOOSE per section; a mixing desk under the stage with two plug-ins per section
   and for everyone (`devices/plugins.js`); SOUNDS LIKE = templates that set it all. To be played by the user.
4. **In the studio:** WOODWINDS in the middle (flutes, oboes, clarinets, bassoons), from the same recordings. HOW has trills to the next note of the scale;
   VIBRATO far left takes the recordings played straight. The stage is full now. To be played by the user.
   **Also in the studio,** at the user's wish: hand playing on the beat (HAND ON) and in key, and players who are locked in with a click and hold their note or come back by themselves (CLICK).
5. Sections you drag closer (dry) or back (roomy), chords shared out over everyone, maybe a choir.

A section added later is out of EVERYONE by default (`late`, with `…Join: 1` in `FRESH`), so older racks keep their sound. For a new section: an entry at the END of `SECTIONS` and its instruments in `INSTRUMENTS`,
its `seats`, plate, jacks and `each` in `layout.json`, its figures in `parts.py`, its line in `help.js`.

## Picked next: BASS, VOICE RECORDER and SINGER (2026-12-22)

Picked by the user from a second round of ideas. The picks are settled. All three are built.
Suggested order: BASS (smallest, wanted most), VOICE RECORDER, SINGER.

**1. BASS is in the studio (2026-12-22),** as designed below, warm by default. Played and approved by the user. By Veloura. One voice, made for the low end; LEAD's `rubber` stays as it is for older racks.
- SOUND, a list that grows at the END: sub, rubber, acid, growl, plucked string, reed.
- Two layers: a clean mono sub that is never distorted, and a body above it that takes the filter, SQUELCH and DRIVE. So it can get filthy without losing its weight.
- SLIDE (tied notes glide, like `rubber`), ACCENT (loud notes open the filter too, not only the level), LENGTH, SUB, TONE.
- Gesture: the velvet strip is the instrument. Stroke along it to slide, higher up on it bites harder; the velvet stays darker where it was stroked. `kit/ribbon.js` is the start.
- Fits what exists: a SEQUENCER with FIT on bass already writes its line, and PUMP on DRUMS already ducks it.
- SEQUENCER has hard and soft steps now (right click a step, or H), for every instrument that listens to loudness. Players that send loudness (MARBLES) get accents without it.
- Measured: in tune within 3 cents from 33 to 440 Hz, about 3 to 5% of one core, six minutes of random knobs and notes without NaN or runaway.

**2. VOICE RECORDER is in the studio (2026-12-22),** as designed below. Second round after the user played it: looping is the main use, so it got a LOOP EDITOR. Third round: that had far too many keys; now the loop is picked on the wave itself, with six keys below it, a PAUSE that says so, and sub-modules: deck, loop editor, voice, keys, effects, in and out. By Vantis Orbital: a small, expensive pocket recorder that is complete by itself.
- Hold REC and talk, let go and it plays. Takes from the microphone, or from the rack through its IN. Short takes (up to about 30 s), several kept side by side.
- A glass disc that turns while it records and plays: grab it to scrub, throw it to spin, hold it to stop.
- Editing: trim, SPEED, PITCH (apart from each other), backwards, clean up (low cut and gate), level by itself.
- Looping: loop any part, snap its length to the rack's beat, record on top, take the last layer off, chop into pieces that the keys or a SEQUENCER play.
- Its own effects, small and in series: a delay, a reverb, and one for character (radio, tape, crush), all made for voice.
- Settings for the microphone: echo cancelling, noise suppression and automatic gain off, or music sounds terrible.
- Nothing is heard live by default: speakers into a microphone howl. A LISTEN key for headphones, off after every page load.
- The microphone is asked for on the first REC, never on page load, and let go when idle. Takes stay in this browser; save codes don't carry them.
- Recording on top has to be shifted back by the delay of the sound card and browser, or every layer lands late: it goes by what the browser reports (12 ms for a microphone that doesn't say), and LAYER SYNC corrects it. Measuring it with a click through the speakers would be the next step if that isn't close enough.
- Several takes: `opts.takes`, and `recordingsOf()` in `jar.js` for everything that keeps or cleans up recordings.
- Measured: pitch within 1 cent at every speed, layers within 0.1 ms in the engine itself, 3 to 6% of one core, ten runs of random knobs without NaN or runaway.

**3. SINGER**, by Institut K (built 2026-12-22; then rebuilt the same day with the user's wishes: a hologram and a loop). Type a line on its paper; it sings or says it.
- Each note takes the next syllable, a chord sings one together, a `~` in the line holds the vowel for one more note. SPEAK (or enter) says the whole line, RHYTHM puts the syllables on the grid.
- LOOP (asked for by the user the same day): the line goes round in whole 16ths, locked to the rack. LENGTH is the line itself or 1 beat to 8 bars. Vowels are at full strength within 20 ms of their step after any consonant. Notes played meanwhile only give the pitch.
- Its window was a flat X-ray first; the user asked for a low-poly, low-res, glitchy 3D head: now a hologram in a box, modelled in Blender.
- SNAP is the heart of it: from the up and down of speech to every syllable locked flat on a note of the scale. That is what makes a machine sound polite and wrong. MOOD draws the melody of the sentence.
- Text to sounds: our own rules (after the public domain scheme of the U.S. Naval Research Laboratory, 1976) plus a list of exceptions; `[HH AH L OW]` spells by sounds.
- Measured: in tune within 0.1 cent, no faults in six runs of random notes and knobs, 0.6% of one core for one voice, 5% for five with CHOIR. Loudness is level with BASS and FELT PIANO.
- How well it is understood: Windows' offline recogniser picks the right one of 65 short look-alike words about 78% of the time (its own voice: 98%). Weakest: "he" and "key" (heard as "fee"), "cow", "noon". The user likes some imperfection: tune by ear from here, not by score.
- Its own character and words: borrow the idea of a cold machine, never GLaDOS's voice, lines or look.

**Together:** SINGER into VOICE RECORDER to chop it up; BASS under both. A VOCODER would suit the recorder later.

**To settle with the user:** how rough SINGER should stay, and whether its words are clear enough in a song.

## Picked next: ACCOMPANIST (2026-12-22)

From a talk about a family of traditional instruments. A list of world music sounded too well trodden to the user; overtone music of the steppe didn't. The user can throat sing,
so instead of a synthetic singer: a band that listens to the player's own voice. By Tenger, a new maker. **In the studio. To be sung into by the user**, live first (headphones), or with a VOICE RECORDER or SINGER plugged into IN.
- It finds the low note and the whistled overtone. A horsehead fiddle bows the one and shadows the other, a jaw harp twangs on it, twelve strings ring by themselves, a drum grows into a gallop.
- They tune to the singer, come in one after another, answer in the breaths and wind down. Its NOTES send the melody to any instrument. Ordinary singing works too: the sung note is the melody then.
- Measured with made voices at 92, 148 and 212 Hz: every whistle right once it has settled, about 0.1 s behind, no false ones on a plain note, nothing on noise; the band within 3 cents; no NaN with random and broken input; 8 to 11% of one core.
- Not done: singing over loudspeakers (it hears itself). Subtracting its own sound from the microphone would be the way.
- Next in the family, if wanted: the jaw harp, the horsehead fiddle and the drum as instruments of their own.

## DUB VOICE (2026-12-22)

The user loved being sung back to by ACCOMPANIST and asked for something between that and VOICE RECORDER, for spoken words: "a dubstep radio reverb samplefest", like the echoing voice samples in reggae.
By Depot 44. It performs by itself, with many knobs to steer it (the user's choice). **In the studio. To be heard by the user.**
- TALK, let go, and the words are mixed: DUB, DUBSTEP, RADIO or JUNGLE. BUSY, CHOP, STUTTER and SURPRISE say how; tape echo, springs, wobble and a small radio say with what. THROW, DROP and SIREN are held by hand, the springs are kicked with a click, a click on a word plays it.
- Covers the old idea of a spring reverb as far as voices go. A SPRING effect for everything could reuse `Spring` from the worklet.
- Ideas for later: words that talk a bass sound (a vocoder), more styles.

## RIDDIM SECTION (2026-12-22)

The beat to go under DUB VOICE: "the whole band in one box" (the user's choice). By Nightjar Hi-Fi, a new maker: a sound system crew from the beach. The word riddim belongs to Jamaican music; the panel itself speaks plain English.
**In the studio. One of the user's favourites:** chords and bass that switch as one, clearly different moods, names for the sets. They cut up an interview with DUB VOICE and dropped it on top.
- Four players, a speaker box each: drums, bass, skank, bubble (the organ). A click on a box mutes it, and coming back splashes into the echo. Each has a volume and an OUT of its own.
- BEAT: one drop, rockers, steppers, dancehall, half-time. RIDDIM: six sets of chords and bass line, written for it. DUB = how much it mixes by itself. FILL rolls into the next bar, PULL UP winds the record back and starts from the top.
- MAKES ROOM: softer while a DUB VOICE talks, out of the way when a word is thrown.
- Ideas for later: a melodica on top, more riddims, a siren that answers.

## CHICHA BAND (2026-12-23)

The third band in a box, picked by the user. By **Fosforo**, a new maker: a print shop for concert posters. **To be heard by the user.**

- Drums, güiro, bass, organ and guitar; six tunes (scale, chords, melody and its answer), five grooves, solos for guitar, organ and drums.
- The guitar across the front is played with the mouse: press to pick, along the neck to slide, up or down to bend; every fret is a note of the tune. PLAYS off = the guitarist sits out and it's yours.
- Measured in `lab/chicha.js`: strings and organ in tune from 110 to 1400 Hz, no NaN with random settings, about as loud as ETHIO JAZZ BAND.
- Not done: shouts of the singer between the lines (a SINGER or DUB VOICE does that); notes from a SEQUENCER to the guitar.

## LOOM (2026-12-23)

Built, by Tenger. The user heard three sketches (a shuttle that plucks thread by thread, whole rows, a melody following the pattern) and liked the last two, so they are a switch: ROWS and PATTERN. Eight weaves to start from and MAKE ONE UP; the cloth turns round every few bars and changes colour.
By hand: hold a pedal, drag across the hanging threads like a harp, pull a thread out at its weight, click the grid. Measured with four modules that say their chord: 243 notes, none a half-tone from a chord note, about two thirds in the chord. **To be heard by the user.** Ideas for a V2: cloth of its own per colour, a second shuttle for a second instrument.

## ANT FARM (2026-12-23)

Built, by Casa Lumen. The user heard three sketches and wanted all of them, so they are three keys: TRAIL (from crumb to crumb, following each other's scent until all walk one round, a little apart), CARRY (out in silence, a run of notes on the way home) and DIG (seen from the side: tunnels from crumb to crumb, every chamber a note).
The same crumbs serve all three; higher up is a higher note, stones are in the way, brushing over the ground wipes a trail or lets a tunnel fall in. TRAIL settles after about six bars. Digging has no thump of its own as in the sketch: it plays the lowest note on the instrument. **To be heard by the user.** Ideas for a V2: two nests that compete, a rainy day that washes scent away.

## TAPE PLAYER (2026-12-23)

Built, by Institut K. The user's idea: a public domain library of voices, famous to esoteric, as a TP-7 and Walkman hybrid with tapes, to sample or to hand to DUB VOICE and VOICE RECORDER; and information about each voice front and centre.
Ten tapes. Left out: the Edison doll (its recording is no longer online; Völuspá took its place), Tennyson and Nightingale (first publication unclear), Night of the Living Dead, the Conet Project (not free), Artemis II (living astronauts).
**To be heard by the user**: the three Apollo cuts and the start of Roosevelt's speech were found by measuring, not by ear. Ideas for a V2: more shelves, own tapes, a SEQUENCER that calls phrases.

## RADIO CHATTER and SPACE BAND (2026-12-23)

The user's idea: Kerbal's Chatterer as a settable module, and a kit in a box with lots of space to go with it. The user heard six sketches, three each, and liked **all of them**, so they are all in. By a new maker, **Perigee** (left over from the moon programme). **Both modules themselves are still to be heard by the user.**

- RADIO CHATTER: ground and ship talk to each other. VOICES = Apollo, the same backwards, or a made-up language; six machines around them (beeps, sonar, breath, picture, whistlers, dial), each with a knob and a key for "now". DISTANCE makes the answer come later and the radio worse. Pips and pings take their notes from whatever band plays.
- SPACE BAND: ORBIT, VOYAGE and MOON LOUNGE, and six tunes that go with each of them (the first three are the sketches'). The window is played by hand, like a theremin. LIFT-OFF and WEIGHTLESS are its two big gestures.

## Picked next: BELL TOWER (2026-12-23)

New ways to drive notes, after MARBLES and PINBALL. The user likes them ("all amazing"); LOOM and ANT FARM are built.

- **BELL TOWER: tunes by swapping places.** English change ringing: every round each bell rings once, neighbours swap by strict rules, and no order returns before the whole cycle is through. Hypnotic; the least to do by hand.

## GLITCHER (2026-12-23)

The cheerful sibling of WRECKER, by Pokko. The user heard three sketches and wanted all of them, so they are three layers with a knob each: PIXELS (game bleeps and runs), SCRATCH ("candy scratch", the user's name:
the sound itself, crushed at the speed of one of its own notes) and CRUMBS (bits of what was just heard, hopping up in octaves and fifths). Its notes, second try (the user: "too out of scale, they blip all over the place"): the first version took the three loudest notes, and only 67 % of the bleeps were in the chord.
Now whoever knows the chord tells it: bands, CHORDS, SEQUENCER (`says(s)`). Only without one it listens, for a whole chord in a key, also on recordings that aren't tuned to 440, and learns a round that repeats. Bleeps walk up and down the chord instead of jumping, and the crushing no longer adds tones of its own.
Measured on 18 tunes (`harmony()` in `lab/glitcher.js`): 100 % in the chord when told, 86 % by ear; jumps over a fifth 38 % → 6 % and 18 %. **To be heard by the user.**
The same moments go to the scenery: PIXELS break a patch into chunky pixels and send up a little picture, SCRATCH lets a band slip, CRUMBS make tiles hop. The heart, held, is all of it at once.

## ROBOT VOICE (2026-12-24)

By **Dead Shift**, the first module made to reach a kind of band sound without being a band in a box: big beat of the late nineties, thick robot voices over rolling beats, and the drop. An homage: no notes, words or sounds come from anybody's track. The user heard three sketches and wanted **all three**, so they are a switch. **The module itself is to be heard by the user.**

- MOUTH: THROAT (a low chant whose vowels slide), WORDS (says the card), DRIP (one wet filter with drops).
- VOICE to RHYTHM turns the same sound from one long voice into a mouth that snaps on the 16ths. WAH is the big slow movement; made faster step by step it becomes the rhythm.
- WAIT holds everything back; let go, it drops on the next bar.
- Measured in `lab/robot.js`: the three mouths within 0.5 dB of each other, the sub back within 4 ms of the bar line and never broken after it, random settings stay clean, about 1.3 % of one processor core.
- Next: DROP-INS, then BREAKBEAT; an IN for your own voice.

## WRECKER (2026-12-23)

An effect by **Dead Shift** that plays destruction as a rhythm: that sets it apart from DRIVE (only distorts), BEAT REPEAT (only repeats) and MULTI-FX. The user heard three recordings and took **all three**, so they are a switch. **The module itself is to be heard by the user.**

- PRESS drags the sound to a stop, flattens it and lets it spring back with a blow on the beat. SHREDDER cuts it into strips that come back reversed, at the wrong speed, to one side or not at all. MELTDOWN: wrong numbers, memory stuck on a note, whining.
- DAMAGE grows over BUILDS OVER bars and starts again whole. The pattern comes back after REPEATS AFTER, so it grooves; NEW PATTERN takes another. WRECK IT (or a press on the boombox) = everything, for as long as it's held. SPARE BASS leaves the low notes whole.
- Measured in `lab/wrecker.js`: the press lets go within 1 ms of the beat, at DAMAGE 0 nothing changes, output within about 3 dB of what went in, also for a sound 20 dB quieter.
- Ideas for later: other victims in the press (a small piano, a toy car), a fourth way.

## CAPTIVE (2026-12-23)

INDUSTRIAL BAND's companion, by **Dead Shift** too. It began as a SHOUTER; the user wanted SINGER's head in it, behind bars, and of three recordings liked every whisper and no shout. So it only whispers. **The module itself is to be heard by the user.**

- Its words are SINGER's without vocal cords, said a phrase at a time. VOICE: megaphone, broken robot, monster (all three picked from the recordings).
- RESTLESS: faster, stammering, and the others in the cell say the last word after it. WITH THE BAND: the pressure next door makes it restless, and it speaks in every cut.
- IN takes the voice out of whatever is plugged in and leaves only air (a vocoder on noise). THROAT brings the voice back.
- SAY IT (or a click on the head), STUCK (held: the last syllable over and over). Notes take the next syllable.
- Measured in `lab/captive.js`: levels, random settings, SINGER unchanged to the last sample. Windows' speech recogniser understood most phrases in all three voices; whispers need a slow rhythm (dotted 1/8 at least) and little hall.
- Ideas for later: footsteps and keys in the corridor, a second cell that answers.

## INDUSTRIAL BAND (2026-12-23)

The fifth band in a box: layers of machines and dirt that pile up. By **Dead Shift**, a new maker: welders who stayed when the steelworks closed. The user heard three sketches first (machine, wall, decay) and wanted all three, so they are its styles. **The module itself is to be heard by the user.**

- Drums, bass, guitars, machine, scream, piano, drone, and YOURS: whatever is plugged into IN, levelled and driven like the rest. Each has a window (a click shuts it), a volume and an OUT.
- PRESSURE is the big wheel: every style has its own order in which layers come in (the coloured dots on the gauge), and more pressure is also more drive in the bass and denser hits. BUILDS OVER lets it climb by itself; from eight bars on the last bar of a round is a cut.
- CUT, for as long as it's held: only piano, drone and YOURS are left; let go, and all of it lands together on the next beat. BURST = the next bar at full pressure.
- RUST wears the tape, the machine and in the end the drums; DIRT drives everything; PUMP ducks the rest under kick and snare. It steps back for a DUB VOICE.
- Measured in `lab/industrial.js`: levels per layer and style, tuning of the guitars, no NaN with random settings.
- Ideas for later: own riffs from a SEQUENCER, more styles (a slow march, a broken waltz), a singer who shouts through it.

## DELTA BLUES (2026-12-23)

The fourth band in a box, and the smallest: one player, his thumb, his boot and a lot of space. By **Levee & Daughters**, a new maker: a porch by a brown river. The user heard one lick on three guitars first and picked steel and wood. **The module itself is to be heard by the user.**

- Slide, thumb bass, boot and harmonica (away at first). FORM: twelve bars, early change, eight bars, one chord. FEEL: slow drag, shuffle, hill stomp, walking, alone.
- SORROW is the big knob: fewer words, longer slides, a deeper shake, softer, further behind the beat.
- The glass is played with the mouse: press on a string, move to slide, hold still and it shakes; near a good note it is drawn there. SLIDE off = he leaves it to you. CRY = the high lick on the next beat, TURN = the last two bars of the song from the next bar.
- It keeps a slow beat of its own: half the rack's tempo from 84 BPM, a quarter from 168.
- Measured in `lab/delta.js`: levels per player, both guitars equally loud, no NaN with random settings.
- Ideas for later: a third guitar through a small tired amplifier (the third recording), more licks, a singer who hums.

## CHORDS, CHANCE and TREMOLO (2026-12-23)

ACCOMPANIST and ETHIO JAZZ BAND were tried and approved; these three came next. **To be heard by the user.**

- **CHORDS** (Pokko): seven keys, not eight: a scale has seven chords. The window holds their order (a column per place). It doesn't move the rack's KEY; that stays an idea.
  The keys that often come next glow faintly (fourths, fifths, thirds down): a hint, never a judgement.
- **CHANCE** (Rattle & Son): SEQUENCER and ARPEGGIATOR have a CHANCE knob for leaving notes out; this one also moves, repeats, softens and delays them, for any player. ROUND keeps the same dice for some bars.
- **TREMOLO** (Sundvakt): measured with a plain tone, every shape stays within 5 dB of the sound without it.

## ETHIO JAZZ BAND (2026-12-22)

The second band in a box, after the user asked for more kits "to drop in for a vibe". By Entoto Electric, a new maker. **In the studio. To be heard by the user.**
- Five players: drums, bass, chords (organ, electric piano or wah guitar), vibraphone, horns. A click on a stage mutes it; each has a volume and an OUT.
- TUNE: six tunes written for it, each a scale (tizita minor and major, bati minor and major, ambassel, anchihoye) with its chords, bass line and melody. BEAT: six-eight, funk, boogaloo, shuffle, ballad.
- SOLOS: how much somebody improvises. BREAK = one hit and silence for a bar, SOLO = eight bars for the next player. The bars are the tune's scale and can be played with the mouse; PLAYS off leaves them to the player.
- Bands still to pick from: desert blues (guitars, claps, calabash, drone), night-drive (synth bass, big drums, glassy chords), dusty trio (upright bass, brushes, electric piano).

## What we have, and what's missing

We are strong in held and drifting sound (DRONE, TEXTURE, NOISE, FREEZE, REVERB), in synth notes (LEAD, POLY SYNTH) and
in beats (DRUMS, BEAT REPEAT). What's thin:

1. **Things that are touched.** Almost everything is an oscillator or a recording. Little sounds hit, plucked, rubbed or blown,
   and what there is (glass, kalimba, toy in LEAD) is one preset with one character knob.
2. **The player's own voice and room.** Nothing gets in from outside except a VIDEO file.
3. **Harmony.** Several modules play chords, but nothing leads a piece from one chord to the next.
4. **Chance and play.** SEQUENCER and ARPEGGIATOR are grids. Nothing makes patterns by behaving.
5. **Bass.** It exists only as one LEAD sound (rubber).

## Sound makers

| Name | What it is | Why it's different | Light / scene | Size |
|---|---|---|---|---|
| **STRINGS & BARS** | Physical model: pick a thing (string, bar, plate, bell, skin, tube), what hits it, and where | Every note reacts to how it's played; one module covers harp, marimba, gong, oil drum. Its IN makes any sound hit it: DRUMS playing a bell | The struck thing glows and swings in its real modes | L |
| **BASS** | One-voice bass with slide, accent and squelch | Fills the low end. Reuses what `rubber` taught us | Warm low light from below | M |
| **MICROPHONE** | Live input with a gate, for everything after it | Voice, guitar, kitchen table into DELAY, FREEZE, SAMPLER. Nothing is recorded or sent by itself | The scene leans in when you speak | S |
| **RADIO** | A tuner across invented stations: numbers, weather, far music, static, all made live | Dialling is the instrument; stations can follow the rack's key | The balcony's radio plays it | M |
| **GRAINS** | A cloud from a recording: position, size, density, scatter | Turns any sample or VIDEO into an instrument; FREEZE does one moment, this moves | A swarm of sparks per grain | M |

## Things that play or steer

| Name | What it is | Why it's different | Light / scene | Size |
|---|---|---|---|---|
| **CHORDS** (built, see above) | Eight big keys, one chord each; sends notes to POLY SYNTH, bass note to a LEAD, and can move the rack's KEY | The one thing that makes pieces go somewhere. It suggests what could come next, never judges | The harmony's colour already exists (`tone()`), it would turn on the key press | M |
| **MARBLES** | Balls fall and bounce on pegs you place; every hit is a note in the scale | Patterns from physics, different each time but never random noise. The most fun to watch | The balls are lights, casting on the rack | M |
| **EUCLID** (needs a plainer name, e.g. ROUND BEATS) | Rings with hits spread evenly, each ring its own length | Rhythms that drift against each other; uses sounds we have | One ring of light per ring | S |
| **HAND** | Draw a movement with the mouse, it loops and turns up to four knobs | An LFO you perform. Is a `Mover`, so cables work already | A trail that repeats | S |

## Effects

| Name | What it is | Why it's different | Light / scene | Size |
|---|---|---|---|---|
| **VOCODER** | One sound speaks through another: two inputs, like CROSSFADER | Drums through a pad, voice through a synth. Best friend of MICROPHONE | Bands of light, one per band | M |
| **TAPE LOOP** | A loop you keep adding to: record over it, half speed, backwards, it wears out | The heart of ambient music, and we don't have it. SAMPLER is one take, this one grows | The scene's light layers up with every pass, and fades as the tape wears | M |
| **SPRING** | A small spring reverb you can kick | Character instead of space; stomp gives a crash | The whole picture wobbles | S |

Size: S = about a third of a session, M = half to one, L = one or more. Bodies in Blender are included; guesses, not promises.

## The order suggested before the user picked

1. **TAPE LOOP**: fits what Homebrew is (drone, ambient) best, and is something you play rather than set.
2. **STRINGS & BARS**: the biggest new family of sounds.
3. **CHORDS**: makes all the others musical together.
4. **MARBLES**: the one people will want to show each other.

MICROPHONE is small and makes TAPE LOOP and VOCODER far better, so it could ride along with either.

## Small additions to what exists
- DRUMS: kits from real-world hits (wood, glass, metal), made with the STRINGS & BARS model.
- LEAD: a reed (clarinet, duduk), a blown bottle, an e-piano, plucked strings.
- TEXTURE: rain, a night train, insects, a big machine room.
- Light effects still open: REVERB (light lingers), DRIVE (colours burn), PITCH SHIFTER (hue moves), CROSSFADER (two scenes fade into each other).

## Questions to settle first
- MICROPHONE: browsers ask for permission, and speakers can feed back. Fine with headphones only?
- Keep every module single-purpose, or try the first "several in one box with four big knobs" from the roadmap?

## GADGETS
Small boxes that each do one plain thing, by Kleinkram (die-cast, any colour, the name on embossed tape). COMBINER is the first: A to D in, one OUT, a level and a lamp key each. It exists for whatever takes only one cable (CAPTIVE, STRIKE, creatures...).
SPLITTER is the other way round: one IN, OUTs A to D with a level and a lamp key each. An OUT with nothing in it is silent; only A has a mixer channel by itself.
TAPPER sets the rack's tempo from four taps or more, and moves the beat so that the first tap was the one; four small keys correct it. V2 idea: tempo changes that play themselves.

## TINY BOXES
Pocket-sized boxes that are complete by themselves and one instrument together, by Platinchen (bare circuit boards). TINY DRUMS, TINY TUNE, TINY BASS, TINY NOISES and TINY EFFECTS are built: sixteen keys, a little screen and four patterns each; stand them side by side and a ribbon clicks in between.
Order matters: TINY EFFECTS works on what is to its left. Four fit side by side; the fifth clicks in above or below an end of the row. Idea for more: a tiny one that records.

**TINY GAME** (built 2026-12-23). When all five are joined, a landscape handheld puts itself together in the gap a 4 + 1 row leaves. Five colours of sand, one per box, to sort into bottles (the user's idea, after a game their partner loves).
A sorted colour gives its box a new part on the next half bar, so a new tune arrives piece by piece; every tune won stays in a list, next to the player's own. No timer, no losing, taking back is free. Levels get more mixed, then some have only one empty bottle and some have covered layers.
No buttons on the body: it is played by mouse or keyboard. The assembly: a spark collects a colour from each box and draws the outline, then each box sends its own parts, which land on the beat with the box's own sound; screws spin in, the cartridge starts the screen. When the row breaks they fly home. Idea: with four joined, the free connector flickers as a hint. A second cartridge, RIDE, was added on 2026-12-23: a race through the tune that plays (see CLAUDE.md).

## HORSEHEAD FIDDLE (2026-12-26)
The morin khuur of the steppe, by Tenger, made to stand beside a LOOM and be bowed by it. Two fiddles on a switch: HERDER (a skin over the box, a grainy bow) and CONCERT (wood, a lighter bow). Both were picked from three sketches; the third, recorded cello and violin notes put through the fiddle's box, "sounds off".
There are no free recordings of the instrument's single notes, so it is worked out live: a bow that holds the string and lets it slip. The lower string sounds along as a DRONE on the KEY or on what fits the chord. GALLOP among its bowings is the rhythm the instrument is known for; a scene seen from the saddle, paced by it, is noted in the ROADMAP.

## BAGPIPES (2026-12-28)
By **Blackthorn**: three pipe makers from three mountains who share one shed. It began with two HORSEHEAD FIDDLES on the two sticks of a GAMEPAD. Three sketches (Highland, uilleann, gaida), all three approved, so all three are in it on a switch.
Two pipers share the bag. Each stick plays one, and HARMONY moves the second to notes that go with the first: whatever two hands do, it's a duet. Each piper can also play BY ITSELF; then its stick only steers, and the buttons, plugged into the lit keys, switch pipes, tune, harmony and the autoplay itself.
The bag is a knob, made for a trigger: slack, the drones sag out of tune and stop; squeezed, everything gets louder and sharper.

## FIDDLE and BANJO (2026-12-26)
Two instruments for a hootenanny, Irish or bluegrass, by Levee & Daughters. The user's wish: modules that stand on their own and take notes from any cable, not a band in a box; a few built-in tunes are an extra. So TUNE begins at "as sent", and notes from a cable or the keyboard always come before a tune.
Both are real recordings, after computed ones all sounded "a bit odd": a violin (strokes and held notes) and a Windsor five-string from the 1920s. The fiddle has both bowings the user liked on a switch: singing (preferred) and bouncing. The banjo rolls through a held chord, or with ROLL ALONG through whatever chords the rack is on, a FIDDLE's tune too.
In the same spirit: UPRIGHT BASS (plays what it's sent, or makes a two-beat, walking or long line out of one held note or the chords around it) and BARN CROWD (boots, hands, mugs and hollers in one module, since they are one crowd: PEOPLE, LOOSE and the barn belong to all of them; each has its own knob, and a note picks which).

## TSALAL MACHINE (2026-12-27)
By **AntiStar Techlogiq**. The user's idea: "inserts silence on beats, like an anti-sequencer", after Ligotti. What it is not: a gate that chops on a pattern of volumes (TREMOLO, WRECKER). Here silence is the thing that is played: drawn, sent as notes, or eaten.
- HUNGER needs one bar to learn what is loud. With GROOVE MAKER and 4 a bar it takes exactly the four kicks.
- Measured in `lab/tsalal.js`: silent to the sample when a step begins, SWING included; steps side by side leave no gap; nothing changes the sound where there is no hole; no clicks in random settings.
- REVERB (2026-12-30, the user's idea: "so the stops can hang"): with MANESS on and the lever up, what feeds the reverb bus stops with the sound, but the reverb itself rings on through the silence. Down: everything stops, as before. Without a hole the two are the same (difference -104 dB).
- The dark in the place counts only what really goes missing: a silenced hi-hat under a full band hardly shows. A groove with holes is dusk, only a long silence is night.

## SWARM (2026-12-30)
By **AntiStar Techlogiq**. "Slow accumulating horror": after Han Young's needle piece (tttptiii.com), with their OK, none of its sound or pictures. Glass first, the user's choice out of needles, eyes and cracks.
- First sketch: "like high note xylophone dragging". Each crack had five clear tones and its run climbed evenly. Now about 150 tones a pane, noise for the thud, uneven runs.
- [x] The new glass: "sounds like glass, great job"
- [x] FULL VIEW: the seat behind the pane, a ship without fuel in a debris field (2026-12-30, reaction awaited). It adds no sound of its own: an alarm would be a new sound, sketches first

## Rules that bite when adding a module
- Plain names that say what it does; a line in `help.js` for every knob; a picture for the module list.
- Feedback loops (TAPE LOOP, SPRING, the model in STRINGS & BARS): a soft clipper and flat filters, then 20 s at maximum.
- In a worklet count blocks yourself; never trust `currentFrame` alone. One NaN silences the rack.
- Test for NaN by running it for minutes with its knobs being turned at random, not just once.
