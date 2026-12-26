# Creatures: living things in containers that feed on the music

Written 2026-12-22 from the user's brief. **Decided with the user the same day** (section 0); the rest is the plan,
open where it says so. `CLAUDE.md` has the working rules, `ROADMAP.md` what exists.

## 0. Decided (2026-12-22)
- **The loop:** plug creatures in, they turn sound into points of several kinds, points buy new modules in a shop.
  You don't buy creatures: they are the audience, the converters from sound to currency. No gigs or concerts to earn.
- **Creatures are free**, from the start. The economy's basics (points, a wallet, a counter) come in while they are built; the shop later.
- **No feeding by hand:** the sound itself is the diet. Since 2026-12-27 there is one treat: sugar cubes for SLIME (SUGAR JAR). It doesn't replace the sound: without it a creature still sleeps and makes nothing.
- **They live only on the rack**, as modules (less to draw).
- **They earn only while plugged in and the rack runs.** Nothing while away.
- **First three:** SLIME, FIREFLIES, POLYP. **Built the same day** (see `CLAUDE.md` for where the code is): the till counts SLIME, LIGHT and WARMTH; no shop yet.

## 1. What the user wants
- Music-reactive flora and fauna, each living in a jar or another strange container, plugged into the rack like any module.
- Small, performative, very fluid, ALIVE. Highly polished, modelled, textured: each species shows off a different
  material and effect (slime, flesh, glowing gas and fireflies, and many more).
- Audio-wise a creature can make notes, be an effect, or make no sound at all and only react.
- They are the game's economy: like an idle game, they build up points of different kinds, with esoteric but
  forgiving variety and combinations. Later the points buy modules in a shop (makers as brands) in a career mode.

## 2. What must survive
- **Never score taste.** A creature eats what can be measured (lows, hits, a steady pulse, long notes, consonance,
  change, quiet), the way phenomena check the rack. It never decides whether the music is good.
- **Forgiving.** Nothing dies, starves or is lost. A hungry creature only slows down and sleeps; it wakes when fed.
  Wrong combinations give less, never less than nothing.
- **Sound first.** A creature that is an effect must be as clean as any other effect (ramps, no NaN, stable feedback).
  Its picture never drops a note: drawn in the worker like the other moving parts, within the frame budget.
- **Saves keep working.** Species and containers are lists that grow at the END. The wallet is not part of the rack
  doc, undo or save codes (like discoveries): pasting a stranger's code gives you their creatures, not their points.
- **Demos earn nothing**, and neither does a rack while a demo plays.
- **Plain names** on the panel: SLIME, FIREFLIES, MOSS. The lore can be strange; the labels say what a knob does.

## 3. A creature, as a module
A new family, `creature`. One base class, `Creature` (`devices/creature.js`), and an export map of species
(`devices/species.js`, grows at the END), like `textures.js` and `fx.js`. Every creature has:

- **A container**, its Blender body: jar, bell jar, petri dish, aquarium, lantern, specimen tube, biscuit tin,
  gourd, light bulb, snow globe. Containers belong to makers (Casa Lumen glass, Depot 44 army tins, Saaz Ghar gourds,
  Rattle & Son biscuit tins), so a creature also says who sells it. The existing JAR's fireflies are the first sketch of this.
- **The creature itself**, live, drawn in `live-worker.js` with its own shader (section 5). Never a baked picture: it moves all the time.
- **A role**, one of:
  1. *Listener* (no sound): only an IN. It feeds and reacts. Anything can be plugged into it, and it is plugged by
     the same rules as VOLUME FOLLOWER (`opts.hears` + `from`).
  2. *Effect*: sound goes through its body and comes out changed by what it is doing (the slime's shape is the filter).
  3. *Singer*: a `Player`. It sends notes down a note cable when it is fed: chirps, drips, spores falling as notes.
  4. *Mover*: knob cables from its body (heartbeat, breath, glow), as a `Mover` with `out(slot)` like DRAWPAD.
  Most species are a listener plus one of the others.
- **A diet**: what it eats, read from its IN with a small copy of `scenes/ear.js` (bands, hits, harmony, how long it has gone on).
  Each species likes two or three things and is indifferent to the rest. Its appetite is a smooth 0..1, never a pass/fail.
- **Fullness**: eating the same thing for a long time fills it up, so it wants something else. This is what makes it
  performative: a creature fed one drone overnight plateaus; one that hears the music change keeps going.
- **A genome**: a handful of numbers in `opts` (seed, size, colour, what it has eaten most). It drifts slowly with the diet:
  a slime raised on bass grows heavier and darker, fireflies raised on fast hats flash quicker. Numbers only, so save codes
  carry them with no change to `OPTS`.
- **A yield**: the kind of point it makes (section 4), at a rate = base × appetite × (1 − fullness) × what it lives with.

## 4. The economy
**Points of different kinds**, each made by some species. A first set, named for what they are:
SPORES (plants and fungi), LIGHT (glowing things), SLIME (soft things), WARMTH (fleshy things). More come with more species.

**Combinations** (esoteric, but you can't get it wrong):
- *Food chains*: a creature's output is another's food. Fireflies make light; moss plugged after them grows on it. A chain of
  three yields more than three apart. Found chains are recorded like phenomena, with a hint while unknown.
- *Colonies*: two of a species in the same container, or next to each other, breed a variant (a genome between the two, plus a
  small surprise). Variants are kept in a catalogue like the discoveries: collecting them is its own long game.
- *Moods*: some species like each other (slime and moss), some ignore each other; none harm each other. A pairing only adds.
- *Where they sit in the sound*: a creature on the reverb bus eats something else than one on a dry channel. Same rack, other diet.

**Idle**: points build up only while a creature is plugged in and the rack plays. Nothing while away.
break, creatures digest what they ate: a short trickle, capped (an hour's worth at most). To decide with the user.

**Spending**: the wallet lives in `homebrew.studio.wallet`. For now points only show, on a small counter (a till, a scale,
jars of each kind on the shelf). The shop is slice 2 of the gamification road in `ROADMAP.md`: modules priced by maker,
each maker taking the points that suit it (Saaz Ghar takes WARMTH, Vantis Orbital LIGHT). Sandbox stays: everything open, no wallet.
Pure sums go in `instruments/studio/economy.js`, like `phenomena.js`: a snapshot in, numbers out, testable in the console.

## 5. Species: a first list
Each one a different material, so together they show off the range. Role, diet, what it makes, how it's drawn.

| Species | Container | Role | Eats | Makes | Look and technique |
|---|---|---|---|---|---|
| SLIME | petri dish under a bell jar | effect: a gooey vowel filter whose vowel is its shape; hits make it jiggle and the filter with it | hits, lows | SLIME | raymarched metaballs (an SDF in the shader), fake subsurface from the thickness, refraction of the glass, bubbles rising inside; soft body = a few springs |
| FIREFLIES | paper lantern or glass bulb | listener + mover: each fly flashes on its own and pulls the others towards the beat (coupled oscillators), so a steady pulse makes them flash together | a steady pulse, highs | LIGHT | a cloud of low-res volumetric noise, point sprites with trails, additive; the swarm syncing up is the show |
| POLYP (the fleshy one) | specimen tube in fluid | singer: mouths open and hum notes of the chord it hears | long notes, consonance | WARMTH | displaced mesh, veins from Voronoi noise, wet specular, slow peristalsis; the mouth that sings is the one that opens |
| MOSS | biscuit tin of earth | listener: grows over the inside of the tin over minutes, flowers when the music changes | quiet, sustained drones, change | SPORES | a growth map spreading by reaction-diffusion, instanced strands that lean in the lows |
| JELLYFISH | aquarium | effect: a slow chorus that pulses with its bell | slow swells | LIGHT | translucent bell with fresnel rim, ribbon tentacles as verlet chains, caustics on the floor |
| MUSHROOMS | glass cloche on a log | singer: caps release spores that fall as notes, like rain | hits, highs | SPORES | glowing gills, spores as particles that land on the beat |
| GEODE | cracked stone | listener: crystals grow a facet on every consonant interval held | intervals | LIGHT | refractive faceted mesh, dispersion, growth by adding facets |
| WORMS | army tin of soil | mover: tunnels follow the lows, cables carry how deep they are | lows | SPORES | soil cut away like an ant farm, worm bodies as tubes along a path |
| MOTHS | around a light bulb | listener: flock to the brightest band of the spectrum | highs, brightness | WARMTH | dusty wings, flocking (boids), shadows on the shade |
| EYE | jar of formaldehyde | listener: follows the mouse and whatever is loudest, blinks on hits | any | WARMTH | wet iris shader, floating debris, warped by the jar |

Slice 1 should be three that differ most in role and material: **SLIME** (effect, goo), **FIREFLIES** (listener + mover, light
and gas) and **POLYP** (singer, flesh). Then the economy has three kinds of point, one food chain and one colony to find.

## 6. How it's built
- Base: `devices/creature.js` (`Creature`: diet, fullness, genome, yield; an `Ear` on its IN), species in `devices/species.js`.
- Bodies: each creature in `devices/bodies/<species>/` with `make.py`, like every module; the glass is an extra drawn over the creature.
  The creature is drawn by `critter-worker.js` (one WebGL2 context for all) from a fragment shader in `<species>/look.js`; the page sends its state ~40 times a second.
- Cost: a creature costs at most ~0.5 ms a frame; ten on a rack stay under the screens' budget. Shaders checked in
  `lab/light-shaders.html` first (one bad shader takes WebGL away from the whole browser).
- Economy: `instruments/studio/economy.js` (pure), the wallet counter on the top bar, catalogue of variants next to discoveries.
- Help: every knob gets a line in `help.js`; the MANUAL gets a lesson on feeding a creature (data only, `lessons.js`).

**Done means** (for each species): the checklist in `docs/next-chapter.md` section 4, no NaN after minutes of random knobs
and input, it costs what it should, and the user has played it and watched it live.

## 6b. Tickling and EARGASMS (built for SLIME, 2026-12-22)
Every creature has a spot of its own for life. For SLIME that is a note and a pace: a tone sliding back and forth over it (DRONE's PITCH moved by an LFO)
strokes it. PITCH is where, AMOUNT how long the strokes, SPEED how fast; leaps don't count. It shivers, blushes, and wants it faster the more excited it is, so an LFO left
alone only gets it purring. It shows what it wants: too slow and it stretches up and rocks at exactly the pace it would like, too fast and it ducks with its eyes squeezed, just right and it melts;
words pop out of the glass with the strokes, and near the top the glass rattles. At the top: EARGASM, twice the points for 30 seconds, then a rest of two and a half minutes. Missing it costs nothing.
Next: FIREFLIES (rhythms) and POLYP (swells) with a touch of their own; found spots noted in the manual; two going off at once move the scene.

## 6c. Turning: DARKNESS and the way to the Dollhouse (agreed with the user, 2026-12-24)
Some combinations turn a thing into its opposite; most do nothing. This is the first and the easy one, meant to be found: it teaches that who made a module matters.
1. **Built.** FIREFLIES that eat anything by Dead Shift (INDUSTRIAL BAND, CAPTIVE, WRECKER; `turned` in `devices/creature.js`) go black one after the other, in about 14 seconds of sound, and turn back when it's unplugged or switched off.
   Black, they eat any sound at all, make DARKNESS instead of LIGHT (CAPTIVE alone about 5 a minute, measured), and GLOW is upside down: high between the flashes, dipping on them.
   DARKNESS is `hidden`: no vial on the till, no mention in the shop, before the first was made. With a Dead Shift module in the rack that they don't hear, one fly now and then drifts to its side of the glass and is black for a moment. Never a word about why.
2. **Built.** DARKNESS pays for one journey: the Dollhouse (`instruments/terror`, a page of its own, unchanged). Price `HOUSE` in `career.js`: 15, about three minutes of CAPTIVE. From the first DARKNESS on, the list of places (`travel.js`)
   has a row without a name, only its price; the scene grows darker from the edges in with every DARKNESS made (`.gloom`), and the scene key flashes violet once there is enough; both end with the first visit. Outside a career the scene key opens that list too from then on, instead of stepping through the scenes. Going there: the rack stops and is saved, night falls,
   and the page changes (`enterHouse` in main.js). Paid once, it stays open in that mode (`homebrew.studio.house`, in `KEPT`: starting a mode over closes it again, so the whole path can be walked anew). `?from=…` tells the house which mode to go back to. It is no longer on the opening screen or the front page.
3. **After that.** SALT SLATE, a module brought home from there: the sigil that survives a release plays any instrument. What DARKNESS does to other creatures is open.

## 7. Still open
- The names of the kinds of point (now SLIME, LIGHT, WARMTH; SPORES comes with the plants).
- What the shop sells first, and its prices.

## FOOD (for testing)

A pink box by Kleinkram (`devices/food.js`), under CREATURES in the list, always owned in a career and never for sale: while it is in what
a creature hears, that creature makes AMOUNT points a second on top (1 to 100, 20 at first) and never gets full. The rule is `treat()` in
`instruments/studio/till.js`. FOOD → WRECKER or another Dead Shift module → FIREFLIES makes DARKNESS. Before a real release take it out of
`ALWAYS` (`career.js`) and `GROUPS` (`faces.js`); leave the class, or racks that hold one can't load.
