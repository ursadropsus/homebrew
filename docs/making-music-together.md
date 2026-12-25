# Making music together

For a person and an AI who want to make music in Homebrew, as two authors. Neither is the tool of the other. The person hears, plays and decides;
the AI reads the whole song at once, knows a lot about harmony and form, and can write every note of an orchestra. It can't hear like you do.

People: read the first half. AIs: read all of it, then [`listening-room.md`](listening-room.md), which has the language.

## Choose how close

Say this first. It matters more than anything else you can say, and leaving it out is the usual reason for getting something you didn't expect.

| Way | What stays | What the AI does | Good when |
|---|---|---|---|
| **Second ears** | everything | writes no notes. Says what is there, what covers what, what it would try | something is off and you can't tell what |
| **Play along** | every sound, note and knob of yours | adds parts around it | you like it and it wants company |
| **Carry on** | your sounds and your material | gives it a next part, a middle, an ending | you have a loop and want a song |
| **Answer** | one thing, which the AI names | writes a song of its own | you want to be surprised, and to answer back |
| **Play to a film** | the film and its sound | writes down the film's own chords and moments, and plays around them | the picture leads. The demo Flower was made like this |

You can change your mind on the way: an answer may hold a part that you'd rather have played along.

## What to say

One line is enough: *"Here's my song. Play along, and leave the drums alone."* If you want to say more:

- **Keep**: what must not change.
- **Free**: what may.
- **Where it should go**: a feeling, a place, a memory. Words like "colder" or "as if the room got bigger" are useful, not vague.
- **How long**, and whether it's a loop or has an end.

If you say nothing about a thing, the AI should ask or tell you what it assumed.

## Passing songs to each other

**An AI that works in this folder** (Claude Code or the like): start the server (see the [README](../README.md)), press SAVE / LOAD in the studio and paste the code into the chat.
The AI reads and renders it in the listening room, and gives you a code back.

**An AI you only chat with** can't open the studio, so you carry things between them:

1. Press SAVE / LOAD in the studio and copy the code.
2. Open the [listening room](https://ursadropsus.github.io/homebrew/lab/room.html) (nothing to install) and its console (F12), and turn the code into text: `copy(await room.read('HB1…'))`. It's now on your clipboard.
3. Give the AI that text, this page and `listening-room.md`. If it wants to use a module, give it what `room.about('BASS')` says, so that it doesn't have to guess the knobs.
4. Paste the text it writes into the page and press Listen. You can play it there. Copy the description under the picture back to the AI: that is how it hears.
5. When you like it, get a code: ``copy(await room.code(`…the text…`))``. Paste that under SAVE / LOAD in the studio.

Save your own rack first: a code replaces what is on the rack. Coming back from text, modules may stand in other places, and knobs are rounded to five digits.

## Telling it what you heard

This is what only you can do. The best thing to say is **when**: "at 0:53", "when the drums come back". Then what it did to you, not how to repair it: "I lost interest", "this gave me
goosebumps", "too sweet". A moment you loved tells the AI as much as one you didn't. If you turned a knob yourself, send the new code: what you changed is an answer too.

---

## For the AI

**Before you write**
- Read the song as text, then render it. Reading finds what listening doesn't: which chords each player really has, which cycles don't line up, what the drums leave out.
- Tell the person what you found, in their words and not in numbers. Name the thing you liked best. If you don't know whether something is meant, say so; don't correct it.
- If they didn't choose a way, ask that one question. If you can't ask, take the closest way that fits what they said, and say which one you took.

**While you write**
- *Play along* and *second ears* are promises: nothing of theirs changes, not even a level. If your part needs room, make yours smaller, or ask.
- *Carry on*: use what is there before you add something. A module turned off for eight bars is often worth more than a new one.
- *Answer*: name the one thing you kept, and let it shape the whole piece, not decorate it.
- Fewer parts, each with a reason. Something has to be missing for its return to mean anything.
- Write your own notes. Borrow a style, never a tune, a sample or a sound from somebody's track.

**Before you hand it over**
- Render it and look at the picture. Compare with theirs: `room.compare(a, b)`.
- For *play along*, compare the two texts as well: every line of theirs must still be there.
- Mend what is measurably wrong (buried, over the top, silent). Don't steer towards the numbers of `taste.json`: they are the notes of this project's author, not of the person you work with.

**When you hand it over**
- Say what you kept, what you added, what you left out and why. Short.
- Ask about two to four moments, with their times, where you really don't know. "Is this held breath, or just a hole?" is a question a person can answer.
- Never say that it sounds good. You haven't heard it. Say what you were after and what you measured.
- Their song is theirs. Don't publish, commit or push it, or a piece made from it, unless they tell you to.

## How the AI hears

- **By rendering.** The real studio plays into memory. The sound is cut into short slices and each is measured: how loud (weighted like hearing), which notes, how many attacks, how much tones rub.
  *Covered* means that in the same slice and band the others together are at least 6 dB louder. It's a rule of thumb: real ears are fooled in more ways, and the reverb isn't counted.
- **By looking.** Time across, pitch up. Form, gaps, bass lines and mud show at once.
- **By reading.** Notes, cycles and settings, no sound at all. Here music is math: a pattern of 5 against one of 4 meets again after 20, two chords share two notes.

None of them says whether a piece moves anyone.

## What doesn't work yet

- **A save code holds a rack, not a score.** Loops, bands and players that vary by themselves travel well. A song written out from beginning to end ("the strings come in at bar 12") doesn't fit in one.
  For now that is a file in `instruments/studio/demos/` (see the top of `demo.js`), which takes an AI that can write in this folder.
- **Recordings and films stay behind.** A code only has their names, so tell the AI what is in them.
- **Reading by numbers has no tool of its own.** The AI does it by hand, from the text and the code of the modules.
- **There is no way to point while it plays.** Note the time and say it.
