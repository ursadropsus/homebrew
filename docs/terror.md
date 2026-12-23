# The model house: an instrument for awe-inspiring terror

Agreed with the user on 2026-12-23, after three recorded sketches they called chilling: a breathing reed, a pulse with sour strings, and a
radiant release. "C is full on reborn, but the other two feel as though pathways to it."

What it is: a capable tool for making this music, played through objects in a dark model house on a workbench. An instrument first, a
game-like thing second: no fail, no score, nothing to grind. Never corny: no skulls, organs, screams, thunder or stingers, and nothing from any
film. Wrongness is never pointed out. The music is original; the approach (one player who never stops for air, overtones that split
off, awe instead of shock) is borrowed, notes and recordings are not.

It stands alone: its own page (`instruments/terror/`). The way there is a journey from the studio, paid in DARKNESS (`docs/creatures.md`, 6c). The reed and the strings can become rack modules later.

## Two roads, one release
- **ROAD**: from the breathing reed to the sour strings; both in between.
- **DREAD**: the distance from pure tuning. At 0 everybody is on pure notes. Turned up, players peel off one by one and creep to the
  wrong note, the reed gets harsher and lower, the pulse comes closer. It never changes suddenly.
- **RELEASE**: hold it and everybody breathes in; let go and it opens on the next beat. Every player slides to the nearest note of a
  chord in pure ratios, so the ones who made it sour make it bright. The size is what was built up: from calm it is a soft glow.
  One viola never lets go of its quarter-tone, and is heard when the others stop. Nothing says so.
- Chords, bass and tune are matched sets, so the release always lands. KEY moves all of it.
- The reed can be played from the keyboard: one key is a long note, several are what it turns around.

## The ritual (the user's idea, 2026-12-23)
Dread and road are not set but caused: a ritual poured in salt, slowly completed. The music sees you. Like tickling a creature, but with the hand.
- The slate has 7 x 4 pins. Frost on the roof shows a mark; it is drawn from pin to pin, in any order and direction. Three marks, each starting where the last one ended.
- The house looks up once per pulse, never in between. One or two right lines since the last look: closer. Rushed, a wrong line, nothing: it turns away, and after
  a while finished lines slide off again. The pulse gets faster with dread, so the needle gets finer. A finished mark holds for good (a window lights up).
- How it is drawn is the road: one unbroken line = one breath = the reed; every new stroke = one more player = the strings.
- Then a circle round it all: at half way everybody breathes in, closed it opens on the beat. Let go early and they breathe out again.
- Fully cinematic (the user, 2026-12-24, who calls the rest perfect: keep it): nothing lies over the scene. No words, hints, help, tooltips, guides on the slate or mouse arrow (the hand is a
  small light). The scene says what is needed: the hearth breathes a faint ember until it is lit, frost on the roof shows the mark, and after the third one the circle.
  Obscure, but never illegible: if something confuses, make the clue itself readable, never explain it. Only a real fault (no sound, no strings) may put up a line of text.
- There is no menu and no setting (2026-12-24, the user's wish: strip it all out). The way out: esc, or the mouse held still on the dark for two seconds, which takes the room bit by bit and gives it back when let go. The fire goes out, and one is back at one's rack. Shift + F = full screen. A to L play the horn, Z and C change octave, X feeds the fire.
- A finished mark goes round (the user's wish: "many looping sigils", a long dark band in a box). Its ember walks one line per pulse and the pin it leaves is a note: across = a step of
  the scale, up = three. So the shape is a phrase one can learn to write; nothing says so. Poured in one breath it's wind (reed, horn, trumpet), in three or more strokes strings (cello, viola, violin).
- What keeps it from repeating: lengths of 7, 9 and 11 lines; two embers that meet (same pin, or lines that cross) lean on each other a half-tone; walking wears the salt, so notes fall
  silent; pouring over a line renews it. Once all marks lie there, a figure of one's own (four lines or more, inside) goes round too, four loops at most.
- Marks after the first ritual are worked out, not written: a closed line, the same upside down, with one corner cut. The principle is from kolams (closed lines, symmetry on dots); their figures aren't used:
  many are sacred or bring luck, and don't belong here.
- After the third mark dread is a tide. A circle closed at high water opens wide. The release takes all but the loop with the most salt, and what is left goes on in another room (`ROOMS`: key and scale).
- The house, once it has seen one ritual through and nobody touches the slate for half a minute, goes on by itself: pours worn lines again, every third or so with a corner one pin
  further (no sound, no word), draws the next marks, and closes the circle. About six minutes per ritual. Before its first ritual it only mends.
- Nothing fails or ends: the worst is that it looks away. Marks are our own, never borrowed signs. The sliders are only for listening to one place in the music now: `?sliders` in the address.
- Still rough: the slate and salt are drawn, not modelled; drawing needs a mouse (the sliders have keys).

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
2. Salt: marks that go round (done, rough). Candles.
   Next if the loops hold: a slate as a rack module that plays any instrument (dread as a knob cable), the reed and the sour strings as modules, the house as a scene. In the rack the tempo is fixed: dread there tightens in steps (half, whole, double).
3. The spirit board.
4. More rooms, more sets of chords, the workbench.

## How it's built
- `kit/worklets/reed-pipe.js`: the reed. A valve (the reed) between a long and a short pipe, so it has all overtones. Runs at twice the rate.
- `kit/worklets/terror.js`: everything that sounds, and the conductor. Decides on the audio thread, so the release opens exactly on the beat.
- `kit/worklets/terror-music.js`: who plays what: calm notes, wrong notes, chords.
- Strings and brass are ORCHESTRA's CC0 recordings with a reader of their own: these players slide without end.
- `instruments/terror/`: the page. `make.py` (Blender) renders each light as a picture of its own (far lamp, hearth, the open house) and the roof alone;
  `view.js` adds them up as the sound says. The page never decides what sounds: phase, chord and dread come from the worklet 30 times a second.
- `kit/worklets/salt-loops.js`: what a pin sounds like, when embers meet, the rooms; shared by page and worklet. The page owns the salt and sends all loops once per pulse (`loops`); the
  worklet walks them, so every note is on the pulse, and reports where they are (`at`). `lab/terror.js`: `loops()` = balance, `tuning()`, `alone()` = the house by itself.
- `rite.js`: the ritual's rules, pure sums. `slate.js`: salt, pins, embers, frost. After changing a number run `hands()` in `lab/terror.js`: steady hands must get there, scribbling must not.
- It is a page of its own, not one of the studio's modes, so it isn't in `MODES`. What it remembers (`homebrew.studio.dollhouse`) belongs to the mode one came from and is in `KEPT`: starting that over makes the house forget, too. Opened without `?from=` it keeps `homebrew.terror`.
- `lab/terror.js` measures it without a speaker. After a change in the worklet run `levels()` and `torture()`.
