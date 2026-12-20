# New modules: ideas

Written 2026-12-20 as the start for a fresh session. **All of this is a proposal; nothing is decided or built.**
`CLAUDE.md` has the working rules, `ROADMAP.md` what exists.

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
| **CHORDS** | Eight big keys, one chord each; sends notes to POLY SYNTH, bass note to a LEAD, and can move the rack's KEY | The one thing that makes pieces go somewhere. It suggests what could come next, never judges | The harmony's colour already exists (`tone()`), it would turn on the key press | M |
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

## A suggestion for the order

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
- Which one first, and is the user after new **sounds**, new ways to **play**, or new things to **watch**?
- MICROPHONE: browsers ask for permission, and speakers can feed back. Fine with headphones only?
- Keep every module single-purpose, or try the first "several in one box with four big knobs" from the roadmap?

## Rules that bite when adding a module
- Plain names that say what it does; a line in `help.js` for every knob; a picture for the module list.
- Feedback loops (TAPE LOOP, SPRING, the model in STRINGS & BARS): a soft clipper and flat filters, then 20 s at maximum.
- In a worklet count blocks yourself; never trust `currentFrame` alone. One NaN silences the rack.
- Test for NaN by running it for minutes with its knobs being turned at random, not just once.
