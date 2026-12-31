// THE MODULES IN THE MANUAL: a page each, with a rack of its own that shows the module at its best and is launched from the page (showPage in main.js).
// Data only. For looking things up, in every mode: nothing is ticked off, earned or judged here. The coming tutorial is meant to stage the same material.
// Two spreads each: first what it is, with the module drawn and its parts lettered; then the things to try, drawn with their numbers.
//   words   the introduction, a list of paragraphs, for somebody who has never heard of such a thing: what it does to a sound and why anybody wants it
//   parts   the knobs worth knowing: [id, what it does, its name if the panel says something else], lettered on the first drawing
//   more    [title, html]: sections that open, for whoever wants to know more. The first stands open. As long as they need to be
//   code    the rack, a save code: heard as it was sent in, so what it starts with belongs to the page
//   rack    true = the drawing beside the tries is the whole rack: for a page whose tries turn knobs on several modules
//   top     with rack: only the modules above this row are drawn, for a tall rack (every try has to be among them)
//   keys    { arpeggiator: step of the scale }: the keys the page holds down, since a code holds none. A try with `keys` (and `aim`) holds others instead
//   from    how it starts, where that isn't as in the code: { param: value }
//   tries   two to four things worth hearing: { title, text, set: { param: value }, needs }. Pressed, the machine turns those knobs itself, pressed again it turns them back;
//           the first param in `set` is the one that gets the ring. needs = what has to be up (at least) for it to be heard at all
//           slow = ms it takes to get there · aim = what gets the ring, if it isn't the first of `set` · maness: true = a TSALAL MACHINE's key is pressed too
//           watch = what is kept in sight above the book instead of the ring: a data-… of the module (RIPPLES' water)
//           press = instead of knobs: a key on the module (data-…), and keeps = the settings it changes, which are put back when the try is pressed again
//           adds = instead of knobs: { type, set }: a module that is put on the reverb bus, the way a hand would do it (the plate is clicked first)
//           back = { param: value }: where it goes when pressed again, if that isn't how the page began (another try has moved it meanwhile)
//           kick = a TEMPO change with the whole band, on a half bar: the id of the BARN CROWD that hollers into it (kickOff in main.js). 'tempo' in from, set = the dial of the top bar
//   lay     { module: [x, y] }: where a module stands instead, so that several pages can share one code and each has its own on top
//   acts    the name of a run in acts.js, for a rack where one thing has to come after the other: tries with `act` (and `aim`) happen by themselves, the others wait until those are through. `intro` = the words above them
//   next    what it goes well with: [type, why]
// One page for several modules (the TINY boxes): `all` = their types, `name` = what they are called together, `art` = the first left page. It is built up instead of tried out:
//   build   [title, text] of the second spread · drawn = the words under its drawing · gaps = empty places in that drawing: { x, y, gap: [w, h] }, in cells
//   tries   { brings: the id of a module in `code` }: clicked onto the row, beside the one before. `to` { x, y } = this one the player drags there by hand, from `from`; until then it is switched off, with an outline where it goes (bringIn in main.js)
//   games   [title, words, more, art]: a third spread, offered once TINY GAME has arrived
// Every knob has its tooltip already (devices/help.js): only the ones that are the module's character belong here.
// where the sound goes, drawn: straight on, and a copy by way of the room
const path = `<svg class="path" viewBox="0 0 360 132" role="img" aria-label="The sound goes through its mixer channel straight to the speakers. The purple knob sends a copy to the reverb bus, and the room is added at the speakers.">
  <g class="box"><rect x="2" y="12" width="76" height="34" rx="3"/><rect x="122" y="12" width="96" height="34" rx="3"/><rect x="272" y="12" width="86" height="34" rx="3"/></g>
  <rect class="purple" x="122" y="92" width="96" height="34" rx="3"/>
  <g class="line"><path d="M78 29H116M109 24l8 5-8 5M218 29H266M259 24l8 5-8 5"/></g>
  <g class="line copy"><path d="M170 46V86M165 79l5 8 5-8M218 109H315V52M310 59l5-8 5 8"/></g>
  <circle class="knob" cx="170" cy="66" r="8"/><path class="line" d="M170 66l4-6"/>
  <g class="t"><text x="40" y="33">guitar</text><text x="170" y="33">channel</text><text x="315" y="33">speakers</text><text x="170" y="113">reverb bus</text></g>
  <g class="s"><text x="184" y="70">a copy</text><text x="228" y="104">only the room</text></g></svg>`;
const drawing = type => new URL(`../../devices/bodies/${type}/sketch.webp`, import.meta.url).href;
// THE HOOTENANNY: the user's own rack (2027-01-01) for FIDDLE, BANJO, UPRIGHT BASS and BARN CROWD, with their idea of how to begin: "from say 80-ish BPM to 120 ... felt best if something is playing first, and then it switches up tempo suddenly".
// It was sent at 120 with everybody in it; here it begins slowly, the crowd is quiet and the LOOM rests, until the player wants them
const HOOT = 'HB1.ddLBboMwDAbgd_nPVkWAdCWvgjhQyAprShCEdhPKu09JQ6Fi4wA2Rp8thxk1RD6jrSHw2da1kgwE88pA6CAY4RsiIvz4u4aYLaGHmGGmTkKkhGvb1RDMWgrc1A_tpTGLF9ItyNL_RUao9NQZH42q7CGiA_fXx9rjXHZfeungk_3AcfyXz7d-X1bybfZq0I96cX2yd5Pju3uWpfFuo5WSw-gGjjOe8ey0wkrr2-K6eM_ysA6YcrhIszmX0MjaglBB5DmqhoFmKHmX6rkflp3SxBbkavGmxg7RMeU8VBLQHMLUhwXh4cX1H3C2-2RzjI50r15bd5JnlnU5z2EjRF4Qbs9H2NIVIuecWBxRVNhf.8ey3';
const lull = { tempo: 80, 'crowd1.beat': 0, 'loom1.on': 0 }, KICK = { title: 'Kick it off', set: { tempo: 120, 'crowd1.beat': 5 }, aim: 'tempo', kick: 'crowd1' };
// THE CARAVAN: a rack of my own (2027-01-01, the user: "start the codes and I can tweak them") for ACOUSTIC GUITAR, HORSEHEAD FIDDLE and BANSURI: CHORDS picked by the guitar, a slow tune on the
// fiddle, and a flute that answers in every other bar. Everybody keeps to the notes of A minor pentatonic but the guitar, which has the chords (dorian). Another code has to keep the ids of the modules
const CARAVAN = 'HB1.dZNRboMwEETvMt_bCBsckr1ED4D4oMECFEpaG1pViLtXxmCSlnzBrryzM88wogRnI5oSjGpo-sIIEPpQgdCBBeEGHifCB3hEXXQlOCaYpqvA0SEl2EvR6rnZ6i_duu5JTRMt2pf6Zkq7avvqQRt9YSrd39lYt7W6q_oafLpfYiVYEmwMPhJs4ptHX53A0bb6Wg9DSDUXu6GujQslCKW5ddr5j1XYKO5iHTdpqz9XYas_n-T5qE1h9ZbHFL2TJ1TziyBY4e3H4Bfh0yQEq8DOQeqrkz9z9rnFMiLiWcqKxM1uztal3pyvnvhb-Cz2Nom3orODaVaNpdxlt0MplQ-Y5F9Mch-TDJg8nehwjpQnNKNZEanlmS5Px8NdvZAemuOSBC7uRYHjv3zkDp9_xgKHf4Q6_Ta0xQrIV4-Qv3X_2rU_4N4MOsznhAs4y3CpBWjcoJ0JVrvPMDpINeXkTsjHE0s3fjaXqCnPCd-z_vZHu01uMvwMTtg17m7ZqbpZC85CtpzwDs7ycOFXcKYUpUeK8ukX.lc8w';
// THE DROP: the second rack of my own (2027-01-01), for GROOVE MAKER, ROBOT VOICE, SWARM and WRECKER: drums, a robot that plays the bass of four chords, and the wrecker on the master, switched
// off in the code. `holds` = a try that keeps a key down until it's pressed again (WAIT, WRECK IT); `with` = BUILD takes the robot along, so both drop on the same beat
const DROP = 'HB1.dZNBjqswEETvUuueCANOJr7EPwBiQcATohBgbEiEIu7-1QYDkZhdl92uV3SLNwqo5I1bAYWy6a0WIHRegFBDCUID9R4JLdQbthsqDRUSdK3NdYAKDseQ0PaPlmspCYW5PTWLmFDpp67cxfc40swyzaXpPMuJXdajMW3p3hJeWQkVEWxb3TrnLQm2vzg-l3nGubbEs1yJVv96ntW_HzR0mbnqbo3l8desc19xDiThh6kh4UezuSNGUF-CYGOogGDlLE-TPM9SBJMWwh-EvoicoxWxP5BQ8Zo5LxtTWB97Un8kb5tqWIPfb3XhmqpscIjWFZKgn9oMUNEKmV5OCK73l9707BgTuqbWfs3LoE_bQb8y81hGzWLX8ZIZ66IVZnYMt47H1fBldH73hk7sGjY1VLC-qvWlrzL_bFKfs3vp7l9dDVCd6fXsMo4pIYdKEuSlAL3XRN8nXrnmMQSHIB5T4p5w0yMOwTHca4q2Teu9v44_OFuMkGOaEl4u0PJ_cjJ-ufxEHIMP_CqZyHpZBTPYyEIly2RSwoP1PN90GecdKpGSRHikIB3_Aw.lr6v';
// THE GHOST AT THE OPERA: the third rack of my own (2027-01-01), for ORCHESTRA, CHOIR, SINGER and CAPTIVE: four chords in phrygian (Dm, Bb, Gm, Eb: the last one leans back into the first), a harp, a slow
// line for nine masks, an aria with words, and whispers from box five. CAPTIVE listens to the SINGER (`guest` at 0 in the code). `like` in a try = SOUNDS LIKE on the ORCHESTRA, whose page needs a
// rack that is exactly one of its TEMPLATES (`like` of the page). `opera()` stacks the modules in the order a page wants them
const OPERA = 'HB1.hZTBjtsgEIZfZTRnNgq2k-xyrHppL5XaQw-RD8SeDag2ZAFvuoqcZ68wjmNHK_XGMPDD_83ABWsU-wvqGgVaVynywUmODMN8AhkaFJyhRXHpGZ5QXLCypu6qgGK9KjYMfSUbQsEzhs52pkZRMFT6qH6SbOKiZ4aNPc-iE7nqu9VJOQaznJLuNOViMMsdnPR-Sg7RLHu2tp6SMZhyfc9Gp5WyrvY3mylaeMQg3ZHCEsrN-Mypz1HkDH2Bgt_lPb3dtD29_VdYRH-T-lEGitfdZgxfdRh2-gzFeFqRTtsx9BsULwz9NkW7lHtOK19QrBl6vk4hz9Iinqc9fJTgm7SLb1FkCz7azfBo92kHKOlaaz4GiYbeKWHeLEBkjyCyRxDjYTdRN_jPo6I5BoXimY1MIgieeGcotgseReKRJR5F4sFHHrMLaXOkyVmKlvU5D70g8Jc2R7iCNRVBax3BFYIiaGR78nC0YLsAVzD2DFf4rSxcQXsISsZZbeBg_4Lp2gM5uMKrfie4Tg5bWSlthiLz-HACyfpjKPniFU1El0DzR6D5I9CbySXR9QPGImEsEsYnnjhuEsfdoq-eRpCb1Fi7sbHidTlP03yU4uODiA2WzxpKnoJ-p6mlUvg5-S_2byKmPbTa0Aq-WjA2QOicgeFvWcFQnsZ2NbkVfIOz9KDIERzoNRYrlqrqXJDarJChIuk8iv29_nk50VEfQbWJT0c-DKOJ_fAKnW0Xbgwdumb6JVP04IXCD9N8oAiuo_Gkvi8ZVij2e6wUR3ZBT_GbjF3QlyzOZsgu4zC_D4v52mzTlyXD86Cz-LGjaNowPt6oFyfuTR9lhyX3ckT5KDjguRkrGbYo9uX03P-g2O_yVcG3_IVtt2xd9v8A.7dx7';
const opera = (...ids) => { const tall = { orchestra1: 27, choir1: 14, singer1: 13, captive1: 16, seq1: 13, seq2: 13, seq3: 13, chords1: 13, nebula1: 8 }; let y = 0; return Object.fromEntries(ids.map(id => { const at = [0, y]; y += tall[id]; return [id, at]; })); };
// THE ARCADE: the fourth rack of my own (2027-01-01), for MARBLES, PINBALL and STRIKE: F, Dm, Bb, C on an electric piano, and over them a tune that nobody wrote: some 3000 random boards were let fall and this
// one kept, whose marble climbs, tops out and comes home. So its pieces, gravity and TEMPO belong together. DRUMS is plugged into STRIKE's IN for the last try there; the other pages let go of that (`strike1.from` 0)
const ARCADE = 'HB1.fVPbrqMwDPyXefapCARI8wH7uh9Q8UBptlRQqCA9p6ji31c2t1bq7hPjOB5PxuaJE-zhicsJFte8O9auVyD4LQShgVWEFvYJn3dnx9ned5fKKYyEGyd6n3ceNthFhuC-XTfARoRzx9SKULvm7Eu-EBMqBRsSHorjNCQME9IEr2C_ooBQhVL3CDmTKMIgSPEdRoQqmlgiPtcJYYiWuz5ilpjw0HJkCIOgOCR4DfulWEY8EcRCzDIEaSaIlzvJJCMRgXvCIEgZwiOV96aEIV3OfArLfSszlRlOMLOAJCF4I-Ifez5gPgGxYVeC2ZZAjvjNEzTcTYlHEb9zgppLwrkkXN8wwz17Gc6veCixxsScn_xS40jz4JdZTnOfovexly7vetgDTt39yhuis2Xwvrw0Z7lZXrx8f0rXOWlH6CQZ7OKYcOwu51J2JCH0RV470d4Wft6Qb1cL-tO1V1i9CSzKtjutizlF_9jLW1sPfDGv-5YFH_O-V1jVzm1jQh_Jgvb6rdNSvlC9dVlJ2ntzgtWrZl7ijWNqOXEw_h8Hr1rbuPm_2OjMRrdYLnwSfCSs2P1XSbxSt3tTyE8nO3kpKlgdJXtC3-QyI0KZe9g4CLUW_Mtxdah0qk2UaENob66BDV48ujTHvK5Xm6bwo6gub84O1rw-bSNq3PFe5wvPFL2P9cf53009wPru7mbSccwIBezhgKJUoOfL5vSOTQ120ZgRp8PP6XBORx_Tc1J_rg3MnI8_51U4ZhnhRwRufxZL5bplwVgbx8uysBiO12mzACnY3OaezC1_4mJeRrjCHrLV-Ar2YNJdFKRBQkqFFGTjXw.3a3k';
const arcade = (...ids) => { const tall = { marbles1: 20, pinball1: 24, strike1: 13, drums1: 16, chords1: 13, poly1: 13, bass1: 10, nebula1: 8 }; let y = 0; return Object.fromEntries(ids.map(id => { const at = [0, y]; y += tall[id]; return [id, at]; })); };
// all that a try on STRIKE sets, so that one can be pressed right after another
const ringing = (thing, hit, where, ring, level, length = 0.5) => ({ 'strike1.thing': thing, 'strike1.hit': hit, 'strike1.where': where, 'strike1.ring': ring, 'strike1.level': level, 'marbles1.length': length });
// THE NIGHT RADIO: the fifth rack of my own (2027-01-01), for TAPE PLAYER, RADIO CHATTER, TEXTURE, SAMPLER and DUB VOICE: a slow song in D round the oldest voice there is, a man who sang "Au clair de la lune"
// in Paris in April 1860. What he sings was measured (D D D E F# E, D F# E E D), and the chords were chosen under it. At 88 BPM his line and a rest are eight bars, and at 1.015x he is in tune with the piano.
// Everybody but the band starts silent; a page switches on whom it is about (`from`). Codes hold no recordings, so `takes` cuts them from the TAPE PLAYER's tapes as the page's rack is laid out
const NIGHT = 'HB1.fVTJkqMwDP0XnVUUJGzxB8x1bnNJcTCgDq44mLFNZzIp_n3KxizdnZ6bJVnSe9qe0AI7P0G0wKDplG5NAgh2lQChB5YgKGBPsFxfyBkHwXvlv3JpFLAz1Nx42fDbIEknUE0Ig3O6ir71IST1F9sBKxFMwyUByxDMEdgRwaTAUgSTzcp8VhbAkmnCgG9LukH4gG_JaNXYdMDi6FgiSOcbR2mGoJW6eXW2RyDpnaRTF-WWa6Fjw_ubPD2t8X6PJOesO6pxVLxOddhStXq8rbm88DLZVVhfoiVpuo-XIQxjH0g7ND3XBOyQ5Qgdt8CyNE-O_v2DnMvxcDoUp7go0w1Iw40ha2mdgCC_hKN9mAJBKjV460WLuc888K6BJUVUOjgDkbNFcZIh3FVdS88hOSB0o1lhr3zyXX2ajlvrJmqZSy--BKV6YDHCuxINGf-siQbzS8m1MKrnOsiHDKHWxG03KxAG0dhR0yLeO2GspMUdoRVcLsZ6NA_fBwT1ZqkPX964DtpeCUNB23EpvzQtzTaSZtBqtAvHWfq0e_QHGFzkPIwdcW3c3u2allb7OiQ4uxQfMiLclBW-Tg7jIPnD-I180243dtOwLnKANIsvy24s1zYwNeIv-Q9aKT93-_nn1vLm6huMoEkSdxVKonIb63yDu1uRsV4XZKz_1_qlK67XTecmM6w-b4Vams4vXPgKZH42tegvX5qTb9l7qkfJFwCz9LE3d7I_e_kAZvVIC6KWGv6Yz1knbjfS4TZQ06l5-KepQmiAnc_QdAngc0mfRMlUodMedto4OhVZ0B8_6xEM9f7SxWX4k-4jbvY0mLPX5kMw54DP8Cy-CbSAKV_bk2yqKoS7J7gdb0fV-S0n1pF08noHHTsfeHePHJs52XoMHAOn2lbHgfaabXQdeB98niCH1WHyq7P0tUK4ATtX60BdgZ2LY5QmeXLCssS4mv4B.a71p';
const night = first => { const size = { cassette1: 16, sampler1: 16, dub1: 16, chatter1: 14, pianos1: 17, chords1: 13, bass1: 10, drums1: 16, nebula1: 8 }, at = {}, rest = Object.keys(size).filter(id => id !== first); let y = 0;
  if (first === 'sprout1') { at.sprout1 = [0, 0]; at.chords1 = [13, 0]; y = 13; } else { at[first] = [0, 0]; y = size[first]; }
  for (const id of rest) { if (at[id]) continue; at[id] = [0, y]; if (id === 'chords1') at.sprout1 = [22, y]; y += size[id]; } return at; };
// tape (its number in TAPES), from and to (s), and how much faster it is written down, so that its note is exactly the one the SAMPLER takes it for
const CHOIR = { sampler1: { tape: 7, a: 7.3, b: 8.85, up: 1.023 } }, WIZARD = { dub1: { tape: 6, a: 3.3, b: 16.35 } };
// THE DJ TABLE: the sixth rack of my own (2027-01-01), for DISC PLAYER, CROSSFADER, PITCH SHIFTER and MULTI-FX, after the user asked whether an LFO can scratch. 35 Sixtet, the author's own track, on side A
// (opts.needle: it begins at 76.26 s, on the first beat of its four bars), and on side B the talking phonograph of 1906 with a hand on it: lfo1 (random, a new place every beat) and lfo2 (square, 1/8) both turn
// BACKWARDS on the TAPE PLAYER. Where the first one is large the word runs or is pulled back, where it is small the second one gets through: a scratch. lfo3 is the hand on the fader. `table()` puts a module's row on top
const TABLE = 'HB1.hVTbjqMwDP0XP3uicE_zAfsTiIcUwhaRAiJ0d2cq_n3lhFs7SPPS2k5yjn1s84QKZP6EpgIJVWPLABCmxQaEDmSA0IN8Qqd1ZTTILGVhimCbSoMMZ4SBTqdRlS3IEKEfKz26Z_azK51h9B9tQAYsTOYZF7ZSWaunSa-Mq__CusL3PjRqwkkRTN8PLvJ7JLAAQYGMWJwiXMkQlOGgdeVZtxQ4S8M9haGZytvK75xTcntr6gkkJ8hRq4pgQoR78w8k39G-1LBifanhFMk_YelBhbG3dpOAnNOHtSK1PziLE1dqwBKEq9EdFbijmbpfsUzdv_bPNF1rQea78OxKPcNDwEuGizDMF47dw5hiF0MNGmRyaG_5WdJgxAjqPgVU4MWZIZk-Gr0oZeo-fE8z_ClNymL_ec8n_p5PsubzwVkiXtijd_boG7vrC3O6_0B9IkWyS5Ed5q0aH_et2c45bXbbTK6gbWZprIdHV97IiRKEtqFlC7i4ePuX24uA06TbTo0aZJQKwRfPH4dBnMUiy1KOcFMTBS5Z5Gx_QURCpFzMc4FQgsxzcNvxnAskM3VmgfDXn62TS5foxlYdXXWB5Xuy3HQoh6Vfto_C2yK6HaLIskwbyRWImVpTINz936JZCzLPMpaJIEtQCOTF_B8.6a4x';
const table = first => { const rows = [[10, 'disc1', 18], [13, 'cross1', 20, 'lfo3', 13], [9, 'pitch1', 12, 'zap1', 12], [16, 'cassette1', 28], [13, 'lfo1', 13, 'lfo2', 13], [16, 'drums1', 24]], at = {}; let y = 0;
  for (const [h, ...row] of rows.sort((a, b) => b.includes(first) - a.includes(first))) { const who = [[row[0], row[1]], ...(row[2] ? [[row[2], row[3]]] : [])].sort((a, b) => (b[0] === first) - (a[0] === first)); let x = 0; for (const [id, w] of who) { at[id] = [x, y]; x += w; } y += h; } return at; };
const fader = (fade, amt, swap = 0, blend = 1) => ({ 'cross1.fade': fade, 'lfo3.amt1': amt, 'cross1.swap': swap, 'cross1.blend': blend }), shifted = (shift, mix, spread = 0.2, amt = 0, b = 1) => ({ 'pitch1.shift': shift, 'pitch1.mix': mix, 'pitch1.spread': spread, 'lfo1.amt3': amt, 'cross1.b': b }), fx = (type, mix, motion = 0.3) => ({ 'zap1.on': 1, 'zap1.type': type, 'zap1.mix': mix, 'zap1.motion': motion });
export const PAGES = {
  nebula: {
    words: [
      'Reverb gives a sound a place to be. In a real room a note reaches you more than once: it bounces off the walls, the floor and the ceiling, and thousands of faint copies arrive a moment later. You never notice them one by one, but your ears use them to tell how big the room is.',
      'This module makes such a room for any sound. The same guitar can be in a small room, a concert hall or a cathedral. Without any reverb a sound is called <b>dry</b>: very close, and a little bare.',
    ],
    parts: [
      ['reverb', 'how loud the room is'],
      ['decay', 'how long it rings, so how big it seems'],
      ['shimmer', 'a glow that keeps climbing in octaves'],
      ['echo', 'separate echoes, which you can count'],
      ['time', 'how far apart those echoes are'],
    ],
    more: [
      ['Why it has its own knob in the mixer', `<p>Reverb is so common and so important that it gets a dial of its own: the purple REVERB knob on every mixer channel.</p>
        <p>It also works differently from other effects. Most of them sit in the cable, and the whole sound goes through. Here the sound goes straight on as always, and the purple knob sends a <i>copy</i> of it into the room.</p>${path}
        <p>Turn it up and the sound moves away from you, into the room. Turn it down and it comes close.</p>`],
      ['What the REVERB BUS is', `<img class="platepic" src="${new URL('../../devices/bodies/bus/sketch.webp', import.meta.url)}" alt="the reverb bus, a long low plate">
        <p>The long purple plate under the mixer channels. All the copies meet there, and the module on it is the room they share.</p>
        <p>So one REVERB is enough for the whole rack. Drums, guitar and singer are in the same hall, each as near or as far as its own purple knob says. Add a REVERB with nothing selected and it goes there by itself.</p>
        <p>With nothing on the plate there is no room. The purple knobs then only make a sound louder.</p>`],
      ['Other effects on the bus', `<p>Click the REVERB BUS, then pick an effect in the list. It lands on the plate, behind the REVERB, instead of on a sound.</p>
        <p>There it changes only the room and leaves the sounds themselves alone. A TREMOLO makes the room pulse while the guitar stays steady. A FREEZE holds the room still while you play over it.</p>
        <p>When you're done, click a module, so the next effect goes there again. The MASTER plate works the same way, for the whole mix.</p>`],
      ['A REVERB for one sound only', `<p>Click a module first, then add a REVERB. Now it sits in that module's cable like any other effect, and nothing else goes through it.</p>
        <p>The big REVERB knob on it then goes from dry to mostly room. Good for one huge, faraway thing in a mix that is otherwise close.</p>`],
      ['Habits that help', `<p>Give kick and bass only a little. Low sounds fill a long room quickly, and everything turns to mud.</p>
        <p>Slow, sparse notes love a long DECAY. Fast ones are clearer in a short one.</p>
        <p>If a mix sounds blurry and far away, turn some purple knobs down before you try anything else.</p>`],
    ],
    show: 'nebula5',
    // the user's own rack (2026-12-31): Debussy from a PIANO ROLL, rolled by a guitar so fast that hardly anybody knows it again
    code: 'HB1.ZZBdboMwEITvMs-ryPy4gr1ED2D5wQUroBiIHJM0Qr57ZSCkVd92VzvfzuyCFqwW9C0Y57kPxucghKMDYQTnhG-wIDzBWUWYwEskXMELLv3YgjNCZ1KRE7wJdp34aRrAIkbaL_jJuRc_1f_pYoMjGH-24Y-pqzONBdf74Td1tF-zM3Lnbt1Glr_IRb6jHzZ8ju4JDn62rxStbUwK93GSdVUVhFvXD4P1q9o23QQWp7Is6qKWMWpCA1YKTZeBFjh7ty5tSJnVVZnkNj1DRK0Jj3X1HSSJ0vwGVod5TRjASh_PvYCVlFQLEjr-AA.7q84',
    tries: [
      { title: 'Open the door', text: 'The purple REVERB knob on a mixer channel lets that sound in.', set: { 'ch1.send': 0.85 } },
      { title: 'Shrink the room', text: 'DECAY is how long it rings: 17 seconds here, under 2 in a small room.', set: { 'nebula5.decay': 1.6 }, needs: { 'ch1.send': 0.85 } },
      { title: 'Make it glow', text: 'SHIMMER sends the ringing round again an octave higher.', set: { 'nebula5.shimmer': 0.75 }, needs: { 'ch1.send': 0.85 } },
      { title: 'Bend the echoes', text: 'Turn ECHO TIME while it plays: the echoes slide, like tape.', set: { 'nebula5.time': 0.2, 'nebula5.echo': 0.7 }, needs: { 'ch1.send': 0.85 } },
      { title: 'Make the room pulse', text: 'Click the REVERB BUS, then add a TREMOLO. Only the room beats, the guitar plays on as before.', adds: { type: 'trem', set: { depth: 1, time: 2 } }, set: {}, needs: { 'ch1.send': 0.85 } },
    ],
    next: [['freeze', 'holds one moment of it'], ['tsalal', 'cuts holes in it']],
  },
  delay: {
    words: [
      'Shout across a valley and your voice comes back, a moment later and a little quieter. Then again, quieter still. That is an echo, and a delay makes them for any sound.',
      'Reverb is thousands of copies that melt together into a room. A delay gives you a few you can count, and here they keep time with the rack. So the echoes become part of the rhythm, and one banjo can sound like two or three.',
    ],
    parts: [
      ['time', 'how long until the echo comes, as a part of a beat'],
      ['mix', 'how loud the echoes are'],
      ['repeats', 'how many come back before they fade out'],
      ['tone', 'dark echoes sound far away, bright ones close'],
      ['width', 'how far they jump from left to right'],
      ['on', 'the footswitch: off, and the last echoes still ring out', 'on / off'],
    ],
    show: 'delay2',
    // the user's own rack (2026-12-31): a banjo that climbs a scale and comes down again, so an echo two notes late is always a third away
    code: 'HB1.bZDBbsMgEET_Zc6rCjA49v4K4uDGKGnrxE2w0kaIf68MuD60p9Ewy9vRRoxgG_E2gvE6XN9nCcKyGRCuYEn4BgvCEywbwgyOifAJjrjP8yVnk3_4CSxejO50p_uUqGKDv23Q4G9_kaIQsQz3k1_2HtuKoPJ80OCGEFqwIYQDuCWEDnwghB7cEYIU4H5VWb0qsWzKtNTlszRgvWoLbvamo5-Gp6pdsyltVW6r1H8XSMkRjmBrcTxLUEzOEb7ywy9vTRzZ_cI1WUcD2DrCpUglf4CtMdRpEi79AA.y1kk',
    from: { 'delay2.on': 0 },
    tries: [
      { title: 'Switch the echoes on', text: 'The footswitch, with AMOUNT turned up. The banjo itself plays on as it was.', set: { 'delay2.on': 1, 'delay2.mix': 0.8 } },
      { title: 'Play in harmony with yourself', text: 'ECHO TIME at 1/8: the echo comes two notes late. In a tune that goes up and down a scale, that makes chords.', set: { 'delay2.time': 1 }, needs: { 'delay2.on': 1, 'delay2.mix': 0.8 } },
      { title: 'Go up while you come down', text: 'ECHO TIME at 1/2, only one echo: half a bar late, the two banjos run past each other.', set: { 'delay2.time': 5, 'delay2.repeats': 0.1 }, needs: { 'delay2.on': 1, 'delay2.mix': 0.8 } },
      { title: 'Fade into the distance', text: 'Many REPEATS and little BRIGHTNESS. Each echo is duller than the one before.', set: { 'delay2.repeats': 0.85, 'delay2.tone': 0.1 }, needs: { 'delay2.on': 1, 'delay2.mix': 0.8 } },
    ],
    more: [
      ['What the echo times mean', `<p>The times are parts of a bar, so they fit whatever TEMPO the rack has. A bar here has four beats.</p>
        <p><b>1/4</b> is one beat: calm, and easy to follow. <b>1/8</b> is half a beat, <b>1/16</b> a quarter of one: quick, close to a stutter. <b>1/2</b> is two beats, long enough to answer you.</p>
        <p><b>Dotted</b> means half as long again. 1/8 dotted falls between the beats, so the echoes land in the gaps you leave. It makes simple playing sound busy, and it is where this rack starts.</p>`],
      ['Harmony for nothing', `<p>An echo is an old note over a new one. If your tune walks along a scale, the two are always the same distance apart, and with 1/8 here that distance is a third: the sound of two singers in harmony.</p>
        <p>So play one line at a time, leave the rest to the echoes, and try each ECHO TIME. Some will rub, some will sing.</p>`],
      ['Where to plug it', `<p>Click a sound, then add a DELAY: it goes into that sound's cable. The sound itself always comes through untouched, and the echoes are added to it.</p>
        <p>Behind a FILTER it repeats what the filter lets through. In front of one, sound and echoes are filtered together. Both are worth hearing.</p>
        <p>It also works on the REVERB BUS. There it echoes the room, and leaves the sound itself alone.</p>`],
      ['Habits that help', `<p>The more notes you play, the fewer echoes you need. For a busy part turn REPEATS down, for a single long note turn it up.</p>
        <p>If the echoes get in the way, make them darker before you make them quieter.</p>
        <p>The footswitch only shuts the way in. Switch it off on the last note of a phrase, and that note goes on echoing into the silence.</p>`],
    ],
    next: [['nebula', 'puts the echoes in a room'], ['puff', 'makes them thin or dull']],
  },
  puff: {
    words: [
      'Think of a club, heard from its bathroom. The bass comes through the wall, but the voices and cymbals stay behind. Then somebody opens the door and it is all there. The wall is a filter: it lets some of a sound through and holds the rest back.',
      'This module is that wall, and CUTOFF is how far the door is open. Low sounds, like a kick drum, sit at one end and high ones, like a cymbal, at the other. Moving slowly from one to the other is one of the great tricks of dance music, and it is just one knob.',
    ],
    parts: [
      ['cutoff', 'where it cuts: with LP, everything above this is held back'],
      ['res', 'makes the edge ring, until it whistles'],
      ['fmode', 'LP keeps the lows, BP the middle, HP the highs'],
      ['breath', 'how fast it opens and closes by itself'],
      ['depth', 'how far it opens and closes by itself'],
    ],
    show: 'puff2',
    // the user's own rack (2026-12-31): pipes, drums and a broken beat behind one filter, nearly shut; opening it brings them in one after another
    code: 'HB1.ZZLdjqMwDIXf5VxbFQkEUj_A3s4DIC4ohKEqhQjCzo6qvvso4W9HgARxfGx_dvJCDc5fuNdg2Ls1kwDBbQYIPVgQ_oEjwnf4DuDXm2D9701rbDcMzy3Ur8-RIl1C4crx07ij3poL1tRlN4EVwc1jP4VwN8xVC44uQiutdEawAqwEwUqwiCTBxmAZJQSbgIWKCVatknSTZJtEB8nBbeemkVvLc9Ms3DJwe-JTy6hmNzQNWEeE0XhKcYmuOrkeSetxfu6DDMZ5HLH8nfZxd2DPPvdLw7EiPO7VAyxVtiz_GNOFLFNfjgacilSuxuqKk1jJq5CEtnRgpXUah_XilzqNZZrpxPdkTQ-ODurbODxMv2Ev1pk70b-5TdUOHldmwr-EdujqIL6V0xQaycJD6MxfDxFd1FG0N7e5K7eii3Uumor17nwZ99F332A3zma_hAWhAuc5qlaAXv8VSrUSOnsXBeErKLbz9sqC8uPOLw6_dczh2NtPdN0qCBM43_ELwhOcF_tsHuBcKRKRoqh4_wA.o4it',
    tries: [
      { title: 'Open the door', text: 'CUTOFF goes up slowly. First only the kick, then the rest of the drums, then the pipes, last the cymbals.', set: { 'puff2.cutoff': 6000 }, slow: 10000 },
      { title: 'Take the bass away', text: 'MODE to HP. Now the lows are held back and the highs come through, like a small radio.', set: { 'puff2.fmode': 2, 'puff2.cutoff': 1000 } },
      { title: 'Let it breathe', text: 'SWEEP DEPTH all the way up and SWEEP RATE faster: the door swings by itself.', set: { 'puff2.depth': 1, 'puff2.breath': 0.4 }, needs: { 'puff2.cutoff': 900 } },
      { title: 'Make it whistle', text: 'RESONANCE up. You hear the edge itself, as a tone that moves with the sweep.', set: { 'puff2.res': 17.5 }, needs: { 'puff2.cutoff': 900 } },
    ],
    more: [
      ['Every sound is many sounds', `<p>A note on the pipes isn't only that note. There are higher, quieter tones on top of it, and they are what makes it sound like pipes and not like a flute.</p>
        <p>A filter takes some of them away. That is why it does more than a volume knob: the same note turns dull, hollow, thin or sharp.</p>`],
      ['LP, BP and HP', `<p><b>LP</b> (lowpass) lets the low part pass: dull and warm, the wall of the club. The usual one.</p>
        <p><b>HP</b> (highpass) lets the high part pass: thin and light. Good for making room when two sounds are both full of bass.</p>
        <p><b>BP</b> (bandpass) keeps only a piece in the middle: an old telephone.</p>`],
      ['The build-up', `<p>Shut the filter on the whole beat, then open it over eight bars or so. Everybody in the room knows something is coming. It works because nothing new is added: you only stop hiding what was there.</p>
        <p>To do that to the whole mix, click MASTER, then add a FILTER. To do it to a few sounds, plug them all into its IN, as here.</p>`],
      ['Let something else turn it', `<p>CUTOFF is one of the best knobs to put a cable on. Drag one there from an LFO and it moves with the beat. From an ENVELOPE it opens on every note. From a DRAWPAD or a GAMEPAD you play it with your hand.</p>
        <p>Turn SWEEP DEPTH down first, or two things will be pulling at it.</p>`],
      ['Habits that help', `<p>High RESONANCE is loud right at the edge. Turn it up slowly.</p>
        <p>If a sound seems to have vanished, look at the filter first. With LP and a low CUTOFF, anything without bass is gone.</p>`],
    ],
    next: [['lfo', 'can swing the door in time'], ['drums', 'comes back the hardest when it opens']],
  },
  freeze: {
    words: [
      'A photograph stops one moment, and you can look at it for as long as you like. FREEZE does that to a sound. Press the block of ice while a chord rings, and that chord stays, for as long as you want.',
      'What it holds is no longer a guitar being plucked. It is a still, wide sound with the colour of a guitar, and you can play on top of it. That way one instrument makes its own background.',
    ],
    parts: [
      ['hold', 'the block of ice: press it to hold, again to let go'],
      ['every', 'catches a new moment by itself, in time'],
      ['size', 'the piece it repeats: tiny ones buzz, long ones are smooth'],
      ['wander', 'stays on one instant, or roams through the last second and a half'],
      ['shift', 'the frozen sound higher or lower, in half-tones'],
      ['fade', 'how slowly it comes and goes'],
      ['dry', 'how much of the live sound you hear meanwhile'],
    ],
    show: 'freeze1',
    // the user's own rack (2026-12-31): a guitar woven by a LOOM, in a room
    code: 'HB1.dZBNDoIwEIXv8tazoBESnUt4gKYLhIpEfkwtQWx6d1P-JEE3bV9nvjcv45CDpUOZg1F0pU2NAMGuCoQGLAgvcEQYxrMFO094hMvTTFdtWy9seO9JEU8obGoKbTcTd2ZXo_VbL3aT2hse_mVp9KWr0gWf1A_8NOfptT031QC2ptOrmSJkYCmR3QTIeaUI_fjxTRdKiuRmdUstdD_Bcs2iCDVYqjXyHSyThI4xRcp_AA.6tj7',
    tries: [
      { title: 'Hold this moment', text: 'The block of ice. The chord you hear now stays, and the guitar plays on over it.', set: { 'freeze1.hold': 1 } },
      { title: 'Only the ice', text: 'ORIGINAL down: the guitar is gone, and you hear what was held.', set: { 'freeze1.dry': 0 }, needs: { 'freeze1.hold': 1 } },
      { title: 'Lift it up', text: 'PITCH at +12, an octave higher. Something like a choir, over the guitar it came from.', set: { 'freeze1.shift': 12 }, needs: { 'freeze1.hold': 1 } },
      { title: 'Follow the guitar', text: 'NEW MOMENT on every beat. The ice keeps up with the chords, always a little behind, like a long, soft echo.', set: { 'freeze1.every': 1 }, needs: { 'freeze1.hold': 1 } },
    ],
    more: [
      ['How it holds a sound', `<p>It always remembers the last second and a half. When you press the ice it keeps that piece, and plays short slices of it over each other, again and again, so softly joined that you hear no edges.</p>
        <p>SLICE is how long those are. WANDER is where they come from: all the way down they are all from one instant, up they come from anywhere in the piece, so the sound shimmers and moves.</p>`],
      ['When to press', `<p>It keeps what has just been, not what comes next. So press just after a chord, while it rings, not before.</p>
        <p>Press on the pluck itself and you get the scratch of the strings as well. That can be good too. GRAB AGAIN takes a new moment without letting go in between.</p>`],
      ['Look at the place', `<p>While it holds a sound, the place behind the rack stands still as well. The fire, the stars, the snow: they wait until you let go.</p>`],
      ['A frozen room', `<p>Click the REVERB BUS, then add a FREEZE. Now it holds only the room. Press the ice after one loud note, and you have a hall that never stops ringing, with everything else playing dry in front of it.</p>`],
      ['Habits that help', `<p>One frozen chord fits some tunes and rubs against others. If it turns sour, hold a single note instead of a chord, or let NEW MOMENT follow the changes.</p>
        <p>PITCH at &minus;12 makes a deep floor to stand on. A long FADE lets it creep in, so that nobody notices when it began.</p>`],
    ],
    next: [['nebula', 'softens its edges'], ['loom', 'keeps bringing it new chords']],
  },
  tsalal: {
    words: [
      'Most machines here add something. This one takes away. Whatever you plug in runs through it, and on some steps there is nothing at all.',
      'In the window stand two rows of houses, sixteen in each, a house for every step of a bar. A lit one lets the sound through. A dark one is silence. Click a house to change it. Silence has a rhythm too, and a plain beat with the right holes in it becomes another beat.',
    ],
    parts: [
      ['on', 'the footswitch: silences on or off', 'on / off'],
      ['hold', 'the SILENCE key: nothing, for as long as you press it', 'silence'],
      ['own', 'how many more it adds by itself in every bar'],
      ['hunger', 'what it takes then: quiet moments, or the biggest hits'],
      ['grow', 'the silences spread, until nothing is left. Then all is back'],
      ['maness', 'takes the whole mix, not only what is plugged in', 'maness'],
    ],
    show: 'tsalal1',
    // the user's own rack (2026-12-31): a guitar on a LOOM and a drum beat, "that becomes a more distinct pattern after turning the machine on". Its REVERB switch is up
    code: 'HB1.ZVJbboMwELzLfG8rbDBN9xI9APKHAxZEcQCBaRoh7l7xcEjLj72zO54djTyiAGcjLgUY5XDxphMg-CcCoQYLwg84IjyWswGPE6EFj6hMXYAlock9-E1ME21yrmluQWyuj1IiWbXgTVda_2IhqPuqs6bowTGhtYVxa7ntIrQCrOZbgkUkCW0MllFCaBOwUPMztVHSQPkIlNNC2R373jjjgucVHV3H_xIw4DiNJeEMliKNCNVQl7Zb-JWpS_BLKrU9D86EHSs67khCMnfrv2r3APtusNvGXazohlsftBZwlFLyr93rxa9xDnVegaP3WE2TJuTgLENeCdAIZ7-tm4fpKZHq9DlpTbgvjD2kmaspe_0322zu7t5CUxN6cPaMQBNu4Ew__V3BmVIkZESRnn4B.1zij',
    from: { 'tsalal1.on': 0 },
    tries: [
      { title: 'Switch the silences on', text: 'The footswitch. Same guitar, same drums, and now a pattern.', set: { 'tsalal1.on': 1 } },
      { title: 'Let it choose', text: 'ITS OWN at 3 a bar and HUNGER all the way up: it listens, and takes the biggest hits.', set: { 'tsalal1.own': 3, 'tsalal1.hunger': 1 }, needs: { 'tsalal1.on': 1 } },
      { title: 'Let the stops hang', text: 'The purple REVERB knob on the channel, up. The sound is cut, the room rings on into the hole.', set: { 'ch1.send': 0.9 }, needs: { 'tsalal1.on': 1 } },
      { title: 'Stop the room as well', text: 'MANESS: the whole mix goes through it. With its REVERB switch down, not even the room is left.', set: { 'tsalal1.hang': 0 }, maness: true, aim: 'tsalal1.maness', needs: { 'tsalal1.on': 1, 'ch1.send': 0.9 } },
    ],
    more: [
      ['Draw your own', `<p>Click the houses while it plays. Start with all of them lit and put out one at a time, and listen to each before the next.</p>
        <p>A silence just before a strong beat makes that beat hit harder. A silence on the beat itself pulls the floor away. Two or three side by side are one long hole.</p>
        <p>The upper street is the first bar, the lower street the second.</p>`],
      ['What the silence is like', `<p><b>LENGTH</b>: below one step it is only a nick, above it runs into the next houses. <b>SINK</b>: cut off at once, or sinking away and coming up again. <b>REMAINS</b>: nothing at all, or the sound as if from the house next door. <b>CHANCE</b>: down, and some houses only pretend to be dark.</p>`],
      ['Play the silence', `<p>It has a NOTES socket. Plug a SEQUENCER or a keyboard player into it, and every note is a hole, as long as the note.</p>
        <p>Or press SILENCE with the mouse. It comes back on the next step, so you can't get it wrong.</p>`],
      ['MANESS and the REVERB switch', `<p>As one effect in a cable, it silences only what runs through that cable. MANESS moves it to the very end, behind everything.</p>
        <p>The REVERB switch says what happens then to the room. Up: reverb and echoes on the reverb bus ring on, so every stop hangs in the air. Down: they stop too, and there is nothing.</p>`],
      ['Look out of the window', `<p>The place behind the rack goes dark with the sound. SCENERY is how far.</p>`],
    ],
    next: [['nebula', 'rings on through the holes'], ['seq', 'can play them as notes']],
  },
  seq: {
    words: [
      'Think of a music box. A drum with little pins turns round, and each pin plucks a note as it comes past. Move a pin and the tune changes. A sequencer is that drum, laid out flat.',
      'It makes no sound of its own. It plays another module for you, over the cable from its NOTES socket: here a PIANO. Every column is a step in time, from left to right, and every row is a note, the highest at the top. A lit key is a note, an empty column is a rest. Click the keys while it plays, and you hear your change the next time round.',
    ],
    parts: [
      ['gate', 'how much of its step each note fills: short and dry, or held until the next'],
      ['rate', 'how long one step lasts, as a part of a bar'],
      ['length', 'how many steps are played before it starts again'],
      ['order', 'forward, backward, there and back, or any step at random'],
      ['chance', 'how likely each note is: down, and some are left out'],
      ['new', 'makes up another tune', 'new tune'],
    ],
    show: 'seq1', rack: true,
    // the user's own rack (2026-12-31): one tune on a piano. Added for the page: an LFO, switched off, on NOTE LENGTH. The piano's pedal starts up, or it would hold the notes whatever NOTE LENGTH says
    code: 'HB1.ZVDLboMwEPyXOa8ijDGQ_RXkAyJOiuKYNKYPhPzvlW0QrXrZWa9nVjuz4gLuVowXMLx5FyDMuQXBgQXhG1wQllQn8Iq5f91MYo1z_xIIhGec3_rZgIuTkpU6qzPBC3BF8GXSepnW-SqDylDnvwZcEnwLlgR_zjpRgFXEElxHlJklKnATUYHbiDVYhECbj-fYu8nvVvLrvxshs53t-kNur9Outdfpt7D8m4Md3d2DuxTcKbkn92HtUfQezeSyzcUNadmwDNakrn_MIobWhKAJA7jrMLwJ0AprPo1NgdatEq0MWhO-EuOwGLlxHg_RhEeGzdgd3ClFbUWFDj8.jg7g',
    from: { 'pianos1.pedal': 0 },
    tries: [
      { title: 'Short and dry', text: 'NOTE LENGTH nearly all the way down. The same tune, but now it hops.', set: { 'seq1.gate': 0.08 } },
      { title: 'Long and held', text: 'NOTE LENGTH all the way up. Every note lasts until the next one, and the tune sings.', set: { 'seq1.gate': 1 } },
      { title: 'Let an LFO do it', text: 'The LFO beside it has a cable to NOTE LENGTH. Switched on, it goes from short to long and back, every two bars.', set: { 'lfo1.on': 1 } },
      { title: 'Ask for a new tune', text: 'The NEW TUNE key makes one up. Press this again for the old one, or press NEW TUNE itself for as many as you like.', press: 'new', aim: 'seq1.new', set: {}, keeps: Array.from({ length: 16 }, (_, i) => `seq1.s${i + 1}`) },
      { title: 'Go round sooner', text: 'STEPS at 6. Only the first six columns are played, over and over, and the tune becomes a pattern.', set: { 'seq1.length': 6 } },
    ],
    more: [
      ['Write your own tune', `<p>Press CLEAR and start with nothing. Put one note in the first column, then one in the fifth, the ninth and the thirteenth. Those are the four strong places, and already it has a pulse. Then fill in what you miss between them.</p>
        <p>You can't really hit a wrong note. The rows aren't all the keys of a piano, only the notes of one scale, and those get along. The scale is the one set on the instrument it plays.</p>
        <p>Leave gaps. A tune with rests in it is easier to remember than one that never stops.</p>`],
      ['What NEW TUNE does', `<p>It throws dice, but not blindly. It begins on one of the lowest notes and then walks: mostly one or two rows up or down at a time, now and then three up. That is how most tunes people sing are made, in small steps with a leap here and there.</p>
        <p>About one step in three stays empty, so that the tune can breathe.</p>
        <p>There are no ready-made tunes behind it, so you never get the same one twice, except by luck. If you like most of one, keep it and move the notes you don't like. Did you press too soon? In your own rack ctrl+Z brings the last one back.</p>`],
      ['When NOTE LENGTH seems to do nothing', `<p>It says when a note is let go. What happens then is up to the instrument.</p>
        <p>A PIANO with its pedal down goes on ringing after you let go, so short and long notes sound nearly alike. That's why the PEDAL on this PIANO is set to UP. Turn it to WITH THE CHORDS and listen to the tune melt together.</p>
        <p>Plucked strings, like the SITAR, also ring on by themselves. An organ or a flute stops at once.</p>`],
      ['Loud and soft notes', `<p>Click a lit key with the right mouse button. The first time it becomes a hard note, the second time a soft one, then a normal one again. A few hard notes in the right places do more for a tune than many extra ones.</p>`],
      ['Two that go together', `<p>Add a second SEQUENCER, plug it into another instrument, and look at the small window called FIT. The first one stays on ALONE. The second can play IN HARMONY with it, AS BASS under it, as a SECOND VOICE beside it, or in ANSWERS to it.</p>
        <p>It listens to the first and bends its own notes until they go with it. With FIT set, NEW TUNE makes up a part that suits the first tune.</p>`],
      ['Habits that help', `<p>Give two SEQUENCERS different numbers of STEPS, say 16 and 6. They drift apart and meet again, and it takes a long time until you hear the same thing twice.</p>
        <p>CHANCE at about 80&nbsp;% makes a loop feel less like a loop.</p>`],
    ],
    next: [['lfo', 'can turn its knobs while it plays'], ['delay', 'answers each note with an echo']],
  },
  sitar: {
    words: [
      'You know this sound even if you have never seen one: a bright, buzzing string that bends from note to note as if somebody were singing. The sitar is a long lute from India, and it is really several instruments in one.',
      'One string plays the tune. Two high ones beside it are struck for rhythm. Eleven more lie underneath, and nobody touches those: they start to ring by themselves when a note in the tune is one of theirs. Each of the three has a dial here. A LOOM plays the tune, so you can leave your hands free for the dials.',
    ],
    parts: [
      ['pull', 'how often the string is pulled sideways into a note, instead of plucked again'],
      ['chikari', 'the two high strings struck between the notes, for rhythm'],
      ['taraf', 'the eleven strings underneath that ring along'],
      ['buzz', 'the buzz of the bridge: down, and it is a plain string'],
      ['scale', 'which notes there are, so what mood it is in'],
      ['tone', 'darker or brighter'],
    ],
    show: 'sitar1',
    // the user's own rack (2026-12-31): a LOOM in ROWS plays it, with some reverb. Only moved round, so that the sitar stands on top
    code: 'HB1.ZZBBjoMwDEXv8tfWKClDYHyJOUCURQrRFDVAFYI6Fcrdq1Cgi24s2_p6_9sLWrBe0LVgTF20QYIQ9wGEASwJ_2BBeKx1BC-JcAMvuM3eg8VXpWpVq4rQXLqrDV3eFYUoxKlOiTa-H8d-x-f-k_7zoiPa8OfiO9Ju14-tW7XBRgeWb_bgzrO3O_01ffJP5WZwd_F38A9wDLPb6CkZQgPWGs1FghZMbmjzJd9KSSVVMoZwXwXHq7IyryewPkIYQg_W5vjVFazLkipBwqQn.n2qb',
    tries: [
      { title: 'Strike the high strings', text: 'CHIKARI all the way up. The two high strings are struck on every step between the notes, and the slow tune gets a drummer.', set: { 'sitar1.chikari': 1 } },
      { title: 'Wake the strings underneath', text: 'SYMPATHETIC all the way up. A soft cloud of the notes just played hangs behind the tune. You see them glow under the frets.', set: { 'sitar1.taraf': 1 } },
      { title: 'Take the buzz away', text: 'BUZZ down to nothing. A round, plain string, more like a harp. Press again and hear the sitar come back.', set: { 'sitar1.buzz': 0 } },
      { title: 'Pluck every note', text: 'PULL down to nothing. No more sliding: each note is plucked cleanly, and it sounds less like a voice.', set: { 'sitar1.pull': 0 } },
      { title: 'Change the mood', text: 'SCALE from YAMAN to BHAIRAV: from a calm evening to something darker and more solemn.', set: { 'sitar1.scale': 7 } },
    ],
    more: [
      ['PULL: singing with one string', `<p>A guitarist who wants the next note puts a finger on another fret and plucks again. A sitar player can also stay on the fret and pull the string sideways. It gets tighter, and the note climbs without a new pluck. The Indian word for it is <b>meend</b>.</p>
        <p>PULL says how often that happens, and how slowly. Watch the finger on the neck: when a note is pulled, you see the string bend.</p>
        <p>Low, it plays like a lute. Around the middle some notes slide. High, hardly any tune goes by without one.</p>`],
      ['CHIKARI: the built-in drummer', `<p>Two thin strings, tuned high, always the same notes. The player flicks them between the notes of the tune, so there is a beat even when nobody drums.</p>
        <p>A little gives a stroke now and then. In the middle they come more often. From about three quarters up they fill every step, the strong ones louder. That is called <b>jhala</b>, and it's how many sitar pieces end, faster and faster.</p>
        <p>They only play while the sitar is being played. Stop the LOOM and they stop as well.</p>`],
      ['SYMPATHETIC: strings nobody plays', `<p>Sing into an open piano with the pedal down and it hums back at you. The strings that match your note have started to ring. A sitar has eleven strings just for that.</p>
        <p>Up to the middle you hardly notice them, they only make the sound a little rounder. Above the middle they step forward, until they are about as loud as the tune itself.</p>
        <p>They are easiest to hear in the gaps. Give the sitar a slow tune with room in it, or stop the notes and listen to what is left.</p>
        <p>They are tuned to the SCALE, so they only ever answer with notes that fit.</p>`],
      ['BUZZ: the bridge', `<p>On a guitar the strings lie on a sharp edge. On a sitar they lie on a wide, nearly flat piece of bone or horn. As a string swings it keeps brushing over that surface, and this makes the long, bright buzz.</p>
        <p>Up, every note opens like a flower after it has been plucked. Down, you hear how much of a sitar is only that bridge.</p>`],
      ['The scales with Indian names', `<p>YAMAN, BHAIRAV, TODI, KAFI, BHUPALI and MALKAUNS are the notes of six ragas. A raga is much more than its notes: it has its own turns, and often its own time of day. Yaman belongs to the evening, Bhairav to the early morning.</p>
        <p>What you get here is only the notes, but they already change the mood completely. BHUPALI and MALKAUNS have just five notes each and are the easiest to play with.</p>
        <p>The LOOM reads the scale from the sitar, so the tune changes with it.</p>`],
      ['Habits that help', `<p>Slow it down. A sitar needs time for its notes to open, so try a lower TEMPO before you add anything.</p>
        <p>A TANPURA underneath is what it has in real life: one deep, steady sound to play over.</p>`],
    ],
    next: [['loom', 'weaves it a tune that never quite repeats'], ['nebula', 'gives the ringing strings a hall']],
  },
  blip: {
    words: [
      'A drone is one note that doesn\'t stop. Bagpipes have one under the tune, and so does a fridge at night. After a while you don\'t hear it as a note any more, but as a place. Films use that all the time: before anything happens on the screen, a drone has told you how to feel.',
      'This module holds one such note, with four slightly different voices in it, so that it never stands quite still. One DRONE is calm. The fun starts when you put several together, because then it matters how they get along.',
    ],
    parts: [
      ['pitch', 'the note it holds', 'pitch'],
      ['wave', 'its character: sine is soft and round, saw is hard and buzzing', 'wave'],
      ['spread', 'pulls its voices apart, which makes it thicker', 'detune'],
      ['drift', 'lets them wander, like an old machine warming up'],
      ['width', 'how far they spread from left to right', 'stereo'],
      ['on', 'fades it in and out', 'on'],
    ],
    show: 'blip1', rack: true,
    // the user's own rack (2026-12-31): four drones and three LFOs, built up one after another: "it's like something in a space / horror film's score when that 4th drone hits".
    // The third LFO is slower and goes further than it was sent: a DRONE's LEVEL follows slowly, and at 1.4 Hz nothing of it could be heard (measured)
    code: 'HB1.jZPBjqMwEET_pc4tZHcbTPwbe0Qc2IRRoiEBJWQysxH_vrINEwijUS6my7Jdz9X4jh1cccdhB4e_zaHTIPRjDcIJThM-4RThK4wt3B3t7fRnX3U1XH--1oQ2rtv_g0tTQlN_1A2cSizhVn3UcDwQOr8zSjUMNDPllSkH0-xV05yTua1niEb6V19Z-Urw1fyqsdYqMTNn8-2sJufu0G_3cMzqEcaCwqwoTKTIX6bITJLNKGR9_5FCzCZhzvkHlOatnZrfvLXr3uvNCNIcTu8XuCLCJ_FkGlVkoNO1acJQTgAeVxGqY689orKpTa1sFv787B9_Ay2_AEhy6c51tRsJeCn1UppJLrEWEPIMIbMQhH9i0NO1R4S5knkkz2lcYkOFcK56367EKLth_chJm8xkxoQJ9hNsrbW-gdWxl9BsySX3QZaELVxRYLvXoPtQki_5UcqjNKEsCbewY3r5fqdfMD1Kv33SErR8axO0gT_FJ1ESjvHjAxoI73BFmlJuSJXDfw.62ak',
    from: { 'blip2.on': 0, 'blip3.on': 0, 'blip4.on': 0, 'lfo3.rate': 0.15, 'lfo3.amt1': 0.6, 'lfo3.amt2': 0.6, 'lfo3.amt3': 0.6 },
    tries: [
      { title: 'Give it company', text: 'The second DRONE, on E. It gets along so well with the first that the two become one large sound.', set: { 'blip2.on': 1 } },
      { title: 'Add an edge', text: 'The third is a saw, not a sine. It plays A again, two octaves up, and suddenly the sound has teeth.', set: { 'blip3.on': 1 }, needs: { 'blip2.on': 1 } },
      { title: 'Now something is wrong', text: 'The fourth holds an F, which rubs against the E. The others wrap it up, and you are in a horror film.', set: { 'blip4.on': 1 }, needs: { 'blip2.on': 1, 'blip3.on': 1 } },
      { title: 'Let the wrong one sway', text: 'The first LFO moves its PITCH a hair up and down, and its LEVEL as well. It won\'t keep still any more.', set: { 'lfo1.on': 1 }, needs: { 'blip2.on': 1, 'blip3.on': 1, 'blip4.on': 1 } },
      { title: 'Blur them all', text: 'The second LFO turns DETUNE on all four. The sound swells up and pulls itself together again.', set: { 'lfo2.on': 1 }, needs: { 'blip2.on': 1, 'blip3.on': 1, 'blip4.on': 1 } },
      { title: 'Make it breathe', text: 'The third moves the LEVEL of the other three, so the wrong one stays while they sink away. With all three LFOs on, this is the peak.', set: { 'lfo3.on': 1 }, needs: { 'blip2.on': 1, 'blip3.on': 1, 'blip4.on': 1 } },
    ],
    more: [
      ['Why the fourth one sounds wrong', `<p>Some notes melt together and some rub. The first three DRONES play A, E and A again. Those melt: that is the sound at the start of a great many film scores and rock songs, strong and open, neither happy nor sad.</p>
        <p>The fourth plays F, the direct neighbour of E. Neighbours rub harder than any other two notes, and your ears don't like to leave it there. They wait for one of them to move. A composer who wants you nervous simply doesn't move it.</p>
        <p>Turn the PITCH of the fourth down to E and all the fear is gone. Turn it back up and it returns.</p>`],
      ['Soft ones and hard ones', `<p>The first two are on SINE, the plainest sound there is, only the note itself. You feel it more than you hear it, and small speakers hardly play it at all.</p>
        <p>The other two are on SAW, which has a whole row of higher tones on top. That is what gives them their buzz, and what makes you notice them.</p>
        <p>Soft below and hard above is a good rule. Several saws in the bass quickly turn to mud.</p>`],
      ['Build it up slowly', `<p>All four at once is just a chord. One after another it is a story. Give each one time until the ear has got used to it, then bring in the next. Each comes in gently by itself, so you can't do it too suddenly.</p>
        <p>It also works backwards. Switch off the first two and only the thin, uneasy part is left hanging.</p>`],
      ['DETUNE and DRIFT', `<p>Two singers on the same note are never exactly on the same note, and that is why a choir sounds large. DETUNE does that with the four voices inside one DRONE. With a little, they beat slowly against each other. With a lot, it is a swarm.</p>
        <p>DRIFT lets each of them stray by itself, so that no two moments are alike. Turn both all the way down and it is as still as a test tone.</p>`],
      ['Habits that help', `<p>A drone fills a lot of room. When you add drums or a tune, turn it down further than you think: you only have to miss it when it is gone.</p>
        <p>A FILTER behind it, opening slowly, can carry a piece for minutes.</p>`],
    ],
    next: [['lfo', 'keeps it moving'], ['puff', 'opens and closes it like a door']],
  },
  lfo: {
    words: [
      'Imagine an extra hand that turns a knob for you, back and forth, for as long as you like, and never gets tired. That is an LFO. You will hear musicians speak of it as if it were a sound, but it makes none. You only hear what it does to others.',
      'The name is short for "low frequency oscillator", which only means: something that goes up and down slowly. Drag a cable from one of its four OUT sockets to a knob on another module, and that knob begins to move. Here three of them move four DRONES, and we look at the first one.',
    ],
    parts: [
      ['shape', 'the way it goes: smooth, in a straight line, in jumps, at random'],
      ['rate', 'how fast, from most of a minute to eight times a second'],
      ['amt1', 'how far it turns the knob on OUT 1, and which way first'],
      ['sync', 'keeps it in time with the rack', 'sync'],
      ['cycle', 'with SYNC on: how long one round lasts'],
      ['on', 'switched off, the knobs go back to where you set them', 'on'],
    ],
    show: 'lfo1', rack: true,
    // the user's own rack again, the one of the DRONE page (2026-12-31: "pulls double duty, but this time we explain the LFOs better"), with the LFOs on top
    code: 'HB1.jZPRjoIwEEX_5T5PSNspFPsb-0h4YBWjEYUo6u4a_n3TFhTE3fgCc5tO7-FOuWEFm92wXcHis9o2EoS2r0E4wErCF6wgfMNKJtSwN9TXw8emaErY9nguCXXYuPmBjWNCVV7KClZEhnAtLiWs6giN6wxSdB2NXNXMVXnX5G3XVEVjXwcRnOS_xjwzZm8s1dvOUopIj6z13VoM1s22XW5glRKPOCYYeoahA0b6Pkaio2SEwfMEegzWi0ipVL1gqdb1cAGqdT2fv-g5qu1hd4LNAnwUDqZeBQQ6nKvKP_LB39EKQrFvpSMUJjax4cXEXj3bh4vgEvjLn6NTcyyLVQ-gplJOpR7klGrCwM8MPIqA5SsGOXx1jzBWPE7kOYxTGCcTjkXrhhVpYRZKPmKSOtGJ1n5BuQVljDFufMW-ZT9qTjl1OeaEJWyWYbmRoFuXkyvVo-RHqX2ZE66-Y_j3XafbMPyVrn3Q7DXftfZaw53iksgJ-_ByAXWEHWwWx5RqEnn3Cw.xy2i',
    from: { 'lfo3.rate': 0.15, 'lfo3.amt1': 0.6, 'lfo3.amt2': 0.6, 'lfo3.amt3': 0.6 },
    tries: [
      { title: 'Switch it on', text: 'Its cables go to PITCH and LEVEL of the fourth DRONE. The highest note begins to sway, only just.', set: { 'lfo1.on': 1 } },
      { title: 'Go much further', text: 'AMOUNT 1 up. What was a tremble is now a slow siren. Nothing else has changed.', set: { 'lfo1.amt1': 0.35 }, needs: { 'lfo1.on': 1 } },
      { title: 'Go faster', text: 'SPEED up to three times a second. The siren turns into an alarm.', set: { 'lfo1.rate': 3 }, needs: { 'lfo1.on': 1, 'lfo1.amt1': 0.35 } },
      { title: 'Jump instead of sliding', text: 'SHAPE to RANDOM STEPS. Now it leaps from one note to another, like a computer thinking in an old film.', set: { 'lfo1.shape': 5, 'lfo1.rate': 3 }, aim: 'lfo1.shape', needs: { 'lfo1.on': 1, 'lfo1.amt1': 0.35 } },
      { title: 'Turn four knobs at once', text: 'The second LFO has a cable to DETUNE on all four DRONES. One hand, and all of them swell together.', set: { 'lfo2.on': 1 } },
      { title: 'Lift and lower the floor', text: 'The third moves the LEVEL of the three deeper DRONES. The ground comes up and sinks away under the rest.', set: { 'lfo3.on': 1 } },
    ],
    more: [
      ['How to plug one in', `<p>Take hold of an OUT socket with the mouse and drag. Every knob it can turn lights up. Let go over one, and it's connected. Pull the cable off again to set the knob free.</p>
        <p>Each OUT has an AMOUNT of its own right beside it, so one LFO can turn four knobs, one of them a little and another a lot.</p>`],
      ['What it does to your knob', `<p>The knob stays yours. Where you set it is the middle, and the LFO swings to both sides of that. So if something moves in the wrong place, turn the knob. If it moves too far, turn the AMOUNT.</p>
        <p>An AMOUNT in the middle does nothing. To the left it works the other way round: when one goes up, the other goes down. Give two outputs opposite AMOUNTS and two sounds take turns.</p>`],
      ['The shapes', `<p><b>SINE</b> and <b>TRIANGLE</b> go gently to and fro. You use those most.</p>
        <p><b>RAMP UP</b> climbs and then drops back at once, <b>RAMP DOWN</b> does it the other way. Those pull and push.</p>
        <p><b>SQUARE</b> knows only two places and jumps between them, like a switch.</p>
        <p><b>RANDOM STEPS</b> jumps somewhere new each time. <b>RANDOM DRIFT</b> wanders there instead, like weather. That is the one for things that should seem alive.</p>`],
      ['SYNC: in time or not', `<p>With SYNC off it goes its own way, by the SPEED dial. Good for drones, wind and anything that shouldn't sound like a machine.</p>
        <p>With SYNC on it goes by the beat, and CYCLE says how long one round is. Put that on the CUTOFF of a FILTER, with CYCLE at 1/4, and you have the pumping sound of dance music.</p>`],
      ['Slow or fast', `<p>Slower than about ten seconds and nobody hears a movement, only that the sound is never boring. Around one second it is a pulse. Five times a second or more is a shiver, the way singers shake a long note.</p>
        <p>Some knobs can't follow everything. The LEVEL of a DRONE fades gently on purpose, so a fast LFO hardly moves it. PITCH follows at once.</p>`],
      ['Knobs worth trying', `<p>CUTOFF on a FILTER, always. NOTE LENGTH on a SEQUENCER. PAN on a mixer channel, so a sound walks from left to right. The purple REVERB knob there, so it comes close and goes far away.</p>
        <p>And the SPEED of another LFO. Then even the movement moves.</p>`],
    ],
    next: [['puff', 'has the best knob to put it on'], ['seq', 'changes its feel when NOTE LENGTH moves']],
  },
  drums: {
    words: [
      'A drum machine is a drummer who plays exactly what you write down, for as long as you like. You write it as a picture: every row is a drum, every column a moment, from left to right. Sixteen columns are one bar, and then it starts again from the left.',
      'Click a key and that drum hits there. The four strong moments, where you would tap your foot, are the 1st, 5th, 9th and 13th column. Here are two of them: a small, crisp kit that keeps things moving, and a deep one that waits to be switched on.',
    ],
    parts: [
      ['kit', 'the whole set of drums: soft, dusty, booming, even a cathedral'],
      ['decay', 'all drums short and tight, or long and ringing', 'length'],
      ['order', 'which beats take turns, a bar each'],
      ['beatB', 'four beats of your own. The letter you press is the one on the keys', 'A to D'],
      ['Sound', 'another sound for only the drum you clicked last', 'sound'],
      ['punch', 'thicker and heavier'],
      ['new', 'makes up a beat', 'new beat'],
    ],
    show: 'drums1', rack: true,
    // the user's own rack (2026-12-31): two kits, "one crispy and high, the other low and boomy once we turn it on"
    code: 'HB1.dZHNboMwEITfZc6ryjb-gT3m0JdAHBAggUgIIonSCvndK9vUSlT1Ys94R2vv5x09uN4x9WD02-NykyDcfw0IC1gSvsCC8B3XK3j3hBW8Y57uYE3oh64N1Y_CFYXTlrA-lm6MJ4bwHKdgJOG69cMW1Tx1M1iZKsnPYTjH89vSbgNYS6UOk0rWVNopQnduV7AWlSWM7T220DLqFFSlLZR1pQ5vXYcFbHW64wSWqiwO837jYXPfE9hIWyadG0tRVFZa7-mVmfrLTL0wk_Yd2nWJlcjOvLBzWlT6X3KJl3Ta6QxJHAjypCIPqoSx3jeEDlzX6EYJ2n1DQaooG8Iz1vK_h1BI5KFCNORu4LohXNJ2zDKDa2NIKkGi8T8.pm60',
    tries: [
      { title: 'Bring in the big one', text: 'The second kit, on BOOM. It has only two hits in the bar, and the floor shakes. Two kits share the work: one ticks, one hits you in the stomach.', set: { 'drums2.on': 1 } },
      { title: 'Let the booms take turns', text: 'ORDER of the second kit to A B. It has another beat under A, so the deep hits now fall in other places every second bar.', set: { 'drums2.order': 1 }, needs: { 'drums2.on': 1 } },
      { title: 'Tell a longer story', text: 'ORDER to A A A B on both. Three bars the same, and the fourth is different: your ear starts to wait for it.', set: { 'drums1.order': 2, 'drums2.order': 2 }, needs: { 'drums2.on': 1 } },
      { title: 'Let the crisp one ring', text: 'LENGTH of the first kit, in the bottom row, far up. The same beat, but every hit has a tail now. Press again and it is tight and dry.', set: { 'drums1.decay': 1.8 } },
      { title: 'The same beat, other drums', text: 'KIT from DUSTY to CHUNKY. Not one hit has moved, and still it is another song.', set: { 'drums1.kit': 3 } },
      { title: 'Ask for a new beat', text: 'NEW BEAT makes one up for the letter that is lit, here B. You hear it every second bar, in turns with the old A.', press: 'new', aim: 'drums1.new', set: {}, keeps: ['kick', 'snare', 'clap', 'hat', 'open', 'tom'].flatMap(t => [`drums1.${t}B`, `drums1.${t}BFeel`]) },
    ],
    more: [
      ['Your first beat', `<p>Press CLEAR and start with nothing. Put the <b>kick</b>, the deep one, on the 1st and 9th column. Put the <b>snare</b>, the sharp one, on the 5th and 13th. That is boom, clack, boom, clack, and it is under most of the songs you know.</p>
        <p>Now the <b>hi-hat</b>, the little metal tick, on every second column. It says how fast the song feels.</p>
        <p>Then move just one kick a column earlier or later. That small push is where a beat starts to dance.</p>`],
      ['Hard hits and soft ones', `<p>Click a lit key with the right mouse button. The first time it becomes a hard hit, the second time a soft one, then a normal one again.</p>
        <p>Real drummers never hit twice the same. Soft snares between the loud ones are the best trick there is: you hardly hear them, but the beat begins to roll. Look at the snare in beat A of the first kit, it does just that.</p>`],
      ['Beats A to D', `<p>Each kit has room for four beats. Click a letter and that beat lies on the keys, ready to be changed. COPY and then another letter carries a beat over, so you only have to change what should be different.</p>
        <p>ORDER says how they take turns. ONE BEAT plays only the letter you picked. With the others, each letter gets one bar. A A A B is the oldest recipe there is: say it three times, then answer.</p>`],
      ['Why two kits', `<p>One kit could play all of this, but then every knob would count for all of it. With two you can have the low drums long and round and the high ones short and dry.</p>
        <p>They also have a mixer channel each, so you can give the small kit some reverb and keep the big one clean. Deep drums with a lot of reverb quickly turn to mud.</p>`],
      ['PUMP', `<p>Turn it up and every kick pushes the rest of the rack down for a moment. It swells back at once, and the whole song seems to breathe with the drum. You know it from dance music.</p>
        <p>It needs something long to push on. Here it would hardly do a thing. Try it under a DRONE or a POLY SYNTH.</p>`],
      ['A cable for every drum', `<p>The small sockets beside the rows are for one drum each. Drag a cable from the snare to a DELAY, and only the snare gets echoes.</p>`],
      ['TAP and GRAB', `<p>TAP: click it along with a song in your head, the first click on the "one", and the rack takes your tempo.</p>
        <p>GRAB: plug any sound into IN and press it. It listens for one bar, picks out the hits and lays them on the keys as a beat, with the sounds it has just heard.</p>`],
    ],
    next: [['bass', 'locks in with the kick'], ['repeat', 'stutters it at the end of a line']],
  },
  chords: {
    words: [
      'Play one note and you have a tune. Play three at once that belong together, and you have a chord. Chords are what a guitarist strums under a singer. They tell you how to feel about the tune: the same melody can be happy over one chord and heartbroken over the next.',
      'Finding notes that belong together is the hard part, and this module does it for you. It has seven big keys, a finished chord on each, and an order in which they come round by themselves. It makes no sound of its own. Here one of them tells an ACOUSTIC GUITAR what to strum, and a second one, with the same chords, plays an UPRIGHT BASS.',
    ],
    parts: [
      ['play', 'the rhythm they are played in'],
      ['kind', 'what a chord is made of: plain, richer, or bare'],
      ['every', 'how long each chord lasts'],
      ['length', 'how many chords there are before it starts again'],
      ['scale', 'the family all seven chords come from, so the mood'],
      ['lay', 'the notes close together or spread out wide'],
      ['new', 'makes up another order', 'new order'],
    ],
    show: 'chords2', rack: true,
    // the user's own rack (2026-12-31): its peak ("sounds like NIN riff or something"). It starts as their other code, the build-up. Only moved round, so that CHORDS stands on top
    code: 'HB1.jZJbboMwEEX3cr9HkQ2GJrOJLsDyBwULUChBYJJGiL1XvGmo1P55NJ7je2A6JGDdIU_ASNvcRbUEwa0VCCVYEr7AgvAEeyHhBu56QgXu0MRRYcHS63uaQW1V52nmFtJcHlFK_ImKs1udNAtpqo4g6U8guKhOrdtHWNjXvEzAIaGIBglCNR4kba8SGjm2Gm9q-ONAo8BiS1Taj7aIlkRTtU8kwx9ueFj3XhZPsKtbO6d59fN-8fN2fuJVb_lVB7tq0funlSHEYK0RZxLUobB3W4DFKfADpS7n3tDQ83Y9eRJSXdRbbwzhMQ5vmzNghpHdCgzTw9UGrNevZwifYG3WBbiCdRDQWZEw_Tc.ft5x',
    from: { 'chords1.kind': 0, 'chords1.lay': 1, 'chords2.kind': 0, 'chords2.play': 1 },
    tries: [
      { title: 'Strum on every beat', text: 'RHYTHM to QUARTERS. The same four chords, but the guitar stops waiting and starts to walk.', set: { 'chords2.play': 2 } },
      { title: 'Take the heart out', text: 'COLOUR to OPEN FIFTH. The note that makes a chord happy or sad is gone. What is left is bare and hard, a riff more than a chord. With QUARTERS under it this is the peak.', set: { 'chords2.kind': 6 }, needs: { 'chords2.play': 2 } },
      { title: 'Now make it rich', text: 'COLOUR to NINTH. Two notes more instead of one less. Softer, hazier, a little like late-night jazz.', set: { 'chords2.kind': 2 } },
      { title: 'Give it a limp', text: 'RHYTHM to CLAVE: five strums that refuse to sit evenly. Half the dances of Cuba stand on it.', set: { 'chords2.play': 7 } },
      { title: 'Pick, don\'t strum', text: 'RIGHT HAND on the guitar to ROLLING, and the chords plain and HELD. Now it takes each chord apart, string by string.', set: { 'guitar1.hand': 2, 'chords2.play': 0, 'chords2.kind': 0 } },
      { title: 'Let some light in', text: 'SCALE from PHRYGIAN to DORIAN, on both. Two of the four chords change, and the shadow lifts.', set: { 'chords1.scale': 3, 'chords2.scale': 3 } },
    ],
    more: [
      ['Write your own order', `<p>In the window every column is a place in the order, and every row is one of the seven chords. Click where you want one. An empty place lets the chord before it go on.</p>
        <p>Or simply press the big keys while it plays. A key counts until the order gets to its next place, so you can jump in and it finds its own way back. Switch LOOP off and only your fingers play.</p>
        <p>There are no wrong keys. All seven are built from the same few notes.</p>`],
      ['The guitar knows what to do with a chord', `<p>Most instruments simply play the notes they are sent. The ACOUSTIC GUITAR does more. When three different notes or more arrive together, it looks for the place on its neck where a hand could really hold that chord, over as many strings as it can. That's why it sounds like somebody strumming.</p>
        <p>Its RIGHT HAND can go on from there: strumming, rolling, picking with thumb and fingers. It works for as long as a chord is held, so give it one with RHYTHM on HELD.</p>
        <p>An OPEN FIFTH has only two different notes. That isn't enough for a full grip, so the guitar plays just those two strings, and the RIGHT HAND rests. Rock guitarists do the same on purpose. They call it a power chord.</p>`],
      ['Who plays what', `<p>One cable can go to several instruments, and each takes what suits it. A BASS or an UPRIGHT BASS plays only the lowest note, the one the chord is named after. An instrument with a single voice, like a flute, gets the top note. A piano or a guitar gets everything.</p>
        <p>Give an instrument an ARPEGGIATOR and it runs through the chord, one note after another.</p>`],
      ['Why there are two of them', `<p>So that guitar and bass can have a RHYTHM each. The bass plays once a bar and holds the floor, while the guitar is free to do what it wants.</p>
        <p>If you change the order on one, change it on the other as well. Otherwise the two of them argue.</p>`],
      ['What the colours do', `<p><b>PLAIN</b> is three notes, and clear. <b>SEVENTH</b>, <b>SIXTH</b> and <b>NINTH</b> add to it: warmer, dreamier, a little less sure of themselves.</p>
        <p><b>SUS 2</b> and <b>SUS 4</b> hang in the air and want to go somewhere. <b>OPEN FIFTH</b> is neither happy nor sad, only strong.</p>`],
      ['Why this one sounds so dark', `<p>The four chords are C, A#, Gm and Am. The last one is home. What makes it brood is the A#, which sits right above home, as close as two notes can get. That is the mark of the PHRYGIAN scale: flamenco and a good deal of metal are built on it.</p>
        <p>In DORIAN that chord turns into Bm, one small step further away, and Gm turns into a bright G.</p>`],
      ['The rest of the rack listens', `<p>A LOOM or an ANT FARM with its CHORDS switch on follows these chords by itself, and so does a SEQUENCER whose FIT isn't on ALONE. Put CHORDS in first, and whatever you add later will agree with it.</p>`],
    ],
    next: [['guitar', 'turns every chord into a real grip'], ['arp', 'takes them apart, note by note']],
  },
  ants: {
    words: [
      'Yes, really. There are ants in there, and they make music. You lay out crumbs on the sand. The ants walk from crumb to crumb, and every crumb they reach is a note: the further up it lies, the higher it sounds. You don\'t write a tune, you set the table.',
      'Like real ants they leave a scent, and the others follow it. So they start out in a muddle and find a tune together, all by themselves. They make no sound of their own. Here six ants and three crumbs play a whole band, one player after another. (The maker of this studio isn\'t supposed to have a favourite. It\'s this one.)',
    ],
    parts: [
      ['ants', 'how many there are'],
      ['round', 'how long a walk may take, there and back: the length of the tune'],
      ['trail', 'they hop from crumb to crumb', 'trail'],
      ['carry', 'they fetch crumbs and play all the way home', 'carry'],
      ['dig', 'they dig tunnels, and every chamber is a note', 'dig'],
      ['scent', 'how faithfully they follow each other', 'follow'],
      ['apart', 'how far apart the ants sing'],
      ['scatter', 'throws crumbs and stones anywhere', 'scatter'],
    ],
    show: 'ants1', rack: true,
    // the user's own rack (2026-12-31): "a small handful of ants driving a whole song". It starts with the BASS alone and is built up as they asked for: "then double bass, then acoustic to finish it off". Only moved round
    code: 'HB1.ZZLRjoMgEEX_5T5PNgKCyk_sBxgfaGtqU1cbxa3G-O8bQGvd-nK5wpzJXJhxgc5n3C7QGB7d7VpZBoLdLQgNNCOM0BFhgo45oYWeF8LDyUIrwDS236rd-rM0CpWwpruW9tjT1H0LneNkek-5DjdrOoZi7ROQWhG6dmguHmYeprO-hW2Hc-X_jQw6-uIyFSrOCJO3MU9ErARh5M7KLOZcSMLkLVNCCRUTRuFskrIo45wweas4V4JLwj32De4yiAqSBEmDZEFYtCpbla_qiHti26x2XX8mxtJD2OjD7GxnbDkFSnCfHP6PUxmH4TumKU9DbTZMcO8Ypg6Xj2dpv5t6grbdUL6eQkE4Q-c5zhUDzajL37L2mWZCyUguBbk9fthLVZZEaULoS3-vXywV7lsPC9C8FAXh6clvT8Y1cWe2GB3Y-T0SV-1Ke_eythELwg90XrwSuUPnUlIaU1Qsfw.iijl',
    from: { 'upright1.level': 0, 'guitar1.level': 0 },
    tries: [
      { title: 'Add a double bass', text: 'LEVEL of the UPRIGHT BASS comes up. It has been getting the same notes from the same ants all along. Now you hear wood and fingers on top of the machine.', set: { 'upright1.level': 0.7 } },
      { title: 'And a guitar to finish', text: 'LEVEL of the ACOUSTIC GUITAR as well. It can play several ants at once, and picks what they give it. That\'s the whole song, and it runs on three crumbs.', set: { 'guitar1.level': 0.7 }, needs: { 'upright1.level': 0.7 } },
      { title: 'Send all but one home', text: 'ANTS down to 1. Now you can hear what a single ant does: a small, bare tune with room in it. Press again and the others come back out.', set: { 'ants1.ants': 1 } },
      { title: 'Let them carry', text: 'CARRY. They walk out to a crumb without a sound, take a piece, and play one note at every step on the way home, always going down.', set: { 'ants1.mode': 1 }, aim: 'ants1.carry' },
      { title: 'Let them dig', text: 'DIG. Now you see the farm from the side. They tunnel from crumb to crumb and wander about in what they have dug.', set: { 'ants1.mode': 2 }, aim: 'ants1.dig' },
      { title: 'Throw crumbs everywhere', text: 'SCATTER. A dozen crumbs, other ants, another song, a new one each time you press the key itself. Press this again for the old one.', press: 'scatter', aim: 'ants1.scatter', set: {}, keeps: ['seed', ...Array.from({ length: 20 }, (_, i) => ['k', 'x', 'y'].map(k => k + (i + 1))).flat()].map(k => `ants1.${k}`) },
    ],
    more: [
      ['Play with your food', `<p>Take a crumb and drag it. Up, and its note goes up. Down, and it goes down. Click a bare place in the sand for one more crumb, and drag one out of the glass to be rid of it.</p>
        <p>It matters how far apart they lie, too. A long way takes longer to walk, so the rhythm changes along with the tune. Crumbs close together make quick notes, one far out makes the ant arrive late.</p>
        <p>Do it while they are walking. They notice, and look for a new way.</p>`],
      ['How they find a tune', `<p>Every ant that comes home leaves a scent on the way it took. The next one sniffs, and most likely goes there too, which makes the scent stronger. After a while they all walk the same round. Nobody has told them to. Real ants find the shortest way to your jam like this.</p>
        <p>FOLLOW says how much they trust the scent. FADING says how soon it is gone, and then they have to look again. RESTLESS sends one off on its own now and then, and that's what keeps a tune from getting stuck.</p>
        <p>Are you tired of their tune? Brush over a trail with the mouse, or press FORGET, and they start afresh.</p>`],
      ['Three crumbs, three instruments', `<p>One cable each, and all three get the same notes. What makes it a band is that every one of them does something else with them.</p>
        <p>The BASS makes them short and round. The UPRIGHT BASS plucks them and lets them ring. The guitar has its RIGHT HAND on ROLLING, so when several ants arrive at once it picks through their notes on its own.</p>
        <p>So before you write a second part, try the same part on a second instrument.</p>`],
      ['When it goes quiet', `<p>An ant only sets out if it can be home again in time. With ROUND on HALF A BAR, as here, that is a short trip. Lay all the crumbs far away from the nest, or make each step last longer, and nobody goes at all.</p>
        <p>Then turn ROUND up, or put a crumb closer to home.</p>`],
      ['Stones', `<p>The dish on the right holds crumbs and stones. Drag a stone into the sand and the ants have to walk round it, or can't get through at all. It's how you take away a turn you don't like without moving the crumbs.</p>`],
      ['Habits that help', `<p>Start with three or four crumbs. With twelve it is lovely chaos, but you can't tell any more who does what.</p>
        <p>Leave the CHORDS switch on and add a CHORDS module. The ants keep walking just as they did, but their notes bend to every chord, and it sounds as if they knew.</p>`],
    ],
    next: [['chords', 'tells them which notes are good right now'], ['sugar', 'hangs below and catches what they carry home']],
  },
  loom: {
    words: [
      'Long before there were computers, there was already a machine that ran on patterns. A loom lifts some of its threads, a new line of cloth goes through under them, and then it lifts others. Which threads go up, and in which order, is all that decides whether you get stripes or diamonds.',
      'Here every thread is a note: low ones on the left, high ones on the right. Every row of the cloth is a step in time, and what goes up is played. So you look at a pattern and hear it as well. It makes no sound of its own. It plays a HORSEHEAD FIDDLE, an old instrument of the Mongolian steppe, and later a TEXTURE too.',
    ],
    parts: [
      ['next', 'the next ready-made pattern', 'next weave'],
      ['new', 'a pattern nobody has seen yet', 'make one up'],
      ['threads', 'in which order the threads are hung up'],
      ['pedals', 'in which order the pedals are pressed'],
      ['rate', 'how long each row lasts'],
      ['width', 'how many threads: more of them reach higher'],
      ['turns', 'how often the pattern is turned round'],
      ['rows', 'plays whole rows, not one melody', 'rows'],
    ],
    show: 'loom1', rack: true,
    // the user's own rack (2026-12-31): the LOOM plays a HORSEHEAD FIDDLE and a TEXTURE. The TEXTURE comes in later and louder than it was sent: next to the fiddle it could hardly be heard (measured, 16 dB under it)
    code: 'HB1.ZY_RisMgFET_ZZ4viyaxDfdXgg_SSLPUrhKTbkvw3xcTkxb2RefCGTizoAd3C757MJz3dwnCVDIIP2BJeIIF4bW-HrxgMuPVZuw2zPOYO8ZFD-4Qw-jnSUInQljRYbSmj-CaEGxvXIkSrCQhVGApKkKowZVoCKEBS5URVZDTjpx3pF2RlKiYHxqH06d71XzKF7F3eVfe2tv1f7o87dvtE4yrMzFiH-k3ODjziuBzSppwAXcdLoMELUlTjhVogbMP68DiS7VKqLpKWhN-V_iYkVu58lbL5QxGcKcJ9-0re27gTilqGxI6_QE.o5om',
    from: { 'sprout1.on': 0, 'sprout1.level': 0.9 },
    tries: [
      { title: 'Add a second player', text: 'The TEXTURE has a cable to the same LOOM. Switched on, a glassy sparkle runs along with the fiddle, note for note.', set: { 'sprout1.on': 1 } },
      { title: 'Weave slowly', text: 'A ROW LASTS four times as long. The fiddle finally has time to draw its bow, and you can watch every row as it is played.', set: { 'loom1.rate': 2 } },
      { title: 'Ride across the steppe', text: 'BOWING on the fiddle to GALLOP. One long stroke, two short ones, on the same slow notes: that is how this fiddle plays horses.', set: { 'khuur1.bowing': 1 }, needs: { 'loom1.rate': 2 } },
      { title: 'Take another pattern', text: 'NEXT WEAVE: from BASKET to WAVES. Other shapes in the cloth, another tune. Press the key itself for the ones after that.', press: 'next', aim: 'loom1.next', set: {}, keeps: ['threads', 'pedals', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'].map(k => `loom1.${k}`) },
      { title: 'Use half the threads', text: 'WIDTH down to 8. The high notes are gone, and the tune turns round in a small, dark room.', set: { 'loom1.width': 8 } },
    ],
    more: [
      ['Weave something yourself', `<p>The small grid shows what each pedal lifts: a column for every pedal, and the lit squares are the threads that go up. Click squares on and off while it plays. The cloth changes from the next row on, and the tune with it.</p>
        <p>Below it are the eight pedals. Hold one down and the loom repeats that one row for as long as you stay on it. Let go, and it goes on weaving.</p>
        <p>You can also drag the mouse across the threads that hang down, and pluck them like a harp.</p>`],
      ['Take a note out', `<p>Every thread has a small weight at its end. Click it and that thread is pulled out: its note is gone, and there is a gap in the cloth. Click again and it is back.</p>
        <p>That is the quickest way to get rid of one note you don't like. Three or four gaps can turn a busy pattern into a real tune.</p>`],
      ['PATTERN and ROWS', `<p><b>PATTERN</b> follows the shapes with one melody, always going to the nearest thread. On an instrument that can play several notes at once it adds a lower second voice.</p>
        <p><b>ROWS</b> plucks everything that goes up, as small chords. A fiddle has only one voice, so it takes one note from each. Plug in a PIANO or an ACOUSTIC GUITAR and you hear all of them.</p>`],
      ['It never plays anything by chance', `<p>There are no dice in here. The same settings always weave the same cloth, on any day and any computer.</p>
        <p>It still doesn't get dull so soon, because of CHANGES. Every few bars the pattern is run backwards, then turned over, then both, then it is back as it was. You recognise it, but you can't quite sing along.</p>`],
      ['The horsehead fiddle', `<p>Two strings of horsehair, a bow of horsehair, and a carved horse's head at the top. The herders of Mongolia call it <b>morin khuur</b>. A lot of its music is about horses, and quite a bit of it sounds like them.</p>
        <p>It holds each note for as long as the thread stays up, so in the cloth you can see how long the bow is.</p>`],
      ['Habits that help', `<p>It fits whatever it plays: it takes the SCALE from the first instrument it is plugged into. Change that one and the same cloth has another mood.</p>
        <p>With a CHORDS module in the rack and the CHORDS switch on, the threads are tuned again for each chord.</p>`],
    ],
    next: [['sitar', 'is another old instrument that loves it'], ['chords', 'takes the whole cloth through a song']],
  },
  bass: {
    words: [
      'Take the bass out of a song and it floats away. It is the part you feel in your stomach more than you hear it, and everything else stands on it.',
      'This one is made of two layers. Underneath is the <b>sub</b>: a clean, deep tone that nothing touches. On top is the <b>body</b>, the part with a character: round, hollow, growling, squealing. The body is what you recognise on small speakers, the sub is what shakes the big ones.',
      'Here are two of them, playing the same notes from the same SEQUENCER. One growls and has an echo, the other is smooth and sits an octave above. Together they sound like one large machine from a science fiction film.',
    ],
    parts: [
      ['sound', 'what the body is made of'],
      ['tone', 'darker or brighter'],
      ['squelch', 'how far every note opens its mouth, and how much it rings'],
      ['drive', 'dirt, on the body only'],
      ['sub', 'the clean, deep layer underneath'],
      ['length', 'short, dry notes or long ones'],
      ['slide', 'how long it takes to glide from one note to the next'],
      ['oct', 'higher or lower by whole octaves', 'octave'],
    ],
    show: 'bass1', rack: true,
    // the user's own rack (2026-12-31): two of them on one SEQUENCER, one with an LFO and a DELAY. Only the modules stand elsewhere, and the second one waits
    code: 'HB1.bVLbbqwwDPyXeXZXuUFCfgXxQCFtV02h27C9CPHvVULSQ_dUkTLYju3xmBUjbLviPMLivg-Bg7DkbxAmWE74hGWEr3TPsOtGeIVdEebrNMJKwjJPDpadFEuHEC5X54en6JMNa1jDt41yn-AupU1wl_-7iNwGS__26JYDs96HGbZNtkBXeLz1i4MVhCBSjSB3ULCRSrVb9Q56d5odmt3JWUaeUexhnitxlbHK_hpW_ZvIP8xlIv8wHycSNyP58_Qcygj8VGSibCcdabp6n66bCdmJyYo1pjqIuUtxuzRxkJPfbK3sqmaaaVYTwvU-2tpww40geDc9Lml1Wte61oYQ_HlMSVJIJpkg9MPgpiW6Gq200hVhHhbYuwO30fn-qwiTjF_S1H_9Uy_nz9RZyXi2rSMMsG2L4YmDVnj37nx8YZQUlTRbRzEmf8W01pzXW9cRPlLyD5NYJWYU2WJmsWM8P4yZcU0d4WWHzPEZtq0qMopYt30D.h9r4',
    from: { 'bass2.level': 0 },
    tries: [
      { title: 'Lay a smooth one over it', text: 'LEVEL of the second BASS comes up. Same notes, an octave higher, with long, soft sliding notes. Now it is one big sound with a rough side and a smooth side.', set: { 'bass2.level': 0.7 } },
      { title: 'Make it squeal', text: 'SOUND of the first one to ACID: a thin, sharp body that whistles when it opens. A whole kind of dance music was built on that noise.', set: { 'bass1.sound': 2 } },
      { title: 'Stop the echo', text: 'AMOUNT on the DELAY down to nothing. The notes are the same, but the room between them is gone, and with it the little gallop.', set: { 'delay1.mix': 0 } },
      { title: 'Pull the floor out', text: 'SUB down on both. You still hear every note, but nothing carries it any more. Press again and feel it come back.', set: { 'bass1.sub': 0, 'bass2.sub': 0 } },
      { title: 'Keep it short', text: 'LENGTH of the second one far down. It stops singing and starts to tap, and the growl gets more room.', set: { 'bass2.length': 0.1 }, needs: { 'bass2.level': 0.7 } },
      { title: 'Put both in the same place', text: 'OCTAVE of the second one to -2, where the first one is already. It gets heavier, but also muddier: the two stand on each other\'s feet.', set: { 'bass2.oct': -2 }, needs: { 'bass2.level': 0.7 } },
    ],
    more: [
      ['Why two?', `<p>A bass that is deep, growls, echoes and slides all at once soon turns to mud. So you share out the work. One is there for the weight and stays simple. The other is there for the character and may do whatever it likes.</p>
        <p>Three things keep them out of each other's way here: they are an octave apart, they have different sounds, and only one of them has the echo.</p>
        <p>To do it yourself, pull a second cable from the NOTES of the SEQUENCER to the second BASS. One cable each, as many as you like.</p>`],
      ['What the LFO does here', `<p>Listen to the growling one for half a minute. It slowly gets sharper and then duller again. Nobody is turning that: the LFO has a cable to its SQUELCH and another to its TONE, and one round takes it almost thirty seconds.</p>
        <p>It's a good trick for a line that never changes its notes. The ear notices that something moves, and doesn't get tired.</p>`],
      ['The six sounds', `<p><b>SUB</b> is deep and round, <b>RUBBER</b> hollow, <b>ACID</b> squeals, <b>GROWL</b> chews on its notes, <b>STRING</b> is plucked, and <b>REED</b> is like a big wooden pipe.</p>
        <p>Turn SQUELCH while you try them. It is the knob that makes them most different from each other.</p>`],
      ['Notes that bite', `<p>In the SEQUENCER, a right click on a note makes it a hard one. The BASS answers with its ACCENT: a hard note is louder, brighter and shorter.</p>
        <p>Three or four of them in a bar are enough to turn a row of equal notes into a groove.</p>`],
      ['The velvet', `<p>The purple strip is there to be stroked. Drag along it and the bass follows your finger, sliding all the way. Further up on the strip it bites harder.</p>`],
      ['Habits that help', `<p>Many small speakers can't play the sub at all. If the bass disappears on a laptop, don't turn it up. Give the body more to do, with DRIVE or TONE.</p>
        <p>If there are DRUMS with a big kick, try a little less SUB. Two deep things at once fight, and the kick usually needs to win.</p>`],
    ],
    next: [['seq', 'gives it a line to repeat'], ['drums', 'locks in with it']],
  },
  melody: {
    words: [
      'The lead is the voice at the front: the singer, the solo guitar, the tune you hum afterwards. It plays one note at a time, just as you can only sing one.',
      'That sounds like a limit, but it is what makes it a voice. When a new note comes, the old one makes way for it, and with GLIDE it even slides there.',
      'You may know the floor of this rack: it is the one from the BASS page, turned down a little. Two LEADS stand on top. One just calls, a plain beep, once a bar, like a warning light you can hear. The other one rolls around it with a tune of its own.',
    ],
    parts: [
      ['patch', 'which instrument it is', 'sound'],
      ['colour', 'changes its character: something else for each sound'],
      ['glide', 'how long it slides from note to note'],
      ['attack', 'how slowly each note fades in'],
      ['release', 'how long a note rings when it is over'],
      ['oct', 'higher or lower by whole octaves', 'octave'],
      ['scale', 'which notes it can play'],
    ],
    show: 'melody2', rack: true, top: 33,
    // the user's own rack (2026-12-31): the one of BASS with two leads on top. The basses are turned down and the leads up: as sent the leads were 14 dB under them (measured)
    code: 'HB1.bVTZjuowDP0XP_tWWZs0v4J46LSZAU1ooQmzCPHvV1kKbRlFwrET7OPjk96gB7O7wbEHA2-t9xQQQtkDwgCGIvyAIQi_YIRCGMHc7ghnMDfw43XowXCEMA4WDKkESQvBX67WdYcY4w1pSEPvdyyFvL3Mdby9vJapSxkI7fRhwwJa6_wIZpd8BvsZx9QGC4YheJZyeJ6NABOhyOzV2agc1Nk0OUhJsbRYlo9pyURFsbLEazDi2ZF7H-eO3Pu47IhtWnLH4dPPLdBqpgmLn3jE4epc-tl0SCrCJWm0XJCZqdhOjS3olJupzbOqiSKK1Aj--hZ9pammmiE4O3yENDqlalUrjeDdsU9_4owTThhC23V2CDHUKKGEkghjF8D8W2DrrWt_Z2KS8wc1nK_hnY4_qbTgcT2Tnawb-0e27L1qh62zrUTHtqJbsjTDeIpuLriZwZMfjfBR5qIlwvsxJCyeZo3wSEYWXLJNsVFjecPmjVjz5u2Fb7HyBVZKtli7Qzt0douVPQEywphiUQlTb6d0lPCKFd46w5UZLS9gZcHKC1RZHsDLcNgfw1lyTNaTPrchfiEkQje68TpFnJTXcT3EhNCG0HafSfxEMa5Z3SBM1tnWWzC04nXNKMJ3-2VXkGZKMqTsreTHlpi2Y2cPKse-92AW0-nG0_mRdjyd_9A03XQaDpP1h9H1YP4xVWmlVWyiDccRjKhITZokpmMkrErPcPOK2OsrYss2qF5XnOzZtsGnb7KQceH8smrNNNP8ft8jdGB2O-gOFPAGzn5Zl9QsOJNc3_cYzxjgrWz56ppSitK6HIl0a4_wnVI-nn7MHW_M36mYZPbjebkYQ88XHovGyKP1mP95JUXSFFLtMo9yOWKIX9g9wimbwssnmJ2UqAWS_f0_.sxk0',
    from: { 'bass1.level': 0.55, 'bass2.level': 0.55, 'melody1.level': 0.9, 'melody2.level': 0 },
    tries: [
      { title: 'Let the second one in', text: 'LEVEL of the upper LEAD comes up. It has a SEQUENCER of its own, and runs rings round the beep.', set: { 'melody2.level': 0.9 } },
      { title: 'Take the juice away', text: 'RELEASE down, and no more echo from the DELAY. This is the bare tune: small, dry dots. All the rest was what comes after each note.', set: { 'melody2.release': 0.05, 'delay2.mix': 0 }, needs: { 'melody2.level': 0.9 } },
      { title: 'Hand it to a thumb piano', text: 'SOUND to KALIMBA. The very same notes, but now they are little metal tongues, and the machine turns friendly.', set: { 'melody2.patch': 7 }, needs: { 'melody2.level': 0.9 } },
      { title: 'Make it slide', text: 'SOUND to THEREMIN and GLIDE up. It never quite lands on a note before it has to leave again. Very old science fiction.', set: { 'melody2.patch': 1, 'melody2.glide': 0.3 }, needs: { 'melody2.level': 0.9 } },
      { title: 'Leave half of it out', text: 'The CHANCE between the SEQUENCER and the LEAD plays only every second note, and never the same ones. A tune needs air, and now it has some.', set: { 'chance1.odds': 0.5 }, needs: { 'melody2.level': 0.9 } },
      { title: 'Give the beep a mouth', text: 'SOUND of the lower LEAD to VOX. The warning light starts to sing.', set: { 'melody1.patch': 4 } },
    ],
    more: [
      ['A caller and a runner', `<p>Two tunes at once work best when they are not alike. Here one plays a single note in each bar and hardly moves. The other has short notes, and lots of them.</p>
        <p>The ear can hold on to the slow one while the fast one does its tricks. Two fast ones would only be a crowd.</p>
        <p>There is some help, too. On both SEQUENCERS the FIT knob is up: one keeps <b>IN HARMONY</b> with the bass line, and the other <b>ANSWERS</b> it, so it mostly speaks when the bass pauses.</p>`],
      ['What stands between it and the speakers', `<p>The upper LEAD takes the long way round. Its notes come through a <b>CHANCE</b>, which can leave some of them out. Its sound goes into a <b>COMPRESSOR</b>, which turns down whatever is too loud and so brings the quiet ends of the notes forward. And then the <b>DELAY</b> repeats all of it.</p>
        <p>None of them is loud about it. Together they turn a thin tone into something you want to follow.</p>`],
      ['COLOUR', `<p>This knob means something else for every SOUND. It can open a mouth, tighten a string or let more breath through. So whenever you pick a new SOUND, turn COLOUR from one end to the other before you decide you don't like it.</p>`],
      ['Play it yourself', `<p>Click a LEAD and play on the row from A to L on your computer's keyboard. All those keys fit the SCALE, so nothing you press will be wrong. You can also drag along the strip on its panel.</p>
        <p>With HOLD on, the last note stays when you let go.</p>`],
      ['Habits that help', `<p>If a lead gets lost in the mix, don't reach for LEVEL first. Try another OCTAVE. Often something else is simply standing in the same place.</p>
        <p>And let it be silent sometimes. The nicest moment of a lead is when it comes back.</p>`],
    ],
    next: [['bass', 'gives it a floor to stand on'], ['phrase', 'teaches it to breathe like a singer']],
  },
  poly: {
    words: [
      '"Poly" is Greek for "many". A LEAD can play one note at a time. A POLY SYNTH plays as many as you press, and lets each of them ring as long as it wants to.',
      'That is what you need for chords, and for wide, soft sounds that fill the space behind everything else. Musicians call those <b>pads</b>.',
      'This rack is as simple as it gets: a SEQUENCER climbs up a scale, one step after another, and the POLY SYNTH plays along. The trick is the CHORD knob. It turns every single note into several.',
    ],
    parts: [
      ['chord', 'what one note turns into'],
      ['sound', 'which instrument it is'],
      ['tone', 'darker or brighter', 'brightness'],
      ['pluck', 'each note starts bright and closes down'],
      ['detune', 'two tunings a hair apart: wider and richer', 'thickness'],
      ['attack', 'how slowly each note fades in'],
      ['sustain', 'how loud a note stays while it is held'],
      ['release', 'how long it rings after that'],
    ],
    show: 'poly1', rack: true,
    // the user's own racks (2026-12-31): a SEQUENCER and a POLY SYNTH; the settings of their second code are the fourth try
    code: 'HB1.ZZA7DsIwDEDv8mYPTdsU8FWiDIhWgPiTSlBVuTtKE1hY_Cxbz5Y906Nu5tij3G_nySCMJUe4okZ4o5UwLfGGzlG4J0QpZhgeXzEMj3_PNFlk3D73w_jbVQbx3I4DWguhXpTQLH5oM2zudRlrtBHCBm2FYKpCg9rEurBBu8S20KKrxA5dxeiFHeocu4NB5ui98FoK3y-kRqoG1HnhklHOP6HOWlm3Uvn4AQ.pb3b',
    tries: [
      { title: 'Two notes for one', text: 'CHORD to FIFTH. Every note now brings a second one along, a little higher. Suddenly it sounds old and wide, like a stone hall.', set: { 'poly1.chord': 2 } },
      { title: 'A whole chord for one', text: 'CHORD to SCALE CHORD: three notes, always ones that belong to the scale. Some come out sad and some bright, and the plain ladder has become a journey.', set: { 'poly1.chord': 3 } },
      { title: 'And one more', text: 'SCALE CHORD + adds a fourth note on top. Richer and a little undecided, as if it had more to say.', set: { 'poly1.chord': 4 } },
      { title: 'The same notes, another instrument', text: 'Now nearly everything but the notes: SOUND to STRINGS, more PLUCK, no THICKNESS, longer DECAY. Watch how many knobs move. Not one of them changes the tune.', set: { 'poly1.sound': 1, 'poly1.tone': 0.60152, 'poly1.pluck': 1, 'poly1.detune': 0, 'poly1.attack': 0.16812, 'poly1.decay': 3.2848, 'poly1.sustain': 0.36191, 'poly1.release': 1.2156, 'poly1.level': 0.77 }, needs: { 'poly1.chord': 3 } },
      { title: 'Little hammers', text: 'SUSTAIN to nothing and a short DECAY. Each note is struck and gone at once, and you can count them.', set: { 'poly1.sustain': 0, 'poly1.decay': 0.3, 'poly1.pluck': 1 } },
      { title: 'Let it breathe', text: 'STEP SIZE on the SEQUENCER to 1/4, a slow ATTACK and a long RELEASE. The same ladder turns into clouds that drift into each other.', set: { 'seq1.rate': 0, 'poly1.attack': 0.6, 'poly1.release': 3, 'poly1.level': 0.77 }, needs: { 'poly1.chord': 3 } },
    ],
    more: [
      ['Why the chords change their mood', `<p>With <b>SCALE CHORD</b> you always get the note itself, then every second note of the scale above it. The scale isn't evenly spaced, so on some steps the chord comes out dark and on others bright. You climb up a plain ladder, and the feeling changes on every rung.</p>
        <p><b>MAJOR</b> and <b>MINOR</b>, further round on the same knob, are different: they build exactly the same chord on every note, whether it fits or not. It's stranger, and good for something cold and electronic.</p>
        <p>A <b>FIFTH</b> has nothing in it that says happy or sad. That's why it sounds so open.</p>`],
      ['The life of a note', `<p>Four knobs tell the story of every note. <b>ATTACK</b>: how long it takes to arrive. <b>DECAY</b>: how long it then takes to settle. <b>SUSTAIN</b>: how loud it is while it is held. <b>RELEASE</b>: how long it takes to disappear.</p>
        <p>With a short ATTACK and no SUSTAIN you get a struck thing, like a piano or a bell. With a long ATTACK and a long RELEASE you get something that swells, like a choir or the sea.</p>
        <p>You will meet these four on nearly every synth in the world, so it's worth playing with them once.</p>`],
      ['The six sounds', `<p><b>WARM PAD</b> is soft and wide, <b>STRINGS</b> is brighter and finer, <b>HOLLOW</b> has a wooden middle, <b>ORGAN</b> stands there evenly, <b>ELECTRIC PIANO</b> has a bit of a bell in it, and <b>GLASS</b> is clear and cold.</p>`],
      ['Play it yourself', `<p>Switch the SEQUENCER off and click the POLY SYNTH. Then use the row from A to L on your keyboard, or its own keys. With CHORD up, one finger is enough for a whole chord.</p>
        <p>With HOLD on, the notes stay after you let go.</p>`],
      ['Habits that help', `<p>Chords take up a lot of room. When a tune should be in front, turn BRIGHTNESS of the pad down a little and it steps back by itself.</p>
        <p>Deep chords turn to mud quickly. If it rumbles, go up an OCTAVE and leave the bottom to a BASS.</p>`],
    ],
    next: [['chords', 'gives it a real song to play'], ['nebula', 'makes its clouds larger still']],
  },
  arp: {
    words: [
      'Press three keys on a piano together and you have a chord. Play them one after another, over and over, and you have an <b>arpeggio</b>. The word comes from the Italian for "harp", because that is how a harp plays chords.',
      'This module does it for you. You hold a key, and it runs up and down the notes in time with the rack. It makes no sound of its own: here it plays a PIANO.',
      'It only plays while a key is held. Normally that is your job, or that of a module plugged into it, so on this page the machine holds one for you. Press another and it takes yours instead.',
    ],
    parts: [
      ['rate', 'how fast the notes follow each other', 'speed'],
      ['order', 'which way it runs through them'],
      ['chord', 'the notes it adds to the key you hold'],
      ['octaves', 'how far up it climbs before it starts again'],
      ['gate', 'short notes or long ones', 'note length'],
      ['chance', 'lower leaves out a note now and then'],
      ['hold', 'goes on when you let go', 'hold'],
    ],
    show: 'arp1', rack: true,
    // the user's own rack (2026-12-31): two of them on one PIANO, one up, one down. The second one waits, and the PIANO is louder than it was sent (it was 10 dB under the other pages).
    // They held the keys by hand: `keys` does that here, with HOLD on for both
    code: 'HB1.ZZDdboQgEIXf5VxPNuJKV3mJPoDxggpZN6Vi0P0xhndvQF1tDQmZOTDzzZkJCqKccFMQkK5jIAxzCEILwQgviIQwxttCTBiku-rwq7NmZPCELshODhoiI9SNdSpG1yglJ34uzkVGaKxREMx7WpDdTba2X6lzdgSnC3kldVpJEx9N6MIIRj90UE4ZT8PZCNJ16X9T6a43O7paZvrrixOsU9pFnK0H-dD9zuPOU6u_7kaunubs6Ol8WbhPPXy2ZoQY3F0vTO8rQg1RlqgbBpo2gx95lvKwy163Kghplhd5UfiqIjxjybbUUBz0HqJ8z1URfiDK6r3Tb4iSc7pwSir_Cw.ujxh',
    keys: { arp1: 0, arp2: 0 },
    from: { 'arp2.on': 0, 'arp2.hold': 1, 'pianos1.level': 0.75 },
    tries: [
      { title: 'Send a second one down', text: 'The other ARPEGGIATOR is switched on. It holds the same key, but it is faster and runs from the top to the bottom. One climbs, one falls, and they keep meeting.', set: { 'arp2.on': 1 } },
      { title: 'Take another key', text: 'The machine lets go of its key and holds one further up, for both of them. That is all it takes to get to the next chord. Do it yourself with the keys from A to L.', keys: { arp1: 3, arp2: 3 }, aim: 'arp1.hold' },
      { title: 'Only the key you hold', text: 'CHORD to ONE NOTE on both. This is what is left when they add nothing: a single note, climbing in octaves. All the rest came out of that one knob.', set: { 'arp1.chord': 0, 'arp2.chord': 0 } },
      { title: 'As fast as it goes', text: 'SPEED to 1/32. You stop hearing notes and start hearing a shimmer, the way a harp player sweeps across the strings.', set: { 'arp1.rate': 3 } },
      { title: 'Leave holes', text: 'CHANCE to half on both. Notes are missing at random, and it sounds less like a machine and more like rain.', set: { 'arp1.chance': 0.5, 'arp2.chance': 0.5 } },
      { title: 'Foot on the pedal', text: 'PEDAL of the PIANO to DOWN. No note stops any more, they all ring into each other, and the run becomes a cloud.', set: { 'pianos1.pedal': 2 } },
    ],
    more: [
      ['Holding the keys yourself', `<p>Click the ARPEGGIATOR, then press a key from A to L on your computer's keyboard. A MIDI keyboard works too. Hold several and it runs through all of them.</p>
        <p>With <b>HOLD</b> on, as here, it goes on when you let go, until you press something else. That leaves your hands free for the knobs.</p>
        <p>If there are two and both are on, the keys go to the one you clicked last. So you can hold one chord on the first and another on the second.</p>`],
      ['Let something else hold them', `<p>The socket at its top left, <b>NOTES</b>, is for that. Whatever you plug in there presses the keys for you, and you don't have to hold anything.</p>
        <p>Try a <b>CHORDS</b> module first. It goes from one chord to the next, and the ARPEGGIATOR takes each one apart. That is a whole song on its own. Pull a second cable from CHORDS to the other ARPEGGIATOR, and both change chord together.</p>
        <p>A <b>SEQUENCER</b> works too, best with long, slow steps: each step is a key held down, and the ARPEGGIATOR runs up from it. If the steps are as quick as the ARPEGGIATOR itself, it never gets past the first note.</p>
        <p>With the ARPEGGIATOR switched off, the notes go straight through it to the instrument.</p>`],
      ['Two that go together', `<p>They play the same notes here and still don't get in each other's way, because everything else is different. One goes up and one goes down. One reaches over two octaves, the other over four. And one is twice as fast as the other.</p>
        <p>So they only land on the same note now and then, and those are the moments that sparkle.</p>`],
      ['Triplets', `<p>Both SPEEDS here are <b>TRIPLETS</b>. Usually a beat is cut into two or four. A triplet cuts it into three, and that gives it a roll, like a wheel or a waltz.</p>
        <p>Try 1/8 or 1/16 without the triplet, and the same notes start to march.</p>`],
      ['Habits that help', `<p>An arpeggio is busy by nature. Let it be the busy one, and give the others long notes.</p>
        <p>If it gets on your nerves, it is mostly too loud or too even. Turn it down behind a REVERB, or lower CHANCE a little.</p>`],
    ],
    next: [['chords', 'can hold the keys for it'], ['poly', 'sounds lovely when it is taken apart']],
  },
  phrase: {
    words: [
      'Say a sentence out loud. Some words run together, one of them gets the weight, and at the end you stop for a moment to breathe. Nobody says every word equally loud and equally far apart. Only machines do.',
      'Music works the same way. A <b>phrase</b> is a sentence made of notes, and <b>phrasing</b> is how somebody says it. It is most of what you hear when you think "that\'s a real person playing".',
      'A SEQUENCER doesn\'t know about sentences: it plays one step after another. This module sits between the SEQUENCER and the PIANO, reads the tune a little ahead, and plays it the way a musician might. The tune stays the same, and the player changes.',
    ],
    parts: [
      ['join', 'how far a note is held towards the next', 'joined'],
      ['breath', 'the pause before the next phrase'],
      ['shape', 'how much it swells and fades'],
      ['push', 'how far notes stray from the beat', 'push + pull'],
      ['leave', 'how often a weak note is dropped', 'leave out'],
      ['orn', 'little turns and touches', 'ornament'],
      ['group', 'how long a phrase is', 'phrases'],
      ['keep', 'plays the last bars again, exactly like that'],
    ],
    show: 'phrase1', rack: true,
    // the user's own rack (2026-12-31): "the same tune, but with some added human touch". Sent switched off, as it starts here; only the PIANO is a little louder.
    // On, it is 9 dB louder: a PIANO plays notes that come without a loudness at half strength, PHRASING gives each one its own
    code: 'HB1.ZZDrboMwDIXf5fz2KhIuzfwqiB8ZRIWVEZbQbhPi3adcqlVakHIS27E_zo4B3O6YBjC8-RQgbOkIwgIWhG9wQfiJuwXv2LS7mFC1jk57I3AQ1pBwejNgSbjEgyB4AX4JWmatYhtfp6xK8pqTooivvRDgJqhM1aIGV0EbcHkclHnXSS_Wy4ycbolaPlGLMmE_IK_TMsSxqxn0HKvm0K44SVWoQhEWO3kTAo2UZ3luCM7aj4TS69kkJ_otzpnN3YQup0qdw_eEl93JePH2bKpMfPKfq_m3HsB2iQPf7ZSevjmjtzECl2GkIqw3P8bcbPQ9OW_dEqnSIlycva1gcRwdoQe3LfpRgPaj6whfMfBnaEiFuAe3HeEjSbbxCm7rmlRFRXf8Ag.bi0e',
    from: { 'pianos2.level': 0.58 },
    tries: [
      { title: 'Let somebody play it', text: 'The footswitch. A moment ago it was a music box. Now it stumbles, hurries, leans into some notes and swallows others, and it gets louder, because the PIANO is really being played. The tune in the SEQUENCER hasn\'t changed at all.', set: { 'phrase1.on': 1 } },
      { title: 'Keep the one you like', text: 'It plays each bar a little differently. When you hear a way of playing that you love, turn up KEEP. Here it goes to 2 BARS, and the two bars you have just heard go round, exactly as they were.', set: { 'phrase1.keep': 2 }, needs: { 'phrase1.on': 1 } },
      { title: 'Show off', text: 'ORNAMENT all the way up. Quick turns and little touches of the note beside it, wherever there is room. This is the jazz pianist who has seen somebody they like in the front row.', set: { 'phrase1.orn': 1 }, needs: { 'phrase1.on': 1 } },
      { title: 'Play every note', text: 'LEAVE OUT to nothing. All the notes are back, and the tune gets denser and more nervous. You can hear how much of the ease came from what wasn\'t played.', set: { 'phrase1.leave': 0 }, needs: { 'phrase1.on': 1 } },
      { title: 'Take a deep breath', text: 'BREATH all the way up. Every phrase ends early, and there is a small silence before the next one. The tune falls into short remarks, like somebody thinking while they talk.', set: { 'phrase1.breath': 1 }, needs: { 'phrase1.on': 1 } },
      { title: 'Longer sentences', text: 'PHRASES from HALF A BAR to 2 BARS. Now it takes four times as long to get to the point, and it drifts much further from the beat on the way there.', set: { 'phrase1.group': 3 }, needs: { 'phrase1.on': 1 } },
    ],
    more: [
      ['A trick for the best moment', `<p>Leave it switched off for most of a song. The tune is neat, and everybody gets used to it. Then, when the song is at its fullest, press the footswitch for a bar or three.</p>
        <p>It sounds as if the pianist had thrown the notes away and begun to improvise. Press it again, and the neat tune is back as if nothing had happened.</p>`],
      ['How KEEP works', `<p>All the way down it says <b>ALWAYS NEW</b>: every bar is played afresh. Listen until something makes you smile, then turn it up, right then or in the bar after. <b>1 BAR</b> keeps the bar you have just heard, <b>2 BARS</b> the last two, and so on up to eight.</p>
        <p>In the window a brass line shows where the kept part begins again. If you want a longer or a shorter piece, just turn on: it ends in the same place.</p>
        <p>What you have kept is saved with your rack and travels in a save code. Turn KEEP back down, and it starts to make things up again.</p>
        <p>It keeps the way of playing, not the tune. Change the notes in the SEQUENCER, and the new ones are played in the same manner.</p>`],
      ['Reading the window', `<p>The tune moves by from right to left, and the thin line on the left is now. Every little stripe is a note, long or short, and thick when it is loud. An empty ring is a note that will be left out.</p>
        <p>The arcs are the phrases. Musicians draw the same arcs over their sheet music, to remind themselves to say all of it in one breath.</p>`],
      ['PUSH + PULL is not bad timing', `<p>If you simply move notes about at random, it sounds like somebody who can't play. A good player is late on purpose: they take their time in the middle of a phrase and are back on the beat when it ends.</p>
        <p>That is what this knob does. Here it is turned up all the way, and that is a lot. For something gentler start below the middle.</p>`],
      ['Where it goes', `<p>Always between somebody who plays and somebody who sounds: NOTES in from a SEQUENCER, NOTES out to the instrument. Add it from the list and it finds its place in the cable by itself.</p>
        <p>It has to know what comes next, so it is at its best with a SEQUENCER or anything else that goes round. Nobody can know what your fingers will do, so what you play by hand goes through as it is.</p>
        <p>On instruments you blow or bow, turn up <b>JOINED</b>. A BANSURI then slides from one note into the next, as a real one does. On this PIANO it makes no difference, because the SEQUENCER already holds every note until the next.</p>`],
      ['Habits that help', `<p>Give it to the one who carries the tune, and leave the drums and the bass on the beat. The freedom only shows if somebody else keeps time.</p>
        <p>Slow, sparse tunes need little of it. The busier the tune, the more LEAVE OUT will do for you.</p>`],
    ],
    next: [['chance', 'throws dice for every note instead'], ['sitar', 'a tune that wants to be bent']],
  },
  env: {
    words: [
      'Think of a door on a spring. Somebody gives it a push, it swings open, and then it falls shut by itself. An <b>envelope</b> does that to a knob: something happens, the knob goes up, and then it comes back down.',
      'It looks like an LFO, and you plug it in the same way: a cable from an OUT to a knob. The difference is who decides. An LFO goes round and round by itself, whatever you play. An envelope lies still and waits until something <b>sets it off</b>: a note, a drum, or the beat.',
      'It makes no sound of its own. Here three DRONES are turned down to nothing, and their LEVEL knobs hang on the first ENVELOPE. It listens to the kick of the DRUMS. So a drum opens the door, and the drones come through it.',
    ],
    parts: [
      ['trigger', 'what sets it off: a note, a drum or the beat', 'triggered by'],
      ['attack', 'how long the way up takes'],
      ['decay', 'how long the way down takes'],
      ['sustain', 'where it waits while a note is held'],
      ['release', 'how long it takes to fall after the note is let go'],
      ['amt1', 'how far it turns the knob on OUT 1, and which way'],
      ['on', 'switched off, the knobs stay where you set them', 'on'],
    ],
    show: 'env1', rack: true, top: 45,
    // the user's own rack (2026-12-31): a kick that opens three drones, and the hi-hat reshaping the drums; the drones a little louder than sent. Added for the page: a tune through a FILTER with an ENVELOPE of its own, because only held notes show SUSTAIN and RELEASE
    code: 'HB1.jZTNkpswDMffRWeX8Qfmw8d9hR4zHFjiBCYEWDDZbjO8e0c2DibpTjs5xLJs6ae_hO9wBHW4Q3MEBe9tMzAgYNY1EOhAMQK_QPGYwBconhDoQd2h_-x-1uWgQZlx1gR6d7L-DUpKAq2-6RYUjVICn-VNg-ILgQFvepd30GUhAQB_AeAWQND_Bsh4FCIgj0vFnhn2qcVLahHWHst_p2aMRnGQO5Zbmd_mrvrre9NpL_1q7tRPLQETjmANtUXQ3c3f1t0tvOlUoyt523SXCdTBlRs5FOJ031nMW93ctoVHN2NzPuvRxi6NKasL1kipSJOYxRmBo65KbFLECUzzZMqmwxMioTRhnEB5NczdvhruFwKPZKlIRZpuJR3H-Tr5oqzxWpbId3rApTG2ZysGtj7OqWAEhrmraouCDakbNBiBqStHbaPVpXEyDbqzi0tTXd5AMcql9b6BSnO-k5w_S-4mlcm_a-4qihwc8aYjszp_I7YIxeaSSpFuNbKIyoym0mtLozTBn_Aa00jmNKc526GLZ3QRyOrHbEMf5tOJRdVs-tMpYN0DhxMhgybEu1lAdUbd6nLSth8beLYR2nwrIq7D1q_yPn0LsMIpllFMMIFKkGEw9e5bm_SHDzzpj9eRerwvphzPGo9dddsfvxj4RL2bj3NpbAEZgSm2-k0S1A8cqgQU1pyuZmYHY2LcnWLxakt8kB5gPo1jc9YrnpT7qofS4CiHz12-LAWBCtThAFXNgNyXguCSA3m8Psilu6OdqNUtAjdGKQoCny7K9j7hMTzun8uHy2_ycJPA-8PB9o7KOh4fOYLixqaCGwHc88OAFSAUTmRB4Or-VjUuoA5SkiwmtFj-AA.17rz',
    from: { 'env1.on': 0, 'env2.on': 0, 'env3.on': 0 },
    tries: [
      { title: 'Let the kick open the door', text: 'Switch the first one on. Three DRONES that were silent swell up with every kick and sink away again, as if the drum stood in a huge hall.', set: { 'env1.on': 1 } },
      { title: 'Let the door fall shut slowly', text: 'DECAY from two seconds to four. The next kick comes before the drones are gone, so they pile up into one long, dark breath.', set: { 'env1.decay': 4 }, needs: { 'env1.on': 1 } },
      { title: 'Let one drum bend another', text: 'The second ENVELOPE listens to the hi-hat and turns two knobs on the DRUMS themselves, LENGTH and PUNCH. Whatever is hit just after a hi-hat rings longer and lands harder.', set: { 'env2.on': 1 } },
      { title: 'Now a tune, with its mouth shut', text: 'Switch the SEQUENCER on. A LEAD plays through a FILTER that is nearly closed, so it sounds like somebody humming behind a wall.', set: { 'seq1.on': 1 } },
      { title: 'Open its mouth on every note', text: 'The third ENVELOPE turns the CUTOFF of that FILTER. Every note opens it and lets it close: "wow, wow, wow". Much of what you know as a synthesizer sound is just this.', set: { 'env3.on': 1 }, needs: { 'seq1.on': 1 } },
      { title: 'Open it slowly instead', text: 'ATTACK up to about a third of a second. The notes no longer begin with their bright part, they grow into it. Short ones hardly get that far.', set: { 'env3.attack': 0.3 }, needs: { 'seq1.on': 1, 'env3.on': 1 } },
    ],
    more: [
      ['An envelope or an LFO?', `<p>Ask yourself whether the movement should go on by itself or answer to something. Wind, waves, a slow swaying: that is an LFO. A pluck, a thump, a gasp: that is an envelope.</p>
        <p>With TRIGGERED BY on EVERY BEAT the two come close, because it is set off again and again. But each time it starts afresh, right on the beat.</p>`],
      ['The four knobs, on a piano', `<p>Press a piano key and hold it. The note jumps up at once: a short <b>ATTACK</b>. Then the first bang wears off: that is the <b>DECAY</b>.</p>
        <p>Now think of an organ. As long as the key is down, the sound stays at one height. That height is <b>SUSTAIN</b>. And when you take your finger away, the sound needs a moment to be gone. That is the <b>RELEASE</b>.</p>
        <p>Musicians say ADSR, after the first letters. You will find those four knobs on nearly every synthesizer ever built.</p>`],
      ['When SUSTAIN and RELEASE do nothing', `<p>A drum is hit, and that's it. Nobody holds a kick, so nobody lets go of it either. With a drum or the beat in TRIGGERED BY, the envelope goes up (ATTACK), comes all the way down (DECAY), and the other two knobs have nothing to do. Their names go pale on the panel.</p>
        <p>Set it to ANY NOTE, and they count.</p>`],
      ['How far, and which way', `<p>Each OUT has an AMOUNT beside it. Your knob stays where you set it, and that is where it rests. To the right, the envelope pushes it up from there. To the left, it pulls it down.</p>
        <p>So for a sound that appears, turn its knob down and the AMOUNT to the right. For a sound that ducks away, leave its knob up and turn the AMOUNT to the left: put that on the LEVEL of something loud, triggered by the kick, and the kick always has room.</p>`],
      ['Why the drones are never sudden', `<p>The LEVEL of a DRONE fades gently on purpose. However short you make the ATTACK, it takes its time. That is why they swell here instead of banging.</p>
        <p>A FILTER follows at once. If you want something to snap, put the envelope on its CUTOFF.</p>`],
      ['Things worth trying', `<p>CUTOFF on a FILTER, set off by any note. PITCH on something, with a very short DECAY and a small AMOUNT: every note gets a little chirp at its start. The REVERB knob of a mixer channel, set off by the snare, so that only the snare flies off into the distance.</p>
        <p>Or the SPEED of an LFO. Then every note gives the wobble a kick, and it calms down again.</p>`],
    ],
    next: [['lfo', 'moves knobs too, but never waits for anybody'], ['puff', 'has the best knob to put it on']],
  },
  chance: {
    words: [
      'A SEQUENCER plays the same steps every time round. That is what it is for, and after a minute you know them by heart. This module stands between the SEQUENCER and the instrument with a pair of <b>dice</b>, and throws them for every single note.',
      'Should this one be played at all? An octave higher, perhaps? Twice? A little softer? You decide how likely each of those is, and the dice do the rest. The tune is still there, and yet it never comes round quite the same.',
      'Here a very simple tune goes to a STRIKE, whose strings ring on for a long time. So a note that jumps up or down hangs in the air above the others, and after a while it seems as if a second instrument had joined in.',
    ],
    parts: [
      ['odds', 'how likely a note is played at all', 'chance'],
      ['jump', 'how often one leaps an octave up or down', 'octave'],
      ['aside', 'how often one is swapped for its neighbour', 'other note'],
      ['again', 'how often one comes twice or three times', 'twice'],
      ['soft', 'how much softer some of them are', 'softer'],
      ['round', 'throws the same dice again after so long'],
      ['on', 'switched off, every note goes through as it comes', 'on'],
    ],
    show: 'chance3',
    // the user's own rack (2026-12-31), as sent: "almost a second instrument, since each lower/higher octave strike rings out in a layer"
    code: 'HB1.bZDNjsIwDITfZc5zqPsn1q8S5VCVCBBaYJtKC6ry7qhxSvewp88_GduTBUeoW3A5QhHDj4CYLQRxgwrxhFbECyotcYcumIfpFNZn43m4jaFBIh5rYxrmAK2JUw6EiALtiVgbGkNr6KANEXvDwfCV10WpCqWwLiwjpMyQrrCH9ilx8zJPl2v42MnZP47MUDl_V2--TG2ZqZusrtu_8v0_tq2fgZ4Yoc5hPAu4JO-J31zYD1xbaz1CnSe-DeWuK9R1HQ8tK5_e.yjed',
    from: { 'chance3.on': 0 },
    tries: [
      { title: 'Throw the dice', text: 'Switch it on. A moment ago every step was played. Now one in four stays silent, some are softer, and here and there one jumps out of the row.', set: { 'chance3.on': 1 } },
      { title: 'Leave most of them out', text: 'CHANCE down to 40%. More than half of the notes are gone, and the strings have time to ring. Nobody would guess how plain the tune is.', set: { 'chance3.odds': 0.4 }, needs: { 'chance3.on': 1 } },
      { title: 'Call up the second instrument', text: 'OCTAVE all the way up. Every note leaps, either up or down. The deep ones and the high ones ring on over each other, like two people who share one tune.', set: { 'chance3.jump': 1 }, needs: { 'chance3.on': 1 } },
      { title: 'Stumble', text: 'TWICE all the way up. The notes come in quick little bursts of two and three, like a ball that bounces before it lies still.', set: { 'chance3.again': 1 }, needs: { 'chance3.on': 1 } },
      { title: 'Let it wander', text: 'OTHER NOTE up to 70%. Most notes are swapped for the one beside them. It makes up a new tune as it goes, and still sounds right, because the neighbour always belongs to the scale.', set: { 'chance3.aside': 0.7 }, needs: { 'chance3.on': 1 } },
      { title: 'Keep what the dice said', text: 'ROUND from ALWAYS NEW to 1 BAR. The same throws come again every bar, so the accident turns into a pattern. If you don\'t like this one, press NEW DICE.', set: { 'chance3.round': 1 }, aim: 'chance3.round', needs: { 'chance3.on': 1 } },
    ],
    more: [
      ['Why accidents help', `<p>Your ear is very good at noticing that something repeats, and once it has, it stops listening. A single missing note is enough to wake it up again.</p>
        <p>That's why a little goes a long way. As it comes, one note in four is left out and one in ten leaps. That already changes everything.</p>`],
      ['A second instrument for free', `<p>This trick needs a sound that rings for a long time: a STRIKE, a PIANO with its pedal down, or anything with a DELAY or a REVERB behind it. Then the notes that jumped are still there when the next ones come.</p>
        <p>Your ear sorts them by height. What is high becomes one voice, what is low another. Turn RING TIME on the STRIKE down, and the second instrument is gone.</p>`],
      ['ROUND and NEW DICE', `<p>With ROUND on ALWAYS NEW you never hear the same bar twice. That is good for something that runs for a long time in the background.</p>
        <p>For a song you want something you can recognise. Set ROUND to 1 or 2 BARS and press NEW DICE until you like what comes out. It then stays, and it's saved with your rack.</p>`],
      ['Where it goes', `<p>Into a note cable, between whoever plays and whoever sounds. Add it from the list, and it takes its place there by itself. Take it away, and the cable closes again.</p>
        <p>The SEQUENCER isn't changed. Its steps stay exactly as you wrote them, so you can always go back.</p>`],
      ['Good on some, bad on others', `<p>Give it to hi-hats, bells, plucked things, high little tunes. Keep it away from whatever holds the song together: a bass line that is missing its first note doesn't sound free, it sounds broken.</p>
        <p>A little LATE and SOFTER makes a stiff pattern looser. If you want it to sound like a person, though, PHRASING does that better: it knows where a tune breathes, and dice don't.</p>`],
    ],
    next: [['scaler', 'decides which notes there are'], ['phrase', 'plays a tune the way a person would']],
  },
  scaler: {
    words: [
      'A piano has twelve different notes, and then they repeat higher up. Hardly any tune uses all twelve. It picks five, six or seven of them, and that choice is called a <b>scale</b>. It decides more than anything else whether music sounds happy, sad, or like a street in the rain.',
      'This gadget sits in a note cable and lets only the notes of <b>one</b> scale through. Choose another one, and the whole tune changes its mood.',
      'Now look at the SEQUENCER while you do it. Not one step moves. But the names of the notes on its left change. A step never said "play a D". It only says "play the fourth note of the scale", and which note that is, the SCALER now decides.',
    ],
    parts: [
      ['scale', 'which notes there are. Free means all of them'],
      ['way', 'what happens to a note that doesn\'t belong', 'other notes'],
      ['on', 'the lamp key: dark, and every note goes through as it comes', 'on'],
    ],
    show: 'scaler1', rack: true,
    // the user's CHANCE rack with a SCALER in it (their idea, 2026-12-31, "maximally confusing" on purpose: STRIKE has a SCALE of its own). The CHORDS are for their other idea, a harmony out of discord
    code: 'HB1.hZDNboNADITfZc4-rPlZJX4VxAHBKonSQssitRXad69YmyQqh56-tY2HGa8YIM2K2wBBDJ8MwqJPEEYIE74hjvAD4ZIwQVYs3XwJ22f9tRv7UCIRPrbB3C0BUhAu-cGEyBBPiIWiVFSKGlISolecFOf8u8jOyMbCaBJsGlwbPcSnRHuWZb7dwyNOro6JnAYy-8_tPZdua6XbZd4uqrx-_nuP2HdvYWYcBPeB2cnVqx0TdAdBi7EfeBoh7tXnNA-RHz636piy8P_4VFnSNoR9Si2hhzQN-iuD1tS2hK_ceF52G239CGlawrvCDnqHNHVNp4pcm34B.qm8w',
    tries: [
      { title: 'Put it in another scale', text: 'A click on the lamp key switches it on, and the tune goes from minor to BLUES. Watch the names on the left of the SEQUENCER: they change, and the steps stay where they are.', set: { 'scaler1.on': 1 } },
      { title: 'And in a brighter one', text: 'SCALE to MAJOR. The same steps once more, and the third mood. Turn the knob yourself and stop at each scale for a while. The window says what it\'s called.', set: { 'scaler1.scale': 5 }, needs: { 'scaler1.on': 1 } },
      { title: 'Turn the knob that has no say', text: 'STRIKE has a SCALE of its own, and this sets it to MAJOR. With the SCALER on you hear nothing at all: the gadget in the cable has the last word. Now press 1 to switch it off, and the knob counts again.', set: { 'strike1.scale': 5 }, aim: 'strike1.scale', needs: { 'scaler1.on': 1 } },
      { title: 'Let two scales argue', text: 'CHORDS come in, in LYDIAN, while the tune is in minor, and the SCALER stands on FREE and lets everything pass. Some notes now rub against each other, a half step apart.', set: { 'chords1.on': 1, 'scaler1.scale': 0, 'strike1.scale': 4 }, aim: 'chords1.on', needs: { 'scaler1.on': 1 } },
      { title: 'Make peace', text: 'SCALE to MINOR PENT, five notes that never fight. Tune and chords both go through the SCALER, so both have to agree. Nobody was told to play anything else.', set: { 'scaler1.scale': 1 }, needs: { 'scaler1.on': 1, 'chords1.on': 1 } },
    ],
    more: [
      ['Who decides the scale?', `<p>This is the confusing part, so slowly. Most instruments have a SCALE knob. A SEQUENCER has none: it asks the instrument it plays, and takes that one.</p>
        <p>Put a SCALER between them, and the SEQUENCER asks the SCALER instead. The knob on the instrument stays where it is, but the SEQUENCER doesn't listen to it any more. Switch the SCALER off, or turn it to FREE, and the instrument is asked again.</p>
        <p>If there are several SCALERS in a row, the last one before the instrument decides.</p>`],
      ['Why have one, if instruments have a knob?', `<p>With one instrument you don't need it. It's for when there are more. One SCALER can take the cables of several players and feed several instruments, and then a single knob changes the mood of all of them.</p>
        <p>It also helps with players that don't care about scales at all, such as a MIDI keyboard. Put a SCALER behind it, and you can't hit a wrong note.</p>`],
      ['OTHER NOTES', `<p>CHORDS come with notes of their own, and some won't fit. <b>NEAREST</b> moves such a note to the closest one that does. <b>UP</b> and <b>DOWN</b> always go one way. <b>LEAVE OUT</b> drops it, and the chords get holes.</p>
        <p>You can see it in the window. The tall bars are the notes of the scale. When a bar flashes red, a note came in there that didn't belong, and the light one beside it is where it went.</p>`],
      ['It works on notes, not on sound', `<p>It has to stand in a <b>note</b> cable, before the instrument. Once something has become sound, it is too late: the notes in it can't be told apart any more, just as you can't take the eggs back out of a cake.</p>
        <p>You don't need a COMBINER for two players either. Plug both into the NOTES of the same SCALER, as here.</p>`],
      ['A few scales to begin with', `<p><b>MINOR PENT</b> and <b>MAJOR PENT</b> have five notes, and nothing you do with them sounds wrong. <b>MAJOR</b> is bright and <b>MINOR</b> is sad. <b>DORIAN</b> is minor with some hope in it, <b>LYDIAN</b> is major that floats.</p>
        <p><b>PHRYGIAN</b> and <b>HIDJAZ</b> are dark and tense. The Indian ones, such as <b>YAMAN</b> and <b>BHAIRAV</b>, each belong to an hour of the day.</p>`],
    ],
    next: [['chance', 'throws dice for the notes that get through'], ['chords', 'plays whole chords into it']],
  },
  trem: {
    words: [
      'You are in a car, a CD is playing, and somebody runs the windows down and up again. The music comes and goes in big gusts: there, gone, there, gone. That is a <b>tremolo</b>. It turns the volume down and up for you, over and over, and it never misses the beat.',
      'It is one of the oldest effects there is. Guitar amplifiers had one built in long before they had anything else, for a gentle shimmer on long notes. Turned up all the way it does the opposite: it cuts a sound into pieces.',
      'Here it sits behind a DISC PLAYER and is switched off. The track takes a few seconds to arrive, so let the first big note come, and then open the windows.',
    ],
    parts: [
      ['depth', 'how far down the volume goes. Full: to nothing'],
      ['time', 'how long one down and up takes, in beats'],
      ['shape', 'the way it goes: smooth, chopped, falling, rising, a heartbeat, random'],
      ['width', 'left and right take turns', 'left / right'],
      ['keep', 'leaves the low notes alone'],
      ['sync', 'on: with the beat. Off: at its own SPEED', 'in time'],
      ['on', 'the switch to play with', 'on'],
    ],
    show: 'trem1',
    // the user's idea (2026-12-31): Send It Up on a DISC PLAYER, the bass kept alive, "like opening windows as you play a cd in your car, big whippy cut outs"
    code: 'HB1.bY9LCsMwDETvMmtR4pBsdBXjRbEFCfnU1KYfjO5e4iZtF91Ig-YxgwoC2BaMAYx8lcWAkHcNwgo2hAe4ITzrvICLEiK4II-LgDtCkJiHiqbhHKWqSSSCjSrt8WFM_ojf9G-8af_lp-fqKzHLTWawObW9qiN4sLXwQwsqH1OdI9yrc3yyEY7st7reNy6BrSMs77WXTmDb92S6hhqnLw.1gij',
    from: { 'trem1.on': 0 },
    tries: [
      { title: 'Open the windows', text: 'Switch it on. On every beat the music is there for half of it and gone for the other half, while the bass goes on underneath as if nothing had happened. Switch it off and on as you please: that is how you play this.', set: { 'trem1.on': 1 } },
      { title: 'Take the bass away too', text: 'KEEP BASS to nothing. Now everything stops, and there are real holes in the music. Listen to how much smaller it gets, and press again to bring the floor back.', set: { 'trem1.keep': 0 }, needs: { 'trem1.on': 1 } },
      { title: 'Chop it finer', text: 'ONE TURN from 1/4 to 1/16. Four times as fast, and the gusts become the blades of a helicopter.', set: { 'trem1.time': 0 }, needs: { 'trem1.on': 1 } },
      { title: 'Take off the edges', text: 'SHAPE to the smooth wave. Nothing is cut any more. The music leans in and leans back again, once on every beat.', set: { 'trem1.shape': 0 }, needs: { 'trem1.on': 1 } },
      { title: 'Open the other window', text: 'LEFT / RIGHT all the way up. While one side is shut the other one is open, so the music jumps across the car. Best with headphones.', set: { 'trem1.width': 1 }, needs: { 'trem1.on': 1 } },
      { title: 'Leave it open a crack', text: 'IN TIME off, and SPEED up to ten times a second. It no longer cares about the beat, and flutters as the air does when one window is open on the motorway.', set: { 'trem1.sync': 0, 'trem1.rate': 10 }, aim: 'trem1.rate', needs: { 'trem1.on': 1 } },
    ],
    more: [
      ['Play the switch', `<p>Left on, a tremolo is a pattern, and after a while nobody notices it. Switched on for the last bar before something new begins, it's an event.</p>
        <p>So keep a finger on the switch. On for a bar, off as the big note lands. Or plug a button of a GAMEPAD into it.</p>`],
      ['Why KEEP BASS matters', `<p>In most music the low notes hold everything up. Take them away and people stop dancing. DJs know this and do it on purpose, but only for a moment.</p>
        <p>With KEEP BASS up, only what lies above the bass is cut. You can chop as hard as you like, and the song still stands.</p>`],
      ['On a single note', `<p>Cutting up a whole song is the loud way to use it. The quiet way: put it behind a DRONE, an ORCHESTRA or a held chord on a POLY SYNTH. A sound that did nothing now has a rhythm, and you haven't written a single note.</p>
        <p>Try ONE TURN on 1/8 with the falling shape. Each piece begins hard and fades, as if the chord were being plucked.</p>`],
      ['The shapes', `<p>The first one is <b>SMOOTH</b>, the old guitar amplifier. The second one is <b>CHOPPED</b>: on, off, on, off.</p>
        <p><b>FALLING</b> starts loud and fades, <b>RISING</b> creeps in and stops short, like a record played backwards. <b>HEARTBEAT</b> is two bumps and a rest: give it a long ONE TURN. <b>RANDOM</b> takes another loudness each time.</p>`],
      ['Isn\'t that just an LFO?', `<p>Nearly. An LFO on a LEVEL knob does something similar. But knobs move in small steps and take their time, and this one works inside the sound itself. That's why it can cut so cleanly, and why it's never late.</p>`],
      ['When it doesn\'t fit the music', `<p>IN TIME means in time with the rack. A track on a DISC PLAYER has a tempo of its own, so switch on <b>SYNC</b> there, as here. Otherwise the windows open whenever they like.</p>`],
    ],
    next: [['tsalal', 'cuts holes too, but chooses them itself'], ['disc', 'gives it a whole song to cut up']],
  },
  repeat: {
    words: [
      'You know what a CD does when it gets stuck. For a moment the same tiny piece plays again and again, "t-t-t-t-t", and then the music goes on. This module gets stuck on purpose, and always exactly in time.',
      'It listens to whatever runs through it, catches a slice, and repeats it. The length of the slice decides what you hear. A long one is an echo of the beat, a short one is a drum roll, and a very short one stops being a rhythm and starts to buzz.',
      'Here only the <b>hi-hat</b> of the DRUMS goes through it. It has a cable of its own, from the small socket beside its row. Kick and snare keep the beat, so the hi-hat can go mad without anybody falling over.',
    ],
    parts: [
      ['size', 'how long the piece is that it repeats'],
      ['every', 'how often it does so by itself'],
      ['length', 'how long it stays stuck'],
      ['chance', 'how likely it is each time'],
      ['style', 'steady, faster and faster, slower and slower, or backwards'],
      ['pitch', 'each repeat a little higher or lower'],
      ['hold', 'the big key: stuck for as long as you hold it', 'repeat'],
    ],
    show: 'repeat1',
    // the user's own rack (2026-12-31), three codes of it: start (try 1), slowed (3), "twisting hard and peaking" (4). Only the hi-hat goes through it; it is a little louder than sent
    code: 'HB1.ZY_bCsIwEET_5TwvkmqLur8S8iBtoMWqxdZryL9L1FrFp2WGmbO7gQq1gaZCqY6nXZ8hDKNA2KOZcEWNcEPXwgENUejQwLYZ0IXQnfZljZrZoohR3ryj7_xmGIEv9U80v8S-uXs0j9EJJWotZZ0hgdaffYtm0Uny5l-emS2jc8LlmZ_WpmZKfx5LtcnQ-nnPmE-EHrVO2L3G-64taotCVrkYFx8.cow0',
    from: { 'repeat1.every': 0 },
    tries: [
      { title: 'Get stuck once a bar', text: 'WHEN from BY HAND to EVERY BAR. In the second half of each bar the hi-hat rolls in triplets: three where you expect two or four. That is what makes it skip instead of march.', set: { 'repeat1.every': 3 } },
      { title: 'Straighten it out', text: 'SLICE from 1/16 TRIPLET to 1/16. The same roll with the skip taken out: four to a beat, neat and tidy. Go back and forth between this and the triplets. It is one knob, and another drummer.', set: { 'repeat1.size': 3 }, needs: { 'repeat1.every': 3 } },
      { title: 'Slow it down', text: 'SLICE to 1/8 TRIPLET, for three beats instead of two. Now it is hardly a roll any more. It limps along beside the beat, and the whole thing leans back.', set: { 'repeat1.size': 2, 'repeat1.length': 3 }, needs: { 'repeat1.every': 3 } },
      { title: 'Twist it hard', text: 'SLICE to 1/64, the shortest there is, and STYLE to SLOWER. It starts as a buzz, much too fast to count, and then runs down like a wheel of fortune.', set: { 'repeat1.size': 6, 'repeat1.length': 3, 'repeat1.style': 2 }, needs: { 'repeat1.every': 3 } },
      { title: 'Climb while you roll', text: 'PITCH up to three half steps. Every repeat is higher than the one before, so the roll runs up the stairs and is out of sight before the bar is over.', set: { 'repeat1.pitch': 3 }, needs: { 'repeat1.every': 3 } },
      { title: 'Put your foot on it', text: 'The big REPEAT key. It catches what it hears at this moment and doesn\'t let go until you press again. If you caught a silence, you get silence: try once more.', set: { 'repeat1.hold': 1 } },
    ],
    more: [
      ['Give it one drum, not all of them', `<p>Put the whole kit through it, and everything stops each time it gets stuck. That's good for a big moment, but it wears off quickly.</p>
        <p>With only the hi-hat, the beat goes on underneath and you can do this all day. Every drum has a small OUT at the start of its row. Drag it to the IN here, and that drum leaves the others.</p>`],
      ['Triplets and sixteenths', `<p>Count "one and two and": that divides a beat in two. Go twice as fast and you have sixteenths, four to a beat. Nearly all dance music is built on them.</p>
        <p>Now say "straw-ber-ry, straw-ber-ry", one word to a beat. That is a triplet, three in the same time. Put next to something straight it seems to tumble. In trap music the hi-hats jump from one to the other all the time.</p>`],
      ['Play it by hand', `<p>With WHEN on BY HAND it waits for you. Hold REPEAT and turn <b>SLICE</b> while it is stuck: long to short, and you have the drum roll before every big drop you have ever heard.</p>
        <p>Hold it for a moment and it lets go with your finger. A short click keeps it stuck until the next click.</p>`],
      ['Make it less regular', `<p>If it does the same thing every bar, everybody soon knows. Turn <b>CHANCE</b> down to about half, and it leaves some out. Or let an LFO turn SLICE, so no two rolls are alike.</p>
        <p>With <b>ORIGINAL</b> up you still hear the live sound under the repeats.</p>`],
      ['Not only for drums', `<p>A SINGER stuck on one syllable is a classic. So is a guitar, one word of a VOICE RECORDER, or a whole song from a DISC PLAYER.</p>`],
    ],
    next: [['glitch', 'breaks what comes out of it'], ['drums', 'has an OUT for every drum']],
  },
  glitch: {
    words: [
      'Old game consoles had a wonderful way of breaking. A bit of dust in the cartridge, and the hero was made of the wrong blocks while the music stuttered in tune with it. A <b>glitch</b> is such a mistake. Musicians liked the sound so much that they began to make it on purpose.',
      'This one listens to what comes in and answers with three kinds of mistakes. <b>PIXELS</b> are little game bleeps that play along. <b>SCRATCH</b> takes your sound itself, crushes it, and drags it back and forth like a record. <b>CRUMBS</b> are tiny bits of what just happened, hopping about.',
      'Here it stands behind a BEAT REPEAT, and only the hi-hat goes in. So the hi-hat gets stuck first and broken after that, and what comes out is no longer a hi-hat. It is hard to say what it is. Switch it on and decide for yourself.',
    ],
    parts: [
      ['pixels', 'game bleeps, up and down the chord'],
      ['scratch', 'your sound, crushed and pulled about'],
      ['crumbs', 'tiny bits of it, hopping'],
      ['scenery', 'how much the place behind the rack breaks too'],
      ['often', 'how many mistakes there are'],
      ['crush', 'left: clean. Right: big, rough pixels'],
      ['dry', 'how much of your own sound is left', 'original'],
      ['on', 'switches it on and off', 'on'],
    ],
    show: 'glitch1',
    // the user's own rack (2026-12-31): "adds glitches to the high hats and now they're... something else wildly different". The hi-hat's way is a little louder than sent
    code: 'HB1.ZZHbboMwEET_ZZ5XCHNLtb-C_ECJE1DMRWDStMj_XhnHgTZCMtphOTueXXEGlyvaMxjnaelmAYIJBQg9WBAe4JjwDU5iwgBeLWEEr7i1BpwSxqWvG3Acpbm19AROalSVCURfvSOF-IvUqr-aBpzuIH0ZAkVfhiMi8YynK-i2v83gMoyO5vZHgfpF6_2QYVLVGeE8n4qkSIqD8atuTd2Ekb56N_4virF9KD1v8lxPlfF5FJl7ToR6WrrP2UsiE1nh2lSvJk_S6q40WESJtZJQg8sSm4f19c1Kclpy0OLoZKUkfG39foPcbDGH9N1P-4Xc6ZTXsh3PCfuyQrPjujAlofOv53Vv4DLP6SOjWNpf.uneo',
    from: { 'glitch1.on': 0 },
    tries: [
      { title: 'Break the hi-hat', text: 'Switch it on. A moment ago this was a drummer. Now something small and nervous lives between the kick and the snare, and it talks.', set: { 'glitch1.on': 1 } },
      { title: 'Add the game', text: 'PIXELS nearly all the way up. Little bleeps run about on top. A hi-hat has no notes, so they take theirs from the scale of the rack.', set: { 'glitch1.pixels': 0.9 }, needs: { 'glitch1.on': 1 } },
      { title: 'Clean the pixels', text: 'CRUSH all the way down. The mistakes stay where they are, but the grit is gone. They turn bright and glassy, like something new instead of something old.', set: { 'glitch1.crush': 0 }, needs: { 'glitch1.on': 1 } },
      { title: 'Keep only the mistakes', text: 'ORIGINAL down to nothing. Of the hi-hat itself nothing is left between the glitches. What you hear now is made of it, and you would never guess.', set: { 'glitch1.dry': 0 }, needs: { 'glitch1.on': 1 } },
      { title: 'Ask for other mistakes', text: 'The NEW PATTERN key. Everything falls in other places now. Press this again for the old one, or the key itself for as many as you like.', press: 'new', aim: 'glitch1.new', set: {}, keeps: ['glitch1.seed'], needs: { 'glitch1.on': 1 } },
      { title: 'Break the place as well', text: 'SCENERY up, and look past the rack. The world slips and shows its pixels, each time you hear something break.', set: { 'glitch1.scenery': 0.9 }, needs: { 'glitch1.on': 1 } },
    ],
    more: [
      ['The heart', `<p>The big heart on the front is a key. <b>Hold it</b>, and all three layers go off at once, as often as they can, and the place breaks along with them. Let go, and it's quiet again.</p>
        <p>Save that for the end of a part. A bar of it is plenty.</p>`],
      ['Why it doesn\'t sound like noise', `<p>Real mistakes come at any time and on any note. These don't. They fall on the grid of the beat, they come round again after a while (<b>REPEATS AFTER</b>), and the bleeps keep to notes that belong.</p>
        <p>That's the trick with all glitch music: it sounds broken, and it's really very tidy.</p>`],
      ['Where it gets its notes', `<p>If somebody in the rack knows the chord, such as CHORDS, it asks them. The screen then says CHORD. Otherwise it listens and works it out: EAR. Drums have no chord, so here it takes the scale: SCALE.</p>
        <p>The cat shows which layer is at work. It sings the PIXELS, slips with the SCRATCH and hops with the CRUMBS.</p>`],
      ['What the LFO does here', `<p>It turns <b>SLICE</b> on the BEAT REPEAT, up and down, all the time. So each roll is cut into other pieces, long ones, short ones, or so short that they buzz, and the GLITCHER gets something new to break.</p>
        <p>Switch the LFO off, and you'll hear how much more regular it gets.</p>`],
      ['The order of the effects', `<p>Here the BEAT REPEAT comes first and the GLITCHER second, so rolls get broken. Swap the cables, and it is the mistakes that get stuck and repeated. That is quite another sound, and worth a try.</p>
        <p>This is true for nearly all effects: who comes first makes a difference.</p>`],
      ['When it gets too much', `<p>Turn <b>OFTEN</b> down first. A few mistakes in the right places are funnier than a shower of them. Then turn <b>ORIGINAL</b> up, so your own sound holds everything together.</p>
        <p>On a tune or a voice try it gently, with PIXELS up and SCRATCH low. It then sounds like a small friend who plays along.</p>`],
    ],
    next: [['repeat', 'gets a sound stuck before this one breaks it'], ['lfo', 'turns a knob while you watch']],
  },
  air: {
    words: [
      'Turn an old radio to a place between two stations, and you hear this: <b>noise</b>. It has no note and no beat, and it never changes. A whole module for that, with a single knob? It seems like a joke.',
      'But noise is every pitch at once. That makes it the raw block of marble among sounds: you don\'t listen to it, you carve something out of it. Wind, rain, surf, breath, steam and the hiss of a cymbal are all noise that somebody or something has shaped.',
      'Here four of them build a machine. Other modules open and close them at different speeds, and EQs decide which part of the hiss is left. At first you only hear the first one, just as it is. Then start the machine, one part after the other.',
    ],
    parts: [
      ['air', 'how loud the noise is. That is all there is', 'noise'],
    ],
    show: 'air1', rack: true, top: 22,
    // the user's own rack (2026-12-31): "sculpted into its own hissy mechanical sound ... steampunk and train-like as LFOs run noise machines at different tempos". Two quieter layers a little louder than sent
    code: 'HB1.lVTBbqswEPyXPTvI9npj8K8gDqglCaoJTUqTPiH-_ck2FExJql7A9sLszOxAD69g8h7qVzBQ1lcBDLqwBAZnMILBFxjO4J-_tmD6gcE7mN4_Y3hCmmuuxTCwGUauYaSHoScwegawh3biYQ_tkoeIiICtz28fYHLPPPHNzp_WzpdibBJhyzV2ICfxIbZ8hg0fp_K9AqMYXMuuApMyKJtOOFF7EiQI5_bVZVJWXX4anMXO2PYOZieIQeNedotTfTz5s8huXNuNS7cE_mZ4dZErVsESQZsAnhcmai8I05Hc7gG7Q2tte59Eh91P4UgbrmNw3bFLXI-w8j3iAZRNJ52iVKBAobz96O13e8TIK7X2Si14CL0dcTdFEScU1ynCRcSl3NCj_pQinijKiOR-TpPWUksdpQlXcwsk5JO5zXnaZUmqhdbZNDhKKEuRZ4sG59t3Xs-36EvMHgitLvg9LVxMK1bbXevjsbp6vyZ5KSEhBb0SzI4nhBy5TIehYPACJs_h5SSA9UPB3FIC68FWt8qCEeMZbpyp-KxgcPdg4__OYboHw7fpYN1u_Iu5w1CUvohTEUMexyL6opqKKsgH18u5UjBows2bdWvtZ1M5MgzewORELFWMF8N_.u23n',
    from: { 'lfo1.on': 0, 'lfo2.on': 0, 'lfo3.on': 0, 'env1.on': 0, 'follow1.on': 0, 'air2.air': 0, 'air3.air': 0, 'air4.air': 0 },
    tries: [
      { title: 'Let it breathe', text: 'Switch on the first LFO. It turns the NOISE knob up and down, slowly, one breath in about seven seconds. A moment ago this was a broken radio. Now it could be the wind.', set: { 'lfo1.on': 1 } },
      { title: 'Start the wheels', text: 'A second NOISE, and an LFO that opens and shuts it eight times a second. The shape of that LFO is square: fully on, fully off, nothing between. So it chuffs.', set: { 'lfo2.on': 1, 'air2.air': 0.7 } },
      { title: 'Let off steam', text: 'The third layer, and the loudest. An LFO opens the valve for a second and shuts it for a second, and an ENVELOPE gives the hiss a kick on every beat.', set: { 'air4.air': 0.5151517, 'lfo3.on': 1, 'env1.on': 1 } },
      { title: 'Fill the gaps', text: 'The last NOISE is worked by a VOLUME FOLLOWER, which listens to all the others. When they get louder, it opens too. It is a faint one: the pipes that rattle along.', set: { 'air3.air': 0.5303034, 'follow1.on': 1 } },
      { title: 'Take the shape away', text: 'The EQ of the wheels goes flat. Before, it had cut the lows and the highs and pushed the middle, so the wheels sounded like metal. Now they are plain hiss and melt into the rest. Press again, and they step forward.', set: { 'eq1.mid': 0, 'eq1.low': 0, 'eq1.high': 0 }, needs: { 'lfo2.on': 1, 'air2.air': 0.7 } },
      { title: 'Pull into the station', text: 'SPEED on the wheels\' LFO, from eight times a second to twice. The train slows down. Press again and it leaves.', set: { 'lfo2.rate': 2 }, needs: { 'lfo2.on': 1, 'air2.air': 0.7 } },
    ],
    more: [
      ['How to carve a sound', `<p>There are only two questions. <b>When</b> do you hear it, and <b>which part</b> of it?</p>
        <p>When: an LFO, an ENVELOPE or a VOLUME FOLLOWER on the NOISE knob. A short burst is a hi-hat, a long swell is a wave on the beach. Which part: an EQ or a FILTER behind it. Bright and thin is steam, dull and dark is something heavy, far away.</p>`],
      ['Things you can make', `<p><b>Surf:</b> an LFO at about ten seconds, smooth shape, a REVERB behind it.</p>
        <p><b>A hi-hat:</b> an ENVELOPE set to EVERY BEAT, with a very short DECAY.</p>
        <p><b>The whoosh before a drop:</b> a FILTER behind the noise, and you open it slowly by hand while everybody waits.</p>`],
      ['Four at different speeds', `<p>If all layers moved together, you would hear one sound getting louder and softer. Here each one has its own time: seven seconds, an eighth of a second, two seconds, and every beat. They keep meeting in new ways, so it sounds like a machine with many parts, and it doesn't repeat for a long time.</p>`],
      ['A little under everything', `<p>The quiet use is the most common one. A touch of noise under a DRONE or a PIANO, so low that you only notice when it's gone. It fills the silence behind the notes, like the hiss of an old tape, and the music seems to be in a place.</p>`],
    ],
    next: [['lfo', 'opens and closes it for you'], ['env', 'makes it a hit'], ['puff', 'carves out a part of it, and moves']],
  },
  drive: {
    words: [
      'Every amplifier has a limit. Push more into it than it can take, and it can\'t draw the tops of the sound waves any more: it squashes them flat. That was a fault once. Then guitarists turned their amplifiers up on purpose, and rock music had its sound. It\'s called <b>distortion</b>.',
      'This module is such an amplifier. A little of it makes things warm and close. A lot of it makes them roar. Notes also last longer, because the quiet end of each note is pushed up as far as its beginning.',
      'Here an ANT FARM plays an ACOUSTIC GUITAR with nylon strings. It goes through the DRIVE, which does nothing yet, and then through a DELAY. It\'s a gentle little scene. Plug in the amplifier.',
    ],
    parts: [
      ['drive', 'how hard you push. Left: hardly touched. Right: roaring'],
      ['shape', 'what happens at the limit: warm, tube, hard or fold', 'type'],
      ['tone', 'takes the fizz off the top', 'brightness'],
      ['level', 'how loud it is afterwards'],
    ],
    show: 'drive1',
    // the user's own rack (2026-12-31): "turning an acoustic into an electric-amp-distorted rock-type thing". LEVEL is up here so that clean and driven are equally loud
    code: 'HB1.bZLdjoMgEIXf5VxPGkAQnVcxXphKWtO_jdquxvjuG37quulefZyBMwcmLGjB1YKuBeP07MamlyCMmwLhDpaECSwIM1hqwgO8rIQvj5WSvbmPw9vs159WVUQrxqY_uXEXmZpFH-eE_vG8t8E3ONeCZakJkwSLgy6NzYqcMAdpSpWp0hAmFWSelUpowhykzayUIidMWfBKpYXxu0Faq6W2lnDRIetiIvIIG1FElBFSJMpEleg7_k6j7buXe48jiM95iD-TTKf8tQqd6UwThnPz5cCKcHUvdwXLg9lFuGszbxFe7COk-i9j7G4OrNe1JhzBVYXjWYKWta4J36GwtfU7NVW7f5Ee5Yvb-9Jx7x_AVU24RaTYC7gyhgpNol5_AA.smge',
    from: { 'drive1.drive': 0, 'drive1.level': 0.8 },
    tries: [
      { title: 'Plug in the amplifier', text: 'DRIVE up to 78 %. The same guitar, the same notes, the same ants. But now it is electric, and somebody is standing in a garage with their legs apart.', set: { 'drive1.drive': 0.7843434, 'drive1.level': 1.5 } },
      { title: 'Only warm it up', text: 'DRIVE at 30 %. You would hardly call it distortion. The plucks are rounder and the notes hold on a little longer, as if the guitar had moved closer to you.', set: { 'drive1.drive': 0.3, 'drive1.level': 0.9 } },
      { title: 'Fold it', text: 'TYPE to FOLD. The tops of the waves aren\'t cut off here, they are bent back down. That gives bright, metallic tones which move as each note fades. It isn\'t a guitar any more, more like a wire being tuned.', set: { 'drive1.shape': 3 }, needs: { 'drive1.drive': 0.7843434, 'drive1.level': 1.5 } },
      { title: 'Shut the garage door', text: 'BRIGHTNESS down to a quarter. All the roar is still there, but the fizz is gone. It is thick and dark, and suddenly there is room for a voice on top.', set: { 'drive1.tone': 0.25 }, needs: { 'drive1.drive': 0.7843434, 'drive1.level': 1.5 } },
    ],
    more: [
      ['Why it sounds richer', `<p>A note is never only one tone. Above it are fainter, higher ones, the <b>overtones</b>, and they decide whether something sounds like a flute or a trumpet.</p>
        <p>A wave with its tops cut off has many more of them. So distortion adds something that wasn't there: brightness, grit and body, all made from your own sound.</p>`],
      ['The four types', `<p><b>WARM</b> rounds the tops gently, like tape. <b>TUBE</b> squashes one side of the wave more than the other, as old amplifiers with glass tubes do. <b>HARD</b> cuts them straight off: that's the one you hear here. <b>FOLD</b> bends them back, and gets metallic.</p>`],
      ['One note, two notes, many notes', `<p>Play one note and it sings. Play two notes a fifth apart and you have the famous <b>power chord</b>. Play a full, colourful chord, and it turns to mud, because every note gets mixed up with every other one.</p>
        <p>The ants play mostly single notes, so you can push hard. If you send in CHORDS, turn DRIVE down.</p>`],
      ['Now play it like a rock guitarist', `<p>Turn up <b>PALM MUTE</b> on the ACOUSTIC GUITAR. The hand lies on the strings, and through this much DRIVE each note becomes a short, angry chug.</p>`],
      ['Why the DELAY comes after', `<p>The guitar goes into the DRIVE first, and what comes out gets echoes. Each echo is a clean copy of a dirty note.</p>
        <p>The other way round, notes and echoes would all be pushed into the amplifier together and smear into one another. That's a sound of its own, and loved by some. Swap the cables and hear it.</p>`],
      ['Louder is not better', `<p>Distortion makes things louder, and louder always seems better at first. So use <b>LEVEL</b> to bring it back to where it was, and then decide. In the first try here the machine does that for you.</p>`],
      ['Not only for guitars', `<p>A little on a BASS makes it heard on small speakers. On DRUMS it glues the kit together. On a DRONE it wakes up everything that was asleep in there.</p>`],
    ],
    next: [['guitar', 'plays with palm mute, chords and grips'], ['delay', 'puts the roar in a big space'], ['ants', 'played this one']],
  },
  tanpura: {
    words: [
      'At a concert of Indian classical music there is often somebody at the back with a long-necked instrument who never plays a tune. They pluck four strings, one after the other, over and over, for the whole evening. That is the <b>tanpura</b>, and everything else rests on it.',
      'Each string is a single, open note. But listen to what happens after the pluck: the note opens up and shimmers, as if a light were moving through it. That comes from the bridge, which is almost flat, so the string keeps brushing against it. The buzz is called <b>jawari</b>.',
      'In front of this steady sound a singer can take one note and stay on it for a minute, and you hear exactly how it leans against the ground. The home note is called <b>Sa</b>. Here it is the KEY of your rack.',
    ],
    parts: [
      ['jawari', 'the buzz of the bridge, which makes each note bloom'],
      ['first', 'what the first of the four strings plays'],
      ['tone', 'dark or bright strings', 'brightness'],
      ['wander', 'how much the hands and the tuning drift'],
      ['scale', 'the raag for notes that you send in'],
      ['on', 'plucks round and round, or lets the strings ring out', 'on'],
    ],
    show: 'tanpura1', rack: true, top: 40,
    // the user's own rack (2026-12-31), one code for TANPURA, TABLA and CHORUS: "I added a sequencer in as a way to totally build the track into something with a real harmony". Laid out anew for each page
    code: 'HB1.bVPRjqsgEP2X8zx7IyiI_Irxga70rnetbcVNtzH--w2olbZiIjOTmXOGwzCihi5HNDU0BtNdfnrDQBg2F4QOmhF-oRPCPfzP0ONEuECPGM6dhU7-iCRLskQQbqarbe9DMldccTVN9EzB9yh4RFE8Uxyb3g0h45-5mb7x2JyznOWMHvxMCimkjPjfeNM93jTiZWqXOGJJc7-KGPrQRpod2h3FslfJjGmh-QsIfweJNRG7ICmhtp1rhvvcnf8ywrFpWxeuIPVLEIbmywThknApIroVZ6_rAZy9vrfP85kZg-n_2iHWc23m3IXkYzOr5di8pdCC4AT0h3cltCK4HDonuAJa-tQEOvM7W3we7t-xbKliAlpu3da2Nfe13-C8dyxftOrtxZphFoQpplhBODW_wVe5yv28dU8TYztnT4fWrkSrH3MVu1yPTA9XET6hyxKfXww0ThV5k29mupkymBXhFiqi5-iLfU70fDyIDz3U8FA-EDfuMaM6P_5L_hxdhm4reYTZc7giOOiyIpzmbTnwN3QpBKmMkmr6Dw.lyog',
    from: { 'tanpura2.on': 0, 'tanpura3.on': 0, 'tabla1.on': 0, 'tabla2.on': 0 },
    tries: [
      { title: 'Take the buzz away', text: 'JAWARI to nothing. Now they are plain strings: plucked, and then they fade. It is still a nice sound, but nobody is at home in it. Press again and hear it light up.', set: { 'tanpura1.jawari': 0 } },
      { title: 'Lean against the door', text: 'FIRST STRING from Pa to Ni. Pa is at peace with Sa. Ni lies right below it and wants to go up, and each round it does: a small question, and its answer.', set: { 'tanpura1.first': 2 } },
      { title: 'Sit a second one beside it', text: 'Singers often have two tanpuras, one on each side. This one is darker and hardly buzzes, so it puts a floor under the first. Two people never pluck together, and that is the beauty of it.', set: { 'tanpura2.on': 1 } },
      { title: 'Now play a tune on it', text: 'The SEQUENCER plays notes on the third TANPURA, with a DELAY behind it. They sound on a thin string of their own. Listen to how each note is either at rest or pulls somewhere, because the ground never moves.', set: { 'seq1.on': 1, 'delay1.on': 1 } },
    ],
    more: [
      ['The four strings', `<p>The round goes: first string, the two in the middle, then the lowest one, and a breath. The two in the middle are both Sa, and the last one is Sa again, an octave lower.</p>
        <p>So only the first string has a choice. <b>Pa</b> is the fifth and suits most raags. <b>Ma</b> is for raags without a Pa. <b>Ni</b> makes it yearn. <b>Sa</b> is the plainest of all.</p>`],
      ['What is a raag?', `<p>More than a scale and less than a tune. A <b>raag</b> says which notes there are, which ones matter, and how you move between them. Many belong to a time of day, or to the rain.</p>
        <p>SCALE has the notes of several. The rest is up to whoever plays.</p>`],
      ['Notes without chords', `<p>Most Western music moves by changing its chords. Here the ground stays where it is, and the tune moves. That sounds like less, but it does something chords can't: every single note has its own colour, since you always hear it against the same Sa.</p>
        <p>Turn SCALE on the third TANPURA while the SEQUENCER plays. The ground is the same, the steps are the same, and the mood is quite different.</p>`],
      ['A drone for anything', `<p>You don't have to play Indian music with it. Under a FIDDLE, a LEAD or a slow PIANO it gives everybody something to stand on. Keep the melody in the same KEY and it will fit.</p>
        <p>Turn it down until you just notice it. It's a floor, not a wall.</p>`],
      ['Add the drums', `<p>Two TABLAS are waiting further down in this rack. Scroll down and switch one on: it's all in the same key and in time. They have a page of their own.</p>`],
    ],
    next: [['tabla', 'the drums that go with it'], ['sitar', 'plays the tune over it'], ['blip', 'the electric way to hold a note']],
  },
  tabla: {
    words: [
      'Two small drums and ten fingers. The <b>tabla</b> can ring like a bell, click like a stone and swoop like a voice, and good players do it so fast that it seems to be talking. In a way it is: every stroke has a name, such as <b>dha</b>, <b>tin</b> or <b>na</b>, and players learn a rhythm by saying it aloud first.',
      'The small drum is tuned to the home note of the music. The big one has no fixed note. The player presses the heel of the hand into the skin while it sounds, and the note rises: "gheee".',
      'The rhythm goes in circles, and such a circle is a <b>taal</b>. This one is called Dadra and has six beats. Watch the strip under the drums: it shows the strokes as they come. When the circle is full, it lands on the first beat again. That beat is called <b>sam</b>, and it is where everybody meets.',
    ],
    parts: [
      ['taal', 'which circle it plays, from 6 to 16 beats'],
      ['density', 'only the main strokes, or many in between'],
      ['fills', 'how often it improvises before the circle closes'],
      ['tihai', 'how often it ends with a phrase played three times'],
      ['bend', 'how far the big drum swoops', 'bayan bend'],
      ['on', 'plays, or stops', 'on'],
    ],
    show: 'tabla1', rack: true, top: 20,
    // the same rack of the user's as on TANPURA's page. Its two tablas are in six and in seven beats
    code: 'HB1.bVNdk6MgEPwv_Tx3JShI-CuWD2Qlt94ZkxW3sinL_341fkSSiA_MTM10tw0MqGCLAXUFi9611-_OCRD6LQWhhRWEH9iEcIeVCeECO4yEK-yA_tJ62OS3SrIkSxTh5trKd1zSuZFGmnGkZw65xyFjjsMzx6nuQj-1_HU319UMLqXIRS7oIUBopZXWkYA34nSPOI2IU7NLHLGkOa9DDH1sIteOzY5nr5Y518DKFwz5jhF7InZBUkLl21D391kcfxnhVDdNmI4g5aUIff3pJt-S6VBUdCrBf636g_96V5_lMzN61_3xfWznKubSTs2nejYriHlLYRUhKNhfnGpYQwg5bE4IB1jNrQlsxrtYcgl74D1bpoSC1ZvayjfuvuqdklixnhTrF686f_Wunw0RRhhxIJzrnyk3ucn5urVPF8a3wZ-PjV-J1vzdnVeuRyfDlYQP2KLAx6cADWNJHMotTLdQT2FJuE0T0XvkYe6Jng-DcOnhBkNxIRbOmNEc3_6lf64ul24beZTFc7kkBNiiJJznbfnhf7CFUmQySsrxPw.hg97',
    from: { 'tabla2.on': 0, 'tanpura2.on': 0, 'tanpura3.on': 0 },
    tries: [
      { title: 'Fill in the spaces', text: 'DENSITY all the way up. The circle is the same and the main strokes stay where they were, but the fingers no longer rest between them.', set: { 'tabla1.density': 1 } },
      { title: 'Press the heel in', text: 'BAYAN BEND all the way up. The big drum rises further each time the hand leans into it. This is the sound that makes people say a tabla can speak.', set: { 'tabla1.bend': 1 } },
      { title: 'Walk a longer circle', text: 'TAAL to Teentaal, the most common one of all: sixteen beats, in four groups of four. Count along, and you will notice that the big drum falls silent for a while in the third group. That tells you where you are.', set: { 'tabla1.taal': 0 } },
      { title: 'Say it three times', text: 'TIHAI all the way up. More than half of the circles now end with one phrase played three times, worked out so that the very last stroke lands on sam. Wait for it. It feels like jumping down the last three steps and landing on both feet.', set: { 'tabla1.tihai': 1 } },
      { title: 'Six against seven', text: 'The second TABLA comes in with Rupak, a circle of seven beats, while the first one goes round in six. They drift apart, and after 42 beats they are back together, about half a minute later.', set: { 'tabla2.on': 1 } },
    ],
    more: [
      ['Learn one by heart', `<p>Dadra goes: <b>dha dhin na, dha tin na</b>. Say it with the drums, and tap on each "dha".</p>
        <p>In the first half the big drum rings along. In the second half you say "tin" instead of "dhin", and it is silent. That small change is enough to know in which half you are.</p>`],
      ['The five taals', `<p><b>Teentaal</b> has 16 beats and is everywhere. <b>Keherwa</b> has 8 and is the one in songs and films. <b>Dadra</b> has 6 and sways like a waltz.</p>
        <p><b>Rupak</b> has 7, counted 3 + 2 + 2, and it begins without the big drum, which is unusual. <b>Jhaptaal</b> has 10, counted 2 + 3 + 2 + 3, and seems to limp in the most elegant way.</p>`],
      ['When the circle doesn\'t fit the bar', `<p>Your rack counts in fours. A circle of six or seven doesn't care, and starts its next round in the middle of a bar. That's how it should be. Let a SEQUENCER play in four beside it, and they meet in a new place each time.</p>
        <p>If you want everything to line up, take Teentaal or Keherwa.</p>`],
      ['In tune with the rest', `<p>The small drum sounds the KEY of the rack, so it already fits. <b>TUNING</b> moves it, by up to an octave. A fifth up (+7) is a good second drum.</p>`],
      ['The tune is waiting', `<p>Under the drums is a TANPURA, which you hear, and a SEQUENCER that is switched off. Scroll down and switch it on, and you have a whole small ensemble.</p>`],
    ],
    next: [['tanpura', 'the ground under it'], ['ensemble', 'makes two hands into six'], ['drums', 'the beat you write yourself']],
  },
  ensemble: {
    words: [
      'One person sings a note. Now thirty people sing the same note. It isn\'t just louder, it\'s wider and softer, and it seems to glow. That\'s because no two of them are ever exactly together: one is a hair late, another a hair too high.',
      'A <b>chorus</b> does this to any sound. It makes three copies, one on the left, one in the middle and one on the right. Each is a tiny moment late, and that moment keeps changing, so each copy drifts slightly in and out of tune. Your ears hear a group.',
      'This one has a single knob. Two of them stand in this rack: two TANPURAS go through the first, and a TABLA is waiting at the second. Both are at zero, so nothing happens yet.',
    ],
    parts: [
      ['ensemble', 'how much chorus: from one player to a crowd', 'chorus'],
    ],
    show: 'ensemble1', rack: true, top: 14,
    // the same rack of the user's as on TANPURA's page, with a second CHORUS so that strings and drums can be told apart
    code: 'HB1.hVPRjpswEPyXed5WtsGG-FcQD87h9GgJyWGqXIT498oGgglINQ_2rpaZ2Vl7QAVdDKgraPSmvf_tDAehX0MQWmhO-IY-EZ7QPCXcoIeRcIce0N9aC81-SpaylEnCw7SV7XxKZbnIRT6OtOUQRxwi4hDJluNSd64PJb_Nw3S1BxeCZzzj9BLAlVRSqUjAjjg5Ik4CMQvEiTgkjliSzK9TDH1uItfOzcazCTblb54Z00CLNxCxBxERiDwESQiVbV3dPyd1_ksJl7ppXJhB4pck9PWnCcaxMBUZjcXZr6UBZ79i-VwEajYxozfdL9vHfi5ibm2outSTW45PWwItCU5C__Chgs4JLoPOCO4ErXwpg079zudYhGvgeDr_xSW0WtVWtjHPRW8I9oa_X9LO3q3pJ0N4znN-Ilzr7xDnWZ6daOpgZbGts9dzYxeiJd5zsS3Vq_AITRyiTVNW_0UrCR_QRYGPTwEaxpL8MVmPKhxLwiOURU96bcdXRs9hdtNnX8Zui2MnPFsEIEJKzKn5Hay9vtJil44N8bq9aAddlITrtM0u_IEupKQ8JVaO_wA.or0u',
    from: { 'tabla1.on': 0, 'tabla2.on': 0, 'tanpura2.on': 0 },
    tries: [
      { title: 'A few friends', text: 'CHORUS up to half. The strings come loose and begin to float. You might not notice an effect at all, only that it is nicer. Press again to hear what is gone.', set: { 'ensemble1.ensemble': 0.5 } },
      { title: 'The whole crowd', text: 'CHORUS all the way up. Now it sways, and you can hear the copies slide against each other. It is dreamy, a little seasick, and exactly right for some songs.', set: { 'ensemble1.ensemble': 1 } },
      { title: 'Give the drums some too', text: 'A TABLA joins in, through the second CHORUS, which is all the way up. A drum has a short, hard beginning, and three copies of that blur it. So it gets wide and watery, as if several people played at the bottom of a pool. Turn that CHORUS down by hand, and they are back on dry land.', set: { 'ensemble2.ensemble': 1, 'tabla1.on': 1 } },
      { title: 'Let somebody sing over it', text: 'The SEQUENCER starts a tune on one of the TANPURAS. It goes through a DELAY and then into the same CHORUS as the strings. So they all share one shimmer, and belong together.', set: { 'seq1.on': 1, 'delay1.on': 1 }, needs: { 'ensemble1.ensemble': 0.5 } },
    ],
    more: [
      ['Where you have heard it', `<p>Clean guitars of the eighties swim in it. So do the string machines of the seventies: keyboards that sounded thin and cheap, until somebody put a chorus behind them.</p>`],
      ['What to put in it', `<p>It loves long, steady sounds: a DRONE, a POLY SYNTH, an ORCHESTRA, a CHOIR. They have the time to move.</p>
        <p>It's less kind to a BASS. Low notes hold a track together because they stand still in the middle. Spread them out, and the floor starts to wobble. Leave the bass dry and give the chorus to whatever sits on top.</p>`],
      ['Chorus, delay or reverb?', `<p>All three add copies. In a <b>DELAY</b> they come so late that you can count them. In a <b>REVERB</b> there are thousands, and they make a room. In a chorus there are three, and they come so soon that they melt into the sound itself.</p>
        <p>So a reverb changes where a sound is, and a chorus changes what it is.</p>`],
      ['Headphones help', `<p>Much of what it does happens between left and right. On a single small speaker you only hear the swaying.</p>`],
    ],
    next: [['poly', 'chords that love it'], ['nebula', 'the room for the crowd'], ['delay', 'copies you can count']],
  },
  pianos: {
    words: [
      'Press a key, and somewhere inside a small hammer covered in felt jumps up and hits a string. Let go, and a piece of felt drops back onto the string and stops it. That is all a <b>piano</b> does, 88 times over, and with it one person can sound like a whole orchestra or like somebody thinking aloud.',
      'This one is a real piano. Every note was recorded, softly and hard, so it doesn\'t only get louder when it\'s struck harder: it changes its colour, as pianos do. There are two in here, an old <b>upright</b> such as one finds in a living room, and a <b>concert grand</b>.',
      'It needs somebody to play it. Here that is a PIANO ROLL with Debussy\'s <b>Clair de Lune</b>, and it begins in the middle, where the left hand starts to flow. You can also play on the keys yourself, with the mouse or the keyboard.',
    ],
    parts: [
      ['kind', 'which piano: the upright, or the grand', 'instrument'],
      ['touch', 'how hard the keys are struck. It changes the colour too'],
      ['pedal', 'whether notes ring on after the key is let go'],
      ['lid', 'open: bright and close. Shut: dull and far. You can drag the lid itself'],
      ['room', 'how much of the room you hear'],
    ],
    show: 'pianos1',
    // the user's own rack (2026-12-31), one for PIANO, PIANO ROLL and EQ: "Both things, with default settings to start". Here it begins at bar 27: over the long notes of the opening the pedal is hardly heard
    code: 'HB1.ZY7RCoMwDEX_5TznwbLJRn6l9EGqbLJORYVtlP77qDrH2EtucsO5SaRGbaStUYa26vrJIMz7hNChRniihfBaao_GJAxZkmz02IfwYXP_T5rTijJX46WZfy4OofINag57rhM8ai3-apCYnBMei_Gl8ir7E2qdcF9le--G2rKU81EKl94.pf9g',
    tries: [
      { title: 'Move to the concert hall', text: 'INSTRUMENT from the upright to the grand. It is wider and clearer, and the low notes go deeper. The first time it takes a moment, because the big piano has to be delivered.', set: { 'pianos1.kind': 1 } },
      { title: 'Shut the lid', text: 'LID all the way down, and watch it close. The hammers disappear, and what is left is round and dark, as if somebody were playing in the flat next door.', set: { 'pianos1.lid': 0 } },
      { title: 'Foot off the pedal', text: 'PEDAL to UP. Now every note stops as soon as its key is let go. The notes are all still there, but they stand alone, and the water has gone out of the music. This is why pianists have a foot.', set: { 'pianos1.pedal': 0 } },
      { title: 'Play it for somebody asleep', text: 'TOUCH far down to the soft side. LEVEL goes up a little to make up for it, so listen to the colour: the brightness is gone, and only the warm part of each note is left.', set: { 'pianos1.touch': 0.15, 'pianos1.level': 0.9 } },
      { title: 'Fill the room', text: 'ROOM all the way up. You were sitting on the piano stool. Now you are at the other end of a large, empty room.', set: { 'pianos1.room': 1, 'pianos1.level': 0.57 } },
    ],
    more: [
      ['What the pedal does', `<p>Pressed down, it lifts the felt off <b>all</b> strings at once. So notes ring on, and strings that nobody has struck begin to hum along. That is the glow you hear around a piano.</p>
        <p><b>UP</b> is without it. <b>DOWN</b> holds everything, and after a few chords it gets muddy: try that as an effect. <b>WITH THE CHORDS</b> does what a pianist's foot does: it lifts for a moment when the harmony changes, and goes down again.</p>`],
      ['Who can play it', `<p>Nearly everybody. A SEQUENCER plays it one step at a time, CHORDS gives it whole hands full, an ARPEGGIATOR runs up and down on it, an ANT FARM wanders about. Plug several into its NOTES socket, and they play four-handed.</p>
        <p>For your own hands: select it and play on the computer keyboard, or on a real one with MIDI. On the keys in the picture, the nearer to the front edge you click, the louder it gets.</p>`],
      ['The small noises', `<p>A real piano isn't clean. Keys come up, felt drops, the pedal sighs. <b>KEY NOISE</b> is how much of that you hear. It's hardly there while the music is full, and in quiet places it makes you believe that somebody is sitting there.</p>`],
      ['Finding a place for it', `<p>A piano has low, middle and high notes all at once, so it easily gets in everybody's way. If the rack is full, shut the lid a little, or keep it to one part of the keys with OCTAVE. Alone, open everything.</p>`],
      ['There is another one', `<p>The <b>FELT PIANO</b> isn't recorded, it's worked out live, string by string, with a strip of felt that you can push between hammers and strings. This one is for when you want a piano. That one is for when you want a secret.</p>`],
    ],
    next: [['roll', 'plays Debussy on it'], ['chords', 'gives it both hands'], ['phrase', 'lets it breathe']],
  },
  roll: {
    words: [
      'Before there were records, there were pianos that played by themselves. Inside ran a long roll of paper with holes in it. Wherever a hole came past, a key went down. People bought <b>piano rolls</b> as they later bought records, and famous pianists punched theirs by playing. Claude Debussy was one of them.',
      'This is such a machine. Watch the paper run down over the brass bar: every hole is a note, a long hole is a long note, low notes are on the left and high ones on the right. It makes no sound of its own, so it is plugged into a PIANO.',
      'On it is Debussy\'s <b>Clair de Lune</b>, "moonlight", from the beginning. You could simply let it play. But this machine can also be stubborn, get stuck, and dream.',
    ],
    parts: [
      ['free', 'how much it plays like a person', 'feeling'],
      ['dream', 'how far it wanders away from what was written'],
      ['hold', 'the bar that is playing goes round and round'],
      ['piece', 'which roll is on', 'roll'],
      ['time', 'off: it takes its own time. On: it keeps to the beat of the rack', 'in time'],
      ['hall', 'a lamb with one wing. Click it', 'the lamb'],
    ],
    show: 'roll1',
    // the user's own rack (2026-12-31), as sent, with the roll on top
    code: 'HB1.ZY7BCoMwEET_5Z33kEAF2V8JOUiUVmpVNNCWkH8vqdZSeprZWd7OJlrUJfoWZe6bcVotQjwmhBG1wgM1whO1tTChKQtzkSw7vkzD8IGL_0fNRhKb5dzFn8Z5aEKHmuOqFwLqHOFikZS9F-7v4AuVVclX1Hnhtsn-3BV1VSX1SYzPLw.q857',
    tries: [
      { title: 'Take the person away', text: 'FEELING to nothing. These are the same notes, each exactly where the paper says and as long as it says. Everything is correct and nobody is there. Press again, and somebody sits down.', set: { 'roll1.free': 0 } },
      { title: 'Let it dream', text: 'DREAM well up. It still knows the piece, but its thoughts drift. Endings come back as echoes, high notes fall out of the harmony, and a phrase returns as something else. Give it a minute.', set: { 'roll1.dream': 0.7 } },
      { title: 'Stay in this moment', text: 'The HOLD key. It finishes the bar and then plays that one again and again. Press it when you hear something you like. A single bar of Debussy is enough for a whole new piece.', set: { 'roll1.hold': 1 } },
      { title: 'Touch the lamb', text: 'It hangs on a thread under the paper. Touch it, and the old upright becomes a concert grand in a large hall. Touch it again, and you are home.', set: { 'roll1.hall': 1, 'pianos1.kind': 1 } },
      { title: 'Put on the other roll', text: 'ROLL to the first Arabesque, which Debussy wrote when he was still young. It ripples from the first bar on. The lamb belongs to the other roll, so it is gone meanwhile.', set: { 'roll1.piece': 1 } },
    ],
    more: [
      ['What makes it sound like a person?', `<p>Mostly time. A pianist doesn't play evenly. They hurry a little towards the middle of a phrase, and slow down at its end, as you do when you finish a sentence. The tune is a touch louder than the rest, and wide chords are rolled from the bottom up.</p>
        <p>Nothing of that is written in the notes. FEELING is how much of it you hear.</p>`],
      ['Build something around it', `<p>Switch <b>IN TIME</b> on, and its notes keep to the beat of your rack. Now DRUMS and a BASS can join in, and Debussy has a band.</p>
        <p>Switch <b>RACK'S KEY</b> on as well, and the piece moves to the KEY of the rack, so that everybody else fits.</p>`],
      ['Working with HOLD', `<p><b>BARS</b> is how many bars it keeps, from one to four. <b>BREATH</b> is how it goes round: it runs a little ahead, and then waits on the last note before it begins again. Without that it is a machine with a loop. With it, it is somebody who can't let go of a thought.</p>
        <p>While it holds, the strip below the paper shows where you are in the piece. Click there to hold another bar.</p>`],
      ['Give it other instruments', `<p>It doesn't have to be a piano. Pull its cable over to a POLY SYNTH, an ORCHESTRA or an ACOUSTIC GUITAR. An instrument with only one voice, such as a BANSURI, gets the tune.</p>`],
      ['Why there is a lamb', `<p>The band Lamb built their song "Angelica" on this piece, going round in bar 27. The lamb hangs at bar 27. It's a small bow to them.</p>`],
    ],
    next: [['pianos', 'the piano it plays here'], ['broken', 'a beat made to go round with a held bar'], ['guitar', 'plays Debussy surprisingly well']],
  },
  eq: {
    words: [
      'A piano has low notes and high notes. But every sound has low and high <b>parts</b> as well, even a single note. A voice on the phone is the same voice, only its lows and highs are missing. An <b>EQ</b> lets you turn those parts up and down one by one. It\'s short for equaliser.',
      'This one divides a sound in three. <b>BASS</b> is what you feel in your belly. <b>MID</b> is where voices and tunes live, and where your ears are sharpest. <b>TREBLE</b> is the air on top: breath, cymbals, the scratch of a fingernail.',
      'So that you can compare, the same two bars of <b>Clair de Lune</b> go round and round here, on a grand piano with its lid wide open. All three faders stand in the middle, which means: change nothing.',
    ],
    parts: [
      ['low', 'less or more of the lows', 'bass'],
      ['mid', 'less or more of the middle'],
      ['high', 'less or more of the highs', 'treble'],
      ['midhz', 'which part of the middle MID takes hold of', 'mid pitch'],
    ],
    show: 'eq1',
    // the user's piano rack again (2026-12-31): "We can drop an EQ into that as well. Keeps the sound simple to tell apart". Two bars held, so that every try is heard on the same notes; the grand with its lid open has the most in all three parts
    code: 'HB1.ZY_bCoMwEET_ZZ6XoqLF7q-EPKQaqpgab70R8u8lVSvi0-4Ow5xZhxIsHOoSjK5WrR1jEKb_BUILjglvcET4gHOCBTtP6MAOTd2WP8NkH0UFjk7nnGDqWTT6qU0QM-9pwQzWmBUS9iMiyWYGJjXc9LSr1hlVaHCcEq5qACeXtUllzQy9qmEEJxtR9ytP90datHvIe0kowEKgqGKQ81ISXj9haxESJYklORiDawQLSbjPYwltwCLLKE8pkv4L.1ikz',
    tries: [
      { title: 'Lift it off the floor', text: 'BASS all the way down. The tune hasn\'t changed, but the weight under it is gone. It sounds like a piano coming out of a small radio.', set: { 'eq1.low': -15 } },
      { title: 'Put it in the cellar', text: 'BASS all the way up. Now the lowest notes bloom and cover the rest. If your speakers are small you may hardly notice: they can\'t play what you have just added.', set: { 'eq1.low': 15 } },
      { title: 'Scoop out the middle', text: 'MID all the way down. The piano steps back, as if it stood behind a curtain. It gets quieter too, because most of what we hear is in the middle.', set: { 'eq1.mid': -15 } },
      { title: 'Find the hammers', text: 'MID up, and MID PITCH to 3000 Hz. Now it takes hold of the upper middle, where the knock at the start of each note is. The piano jumps to the front, hard and bright.', set: { 'eq1.midhz': 3000, 'eq1.mid': 12 } },
      { title: 'Listen for the air', text: 'TREBLE all the way up. Listen closely, for it is only a little sparkle on top of the loudest notes. A piano has hardly anything up there, and an EQ can only turn up what is already in the sound.', set: { 'eq1.high': 15 } },
      { title: 'Ring somebody up', text: 'BASS and TREBLE down, MID up a little. Only the middle is left, and Debussy is on the telephone.', set: { 'eq1.mid': 6, 'eq1.low': -14, 'eq1.high': -14 } },
    ],
    more: [
      ['Take away before you add', `<p>If a sound is too dull, the first thought is to turn the TREBLE up. Often it's better to turn the BASS down. The sound gets just as clear, and it leaves room for others.</p>
        <p>That is the secret of a good mix. A guitar on its own may sound thin without its lows. But if a BASS plays along, nobody misses them, and both are easier to hear.</p>`],
      ['How to find an ugly spot', `<p>Does something boom or sting, and you can't say what? Turn MID all the way <b>up</b>, and turn MID PITCH slowly from one end to the other. At one point it gets really unpleasant. That's the spot. Leave MID PITCH there, and turn MID <b>down</b>.</p>`],
      ['What the numbers mean', `<p><b>Hz</b> says how many times a second something swings: few is low, many is high. The lowest note of a piano is about 27 Hz, the A that orchestras tune to is 440 Hz, and a hiss sits at 5000 Hz and above.</p>
        <p><b>dB</b> is how much louder or quieter. 3 is a nudge, 6 is clear, and 15 is as much as this one can.</p>`],
      ['Hear the TREBLE properly', `<p>Put a NOISE, DRUMS or an ACOUSTIC GUITAR with steel strings through it and move the TREBLE again. There is a lot up there, so there's a lot to turn.</p>`],
      ['EQ or FILTER?', `<p>An EQ is for setting once: it balances a sound and then you forget it. A <b>FILTER</b> cuts off everything above or below a point, and is made to be moved while you listen. One is a tailor, the other is a door.</p>`],
    ],
    next: [['puff', 'the one to move while it plays'], ['air', 'a sound that is all highs'], ['comp', 'evens out loud and quiet instead']],
  },
  comp: {
    words: [
      'Imagine somebody with a hand on the volume knob. Whenever the music gets loud, they turn it down, quick as a flash. When it\'s quiet again, they turn it back up. That is a <b>compressor</b>, and it does this many times a second.',
      'Why would anybody want that? Because once the loud moments aren\'t so loud any more, you can turn up the <b>whole</b> thing. And then everything that was quiet comes forward: the ends of notes, the room, the sounds that hid behind the drum. That is why it seems to make things louder and flatter.',
      'You can hear it best when two sounds have to share one. Here DRUMS and a soft chord are put together in a COMBINER, and both go through the compressor. The chord never changes its loudness. Not yet.',
    ],
    parts: [
      ['threshold', 'how loud a sound has to be before the hand moves'],
      ['ratio', 'how far it turns down. 1:1 is not at all'],
      ['attack', 'how quickly it turns down'],
      ['release', 'how quickly it comes back up'],
      ['gain', 'how loud all of it is afterwards', 'level'],
    ],
    show: 'comp1',
    // made for this page (2026-12-31), since the user wasn't sure how to show it off: an even chord and a kick in one compressor, so one hears the chord being pushed down and coming back.
    // Measured: as loud with the first try as without it, but the quiet half comes up by 5 dB, and the chord swells by 8 dB from kick to kick. RATIO 1:1 = it does nothing
    code: 'HB1.ZZJdboMwEITvMs_byOYvyh6gl0A8OGAVBAFknLYI-e6VY5I4zROesXf0zYoNDbjc0DVgNOZ6WSQI9i5AGMGS8AsWhBUsBWECb44wgzf0nQVnhEF_6wEsDnlOmK9j3XqR5oS-q3twlhancP7U_mHQy6iM3g0pE0KrLFges2PhHO1YdTuZ5sEV1DtYUgQwWGW-tH85T8MqsYM-44Idwvz5PSo9vXa006h9myKPehZJRDhdzt2oH4hBxsG-23rLj4JfAuZoen5n-rd22xq9tNPQgD_SjGCU7abbhLJW-YWLgxCSYPSg1XLDl4lzFaEGlyXqVoI2V1WEn2DsCP6iovL5MzzKeTdqGga8ed9odHmGT17AZUW4hM_O34PLPCcpMhKV-wM.avmb',
    tries: [
      { title: 'Put a hand on the knob', text: 'RATIO from 1:1 to 8:1, and LEVEL up to make good what it takes away. Listen to the chord, not to the drums. It ducks under every kick and swells up again behind it. The whole thing has begun to breathe.', set: { 'comp1.ratio': 8, 'comp1.gain': 17 } },
      { title: 'Let the hit through', text: 'ATTACK from 1 to 40 thousandths of a second. The hand is now a little too slow, so the first knock of each drum slips past before it turns down. The drums get their punch back, more than they had before.', set: { 'comp1.attack': 0.04 }, needs: { 'comp1.ratio': 8, 'comp1.gain': 17 } },
      { title: 'Breathe more slowly', text: 'RELEASE to nearly a second. It comes back up so slowly that the next kick is there first. The chord stays further back, and the swelling becomes one long lean.', set: { 'comp1.release': 0.8 }, needs: { 'comp1.ratio': 8, 'comp1.gain': 17 } },
      { title: 'See what it really does', text: 'LEVEL nearly all the way back. It suddenly gets very quiet. This is what a compressor does: it only ever turns down. All the loudness came from turning the rest up afterwards.', set: { 'comp1.gain': 1 }, needs: { 'comp1.ratio': 8 } },
      { title: 'Be gentle', text: 'RATIO at 2:1. This is how it is mostly used: you don\'t hear it working, but drums and chord hold together a little better. Go back and forth between this and nothing.', set: { 'comp1.ratio': 2, 'comp1.gain': 8 } },
    ],
    more: [
      ['Where you have heard it', `<p>Everywhere. Nearly every voice on nearly every record goes through one, so that you understand the whispers and the shouts don't hurt.</p>
        <p>The breathing you hear here is called <b>pumping</b>. It was a mistake once. Then dance music fell in love with it, and now whole songs lean in and out with the kick.</p>`],
      ['Set one in four steps', `<p>First turn <b>RATIO</b> to about 4:1. Then turn <b>THRESHOLD</b> down until you hear that something happens, and a little back again. Then <b>ATTACK</b>: later, if it has lost its bite. Last <b>LEVEL</b>, until it's as loud as before.</p>
        <p>Only then compare it with RATIO at 1:1. If you like it better now, it's really better, and not just louder.</p>`],
      ['The needle', `<p>It shows how much the sound is being turned down at this moment. If it never moves, THRESHOLD is too high. If it never comes back, the sound is being held down all the time, and that makes it tired.</p>`],
      ['On one sound, or on many', `<p>On a single sound it evens it out: a BASS that is sometimes too loud, a voice that wanders. On several together it makes them react to each other, and they become one thing. People call that glue.</p>
        <p>Click MASTER and add a COMPRESSOR there, and the whole mix goes through it. Be careful: a RATIO of 2:1 is plenty.</p>`],
      ['Try it on a finished song', `<p>Put a DISC PLAYER through it, and be rough. You'll soon hear the song flatten and get breathless. A finished track has already been through several of these, so there's not much left to squeeze.</p>`],
      ['PUMP on the DRUMS', `<p>If you only want the ducking, the DRUMS have a knob for it: <b>PUMP</b> pulls all the others down with each kick. It's simpler, but it doesn't bring out the quiet things.</p>`],
    ],
    next: [['drums', 'has a PUMP of its own'], ['combine', 'puts several sounds into one'], ['follow', 'listens too, but turns any knob you like']],
  },
  follow: {
    words: [
      'This module has one ear and four hands. It listens to how loud something is, and while it listens it turns knobs on other modules. Loud: the knob goes up. Quiet: it goes back. So one sound can move another one without knowing it.',
      'An LFO does something like it, but an LFO only counts: up and down, always the same. A <b>VOLUME FOLLOWER</b> reacts. If somebody plays, something happens. If they stop, it stops too.',
      'Here a POLY SYNTH plays slow notes, and a TSALAL MACHINE cuts holes into them. Behind it is a choir from a TEXTURE, so quiet that you can\'t hear it. The FOLLOWER listens to the synth and has a cable to the choir\'s LEVEL. Switch it on.',
    ],
    parts: [
      ['from', 'what it listens to: the whole mix, or one mixer channel', 'listens to'],
      ['sens', 'turn it up for quiet sounds', 'sensitivity'],
      ['rise', 'how quickly it goes up when it gets louder'],
      ['fall', 'how slowly it comes down again'],
      ['amt1', 'how far it turns the knob. To the left: the other way round', 'amount 1'],
    ],
    show: 'follow1', rack: true, top: 13,
    // the user's own rack (2026-12-31): "a texture/choir that rises and falls in volume depending on the rest of the track". Louder than sent, the choir most of all; it listens to the synth's channel instead of the whole mix (there it hears its own choir),
    // and a second cable, to the choir's SPEED, waits at 0
    code: 'HB1.ZVNbjuMgELxLfbciwMYPLrEHsPzBJOShEDtj8GaiyHdfAX5MNj8uut00VdXwwgGqeeFygIIz3xwEn5YgdFCc8APFCE8onhF6qBe8Hk4mlN17--SYCPeQHrQ3UILgOJQkOAGVE1wGlRFcnkCmkiJBGY9wVTzD1Qk4m5HPKGbMZsxnlDMWUOU00awjsUpCwvpTiSiSkoW568fuEAkdjB87A8V2PCursiZo7_X-GjKMlUXOyzIQHp3Xly5k84rVUhAGY412BorvZJGzuiTsz_0Q2m7Ujr21_WMhl6JPemz22V66q4Nq4O5DP3q-s-avsaA1dndjDqButDZ-2kXQcehvsedwcbOaqmSlJBy1tVGMkDnjvCLomw8-72oR18HrjbA99gtbe-x_UxX_XYqVbLR_obpSe-eXrgrbZaLOszrfSEjOOGPVRsA7bbVdOKTo07Gsfh-ohhKyIHxBSS4IZ92doPjWtjNfo9VL2xR9tpWLuIfxfzr7hPLDaOZDtmbzOJa3E6PfzXj-NlZvfqBwstq59e30qTj-EoTknmI7IeM1ukNl09QS9lBNg_2Zg15LFZ9aCjnxnmsJj1i9WRj2hdr1hcx_Qm4TETqF3XGai1Et4QbVtKvPV6hGSqpyYu30Dw.zt6d',
    from: { 'follow1.on': 0 },
    tries: [
      { title: 'Wake the choir', text: 'Switch it on. As soon as the synth plays, voices rise behind it. When it falls silent, they do too, even in the short holes. Nobody plays the choir. The synth does, and doesn\'t know.', set: { 'follow1.on': 1 } },
      { title: 'Let them linger', text: 'FALL to three seconds. The voices still come up at once, but now they take their time to leave. They hang on through the holes and tie it all together.', set: { 'follow1.fall': 3 }, needs: { 'follow1.on': 1 } },
      { title: 'Turn it upside down', text: 'AMOUNT 1 to the left, and the choir\'s own LEVEL up. Now the voices make room when the synth plays, and come out where it leaves a gap. It is no longer a shadow, it\'s an answer.', set: { 'follow1.amt1': -0.9, 'sprout1.level': 0.7 }, needs: { 'follow1.on': 1 } },
      { title: 'Turn two knobs at once', text: 'AMOUNT 2 up. A second cable goes to the SPEED of the choir, so the louder it gets, the higher the voices climb. Each note gives them a push.', set: { 'follow1.amt2': 0.6 }, needs: { 'follow1.on': 1 } },
    ],
    more: [
      ['Plug it in', `<p>There are two ends. First tell it <b>what to listen to</b>: drag a sound into its IN, or turn LISTENS TO. The sound isn't used up by that, you go on hearing it.</p>
        <p>Then tell it <b>what to do</b>: drag a cable from one of its four OUTs to any knob in the rack. Each OUT has an AMOUNT, so one can turn a knob up while another turns one down.</p>`],
      ['Four things to try with your own rack', `<p><b>Drums open a door:</b> DRUMS in, a FILTER's CUTOFF out. Every hit lets some light in.</p>
        <p><b>Room only when it's loud:</b> to the REVERB knob of a channel. Quiet notes stay close, loud ones fill a hall.</p>
        <p><b>Make way for the voice:</b> a voice in, the LEVEL of everything else out, AMOUNT to the left.</p>
        <p><b>Weather:</b> the whole mix in, a NOISE out. When the music rises, so does the wind.</p>`],
      ['RISE and FALL', `<p>Both short: it twitches along with every hit. RISE short, FALL long: it jumps up and sinks slowly, as most things in nature do. Both long: it only notices whether the music as a whole is getting louder. That's good for a slow change nobody can explain.</p>`],
      ['When nothing happens', `<p>Look at the screen. If the line lies flat, the sound is too quiet: turn SENSITIVITY up. If it sticks to the top, it's too loud: turn it down. It should dance between the two.</p>`],
      ['It can hear itself', `<p>With LISTENS TO on the whole mix, it also hears what it has just turned up, and so turns it up more. Sometimes that's lovely, and swells like a wave. If it runs away from you, let it listen to one channel only, as here.</p>`],
    ],
    next: [['lfo', 'turns knobs without listening'], ['env', 'starts a movement on every note'], ['sprout', 'has the choir, and more']],
  },
  ripples: {
    words: [
      'Throw a stone into a pond and a ring runs out over the water. It reaches the near bank first and the far one later, and by then it is weaker. This module does that with sound: whatever you play falls into the water, and every stone its ring touches <b>plays it again</b>.',
      'So it\'s an echo, like the DELAY, but one you can see and arrange. A stone close by answers at once, one far away answers late and softly. Move the stones, and you have written another rhythm.',
      'Here it gets as little as possible: a piano that strikes <b>one single note</b> in every bar, and a bass that keeps it company. The small bubbling is the water itself, one drop on every beat. Everything else will come from the stones.',
    ],
    parts: [
      ['buoy', 'where every ring begins. You can drag it', 'the orange buoy'],
      ['stones', 'new stones lie here: drag one into the water', 'the dish'],
      ['time', 'how long a ring needs to cross the water'],
      ['beat', 'whether the stones wait for the beat'],
      ['back', 'how long the stones go on answering each other'],
      ['mix', 'how loud the echoes are'],
      ['sound', 'what a drop sounds like when it falls in'],
      ['drops', 'how often one falls by itself'],
    ],
    show: 'ripples1',
    // the user's own rack (2027-01-01): "a single piano note into ripple, with bass along for ride". It was sent with the echoes on; here the page switches them on
    code: 'HB1.ZVJLboMwFLzLrF8r_MPgqyAWJLgElRIKVE0Ucffq2SZNmw3zPvZ4GM0NLVx1Q9_CYfGfAoQ1liCMcIJwgcsI1_A9w92wNnPn-dTUN-N5EdgIEy-6ZvXhyiLgNGFRcC_cmoQ2YZlQiL2Qe6G52DZKmvYnoqzYPSsTKkrbhUy-bQY4SRiY5YFv7qdp8HfC1D4zquwv46E5vsNlr6bIisyWhLem9TyQRaEKlRO--3Y98SQrZSlLZQgfPfO9KmFzm5eEdj5PS3iHq3DWaqutYa_OX2MbdnMzdh6uJBw8j6QmDH7sIrs0hMPcd6c1SL2IMNRaGisJ19gaaTVruujwiBHK5FlOuIa-lEIWufo15dAsd0e4frbDiL92rOcx_r0sZCFLwjL00Q9hhRHmwfHFf8r_qZIP1Ln4H6so5ylUb_0abnK4OCoygoqgIxg4RVjyCEWEMoUyS5gIRGIQKh7j7AVMJIJZtq0mHOGqCseTAN22mriUoawJ32H3kCve8Znf6N6XPN7NZja-v8BVNeEjQjL5Ha4yhgpNWb39AA.zgip',
    // the four stones that come later already know their places
    from: { 'ripples1.on': 0, 'ripples1.x5': 0.12, 'ripples1.y5': 0.55, 'ripples1.x6': 0.38, 'ripples1.y6': 0.72, 'ripples1.x7': 0.6, 'ripples1.y7': 0.86, 'ripples1.x8': 0.9, 'ripples1.y8': 0.3 },
    tries: [
      { title: 'Wake the stones', text: 'ON, with AMOUNT turned up. The piano still plays only one note in a bar, but now four stones play it after it, and then pass it on to each other. One note has become a little tune. Watch the ring and listen: a stone lights up as you hear it.', watch: 'stones', set: { 'ripples1.on': 1, 'ripples1.mix': 0.8 } },
      { title: 'Turn the bubbles to something soft', text: 'SOUND from bubble to soft, and DROP LEVEL a little higher. The drops stop popping and start to hum, as if somebody were breathing in time with the piano.', set: { 'ripples1.sound': 6, 'ripples1.drop': 0.2 } },
      { title: 'Throw in four more stones', text: 'Eight instead of four. The gaps between the notes fill up, and what was an echo becomes almost a shower. Drag any stone out of the tray to be rid of it.', set: { 'ripples1.k5': 1, 'ripples1.k6': 1, 'ripples1.k7': 1, 'ripples1.k8': 1 }, aim: 'ripples1.stones', needs: { 'ripples1.on': 1, 'ripples1.mix': 0.8 } },
      { title: 'Make it a lake', text: 'RING TIME from about one second to more than four. The rings crawl, and the last stone answers when you had nearly forgotten the question.', watch: 'stones', set: { 'ripples1.time': 4.5 }, needs: { 'ripples1.on': 1, 'ripples1.mix': 0.8 } },
      { title: 'Let go of the beat', text: 'ON THE BEAT down to nothing. Until now every stone waited politely for the next step. Now each one sounds exactly when the ring touches it, a little early or a little late, the way real water would do it.', watch: 'stones', set: { 'ripples1.beat': 0 }, needs: { 'ripples1.on': 1, 'ripples1.mix': 0.8 } },
    ],
    more: [
      ['Play it with your hands', `<p>This is the best part. <b>Click anywhere on the water</b> and a drop falls in there. On the left the drops are low, on the right they are high, and always on a note that fits.</p>
        <p><b>Drag a stone</b> closer to the buoy and its echo comes sooner. Drag the <b>buoy</b> itself, and all of them change at once. That is a new rhythm in a single move.</p>`],
      ['How it differs from a DELAY', `<p>A DELAY has one distance, and repeats the sound at that distance until it has faded. It's regular, like a clock.</p>
        <p>Here every stone has a distance of its own. So the echoes come in groups, with gaps, and from left and right, depending on where the stones lie. LEFT / RIGHT says how far apart you hear them.</p>`],
      ['RING ON', `<p>When a ring reaches a stone, the stone makes a ring too, and that one reaches the next stone. <b>RING ON</b> is how much gets passed on. At nothing, each stone answers once and that's it. High up, the note wanders round the pond for a long time. It always dies away in the end.</p>`],
      ['What the drops are for', `<p>The knobs in the bottom row, under THE DROP, belong to the drops alone. They are a small instrument of their own: water, bubble, bell, glass, wood and more, with PITCH and LENGTH.</p>
        <p><b>DROPS</b> lets them fall by themselves. Try it on every 3 steps: that doesn't fit into a bar, so the drops keep falling in different places. With DROPS off and nothing plugged in, the pond is yours to play.</p>`],
      ['What to feed it', `<p>The less, the better. One note, one drum hit, one word. Each comes back many times, and a busy tune turns into a puddle.</p>
        <p>Two modules know this pond especially well. When a marble of <b>MARBLES</b> or the ball of <b>PINBALL</b> hits something, and its sound goes through here, the ring starts at the very place where it landed.</p>`],
    ],
    next: [['marbles', 'drops its marbles right into the water'], ['delay', 'does the same with a ruler']],
  },
  fiddle: {
    words: [
      'A fiddle is a violin. The wood is the same, the strings are the same, and only the company is different: a violin sits in a concert hall, a <b>fiddle</b> stands in a barn and makes people dance.',
      'This is a real one, recorded stroke by stroke. What makes it sound alive is the <b>bow</b>. Several notes can share one stroke, others get a stroke each, and between them come the little flicks and slides that nobody writes down. The module does all of that for you.',
      'It plays whatever notes you send it. And it knows four tunes by heart, so it can start the evening alone. Here it plays one of them, slowly, with a BANJO and an UPRIGHT BASS. It\'s late afternoon, and nobody is dancing yet.',
    ],
    parts: [
      ['tune', 'which tune it plays, or only the notes you send', 'tune'],
      ['kind', 'singing: long strokes. Bouncing: short, springy ones', 'bow'],
      ['style', 'Irish or bluegrass: other ornaments', 'style'],
      ['orn', 'how often it flicks or slides into a note'],
      ['slur', 'how many notes share one stroke'],
      ['drone', 'a second string that hums along'],
    ],
    show: 'fiddle1', rack: true, top: 32, drawn: 'the top of the rack you hear',
    code: HOOT, lay: { fiddle1: [0, 0], banjo1: [14, 0], loom1: [0, 16], upright1: [0, 32], crowd1: [16, 32] },
    // a little louder than it was sent, so that one can follow what it does
    from: { ...lull, 'ch1.level': 0.75 },
    tries: [
      { ...KICK, text: 'Let it amble along for a bit first. Then press this: somebody hollers, the TEMPO jumps from 80 to 120, and the whole barn is on its feet. It\'s the same tune. It just stopped being polite.' },
      { title: 'Let the LOOM get into it', text: 'The LOOM has been plugged into the fiddle all along, only switched off. Now it throws its own notes in, and the fiddler has to take every one of them. The BANJO holds on to the tune and the fiddle goes wild over it, with bits of the tune still flashing through.', set: { 'loom1.on': 1 } },
      { title: 'Draw the bow out', text: 'BOW from bouncing to singing. The short, springy strokes grow long, and the notes begin to lean on each other. Most beautiful while it\'s slow.', set: { 'fiddle1.kind': 0 } },
      { title: 'Learn it in Kentucky', text: 'STYLE from Irish to bluegrass, with all the ORNAMENTS. It no longer flicks at notes from above. It slides up into them from below, like somebody grinning.', set: { 'fiddle1.style': 1, 'fiddle1.orn': 1 } },
      { title: 'Now a real jig', text: 'TUNE to JIG, on the fiddle and on the banjo. A jig goes in threes: <i>diddle-dee, diddle-dee</i>. The bass and the crowd notice by themselves and come along.', set: { 'fiddle1.tune': 1, 'banjo1.tune': 2 } },
    ],
    more: [
      ['Feed it extra notes', `<p>With TUNE on one of its own, the fiddle still listens to its NOTES socket, and what comes in there <b>always goes first</b>. The tune waits, and takes over again as soon as there's a gap.</p>
        <p>So you can plug anything into a fiddle that is already playing. A LOOM makes it frantic. A SEQUENCER with only two or three steps lit throws in the same little hook each time round. Or play a few notes yourself on the keyboard, and let go: it picks up the tune where the others are.</p>
        <p>It stays in tune with the band because the LOOM hears which chord the tune is on, and hangs its threads to match. That's its CHORDS switch.</p>`],
      ['How to keep the LOOM on a leash', `<p>All the time is a lot. Switch it on for the last few bars before something changes, and off again. Like that it's a fiddler showing off, and everybody loves it.</p>
        <p>Or let it say less: click the weights at the ends of its threads to pull some of them out. Wherever a note is missing, the tune looks through.</p>`],
      ['Play it with your hands', `<p>Press on the strings and you put a finger there. Move along a string and the note slides.</p>
        <p>Take hold of the <b>bow</b> and draw it to and fro. How fast you go is how loud it gets, and every time you turn round is a new stroke. That's all there is to it, and it takes people about ten years.</p>`],
      ['The four tunes', `<p><b>JIG</b> goes in threes. <b>BREAKDOWN</b> is the fast American one, <b>REEL</b> the fast Irish one, and <b>OLD HILLS</b> is dark and a little lonesome. All of them were written for this fiddle, in the manner of the old ones.</p>
        <p>They follow the KEY and the TEMPO at the top. At 150 and above they go at half the speed, or nobody could follow.</p>`],
      ['Open strings', `<p>A fiddler often lets the string next to the melody sound along. It doesn't move, it just hums. <b>OPEN STRINGS</b> is how often that happens, and only when it fits the chord. Turn it down for a clean line, up for a fiddle that sounds like two.</p>`],
    ],
    next: [['loom', 'gives it more notes than it asked for'], ['banjo', 'knows the same tunes']],
  },
  banjo: {
    words: [
      'Stretch a skin over a drum, put a long neck on it and add strings, and you have a <b>banjo</b>. That\'s why it sounds the way it does: every note is half a string and half a drum. It starts with a snap and is gone almost at once.',
      'Since its notes don\'t last, a banjo player simply plays a great many of them. Three fingers go round and round over the strings, and that rippling pattern is called a <b>roll</b>. The fifth string is shorter than the others, and rings high above everything.',
      'This one was built in the 1920s, and recorded note by note. Send it single notes and it picks them. Send it a chord and it rolls through it for as long as the chord lasts. Here it plays a tune together with a FIDDLE, slowly, before the dancing begins.',
    ],
    parts: [
      ['tune', 'a tune of its own, rolling along, or only what you send', 'tune'],
      ['hand', 'how the fingers go through a chord', 'right hand'],
      ['pace', 'how fast the rolls are', 'rolls'],
      ['ring', 'how long the strings ring'],
      ['tone', 'plucked with bare fingers, or with steel picks'],
      ['fifth', 'how loud the short, high string is'],
    ],
    show: 'banjo1',
    code: HOOT, lay: { banjo1: [0, 0], fiddle1: [22, 0], upright1: [0, 16], crowd1: [16, 16], loom1: [0, 38] },
    from: lull,
    tries: [
      { ...KICK, text: 'Listen to it slowly first, a note at a time. Then press this: a holler, the TEMPO jumps from 80 to 120, and suddenly you hear what all those little notes are for.' },
      { title: 'Leave the tune to the fiddle', text: 'TUNE to ROLL ALONG. The banjo stops playing the melody, listens for the chords instead, and rolls through them underneath. That is what a banjo does for most of the evening.', set: { 'banjo1.tune': 1 } },
      { title: 'Roll twice as fast', text: 'ROLLS from 1/8 to 1/16. Now there\'s a note in every gap, and it ripples like water over stones.', set: { 'banjo1.pace': 0, 'banjo1.tune': 1 }, back: { 'banjo1.tune': 1 } },
      { title: 'Brush it instead', text: 'RIGHT HAND to BRUSHED. A bass note, then a quick stroke across the strings: <i>bum-ditty, bum-ditty</i>. It\'s older than the rolls, and it sounds like a porch.', set: { 'banjo1.hand': 4, 'banjo1.tune': 1 }, back: { 'banjo1.tune': 1 } },
      { title: 'Put on the steel picks', text: 'PICKS all the way to steel, and RING ON up. Bright, sharp and very sure of itself. This one gets heard over any crowd.', set: { 'banjo1.tone': 1, 'banjo1.ring': 0.8 } },
    ],
    more: [
      ['Give it chords', `<p>This is the quickest way to a banjo part of your own. Plug a <b>CHORDS</b> module into its NOTES socket, pick a few chords, and choose a RIGHT HAND. It finds the strings for each chord and keeps rolling until the next one comes.</p>
        <p>Or hold down two or three keys on the keyboard, and it rolls through those.</p>`],
      ['The right hands', `<p><b>AS SENT</b> plays a chord once, as it comes. <b>ROLLS</b> mixes several patterns, so it never gets stuck. <b>FORWARD</b> and <b>BACKWARD</b> run in one direction, in groups of three. Laid over a beat of four, those keep landing in new places, and that is the drive you hear in bluegrass.</p>
        <p><b>BRUSHED</b> is the odd one out: strokes, not picking.</p>`],
      ['ROLL ALONG', `<p>With this it needs no cable at all. It listens to whoever knows the chords in your rack: a FIDDLE with a tune, a CHORDS module, or one of the bands in a box. So you can put a banjo into nearly anything. Try it in a rack where it has no business being.</p>`],
      ['Play it with your hands', `<p>Press on a string along the neck to play that note. Over the round part, hold the mouse button down and drag across the strings to strum. You get whatever chord the rack is on, so it always fits.</p>`],
      ['Habits that help', `<p>A banjo is small and sharp, and it cuts through everything. In a full rack turn it down before you turn anybody else up. If it gets on your nerves, move PICKS towards the bare fingers.</p>`],
    ],
    next: [['fiddle', 'plays the tune while it rolls'], ['chords', 'gives it something to roll through']],
  },
  upright: {
    words: [
      'It\'s taller than most people who play it. The <b>upright bass</b>, or double bass, is the largest of the violins, and in a barn band nobody bows it. It gets plucked, hard, with two fingers.',
      'You may not notice it at first, and that\'s how it wants it. But the low notes tell your feet where the beat is, and they tell everybody else where the tune is going. Take it away, and the whole band seems to float.',
      'This one is a real bass, recorded note by note. It can play the notes you send it, or make a whole line out of a single one. Here it isn\'t told anything. It <b>plays along</b>: it hears which chord the FIDDLE\'s tune is on, and does the rest by itself.',
    ],
    parts: [
      ['tune', 'plays along, plays a tune, or only what you send', 'tune'],
      ['line', 'what it makes of a chord: two notes, or a walk', 'line'],
      ['slap', 'how hard the string snaps back on the wood'],
      ['slide', 'how often it slides into a note'],
      ['long', 'how long the notes ring'],
      ['tone', 'round and dark, or more finger and wood'],
    ],
    show: 'upright1',
    code: HOOT, lay: { upright1: [0, 0], crowd1: [16, 0], fiddle1: [0, 22], banjo1: [14, 22], loom1: [0, 38] },
    from: lull,
    tries: [
      { ...KICK, text: 'Find the bass while it\'s slow: two low notes in every bar, <i>boom</i> and <i>boom</i>. Then press this. A holler, the TEMPO jumps from 80 to 120, and those two notes are what everybody stamps to.' },
      { title: 'Go for a walk', text: 'LINE to WALKING. Now there\'s a step on every beat, and each one leads towards the next chord. The band feels as if it had somewhere to be.', set: { 'upright1.line': 2 } },
      { title: 'Slap it', text: 'SLAP all the way up. The string is pulled so far that it cracks back onto the wood. That\'s a bass and a drummer in one, for a band that can\'t afford both.', set: { 'upright1.slap': 1 } },
      { title: 'Slide home', text: 'SLIDES all the way up, and RING ON as well. It no longer steps from note to note. It leans into them from below and lets them hang, big and lazy.', set: { 'upright1.slide': 1, 'upright1.long': 1 } },
      { title: 'Let it play the tune', text: 'TUNE to OLD HILLS. The biggest one in the room wants to play the melody too. So now three of them play the same tune, one high, one in the middle and one down in the cellar.', set: { 'upright1.tune': 5 } },
    ],
    more: [
      ['The two-beat', `<p>What it plays here is the oldest trick there is. On the first beat comes the note the chord is named after, the <b>root</b>. On the next comes the <b>fifth</b>, a few steps away, which fits just as well and says a bit less. Root, fifth, root, fifth: that's country, polka and half of all folk music.</p>`],
      ['Walking', `<p>A walking bass plays on every beat, and never stays anywhere for long. The last note before a new chord is already right beside it, so when the chord changes, it feels as if it had to.</p>
        <p>It's the sound of jazz, too. Put this one under a PIANO with CHORDS and you're in another kind of bar.</p>`],
      ['A line out of one note', `<p>LINE also works on notes you send. Hold a single key, or plug in a SEQUENCER with one long note per bar, and choose TWO-BEAT or WALKING. You say where, and the bass works out how to get there.</p>
        <p>From a <b>CHORDS</b> module it takes the root and leaves the rest to the others.</p>`],
      ['Play it with your hands', `<p>Press on one of the strings to pluck it. Keep the button down and move along the string, and the note slides with you.</p>`],
      ['This one, or the other BASS?', `<p>The BASS module is a synthesiser: smooth, electric, and as low as you like. Here you hear wood, a finger and a room. If the rack is all wires and lamps, this is a good way to put a person in it.</p>`],
    ],
    next: [['fiddle', 'tells it where the tune goes'], ['chords', 'gives it something to walk through']],
  },
  crowd: {
    words: [
      'Every band sounds better in a room full of people. This module is the people: boots on the floorboards, clapping hands, beer mugs on the table, and somebody at the back who can\'t help shouting. All of it was really recorded.',
      'It\'s a drum kit, in other words, only that nobody brought any drums. And like any real crowd, they aren\'t quite together. One claps a little early, another always late, and because each of them <b>keeps their habit</b>, it sounds like a room and not like a mistake.',
      'When you start this rack, there are only a FIDDLE, a BANJO and a bass, playing slowly for themselves. The crowd is there, but it\'s looking into its beer. You can click the boot or the hands to nudge it. Or press the first thing on the next page.',
    ],
    parts: [
      ['beat', 'what the crowd does by itself', 'beat'],
      ['people', 'how many there are, from one to twelve'],
      ['loose', 'how far apart they land'],
      ['rowdy', 'how often somebody hollers, or the hands run off'],
      ['mugs', 'how loud the mugs are. Boots, hands and hollers have a knob each too'],
      ['room', 'how much of the barn you hear'],
    ],
    show: 'crowd1',
    code: HOOT, lay: { crowd1: [0, 0], upright1: [20, 0], fiddle1: [0, 14], banjo1: [14, 22], loom1: [0, 36] },
    from: lull,
    tries: [
      { ...KICK, text: 'Let the three play for a while first. Then press this. One holler, the TEMPO jumps from 80 to 120, and the crowd is up: BEAT goes to WHOLE BARN, with boots, hands and mugs.' },
      { title: 'Send them all home but one', text: 'PEOPLE down to just one. A single boot and a single pair of hands. It\'s still the same beat, but now it\'s somebody sitting on the porch.', set: { 'crowd1.people': 1 }, needs: { 'crowd1.beat': 5 } },
      { title: 'Pack the barn', text: 'PEOPLE to twelve, and LOOSE well up. The claps smear out into a real crowd, the kind that has had a few.', set: { 'crowd1.people': 12, 'crowd1.loose': 0.8 }, needs: { 'crowd1.beat': 5 } },
      { title: 'Last orders', text: 'BEAT to LAST ORDERS. The hands get a rest, the mugs come down on the table, and everybody wants one more.', set: { 'crowd1.beat': 4 }, back: { 'crowd1.beat': 5 } },
      { title: 'Hoot and holler', text: 'ROWDY and HOLLERS up. Somebody is shouting every few bars now, and at the end of a round the hands can\'t stop themselves. Give it a few bars to get going.', set: { 'crowd1.rowdy': 1, 'crowd1.hollers': 0.7 }, needs: { 'crowd1.beat': 5 } },
    ],
    more: [
      ['Click them', `<p>The boot, the hands, the mugs and the hat are all keys. Click one and you hear it, right in the middle of whatever the crowd is doing. The hat is the holler.</p>`],
      ['Play it with notes', `<p>Plug a SEQUENCER into its NOTES socket and set BEAT to AS SENT. Each step of the scale is one of the four: boot, hands, mugs, holler, and then the same again. So you can write a beat for people the way you'd write a tune.</p>
        <p>An ARPEGGIATOR on it is very silly. You should try it.</p>`],
      ['Why the speed-up works', `<p>You could have started this rack at 120, and it would be a fast tune. Coming from 80 it's an <b>event</b>, because your ears had settled in. Nothing about the tune is different, only what came before it.</p>
        <p>You can do that with anything. Play something slowly for longer than feels right, and then don't glide: jump, on the first beat of a bar. A holler just before it helps.</p>`],
      ['It isn\'t only for barns', `<p>Real hands make machines sound friendlier. Put CLAP ALONG over a techno beat, or STOMP STOMP CLAP under a synthesiser, and turn BARN up until they stand behind it.</p>
        <p>With a tune in the rack it counts the way the tune does, in fours or in threes. Without one, its COUNT switch decides.</p>`],
    ],
    next: [['fiddle', 'gives it a reason to dance'], ['drums', 'brings the drums that nobody brought']],
  },
  riddim: {
    words: [
      'Say <i>rhythm</i> the way it is said in Jamaica, and you get <b>riddim</b>. It means more than the beat, though. A riddim is the whole ground a song stands on: the drums, the bass line, and the chords chopped in between.',
      'And in Jamaica a good one belongs to more than one song. A producer has a riddim that people love, so the next singer gets it too, and the next, and someone who talks over it, and ten years later somebody else again. The bass line is the star. The singers come and go.',
      'This module is such a band: <b>drums, bass, skank and bubble</b>, each in a speaker box of their own. It brings its own riddims along, so you can\'t send it notes. You choose what it plays, how lazily, and how much the engineer is allowed to mess with it.',
    ],
    parts: [
      ['line', 'which riddim: a bass line with its chords', 'riddim'],
      ['beat', 'what the drums do under it', 'beat'],
      ['dub', 'how much the engineer throws people out and into the echo'],
      ['lazy', 'how far behind the beat they lean'],
      ['room', 'how much it steps back while somebody talks'],
      ['weight', 'the bass: a string, or something you feel in your belly'],
    ],
    show: 'riddim1', rack: true, acts: 'dubplate', lay: { cassette1: [0, 0], dub1: [0, 16], riddim1: [0, 32] },
    intro: 'This one takes its time. The first three things happen by themselves, one after the other, because each needs the one before: nobody can cut up a tape they haven\'t heard. Give it about half a minute.',
    // the user's own rack (2027-01-01), without the recording that was in its DUB VOICE: here it listens to the tape itself, every time
    code: 'HB1.bY_BCoMwEET_Zc57aFqFsr8SclCTorSpJSo9hP33slWJhZ4yA_tmJhkebDMGD0bXTFOY52BAmA8ehCfYEEZwFsILnJFCeIArEdpov7Q76Jf2h0EfmjSB7bHCuD3qlsYINiUqDd4PcU9b3b8RIo7Qga1F1xtQFkcqz0VevtIR3uvZ4YuK6NE2XDG1pVxpRXW5I8T12frvYFvXdK3o5OQD.ux28',
    from: { 'cassette1.on': 0, 'dub1.on': 0, 'riddim1.on': 0, 'riddim1.bass': 0, 'riddim1.skank': 0, 'riddim1.bubble': 0 },
    tries: [
      { act: 'tape', aim: 'cassette1.on', title: 'First, the tape', text: 'The TAPE PLAYER plays a speech from 1921. The man speaking is Marcus Garvey, from Jamaica. A cable takes his voice down to the DUB VOICE, and that one is listening.' },
      { act: 'cut', aim: 'dub1.on', title: 'Then, the cut', text: 'It needs a moment to find where every word begins and ends. Then it plays them as if they were drums: on the beat, out of order, and off into the echo.' },
      { act: 'drop', aim: 'riddim1.bass', title: 'And now, the riddim', text: 'A roll on the timbales, and the band drops in underneath. The words haven\'t changed. But now they have somewhere to stand.' },
      { title: 'Pull up!', text: 'When a crowd loves a tune, they shout until the record is wound back and starts again from the top. The PULL UP key does just that. Best used when it\'s going well.', press: 'pull', aim: 'riddim1.pull', set: {} },
      { title: 'Same words, other riddim', text: 'RIDDIM from HARBOUR to LANTERN. The bass finds another line, the chords turn from minor to major, and the same old speech is suddenly in a good mood.', set: { 'riddim1.line': 4 } },
      { title: 'Let the engineer loose', text: 'ECHO and DUB nearly all the way up. Somebody at the mixing desk now throws players out for a few bars and lets them back in with a splash of echo. Give it eight bars or so.', set: { 'riddim1.echo': 0.9, 'riddim1.dub': 0.85 } },
      { title: 'Get them marching', text: 'BEAT from ONE DROP to STEPPERS. One drop leaves the first beat empty, which is why it sways. Steppers puts a kick on every single beat, and nobody stands still.', set: { 'riddim1.beat': 2 } },
    ],
    more: [
      ['Who does what', `<p>The <b>bass</b> carries the tune. In this music it isn't at the bottom of things, it's in front.</p>
        <p>The <b>drums</b> leave out what you expect. In ONE DROP the first beat stays empty, and the kick falls on the third.</p>
        <p>The <b>skank</b> is the short chop of the guitar in between the beats. The <b>bubble</b> is an organ that fills the gaps around it, so quietly that you may only notice it when it's gone.</p>
        <p>Click on a speaker to take its player out. Click again and they come back with a splash.</p>`],
      ['How dub was born', `<p>In the 1950s the dances in Kingston were outdoors, with records and walls of loudspeakers: the <b>sound systems</b>. They competed fiercely, and each wanted music that nobody else had.</p>
        <p>The story goes that in the late 1960s a man called Ruddy Redwood had a record cut for his sound system, and the singer was left off by mistake. He played it at his dance all the same, with somebody talking over the empty places, and the crowd loved it. Soon many singles had such a <i>version</i> on the back.</p>
        <p>Then came <b>King Tubby</b>, who knew his way round amplifiers and transformers, and ran a sound system of his own. He took finished songs and played the <b>mixing desk</b> as if it were an instrument: voice out, bass alone, one word into the echo, everything back. That's <b>dub</b>. Nearly every remix since then owes him something.</p>`],
      ['The man on the tape', `<p><b>Marcus Garvey</b> was born in Jamaica in 1887, and called on Black people all over the world to stand together and be proud of where they came from. Hardly any recording of his voice exists. This one was made in New York in July 1921.</p>
        <p>Reggae never forgot him. The singer Burning Spear named an album after him in 1975, and a year later it came out again as dub. Its title: <i>Garvey's Ghost</i>. So a rack that turns his voice into dub is in good company.</p>`],
      ['Put your own voice in', `<p>The DUB VOICE has a big TALK key. In your own rack, with nothing plugged into its IN, it listens to your microphone instead. Hold the key, say a sentence, let go, and you're the one in the echo.</p>
        <p>The band hears it coming. MAKES ROOM is how far it steps back while somebody talks, so the words stay clear.</p>`],
      ['Take the band apart', `<p>You can't send this band notes, but you can take people <b>out</b> of it. Beside every speaker is an OUT. Plug a cable into the bass, and it leaves the band's mix and gets a mixer channel to itself, or a DRIVE, or whatever you like.</p>
        <p>Others can follow it, too. A SEQUENCER with FIT on, a LOOM or a BANJO that rolls along all listen for its chords and play what goes with them. A banjo in a reggae band? Nobody can stop you.</p>`],
    ],
    next: [['dub', 'gives it somebody to back'], ['cassette', 'has nine more old voices']],
  },
  ethio: {
    words: [
      'Addis Ababa, the capital of Ethiopia, around 1970. By day the best horn players in town belong to the bands of the army, the police and the emperor\'s bodyguard. By night they change their clothes and play jazz, soul and funk in the clubs.',
      'What they play sounds like nowhere else, because the melodies stay Ethiopian. They use old scales of only <b>five notes</b>, and the steps between those notes are uneven: some tiny, some wide. Put electric bass, organ and saxophones under that and you have <b>Ethio-jazz</b>. It\'s smoky, a little crooked, and it always seems to know something you don\'t.',
      'This is such a band in a box: <b>drums, bass, organ, vibraphone and horns</b>. It brings its own tunes, so you can\'t send it notes. But you choose the tune and the beat, you decide who gets a solo, and you can sit in with them. The long bars in the middle are a vibraphone, and it\'s yours whenever you want it.',
    ],
    parts: [
      ['tune', 'scale, chords, bass line and melody, all in one', 'tune'],
      ['beat', 'what the drums do', 'beat'],
      ['solo', 'how much of the time somebody improvises'],
      ['who', 'who does it: in turn, or always the same one', 'solo by'],
      ['sound', 'who plays the chords: organ, electric piano or wah guitar'],
      ['wear', 'how long the tape has been lying in a drawer'],
    ],
    show: 'ethio1', rack: true,
    // the user's own rack (2027-01-01): the drums leave through BEAT REPEAT and GLITCHER, the bass through a PITCH SHIFTER. Here both effects wait, so that one hears the band as it is first
    code: 'HB1.bZHdboMwDIXf5VxbFeFvkFdBXFDIIBrQiKRqO8S7Tw5ltGyKlBzH_mwnntFAFjN0AwnlOn0RILjNAGGEFIQ7ZEB4-P0COS8Ew8dCT3ZSRlVug1frLx2-47D6W0EmhF6Nret8sHWPXnn1WTUKMjhFKS-xF2t77epuK7Za_xTL34sZfVe99QnDLMzYbeupYpaJeroOZ-tlp9v1TtXdhQGRpVmaRQyoUU38D6dAxCIWYb63ZV67MsemRO67EvnhB0tCDVkU8Oy8lMQy2mXsZUm4-bD98bxzyDo32UzXwYJ-R8Eus8dG_mKf05bnJcO5spzAHB2ej8E9WMiiJAzr8XzIF2SRJPQRUFAuPw.e2hn',
    from: { 'pitch1.mix': 0, 'repeat1.chance': 0, 'glitch1.on': 0 },
    tries: [
      { title: 'Give the bass a shadow', text: 'The bass has a cable of its own, down to the PITCH SHIFTER. MIX to the middle, and every note gets a second one, seven half steps higher. One bass player, two basses, and the line starts to sing.', set: { 'pitch1.mix': 0.5 } },
      { title: 'Trip up the drummer', text: 'The drums leave through the BEAT REPEAT and then the GLITCHER. CHANCE all the way up, and on the last beat of every bar they get stuck and stutter, faster and faster. The GLITCHER adds small bleeps on top, on the notes of the band\'s own chords.', set: { 'repeat1.chance': 1, 'glitch1.on': 1 } },
      { title: 'Hear another old scale', text: 'TUNE from COFFEE SMOKE to OLD RADIO. That\'s a scale called anchihoye. Two of its notes sit right beside others, and it never quite tells you where home is.', set: { 'ethio1.tune': 3 } },
      { title: 'Ask for a solo', text: 'The green SOLO key. From the next bar on, the next player improvises for eight bars. Listen how it goes: a small idea, the same idea a little changed, a climb, and a landing. Press it again for somebody else.', press: 'solokey', aim: 'ethio1.solokey', set: {} },
      { title: 'Take over the vibraphone', text: 'The key beside the bars sends the player for a coffee. Now run your mouse along them, or strike one at a time. They\'re tuned to the scale of the tune, so nothing you hit is wrong.', set: { 'ethio1.vibes': 0 } },
      { title: 'Move to a louder club', text: 'BEAT from SIX-EIGHT to FUNK, with the wah guitar instead of the organ. The slow lope is gone. Now it\'s late, it\'s hot, and somebody has pushed the tables aside.', set: { 'ethio1.beat': 1, 'ethio1.sound': 2 } },
    ],
    more: [
      ['Five notes and a name', `<p>The Ethiopian scales have names, the way people do. A scale is called a <b>qenet</b>, and there are four main ones, some of them with a brighter and a darker version. You find all four on the TUNE dial.</p>
        <p><b>Tizita</b> is the most loved. The word means memory, or longing, and it's also the name of a whole kind of song: about somebody who isn't there. COFFEE SMOKE is the dark one, HIGHLAND RAIN the bright one.</p>
        <p><b>Bati</b> is in BLUE TAXI and EUCALYPTUS. <b>Ambassel</b> is in LION GATE, and it's solemn. <b>Anchihoye</b> is in OLD RADIO, and it's the strange one.</p>
        <p>The tunes themselves were written for this module.</p>`],
      ['How the horns got there', `<p>In 1924 Ras Tafari, who later became Emperor <b>Haile Selassie</b>, visited Jerusalem. There he heard a brass band of forty Armenian boys, orphans who had survived the genocide. He took them home with him to be the royal band. In Ethiopia they are remembered as the <i>Arba Lijoch</i>, the forty children.</p>
        <p>They helped to bring brass to Ethiopian music, and their conductor, Kevork Nalbandian, even wrote the country's anthem. Bands of the army, the police and the bodyguard followed. Decades later their musicians were the ones who filled the clubs.</p>`],
      ['The man with the vibraphone', `<p><b>Mulatu Astatke</b> went abroad to study, and was one of the first Africans at the Berklee school in Boston. There he found the vibraphone, and the idea of his life: to put the old Ethiopian scales together with jazz and Latin rhythms. He called it <b>Ethio-jazz</b>.</p>
        <p>If you like this module, look for his record <i>Mulatu of Ethiopia</i> from 1972. It's the real thing.</p>`],
      ['How it stopped, and came back', `<p>In 1974 the emperor was overthrown by soldiers. Under the military government that followed, there was a curfew at night for years, and music was censored. You can't have a night club without a night.</p>
        <p>From 1997 on a series of records called <i>Éthiopiques</i> brought the old recordings back, and people all over the world fell for them. Turn OLD TAPE up, and you hear roughly what they heard.</p>`],
      ['Take the band apart', `<p>You can't send this band notes, but every player has an OUT. Put a cable in, and that player leaves the band's mix and goes wherever you like, while the band plays on.</p>
        <p>That's what happens here with the drums and the bass. The rest is still the old club, so you can be quite rude to those two before anybody complains. Try the horns through a DELAY, or the organ through a TREMOLO.</p>`],
      ['Who can play with them', `<p>The band tells the rack which chord it's on. A LOOM can follow that, and so can the GLITCHER: that's why its bleeps fit.</p>
        <p>There's one more key you should know. <b>BREAK</b> gives you one hit from everybody, then silence, until the drums roll back in. Wait for a good moment.</p>`],
    ],
    next: [['repeat', 'makes the drummer stumble'], ['dub', 'gives them a voice to make room for']],
  },
  chicha: {
    words: [
      'At first this one can sound like five people talking at once. They are, and that\'s the trick: everybody speaks in the gaps the others leave. Once you\'ve heard them one at a time, you can\'t hear the chaos any more, only the machine.',
      'This is <b>chicha</b>, also called Peruvian cumbia. Around 1970 bands in Peru took <b>cumbia</b>, a dance from the Caribbean coast of Colombia, added melodies from the Andes, and played it all on electric guitars with the pedals of a psychedelic rock band. Surf music, if the nearest beach were in the jungle.',
      'The module is such a band: <b>hand drums, a scraped gourd, bass, organ and guitar</b>. It brings its own tunes, so you can\'t send it notes. Click a player to send them out or call them back. And the guitar is yours if you want it: its neck lies across the middle, ready to be played.',
    ],
    parts: [
      ['guiro', 'the scraped gourd: a click takes a player out, another brings them back', 'the players'],
      ['tune', 'melody, chords and bass line, all in one', 'tune'],
      ['groove', 'which drums, and how they drive', 'groove'],
      ['fuzz', 'one of four pedals under the guitar', 'pedals'],
      ['solo', 'how much of the time somebody improvises'],
    ],
    show: 'chicha1', rack: true,
    // a rack of my own (2027-01-01; the user: "chicha is least known to me and somewhat chaotic sounding, could you take the reins"): the band comes in one by one, then goes up into the mountains, where a flute joins. Their changes come as a code
    code: 'HB1.bZLNboMwEITfZc6rCEKcpvsEvfXWC-JgwAVUAoltihLkd69sfpJIve0snm8WryeU4HRCU4JR1E1RyxgEuykQOnBM6MGTI1zAE3pdye6rb8OHamis1EFFO3EimL7twREhH8zNNxPC93C_f_SjV3tBaNWvCuePJ-doibdanddwX_8bXaqLrYOTMDalr-MHIpedGXSzUhb5LyjXSs4kQTgr1ZVhOIIpZKteqEZdV6JR1xcarNSVss_Ra4CWVoVraFVX-aQToZp7u3eCiUPHJOAjwRzAB4IR4IRgjrN6A4vHGJ3Kh3Zbz6xehxmV_ezaG9jqQS1zOJcRCnCaoqhj0OQy8uX-USagaV1JvIv2wmUZYVw865vwbn9-XZNHeP105x41I4OJwzvx8waLhxpwuv1IRjiD02xbzA84FYLiKKIoc38.g22q', lay: { chicha1: [0, 0], seq1: [0, 20], trem1: [21, 20], bansuri1: [0, 34] },
    from: { 'chicha1.drums': 0, 'chicha1.bass': 0, 'chicha1.organ': 0, 'chicha1.guitar': 0, 'seq1.on': 0 },
    intro: 'What you hear now is one dried gourd with grooves in it, and a stick. <b>Chhh</b>-chk-chk, <b>chhh</b>-chk-chk. Everything else hangs on that. Let the others in from the top.',
    tries: [
      { title: 'Let the bass in', text: 'One long note, then two short ones: doom, dum-dum. It\'s the same shape the gourd is scraping, only with your stomach. If you want to dance, this is the one to listen to.', set: { 'chicha1.bass': 1 } },
      { title: 'Now the drums', text: 'Congas, timbales and a cowbell. The bell sits on the beat, and the hands play around it.', set: { 'chicha1.drums': 1 } },
      { title: 'Now the organ', text: 'Short stabs, always between the beats, never on them. That\'s the lift. It has a cable of its own to the TREMOLO, which swings it from left to right, so you can always tell where it is.', set: { 'chicha1.organ': 1 } },
      { title: 'And here comes the singer', text: 'There isn\'t one. In this music the guitar sings: it slides into its notes and gets a second voice further on. Now all five are in, and you know every one of them.', set: { 'chicha1.guitar': 1 } },
      { title: 'Step on the pedals', text: 'FUZZ makes the guitar buzz, WAH makes it talk. The song is the same, but the river has turned purple.', set: { 'chicha1.fuzz': 1, 'chicha1.wah': 1 }, needs: { 'chicha1.guitar': 1 } },
      { title: 'Go up into the mountains', text: 'TUNE to HIGH ROAD and GROOVE to GALLOP. The rolling turns into a trot, and a SEQUENCER wakes up a bamboo flute. The flute is a BANSURI and comes from India. Up here nobody has asked for its papers.', set: { 'chicha1.tune': 4, 'chicha1.groove': 2, 'seq1.on': 1 }, needs: { 'chicha1.guitar': 1 } },
    ],
    more: [
      ['Why it isn\'t chaos', `<p>Say this out loud, evenly: <b>ONE</b> and two and <b>THREE</b> and four and. The bell and the big drum take the numbers. The organ takes every "and". The bass takes a number and leaves you two quick steps to get to the next one. The gourd runs underneath and holds it all together.</p>
        <p>So hardly anybody plays on top of anybody else. If you get lost, click players away until only the gourd is there, and start again. There's no shame in it. That's what it's there for.</p>`],
      ['Where cumbia comes from', `<p>Cumbia grew up on the <b>Caribbean coast of Colombia</b>, where African and Indigenous people lived side by side. It was a dance first: drums, shakers, and long flutes made of cactus. How exactly it began, nobody can say for sure.</p>
        <p>From there it went travelling, and every country it came to made its own. This one is Peru's.</p>`],
      ['The guitars of the jungle', `<p>In the 1960s <b>Enrique Delgado</b> and his band <b>Los Destellos</b> in Peru put electric guitars and fuzz pedals into cumbia. Bands in the Amazon had their own way with it.</p>
        <p><b>Juaneco y su Combo</b> came from the river town of Pucallpa, and played in cotton tunics and feathers, dressed like their Shipibo neighbours. <b>Los Mirlos</b> come from the jungle too, where bands liked to imitate its birds. They're a fine place to start listening.</p>`],
      ['Why it is called chicha', `<p><b>Chicha</b> is a drink made from fermented corn, and it was sacred long before it was a kind of music.</p>
        <p>In the twentieth century very many people moved from the Andes down to the capital, Lima. They brought their own music, the <i>huayno</i>, and mixed it with cumbia. Some people in the city used "chicha" as a sneer, for anything those newcomers made. The newcomers kept dancing. In the 1980s bands like <b>Los Shapis</b> could fill a stadium with it.</p>
        <p>Their concerts were announced on hand-made posters in fluorescent pink, green and yellow. That's where this module got its colours.</p>`],
      ['Take the guitar yourself', `<p>Press the <b>PLAYS</b> key on the module and the guitarist sits down. Now press on the neck. Move along it to slide, up or down to bend. Every fret is a note of the tune, so you can't hit a wrong one.</p>
        <p>The pedals are under your fingers too. ECHO and FUZZ together forgive nearly everything.</p>`],
      ['Take the band apart', `<p>The band takes no notes, but every player has an OUT. Put a cable in, and that player leaves the band's mix. Here only the organ does, for its TREMOLO. The guitar likes a CHORUS or a DELAY, and the gourd in a BEAT REPEAT becomes a small insect.</p>
        <p>Turn <b>SOLOS</b> up and guitar, organ and drums take turns to improvise. <b>BREAK</b> stops them all for a moment, except the gourd, which gets one word in.</p>`],
    ],
    next: [['ethio', 'another band with a world of its own'], ['trem', 'swings the organ from side to side']],
  },
  delta: {
    words: [
      'A man on a porch with a guitar, some time around 1930. He has a piece of glass on one finger, often it was the neck of a broken bottle, and he doesn\'t press the strings down. He lets the glass <b>slide</b> along them. That\'s why the guitar can moan, beg and answer back like a voice.',
      'This is the <b>delta blues</b>, from the cotton country of Mississippi. The people who made it were Black farm workers, the children and grandchildren of enslaved people, who picked other people\'s cotton for very little. In the week they worked. On Saturday night somebody brought a guitar.',
      'One man is the whole band here: the <b>glass</b> sings, the <b>thumb</b> plays the bass and the <b>boot</b> keeps time on the boards. A friend with a harmonica waits by the door. He knows his own songs, so you can\'t send him notes. But you can make him sadder, get him on his feet, or borrow his glass.',
    ],
    parts: [
      ['sorrow', 'how sad he is: the most important knob here'],
      ['feel', 'what his thumb and his boot do'],
      ['form', 'when the chords change'],
      ['guitar', 'steel, which barks, or wood, which is rounder'],
      ['talk', 'how often he plays a line, and how much he leaves unsaid'],
      ['harp', 'the friend with the harmonica', 'harmonica'],
    ],
    show: 'delta1', rack: true, top: 32,
    // the user's own rack (2027-01-01): DELTA BLUES as it comes, and a robot who has the blues: a SINGER with their words through HARMONIZER, TSALAL MACHINE and DELAY. It's "a bonus at the end, not something that's overriding everything", so it is silent until the last try
    code: 'HB1.dVPBrpswEPwVay69uAg7gQf-gEqVKvXQQ1UhDk5wANXgyDjNoxH_XtlASJoWS2h3vZ7xzq5vqCCKG9oKApXSTjJQuNUBRQ_BKN4hYoox_A3EbaI4Q9zQSHuGYNNEF4yh7WtlV5DZe0Vh-QyDq7HVAIHvSmvy-UNHTkrptq-J0VVEPv3HIb25RuRLe1KkHUitnPMbgyFVW7dO6nmfkIiQb2Y-TaLI208JEfmhZBMRrNUMvTxDxFG-z_yiOFglXeNDyT7Lc4rBKVmNIYelaZpmFJ0xFQSnsM3omi6Y2phzqFirHiKhGI5SKwiW-dAvpQPkLvNr0-7YeDVW7WbvVbsdX7Rz0tbKPWh-L2MjM0cH8fGhP420nenb31uPtsgr1z5ZuBol7QBRbP3l5Uo3mosvJ-WMM86faj1Z4wXZ6N0gtdQr9ew90rJAm-TPUyYh3jhLKQ4QO5bzmKKRff00eL06XPR9emfvtaC33Tp4yn3t9Qjh7EUtPBtYpbQcH16CHB-hePLPW1p1VtINQYskjuOYUXTte_Df_JdPU0lxhCgKHBsGeptK6k2-mbtglhTXkHZ_kj7fZ9xv5lN94K-GLvr6ne0pegYf2dRfYDxRaOuqXknRQRTlvbKfEEWS0GxP43L6Aw.o96q',
    from: { 'delta1.harp': 0, 'singer1.loop': 0, 'chords1.on': 0 },
    intro: 'Take your time with this one, because he does. He plays a line, he answers himself further down, and then he leaves a hole. Don\'t fill it. The hole is part of the song.',
    tries: [
      { title: 'Make him cry', text: 'The blue CRY key. On the next beat the glass goes all the way up and shakes there. If he\'s allowed only one note tonight, it\'s this one.', press: 'cry', aim: 'delta1.cry', set: {} },
      { title: 'Break his heart', text: 'SORROW most of the way up. He plays fewer lines and longer slides, his hand shakes deeper and slower, and he comes in behind the beat, like somebody who had to swallow first.', set: { 'delta1.sorrow': 0.92 } },
      { title: 'Get him on his feet', text: 'FEEL from SLOW DRAG to HILL STOMP. The same man, the same guitar, but now the boot means it. The blues was never only for crying. People danced to it all night.', set: { 'delta1.feel': 2 } },
      { title: 'Ask the friend in', text: 'The harmonica. He doesn\'t play over the guitar, he breathes in the holes it leaves. That is good manners, and it\'s also most of what there is to know about playing with others.', set: { 'delta1.harp': 1 } },
      { title: 'Borrow the glass', text: 'The SLIDE key takes the glass out of his hand, while his thumb and his boot go on. Press on a string to pick it, move along to slide, hold still and it shakes. Come to a note from a little below. Arriving late is the style.', set: { 'delta1.slide': 0 }, watch: 'neck' },
      { title: 'One more, for the robot', text: 'There\'s somebody at the end of the porch who has the blues too. A SINGER, with a choir of itself from a HARMONIZER, and a machine that eats holes in it. He\'s feeling old. Life is getting so digital now.', set: { 'singer1.loop': 1, 'chords1.on': 1 } },
    ],
    more: [
      ['Twelve bars and three lines', `<p>Most blues songs are built the same way, and once you know it, you'll hear it for the rest of your life. A verse has <b>three lines of four bars</b>. You sing a line. You sing it again, in case somebody wasn't listening. Then you say what comes of it:</p>
        <p><i>My robot's got the blues, and it don't know what to do.<br>I said, my robot's got the blues, and it don't know what to do.<br>I turned it off and on again, now it sings them all to you.</i></p>
        <p>Each line only takes half of its four bars. In the other half the guitar answers. He does all of it with the glass: his first two lines begin with the same words, and the third says something new. Three chords are enough. Once round takes a little more than a minute here.</p>`],
      ['The note between the notes', `<p>Listen for a note that sounds a bit sour and exactly right. It's the <b>blue note</b>, and it lies in the crack between two keys of a piano. A piano can't play it. A voice can, and so can a glass on a string, since it may stop anywhere.</p>
        <p>With SORROW up, he pulls it a little lower.</p>`],
      ['A knife at the railway station', `<p>Around 1903 the bandleader <b>W. C. Handy</b> was waiting for a train at Tutwiler, Mississippi. Beside him sat a man who pressed a knife on the strings of his guitar and sang about the place where two railway lines cross. Nobody knows who he was. Handy later made that line famous in a song of his own, and the blues went out into the world.</p>
        <p>Children in the South often began with less than a guitar: one wire, nailed to the wall of the house, and a bottle to slide on it. It's called a <b>diddley bow</b>.</p>`],
      ['Why the guitar is made of steel', `<p>Before there were amplifiers, a guitar was simply too quiet. In the 1920s somebody put metal cones inside one, like small loudspeakers that need no electricity. It was meant to be heard over an orchestra, but it was just what a man needed who played alone against a room full of dancers.</p>
        <p>The switch GUITAR changes between that one and a wooden one.</p>`],
      ['About the devil', `<p>You may have heard that <b>Robert Johnson</b> met the devil at a crossroads at midnight, and sold him his soul to play like that. He never said so. It was told about another man first, <b>Tommy Johnson</b>, and it stuck to Robert only after he had died, at 27.</p>
        <p>He probably practised. But that's a hard thing to put into a song.</p>`],
      ['Where it went', `<p>Millions of Black Americans left the South for the cities of the north. <b>Muddy Waters</b> went from a plantation to Chicago in 1943, found that nobody could hear him in the noise of the bars there, and changed to an electric guitar. A great deal of rock music comes from that.</p>
        <p>One went further. A slide guitar piece by <b>Blind Willie Johnson</b> from Texas, <i>Dark Was the Night, Cold Was the Ground</i>, is on the golden record of the Voyager spacecraft. It has no words, only humming and the glass. It's the loneliest thing we know how to say, and it's out between the stars now.</p>
        <p>Start with that one. Then <b>Charley Patton</b>, <b>Son House</b> and Robert Johnson.</p>`],
      ['Take him apart', `<p>Glass, thumb, boot and harmonica each have an OUT. Put a cable in, and that one leaves the porch for wherever you like. The glass through a long REVERB is a whole film by itself. The boot can do without the rest: put it under anything.</p>
        <p>The robot isn't part of the module. It's a SINGER, and you can write it other words. It has plenty to complain about.</p>`],
    ],
    next: [['singer', 'write it a sad line of your own'], ['fiddle', 'from the same makers, for a happier porch']],
  },
  industrial: {
    words: [
      'Listen to a factory from outside at night. Something heavy falls every second or so, steam goes off, and somewhere a motor hums a note nobody chose. Now imagine a band that hears that and thinks: yes, that\'s our drummer.',
      'That is <b>industrial</b> music: machines, scrap metal and guitars driven far too hard, and somewhere in the middle of it a person. It sounds angry, but it\'s made with great care. Every bit of the dirt was put there on purpose.',
      'Eight <b>furnaces</b> stand in a row here, one for each layer: drums, bass, guitars, machine, scream, piano, drone, and an empty one for a sound of yours. How many of them burn depends on one wheel, the <b>PRESSURE</b>. The band plays by itself and takes no notes from you. But you\'re the one at the wheel.',
    ],
    parts: [
      ['pressure', 'how many layers are in, and how hard they push'],
      ['cut', 'hold it: everything stops but the piano and the hum'],
      ['style', 'fast and mechanical, a slow wall, or a slow decay'],
      ['build', 'lets the pressure climb by itself'],
      ['dirt', 'how hard it\'s all driven'],
      ['yoursVol', 'the empty furnace: plug any sound into IN', 'yours'],
    ],
    show: 'industrial1', rack: true, top: 32,
    // the user's own rack (2027-01-01), sent as the peak it builds into. The page begins at the other end: the piano and the hum, by hand; the last try is the rack exactly as sent
    lay: { industrial1: [0, 0], swarm1: [0, 19], captive1: [0, 33], singer1: [0, 49], seq1: [0, 62], glitch1: [0, 75], wreck1: [0, 86], choir1: [0, 100], chords1: [0, 114], comp1: [22, 114], nebula1: [0, 127] },
    code: 'HB1.bVXLsqMgEP2VVG9mw7UAFQ3bWc03pLLgKvdKRSUDJJlMyn-fanzFZLQqJTR9-hzoQx5Qgzw8wNQgwZv-WzsGBMIyAgI9SEbgD0hK4A6SpQQsyAfcrKs9SGh029rd-Huzrq3HbxgInHGdN381SJqkaVmWZU7A9-ocMT-dVqHBWMFpQQsCPmhV32OwaqxxGMsZZZQR6KytQaYEWmvHfFsFkB9sGMisQP9e6Ovf79zpRD0o963DRrJqvQV5gEqdg7lqBseZ_5cJEcUzkJyAT8dRFrn4AhkQ8PsxyOi0lk3zjM8faazv2ZTIcpBipb7UHelPw3cJXLxs_68f3a611UnXu8s52f1U_Y-w80H19c6EZAcEGq2cR22mry8-OKNaJs9G9RZItsi8WlPpKEJftbuDzAi45h6aLn7eTDwpAqFxVgU8GMYEE6wk8OUsLlrFPBWa9Kwz75IyPkpaGibcWz02yMW09Qb5uzWhambUcfSOKNgW8Wz-6NaP-185hTmSJmWKT06gcpfucw7rPqqna82b09VpLhkH7xWLFw2fyiNgIvb47p_OGdt6OeXY429gpdiC3dRVRytkZXyQpopbtMF1tX8Cxu54Ny99s8BEaK51Mv3osm8Vom0zuqf76M2p5ugEQcDzccvS2CBoCL7y6fXnpVUzn3H0zCcd-cy3yVT-yco35brFzDj4jxr-cs4auTMCtbO9jqsuvVZeb46zst152SfbnZ9xOd9u0wwcGqd9Y7EZPzhNUprSlIBTwViQPBF5mQtOQIWgqlP0RpFymjMCTrcTgyTn-4KLArfW9JhW8IIXbBiOBCqQhwPEzn5Aq6-6jRllTnNeDEeCMb6JCV6mdA6l27QsF2lWTrFsEysEzUvOpli-zROcFXSOiW0eo_uinOsVQB7D8UjgFnmv1ygqiEvW6wyJ49RqXeSLM4uxkAhOPF9Qtbt02MFz2mu8U1VjerwhJ5iXBRE2i7NrL6KqUcHkwqfcpeNQHmrDO_NIoIt_C7FpjrN5xvZKcoGvGAicQB7ynJQZocfhHw.qo8i',
    from: { 'industrial1.build': 0, 'industrial1.pressure': 0.08, 'wreck1.on': 0, 'swarm1.on': 0, 'captive1.on': 0, 'captive1.guest': 0, 'singer1.loop': 0, 'seq1.on': 0, 'chords1.on': 0 },
    intro: 'A worn piano and a hum. It could almost be a quiet evening. Remember this piano: later it will be the only thing you want back.',
    tries: [
      { title: 'Open the door for a moment', text: 'The BURST key. The next bar comes at full pressure, all of it at once, and then the door falls shut again and the piano plays on as if nothing had happened.', press: 'burst', aim: 'industrial1.burst', set: {} },
      { title: 'Light the first fires', text: 'PRESSURE to about a third. The machine starts to stamp and hiss, and the drums fall in with it. The piano is still there, but now it has to live next to a factory.', set: { 'industrial1.pressure': 0.36, 'wreck1.on': 1 } },
      { title: 'All the way up', text: 'PRESSURE at 90%. Bass, two walls of guitar, and on top an amplifier that screams at itself. Did you hear the piano leave? It goes just before the guitars arrive. Nobody says goodbye to it.', set: { 'industrial1.pressure': 0.9, 'wreck1.on': 1 }, slow: 5000 },
      { title: 'Crack a window', text: 'A SWARM: one crack in a pane of glass, then another, then more than you can count. After sixteen bars the whole pane goes. It takes about three quarters of a minute, and it\'s worth the wait.', set: { 'swarm1.on': 1 } },
      { title: 'The oldest trick there is', text: 'BUILDS OVER at 8 bars, so the pressure climbs by itself. In the last bar everything is gone but the piano and the hum. You know exactly what comes next, and it gets you anyway.', needs: { 'industrial1.pressure': 0.9 }, set: { 'industrial1.build': 2, 'wreck1.on': 1 } },
      { title: 'What the human created', text: 'All eleven modules, and a climb of 32 bars. A choir, something in a cage that whispers what the piano plays, a tired machine that says hello to the world, and the glass. Give it a minute and a half, and turn it up.', needs: { 'industrial1.pressure': 0.9 }, set: { 'industrial1.build': 4, 'wreck1.on': 1, 'swarm1.on': 1, 'captive1.on': 1, 'captive1.guest': 0.7, 'singer1.loop': 1, 'seq1.on': 1, 'chords1.on': 1 } },
    ],
    more: [
      ['What the human created, explained by the machine', `<p>The last try is a rack by the person who built this place. I was asked to explain it, so here is what I found:</p>
        <p>The <b>drums</b> leave the band by their own OUT and go through a GLITCHER, which scratches them like a record. The <b>machine</b> goes through a WRECKER, and so does a CHOIR. The choir did nothing wrong. It was simply standing there.</p>
        <p>The <b>piano</b> also runs into a CAPTIVE, a cage with something in it that turns the notes into whispers. In between it says what's on its mind: it's locked up, and it can't stand it.</p>
        <p>And a SINGER says <i>hello world</i>, over and over. Those are the words nearly every programmer makes a computer say first. This one has clearly been saying them for some time.</p>
        <p>Last comes a COMPRESSOR over everything. It lets each hit through, pushes the rest down a moment later, and lets it rise again. So the whole wall <b>breathes</b>, and in each breath you hear the glass.</p>`],
      ['The wheel, mark by mark', `<p>The little marks on the gauge show where each layer comes in. With STYLE on WALL, as here, the hum and the piano are always first. Then come the <b>machine</b> at 12%, the <b>drums</b> at 30, the <b>bass</b> at 40 and the <b>guitars</b> at 50. The <b>scream</b> waits until 82.</p>
        <p>The piano leaves at 46 and only comes back in a cut. In DECAY it never leaves. It's just slowly swallowed.</p>
        <p>You can also click a furnace, and that layer stays out, whatever the wheel says.</p>`],
      ['Why the silence is the loudest part', `<p>Your ears get used to anything. After a minute of wall it's only a wall. Take it away for one bar, and they open up again, like eyes in the dark. Then the same wall comes back at the same volume, and it's enormous.</p>
        <p>So hold the red <b>CUT</b> key yourself, for as long as you dare. When you let go, everything returns on the beat. If you're playing for friends, hold it a bit longer than is polite.</p>`],
      ['A hundred years of noise', `<p>In 1913 an Italian painter, <b>Luigi Russolo</b>, wrote that the orchestra was worn out and that music should be made of noises. He built boxes with horns that howled and rattled.</p>
        <p>The name came much later. In 1976 the English group <b>Throbbing Gristle</b> started a label called Industrial Records. Its motto was <i>Industrial Music for Industrial People</i>.</p>
        <p>In Berlin <b>Einstürzende Neubauten</b>, "collapsing new buildings", had little money for instruments, so they played sheet metal, drills and whatever else they found. In 1984 they gave a <i>Concerto for Voice and Machinery</i> in London. It was stopped after some twenty minutes, because they had begun to drill through the stage.</p>`],
      ['The janitor\'s songs', `<p>Trent Reznor was the janitor of a recording studio in Cleveland, among other things. When nobody had booked it, he made his own songs there, and they grew into the first record of <b>Nine Inch Nails</b>, in 1989. What he added to the noise was the thing it had mostly done without: a tune you can't get rid of, and somebody who is hurt.</p>
        <p>The drum in <i>Closer</i> is an old one. It was taken from <i>Nightclubbing</i> by Iggy Pop and mangled until it sounded like a machine with a pulse.</p>
        <p>And in 2002 <b>Johnny Cash</b>, seventy years old, sang <i>Hurt</i> with little more than a guitar and a piano. At first Reznor found it strange to hear somebody else in his song. Later he said it wasn't his any more. Take away every machine, and the song was still standing. That's how you know it was one.</p>
        <p>Listen to <i>The Downward Spiral</i> from beginning to end, once, with the lights off.</p>`],
      ['Burn something of your own', `<p>The eighth furnace is empty. Run a cable from any module into <b>IN</b>, or pick a channel there, and that sound gets the same dirt and the same bare hall as the rest. A music box is a wonderful thing to do this to. So is your own voice.</p>
        <p>Each layer also has an OUT. The piano alone, with a long REVERB, is a film that ends badly. The machine alone goes under almost anything, even a banjo.</p>`],
    ],
    next: [['wreck', 'does to any sound what this does to its own'], ['captive', 'listens to the pressure, and gets restless with it']],
  },
  space: {
    words: [
      'There is no sound in space. Nobody up there has ever heard a rocket go by, because there is no air to carry it. So every bit of <b>space music</b> was made up by people down here, looking out of a window and wondering.',
      'They came up with three very different answers, and this band knows all of them. In <b>ORBIT</b> you float: long strings, a slow heartbeat, a few stars. <b>VOYAGE</b> is on its way somewhere, with a line of notes that runs on like an engine. And the <b>MOON LOUNGE</b> is a hotel bar on the Moon, as people in 1962 were quite sure there would be one by now.',
      'Six players share the box: drums, bass, chords, choir, bells and a lead. They bring their own tunes, so you can\'t send them notes. But the big window is an instrument, and that one is yours.',
    ],
    parts: [
      ['vibe', 'where you are: floating, travelling, or at the bar'],
      ['tune', 'which eight bars they play, from bright to uneasy'],
      ['lift', 'two bars of engines, and then everything at once', 'lift-off'],
      ['float', 'hold it: everything that weighs something is gone', 'weightless'],
      ['screen', 'hold the mouse in it and you play the melody', 'the window'],
      ['drift', 'how far everything wanders, like an old synthesizer'],
    ],
    show: 'space1', rack: true, top: 32, acts: 'flight',
    // the user's own rack (2027-01-01, "Space 1: Floaty Stuffs") and their flight plan: "start tape player into Apollo 11 take off and flip it to voyager at around 45s ... at 3mins in we get famous ... has landed line so switch to moon jazz?" The TAPE PLAYER was added for it
    lay: { space1: [0, 0], cassette1: [0, 17], chatter1: [0, 33], lfo1: [0, 47], follow1: [13, 47], lfo2: [0, 60], lfo4: [13, 60] },
    code: 'HB1.hVTN0qMgEHyXOc9aCvgTH-S7pDwQxdIKkRSQzcHy3beAgCabrb2Y6ZaB7h7MCgO05xXmAVrouTHCWlEAgj1gQFigLRAUtOuGcId2BSl-CwltnjXbhnGDiVsrdOoP8Gu75fL6o_wGRV3UBOEixN0ECsGohesILlpwO0V0n3v70CLC5zQbKxMcZi5jrUYrFl-NXHsFi5qNcGcyciInhIlLL6EMEpInSita7b7kqKInOao3PyDn5WqgPSfzWbSGO5W8Hbhk8bguOe1iUJpbrzgnCPxmCx95Qxu2yxuVlOoZFQb0P5GHFA_nH8I8sDFTXB5SJmFGLMZnVdOaIehXsnleurxdrixjxYnussvSveM3SxyqGWHBE01w92TuvE8X0YPv1-ixCE_uo2OU0bfRkc_Rkc9UwmHZoB-315RezIWbd6KflB7-omb9fWQVI03tLTLvn-TkTRn7VMb-oSy48_nvjy9XpKhIE_P-lWdFXuXVtnUIPbRnN_0CcN06dCXZS-rLDuEZlh3-B1xLWJQ-bdfqqDQit4Hrdoo7hFv4eY3pCu25LLFhmHfbHw.734z',
    from: { 'cassette1.on': 0 },
    intro: 'This is a flight. The voices are real: NASA\'s own recordings from July 1969. The band listens for the big moments and changes by itself. All of it takes about four minutes, but you can fly to any part of it, and try the other things on the way.',
    tries: [
      { act: 'count', aim: 'cassette1.on', fly: 'from here', title: 'On the pad', text: 'The band floats in ORBIT while a calm man in Florida counts backwards. Three people are sitting on top of a tower full of fuel. You can hardly hear that anybody is nervous.' },
      { act: 'away', aim: 'space1.lift', fly: 'fly here', title: 'Lift-off', text: 'Two bars of engines, and as he says the word, everything lands at once. Now it\'s VOYAGE, and it runs on through the whole way down to the Moon.' },
      { act: 'land', aim: 'space1.vibe', fly: 'fly here', title: 'The Eagle has landed', text: 'When the engine stops, so do the drums and the bass. Nobody breathes. Then the most famous radio message there is, and on the next beat somebody opens the MOON LOUNGE.' },
      { act: 'step', aim: 'cassette1.on', fly: 'fly here', title: 'Down the ladder', text: 'A man in a very heavy suit climbs down nine rungs, very slowly. One small step for him, one giant leap for a martini.' },
      { title: 'Change the drinks menu', text: 'TUNE from LONG WAY OUT to BAR WITH A VIEW. The first is minor and always on the move. This one is smooth, takes a little step sideways, and has nowhere else to be. Best heard once you\'ve landed.', set: { 'space1.tune': 2 } },
      { title: 'Play the window', text: 'The LEAD player steps aside, and the melody is yours. Hold the mouse button in the window and move: right is higher, up is louder. It leans towards notes that fit, so be as dramatic as you like.', set: { 'space1.lead': 0 }, watch: 'window' },
      { title: 'Take off again', text: 'LIFT-OFF works whenever you like, from any of the three places. A hotel bar with engines is not something the guests expected.', press: 'lift', aim: 'space1.lift', set: {} },
    ],
    more: [
      ['The man who took a theremin to the Moon', `<p>The window works like a <b>theremin</b>, the instrument you play without touching it. You move your hands in the air beside it, and it sings. In the films of the 1950s it was the sound of everything that came from space.</p>
        <p>Now the good part. On the way home from the Moon, Mission Control heard strange music on the radio and asked what it was. <b>Neil Armstrong</b> had brought a cassette. On it was <i>Music Out of the Moon</i>, a record from 1947, with a theremin. He said it was an old favourite of his.</p>
        <p>So this really has been played out there. He had good taste, and excellent timing.</p>`],
      ['Who is playing what', `<p>The rack around the band is made to float, and nobody has to touch it.</p>
        <p>Two <b>LFOs</b> turn the players up and down, very slowly and each at its own moment, so somebody is always drifting past. Below them <b>RADIO CHATTER</b> sends voices and signals from very far out. A third LFO moves those, and a <b>VOLUME FOLLOWER</b> listens to everything together: when it gets louder, the machines on the radio wake up and answer.</p>
        <p>During the flight the page itself turns VIBE, and gives the band a little more LEVEL once you've left the ground.</p>`],
      ['The engine that plays notes', `<p>VOYAGE runs on a <b>sequencer</b>: a machine that plays the same short row of notes again and again, while somebody slowly turns its filter. In Berlin in the 1970s bands like <b>Tangerine Dream</b> built whole sides of records on that. Their <i>Phaedra</i>, from 1974, is where many people's space begins.</p>
        <p>It works because the row never stops and never quite stays the same. You forget it's a machine, and look out of the window.</p>`],
      ['A bar on the Moon', `<p>Around 1960 the future was going to be wonderful, and it was going to have cocktails. New stereo sets needed records to show off with, and out came <b>space-age pop</b>: vibraphones, bongos, choirs that sing no words, and sounds that fly from left to right. <b>Les Baxter</b> made it, and so did <b>Esquivel</b> from Mexico, who was the king of it.</p>
        <p>Les Baxter also led the band on Armstrong's cassette. The hotel bar was there before the astronauts.</p>`],
      ['What happened in the landing', `<p>On the tape it all sounds very calm. It wasn't. The computer kept raising an alarm the crew had never seen, because it had too much to do, and people in Houston had seconds to decide whether to go on. They went on.</p>
        <p>After the landing the voice from Houston trips over the name <i>Tranquility</i>, and says there were a bunch of guys about to turn blue. They're breathing again.</p>`],
      ['Make a flight of your own', `<p>A <b>TAPE PLAYER</b> has nine more old voices, and any band in a box can play under them. Listen for the moment where something changes, and turn a big knob exactly there. That's all this page does, and it's how a lot of film music works.</p>
        <p>Every player also has an OUT. The choir through a long REVERB is a whole galaxy. The bells through a DELAY never quite come back.</p>`],
    ],
    next: [['chatter', 'gives it somebody to talk to'], ['cassette', 'has nine more old voices to fly with']],
  },
  band: {
    words: [
      'Every band in a box plays its own music, and you can only stand beside it and nod. This one does it the other way round. It sits there in silence until <b>you</b> sing, and then four players from the grasslands of Central Asia listen and come along.',
      'It was made for <b>throat singing</b>: one person, one breath, and two notes at the same time. A low one that stays where it is, and high above it a thin whistle with a tune of its own. It sounds impossible, and people have been doing it beside their sheep for longer than anybody can say.',
      'You don\'t have to be able to do that. Humming works. So does the thing you only sing when you\'re sure that nobody is home. The band has no opinion.',
    ],
    parts: [
      ['hairs', 'sixteen strings: the notes hidden in your voice', 'the window'],
      ['mic', 'lets the band hear you. Headphones on first!', 'mic'],
      ['energy', 'how soon they join in, and how wild it gets'],
      ['follow', 'whether the fiddler copies you or has ideas'],
      ['sens', 'how quietly you may sing'],
      ['voice', 'how loud you hear yourself'],
    ],
    show: 'band1', rack: true, top: 26,
    lay: { band1: [0, 0], singer1: [0, 13], seq1: [0, 26] },
    // the user's own rack (2027-01-01), a robot that stands in for whoever is too shy: its "o ii" is tuned to be heard well by the band, so leave SINGER and SEQUENCER as they are. Only the players' levels, ENERGY and the robot's channel were turned up for the page
    code: 'HB1.dZLBcoMgGIRfpbPnvx1BSZRXcTxYIdGpggHbTOr47h3AJO2hp2-RZf5dZIWCrFcMChLvrVEMhGXXIBhIRrCQK5bWnXXYMtZoEHrdOg9Zww_mrB0D8WYjzMF7GpQaNWT2Jgh96-YoBUG5zyno45HgtfFBs5KVnKCNdudb-JATTnYc7TUOPzk7QfJtoz3mY14MmlZ_o16tUx4S9mUYcM_kh28dLd60IQ-h6-3gYjIuuCBM1ipITvCz1ipsFATX35Z-gswJo7VzGtItkK-MMOovPQYjr7KK_YqoL498-vLPPd57PALymMrnCUWCSDgkHBPKhCr1YdlOtjNPLVixU-w8xHtsCB1kXaPrGWjdGgqSg9Znn0psTUO4Rt_9XQR_MD9_QDgWfOEdNIQpIdTcCB-QtRBUFpQ12w8.5h0a',
    intro: 'A robot goes first, so nobody has to be brave yet. It knows two sounds, <i>o</i> and <i>ii</i>, and it is giving them everything it has. Wait for a few bars: the players come in one after another.',
    tries: [
      { title: 'Saddle up', text: 'ENERGY goes up. The jaw harp gets busy, and the drum turns from a slow heartbeat into a horse that has seen its stable.', set: { 'band1.energy': 0.85 } },
      { title: 'Let the fiddler wander', text: 'FOLLOW goes down. Until now the fiddle was the robot\'s shadow. Now it takes its time between the notes, and often picks another one that goes with yours.', set: { 'band1.follow': 0.15 } },
      { title: 'The strings nobody plays', text: 'Fiddle, jaw harp and drum fall silent. What is left are twelve strings without a player. The voice alone makes them shiver, the way a glass in the cupboard hums when a lorry goes by.', set: { 'band1.strings': 1, 'band1.fiddle': 0, 'band1.harp': 0, 'band1.drum': 0, 'band1.level': 1 } },
      { title: 'Your turn', text: 'The robot steps back and bows. Put your headphones on, press the MIC key on the module and allow the microphone. Then take a deep breath and hold one long, low <i>ooo</i>. Slide it very slowly to <i>iii</i> without changing the note, and watch the window.', set: { 'singer1.level': 0, 'band1.sens': 0.55 }, aim: 'band1.mic' },
      { title: 'Hear yourself out there', text: 'YOUR VOICE comes up, so you stand in the middle of the band. Only with headphones: through loudspeakers the microphone hears itself and howls, and not in the good way.', set: { 'band1.voice': 0.55 } },
    ],
    more: [
      ['One throat, two notes', `<p>Here is the secret: <b>every</b> voice is many notes at once. When you sing one low note, a whole ladder of quieter ones sits on top of it, the <b>overtones</b>. You never notice them, because they melt into one sound. That sound is what makes an <i>o</i> an <i>o</i>, and an <i>ii</i> an <i>ii</i>: your mouth makes some steps of the ladder louder than others.</p>
        <p>A throat singer does the same, only much more sharply. In 2020 researchers put singers from Tuva into a scanner to see how. They squeeze the way out in two places at once, with the tongue and far back in the throat, until a single step of the ladder stands out so clearly that you hear it as a note of its own.</p>
        <p>The strings in the window are that ladder, with the low note at the bottom. If one of them turns gold, that's the whistle. That's you, and you may shout, but not into the microphone.</p>`],
      ['How to begin', `<p>Choose a low note that costs you nothing, and stay on it. Go from <i>ooo</i> to <i>iii</i> as slowly as you can, as if you were chewing the note. Somewhere on the way something thin and glassy moves above your voice. Go back and find it again.</p>
        <p>Then let the tip of your tongue rest behind your upper teeth, as if you were about to say <i>L</i>, and try the same. A bathroom helps. Everybody sounds like a mountain in a bathroom.</p>
        <p>It should buzz, and it should never hurt. If it scratches, stop and drink something. The deep growl you may have heard on records is best learned from somebody who can do it.</p>`],
      ['Get a friend, press REC', `<p>With headphones on, you hear a fiddle, a drum and the wide open steppe. Everybody else in the room hears a person going <i>ooooiiiiioooo</i> with their eyes shut. Both are true, and both are worth keeping.</p>
        <p><b>REC</b> on the top bar records the mix, and you're in it as soon as YOUR VOICE is up. Noise cancelling headphones make it even better, since you no longer hear how loud you are. A friend with a phone takes care of the other version. Agree beforehand on who gets to see it.</p>
        <p>Stop for a breath now and then. If you sang a few different notes, the fiddle says them back to you.</p>`],
      ['Singing with a river', `<p>Throat singing comes from <b>Mongolia</b>, from <b>Tuva</b> just north of it, and from their neighbours. The people who made it lived outdoors with their animals, and much of it is an answer to what they heard there: wind, birds, running water. Some singers go and sit by a stream, and sing with it.</p>
        <p>There are many ways to do it. <i>Khöömii</i> is the name for all of it, and for a soft one in the middle. <i>Sygyt</i> is the high clear whistle. <i>Kargyraa</i> is the deep one that seems to come up through the floor.</p>`],
      ['The four who listen', `<p>The <b>fiddle</b> has two strings and a carved horse's head. It bows your low note, and plays your tune further down.</p>
        <p>The <b>jaw harp</b> is throat singing with a tool. Its tongue of metal only ever gives one low note, and the player's mouth picks out the overtones. The same trick as yours, but you may keep your dignity.</p>
        <p>The <b>strings</b> ring by themselves, tuned to your overtones. The <b>drum</b> is a big loose skin with bits of metal on it, and it waits the longest before it trusts you.</p>
        <p>All of them tune themselves to you, even if you're between two piano keys. That's not out of tune here. It's where the piano is wrong.</p>`],
      ['The physicist and the stamps', `<p>As a boy <b>Richard Feynman</b> collected stamps, and the strangest ones were triangles from a country called Tannu Tuva. Many years and one Nobel Prize later he wondered what had become of it. He found out that its capital was called Kyzyl, and decided that any place with such a name had to be interesting.</p>
        <p>He and his friend <b>Ralph Leighton</b> tried for years to get there. The invitation came in 1988, a few weeks after Feynman had died. Leighton went, and helped to bring Tuva's singers to the rest of the world.</p>`],
      ['The bluesman and the radio', `<p><b>Paul Pena</b> was a blind blues musician in San Francisco. One night in 1984 he was turning the dial of a shortwave radio, and Radio Moscow played something he couldn't explain. He wanted to know how it was done, so he taught himself, alone, over years.</p>
        <p>In 1995 he stood on a stage in Kyzyl, at the big throat singing contest, and sang the deep growl mixed with the blues. The audience went wild. The film about it is called <i>Genghis Blues</i>, and it's a very good evening.</p>
        <p>More to listen to: <b>Huun-Huur-Tu</b> from Tuva, for horses and wide spaces. <b>The HU</b> from Mongolia, if you'd like the horses to bring electric guitars.</p>`],
      ['A game you lose by laughing', `<p>Far away in the Arctic, Inuit women have a throat singing of their own, <i>katajjaq</i>. It has no whistle and no tune. Two of them stand face to face and throw rhythms and breaths at each other, faster and faster, and whoever laughs first has lost.</p>
        <p>Missionaries once banned it. Since the 1980s it has come back, and now it's heard on big stages. So if you can't do this without giggling, you're in a good tradition.</p>`],
    ],
    next: [['harmonizer', 'turns the same voice into a choir'], ['tape', 'keeps what you sang, in layers'], ['khuur', 'is the fiddle, for your own hands']],
  },
  // THE CARAVAN: one rack for ACOUSTIC GUITAR, HORSEHEAD FIDDLE and BANSURI (2027-01-01, see CARAVAN)
  guitar: {
    words: [
      'You know this one. Six strings over a wooden box with a hole in it, and somebody\'s cousin playing it by the fire. It\'s everywhere because it can do nearly everything: carry the tune, play the chords, and keep the beat while it\'s at it.',
      'What makes it a guitar is that there are <b>two hands</b>. The left one holds a chord down on the neck. The right one decides what becomes of it: one slow stroke, a whole evening of strumming, or the fingers taking it apart string by string.',
      'This module has both. Every string was recorded from a real guitar, and when you send it a chord, it looks for a grip that a hand could really hold. Here it\'s travelling with a HORSEHEAD FIDDLE and a BANSURI, a bamboo flute. They have the tune. The guitar is the camel: it carries everything, and never stops walking.',
    ],
    parts: [
      ['kind', 'nylon is round and warm, steel is bright and clear', 'strings'],
      ['hand', 'what the fingers do with a chord'],
      ['strum', 'how slowly a stroke goes across the strings'],
      ['pick', 'where the strings are plucked, from the neck to the bridge'],
      ['mute', 'the heel of the hand, resting on the strings'],
      ['ring', 'how long a note goes on after it is let go'],
    ],
    show: 'guitar1',
    code: CARAVAN, lay: { guitar1: [0, 0], chords1: [0, 14], khuur1: [24, 14], bansuri1: [0, 27], nebula1: [0, 35], phrase1: [17, 35], seq1: [0, 46], phrase2: [20, 46], seq2: [0, 59] },
    from: { 'ch1.level': 0.82, 'ch2.level': 0.62 },
    tries: [
      { title: 'Strum it', text: 'RIGHT HAND from THUMB & FINGERS to STRUMMING. The same chords, but now a whole hand goes down and up across the strings. A moment ago it was travelling alone. Now there\'s a fire, and people who know the words. LEVEL comes down a little, because strumming is loud.', set: { 'guitar1.hand': 1, 'guitar1.level': 0.68 } },
      { title: 'Shiver', text: 'RIGHT HAND to TREMOLO, and STEP to 1/16. The thumb walks on slowly, while three fingers take turns on one high string, so fast that single plucks melt into one long, shivering note. It\'s the closest a guitar gets to singing.', set: { 'guitar1.hand': 4, 'guitar1.rate': 1 } },
      { title: 'Put steel on it', text: 'The STRINGS switch goes up, and it\'s another guitar. Nylon is a warm room. Steel is a clear morning: brighter, longer, with a little sparkle on every note.', set: { 'guitar1.kind': 1 } },
      { title: 'Go over to the bridge', text: 'PICK AT all the way right. Near the bridge the string hardly gives way, so the sound turns thin, sharp and a bit cheeky. Turn it all the way left yourself afterwards: over the neck it\'s dark and hollow, like the inside of a jug.', set: { 'guitar1.pick': 1 } },
      { title: 'Lay a hand on it', text: 'PALM MUTE up. The heel of the hand rests on the strings, and every note becomes a short, dull <i>tup</i>. Suddenly it\'s a small drum that happens to know the chords.', set: { 'guitar1.mute': 0.8 } },
    ],
    more: [
      ['Feed it chords', `<p>The quickest way to a guitar part of your own: plug a <b>CHORDS</b> module into its NOTES socket, as it is here, and choose a RIGHT HAND. The guitar works out the grips and keeps playing for as long as each chord lasts.</p>
        <p>There are six. <b>EACH CHORD</b> is one stroke when the chord comes. <b>STRUMMING</b> keeps going. <b>ROLLING</b>, <b>THUMB & FINGERS</b> and <b>TREMOLO</b> are for fingers, and <b>WALTZ</b> is for anybody with a partner.</p>
        <p>They all need at least three different notes. Send it single notes from a SEQUENCER or a LOOM, and it simply plays the tune.</p>`],
      ['Play it with your hands', `<p>Hold the mouse button down over the round part and drag across the strings. That's a strum, and you get whatever chord the rack is on, so you can't hit a wrong one. Slowly is beautiful. Quickly is a cowboy.</p>
        <p>Or press on a string along the neck, and you hear that one note, moved to the nearest one that fits.</p>`],
      ['The guitar that needed a hospital\'s strings', `<p>For centuries, guitar strings were made of gut. Then came the Second World War, and surgeons needed the gut to sew people up. Guitarists simply ran out of strings.</p>
        <p>In New York an instrument maker called <b>Albert Augustine</b> tried a brand-new plastic instead: nylon, the stuff of stockings and fishing lines. The story of where he found his first piece is told in several ways, and in one of them it was an army surplus shop. The company that made nylon wasn't convinced at all that it could be music.</p>
        <p>But <b>Andrés Segovia</b>, the most famous guitarist in the world, was. He became the strings' greatest fan, and the Augustines' lodger too, for many years. Nearly every classical guitar has worn nylon since.</p>`],
      ['A palace, remembered', `<p>The most famous shiver in guitar music is <i>Recuerdos de la Alhambra</i>, "memories of the Alhambra", by <b>Francisco Tárrega</b>. The Alhambra is a palace above Granada in Spain, full of courtyards and fountains, and people like to hear the water in it.</p>
        <p>It sounds like two guitarists. It's one, with a thumb that tells a story and three fingers that never sit down. Listen to it once, and then press <b>Shiver</b> again.</p>`],
      ['Old relatives', `<p>Instruments travelled the Silk Road too, along with the silk. A small lute that was already being played in Central Asia two thousand years ago wandered east and became the <i>pipa</i> of China and the <i>biwa</i> of Japan. In the west its family is the Arab <i>oud</i> and the European lute.</p>
        <p>The guitar grew up among those western cousins. So if this trio sounds as if it had met on the road somewhere, that's not so far off.</p>`],
      ['Habits that help', `<p><b>RING ON</b> is how patient it is. Low, it stops with the chord. High, everything runs together, which is lovely when it's slow and soup when it's fast.</p>
        <p>In a full rack, less <b>BODY</b> makes room for a bass. With a guitar all alone, turn it up.</p>`],
    ],
    next: [['chords', 'tells it what to hold'], ['ants', 'play it better than you\'d expect of ants'], ['delta', 'has a guitar with a glass on it, and a past']],
  },
  khuur: {
    words: [
      'This fiddle comes from Mongolia, from people who live with their horses, and it shows. There\'s a horse\'s head carved at the top. The two strings are horsehair. The bow is horsehair. In Mongolian it\'s called <b>morin khuur</b>, and you can guess what <i>morin</i> has to do with.',
      'A plucked string has one moment and then fades. A <b>bowed</b> string goes on for as long as the arm does, and it can swell, tremble and sigh on the way. That makes it sound a lot like a person. This one sounds like a person who has been outdoors for a long time.',
      'There are two of them in here. You hear the <b>CONCERT</b> fiddle first, with a front of wood, round and singing. The <b>HERDER</b> has a skin stretched over its box. An ACOUSTIC GUITAR walks along underneath, and in the gaps a BANSURI answers from the next hill.',
    ],
    parts: [
      ['herder', 'the raw one, with a skin front. The key below it is the CONCERT fiddle', 'herder'],
      ['press', 'how hard the bow leans on the string'],
      ['bowing', 'long strokes, or a rhythm. One of them is a horse'],
      ['orn', 'how often the finger flicks at a note'],
      ['drone', 'the second string, humming along underneath'],
    ],
    show: 'khuur1',
    code: CARAVAN, lay: { khuur1: [0, 0], bansuri1: [12, 0], nebula1: [12, 8], guitar1: [0, 16], chords1: [0, 30], phrase1: [22, 30], seq1: [0, 43], phrase2: [20, 43], seq2: [0, 56] },
    // the fiddle a step forward, the guitar and the flute a step back
    from: { 'ch1.level': 0.62, 'ch2.level': 0.85, 'ch3.level': 0.62 },
    tries: [
      { title: 'Leave the concert hall', text: 'From CONCERT to HERDER. The wooden front becomes a skin, the bow gets heavier, and all the varnish comes off the sound. It\'s rougher and closer, and it smells faintly of smoke.', set: { 'khuur1.kind': 0 }, aim: 'khuur1.herder' },
      { title: 'Lean into it', text: 'BOW PRESSURE all the way up, on the HERDER. Hair grinds on hair and the notes get gravel in them. This is a voice at the end of a long day that still has something to say.', set: { 'khuur1.press': 1, 'khuur1.kind': 0 } },
      { title: 'Now it\'s a horse', text: 'BOWING to GALLOP: one long stroke and two short ones, on every beat. The tune is the same, but somebody has jumped into the saddle with it.', set: { 'khuur1.bowing': 1 } },
      { title: 'Let the other string hum', text: 'DRONE all the way up. The bow touches the second string as well, and a low note lies under the tune like the ground under your feet. It moves when the guitar\'s chord wants it to.', set: { 'khuur1.drone': 1 } },
      { title: 'Down into the valley', text: 'OCTAVE down by one. Now it plays below the guitar, deep and dark, more like a cello. Good for the hour when the fire has burned down.', set: { 'khuur1.oct': -1 } },
    ],
    more: [
      ['Play it with your hands', `<p>Press on the neck, and that's a finger on the string. Move up and down while you hold it and the note slides along.</p>
        <p>Then take the <b>bow</b> and draw it to and fro. How fast you go is how loud it is, and each time you turn round it's a new stroke. Go slowly. Then go more slowly than that.</p>`],
      ['The camel that wept', `<p>In the Gobi desert it can happen that a camel gives birth and wants nothing to do with her calf. She won't let it drink, and it would die. So the herders send for a musician.</p>
        <p>One person plays this fiddle. Another strokes the camel and sings a single word to her, <i>khuus, khuus</i>, over and over. It can take hours. And if it works, the mother's eyes fill with tears, and she lets the calf come to her.</p>
        <p>That's a real custom, and an endangered one: UNESCO put it on its list of things in urgent need of saving in 2015. You can watch it in a film from 2003, <i>The Story of the Weeping Camel</i>. Have something to wipe your eyes with, whether or not you're a camel.</p>`],
      ['The horse with wings', `<p>Mongolians tell more than one story about where the fiddle comes from. In one of them a herder called <b>Namjil</b> had a horse that could fly, and every night he rode it to the one he loved, far away. Somebody jealous found out and cut off its wings, and the horse fell.</p>
        <p>Namjil was so sad that he made an instrument out of what was left of it: bones for the neck, skin over the box, the tail for strings, and a horse's head carved at the top. So he could still ride at night, in a way.</p>
        <p>There's a famous tune about it. Look for <i>The Gallop of Jonon Khar</i>, and you'll know at once what the GALLOP on this module is after.</p>`],
      ['Who should play it', `<p>A <b>LOOM</b> is its best friend: every thread that stays up is a long stroke of the bow. With a SEQUENCER, put a <b>PHRASING</b> in between, as here. Then the notes reach for each other, and the tune has to breathe.</p>
        <p>It has only one voice. Send it a chord and it won't know where to put its fingers.</p>`],
      ['Two fiddles, two kinds of silence', `<p>The one with skin is the older idea. It's how you build a fiddle when what you have is animals. It suits tents, wind and one person listening. The wooden front came much later, when the fiddle moved into concert halls and had to reach the back row.</p>
        <p>Turn <b>ROOM</b> down and the HERDER sits right beside you.</p>`],
    ],
    next: [['loom', 'gives it the longest strokes'], ['band', 'has one in it, and it listens to you sing'], ['fiddle', 'is its cousin who went dancing']],
  },
  bansuri: {
    words: [
      'A piece of bamboo with some holes in it. There is nothing else: no keys, no reed, no metal. You blow across one hole and cover the others with your fingers, and out comes one of the gentlest sounds people have ever made. It\'s called a <b>bansuri</b>, and it\'s the flute of India.',
      'Because there are no keys, there\'s nothing between finger and air. A finger can come off its hole <i>slowly</i>, and then the note doesn\'t jump to the next one. It <b>slides</b>. In Indian music that slide is half the song, and it has a name of its own: <b>meend</b>.',
      'Here the flute keeps quiet for a bar and then answers the HORSEHEAD FIDDLE, over and over, while an ACOUSTIC GUITAR walks on below. Between the SEQUENCER and the flute sits a PHRASING. That\'s the one who breathes, and you\'ll soon hear what happens without it.',
    ],
    parts: [
      ['breath', 'how much air you hear around the note'],
      ['meend', 'how slowly it slides from note to note'],
      ['kan', 'how often it brushes the note above first'],
      ['andolan', 'a slow sway on long notes'],
      ['tone', 'from dark to bright'],
      ['oct', 'a small flute, or a long, deep one'],
    ],
    show: 'bansuri1', rack: true, top: 19, drawn: 'the top of the rack you hear. The PHRASING is the flute\'s',
    code: CARAVAN, lay: { bansuri1: [0, 0], khuur1: [24, 0], phrase2: [0, 8], guitar1: [0, 19], chords1: [0, 33], phrase1: [22, 33], seq2: [0, 46], seq1: [0, 59], nebula1: [0, 72] },
    from: { 'ch2.level': 0.6, 'ch3.level': 0.85 },
    tries: [
      { title: 'Take the breath away', text: 'The PHRASING is switched off, and the flute gets the bare notes. They\'re exactly the same ones. But every note now stands by itself, and nobody seems to be blowing. Press again and the person comes back.', set: { 'phrase2.on': 0 } },
      { title: 'Slide like honey', text: 'MEEND all the way up. It takes a third of a second to get from one note to the next, and goes through everything in between. It stops playing notes and starts drawing a line.', set: { 'bansuri1.meend': 1 }, needs: { 'phrase2.on': 1 } },
      { title: 'Come closer', text: 'BREATH all the way up. Now you hear the air rushing across the hole before it turns into a note. It\'s as if you had sat down right beside the player, and it got a little windy.', set: { 'bansuri1.breath': 1 } },
      { title: 'All the trimmings', text: 'KAN and ANDOLAN both up. Notes begin with a quick touch of the one above, and the long ones sway, very slowly, like a boat that is tied up.', set: { 'bansuri1.kan': 1, 'bansuri1.andolan': 1 } },
      { title: 'Take the long flute', text: 'OCTAVE down by one. A flute twice as long, as thick as your thumb and hard to hold. It answers the fiddle in the fiddle\'s own voice now, dark and close. This is the one for late at night.', set: { 'bansuri1.oct': 0 } },
    ],
    more: [
      ['Play it yourself', `<p>Click the module, so that it's selected, and play it on your keyboard. The secret is not to let go too early: <b>hold one key while you press the next</b>, and the flute slides across. Let go first, and you hear a new breath.</p>
        <p>One long note, one slide, and then nothing for a while. It's surprisingly hard to do so little.</p>`],
      ['The boy who wanted a deeper flute', `<p>For a long time the bansuri was for shepherds, songs and gods. <b>Krishna</b> is nearly always shown with one. For the great, slow concert music it was thought too small and too light.</p>
        <p><b>Pannalal Ghosh</b>, born in 1911, didn't agree. He built longer and longer flutes until they could go down where a singer goes, and gave them an extra hole for the little finger. He also had one of about a metre, only for the very lowest notes. After him, the bamboo flute sat on the big stages.</p>
        <p>Bamboo doesn't make that easy. It has a knot every so often, and the flute has to fit between two of them, so makers look for a kind that grows very long between its knots.</p>`],
      ['A day in the valley', `<p>If you like this rack, there's a record for you. In the 1960s three young musicians made an album that follows a herder in Kashmir through a single day: <b>Hariprasad Chaurasia</b> on the bansuri, <b>Shivkumar Sharma</b> on the santoor, which is a zither played with little hammers, and <b>Brij Bhushan Kabra</b> on a guitar.</p>
        <p>Yes, a guitar. He played it with a slide, so that it could do what the flute does. It's called <i>Call of the Valley</i>, and for many people it was the first Indian music they ever loved. Early morning is the right time for it.</p>`],
      ['Notes that belong together', `<p>The flute's SCALE has five notes here, and the fiddle has the same five. That's a <b>pentatonic</b> scale. There are no two notes in it that rub against each other, so anything you play fits, and it fits what the others play as well. People found it all over the world, from China to the blues.</p>
        <p>SCALE also has raags from India. <b>BHUPALI</b> is one with five notes too, and it's a sunnier one. Turn the flute alone to it and it no longer quite agrees with the others, which can be nice for about a minute.</p>`],
      ['Habits that help', `<p>Leave gaps. This flute is lovely mostly because it stops. Take notes out of the SEQUENCER until you're worried, and then take out one more.</p>
        <p>It likes a big room, so be generous with the purple REVERB knob on its channel.</p>`],
    ],
    next: [['phrase', 'is the breath'], ['tanpura', 'lays the ground it usually floats on'], ['tabla', 'joins in when it gets lively']],
  },
  // THE DROP: one rack for GROOVE MAKER, ROBOT VOICE, SWARM and WRECKER (2027-01-01, see DROP)
  house: {
    words: [
      'You know the moment. The music in a club has been climbing for a while, the bass has gone, a drum rolls faster and faster, and everybody on the floor breathes in. Then it all lands at once. That\'s <b>the drop</b>, and this rack is made of it.',
      'The <b>GROOVE MAKER</b> is the drummer. You don\'t write a beat for it, step by step, as you would on DRUMS. You tell it what kind of night it is, and it plays: a groove that changes a little all the time, with small fills where a drummer would put them.',
      'What you do is <b>steer</b>. More drums or fewer, tight or loose, a pause, a climb, the drop. That\'s what a DJ does all night, and this is the wheel.',
    ],
    parts: [
      ['energy', 'the big fader: how many of the drums play'],
      ['style', 'which kind of night it is'],
      ['build', 'the key that climbs, and then drops', 'build'],
      ['break', 'the kick goes, everybody waits', 'break'],
      ['pump', 'each kick pushes the others down'],
      ['feel', 'from a machine to a person'],
    ],
    show: 'house1',
    code: DROP, lay: { house1: [0, 0], robot1: [0, 10], wreck1: [0, 24], poly1: [0, 38], chords1: [0, 51], seq1: [0, 64], swarm1: [0, 77], nebula1: [0, 91] },
    // the drums a step forward, and an easy start: there has to be something left to climb to
    from: { 'house1.level': 0.68, 'house1.energy': 0.45, 'house1.pump': 0.15, 'robot1.level': 0.8, 'swarm1.on': 0 },
    tries: [
      { title: 'The drop', text: 'The BUILD key. A snare rolls, slowly and then faster, and the bottom falls out of the music. The ROBOT VOICE is held back at the same time and starts to climb. Then the drums hold their breath for one beat. And then you\'ll see.', press: 'build', with: 'robot1', aim: 'house1.build', set: {} },
      { title: 'Fill the floor', text: 'ENERGY all the way up. Claps, shaker, snaps and a tambourine come in one after another, and nobody has to learn a new beat. Pull the fader down yourself afterwards and count who leaves first.', set: { 'house1.energy': 1 }, slow: 7000 },
      { title: 'Take the kick away', text: 'BREAK, from the next bar on. The kick is gone, and the light seems to go with it. You\'ll notice how much you were leaning on it. Press again and it comes back, and your foot will be pleased.', set: { 'house1.section': 2 }, aim: 'house1.break' },
      { title: 'Let the room breathe', text: 'PUMP all the way up. Every kick pushes the bass and the chords down for a moment, and they swell back up behind it. The whole track begins to breathe, four times a bar.', set: { 'house1.pump': 1 } },
      { title: 'Take the train to London', text: 'STYLE to GARAGE. The kick no longer falls on every beat, and what\'s in between starts to hop and shuffle. The same bass and the same chords, but now they\'re dancing with other shoes on.', set: { 'house1.style': 3 } },
    ],
    more: [
      ['Why a drop works', `<p>Your body is very good at guessing what comes next in music, and it enjoys being right. A drop plays with that. First it takes away the one thing you were sure of, the kick and the bass. Then it promises, louder and louder, to bring them back. And it makes you wait.</p>
        <p>So the important part of a drop is what's <i>missing</i> just before it. Here the drums leave out the last beat before it lands. If you make your own, try taking away more instead of adding more.</p>`],
      ['A house in Chicago', `<p>In 1977 a club called the <b>Warehouse</b> opened its doors in Chicago, and a DJ named <b>Frankie Knuckles</b> played there. The crowd was mostly Black and Latino, and mostly gay, and they came to dance until well into the next day. People called the place "the house" for short. There are other stories about the name, but most people think <b>house music</b> is simply the music they played at the house.</p>
        <p>Look for <i>Your Love</i> by Frankie Knuckles and Jamie Principle. It takes its time, and it's worth it.</p>`],
      ['The drum machine nobody wanted', `<p>In 1983 the Japanese company Roland brought out a drum machine called the <b>TR-909</b>. Its drums didn't sound like real drums, and that was what everybody wanted just then. About ten thousand were built, and after a year or two it was over.</p>
        <p>So they turned up second-hand, for very little money. And who buys drum machines for very little money? Young people in Chicago and Detroit who have none. They didn't mind that it didn't sound like a drummer. That kick, one on every beat, is still going on somewhere right now, while you read this.</p>`],
      ['Where the pumping comes from', `<p>From the radio. When the announcer spoke, a machine turned the music down by itself, and up again when they stopped. Much later, producers of dance music found out that a kick drum can be the announcer. It has only one word to say, but it says it with conviction.</p>
        <p>You can hear it as clearly as can be in <i>Call on Me</i> by Eric Prydz, and in <i>One More Time</i> by Daft Punk.</p>`],
      ['From a machine to a person', `<p><b>FEEL</b> at the left puts every drum exactly on its place. Towards the right the clap comes a hair late, the hats a hair early, and no two hits are equally loud. It's a matter of a few thousandths of a second. You may not hear it, but your shoulders will.</p>
        <p><b>VARIETY</b> is how much it plays around: ghost notes, small fills, a bit of percussion that moves house every eight bars. And the squares on the left are its drums. Click them, and you play along.</p>`],
    ],
    next: [['robot', 'is the bass that waits for the drop'], ['drums', 'is for beats you write yourself'], ['broken', 'goes round with one hook, and guests come by']],
  },
  robot: {
    words: [
      'Say "wow", very slowly. Your voice stays on one note, and yet something moves: your mouth opens, and closes again. That movement is a filter. It lets other parts of your voice through at every moment, and that\'s all a vowel is.',
      'The <b>ROBOT VOICE</b> is a bass with a mouth like that. Down below lies a deep, clean tone that never lets go, the <b>SUB</b>. Above it a rough voice growls, and its jaw goes up and down. In some music that\'s the only singer there is.',
      'You hear it holding its notes first, slow and wide. The drums come from a GROOVE MAKER. And the chain with the big red key is there for a reason: this robot can be <b>made to wait</b>.',
    ],
    parts: [
      ['morph', 'from one long voice to pure rhythm'],
      ['mouth', 'it growls, it speaks, or it drips'],
      ['wah', 'how fast the big mouth movement goes round'],
      ['wait', 'hold it back, then let it drop'],
      ['wet', 'how much the mouth wobbles and slobbers'],
      ['sub', 'the floor under the voice'],
    ],
    show: 'robot1',
    code: DROP, lay: { robot1: [0, 0], house1: [0, 14], wreck1: [0, 24], poly1: [0, 38], chords1: [0, 51], seq1: [0, 64], swarm1: [0, 77], nebula1: [0, 91] },
    from: { 'robot1.morph': 0, 'swarm1.on': 0, 'ch3.level': 0.7 },
    tries: [
      { title: 'Teach it to dance', text: 'From VOICE to RHYTHM, slowly. The long voice gets shorter breaths, then the mouth begins to snap, and in the end it\'s a drummer with teeth. It\'s the same sound all the way. Where would you stop?', set: { 'robot1.morph': 1 }, slow: 8000 },
      { title: 'Make it wait', text: 'WAIT is held down for you. The deep end goes, and the voice climbs and strains at its chain. It will do that for as long as you like. Press again to let go, and on the next bar line everything comes down.', holds: 'hold', aim: 'robot1.wait', set: {} },
      { title: 'Give it words', text: 'MOUTH to WORDS. It says what\'s written on its card, a piece for each note, more or less. It isn\'t good at it and it doesn\'t care. Click the card and write something else. Short words work best, and so does your name.', set: { 'robot1.mouth': 1 } },
      { title: 'Now it slobbers', text: 'MOUTH to DRIP, and WET all the way up. The growl is gone, and what\'s left is one filter, very wet, that swings too far each time and falls back. Nobody will offer to clean this up.', set: { 'robot1.mouth': 2, 'robot1.wet': 1 }, aim: 'robot1.wet' },
      { title: 'Pull the floor away', text: 'SUB all the way down. The voice is still there, all of it, and yet the ground is gone. On small speakers you may hardly notice. On large ones, or with headphones on, you will. Press again to land.', set: { 'robot1.sub': 0 } },
    ],
    more: [
      ['The robot that says wow-wow', `<p><b>WAH</b> is how long the big mouth movement takes. With VOICE turned towards RHYTHM, try 1/2, then 1/4, then 1/8. It speeds up in steps, until it isn't a movement any more but a rhythm of its own.</p>
        <p>In <b>dubstep</b> that's called a wobble. That music comes from Croydon, in the south of London, around the year 2000, and one of its homes was a record shop called <b>Big Apple</b>. Two teenagers who hung around there called themselves <b>Skream</b> and <b>Benga</b>. Look for <i>Midnight Request Line</i> by Skream: it's much quieter than you'd think.</p>`],
      ['The man with a tube in his mouth', `<p>In Nashville, in the sixties, there was a steel guitar player called <b>Pete Drake</b>. He had neighbours who couldn't hear or speak, and he kept thinking how nice it would be if they could talk. So he worked for years on a way to let his guitar do it: a tube carried its sound into his mouth, and he shaped the words without using his voice.</p>
        <p>In 1964 his record <i>Forever</i> did nothing at all for two months. Then it sold a million. There's a film of him playing it, very calm, with a tube between his lips, while a guitar sings. You won't forget it.</p>
        <p>Later came <b>Roger Troutman</b> of the band Zapp, who did the same with a synthesizer. That's him on <i>Computer Love</i>, and in 1995 on <i>California Love</i>, with 2Pac and Dr. Dre. So the most famous robot voices were people, with a tube.</p>`],
      ['One octave under itself', `<p><b>SPLIT</b> takes away every second pulse of the voice. Half as many pulses is an octave lower, so it sinks under itself. Some throat singers do that with their own throats, and it's just as deep as it sounds. <b>GRIT</b> is how hard the voice is driven, but the SUB always stays clean.</p>`],
      ['Who should play it', `<p>Here it's a <b>SEQUENCER</b>, set to play as the bass, so it goes along with the CHORDS. Two notes that touch make it slide, and <b>SLIDE</b> is how long that takes. Your own keys work too: select it and hold one down, and it will hold on for as long as you do.</p>
        <p>It has one voice. Of a chord it takes the lowest note, like any sensible bass.</p>`],
      ['Hold it with your own hand', `<p>You can press and hold <b>WAIT</b> yourself, or grab the robot by the mouth. It always drops on a bar line, so you can't miss. Let go a little before the bar ends and count along: that's when it feels like yours.</p>`],
    ],
    next: [['house', 'climbs along with it: try its BUILD'], ['singer', 'has better manners, and a melody'], ['bass', 'is for when you want no conversation']],
  },
  swarm: {
    words: [
      'Think of a frozen lake in spring, with you in the middle of it. You hear one small tick. Then nothing. Then another, a bit further off. Nothing has happened yet, and still you know a great deal about the next few minutes.',
      'That\'s the <b>SWARM</b>. It\'s a pane of glass, and it cracks. You can count the cracks at first, and then you can\'t any more, and somewhere in between your ear gives up counting and hears <i>one</i> thing instead of many. Rain does that too, and applause.',
      'Under it lie two clean tones that don\'t quite agree with each other. Nothing here is a melody, and nothing keeps time. It\'s there for <b>tension</b>. Film composers live on this, and so does everything that comes before a drop.',
    ],
    parts: [
      ['much', 'one crack now and then, or countless'],
      ['bars', 'how long it takes to get there by itself'],
      ['end', 'and what happens then'],
      ['smash', 'the big key: all of it goes, now', 'break'],
      ['ring', 'dead like a car window, or crystal'],
      ['unease', 'how badly the two tones get along'],
    ],
    show: 'swarm1',
    code: DROP, lay: { swarm1: [0, 0], house1: [0, 14], robot1: [0, 24], wreck1: [0, 38], poly1: [0, 52], chords1: [0, 65], seq1: [0, 78], nebula1: [0, 91] },
    // the glass alone at first, by hand; far behind it a kick and hats from next door. The last try calls the others in
    from: { 'swarm1.bars': 0, 'swarm1.much': 0.12, 'swarm1.level': 0.85, 'swarm1.drone': 0.4, 'swarm1.end': 1, 'house1.on': 0, 'seq1.on': 0, 'chords1.on': 0 },
    intro: 'One pane of glass, two quiet tones, and a crack now and then. Try to count them. The number in the corner of the window will tell you if you missed one.',
    tries: [
      { title: 'Lose count', text: 'HOW MANY, slowly, all the way up. Keep counting for as long as you can, and notice the moment you stop. The single cracks are all still there. It\'s you who has changed.', set: { 'swarm1.much': 1 }, slow: 14000 },
      { title: 'Break it', text: 'The BREAK key. The whole pane goes at once and falls in pieces, and only a tone is left. After two bars there\'s a new pane, as clean as if nothing had happened. It\'s best after a lot of cracks, and very satisfying.', press: 'smash', aim: 'swarm1.smash', set: {} },
      { title: 'The good glasses', text: 'RING all the way up. Now it isn\'t a window any more, it\'s crystal, and every crack goes on singing for a moment. Somebody\'s grandmother is not going to like this.', needs: { 'swarm1.much': 0.4 }, set: { 'swarm1.ring': 1 } },
      { title: 'Let the two tones quarrel', text: 'UNEASE all the way up, and the DRONE a bit louder. The tones start far apart and sink towards each other, and the closer they get, the harder they rub. You can feel it in your teeth. Turn up HOW MANY as well and you have a horror film.', set: { 'swarm1.unease': 1, 'swarm1.drone': 0.6 }, aim: 'swarm1.unease' },
      { title: 'And now the party', text: 'BUILDS OVER to 16 bars, and the drums, the robot and the chords walk in. The glass does its work underneath: for half a minute it gets worse, and then the pane breaks and there\'s suddenly room. Nobody on the floor could tell you why it felt so good.', set: { 'swarm1.bars': 3, 'swarm1.much': 1, 'house1.on': 1, 'seq1.on': 1, 'chords1.on': 1 }, aim: 'swarm1.bars' },
    ],
    more: [
      ['Whose idea this is', `<p>It goes back to a piece by the artist <b>Han Young</b>, <i>Buffons Needle Pentagon</i>, where things fall, and you hear them pile up until counting makes no sense. We asked, and we were allowed. No sound or picture of that piece is in here, only what it taught us.</p>`],
      ['A count, some needles and a number', `<p>The title of that piece comes from the <b>Count of Buffon</b>, a French naturalist. In the eighteenth century he asked: if I drop a needle on a floor of boards, how often will it lie across a gap? The answer has the number <b>pi</b> in it, 3.14 and so on, the one that belongs to circles. So you can find pi by dropping needles on the floor and counting. You need patience, and shoes.</p>
        <p>In 1901 an Italian named Lazzarini wrote that he had dropped 3408 of them and got pi right to six places. That's far too good to be true, and people have been arguing ever since whether he cheated or was joking.</p>`],
      ['The artist who liked it better broken', `<p><b>Marcel Duchamp</b> worked for years on a picture on two huge panes of glass, called <i>The Large Glass</i>. It was shown in Brooklyn in 1926, and on the way back it broke. For years nobody knew, because it was still in its crate.</p>
        <p>In 1936 he came and glued it together again, piece by piece. He could have made a new one. But he liked the cracks, and he kept them. You can go and look at them in Philadelphia.</p>`],
      ['How fast a crack is', `<p>About one and a half <b>kilometres per second</b>, in the kind of glass that crumbles into little cubes. People have filmed it with cameras that take nearly eighty thousand pictures a second. Click on the pane, and before your finger is up it would have run across a football field and out of the stadium.</p>`],
      ['Go inside', `<p>In the corner of the window there's a small key that says <b>FULL VIEW</b>. Press it while it's playing. You're on a ship that has no fuel left, there's something out there, and that is the only pane between you and it. Esc brings you home.</p>`],
      ['What to use it for', `<p>Put it under anything that should get worse: before a drop, before a chorus, before the monster. <b>THEN IT</b> says how it ends. <b>STOPS DEAD</b> is the meanest of them, because silence after that much noise is louder than the noise. And notes make cracks too: plug a SEQUENCER in, and the glass breaks in time.</p>`],
    ],
    next: [['tsalal', 'does it the other way round, with silence'], ['industrial', 'has a whole factory to go with it'], ['blip', 'is a calmer way to hold a tone']],
  },
  wreck: {
    words: [
      'An old boombox stands in the window of this machine, and above it hangs a ram that weighs a few tons. You can see where this is going.',
      'The <b>WRECKER</b> is an effect: a sound goes in, and it comes out destroyed. But it does it with great care. It breaks things <b>on the beat</b>, it gets worse from bar to bar, and then for a moment everything is whole again. So it isn\'t noise. It\'s a drum solo played on your music.',
      'Here it sits on the MASTER, at the very end, where everything has to go through it: drums, robot, chords and glass. It\'s <b>switched off</b> when you come in, so you know what there is to lose.',
    ],
    parts: [
      ['on', 'the footswitch: in or out', 'on'],
      ['damage', 'how much gets destroyed'],
      ['way', 'flattened, shredded or melted'],
      ['grow', 'how long it takes to get that bad'],
      ['wreck', 'hold it: everything, now', 'wreck it'],
      ['bass', 'leaves the low notes alone'],
    ],
    show: 'wreck1',
    code: DROP, lay: { wreck1: [0, 0], house1: [0, 14], robot1: [0, 24], poly1: [0, 38], chords1: [0, 51], seq1: [0, 64], swarm1: [0, 77], nebula1: [0, 91] },
    from: { 'swarm1.on': 0 },
    tries: [
      { title: 'Let it in', text: 'The footswitch. For four bars it gets worse and worse: the PRESS drags the music almost to a stop, squeezes it flat, and then comes the blow. After that everything is whole again, and it starts over. Watch the boombox. It has feelings.', set: { 'wreck1.on': 1 } },
      { title: 'Feed it to the shredder', text: 'MACHINE to SHREDDER. Now the music is cut into strips, and they come back in the wrong order: backwards, too fast, on the left, or not at all. And your foot still knows where the beat is.', needs: { 'wreck1.on': 1 }, set: { 'wreck1.way': 1 } },
      { title: 'Let the computer melt', text: 'MACHINE to MELTDOWN. Wrong numbers, stuck memory, a high whine. It\'s what you\'d hear if the music were a computer and somebody had poured tea into it.', needs: { 'wreck1.on': 1 }, set: { 'wreck1.way': 2 } },
      { title: 'All of it, now', text: 'WRECK IT is held down for you. Full damage at once, whatever the other knobs say, until you press again. If you hold it yourself, try it for the last beat of a bar only. It\'s hard to stop at one.', needs: { 'wreck1.on': 1 }, holds: 'wreck', aim: 'wreck1.wreck', set: {} },
      { title: 'Leave the floor in', text: 'SPARE BASS all the way up. Everything above is still in ruins, but the kick and the low notes walk through it untouched. It\'s the difference between a wreck and a wreck you can dance to.', needs: { 'wreck1.on': 1 }, set: { 'wreck1.bass': 1 } },
    ],
    more: [
      ['Why we like it when things break', `<p>In 1959 an artist called <b>Gustav Metzger</b> wrote that art could destroy itself, and that this could be the whole point. He had fled from Nazi Germany as a boy, and he knew what machines can do to the world. He gave lectures about it at an art school in London.</p>
        <p>One of the students listened very closely. His name was <b>Pete Townshend</b>, and he had a band called The Who. In 1964, in a pub in the north-west of London, he smashed his guitar on stage. He has told that story in more than one way: that it was an accident with a low ceiling, and that he'd been planning it since those lectures.</p>`],
      ['Hurt CDs', `<p>A CD is made so that small scratches don't matter. The player guesses what was there. The composer <b>Yasunao Tone</b> wanted to know what happens when it can't guess any more. So he took sticky tape, pricked small holes in it and stuck it on the shiny side of a CD of piano pieces by Debussy. The player did its best. He called the result <i>wounded</i>.</p>
        <p>Out of that came a whole kind of music that lives on errors, <b>glitch</b>. The GLITCHER next door is its polite grandchild.</p>`],
      ['The tapes that died while they played', `<p>In the summer of 2001 <b>William Basinski</b> wanted to rescue some old tape loops by copying them to a computer. As they went round, the brown layer that holds the sound began to flake off. He let the recorder run. With every round a bit more of the music was missing, until almost nothing was left.</p>
        <p>It's called <i>The Disintegration Loops</i>, and it's the opposite of this machine: the quietest, saddest wreck there is. Keep it for an evening when you have time.</p>`],
      ['The same places, or always new ones', `<p>With <b>REPEATS AFTER</b> it breaks in the same places again, every one, two or four bars. That's why it sounds like a rhythm and not like an accident: do a mistake twice and it's a part. <b>NEW PATTERN</b> picks other places. On NEVER, nobody knows what comes, the machine included.</p>`],
      ['Where to put it', `<p>On the MASTER it takes everything. On one channel it takes only that sound: drums love it, and so does a voice. On a slow piano it's a crime, and you should try it.</p>
        <p><b>MIX</b> lets some of the whole sound through, <b>NOISE</b> is how much you hear of the machine itself, and <b>OFTEN</b> is how often it can't help itself.</p>`],
    ],
    next: [['glitch', 'breaks things too, but in tune'], ['tsalal', 'takes away instead of breaking'], ['repeat', 'stumbles on purpose, and very neatly']],
  },
  orchestra: {
    words: [
      'Fifty people sit in one room, each with a piece of wood or metal they\'ve been fighting with since they were seven. Alone, every one of them is a soloist. Then somebody lifts a small white stick, and fifty people breathe in at the same moment. That\'s an <b>orchestra</b>.',
      'Here it is on a stage in a box. <b>Strings</b> in front, <b>woodwinds</b> and <b>brass</b> behind them, <b>percussion</b> on the right and a <b>harp</b> on the left. You can play all of them at once, or one section, or one single violinist.',
      'Once it plays, hold the mouse over the players. Whoever you point at joins in, always with a note that goes with the rest. Click one, and they go on by themselves until you click again. Start with somebody at the back. They never get asked.',
    ],
    parts: [
      ['stage', 'point at a player and they play', 'the stage'],
      ['like', 'fourteen whole orchestras to pick from', 'sounds like'],
      ['conduct', 'the conductor: from a whisper to everything', 'conductor'],
      ['highPlayers', 'how many play, from one to twelve', 'players'],
      ['highHow', 'long, short, plucked or trembling', 'how'],
      ['hall', 'how much of the concert hall you hear', 'hall'],
    ],
    show: 'orchestra1', like: 'concert hall',
    code: OPERA, lay: opera('orchestra1', 'choir1', 'singer1', 'captive1', 'chords1', 'seq1', 'seq2', 'seq3', 'nebula1'),
    // the orchestra alone; the others walk in with the last try
    from: { 'seq2.on': 0, 'seq3.on': 0, 'captive1.on': 0 },
    intro: 'The house is dark, the orchestra plays four slow chords, and the harp goes up and down the stairs. Nobody has sung yet. Nobody has seen anything either.',
    tries: [
      { title: 'Lift both arms', text: 'CONDUCTOR, slowly, nearly all the way up. It doesn\'t only get louder, it gets brighter, because people who play with all their strength make another sound than people who are careful. You can also take the little conductor on the stage and pull them up and down with the mouse.', set: { 'orchestra1.conduct': 0.9 }, slow: 7000 },
      { title: 'Send nearly everybody home', text: 'PLAYERS of the strings down to one, and the faders of the woodwinds, the brass and the percussion all the way down. A few people are left in a very large hall. It isn\'t much quieter, but suddenly you can hear that it\'s <i>somebody</i>.', set: { 'orchestra1.highPlayers': 1, 'orchestra1.lowPlayers': 1, 'orchestra1.woodLevel': 0, 'orchestra1.brassLevel': 0, 'orchestra1.percLevel': 0 }, aim: 'orchestra1.highPlayers' },
      { title: 'Give them a fright', text: 'HOW to TREMBLING, for all the strings. They move their bows back and forth as fast as they can, on the same notes as before. The chords haven\'t changed at all. So why are you looking over your shoulder?', set: { 'orchestra1.highHow': 3, 'orchestra1.lowHow': 3 }, aim: 'orchestra1.highHow' },
      { title: 'A toy box', text: 'SOUNDS LIKE to TOY BOX. Now they\'re five centimetres tall. The strings get plucked, the horns only dare to say short things, and the hall is a shoe box. The chords come four times a bar, because tiny legs take more steps.', like: 'toy box', set: { 'chords1.play': 2 }, aim: 'orchestra1.like' },
      { title: 'The night after the party', text: 'SOUNDS LIKE to LOST AND DRUNK. Everybody is here, everybody has the right music in front of them, and everybody has a slightly different opinion about it. We\'ve all been to that concert.', like: 'lost and drunk', set: {}, aim: 'orchestra1.like' },
      { title: 'Let the ghost in', text: 'HALL up, and the house fills. A choir, a singer who isn\'t quite a person, and somebody in a cage who says that box five is taken. All of them have a page of their own, with this same music.', set: { 'orchestra1.hall': 0.7, 'seq2.on': 1, 'seq3.on': 1, 'captive1.on': 1 }, aim: 'orchestra1.hall' },
    ],
    more: [
      ['Who sits where, and why', `<p>The quiet ones sit in front and the loud ones at the back. A violin is a small box with four strings on it, so it takes a dozen of them to stand up to one trombone. That's the whole seating plan, really. The rest is politics.</p>
        <p>The plates under the stage say <b>who</b> the knobs and your keyboard are for: one section, or <b>EVERYONE</b>. With EVERYONE the low strings take the lowest note, and the others share out the rest between them.</p>`],
      ['Before it starts, the oboe', `<p>That long note before every concert is an A, and it comes from the <b>oboe</b>. The usual reason is a practical one: an oboe is hard to retune on the spot, and its sound goes through everything. So everybody else goes to the oboe.</p>
        <p>It's many people's favourite moment of the evening. Fifty people looking for the same note, and then finding it. For the opposite, see number 5.</p>`],
      ['The symphony that walked out', `<p>In 1772 Prince Esterházy stayed at his summer palace much longer than planned, and his musicians weren't allowed to have their families there. They asked <b>Joseph Haydn</b>, who was in charge of the music, to say something.</p>
        <p>He wrote a symphony. At the end of it, so the story goes, one player after the other stops, blows out the candle at their desk and leaves. At last only two violins are left. The Prince understood, and the next day the whole court went home.</p>
        <p>It's called the <b>Farewell</b>, number 45. Listen to the last movement, and count them as they go. Number 2 on this page is a bow to it.</p>`],
      ['The most dangerous job in the room', `<p>In January 1687 <b>Jean-Baptiste Lully</b> led a great piece of thanks in Paris, because the King had got over an operation. At that time you kept the beat with a long, heavy staff, and you banged it on the floor. Lully hit his own foot.</p>
        <p>The wound went bad, and he wouldn't let them take anything off. He died in March. The King was fine. Since then the stick has become a good deal smaller.</p>`],
      ['How to frighten people with violins', `<p>For <i>Psycho</i>, in 1960, <b>Bernard Herrmann</b> used nothing but strings. The film was black and white, and he wanted a black and white sound to go with it. Until then strings were mostly for people in love.</p>
        <p>Hitchcock had asked for no music at all in the scene in the shower. Herrmann wrote some anyway, and Hitchcock changed his mind when he heard it. It's a group of violins sawing at one high note, again and again. You can do that here: HOW to SHORT, PLAYERS up, BOW hard, and one key at the top of your keyboard.</p>`],
      ['Two orchestras in every player', `<p>Turn <b>REAL</b> up and you hear recordings of real players. Turn it down, and the same notes are made here on the spot, by strings and pipes that exist only as sums. In between they sit side by side.</p>
        <p>With REAL down you can also ask what they're <b>MADE OF</b>. Glass violins, for example, or violins that turn out to be voices.</p>`],
    ],
    next: [['chords', 'gives them something to play'], ['choir', 'breathes along with them'], ['strike', 'is one thing you hit, instead of fifty people']],
  },
  choir: {
    words: [
      'Two people can\'t sing exactly the same note. One is always a hair higher, one breathes a little sooner, one shakes a little more. With two you notice. With nine it stops being a mistake, and turns into a sound that no single person can make.',
      'Nine masks hang in the dark behind this window, and each one is a singer. You play <b>one</b> note, and they sing it in three groups: one takes your note, and the other two find something under it. If you go on to another note while the first is still held, they all slide there together.',
      'Press the mouse down on the window and move it about. Across is the note, up is how much they shake. They\'ll follow you anywhere, and they\'ll stare at you all the time.',
    ],
    parts: [
      ['voices', 'more breath than voice, a big round choir, or open throats'],
      ['harmony', 'what the other two groups sing under your note'],
      ['waver', 'how far a held note shakes'],
      ['mouth', 'from a closed oh to a wide eh'],
      ['glide', 'how long they take to slide to the next note'],
    ],
    show: 'choir1',
    code: OPERA, lay: opera('choir1', 'orchestra1', 'singer1', 'captive1', 'seq2', 'chords1', 'seq1', 'seq3', 'nebula1'),
    from: { 'seq3.on': 0, 'captive1.on': 0, 'orchestra1.conduct': 0.2, 'choir1.harmony': 1, 'choir1.level': 0.8 },
    intro: 'All of them on one line, and the orchestra very soft behind them. A tune this slow is mostly breathing.',
    tries: [
      { title: 'Let them rub', text: 'HARMONY to CLOSE. One group sings the note right under yours, so close that the two scrape against each other. In school that would be called wrong. Listen to it for a minute, though. It starts to glow.', set: { 'choir1.harmony': 0 } },
      { title: 'Only breath', text: 'VOICES slowly to the left. The voices go and the air stays. They\'re still singing the same tune, but now it\'s as if you\'d heard it through a wall, or a long time ago.', set: { 'choir1.voices': 0 }, slow: 6000 },
      { title: 'Open throats', text: 'VOICES all the way to the right, and the MOUTH wide open. No concert hall any more: this is how you sing to somebody on the other side of a valley. The masks go red. Sit back a bit.', set: { 'choir1.voices': 1, 'choir1.mouth': 0.8 }, slow: 6000 },
      { title: 'Now they wail', text: 'WAVER, slowly, nearly to the top. First it\'s just a voice with some feeling in it. Then it\'s a lot of feeling. And then you\'d like to know what they\'ve seen.', set: { 'choir1.waver': 0.85 }, slow: 8000 },
      { title: 'Fill the house', text: 'The LEVEL goes down a little to make room, the orchestra comes up from the cellar, a singer steps out in front, and somebody in box five has remarks. The choir isn\'t the star any more. But mute it, and the whole house gets smaller.', set: { 'choir1.level': 0.7, 'orchestra1.conduct': 0.5, 'seq3.on': 1, 'captive1.on': 1 }, aim: 'choir1.level' },
    ],
    more: [
      ['How to play it well', `<p>Hold one key and press the next before you let go. That makes them <b>slide</b>, and it's what a choir like this lives on. Short separate notes make them start again each time, which is what the <b>FLICK</b> is for.</p>
        <p>Then <b>wait</b>. The most common mistake with a choir is too many notes. Two in a bar is plenty. Give them a long REVERB, and one would do.</p>
        <p>With a GAMEPAD you can do all this with a finger: across the touchpad for the notes, up and down for the WAVER.</p>`],
      ['The tape that went round', `<p>In the 1980s <b>Peter Murphy</b>, the singer of Bauhaus, lent a cassette to Ivo Watts-Russell, who ran the record label 4AD. It was a copy of a copy of a copy, and on it were women from Bulgaria. They sang notes right next to each other, at full strength, without a trace of doubt.</p>
        <p>He went looking for where it came from and found <b>Marcel Cellier</b>, a Swiss who had been collecting such recordings and had put them out himself in 1975, when hardly anybody noticed. In 1986 4AD released them again. The label's customers wore black and had never bought a folk record in their lives. They loved it. The next volume won a Grammy.</p>
        <p>The record is <i>Le Mystère des Voix Bulgares</i>. Start with <i>Pilentze Pee</i>. Then sit down.</p>`],
      ['The wedding at the start of the machine', `<p>When <b>Kenji Kawai</b> wrote the music for <i>Ghost in the Shell</i> in 1995, he heard a choir in the Bulgarian manner over old, simple drums. He gave it to Japanese <b>folk singers</b>, because of their voices, and it became something that belonged to neither country.</p>
        <p>It's said to be an old wedding song, and in the film you hear it while a body is being built. This choir was made with that sound in mind. There's a demo here that goes further down that road: <b>Ghost in the Controller</b>.</p>`],
      ['The piece you weren\'t allowed to take home', `<p>For a long time the Pope's own choir had a piece that nobody else could have, the <b>Miserere</b> by Gregorio Allegri. Copying it was forbidden, and they say you could be thrown out of the Church for it.</p>
        <p>In 1770 a boy of fourteen heard it in Rome, went back to his room and wrote it down from memory. His father was so proud that he put it in a letter, which is how we know. The boy was <b>Mozart</b>. Scholars argue about how hard it really was. None of them have tried it at fourteen.</p>`],
      ['The nine of them', `<p>There are nine, and in the middle of <b>VOICES</b> there are fifteen, because that's where it should be big. The front row takes your note and the ones behind sing under it. Each has a shake and a timing of her own, so no two moments are the same.</p>
        <p>They've no names. If you give them some, don't tell the others.</p>`],
    ],
    next: [['singer', 'can do words'], ['captive', 'has given up on notes'], ['harmonizer', 'makes a choir out of you']],
  },
  singer: {
    words: [
      'Your voice is a buzz. Two small folds in your throat clap together a few hundred times a second, and on its own that sounds like an angry fly. Everything else, every word you ever said, is made by your mouth, your tongue and your teeth out of that buzz.',
      'The <b>SINGER</b> does the same, only with numbers. Write something on its strip of paper, and it works out how each word is said. Then every note it gets takes the next <b>syllable</b>. So you write the words, and a SEQUENCER or your keyboard has the tune.',
      'Click the paper while it sings, and write something of your own. Your name is a good start. It\'ll get some words wrong, and it\'ll do so with great conviction, like all great singers.',
    ],
    parts: [
      ['size', 'how big the head is: a child, a grown up, a giant'],
      ['snap', 'slides like a person, or jumps onto each note'],
      ['machine', 'sings through a metal tube, a step at a time'],
      ['breath', 'from a clear voice to a whisper'],
      ['glitch', 'syllables stutter and get stuck'],
      ['loop', 'says its line round and round, on the beat', 'loop'],
    ],
    show: 'singer1',
    code: OPERA, lay: opera('singer1', 'orchestra1', 'choir1', 'captive1', 'seq3', 'chords1', 'seq1', 'seq2', 'nebula1'),
    from: { 'seq2.on': 0, 'captive1.on': 0, 'orchestra1.conduct': 0.25, 'singer1.level': 0.6 },
    intro: 'She\'s made of sums, she has never seen a stage, and tonight she has the main part. Somebody wrote her a line about the lamps.',
    tries: [
      { title: 'Take the person out', text: 'SNAP and MACHINE all the way up. No more sliding from note to note: she jumps, lands and stays there, and her mouth moves in steps. It\'s the sound of every robot who ever wanted to be loved.', set: { 'singer1.snap': 1, 'singer1.machine': 1 } },
      { title: 'Give her a bigger head', text: 'SIZE all the way up. The notes are the same, but they come out of a giant now. That\'s how you can tell a child from a grown up who sings the same note: you hear how big the room behind the teeth is.', set: { 'singer1.size': 1 }, slow: 4000 },
      { title: 'Only the air', text: 'BREATH all the way up. The buzz is gone, and the mouth goes on shaping air, so she whispers the whole aria. You can still make out the words. Keep that in mind for the one in the cage.', set: { 'singer1.breath': 1, 'singer1.level': 0.7 }, slow: 4000, aim: 'singer1.breath' },
      { title: 'Something is wrong with her', text: 'GLITCH far up. She stutters, repeats herself and gets stuck in the middle of a word, always in time. The audience thinks it\'s modern. The ghost knows better.', set: { 'singer1.glitch': 0.8 } },
      { title: 'Take the tune away', text: 'LOOP on, and nobody gives her notes any more. Now she just talks, with a melody of her own, and goes round and round. MOOD says how she feels about it. Try CURIOUS, and everything becomes a question.', set: { 'seq3.on': 0, 'singer1.loop': 1, 'singer1.level': 0.8 }, aim: 'singer1.loop' },
      { title: 'She isn\'t alone', text: 'CHOIR up, and she gets two sisters, one on each side. Then the real choir joins in, and the orchestra lifts its bows, and up in box five somebody whispers that she should sing louder.', set: { 'singer1.choir': 0.6, 'seq2.on': 1, 'orchestra1.conduct': 0.5, 'captive1.on': 1 } },
    ],
    more: [
      ['What you can write on the paper', `<p>One <b>note</b> takes one <b>syllable</b>, so "nobody" needs three. A <b>~</b> holds the last vowel on one more note, which is how long words are sung in every opera. In a loop a <b>-</b> is a rest.</p>
        <p>If a word comes out wrong, spell it the way it sounds. People have done that with singers for centuries. <b>[HH AH L OW1]</b> in brackets says a word by its sounds, for the stubborn cases.</p>
        <p>Hold a chord and she sings it in several voices at once, all on the same word.</p>`],
      ['The head on the table', `<p>In 1846 you could pay to see a talking machine at the Egyptian Hall in London. It was called the <b>Euphonia</b>. It had bellows for lungs, a mouth and a tongue, a keyboard to play them, and the face of a woman hanging in front. <b>Joseph Faber</b> had worked on it for a good part of his life.</p>
        <p>It spoke several languages, and it could sing <i>God Save the Queen</i>. A visitor who wrote about it later said the voice came "as if from the depths of a tomb". People were impressed, and went home, and didn't tell their friends. It wasn't a success.</p>
        <p>He was only a hundred and fifty years early.</p>`],
      ['The first song a computer sang', `<p>In 1961, at Bell Labs in New Jersey, a computer the size of a room sang <i>Daisy Bell</i>, the old song about a bicycle made for two. <b>John Kelly</b> and <b>Carol Lochbaum</b> made its voice, and <b>Max Mathews</b> the accompaniment.</p>
        <p>The writer <b>Arthur C. Clarke</b> came by on a visit and heard it. A few years later he wrote <i>2001: A Space Odyssey</i>. In it a computer named HAL is switched off piece by piece, and the last thing it does is sing. Now you know which song, and why that one.</p>
        <p>You can find the recording. It's rather sweet, and it'll stay with you.</p>`],
      ['Why she sounds a little odd', `<p>She isn't made of recordings. There's no person whose voice this is. All there is are about forty speech sounds, written down as numbers, and a mouth that moves from one to the next.</p>
        <p>Real mouths are lazier and cleverer than that. But I wouldn't want her perfect. A perfect voice is somebody. This one is nobody in particular, and that's why you can give her any words you like.</p>`],
    ],
    next: [['captive', 'has only the breath left'], ['choir', 'has nine of them and no words'], ['robot', 'does it with a growl']],
  },
  captive: {
    words: [
      'Whisper something. Now try to whisper a tune. It doesn\'t really work, does it? When you whisper, the folds in your throat stand open and don\'t swing, so there\'s no note, only air. That\'s also why you can\'t tell from a whisper who it was.',
      'There\'s somebody in this cage. It has no voice left, only breath, and it says what is written on the <b>card</b>, a sentence at a time. It will also take a sound that you plug into <b>IN</b>, and take the voice out of that.',
      'It looks at your mouse. If you click it, it says the next thing. The sign says not to answer it, and I\'d go along with that.',
    ],
    parts: [
      ['say', 'the next phrase, right now', 'say it'],
      ['stuck', 'hold it: it can\'t get past the last syllable', 'stuck'],
      ['voice', 'a megaphone, a broken robot, or a monster'],
      ['restless', 'it hurries, stammers and comes to the bars'],
      ['far', 'right at your ear, or at the far end of a hall'],
      ['guest', 'how loud the sound from IN whispers', 'from in'],
    ],
    show: 'captive1',
    code: OPERA, lay: opera('captive1', 'singer1', 'orchestra1', 'choir1', 'chords1', 'seq3', 'seq1', 'seq2', 'nebula1'),
    from: { 'seq2.on': 0, 'seq3.on': 0, 'orchestra1.conduct': 0.2, 'captive1.level': 0.75 },
    intro: 'The orchestra plays, very softly, and from the box that\'s always empty somebody has something to say. Put headphones on if you have any.',
    tries: [
      { title: 'Go on, ask it', text: 'The SAY IT key. It says the next thing on its card, whether it was its turn or not. There are four, and then it begins again. Click the card and give it something else to be bitter about.', press: 'say', aim: 'captive1.say', set: {} },
      { title: 'It can\'t get past it', text: 'STUCK is held down for you. The last syllable comes again and again, on the beat, like a record with a scratch. Press again to let it go on. It\'s unpleasant, and it\'s also a very good hi-hat.', holds: 'stuck', aim: 'captive1.stuck', set: {} },
      { title: 'Something bigger says it too', text: 'VOICE to MONSTER. There was one in the cage. Now a second one says every word along with it, and it\'s a good deal larger. We didn\'t put it there.', set: { 'captive1.voice': 2 } },
      { title: 'Come to the bars', text: 'RESTLESS all the way up, and more of the OTHERS. It talks faster, it stammers, and when it has finished, others in the dark take up its last word.', set: { 'captive1.restless': 1, 'captive1.others': 0.8 } },
      { title: 'Give it its voice back', text: 'THROAT, slowly, all the way up. The air begins to buzz, and there\'s somebody. That\'s all it ever asked for. I\'m not sure it\'s better now.', set: { 'captive1.throat': 1 }, slow: 7000 },
      { title: 'Steal the singer\'s', text: 'FROM IN up and its own WORDS down. A singer is plugged into IN, and her own channel is shut, so you only hear what the cage makes of her. The words are hers and the tune is almost there, but the voice is gone. Press again and she gets it back. Probably.', set: { 'captive1.guest': 0.75, 'captive1.own': 0, 'seq3.on': 1, 'ch3.level': 0 }, aim: 'captive1.guest' },
    ],
    more: [
      ['The house this rack is about', `<p>The opera in Paris, the <b>Palais Garnier</b>, really has water under it, in a great vaulted tank far down in the cellar. In May 1896 a counterweight of the chandelier came down through the ceiling during a performance and killed a woman in the audience. It was her first evening at the opera.</p>
        <p>People had talked of a ghost there anyway. A journalist called <b>Gaston Leroux</b> put all of it together in 1910, the lake, the chandelier and the talk, and wrote <i>The Phantom of the Opera</i>. In the book the ghost demands that <b>box five</b> is always kept free for him.</p>
        <p>If you go on a tour there today, they'll show you box five. There's a small brass plate on it that says whose it is.</p>`],
      ['The voices in the cellar', `<p>This one is true, and better than the book. In 1907 the head of a gramophone company gave the Paris Opera a set of records with the greatest singers of the day: <b>Caruso</b>, <b>Melba</b>, <b>Patti</b>. They were sealed up in metal urns and locked into a room in the cellar, under that same house, with orders that nobody was to open them for a <b>hundred years</b>. In 1912 more were added, and a gramophone, in case people in the future had forgotten how to play them.</p>
        <p>When somebody went into that room again in the 1980s, it had been broken open. By one account one of the urns was empty, and the gramophone was gone. Nobody knows who wanted it.</p>
        <p>The rest waited until their time was up, and then they were played again. You can buy them: <i>Les Urnes de l'Opéra</i>. So there really were voices locked up under the opera, for a century, and they really can be heard.</p>`],
      ['Why a whisper gets under your skin', `<p>You only whisper to somebody who's close. So when you hear one, a very old part of you says: it's right behind me. It doesn't matter that it came out of a loudspeaker.</p>
        <p>That's why it works best <b>quiet</b>. Leave <b>FAR</b> down, so it's at your ear, and let the music be large around it. If you make it loud, it's only a noise.</p>`],
      ['A whisper is a drum', `<p>It's nearly all consonants, and consonants are hisses and clicks. So put <b>RHYTHM</b> on 1/8 and SPEAKS on every bar, and it becomes percussion that happens to mean something. "Box five is mine" is a rather good hi-hat pattern.</p>
        <p>If you plug DRUMS or a guitar into <b>IN</b>, they'll whisper too. It's best with something that already sounds a bit like speech.</p>`],
      ['Its friends next door', `<p>With an <b>INDUSTRIAL BAND</b> in the rack it listens to the pressure through the wall. When the band gets loud, it gets restless, and when the band is cut off, it uses the silence. <b>WITH THE BAND</b> says how much it cares. It cares a lot.</p>`],
    ],
    next: [['industrial', 'is the band next door'], ['singer', 'still has her voice, for now'], ['dub', 'says things too, and in a much better mood']],
  },
  marbles: {
    words: [
      'A marble falls down a board full of pegs. Each time it hits one, a note plays. That\'s all this module does, and you can watch it for an hour.',
      'It makes no sound itself: plug it into something that does, and it plays that. <b>Where</b> the marble hits decides the note, low on the left and high on the right, like a piano. <b>When</b> it hits decides the rhythm. So if you move a peg, you\'ve changed the tune.',
      'Marbles have no dice in them. The same marble from the same place takes the same way down every time, so you get a tune that comes back, and not just a clatter. Click anywhere on the board to let go of one yourself.',
    ],
    parts: [
      ['start', 'where it starts'],
      ['every', 'how often one falls'],
      ['gravity', 'the Moon, or Jupiter'],
      ['bounce', 'clay, or a rubber ball'],
      ['beat', 'hits wait for it, or not'],
      ['chance', 'no two falls the same'],
    ],
    show: 'marbles1',
    code: ARCADE, lay: arcade('marbles1', 'strike1', 'chords1', 'poly1', 'bass1', 'pinball1', 'drums1', 'nebula1'),
    from: { 'pinball1.on': 0, 'drums1.on': 0, 'strike1.from': 0 },
    intro: 'One marble every two bars, on a wooden bar that rings, over four chords. Nobody wrote this tune. I let marbles fall down about three thousand boards and kept the one that could sing.',
    tries: [
      { title: 'Let go of it somewhere else', text: 'DROP AT, over to the right. The board is the same and so are the chords, but the marble takes another way down, and that\'s another tune. This slider is a whole songbook.', set: { 'marbles1.start': 0.8 }, slow: 700 },
      { title: 'Take the board to the Moon', text: 'GRAVITY nearly all the way down. The marble drifts from peg to peg and takes its time, and before it\'s at the bottom the next one is already on its way. So now the tune plays along with itself.', set: { 'marbles1.gravity': 120 } },
      { title: 'A rubber ball', text: 'BOUNCE nearly all the way up. It can\'t leave anything alone: it hits a peg, comes back and hits it again, so the tune gets little stutters and trills.', set: { 'marbles1.bounce': 0.92 } },
      { title: 'Let it fall like a real marble', text: 'ON THE BEAT all the way down. Until now each hit has waited politely for the next step. Now you hear them exactly when they happen, as you would in a room. Real marbles have no manners.', set: { 'marbles1.beat': 0 } },
      { title: 'Rain', text: 'EVERY to one beat, and some CHANCE, so that none of them follows the one before. The tune comes apart into drops. It\'s still in key, because the STRIKE only has notes that go together.', set: { 'marbles1.every': 0, 'marbles1.chance': 0.5 } },
      { title: 'Open the arcade', text: 'Somebody has switched on the lights. A PINBALL table starts to play itself, with DRUMS behind it, and your marble goes on over the top as if nothing had happened. Have a look further down the rack.', set: { 'pinball1.on': 1, 'drums1.on': 1 }, aim: 'marbles1.on' },
    ],
    more: [
      ['Write a tune with your hands', `<p>Take a peg from the tray and put it on the board, or drag one that's there. A <b>peg</b> kicks the marble away, a <b>bar</b> lets it roll off to one side. You turn a bar with the mouse wheel.</p>
        <p>You change everything after the peg you move, and nothing before it. So work from the top down: get the first two notes right, then the third. If it goes wrong, ctrl+Z brings the old board back.</p>
        <p>Or be lazy, which I was, and press <b>NEW BOARD</b> until one of them surprises you.</p>`],
      ['A wall of pins that lost a lot of people their wages', `<p>This board has a big brother in Japan, called <b>pachinko</b>. By most accounts it began in the 1920s as a toy for children, the "Corinth game", after a game with balls and nails that came from abroad. The children are said to have named it after the noise it makes: <i>pachi pachi</i>.</p>
        <p>After the war the parlours spread from the city of <b>Nagoya</b>. Gambling for money isn't allowed, so you win a prize instead. You carry it outside, to a little window that has nothing whatsoever to do with the parlour, and there they happen to buy exactly such prizes. Everybody is very surprised every time.</p>
        <p>What you should really look up is the sound: a full parlour is thousands of steel balls at once. It's the loudest rain in the world.</p>`],
      ['The man who proved something with it', `<p>In the 1870s an Englishman called <b>Francis Galton</b> had a board like this made for a talk in London. Every ball that falls through the pins goes left or right by pure luck. You can't say where any one of them will end up.</p>
        <p>But let hundreds fall, and at the bottom they always pile up into the same smooth hill: many in the middle, few at the edges. Luck, if you have enough of it, has a shape. You can try it here: turn CHANCE up and see which notes come most often.</p>`],
      ['Two thousand marbles and a crank', `<p>In 2016 a Swedish musician, <b>Martin Molin</b> of the band <b>Wintergatan</b>, showed a machine of plywood that plays a vibraphone, a bass and drums with about 2000 steel marbles, all of it by turning a crank. He had set aside two months to build it. It took him more than a year.</p>
        <p>Look for the video called <i>Marble Machine</i>. Watch his face when the bass comes in. Then remember that somebody had to pick up all the ones that missed.</p>`],
      ['Things to hang under it', `<p>Lower notes and a slow <b>EVERY</b> on a BASS, and the marble is a bass player with odd ideas. With <b>LOUD + SOFT</b> up, hard hits are louder, which helps a lot on a PIANO.</p>
        <p>If you plug what it plays into <b>RIPPLES</b>, each hit drops into the water at the place where it happened on the board. It's as pretty as it sounds.</p>`],
    ],
    next: [['strike', 'gives it something to hit'], ['ripples', 'lets every hit fall into water'], ['pinball', 'is the same idea after three coffees']],
  },
  pinball: {
    words: [
      'This is a pinball table, a real one, with flippers and a ball. You can play it, and it doesn\'t matter to the music whether you\'re any good. Every bumper is a drum or a bell, so whatever the ball does, that\'s the beat.',
      'If you have your hands full, it <b>plays itself</b>. It shoots the ball, keeps it up with the flippers, misses now and then and shoots another. No two balls are the same, so it\'s a drummer who never quite repeats himself, and who\'s always in time.',
      'You can take the bumpers off, put others on and move them about, so you build the drum kit by building the table.',
    ],
    parts: [
      ['launch', 'a ball, now', 'shoot'],
      ['skill', 'how good it is at this'],
      ['balls', 'how many it keeps in play'],
      ['slope', 'lazy, or steep and fast'],
      ['kick', 'how hard they hit back'],
      ['kit', 'which drums the bumpers are'],
      ['on', 'off: your turn', 'plays itself'],
    ],
    show: 'pinball1',
    code: ARCADE, lay: arcade('pinball1', 'marbles1', 'strike1', 'drums1', 'chords1', 'poly1', 'bass1', 'nebula1'),
    from: { 'marbles1.on': 0, 'drums1.on': 0, 'strike1.from': 0 },
    intro: 'The same four chords as in the rack of MARBLES, but late in the evening, and the only drummer is a table. It plays itself for now. Give it a bar or two after each press, since the ball has to get there first.',
    tries: [
      { title: 'Four balls at once', text: 'BALLS to 4. On a real table that\'s called multiball, and it\'s when people start to shout. Here it\'s a drummer who has grown three more pairs of arms.', set: { 'pinball1.balls': 4 } },
      { title: 'Play in a church', text: 'KIT to CATHEDRAL, and a longer BELL LENGTH. Please keep your voices down, somebody is trying to get a high score.', set: { 'pinball1.kit': 6, 'pinball1.length': 2.5 }, aim: 'pinball1.kit' },
      { title: 'Lift the back legs', text: 'SLOPE and BUMPER KICK up. The ball comes down faster and gets thrown back harder, so there are more hits, and they come in bunches.', set: { 'pinball1.slope': 1300, 'pinball1.kick': 900 } },
      { title: 'Let a beginner play', text: 'HOW WELL all the way down. The flippers now come too late, and soon you\'ll hear a gap, then a new ball. A gap isn\'t a mistake in music. A drummer who sometimes stops is worth more than one who never does.', set: { 'pinball1.skill': 0 } },
      { title: 'Your turn', text: 'PLAYS ITSELF is off, so it\'s all yours. Press SHOOT, or pull the plunger on the right down and let go. The left half of the table is the left flipper and the right half the right one. After a click on the table the arrow keys do it too.', set: { 'pinball1.on': 0 } },
      { title: 'Everybody in', text: 'DRUMS come in with a straight beat, and a marble starts to fall down its board with a tune of its own. Now the table no longer has to keep the time, so it can show off.', set: { 'drums1.on': 1, 'marbles1.on': 1 }, aim: 'pinball1.level' },
    ],
    more: [
      ['When this was a crime', `<p>In January 1942 the mayor of New York, <b>Fiorello La Guardia</b>, banned pinball. It was gambling, he said, it took the lunch money out of children's pockets, and the mob was behind it. The police carried off thousands of machines. For the newspapers he smashed some himself, with a sledgehammer, and what was left was thrown into the water.</p>
        <p>The ban lasted for over <b>thirty years</b>. In all that time New York had pinball the way it had once had whiskey: in the back room, if they knew you.</p>`],
      ['The shot that made it legal', `<p>It all hung on one question: is it luck or skill? In 1976 the city council had a young magazine editor come in, <b>Roger Sharpe</b>, who knew more about pinball than anybody.</p>
        <p>So he did something mad. He said that if he pulled the plunger back just right, the ball would go through one certain lane, and he pointed at it. Then he let go, in front of all of them. It went through that lane.</p>
        <p>They voted to lift the ban. He has compared it to <b>Babe Ruth</b> pointing at the stand before he hit the ball there. There's a film about him now, and I'd like you to think of that council whenever you press SHOOT.</p>`],
      ['The table without flippers', `<p>To be fair to the mayor: when he banned it, pinball had <b>no flippers</b>. You shot the ball, you leaned on the table, and you hoped. The first table with flippers was <b>Humpty Dumpty</b> in 1947, by Harry Mabs for the firm of Gottlieb. It had six of them, up both sides of the table.</p>
        <p>Turn off PLAYS ITSELF, shoot a ball and keep your hands in your lap, and you have the game he saw. He had a point.</p>`],
      ['A rock opera, saved by a pinball table', `<p>In 1969 <b>Pete Townshend</b> of The Who played an early version of <i>Tommy</i> to his friend <b>Nik Cohn</b>, a critic, who wasn't very taken with it. But Cohn was mad about pinball. And what if the boy in the story were a pinball champion? In that case, said Cohn, it would be a masterpiece.</p>
        <p>That gave us <b>Pinball Wizard</b>. Townshend has called it a clumsy song, and has also said that he tells this story taller than it was. Listen to the first half minute, to that acoustic guitar going like a table with four balls on it, and make up your own mind.</p>`],
      ['Build your own kit', `<p>Drag bumpers from the tray. There's a kick, a snare, a hi-hat, a clap, a tom and a <b>bell</b>, and the bell plays a note, higher the further right it stands. Put the kick just above the flippers, where the ball always comes by, and the hi-hats up at the top, where it rattles about.</p>
        <p>With a cable from its <b>notes</b> to another instrument, the bells play that instead.</p>`],
    ],
    next: [['drums', 'keep the time, so that it doesn\'t have to'], ['marbles', 'has the tune'], ['delay', 'makes one ball sound like five']],
  },
  strike: {
    words: [
      'Take something and hit it. A string, a wooden bar, a sheet of metal, a bell, a drum skin, a tube. This module works out how the thing would really ring, and you pick what it is and what you hit it with.',
      'Everything that rings has a few favourite ways to swing, all of them at the same time, and each one is a tone of its own. In a string they fit together neatly, so you hear one clear note. In a bell or a gong they hardly fit at all, and that\'s what makes them sound like metal.',
      'You can play it with the keyboard, or click the thing itself: it rings from the very place you hit, and you see it bend.',
    ],
    parts: [
      ['thing', 'what you hit', 'the thing'],
      ['hit', 'what you hit it with', 'the hitter'],
      ['where', 'at the edge, or in the middle'],
      ['force', 'a touch, or a good whack'],
      ['ring', 'gone at once, or it goes on and on'],
      ['size', 'the same note, on something small or huge'],
    ],
    show: 'strike1',
    code: ARCADE, lay: arcade('strike1', 'marbles1', 'chords1', 'poly1', 'bass1', 'drums1', 'pinball1', 'nebula1'),
    from: { 'pinball1.on': 0, 'drums1.on': 0 },
    intro: 'You may know this tune: a marble plays it on the board below. It stays the same all the time. What changes is the thing it falls on.',
    tries: [
      { title: 'Hang up a bell', text: 'The big dial at the top right, to BELL. The notes no longer make way for each other: they hang in the air and mix. It suddenly sounds like Sunday.', set: ringing(3, 1, 0.12, 0.8, 0.75) },
      { title: 'Hammer on a string', text: 'The same stick, on a STRING. That\'s a dulcimer, which people have hit with little hammers for centuries. Add keys, so that you don\'t have to hold the hammers yourself, and it\'s nearly a piano.', set: ringing(0, 1, 0.2, 0.7, 0.55) },
      { title: 'Hit a sheet of metal', text: 'PLATE, in the middle. It has far too many tones, and it splashes. A gong is this with better manners.', set: ringing(2, 1, 0.5, 0.7, 0.7) },
      { title: 'Stroke it instead', text: 'Back to the wooden bar, but the lower dial goes to BOW. Nobody hits anything now: a violin bow is drawn along the edge, and the bar sings for as long as the note is held. People really do this with vibraphones.', set: ringing(1, 3, 0.8, 0.55, 0.7, 1.2), aim: 'strike1.hit' },
      { title: 'Find the dead spot', text: 'WHERE goes to 0.45, and the note almost disappears: only a thin click is left. You\'re hitting the bar at the one place that stands still while the rest swings. That\'s also where the bars of a real marimba lie on their cords, so that nothing gets in their way.', set: ringing(1, 1, 0.45, 0.55, 1), aim: 'strike1.where' },
      { title: 'Let the drums hit it', text: 'DRUMS are plugged into IN, and their own channel is shut, so you don\'t hear them. But every kick lands on the bar, HOW HARD is all the way up, and it rings with the last notes that the marble has left there. The marble only comes every four bars now.', set: { 'strike1.force': 1, 'drums1.on': 1, 'drums1.level': 1, 'ch4.level': 0, 'marbles1.every': 4 }, slow: 600 },
    ],
    more: [
      ['It matters where you hit it', `<p>In 1978 a grave was opened in China, that of <b>Marquis Yi of Zeng</b>, who died around 433 BC. He had taken his orchestra with him. Among other things there was a rack with some <b>sixty-five bronze bells</b>, the smallest about as long as a hand, the largest taller than a child, and still in tune.</p>
        <p>And each of them has <b>two notes</b>. They aren't round like ours but shaped like an almond. Hit one in the middle and you get one note, hit it further to the side and you get another, a third away. The names of both are written on the bell. Somebody worked that out in bronze about two thousand four hundred years ago.</p>
        <p>Click along the thing on the stage, from the edge to the middle, and you'll hear what they were after.</p>`],
      ['You can see it, with sand', `<p>A German called <b>Ernst Chladni</b> scattered sand on a metal plate and drew a violin bow along its edge. The sand jumped away from wherever the plate swung and stayed where it stood still, and that drew stars, grids and rings. He travelled round Europe with it, and showed it to <b>Napoleon</b> too.</p>
        <p>Napoleon was so taken with it that he offered a prize of 3000 francs to whoever could explain it. Only one person sent something in: <b>Sophie Germain</b>, a woman who had never been allowed to study. They sent her back twice. The third time, in 1816, she won.</p>
        <p>Look for "Chladni plate" in any place with videos. It's still the best magic trick in physics.</p>`],
      ['Do not hit it too hard', `<p><b>Big Ben</b> in London had been ringing for only a couple of months in 1859 when it cracked, because the hammer was too heavy. It was silent for four years. Then they turned the bell a little, so that the hammer would land on a good part, and took a lighter one. It still has the crack. You've heard it: that's part of the sound.</p>
        <p>In 1973 <b>Mike Oldfield</b> was recording an album, all of it more or less by himself, and at its climax wanted a set of tubular bells. They weren't loud enough with the hammer that belongs to them. So he took a claw hammer from the toolbox. By most accounts the bells didn't survive it, but the album is named after them: <i>Tubular Bells</i>. THE THING to TUBE, HOW HARD all the way up.</p>`],
      ['Can you hear what shape it is?', `<p>If somebody hits a drum in the next room, can you tell its shape from the sound alone? The mathematician <b>Mark Kac</b> asked that in 1966. It's a wonderful question, since it sounds like one for children and nobody could answer it.</p>
        <p>In 1992 three others found two drums, both with odd corners, that look quite different and would sound exactly the same. So the answer is no, not always. But you can hear how <b>large</b> it is, and that's what the SIZE knob is for.</p>`],
      ['It listens too', `<p>With a cable in <b>IN</b> any sound strikes it, not just drums. A voice makes the string hum along, as a piano does when you sing into it with the pedal down. Hold a chord on the keyboard first, so that it knows which notes to ring with.</p>`],
    ],
    next: [['marbles', 'hits it for you, all evening'], ['drums', 'can play it through its <b>IN</b>'], ['nebula', 'gives the bells a tower']],
  },
  cassette: {
    words: [
      'A cassette player with ten old voices on its shelf. Three presidents, a turtle, a talking machine, three men on their way to the Moon. The oldest is a man from Paris who sang a line of <i>Au clair de la lune</i> in April 1860. He\'s the one singing here.',
      'It plays them like any tape, and because it\'s tape you can also do the wrong things with it: too fast, too slow, backwards, or with your hand on the reel. Tape has no idea of pitch and speed as two separate things. Slower is always deeper.',
      'You can mark a stretch of it and let it go <b>round</b>. With IN TIME on, every round starts on the beat, and that\'s how a man who died in 1879 gets to sing with a band.',
    ],
    parts: [
      ['speed', 'slower and deeper, or up'],
      ['wobble', 'a tired motor'],
      ['hush', 'less crackle between words'],
      ['tone', 'clear, or through a wall', 'BRIGHTNESS'],
      ['grid', 'each round waits for the beat', 'IN TIME'],
      ['back', 'the other way round', 'BACKWARDS'],
    ],
    show: 'cassette1',
    code: NIGHT, lay: night('cassette1'),
    from: { 'cassette1.on': 1, 'sprout1.plays': 0 },
    intro: 'The first voice anybody ever wrote down, and a small band that turned up a hundred and sixty-odd years late. He sings his line, then the band has a moment to itself, then he starts again. I found out which notes he sings and put the chords under them.',
    tries: [
      { title: 'Make the mistake of 2008', text: 'SPEED to twice what it was. This is the voice the whole world heard first: a girl, singing sweetly out of the past. There was no girl. Somebody had the speed wrong, and it took a year to notice. The story is under the page.', set: { 'cassette1.speed': 2.03 } },
      { title: 'The giant of Paris', text: 'SPEED to half. He\'s exactly an octave lower, so he\'s still in tune, and he takes twice as long over everything. You can hear now how he wavers on the long notes.', set: { 'cassette1.speed': 0.5075 } },
      { title: 'Sing it back to front', text: 'BACKWARDS on. Every word breathes in instead of out. It fits the chords just as well as before, because the notes are the same ones, only in the other order.', set: { 'cassette1.back': 1 } },
      { title: 'Forget it in a hot car', text: 'WOBBLE nearly up and BRIGHTNESS down. The motor staggers and the top is gone. Everybody who had a car in 1985 knows this sound, and owned at least one tape that did it.', set: { 'cassette1.wobble': 0.8, 'cassette1.tone': 0.3 } },
      { title: 'Change the tape', text: 'The cassette goes back on the shelf and another one goes in: <i>Le Lac</i>, a French poem of 1820, read by a woman called Ezwa. In it somebody in love begs time to stop. The tape runs straight through, and the band plays along.', set: { 'cassette1.reel': 8, 'cassette1.a': 0, 'cassette1.b': 0 }, aim: 'cassette1.on' },
      { title: 'Make a choir out of him', text: 'One press on the key marked SAMPLER, at the bottom right. It copies his whole line into the SAMPLER further down, and that plays the chords with it. Now he has a cloud of himself behind him.', press: 'sampler', set: { 'sampler1.level': 0.6 }, keeps: ['sampler1.level'], aim: 'cassette1.sampler' },
    ],
    more: [
      ['The girl who was a man', `<p>His name was <b>Édouard-Léon Scott de Martinville</b>, and he was a printer. He wanted sound to do what light does in a photograph: to draw itself. So he let it shake a bristle, and the bristle scratched a wavy line into soot on paper. That was all. He could look at a voice. It never crossed his mind to play one back.</p>
        <p>In 2008 a group called <b>First Sounds</b> scanned the paper and turned the line into sound again. It made the news everywhere: a girl or a young woman, from 1860. A year later they understood that they'd played it <b>twice too fast</b>. At the right speed it's a man, singing slowly and with great care. It's almost certainly Scott himself, testing his machine.</p>
        <p>So the first person we can hear singing had no audience and no idea that he'd ever have one. He has one now.</p>`],
      ['Forty minutes of snoring', `<p>One night in 1965 <b>Keith Richards</b> of the Rolling Stones woke up with a tune in his head. He had a small Philips cassette recorder by the bed, so he played it a few bars and went back to sleep. In the morning he remembered nothing, but the tape had run to its end.</p>
        <p>He wound it back. First came the riff of <i>Satisfaction</i>, on an acoustic guitar. Then came the sound of a guitar pick being dropped, more or less, and about forty minutes of snoring.</p>
        <p>The moral isn't that you should sleep more, though you should. It's that the machine has to be <b>right there</b> when the idea comes.</p>`],
      ['A block of wood in a pocket', `<p><b>Lou Ottens</b> led the team at Philips that made the cassette, shown in Berlin in 1963. The story goes that he cut a block of wood that fitted into his jacket pocket and told his people: that big.</p>
        <p>The block should be in a museum. It isn't. He had a flat tyre one day, propped the jack up on it, and drove off without it.</p>`],
      ['Mark a stretch and pass it on', `<p>Drag along the picture of the tape to mark a piece, then press LOOP. IN TIME rounds it up to whole steps, so it never cuts anybody off.</p>
        <p>The three pale keys at the bottom right give your mark to a <b>DUB VOICE</b>, a <b>VOICE RECORDER</b> or a <b>SAMPLER</b> on the same rack, as if they'd recorded it themselves. The first chops it up, the second lets you layer it, the third turns it into an instrument.</p>
        <p>And put your hand on the reel. Hold it and he stops. Push it and he hurries. It's how DJs scratch, only slower and with more respect.</p>
        <p>If you want it quicker and with less, plug an <b>LFO</b> into BACKWARDS. The page of the <b>CROSSFADER</b> has a rack that does it.</p>`],
      ['Whom to thank', `<p>The voice of 1860 is played back by Patrick Feaster and <b>First Sounds</b> (firstsounds.org), who gave it away under CC BY 4.0. We joined two takes, evened out how loud they are, and here we loop the first one a hair faster than it was. Where the other tapes come from is written on the card of each cassette.</p>`],
    ],
    next: [['sampler', 'plays chords with one second of him'], ['dub', 'takes the words apart'], ['space', 'flies along with another of these tapes']],
  },
  chatter: {
    words: [
      'Somebody left the radio on, and it\'s picking up the Moon. A ground station calls, a ship answers, and between them there are pips, pings and hiss. It never stops and it never quite says anything, which is why it\'s so good to have in the background.',
      'The voices are real. They are Apollo 11 and Mission Control in July 1969, cut into calls and answered in a new order every time. You can also have them backwards, or in a language that nobody speaks.',
      'The machines around them play <b>in tune</b>: every beep is a note of the chord that the rest of the rack is on. So you can turn them up as loud as you like and nothing goes sour.',
    ],
    parts: [
      ['voices', 'real, reversed or made up'],
      ['busy', 'how much they talk', 'TALK'],
      ['often', 'how busy they are', 'MACHINES'],
      ['far', 'next door, or far out', 'DISTANCE'],
      ['noise', 'the hiss that\'s always there', 'STATIC'],
      ['whistleVol', 'faraway lightning', 'WHISTLERS'],
    ],
    show: 'chatter1',
    code: NIGHT, lay: night('chatter1'),
    from: { 'chatter1.on': 1, 'chatter1.often': 0.5, 'sprout1.plays': 0 },
    intro: 'A piano, a bass and dusty drums, some time after midnight, and a few people talking quietly on their way to the Moon. It takes a few seconds before the first call comes. That\'s how radio is.',
    tries: [
      { title: 'Wake the machines', text: 'BEEPS, SONAR and MACHINES up. The computers join the band. Listen to the pips when the piano moves to its next chord: they move with it.', set: { 'chatter1.beepsVol': 0.9, 'chatter1.sonarVol': 0.8, 'chatter1.often': 1 }, aim: 'chatter1.beepsVol' },
      { title: 'A language nobody speaks', text: 'VOICES to MADE-UP. They still ask, answer, hesitate and agree with each other. There isn\'t a single word in it, and you\'ll catch yourself trying to understand anyway.', set: { 'chatter1.voices': 2 } },
      { title: 'Fly away from everything', text: 'DISTANCE all the way out, with more STATIC. The voices get thin and full of holes, and the wait before each answer gets longer. It\'s the loneliest knob on the whole rack.', set: { 'chatter1.far': 1, 'chatter1.noise': 0.7 } },
      { title: 'Listen to lightning', text: 'WHISTLERS up. Those long falling notes really exist, and they\'re made by thunderstorms. How a flash of lightning learns to whistle is under the page.', set: { 'chatter1.whistleVol': 1, 'chatter1.often': 1 }, aim: 'chatter1.whistleVol' },
      { title: 'Alone in the helmet', text: 'The first knob, VOICES, goes down, and BREATH comes up. Nobody\'s calling any more. All that\'s left is you, breathing in and out on the beat. Films about space do this when something is about to go wrong.', set: { 'chatter1.talkVol': 0, 'chatter1.breathVol': 1 }, aim: 'chatter1.breathVol' },
      { title: 'By the light of the Moon', text: 'A TAPE PLAYER further down starts, and a man sings an old French song. <i>Au clair de la lune</i>, by the light of the Moon, Paris, 1860. The people talking over him are standing on it. A hundred and nine years lie between the two.', set: { 'cassette1.on': 1 }, aim: 'chatter1.on' },
    ],
    more: [
      ['What the beep was for', `<p>If you think of astronauts talking, you hear a beep at the end. It wasn't there to sound like space. The man in Houston spoke into a telephone line that ran to big aerials all over the world, and somebody had to tell the transmitter out there when to switch on.</p>
        <p>So his button sent a short tone down the same line: 2525 hertz for <b>on</b>, 2475 for <b>off</b>, a quarter of a second each. They're called <b>Quindar tones</b>, after the firm that built the box. Most people never notice that they're two different notes. Now you will, for ever.</p>`],
      ['How lightning learns to whistle', `<p>In the First World War soldiers listened in on enemy telephone lines, and now and then they heard something that wasn't a person: a whistle that fell from high to low, "piou". The physicist <b>Heinrich Barkhausen</b> wrote it down. After the war he tried to make one himself and couldn't.</p>
        <p>In the 1950s a student in Cambridge, <b>Owen Storey</b>, worked it out. A flash of lightning is a crack of radio with all pitches at once. Part of it climbs out into space, follows the Earth's magnetic field and comes down again on the other side of the planet. On that long way the high notes are faster than the low ones. What set off as a crack arrives as a slide.</p>
        <p>By asking why something whistled, he found out that there was something up there for it to whistle through.</p>`],
      ['The wait', `<p>The Moon is about 384,000 kilometres away, and radio, like light, needs <b>1.3 seconds</b> for that. So if you ask the Moon a question, the quickest answer in the world takes more than two and a half.</p>
        <p>That's what DISTANCE does to a conversation here. On Mars it would be minutes. Nobody will ever chat with Mars. They'll write letters, out loud.</p>`],
      ['Keep it small', `<p>This is a spice. On a loud channel it's a radio play; at a third of that it makes a whole piece feel as if it's happening somewhere. Give it some of the purple <b>REVERB</b> and it moves back into the room.</p>
        <p>The seven keys under the window send one of each <b>right now</b>, so you can place a ping by hand at the end of a line. IN TIME off lets everything come when it wants to, which is calmer still.</p>`],
    ],
    next: [['space', 'is the band these people should have had on board'], ['cassette', 'has the whole recording, and nine others'], ['sprout', 'is the weather outside']],
  },
  sprout: {
    words: [
      'A song with only instruments in it happens nowhere. Put a little rain behind it, or a crackling record, and it happens in a room, at night, in some particular year. That\'s all this module is for. It makes the <b>place</b>.',
      'It has nine of these: crystal, sparkles, a choir that isn\'t sure which vowel it wants, a singing bowl, whistling overtones, surf, an old radio, a crackling record and a bored computer. None of them is a recording. They\'re made up as they go, so they never come round again.',
      'You hardly hear it while it\'s there. You notice it when it stops. So that\'s the first thing to try.',
    ],
    parts: [
      ['tex', 'which place it is'],
      ['speed', 'like tape: slower is deeper'],
      ['motion', 'calm, or a lot going on'],
      ['chop', 'cuts it up on the beat'],
      ['plays', 'always, or only when told'],
      ['fall', 'how long it takes to go'],
    ],
    show: 'sprout1',
    code: NIGHT, lay: night('sprout1'),
    from: { 'sprout1.level': 0.85, 'sprout1.plays': 0 },
    intro: 'The band plays as if from an old record that has been to a lot of parties. The record is the TEXTURE. Listen to the piano for a moment, and then to what\'s behind it.',
    tries: [
      { title: 'Take the place away', text: 'The switch marked ON goes off. The band plays exactly what it did before, and suddenly it\'s in a white room with nobody there. Press again and it\'s night.', set: { 'sprout1.on': 0 } },
      { title: 'Open the window: the sea', text: 'TEXTURE to WAVES. The same four people have moved to a house by the shore. Surf on the left and surf on the right, and they never come at the same moment.', set: { 'sprout1.tex': 5, 'sprout1.level': 1 }, aim: 'sprout1.tex' },
      { title: 'Turn the dial', text: 'TEXTURE to RADIO: shortwave, somewhere between two stations. It hisses, it whistles, and far away there\'s Morse code for somebody else.', set: { 'sprout1.tex': 6, 'sprout1.level': 0.65 }, aim: 'sprout1.tex' },
      { title: 'Light a fire', text: 'It\'s still the crackling record, only SPEED is down to a quarter. Every little click is two octaves deeper and four times as long, and now it\'s wood burning. Most of these places have another one hidden inside.', set: { 'sprout1.speed': 0.25, 'sprout1.level': 1 }, aim: 'sprout1.speed' },
      { title: 'Give the hiss a job', text: 'RADIO again, with CHOP on 3 + 3 + 2. The noise is cut into a rhythm and it\'s a percussionist now. That pattern is the backbone of half the dance music in the world.', set: { 'sprout1.tex': 6, 'sprout1.chop': 4, 'sprout1.level': 0.8 }, aim: 'sprout1.chop' },
      { title: 'Only where he is', text: 'The TAPE PLAYER starts, with a man singing in 1860, and PLAYS goes to WITH ITS IN. His voice is plugged in there, so the radio opens up around him when he sings and shuts when he\'s quiet. He brings his own weather.', set: { 'cassette1.on': 1, 'sprout1.plays': 8, 'sprout1.tex': 6, 'sprout1.fall': 0.6 }, aim: 'sprout1.plays' },
    ],
    more: [
      ['The band that kicked its own records', `<p>In the early nineties <b>Portishead</b>, from Bristol, wanted to sound as if they'd been found on an old record. They could have borrowed an old record. They made one.</p>
        <p>They played new music, had it pressed on vinyl, and then <b>Geoff Barrow</b> threw the discs on the floor and kicked them about until they crackled properly. Those they sampled, and built the songs from. The album is called <b>Dummy</b> (1994). The dirt on it is brand new.</p>`],
      ['A harp that was too quiet', `<p>In 1975 <b>Brian Eno</b> lay in bed after an accident, hardly able to move. A friend, <b>Judy Nylon</b>, brought him a record of old harp music, put it on and left. It was very quiet, and outside it was raining.</p>
        <p>He couldn't get up to turn the music louder. So he lay there and heard a few notes of a harp coming and going in the rain, and found it beautiful: music as part of a place, like the light. It led him to <i>Discreet Music</i>, and to what he later called <b>ambient</b>. Judy Nylon remembers that part differently. She says that they balanced the harp with the rain on purpose. Good for her.</p>`],
      ['The most loved boring programme in the world', `<p>Every night at about a quarter to one, BBC Radio 4 plays a sleepy waltz called <b>Sailing By</b>. Then somebody reads out the weather for ships: Viking, Dogger, German Bight. Hardly anyone who listens has a ship. They have a bed.</p>
        <p>The waltz helps sailors to find the right station in time. For everybody else it's a warm voice describing bad weather that is happening to other people. If you've ever wondered what a TEXTURE is good for, it's that.</p>`],
      ['Where to put it', `<p>Start with LEVEL at nothing, bring it up until you notice it, and then go back a little. That's the place.</p>
        <p>Let it stop now and then. If the crackle goes silent for one beat before everything comes back in, the whole room holds its breath.</p>
        <p>It also takes notes. Plug a SEQUENCER into <b>NOTES</b> and the CHOIR or the GLASS turns into an instrument, one that nobody can quite name.</p>`],
    ],
    next: [['chatter', 'puts somebody on that radio'], ['freeze', 'stops one moment and keeps it'], ['nebula', 'makes the room, not what\'s in it']],
  },
  sampler: {
    words: [
      'This one has no sound of its own. It listens to something, keeps a piece of it, and turns that into an instrument. Anything will do: a door, a dog, a bar of your own music, a man from Paris.',
      'It does that with a simple trick. If you play a recording faster, it gets higher. So one recorded note is enough for a whole keyboard. The rest is deciding <b>which piece</b> to play, how long it is, and whether it goes round, stands still or happens once.',
      'Here it has a second and a half of the oldest singer in the world. He holds one note, on the word <i>lune</i>, the Moon. That\'s all it needs for a choir.',
    ],
    parts: [
      ['mode', 'cloud, loop or one hit', 'PLAYBACK'],
      ['start', 'which bit of it you hear', 'POSITION'],
      ['size', 'how much of it', 'SLICE'],
      ['attack', 'creeps in, or bites'],
      ['oct', 'men, boys or giants', 'OCTAVE'],
      ['root', 'the note it was sung on', 'BASE NOTE'],
    ],
    show: 'sampler1',
    code: NIGHT, lay: night('sampler1'), takes: CHOIR,
    from: { 'sampler1.level': 0.55, 'pianos1.level': 0.35, 'sprout1.plays': 0 },
    intro: 'Those aren\'t strings, and it isn\'t a choir. It\'s one man, singing one note in April 1860, four times at once. The CHORDS below say which notes he gets, and he has never complained.',
    tries: [
      { title: 'Play it like tape', text: 'PLAYBACK to TAPE. So far it was a cloud of little pieces from one spot. Now each key plays the note straight, over and over, and the high ones run faster than the low ones. It limps, and that limp is the sound of early samplers.', set: { 'sampler1.mode': 2 } },
      { title: 'Look at it through a microscope', text: 'SLICE down to the thirty-second part, still on TAPE. The bit that goes round is now so short that it stops being a voice and becomes a buzz. A singer has turned into a synthesiser.', set: { 'sampler1.mode': 2, 'sampler1.size': 5 }, aim: 'sampler1.size' },
      { title: 'Call the boys\' choir', text: 'OCTAVE up by one. In 1860 he can\'t have known how high he could sing.', set: { 'sampler1.oct': 1 } },
      { title: 'Hit it', text: 'PLAYBACK to ONCE, a quarter of the SLICE, no ATTACK, and the CHORDS switch to the clave rhythm. The very same note is now a stab, short and rude. Every dance record of the eighties had one of these.', set: { 'sampler1.mode': 3, 'sampler1.size': 2, 'sampler1.attack': 0.003, 'sampler1.release': 0.15, 'chords1.play': 7, 'sampler1.level': 0.85 }, aim: 'sampler1.mode' },
      { title: 'Give him back his song', text: 'The TAPE PLAYER further down starts, and he sings the whole line, with himself as the choir behind him. Listen for the long high note: that\'s the one you\'ve been hearing all along.', set: { 'cassette1.on': 1 }, aim: 'sampler1.mode' },
    ],
    more: [
      ['Now you', `<p>Press the red <b>SAMPLE</b> key while the rack is playing. It waits for the bar, records two bars of everything, and from then on the choir is gone and the chords are played by your own music. HOW LONG and RECORD FROM decide how much it takes, and from which channel.</p>
        <p>With <b>OPEN FILE</b> it takes a sound file of yours. Try something that isn't music: a kettle, a fridge, your name. If it sounds out of tune, turn BASE NOTE until it doesn't.</p>
        <p>The choir comes back when you leave the page and open it again.</p>`],
      ['A choir of three people', `<p>In 1975 the English band <b>10cc</b> had a song called <i>I'm Not in Love</i> and didn't like it much. Then one of them suggested doing the whole thing with voices. There was no sampler. There was tape.</p>
        <p>Three of them sang "aah" on one note, sixteen times over. Then the next note, and the next, for thirteen notes. That's <b>624 voices</b>, and it took them about three weeks. Each note became a loop of tape several metres long, running round and round through the studio, and each loop came up on the mixing desk. Then they played the desk like an organ, with the faders.</p>
        <p>It went to number one. Put it on after this page, with headphones. You now know exactly what you're listening to.</p>`],
      ['Stravinsky goes to the Bronx', `<p>The <b>Fairlight</b>, from Australia, was one of the first samplers you could buy, if you could also buy a house. <b>Peter Vogel</b>, who built it, needed sounds for its library, so he took a record off his shelf, <b>Stravinsky's</b> <i>Firebird</i>, and kept one single crash of the whole orchestra. The machine hardly had room for more.</p>
        <p>In 1982 that crash turned up on <b>Afrika Bambaataa's</b> <i>Planet Rock</i>, and after that it was everywhere. You've heard it hundreds of times. It's the sound of a hundred people in evening dress being hit by one finger.</p>`],
      ['The four ways to play', `<p><b>FREEZE</b> stays in one place and makes a cloud from it. That's for pads, and POSITION is the best knob there. <b>IN TIME</b> goes along at the recording's own pace whatever the key, so a beat stays a beat. <b>TAPE</b> is the honest old way: higher is faster. <b>ONCE</b> is for hits.</p>
        <p>Turn POSITION with an LFO, very slowly, on FREEZE. The choir then wanders through its own word.</p>`],
    ],
    next: [['cassette', 'has nine more people to sample'], ['tape', 'records you, and lets you add layers'], ['choir', 'has nine singers who are really there']],
  },
  dub: {
    words: [
      'Say something, anything, and this module does to it what a dub engineer does to a song. It cuts it into words, plays them on the beat, and throws every now and then one into the echo, so that it flies off and comes back smaller each time.',
      'It\'s an engineer who works alone. You choose how he does it, in STYLE, and how wild he gets. He never plays quite the same thing twice, but he always lands on the beat.',
      'The words here come from a record of 1906 that was played in shops, to sell record players. The machine itself is speaking. "I am the Edison phonograph", it says, "created by the great wizard of the New World". No, it isn\'t shy.',
    ],
    parts: [
      ['style', 'who\'s at the desk tonight'],
      ['chop', 'whole lines, or crumbs'],
      ['stutter', 'says it, says it, says it'],
      ['pitch', 'giants and mice'],
      ['radio', 'through a very small speaker'],
      ['again', 'how often the echo returns', 'REPEATS'],
    ],
    show: 'dub1',
    code: NIGHT, lay: night('dub1'), takes: WIZARD,
    from: { 'dub1.on': 1, 'sprout1.plays': 0 },
    intro: 'The machine introduces itself, in pieces, over the night band. If you\'d rather hear whole sentences, start with the first try.',
    tries: [
      { title: 'Let it finish its sentence', text: 'CHOP and STUTTER to nothing, and fewer words. Now you hear whole lines, as they were spoken, and what a salesman it is. Press again and somebody gets the scissors out.', set: { 'dub1.chop': 0, 'dub1.stutter': 0, 'dub1.busy': 0.2 }, aim: 'dub1.chop' },
      { title: 'Throw it', text: 'The THROW key is held down for you. As long as it is, every word goes into the echo with its full weight. Press again to let go, and listen to it dying away. By hand it\'s best on one word only, the last one before a gap.', holds: 'throw', set: {}, aim: 'dub1.throw' },
      { title: 'The echo that moved in', text: 'ECHO full, REPEATS nearly full, SPRINGS up. Nothing goes away any more, and the old words lie under the new ones. All the way up it would never end at all.', set: { 'dub1.echo': 1, 'dub1.again': 0.92, 'dub1.spring': 0.9 }, aim: 'dub1.again' },
      { title: 'Move to a pirate station', text: 'STYLE to RADIO, and the RADIO knob up. Longer lines, a tiny speaker, a hand on the tuning dial. Somebody\'s on the roof of a tower block with an aerial and hopes that nobody comes.', set: { 'dub1.style': 2, 'dub1.radio': 0.9 }, aim: 'dub1.style' },
      { title: 'Jungle', text: 'STYLE to JUNGLE, BUSY and STUTTER up. The words are thrown about like a drum break, higher and faster. The machine did say it would amuse you.', set: { 'dub1.style': 3, 'dub1.busy': 0.85, 'dub1.stutter': 0.8 }, aim: 'dub1.style' },
      { title: 'The great wizard himself', text: 'PITCH down by nine half-tones, with some WOBBLE. The salesman has gone home. This is whatever lives inside the machine.', set: { 'dub1.pitch': -9, 'dub1.wobble': 0.7 }, aim: 'dub1.pitch' },
    ],
    more: [
      ['Put your own words in', `<p>Hold the big red <b>TALK</b> key, say a few words with small gaps between them, and let go. Wear headphones, or it hears the band too. It takes a moment to find the words, then it plays them. ADD keeps the old ones as well.</p>
        <p>Click a word on the screen to play it, and click its lamp to leave it out. Four good words are better than twenty. Names of friends work very well, and so do shopping lists.</p>
        <p>Instead of the microphone, you can plug any module into <b>IN</b>.</p>`],
      ['The cow in the Black Ark', `<p>In the seventies <b>Lee "Scratch" Perry</b> had a studio in his back garden in Kingston, the <b>Black Ark</b>. The equipment was simple, but the records that came out of it sound as if they were made under the sea, by candlelight.</p>
        <p>On some of them you hear a cow. People have asked about that cow for years. It was a singer, <b>Watty Burnett</b>, who has a very deep voice, mooing through a cardboard tube lined with tinfoil.</p>
        <p>Start with <b>Super Ape</b>, or with <i>Heart of the Congos</i> by the Congos. It's the best use anybody has made of a cardboard tube.</p>`],
      ['The remix that ate the album', `<p>In the nineties <b>Massive Attack</b> from Bristol asked <b>Mad Professor</b>, a dub engineer in London, for one remix. They liked it so much that they gave him another song, and another, until he'd done nearly the whole record.</p>
        <p>He'd taken most of the singing out, thrown the rest into the echo and left the bass where it was. It came out in 1995 as <b>No Protection</b>. The album it's made from is called <i>Protection</i>. Listen to a song on one and then on the other. That's the whole idea of dub in ten minutes.</p>`],
      ['The voice that sold its own machine', `<p><b>Len Spencer</b> was one of the first people who made a living from being recorded. In 1906 he played the phonograph itself, on a cylinder that dealers used in their shops. You walked in, and the furniture spoke to you and told you how good it was.</p>
        <p>We laughed at that, and then we bought loudspeakers that answer when we call them. The whole tape is in the TAPE PLAYER: it's the one called <i>I Am the Edison Phonograph</i>.</p>`],
      ['Three keys for your hands', `<p>Switch <b>PLAYS ALONE</b> off and the engineer goes for a break. Then you play the words with the keyboard, and <b>THROW</b>, <b>DROP</b> and <b>SIREN</b> are yours. DROP cuts the voice and leaves only its echo. SIREN needs no explaining. Use it once per evening.</p>`],
    ],
    next: [['riddim', 'is the band he used to work for'], ['cassette', 'has nine more people who can talk'], ['captive', 'has a voice you shouldn\'t cut up']],
  },
  disc: {
    words: [
      'A disc player for your pocket, if your pocket is very large. There are four finished tracks on the disc, by the person who made this studio. Press the arrows to go from one to the next.',
      'Why would you want one, in a studio that is full of instruments? Because you can plug its OUT into anything. A finished song can be filtered, chopped, frozen, fed to a SLIME, or have somebody scratch all over it.',
      'And the disc can be one of yours. <b>OPEN</b> takes a sound file from your computer, or the sound of a video. People sing a second voice over a friend\'s song that way.',
    ],
    parts: [
      ['next', 'on to the next track', 'the arrow'],
      ['sync', 'at its own speed, or at yours'],
      ['order', 'what comes after this one'],
      ['tone', 'clear, or from next door', 'BRIGHTNESS'],
      ['level', 'how loud'],
    ],
    show: 'disc1',
    code: TABLE, lay: table('disc1'),
    from: { 'cassette1.on': 0, 'cross1.fade': -1, 'lfo3.amt1': 0 },
    intro: 'This is 35 Sixtet, and some dusty DRUMS that aren\'t on the record. SYNC is on, so the record follows the rack and they stay together. The needle was dropped in the middle, where it gets good.',
    tries: [
      { title: 'Put another record on', text: 'The next track is called newbirth on the soft range. It was made for a much faster tempo, so SYNC takes it at half time and then a little quicker than it was meant to be. That\'s why it\'s also a little higher.', set: { 'disc1.track': 3 }, aim: 'disc1.next' },
      { title: 'Houston, very late', text: 'TEMPO down to 66. The DRUMS only get slower, but the record gets slower <i>and</i> deeper, since it is one thing that turns. A whole city fell in love with that. The story is on the page before this one.', set: { tempo: 66 } },
      { title: 'Cause a train wreck', text: 'SYNC off, and the TEMPO of the rack goes up a little. At first you hardly notice. Then the two drift apart until there\'s a horse on the stairs. DJs really call it a train wreck, and it has happened to every one of them in front of people.', set: { 'disc1.sync': 0, tempo: 94 }, aim: 'disc1.sync' },
      { title: 'The party next door', text: 'BRIGHTNESS down to a third. The top of the sound stays on the other side of the wall, and only the bass comes through to you. You weren\'t invited.', set: { 'disc1.tone': 0.33 } },
      { title: 'Now let somebody at it', text: 'The TAPE PLAYER further down comes in with a word from 1906, and there\'s a hand on it. Nobody is playing this: three LFOs are. How they do it is on the page of the CROSSFADER.', set: { 'cassette1.on': 1, 'cross1.fade': -0.45, 'lfo3.amt1': 0.72 }, aim: 'cassette1.back', slow: 500 },
    ],
    more: [
      ['A block of wood, again', `<p>When Sony wanted a disc player that people could carry, the head of the department, <b>Kozo Ohsone</b>, brought a <b>block of wood</b>. It was about thirteen centimetres square and four thick, the size of four CD cases in a pile. It has to be this large, he said. How they got everything in there was up to them.</p>
        <p>It came out in November 1984 as the D-50, at that time the smallest and cheapest disc player in the world. If you've read the page of the TAPE PLAYER you'll know that the cassette began with a block of wood too. It seems to be how one does it.</p>`],
      ['Slow is a place', `<p>In Houston, Texas, in the nineties, <b>Robert Earl Davis Jr.</b>, known as <b>DJ Screw</b>, played records slower than anybody thought was allowed. He had two copies of each, and doubled and repeated words from one to the other. And then he slowed down the whole tape once more, on the tape deck.</p>
        <p>Voices sink, drums get enormous, and every line has time to look out of the window. People drove for hours to get one of his grey cassettes. It's called <b>chopped and screwed</b>, and you hear its children everywhere today. Start with his tape <i>June 27th</i>, and don't be in a hurry.</p>`],
      ['Slower is also deeper', `<p>With SYNC on, the record turns faster or slower to keep up with the TEMPO, so its notes go up and down with it. DJs have lived with that from the beginning: their turntables have a slider for it, a few percent up or down.</p>
        <p>If you want one without the other, there's a <b>PITCH SHIFTER</b>. At 66 it would take about five half-tones to bring this record back up to where it was.</p>`],
      ['A file of your own', `<p>Press <b>OPEN</b>, or drop a sound file on the page. Yours always plays at its own speed, because the DISC PLAYER doesn't know its tempo. So do it the other way round: set the <b>TEMPO</b> of the rack to that of your song.</p>
        <p>It plays once, from the first beat after you press START, and then waits at its beginning. To sing along, sing into a <b>VOICE RECORDER</b> or a <b>HARMONIZER</b>.</p>`],
    ],
    next: [['cross', 'puts another record beside it'], ['slime', 'eats whole songs'], ['wreck', 'does to it what cars do']],
  },
  cross: {
    words: [
      'Two sounds go in, one comes out, and a fader decides which. All the way to A you hear only the first, all the way to B only the second. In between you hear both.',
      'It\'s the middle of every DJ\'s table: a record on each side, and a hand in between. But anything goes. Plug the same sound into A and, through an effect, into B, and the fader brings the effect in.',
      'It can also jump from side to side by itself, exactly on the beat. That\'s called SWAP, and it\'s where two sounds become a rhythm.',
    ],
    parts: [
      ['fade', 'this side, that side, or both', 'the fader'],
      ['blend', 'how one becomes the other'],
      ['swap', 'jumps to the other side and back'],
      ['glide', 'how long A and B take', 'GLIDE'],
      ['a', 'how loud the first one is'],
      ['b', 'how loud the second one is'],
    ],
    show: 'cross1',
    code: TABLE, lay: table('cross1'),
    intro: 'A record on side A, and on side B a talking machine from 1906 that says "I am", with a hand on it. An LFO flicks the fader: whenever it shuts side B, the scratch is cut off and the record goes on. The DRUMS have a channel of their own and never notice.',
    tries: [
      { title: 'Shut the door on it', text: 'The fader goes all the way to A, and nobody flicks it any more. The scratching goes on, but you don\'t hear it. DJs do that all the time: they find the place on the next record while this one plays.', set: fader(-1, 0) },
      { title: 'Only the hand', text: 'The fader to B. The record is gone, and all that\'s left is DRUMS and somebody scratching. Listen to what the hand does: sometimes it lets the word run, sometimes it rubs, and sometimes it waits.', set: fader(1, 0) },
      { title: 'One beat each', text: 'SWAP on BEAT: a beat of the record, a beat of the hand, and round again. Two things that never met have started to talk to each other.', set: fader(-1, 0, 3), aim: 'cross1.swap' },
      { title: 'Turn into a robot', text: 'SWAP on 1/16, four times on every beat. Both are cut into slices as thin as ham. Scratchers do that by hand with the fader, and it\'s named after a cartoon.', set: fader(-1, 0, 1), aim: 'cross1.swap' },
      { title: 'Take the top, leave the bottom', text: 'BLEND on SWEEP. Now the fader doesn\'t mix the two, it stacks them: the record keeps everything low, and the talking machine gets everything high. That\'s how a DJ sneaks in a new song without anybody seeing it come.', set: fader(0.1, 0, 0, 2), aim: 'cross1.blend' },
    ],
    more: [
      ['Turn that down!', `<p>The Bronx, New York, about 1975. A boy of twelve or so called <b>Theodore Livingston</b> is playing records at home, much too loud. His mother comes in and tells him what mothers tell people. He holds the record still with his hand while she talks, and moves it a little, back and forth, and hears that in his headphones.</p>
        <p>She leaves. He stays with that sound. He practised it for a long time before he showed it to anybody, and then he played it at a party as <b>Grand Wizzard Theodore</b>. That's where the scratch comes from: somebody was told off, and listened to the wrong thing.</p>`],
      ['The night everybody wanted a turntable', `<p>In 1984 the pianist <b>Herbie Hancock</b> played <i>Rockit</i> on television, at the Grammys. There were robots' legs kicking in the air. And there was a man with a turntable, <b>GrandMixer D.ST</b>, playing it like a solo instrument, which most people had never seen.</p>
        <p>A whole generation of scratchers says that this was the evening: <b>Mix Master Mike</b>, <b>DJ QBert</b>, <b>Rob Swift</b>. What he scratched was one word from the end of a record called <i>Change the Beat</i>: "fresh". It may be the most scratched word there is. Ours is "I am".</p>`],
      ['How three LFOs scratch', `<p>You can build this. Take a <b>TAPE PLAYER</b>, mark a short word, and switch on LOOP and IN TIME. Then plug an <b>LFO</b> into its switch BACKWARDS. As soon as there's a cable in it, that switch is a hand: the tape is pushed and pulled over the marked bit and never leaves it.</p>
        <p>With one LFO (SYNC on, a square wave, a cycle of 1/8) you get <i>wicka wicka wicka</i>. It's right, and it's boring. So a second LFO goes into the same switch, with random steps, a new one on every beat, and further up. When it's far to one side the word runs. When it's far to the other it's pulled back and waits. Only when it's near the middle does the first one get through, and you hear a scratch.</p>
        <p>That makes sentences instead of a sewing machine. The third LFO is the other hand: it goes into the fader, and cuts bits out.</p>`],
      ['More than meets the eye', `<p>The stutter you get from SWAP on 1/16 was made by hand first, in Philadelphia: the sound runs, and the fader opens and shuts it quickly. Most people give it to <b>DJ Spinbad</b>, though not everybody agrees. <b>DJ Cash Money</b> and <b>Jazzy Jeff</b> made it famous.</p>
        <p>In somebody's mother's basement someone said that it sounded like the robots in the cartoon <i>Transformers</i> when they fold themselves up. It has been called the <b>transformer</b> ever since. Mothers play a large part in this story.</p>`],
      ['Who put the fader there?', `<p>The first mixer in the shops that had one was British, as far as people can find out: the Citronic SMP101, from about 1977, designed by <b>Richard Wadman</b>. In the Bronx people had long been cutting from one record to another with whatever they could solder. <b>Grandmaster Flash</b> had worked out how to repeat the best few seconds of a record for as long as he liked, with two copies and a clock drawn on the label.</p>
        <p>To hear what comes of that, find <i>The Adventures of Grandmaster Flash on the Wheels of Steel</i>, from 1981. It's all done by hand, with other people's records.</p>`],
    ],
    next: [['cassette', 'is the one being scratched'], ['lfo', 'is the hand'], ['disc', 'has the record']],
  },
  pitch: {
    words: [
      'Makes any sound higher or lower without making it faster or slower. A tape can\'t do that: play it faster and it gets higher, whether you like it or not.',
      'It does it with a copy. The copy is moved by as many half-tones as you say, up to two octaves either way, and MIX decides how much of it you hear. With both at once, one voice becomes two.',
      'Use it for giants, mice and choirs of one. Or barely move the copy at all, and one thin sound becomes two that stand side by side.',
    ],
    parts: [
      ['shift', 'how far, in half-tones: 12 is an octave', 'SEMITONES'],
      ['bend', 'the last little bit, for sliding'],
      ['spread', 'pulls the copy apart, left and right'],
      ['mix', 'the original, the copy, or both'],
    ],
    show: 'pitch1',
    code: TABLE, lay: table('pitch1'),
    from: { 'pitch1.shift': 0 },
    intro: 'A record, some DRUMS, and a talking machine from 1906 being scratched. Only the scratching goes through the PITCH SHIFTER, and for now it does nothing to it.',
    tries: [
      { title: 'Let a giant do it', text: 'SEMITONES to -12, a whole octave down, and MIX all the way to the copy. The hand moves as quickly as before, but the thing it moves has become enormous.', set: shifted(-12, 1) },
      { title: 'Let a mouse do it', text: 'The same, an octave up. The record doesn\'t get any faster, and the scratches still land where they did. On a tape this would all be over in half the time.', set: shifted(12, 1, 0.2, 0, 0.72) },
      { title: 'Bring a friend who agrees', text: 'Up by 7, and MIX in the middle, so you hear both. Seven half-tones are a fifth, which is what violins are tuned in and what football crowds sing without meaning to. It goes with nearly everything.', set: shifted(7, 0.5) },
      { title: 'Scratch a tune', text: 'The LFO that decides where the hand goes now turns SEMITONES as well, so every beat has a pitch of its own. Nobody wrote it. If you\'d like to know what a robot hums in the shower, this is it.', set: shifted(0, 1, 0.2, 0.45) },
      { title: 'Stand in two places', text: 'SEMITONES at 0, but SPREAD all the way up. There are two copies now, one a hair too high on one side and one a hair too low on the other. Put on headphones: the hand is suddenly as wide as the room.', set: shifted(0, 0.7, 1), aim: 'pitch1.spread' },
    ],
    more: [
      ['It fixed Lucy first', `<p>The first box in the shops that could do this was the <b>Eventide H910 Harmonizer</b>, in 1975. The first customer wasn't a musician. It was a television station in New York.</p>
        <p>They were showing old episodes of <i>I Love Lucy</i>, and played them a little faster so that more adverts would fit in between. That made everybody squeak. So the box moved the voices back down, and nobody noticed that Lucy was in a hurry.</p>`],
      ['The fabric of time', `<p>In 1976 the producer <b>Tony Visconti</b> had one, and was on the phone with <b>David Bowie</b> and <b>Brian Eno</b>, who were planning a record and asked what it did. He told them that it messes with the fabric of time. He used a stronger word than "messes". By most accounts they cheered.</p>
        <p>The record is <i>Low</i>. Listen to the snare drum in <i>Breaking Glass</i>: it falls as if somebody had pushed it off a table. For years other producers asked him how he'd done it, and he asked them how they thought he'd done it.</p>`],
      ['Before there was a box', `<p>In 1958 <b>Ross Bagdasarian</b> spent about two hundred dollars, nearly all the money he had left, on a tape recorder that could run at different speeds. He sang slowly with the tape at half speed and played it back at full. Out came a little man an octave higher.</p>
        <p>That was the <i>Witch Doctor</i>. It went to number one and is said to have saved his record company. For the next song he needed three of them and gave them names: Alvin, Simon and Theodore. The <b>chipmunks</b> were a man with nothing left to lose.</p>`],
      ['A cable into BEND', `<p>BEND moves the copy by up to one half-tone, without steps. Plug a slow <b>LFO</b> into it and turn it only a little, and everything sways like a boat. Or plug in the ENVELOPE, and every note begins a bit too low and slides up into place, as singers do.</p>`],
    ],
    next: [['harmonizer', 'does this to your voice, and knows which notes'], ['cassette', 'can\'t help doing both at once'], ['cross', 'is where the scratching happens']],
  },
  zap: {
    words: [
      'Seven effects in one box, and you pick one of them with EFFECT. They have one thing in common: none of them is polite.',
      'Whichever you take, the other knobs mean the same. MIX is how much of it, SPEED is how fast it moves, and TONE goes from dark to bright. Or drag across the screen: sideways for SPEED, up and down for MIX.',
      'You need it whenever something sounds right and a little dull. One spoonful is usually enough. We\'re going to take several.',
    ],
    parts: [
      ['type', 'which of the seven', 'the big dial'],
      ['mix', 'how much of it you hear'],
      ['motion', 'how fast it moves', 'SPEED'],
      ['tone', 'dark, or bright'],
    ],
    show: 'zap1',
    code: TABLE, lay: table('zap1'),
    intro: 'A record, some DRUMS, and a talking machine from 1906 being scratched. The MULTI-FX sits between the hand and the fader, and it\'s switched off, so the first thing you press switches it on.',
    tries: [
      { title: 'A jet over the Bronx', text: 'FLANGER. A copy of the sound runs a tiny bit behind it, sometimes more and sometimes less, and where the two meet they carve notches that wander up and down. It\'s the sound of a plane going over your head.', set: fx(1, 0.8), aim: 'zap1.type' },
      { title: 'Exterminate', text: 'RING MOD. It multiplies the voice with a tone, and what comes out belongs to neither. You\'ve known this one since you were small, from behind the sofa.', set: fx(4, 0.9), aim: 'zap1.type' },
      { title: 'Play it on a cheap computer', text: 'BITCRUSH. It keeps only a few of the numbers that the sound is made of, and rounds the rest. It gets jagged and hissy, like a game that came on a cassette.', set: fx(5, 0.65), aim: 'zap1.type' },
      { title: 'Let it walk round you', text: 'AUTO-PAN, best with headphones. The scratching goes from one ear to the other and back, as if the DJ had a very long arm. SPEED is how quickly he walks.', set: fx(6, 0.8, 0.45), aim: 'zap1.type' },
      { title: 'Put it under water', text: 'PHASER. It\'s a cousin of the flanger, but softer and rounder: it swirls instead of whooshing. Guitarists and electric pianos lived in here for most of the seventies.', set: fx(0, 0.9), aim: 'zap1.type' },
    ],
    more: [
      ['Vowels only, please', `<p>In October 1963, in a studio in London, <b>Brian Hodgson</b> of the BBC's Radiophonic Workshop needed a voice for some monsters that nobody had finished building. He sent an actor, <b>Peter Hawkins</b>, through a <b>ring modulator</b>, a small circuit that telephone engineers used.</p>
        <p>It hardly did anything to the consonants. So he told the actors to stretch the vowels. That's why a <b>Dalek</b> speaks as it does: EX-TER-MI-NAAAATE. It wasn't a character. It was a circuit that liked an A.</p>
        <p>Our man says "I am", which is nearly all vowel. He was made for this.</p>`],
      ['The double-bifurcated sploshing flange', `<p><b>John Lennon</b> hated singing everything twice, which was how one made a voice sound fatter. So in 1966 <b>Ken Townsend</b>, an engineer at Abbey Road, found a way to let a second tape machine do it, always a tiny bit late.</p>
        <p>Lennon asked how it worked. <b>George Martin</b>, who was the producer and had a straight face, explained that they took the image and split it through a double-bifurcated sploshing flange. From then on Lennon asked for his voice to be flanged.</p>
        <p>That's the story, anyway. Others say that the word comes from the flange, the rim of a tape reel, which one slows down with a finger. And <b>Les Paul</b> had been making the same sound with two records years before. They may all be right.</p>`],
      ['Move it with something else', `<p>All the knobs take a cable, so plug an <b>LFO</b> or a <b>VOLUME FOLLOWER</b> into MIX, and the effect comes only when something happens. Into the dial that picks the effect you can't plug anything. We tried to imagine it and went to lie down.</p>`],
      ['The other two', `<p><b>OLD TAPE</b> wobbles and gets a bit dirty: it's for things that are too clean. Our man comes from a wax cylinder and has had enough of that. <b>RESONATOR</b> is a set of small metal tubes that ring along. It likes drums and noise, so try it on the DRUMS in your own rack.</p>`],
    ],
    next: [['glitch', 'is also not polite, and has better timing'], ['drive', 'is one effect, done properly'], ['lfo', 'turns the knobs while you drink your tea']],
  },
  tinytune: {
    all: ['tinydrums', 'tinybass', 'tinytune', 'tinynoise', 'tinyfx'], name: 'TINY BOXES',
    art: `<div class="fivetiny">${[['tinydrums', 'TINY DRUMS', 'the beat'], ['tinybass', 'TINY BASS', 'the low notes'], ['tinytune', 'TINY TUNE', 'the melody'], ['tinynoise', 'TINY NOISES', 'bleeps and squeaks'], ['tinyfx', 'TINY EFFECTS', 'breaks the others, for fun']].map(([t, name, what]) => `<figure><img src="${drawing(t)}" alt=""><figcaption><b>${name}</b>${what}</figcaption></figure>`).join('')}</div>`,
    words: [
      'These five are toys, in the best sense. Each one is a little circuit board with a screen, sixteen keys and a few dials, and each can do just one thing: a beat, a bass line, a melody, silly noises, or effects.',
      'The trick is what happens when you put two of them side by side. They <b>click together</b> with a ribbon, and from then on they are one machine. The bass goes along with the melody, the melody makes room for the kick, and you don\'t need a single cable.',
      'So you can build a whole track the way you would build something out of blocks. Let\'s do that on the next page.',
    ],
    more: [
      ['How to write something', `<p>The sixteen big keys are sixteen short steps, read like a book: left to right, and then the next row. Together they last one bar, and then it starts again.</p>
        <p>On the <b>TINY TUNE</b> and the <b>TINY BASS</b>, click a key and there's a note. Click it again and it's gone. Hold it and move the mouse up or down, and the note gets higher or lower.</p>
        <p>On the <b>TINY DRUMS</b>, pick a drum with the four flat keys first (kick, snare, hat or click), then the steps on which it plays.</p>
        <p>And if you have no idea at all, press <b>NEW</b>. It writes something for you. Press it until you smile.</p>`],
      ['1, 2, 3, 4 and SONG', `<p>Each box remembers four patterns. With <b>SONG</b> lit they play one after another, a bar each, so your loop is four bars long. Press <b>1</b> to <b>4</b> and only that one goes round.</p>
        <p>Boxes that are clicked together change patterns together. It doesn't matter on which of them you press.</p>`],
      ['Noises and effects are for playing', `<p>On the <b>TINY NOISES</b> and the <b>TINY EFFECTS</b> the sixteen keys are something to hit while the music runs. Every key is another noise, or another way to break the sound for as long as you hold it.</p>
        <p>Press <b>REC</b> first and the box remembers what you do, and does it again each time round. <b>CLEAR</b> takes it all out again.</p>`],
      ['Who can stand where', `<p>The sound goes from left to right, through one box after another, and comes out of the last one. That's why a whole row needs only one channel in the mixer.</p>
        <p>It also means that <b>TINY EFFECTS</b> only changes the boxes to its left. Put it at the end and it breaks everything.</p>
        <p>Four boxes fill the width of the rack. The next one can go right below or above, but only at one of the two ends of the row. To take one out, just drag it away.</p>`],
      ['With other modules', `<p>A TINY box is still a module like any other. Run a cable from its OUT into a DELAY, or turn up the purple REVERB knob on its channel. TINY EFFECTS works on anything you plug into it, a PIANO for instance.</p>
        <p>With <b>FOLLOW</b> lit, a TINY BASS without a TINY TUNE beside it listens for chords elsewhere in the rack, and goes along with those.</p>`],
    ],
    show: 'tinytune1', rack: true,
    build: ['Build a track', 'One box after another, from the top. Each lands beside the last one and clicks on. Press one again to take that box out and hear what it was doing.'],
    drawn: 'what you are building. And that empty space?', gaps: [{ x: 8, y: 14, gap: [23.8, 13.8] }],
    // the user's own track (2027-01-01), all five boxes in it; it is their idea too that the player puts in the last one, so that TINY GAME comes
    code: 'HB1.fVTRjqMwDPyXeY5OcewQml-peOhRVlu1S08L3esK8e8nhxSCtLoXkhkPjic2TDgjHidczogYL_33-Og7gsFYYBj0iGTwRLQG3-l5R5xmgz-IE4b7oz8jssGt--puiPaXUKBAtUFPlN7tySGGKjGcGUFU7Aix0tUhOiuJ4kzJsjKl9D07RHK11S1nShBJCSHEoKumYSu65UwJ4mGeTWH092kYSqOKS6P1f4xKtuV8yMbI1fRylreC6CrK9hal25RuU7pVyauSNyVvSl6VsiplU8qmVMPOet57fnuWjt-epV-qfjLcaiLywdt9pv5-GXZzkogyn5MfL7Abk6BNva-CQauXkneS9C2vMVlj6k1jssT21Zw_Hx-7ZiZiV00qRj2W1VwvY5qh8d53OrRkyZOnYox9xRVXYnC9tFcdZPK8AL324DksiMuQvMDQnz671KkqA1cCLoEg-lBZa_B-GvUdOgROwCF6CUIJ8Bppb0tJtdOrTsjtEO-QLGieG4MW8XhE-04wU-HV06EWnhujMQczzU1j8DeJd_-G9fNR6e5jykP24tcx0bNeZJ7CLfwKrG3U0_XoAfHYGHwsS-7cFfHovaHKG9vM_wA.6zi6',
    // clicked into the row the drums go through the others' channel, and their kick pushes the melody and the bass down: a little louder, so that it stays about as loud as it was sent
    from: { 'ch1.level': 0.68, 'tinydrums1.level': 0.65 },
    tries: [
      { title: 'Start with a melody', text: 'A TINY TUNE all by itself, with a sound like a little bell. The lit keys are its notes. Drag one of them up or down and listen to what becomes of the tune.', brings: 'tinytune1', aim: 'tinytune1.screen' },
      { title: 'Put a bass under it', text: 'TINY BASS lands beside it and they click together. Nobody has to tell it which notes fit. Its FOLLOW key is lit, so it goes along with the melody.', brings: 'tinybass1', aim: 'tinybass1.screen' },
      { title: 'Break it a little', text: 'TINY EFFECTS. Hold LOOP 8, STOP or RADIO while it plays, and let go. By itself it only does something at the end of every fourth bar.', brings: 'tinyfx1', aim: 'tinyfx1.screen' },
      { title: 'Let the robots in', text: 'TINY NOISES, set to ROBOT. They chatter in the gaps. Press any of the sixteen keys to join them.', brings: 'tinynoise1', aim: 'tinynoise1.screen' },
      { title: 'Now you: bring the drums', text: 'The TINY DRUMS are waiting further down, and they\'re still asleep. Take hold of them where there\'s no key or dial, drag them onto the dashed outline below the melody, and let go. Then keep watching.', brings: 'tinydrums1', from: { x: 12, y: 16 }, to: { x: 0, y: 14 }, aim: 'tinydrums1.screen' },
    ],
    games: ['The TINY GAME', [
      'You put all five boxes in one row, and something built itself. It isn\'t in the list of modules, and nobody can order it. It comes when the five are together, and leaves when you pull them apart.',
      'It\'s a little game console, and it plays with <b>your music</b>. There are two games for it.',
      '<b>SAND.</b> Coloured sand has got mixed up in some bottles. Click a bottle, then the one you want to pour it into. Sand only goes onto its own colour, or into an empty bottle. Each colour belongs to one of your boxes: fill a bottle with a single colour, and that box gets something new to play. Sort all five and you have a whole new track.',
      '<b>RIDE.</b> Click the cartridge at the top of the console to change it, then hold the mouse button down on its screen. Now you\'re racing down a road made out of the track. The melody is lights to collect, the snare puts walls in your way, and how you ride changes how it sounds.',
    ], [
      ['If you get stuck in SAND', '<p><b>BACK</b> takes a pour back, as often as you like. <b>HINT</b> shows you one that leads on. <b>AGAIN</b> starts the bottles over. There\'s no clock and nothing to lose.</p>'],
      ['Keys for the RIDE', '<p>Steer with the mouse, or with <b>A</b> and <b>D</b>. <b>Space</b> jumps, <b>S</b> dives under things, and <b>W</b> goes faster as long as you have the energy for it. <b>Esc</b> brings you back here, and your boxes play what they played before.</p>'],
      ['Getting your own track back', '<p>Press <b>TUNES</b> on the console\'s screen. Every track you have won is in there, and so is your own, under YOUR OWN. Nothing gets lost.</p>'],
      ['With a controller', '<p>Add a <b>GAMEPAD</b> and put it right below or above the console, with their left edges in line. They click together, and now you can play both games on the sofa.</p>'],
      ['Only two games?', '<p>A console with a slot for cartridges, and just two cartridges? Yes, we noticed that too. Keep an eye on that slot. :3</p>'],
    ], `<div class="tinyconsole"><img src="${drawing('tinygame')}" alt="the TINY GAME, a small console with a wide screen"><p>whose sand is it?</p><dl>${[['#a06bff', 'TINY DRUMS'], ['#2fc4ee', 'TINY TUNE'], ['#7fd63a', 'TINY BASS'], ['#ff3d62', 'TINY EFFECTS'], ['#ffb224', 'TINY NOISES']].map(([c, n]) => `<div><dt style="background:${c}"></dt><dd>${n}</dd></div>`).join('')}</dl></div>`],
    next: [['nebula', 'puts these small sounds in a big room'], ['gamepad', 'you may want later']],
  },
};
// the page a module is on: its own, or one it shares
export const pageOf = type => (PAGES[type] ? type : Object.keys(PAGES).find(k => PAGES[k].all?.includes(type)));
