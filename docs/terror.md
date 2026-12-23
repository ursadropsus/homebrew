# The model house: an instrument for awe-inspiring terror

Agreed with the user on 2026-12-23, after three recorded sketches they called chilling: a breathing reed, a pulse with sour strings, and a
radiant release. "C is full on reborn, but the other two feel as though pathways to it."

What it is: a capable tool for making this music, played through objects in a dark model house on a workbench. An instrument first, a
game-like thing second: no fail, no score, nothing to grind. Never corny: no skulls, organs, screams, thunder or stingers, and nothing from any
film. Wrongness is never pointed out. The music is original; the approach (one player who never stops for air, overtones that split
off, awe instead of shock) is borrowed, notes and recordings are not.

It stands alone: its own page (`instruments/terror/`), a sheet on the opening screen. The reed and the strings can become rack modules later.

## Two roads, one release
- **ROAD**: from the breathing reed to the sour strings; both in between.
- **DREAD**: the distance from pure tuning. At 0 everybody is on pure notes. Turned up, players peel off one by one and creep to the
  wrong note, the reed gets harsher and lower, the pulse comes closer. It never changes suddenly.
- **RELEASE**: hold it and everybody breathes in; let go and it opens on the next beat. Every player slides to the nearest note of a
  chord in pure ratios, so the ones who made it sour make it bright. The size is what was built up: from calm it is a soft glow.
  One viola never lets go of its quarter-tone, and is heard when the others stop. Nothing says so.
- Chords, bass and tune are matched sets, so the release always lands. KEY moves all of it.
- The reed can be played from the keyboard: one key is a long note, several are what it turns around.

## The objects
| Object | Sound |
|---|---|
| Fire | the low drone and the pulse. Stoked: warm and slow. Neglected: cold, and dread creeps up. It can be told to stay lit |
| Candles | each one a held player; drifts off its pitch as it burns down, pinched out it's silent. All out = silence |
| Salt | a poured line is a slide of the strings; crossings clash, a closed circle holds what is inside |
| Spirit board | letters are notes; the pointer drifts by itself and spells the reed's figure, or a hand leads it |
| The roof | the release: held, it lifts off the house; let go, light floods every room |

Everything an object does can also be set directly.

## The place
A model house on a workbench, one room lit at first (the parlour). More rooms later. Much later one of them turns out to hold the workbench.

## Steps
1. The parlour with fire, roof, ROAD, DREAD and RELEASE, live.
2. Candles and salt.
3. The spirit board.
4. More rooms, more sets of chords, the workbench.

## How it's built
- `kit/worklets/reed-pipe.js`: the reed. A valve (the reed) between a long and a short pipe, so it has all overtones. Runs at twice the rate.
- `kit/worklets/terror.js`: everything that sounds, and the conductor. Decides on the audio thread, so the release opens exactly on the beat.
- `kit/worklets/terror-music.js`: who plays what: calm notes, wrong notes, chords.
- Strings and brass are ORCHESTRA's CC0 recordings with a reader of their own: these players slide without end.
- `instruments/terror/`: the page. `make.py` (Blender) renders each light as a picture of its own (far lamp, hearth, the open house) and the roof alone;
  `view.js` adds them up as the sound says. The page never decides what sounds: phase, chord and dread come from the worklet 30 times a second.
- It is a page of its own, not one of the studio's modes, so it isn't in `MODES`. Its settings are kept in `homebrew.terror`.
- `lab/terror.js` measures it without a speaker. After a change in the worklet run `levels()` and `torture()`.
