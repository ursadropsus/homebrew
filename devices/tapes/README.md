# The tapes of the TAPE PLAYER

Old voices, all public domain or free to use. **These recordings are not ours and not under the 0BSD licence of the code**; what holds for each is in the table.
The card on the module says the same: who speaks, when, where, and who we thank (`TAPES` in `devices/cassette.js`).

What we changed: cut to a few minutes, joined where noted, turned to mono, brought to one loudness, saved as mp3. Nothing was cleaned up: the crackle belongs to them.
`tools/voice-tapes.py` does all of that from the downloads, and writes `phrases.json` (where each phrase starts and ends, in seconds).

| tape | who and what | taken from | why it's free |
|---|---|---|---|
| `moon.mp3` | Apollo 11, July 1969: before the launch, the landing, the first step (three cuts of the highlights reel) | `Apollo11Highlights.mp3` in https://archive.org/details/NasaAudioHighlightReels | work of NASA, public domain in the US; NASA asks to be named and endorses nothing here |
| `infamy.mp3` | Franklin D. Roosevelt to Congress, 8 December 1941 (from the start of the speech) | https://archive.org/details/FDRDayOfInfamySpeech, US National Archives no. 1436350 | marked public domain; work of the US government |
| `farewell.mp3` | Dwight D. Eisenhower, Farewell Address, 17 January 1961 (the passage on the military-industrial complex) | https://archive.org/details/dde_1961_0117 | work of the US government; the page itself names no licence |
| `liberty.mp3` | Theodore Roosevelt, "The Liberty of the People", Edison record, 1912 | https://archive.org/details/theoroos1912 | published before 1923: public domain in the US |
| `garvey.mp3` | Marcus Garvey, "Explanation of the Objects of the Universal Negro Improvement Association", New York, July 1921 | https://archive.org/details/MarcusGarveySpeech1921 | published before 1923: public domain in the US |
| `turtle.mp3` | "Duck and Cover", Archer Productions for the Federal Civil Defense Administration, 1951 (the start) | https://archive.org/details/DuckandC1951 | marked public domain |
| `phonograph.mp3` | Len Spencer, "I Am the Edison Phonograph", 1906 | https://archive.org/details/iamed1906 | published before 1923: public domain in the US |
| `soot.mp3` | Édouard-Léon Scott de Martinville, "Au clair de la lune", phonautograms of 9 and 20 April 1860 (joined) | https://www.firstsounds.org/sounds/scott.php, playback by Patrick Feaster, released May 2010 | **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/): name First Sounds, link to them, say what was changed |
| `lake.mp3` | Lamartine, "Le Lac", read in French by Ezwa | https://librivox.org/multilingual-poetry-collection-001/ | given to the public domain by the reader (LibriVox) |
| `seeress.mp3` | "Völuspá", read in Old Norse by Julian Jamison | the same collection | given to the public domain by the reader (LibriVox) |

"Public domain in the US" may be different elsewhere: whoever uses these voices in a release should look it up for their own country.

A new tape goes at the END of `TAPES` (racks store its number), with a line here and a cut in `CUTS`, and only with a licence that allows it.
