# Automation: wires that press buttons

Talked through with the user on 2027-01-02. This is the plan and the reasons for it, so that the work can be picked up from here.
**Step 1 is built (2027-01-02): the wire, TIMER, and MUTE and SOLO as the first buttons.** What is settled, what is only proposed and what is open is marked as such.

## The idea
Gadgets in the spirit of Oxygen Not Included's automation: small boxes that sense, wait, decide and press, joined by wires. They reach what
no cable reaches today: buttons, keys, switches. The user's words: "not just building kooky ONI mechanics, but a weird kind of sequencer".

An ordinary sequencer is a **timeline**: everything has a bar number. This one is a chain of **events**: something happens *because something else
finished*. Theatre does it with cues ("when she reaches the door, fade the lights over 20 seconds, then start the rain"), and modular synths and
DAW-less setups do it with gates and triggers.

Where it came from: the user tried to make ambient music in Reason and had to draw a bar of insane length to hold one note. What they wanted to say was:

> play this note for 200 s, then ease off, let the delay run until it is quieter than a level I set, then start the next part

### What people should be able to build
- **Something you set off once** and watch unfold to its end: a Rube Goldberg machine, or simply how you like to sequence a song.
- **Something that lives**: it runs for hours, seeds itself and keeps surprising you. It's the same machine with one more wire, from the end back to the start.
- **A sleep machine**: download Homebrew, run it all night, decent drone music by the user and others, no YouTube. The first thing the user wants to build, and our test.
- **A sequencer of your own**: what mutes, flips, fades and moves on is up to your wiring.
- **A controller as a mixer**: a GAMEPAD's buttons on the MUTEs.
- **A second player**: the machine holds the snare while you play the kick, or plays the high keys while you play the low ones.
- And things built only because one can, like the calculators people make in Minecraft.

As everywhere (`heart-of-the-game.md`): never score it, never say what it's good for, leave the gap between the best factory and the best music alone.

## Settled with the user
1. **ONI's words and way.** A wire is **on or off**, it isn't a pulse. "Hold this for 200 s" is a wire that is on for 200 s.
   AND, OR, XOR, NOT mean what they mean there. (XOR = one or the other but not both. "Or after 60 s" is a plain OR.)
2. **Two streams.** The machine is a player of its own and never takes the mouse, the keys or the selection away from the person.
3. **Two languages: seconds and bars.** See below.
4. **Growth needs degrowth.** Whatever builds modules has to clear others away. "Very ecological" (the user).
5. **The sleep machine is the first test.**
6. **The look** (picked from stills, 2027-01-02): boxes of clear resin with the board inside ("I love the clear resin most"), and a wire that ends in a glass hand on the button. So the finger is no box of its own.
7. LFO and TREMOLO stay as they are for now; they were only an example. (Noted for later: a new LFO starts with SYNC off, which hides that it can count in bars.)

## Seconds and bars
How long a bar is depends on the tempo. In 4/4 a bar is four beats, so **seconds per bar = 240 / BPM**:

| BPM | one bar | 16 bars | 90 s is | 200 s is |
|---|---|---|---|---|
| 60 | 4 s | 64 s | 22.5 bars | 50 bars |
| 90 | 2.67 s | 42.7 s | 33.75 bars | 75 bars |
| 120 | 2 s | 32 s | 45 bars | 100 bars |
| 200 | 1.2 s | 19.2 s | 75 bars | 166.7 bars |

Change the tempo and a length in bars gets longer or shorter with the music; a length in seconds stays what it is. And 90 s rarely ends on a bar line,
which is why there are two separate questions, on every box that waits:

- **How long?** In seconds or in bars.
- **When does it land?** NOW, NEXT BEAT or NEXT BAR.

"Hold for 90 seconds, then wait for the next bar" needs both. Landing on the beat is always a choice, never forced. Two doors between the worlds:
a **BAR SENSOR** (on during bars 5 to 8, or every 16th bar), and a wire that starts a **SEQUENCER from its first step**.

## The boxes (proposed)
Separate small boxes joined by wires, not one box with a list inside: one has to see the signal travel. Names say what it does.

| Box | What it does | Sockets |
|---|---|---|
| **TIMER** | on for this long | IN starts it · ON while it runs · DONE as it ends |
| **SOUND SENSOR** | on while a sound is louder, or quieter, than your line | IN starts the listening (without a wire it always listens) · ON · DONE |
| **BAR SENSOR** | on during certain bars | ON |
| **LOGIC** | AND, OR, XOR, NOT on one switch | A, B · OUT |
| **MEMORY** | on until told otherwise | SET, RESET · OUT |
| **SLOW HAND** | turns a dial to a place, over a time you set | IN · DONE |
| **BUILDER** | sets modules down and clears them away | last, see step 5 |

Later, if wanted: a counter, a scroller, splitter and combiner for wires, sensors for what only Homebrew has (the chord changed, a creature is full,
an ant came home, lightning struck), ONI's BUFFER and FILTER gates (under other names: FILTER is a module already).

**DONE is what makes chains simple.** With only ON, "when A is over and it's quiet" is also true before A has begun and after B has ended, and every chain
would need a MEMORY to know whose turn it is. DONE is on for one step as a box finishes, so DONE into the next IN is a chain.

**A SOUND SENSOR has its own OR AFTER** (60 s to begin with): a long reverb or a FREEZE may never get quiet, and the chain would hang for good.
It can't be a TIMER and an OR beside it: both would finish in their own time and start the next part twice.

**The first box needs somebody to start it:** a TIMER has BEGINS ON START.

### The sleep machine, in boxes
    TIMER 1 (200 s, begins on START) ── ON ──> holds a note on DRONE or CHOIR
       └─ DONE ──> SOUND SENSOR (quieter than -50 dB, or after 60 s)
                      └─ DONE ──> TIMER 2 (150 s) ── ON ──> holds another note
                                     └─ DONE ──> SOUND SENSOR ── DONE ──> back to TIMER 1

## Rules
- **A wire does what the button does; it doesn't fake a mouse click.** A click needs the button on the page and in sight, and could take the mouse,
  the focus or the selection away. A little finger visibly presses it all the same.
- **It acts only when its signal changes.** So a hand can always overrule it, until the next change.
- **A chain reacts within the same step (a 16th), however long it is**, so the last box is as exact as the first (built like this instead of a step of delay per box). A box thinks at most four times a step and a TIMER lasts at least a step, so a loop can't spin faster than that.
- **Several wires on one button: it is down while any of them is on.**
- **Switches land exactly on the step**, also in recordings and in the listening room. A sensor is always a little late: a sound has to be heard first.
- **What a machine does is no step for undo, and isn't saved as the player's own setting.** The wiring is saved, the state it is in isn't.
- **STOP ends everything**: all wires off, held notes let go. START begins from the beginning.
- **On or off has to show without colour too** (bright and dark, not only green and red), and nothing large may blink fast.

## What is there already, and what is missing
Looked up in the code on 2027-01-02.

- **Dials: the two streams exist.** A `Param` (`kit/params.js`) keeps `base` (set by hand) and `value` (with movement from cables) apart; `modulate()` in `host.js` adds the cables up 50 times a second. Good for slow movement, too coarse for a cut on the beat.
- **Notes: exist.** `studio.press(inst, id, hz…)` and `lift(inst, id)` hold each note under an id. A box gets ids of its own. Not `playKey` in `main.js`: that one follows the player's selection.
- **Settings with choices: hardly.** A knob cable fits an `hb-knob` or `[data-press]`. `press: true` only exists on seven settings of BAGPIPES and steps to the next choice; `gate: true` (PIANO's PEDAL) comes nearer: on or off as the cable says. MUTE and SOLO (`devices/mixer.js`) have neither.
- **Keys that are no setting: missing.** BUILD, BREAK, PULL UP, LIFT-OFF, NEW TUNE and the like are click handlers in each body. They need a list of **named actions** per device (`static actions`: id, words, press or hold, what it does), which the panel's own button then uses as well.
- **Time.** The clock hands out steps about 150 ms ahead: `conductor.step`, then every device's `before(s, t, dur)`, then `step(s, t, dur)`. Signals belong before `before`. Who switches something needs the exact time `t`, so MUTE's gain has to take one (today it moves at once).
- **Hearing.** VOLUME FOLLOWER (`devices/follower.js`) already listens to a channel or an OUT (`opts.hears` + `from`, `studio.listen`): the SOUND SENSOR does the same.
- **Cables.** Three materials so far (`LOOK` in `cords.js`: rubber, woven, thin and shiny; the user loves that each does something else): wires get a fourth. `target()` in `cables.js` decides what a cable fits.
- **Codes and files.** The wiring is a new key in `opts`, so it has to go in `OPTS` in `code.js`, checked like everything from strangers.
- **Running all night.** A hidden page goes on already (`awake.js`), but the same file keeps the screen on while the rack runs. The sleep machine needs a dark mode that lets go of it.

## Order of work
Each step ends in something to play with.

1. **Wires and buttons. Built 2027-01-02.** Signals on the clock, the new cable, TIMER, and MUTE as the first button it reaches. *To try: a track that comes and goes by itself, exactly on the bar.*
   Before modelling: stills of the wire, the boxes and the little finger, for the user to choose from.
2. **A chain.** Wires that hold notes and press the first named actions, SOUND SENSOR, BAR SENSOR. *To try: a note that ends, rings out and wakes the next.*
3. **The sleep machine**, with the dark mode. Left running for a whole night: no gaps, no growing memory, no hanging notes. *To try: sleep.*
4. **LOGIC, MEMORY, SLOW HAND**, a wire into SEQUENCER's start, named actions for all modules, GAMEPAD buttons onto wires. *To try: a sequencer of one's own.*
5. **The BUILDER**, once the rest feels good. At most so many modules alive at once, at most one built per bar, and it only builds from what it was stocked with, so a rack from a code can't fill somebody's computer. Something new in exchange for something old.

The studio's own menus (choosing from the module list, deleting) are the BUILDER's, by name, never by moving the player's pointer.

## Open
- The boxes' maker is a new one, Harz & Draht (resin and wire). The user hasn't said anything about the name yet.
- The TIMER has no page in the manual yet, and nothing in it explains wires.
- Can a knob cable (an LFO, a GAMEPAD's button) go into a wire's IN, on above the middle? Proposed: yes, GAMEPAD as a mixer needs it.
- Where they're sold in a career (until then everybody has the TIMER: `ALWAYS` in `career.js`), and whether creatures or sugar have a part in it. Later.
- Plugging wires into creatures and the ants' economy. Later, and only if it's lovely by itself.
