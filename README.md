![Racks of instruments standing in a space station, a ringed planet in the window](docs/readme/hero.jpg)

**A table full of strange little music machines, in your browser.** Make a track, learn how sound works, go exploring, or just poke at things until something lovely happens. You don't need to know anything about music. If you do, there's plenty to sink into.

### [Play it in your browser](https://ursadropsus.github.io/homebrew/)  ·  [Run it on your computer](#running-it-on-your-computer)

Free, no account, nothing to install. It wants a computer with a mouse and keyboard, and headphones if you have them.

[![The trailer: a rack of machines beside a campfire at night, with a play button](docs/readme/trailer.jpg)](https://www.youtube.com/watch?v=u2ZfMW-yPv0)

## Three ways in

- **Tutorial.** Everything is open and a manual lies beside you. Start with the basics, or wander off.
- **Sandbox.** All the machines, no goals. Make music.
- **Career.** You inherit one drone. Small creatures eat your music and turn it into money, more or less, and you spend it on more machines.

![A rack with dozens of cables](docs/readme/cables.jpg)

Everything has sockets and everything has dials. Ants can write the tune for an acoustic guitar. A drum can ring a bell. Save it as a file, a WAV, or a line of text to send to a friend.

![Close-ups of ninety machines](docs/readme/wall.jpg)

92 machines by makers who don't exist: synths, drums, a whole orchestra, bagpipes, whole bands in a box, tape echoes, a sitar, a farm of ants.

![The manual open beside a horsehead fiddle](docs/readme/learn.jpg)

The manual is your helper and reference. It covers what a filter is, why a compressor pumps, and where reggae came from. 

![A paper map with a cable running across it](docs/readme/map.jpg)

Your rack can stand by a campfire, on a balcony over the city, in a cathedral of iron, in orbit, or in Paris after the rain. Scenery reacts to your music and gives you places to jam out and experiment. A "hide all" mode lets you sit back and watch your rack play itself in class with added visualizers and cinematic modes.  

![An electronics shop in a back alley, full of neon](docs/readme/shops.jpg)

In the career you begin with a single drone and a few inherited bits and pieces. The rest are for sale in the shops spread across the map.

![A machine with a brass bell, held up in a shop, with its price underneath](docs/readme/buy.jpg)

Pick up a module and inspect it (No! Not the back! I haven't textured the back!). We have wares, if you have slime.  

**Suffering from G.A.S.? Let it out here.** 92 modules, zero shipping, and you still won't finish a track.

| ![A painted wagon at night](docs/readme/market.jpg) | ![A rose window over candles](docs/readme/cathedral.jpg) |
|---|---|
| ![Speakers under pines at dawn](docs/readme/beach.jpg) | ![An arcade of posters, four in the morning](docs/readme/late.jpg) |

![A flooded museum with a walking tank](docs/readme/pad.jpg)

A game controller? MIDI keyboard? Microphone? These all plug into the rack. So does a second person. Mic up and practice your throat singing on the steppes.  

(About MIDI: the keys of any MIDI keyboard should play. The MIDI KEYBOARD module, though, was built around one keyboard, an Arturia KeyLab 61 mk3, and that is the only one tried so far. Other gear may need its knobs and pads taught with LEARN, and a box with more of them than the KeyLab won't fit all of them in yet.)

![Yellow paint going over two machines and the mixer, stroke by stroke](docs/readme/painting.webp)

You can paint all of it. Yes, the mixer too.

![A painted flower pot on a wheel in Paris](docs/readme/paint.jpg)

![A canyon of glowing stone at night](docs/readme/walk.jpg)

One small gadget turns whatever you've made into a canyon you can walk through. Another one puts you in a space scene. 

There are other surprises for you to stumble into. 

<a id="running"></a>

## Running it on your computer

It loads faster this way and works offline. You need [Python 3](https://www.python.org/downloads/), nothing else.

1. **Get the files.** Press the green **Code** button at the top of this page, then **Download ZIP** (about 100 MB), and unpack it.
2. **Open a terminal in that folder.** On Windows, right-click inside the folder and pick *Open in Terminal*.
3. **Start it:**

   | Windows | Mac and Linux |
   |---|---|
   | `py tools/serve.py` | `python3 tools/serve.py` |

4. **Open** http://127.0.0.1:8420/ in your browser. Keep the terminal open while you play.

**Opening the files by double-click won't work**: browsers refuse to load the sound engine that way, which is why there's a small server. **Bringing a rack over from the web version:** press SAVE / LOAD there, save it to a file, and drop that file on the page here.

## What's next

 A few ideas, with you welcome to suggest features or modules:

- Proper sequencer options to organize and auto-play full songs. 
- Settings, with controls you can change
- The Wee Piper, a tiny bard with a game of his own
- More pages in the manual, until every machine has one. 

The long, messy version is our [working notebook](ROADMAP.md).

## How it's made

One person with odd ideas, made possible with Claude Opus 5.5 and 5.6. It's plain JavaScript on the Web Audio API, without a framework or a build step. The sound is mostly computed live, and the machines are modelled in Blender.

You can also write songs *in* it together with an AI. [Claude Conducts an Orchestra](https://www.youtube.com/watch?v=ruPcZ7MjScM) is what that can sound like, and [Making music together](docs/making-music-together.md) says how it's done.

## What random people on YouTube are saying

> "Wowww, this is like Reason Studio in another timeline where having fun is the main goal!"

> "Dude this is insanely fun to mess with!"

> "Good work! :D"

> "Dude, I tried this out, and its really cool"

> "turning a controller into a synth sounds like a cool idea"

> "What am I looking at"

## License and thanks

[0BSD](LICENSE): do whatever you like with the code, pictures and sounds, no credit needed.

- The exceptions: three.js in `kit/three/`, which is MIT and keeps its own license file, and the video clips in `instruments/studio/demos/` and the film pictures in `instruments/studio/visuals/`, which are the author's own work and not free to reuse (all rights reserved), and the Urdu font there (SIL Open Font License).
- The carriages and the café terrace in `scenes/paris/` come from Freesound, by skitchscharff and FlorenceArt, both public domain (CC0).
- The notes of PIANO ROLL in `devices/rolls/` are Claude Debussy's, typeset by Keith OHara for the Mutopia Project and dedicated to the public domain.
- SWARM is inspired by [Buffons Needle Pentagon](https://tttptiii.com/2026/objects-instruments/record-0006) by Han Young, who kindly let us have a go at the idea. Its sound and pictures were made here.
- The orchestra recordings in `devices/recordings/` come from VSCO 2 Community Edition by Versilian Studios, which is public domain (CC0).
- The old voices in `devices/tapes/` belong to others: most are public domain in the US, one is CC BY 4.0 (First Sounds). Its [README](devices/tapes/README.md) says what holds for each.
