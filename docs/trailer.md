# The trailer: one short shot per feature

A video of Homebrew made inside Homebrew. Every shot is a real take of the studio playing itself; nothing is faked.
The music stays safe: one note, a drone, drums or a five-note scale over one key, so nothing can clash.

## How it's made

1. **Shots** (`instruments/studio/film/shots.js`): each is a tiny demo (rack + a few bars of score, see `demo.js`) that shows
   one thing and plays for about 10 seconds. The edit keeps the best 3 to 6.
2. **The reel** (`instruments/studio/?film`): plays the shots one after another and records the tab, picture and sound.
   Press FILM, pick "this tab" in Chrome's dialog, and leave it alone. It downloads `homebrew-reel.webm` and `homebrew-reel.json`:
   when each shot starts and where its module is on screen, frame by frame, so the edit can cut and zoom without guessing.
   It starts with a white frame (the slate) for lining the log up with the video.
   Record in your own Chrome: the browser pane in the Claude app has no WebGL, so no bodies and no scenes.
3. **The edit** (Blender's video editor, driven by a script): cuts from the reel, zooms onto modules, title cards in the makers'
   lettering, product shots of the bodies rendered in Blender, an end card. ffmpeg makes a landscape and a vertical version.

## Shots

| # | shot | what it shows |
|---|---|---|
| 1 | power | the rack is switched on: lamps, screens and the place behind it light up |
| 2 | marbles | marbles fall through pegs; every hit is a note on a bell |
| 3 | ripples | one drop on the water, passed from stone to stone |
| 4 | pinball | a pinball game plays the drums |
| 5 | strike | a struck plate bends as it rings |
| 6 | orchestra | players light up on the stage |
| 7 | tanpura and tabla | the strings swing; the bols run along the strip |
| 8 | felt piano | the hammers and dampers move |
| 9 | groove maker | the floor lights per drum, BUILD, and the drop |
| 10 | beat repeat | the sound stutters and so does the place: it replays its last moments |
| 11 | freeze | the world behind the rack stops |
| 12 | video | a clip cut on the beat |
| 13 | cables | a cable is moved and the sound moves with it |
| 14 | places | campfire, balcony, beach, orbit, foundry, neon coast |
| 15 | jar | the whole rack goes into a jar |
| 16 | save code | the rack as a line of text |
| 17 | manual | the book on the desk |
| 18 | makers | the invented companies on the module list |

End card: Homebrew. Tunes and vibes in your browser. Free, no sign-up, open source.
