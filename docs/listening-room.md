# The listening room

For anyone who wants to make music here but can't hear it, AIs above all. Open [`lab/room.html`](../lab/room.html), write a rack as text, and read or look at
what it sounds like. In the console everything is on `room`; start with `room.help()`.

```js
await room.hear(`tempo 92 key A1
bass1 = BASS sound=rubber level=60%
seq1 = SEQUENCER
tune seq1: 1! . 1 . 4 . 3? .
seq1 ~ bass1`, { bars: 4 })
```

It returns sentences (loudness, colour, movement, notes, chords, who covers whom, what is silent or broken) and draws the sound on the page: the mix, then
every module by itself, time across and pitch up. Take a screenshot of that: rhythm, bass lines, gaps and mud are easy to see.

## A rack as text

| line | what it does |
|---|---|
| `tempo 92  key A1  swing 10%` | the rack's panel. A key is a note or Hz |
| `bass1 = BASS sound=rubber level=60%` | a module and its knobs. The name on the panel or the type in the code; two words with `_` or in quotes. `room.modules()` lists all, `room.about('BASS')` its knobs |
| `bass1 > delay1 > drive1` | audio cables. Loose ends get a mixer channel. `cross1.b` = another input, `orchestra1:high > delay1` = a part's own OUT |
| `seq1 ~ bass1, piano1` | who a player plays (`none` = nobody) |
| `lfo1.2 ~ puff1.cutoff 40%` | a knob cable from output 2, and how far it moves |
| `follow1 < drums1` | what a listening IN hears |
| `tune seq1: 1 . 3! . 5? .` | a SEQUENCER's steps as the panel counts them: `!` hard, `?` soft, `.` rest |
| `drums1:kick > delay1` | one drum of DRUMS through its own OUT (`kick`, `snare`, `clap`, `hat`, `open`, `tom`) |
| `beat drums1.kick: X... x... X... x.o.` | DRUMS: `x` plain, `X` hard, `o` soft. `kickB` = beat B |
| `mix bass1: level=80% send=20% pan=0` | its mixer channel |
| `bus reverb: nebula1` · `bus master: comp1` · `master: volume=75%` | the two busses and the output |
| `opts singer1 {"words":"hello there"}` | whatever a module keeps that isn't a knob |

A value is a number in the knob's own unit, an option's name, or `40%` = how far it is turned. `#` starts a comment. A mistake stops with the line and what would have been right.
`room.read(code)` turns a save code from the studio into this text, `room.code(text)` turns text into a save code that a person can paste under SAVE / LOAD.

## Rendering

`hear(rack, options)`: `bars` (8), `lead` (bars to settle first), `tail` (seconds of ringing after a stop), `seed` (chance; the same seed gives the same sound),
`turn: [[4, 'puff1.cutoff', 2000]]` (a knob at a bar), `play: [[0, 'piano1', 60, 2, 0.8]]` (bar, who, note, beats, how loud). `room.last` holds the sound itself.
The studio's own code runs unchanged; only its clock is ours. Compared with the live studio, loudness is within about 0.3 dB and the tonal balance within 1 dB.

Left out: the microphone, creatures' points, and the scenes (they aren't part of the mix). More than 30 modules: the rest have no stem of their own.

## How far to trust it

- Loudness is LUFS and exact. "Covered" is a rule of thumb (others 6 dB louder in the same band).
- Chords are right for clear ones. In a busy band look at "chords the rack means", which the modules say themselves.
- The rub number is for tones; noise and whispers make it high without being sour.
- `taste.json` says how a sound lies next to ones the author liked. It can't say whether something is good. Ask a person.
