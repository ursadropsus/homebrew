# Career: earning modules

Status: plan, agreed in outline 2026-12-22. Creatures (`docs/creatures.md`) make the points; this is where they are spent.

## Decided

- **Three ways to play, picked on an opening screen:** TUTORIAL, CAREER and SANDBOX, plain buttons for now. They are separate:
  each keeps its own rack, progress and wallet. Each has a **reset** (for players starting over, and for testing).
- **Buying a module unlocks it for good** in that career: as many copies as you like. A reset takes it away again.
- **Each scene is a shop**, run by the makers who belong there. **Travelling** to another scene costs a little LIGHT.
- **Save codes** are a SANDBOX thing. Loaded in a career, modules you don't own come **on loan** (see below).
- **Spending is juicy and obvious:** the player sees the points leave, sees what they bought, and has time to read it.
- **Shops have no shopkeepers or lines.** The scene itself is the shop: the modules for sale stand in it, labelled like a
  catalogue (the IKEA tags on everything in Fight Club's flat; RDR2's catalogue pages), with good mouse-overs.

## Pacing: a rush, then a slope

The first minutes should be generous: a purchase within about a minute, several in the first five, the first journey before ten.
Then each next thing takes a little longer, and the big modules are long goals.

| Phase | Play time | What happens |
|---|---|---|
| Rush | 0–6 min | 4–5 small modules, 3 to 20 points each (a lone DRONE feeds a SLIME about 4 a minute). FIREFLIES arrives as a gift after the second purchase (it makes LIGHT, needed to travel). |
| Opening up | 5–20 min | First journey (about 10 LIGHT). Mid modules, 40 to 120. |
| Settling | 20–60 min | Instruments and players, 150 to 400, in mixed kinds of points: keeping several creatures fed is the way to afford them. |
| Rare | 1 h+ | The large pieces (ORCHESTRA, PINBALL, VIDEO, JAR), 600 to 1500 in a mix of all kinds. |

POLYP comes with the fourth purchase.

A career starts at CAMPFIRE with a DRONE plugged into a SLIME, so points flow from the first second. Earnings rise as you add
creatures and feed them different things; a creature that hears the same thing for long fills up and slows down (`Belly.full`),
so changing the music is what keeps the income going. The numbers above are targets: measure them in play
(a bench run feeding the starting rack) and tune the prices, never the creatures' rates, once players have wallets.

## Who sells where

| Scene | Shops | Modules |
|---|---|---|
| CAMPFIRE | Rattle & Son's cart, Saaz Ghar traders, Tenger's wagon, Levee & Daughters' porch, Blackthorn's shed | TEXTURE, FILTER, CHANCE, PINBALL · TANPURA, BANSURI, TABLA, SITAR · ACCOMPANIST, LOOM, HORSEHEAD FIDDLE · DELTA BLUES, ACOUSTIC GUITAR, FIDDLE, BANJO, UPRIGHT BASS, BARN CROWD · BAGPIPES |
| CITY BALCONY | Pokko store, Depot 44 surplus | DRUMS, LEAD, ARPEGGIATOR, CHORDS, MARBLES, GLITCHER · SAMPLER, SEQUENCER, NOISE, DUB VOICE |
| BEACH | Sundvakt, Nightjar Hi-Fi's sound system, Kleinkram's stall, Platinchen's stall | DELAY, REVERB, DRONE, BEAT REPEAT, TREMOLO, RIPPLES · RIDDIM SECTION · COMBINER, SPLITTER, TAPPER · TINY DRUMS, TINY TUNE, TINY BASS, TINY NOISES, TINY EFFECTS |
| ORBIT | Vantis Orbital commissary, Institut K, Perigee | VIDEO, PITCH SHIFTER, FREEZE, MULTI-FX, DRAWPAD, VOICE RECORDER · ENVELOPE, LFO, VOLUME FOLLOWER, SINGER, TAPE PLAYER · RADIO CHATTER, SPACE BAND |
| FOUNDRY | Grundwerk, Entoto Electric's bandstand, Dead Shift's closed hall | DRIVE, COMPRESSOR, EQ, CROSSFADER · ETHIO JAZZ BAND · INDUSTRIAL BAND, CAPTIVE, WRECKER, ROBOT VOICE · CHOIR |
| NEON COAST | Veloura, Casa Lumen lounge, Fosforo's poster wall | GROOVE MAKER, BASS, HARMONIZER · POLY SYNTH, CHORUS, STRIKE, ORCHESTRA, JAR, FELT PIANO, PIANO, ANT FARM, PHRASING · CHICHA BAND |

Each maker asks for certain kinds of points (Vantis: LIGHT, Casa Lumen: WARMTH, Rattle & Son: SLIME); the big pieces ask for a mix.
The first shop (CAMPFIRE) must hold the rush's cheap modules. New makers and scenes slot into this table.

## The shop in the scene

*Since 2027-01-01 there is no SHOP key any more: one walks into the shops, from the map or from the module list. What follows is left for PARIS' paint seller, and for a browser that can't show a shop in 3D.*

SHOP on the scene plate turned the place into a shop: the rack slides down and fades (as HIDE ALL), and the modules for sale
appear standing in the scene, on its surfaces (a log by the fire, the balcony rail, the station's shelf), small and lit by its
light. Spots are 3D points in the scene's `place.json`, put on screen with the scene's camera (`projector()`), so they sit right in the picture.

Each has a sign standing in the place above it, as in Fight Club's catalogue scene: lettering on the air, no card, upright
and turned a little towards the middle, drawn through the scene's own camera so it recedes with the room. Name, price as
point icons, maker. Owned ones say so and stay dimmed. Mouse over: the module lifts a little, the sign says more (what it
does, what's missing) and grows upward where it stands. Too dear: the missing points show in red, and how long that is at the
present rate ("about 4 min"). No phrase plays on mouse-over: decided against (2026-12-22).

*Built (`shop.js`, `shop.css`).* Every place has stands of its own, rendered into its scene in Blender: tree stumps at the
campfire, low wooden boxes on the balcony counter, driftwood planks on the beach, hologram emitters on the station
desk (the module floats in a fading beam), iron blocks in the foundry, white plinths with a neon line at the coast. `make.py -- --only shop` (`shop()` in
`scenes/blend.py`) finds the surface under each spot with a ray from the camera, builds the stand there, renders it in the
scene's light with the place as a shadow catcher (shadows, and hidden where the place stands in front) and writes
`shop.webp` + `shop.json` (camera, the top of each stand, how high a module looks there). To move a stand, change its spot
in that make.py and run it again.

## Shops you walk about in (in the making)

The user's idea, 2027-01-01: the stands above don't scale and aren't lovely to be in. Instead a true storefront per place that can be
strolled around a little, an extension of its scene with a reason to be there; dear things on pedestals, small ones in rows on a wall,
boxes underneath as the stock. More goods = one more room.

- **Looking** (a tiny faint dot in the middle): name and price, nothing else. **Picking up**, as in RDR2, Sailwind or Skyrim: the real
  3D model in front of you to turn round, with what it does and what it costs; take it, or put it back.
- The room's light is worked out in Blender once; the goods are never part of it, so new ones only need a free place. On the shelf and in the hand it is the same shape, the module's own (`make.py -- <type> --only whole`: 6,000 to 50,000 faces, the
  ORCHESTRA 235,000 with all its players, and its hall has to be flattened: it was made for one camera).
- Boxes come from one design per maker, with the maker's name large and the module's ink drawing, not its name. Unboxing: later.
- First shop: **Casa Lumen**, a lounge in the hotel of NEON COAST, walkable since 2027-01-01: its sign on the map, or `lab/shop.html` without the studio.
  One looks, picks up and buys (hold the click or E); what was bought stands on the rack on the way out. The rack is silent inside, on purpose: first the room, then its sounds.
- Second shop: **the night market** at the CAMPFIRE, walkable since 2027-01-01: a half circle of stalls round a fire, each maker in its own manner (Levee & Daughters' porch, Rattle & Son's cart, Saaz Ghar's
  carpets, Tenger's wagon, Blackthorn's shed), darkness between them, tents, and mist all round, which is its wall: whoever walks out too far comes out of it facing the market again. Nobody is to be seen, only signs of them, and one shadow on a tent.
  **The picker** has a table of other makers' small things (COMBINER, SPLITTER, SCALER, TAPPER, VOLUME FOLLOWER, LFO), at the same price as at their own places (`PICKED` in `career.js`; not on the stands).
  Further out, in the mist, the camp of those who run the stalls: pale tents lit from inside, a shadow now and then, a lantern carried by. Later, with the sounds: a distant jig.
- **The back alley under the CITY BALCONY** (`shops/alley/`, 2027-01-01, to walk about and buy in; `make.py` with `places.py` = the pockets and `street.py` = the alley, in the market's tools): a narrow wet alley, dark, one place in it that glows. Pokko's junk shop spills out into it: a wall of old sets that together show one large smile,
- **The trading post in ORBIT** (`shops/orbit/`, 2027-01-01, to walk about in, with buying): a piece of the station's ring, glass from the sill to overhead with the ringed planet in it, nearly dark; one hard beam of sun wanders through as the station turns. Perigee's cargo bay (gold foil, an old moon suit, cases and straps), Vantis' black glass showroom where things hover on lines of light, Institut K's laboratory (drawers, needle meters, flasks). People live there: a bunk in the wall, socks on a line, plants under a lamp, a mug on a string, a telescope, somebody mending something outside. Three hatches are shut for other makers.
- **The iron cathedral in the FOUNDRY** (`shops/foundry/`, 2027-01-01, can be walked): a nave at night in the storm, molten metal running down its middle out of a great furnace, moonlight through pointed windows, a ladle hanging over it all. Grundwerk's forge (modules on anvils and castings, the maker's name just poured into the sand), Dead Shift's concrete hall behind a half-open shutter (CAPTIVE in a cage, WRECKER in a ring of what it has hit), Entoto Electric's canteen with its bandstand and coffee still warm, and AntiStar's chapel on the gallery under the rose window, where every seat faces away from the altar. Two iron doors are shut for other makers. Its stairs can be climbed, the first shop on two floors. The moon's rays never go out; now and then lightning throws the rose window across the hall.
  counters, shelves to the ceiling, a claw machine, capsules, bins. Across from it Depot 44's cage with one tube and a noodle counter somebody has just left. Four doors are shut: room for other makers. At its end a rail, and below it the avenue one sees from the balcony, which hangs overhead. Pokko's own coral, butter and mint instead of the usual magenta and cyan; signs in nobody's writing.
- **The settlement at the BEACH** (`shops/beach/`, 2027-01-01, can be walked): first light, the sun just out of the sea, lamps still on. A path between a row of Norfolk pines to the sand. Sundvakt's surf club with an old surf boat, its roller doors to the sea half up, so the sun comes in underneath; Kleinkram's milk bar (gadgets on a pegboard, Platinchen's boxes in the counter among the sweets); Nightjar's painted speakers on the back of a ute; RIPPLES on a ledge by the rock pool. Kangaroos on the grass, cockatoos on the wire, somebody out on a surfboard.
- **The late shift at NEON COAST** (`shops/strip/`, 2027-01-01, walkable, the second door at NEON COAST): the hotel from the roof, at street level, four in the morning. One comes down in its lift into an arcade, arches to the promenade and the sea on the right. On the left Fosforo's print shop: black light, wet posters on lines, a screen press with the last pull half out, shelves of glowing ink, CHICHA BAND on a striped cloth under the one ordinary lamp, and the corner where the music is tried out. At the end, behind padded doors, Veloura's club, just closed: a few floor tiles still lit, the mirror ball still turning, stools up on the bar, heels left by a velvet booth, somebody washing up behind a round window. BASS on a booth's table, GROOVE MAKER on the desk before a great fan window with the moon over the sea, HARMONIZER beside a microphone nobody stands at.
- Still to come: soundscapes, the rack playing in the shop, unboxing, other shops.
- Rebuilt the same day: higher, with a dome, marble columns, a second room (JAR, upright PIANO) and a sea of cloud in the windows: one is high up. One more room = more goods.

## The map

The user's idea, 2027-01-01: one map of the world instead of SCENE, SHOP and THE TREE. A click on a place goes there, a click on a small model beside it goes straight into that shop
(the fare is shown first). Only for careers at first, because travelling is part of the game there; what the other modes get is decided once there is a map.

- **Look:** the world is one small landscape in Blender, seen from one camera and drawn with a pen. Only the place one is at is in colour and light; another one's colour is to seep in under the mouse.
- **The cable:** every place has a socket, every shop a small one, and there is one cable, plugged in where one is. Over the paper it is in your hand: the plug is the mouse pointer. A click plugs it in at once, light races down it, the place flares up (2027-01-02; before that one had to watch it swing over). Infomorphs see nothing about fares. Only ever this one, or the map becomes a patchbay.
- **One country with a few impossible edges:** BEACH and NEON COAST on one shore with the DROWNED MUSEUM off it, the CITY inland, the FOUNDRY in the hills under its own storm, CAMPFIRE in the woods, SNOWY CLEARING above it, STEPPE running off the edge, PARIS across the water, ORBIT up in the margin.
- **Room for more:** sockets with blanking caps, a cable that leaves the paper, something half drawn in the mist. No hint of the dollhouse before the first DARKNESS, and nothing about presents.
- It fills the window, and the music plays on.
- **The look is picked** (the user, 2027-01-01: "I love the first one, ink and painted. Great combo there"): ink, and the place one is at painted in its own light.
- **Built** the same day: the MAP key opens it, a click travels, the fare runs down the cable and lights the place up bit by bit, then the signs of its shops pop up and lead straight in. It stays open where there are shops, and leaves by itself where there are none. A few mapmaker's ornaments (the user's wish): a compass that is a dial, a scale in beats, the title held by a cable, a sea serpent with a plug for a head, a horn and a ring of stones with sliders nobody explains.
- Still open: a shop in another place straight from where one is (now: travel first, then its sign); PARIS' stall still uses the old stands. The SHOP key, and THE TREE in a career, went the same day: all 84 modules on the stands are in the shops too.

## The paint seller in PARIS

*Built 2026-12-27.* PARIS sells no modules. A green box as on the banks of the Seine stands on the boulevard, painted like the street, and its keeper
takes no points, only **sugar cubes**: pressed in the SUGAR JAR from what the ants bring home, another sugar in every place. So every place has something to bring back:

| Sold | Costs | Found at |
|---|---|---|
| metal | 1 cube of iron sugar | FOUNDRY |
| glow | 1 cube of moon sugar | ORBIT |
| runny | 1 cube of burnt sugar | CAMPFIRE |
| comb | 1 cube of plain sugar | CITY BALCONY |
| star, flower, bird, wave | half a cube each: steppe, violet, pink, sea | STEPPE, PARIS, NEON COAST, BEACH |

At 84 BPM a new farm brings about 5 loads a minute, one with all its ants about 8 (short measurements, 2026-12-27): a cube (64) in some 12 or 8 minutes, faster with a higher tempo.
Plain paint, all colours, the brushes, every shape and the leaf stamp are free from the start. A cube of several sugars counts for each of them; only the one asked for is taken out of it.

## A present on the first visit

The first time a place's shop opens, one module there is on the house (2026-12-22): any whose price adds up to at most
`WELCOME` (50 points, `career.js`), so never the rare pieces. Its tag says FREE; the player picks. It counts as a purchase
(for GIFTS). Places whose present is taken are `progress.welcomed`. CAMPFIRE has one too: it speeds up the start, and a
journey (10 LIGHT) pays for itself in the next place's present.

## The will (how a career begins)

A new career opens on a letter from a relative who is never named (2026-12-22, `will.js`). Over it, an ink drawing of
their workshop (`will/make.py` → `workshop.webp` + `workshop.json`, where the choices stand). The letter has three blanks;
what fills them pops out of the drawing in colour:
- an heirloom, one module whatever it costs (`HEIRLOOMS`: PINBALL, ORCHESTRA, FELT PIANO, VIDEO, SITAR, ANT FARM), on the bench, owned and on the rack. The ANT FARM (the user, 2026-12-27) is for those who know its use: it comes with its SUGAR JAR, so sugar for the paint seller can be gathered from the first minute;
- a knack for the whole career (`KNACKS`): one kind of point comes twice as fast (SLIME, LIGHT, WARMTH), or INFOMORPH: journeys cost nothing;
- the place to start, a postcard on the pegboard.
Signing stores `progress.origin` = { heirloom, knack, place }. Every career starts with no points.

## Idling: the DISC PLAYER

For when you're stuck and want to let points come in for a while: every career owns a DISC PLAYER (`ALWAYS` in `career.js`, so
careers started before it existed have it too; never sold). It plays whole tracks while the rack runs (`devices/disc.js`; the tracks
are the author's own, `devices/discs/README.md`). It earns as much as anything played live (a half rate for it was tried and
dropped, 2026-12-22: the start was too slow). The tracks feed different creatures:
the hip hop and the lo-fi are mostly hits and lows (SLIME), the orchestral one long notes (POLYP); FIREFLIES want a steady beat
on the rack's 16ths, so they only eat well with SYNC on (the track then plays at the rack's tempo).

## Spending

1. Click a tag: the points leave the till on the top bar as motes and fly into the tag, which counts down to zero.
2. A stamp lands on the tag: **YOURS**. The module comes off its spot and drops onto the rack in its box, and a card says
   what it is and the one thing to try first. The card stays until clicked or about 4 seconds, long enough to read.
3. Nothing freezes (no hit-stop); every step is motion, and every step can be clicked past.

Travel does the same with LIGHT: the motes pour into the scene plate, the scene runs to the next one, and the place's name comes up.

## Loans

A save code loaded in a career brings in what it needs. Modules you don't own arrive **on loan**: they play, wear a tag
(ON LOAN, and the price to keep them), can't be added again from the list, and creatures don't eat what they make, so a code
is no shortcut. Buying one from its tag makes it yours on the spot. SANDBOX takes codes as before.

## Building it, in steps

1. **Modes:** opening screen, a rack, progress and wallet per mode (store keys get the mode), resets. *Done (`modes.js`, `start.js`).*
2. **Owning:** the career's owned list, prices per module (data), the module list shows locked modules with their prices, a gift list.
   *Done (`career.js`).*
3. **The shop in the scene:** spots per scene, tags, mouse-overs, the phrase played.
   *Done (`shop.js`); the phrase was dropped. A module in the list that is sold here opens the shop on it.*
4. **Spending and travel:** the motes, the stamp, the card; LIGHT for a journey.
   *Done: `pay()` in `shop.js` (the module flies from its stand onto the rack; what to try first is `TRY` in `career.js`),
   `travel.js` (the scene key opens the list of places, in the other modes one without prices; in a career the remote's arrows are hidden there). Coin and stamp sounds are in `clicks.js`.*
5. **Loans.**
6. **Tuning:** play the first 20 minutes on a bench and set prices to the table above.

## Still open

- What the career's opening line is (one sentence on the opening screen, or none).
- Whether a maker's rarer stock waits until you have bought enough from them.
