// THE WEE PIPER: a very small piper leads a clan of wool against an army of tin, and whatever he plays is what happens. Pure sums, no picture and no sound (those are battle.view.js); a prototype (2026-12-29).
// Nothing is ever asked for, right, wrong or late, and he can't be hurt. The battle listens to the tune instead (`Ear`) and makes a story of it:
//   a note         a strand of yarn lashes out, the way the stick points: up = far side, right = ahead, down = near side, left = behind. What it hits, flies
//   a long note    everybody holds their breath and the tin closes in round him. The next note lets it go: the longer it was held, the wider the blow
//   a lapse        the battle rolls on (the user, 2026-12-29: "more kinetic, forgiving to lapses"): the clan goes on striking your last phrase on the beat (`echo`, felt in the hand, never heard). Only after REST seconds it runs down
//   the arrows     four places (`PLACES`): each has its own pipes, beat, weather and one big thing of its own (`call`). The one he's in, pressed again: stillness, everybody looks at him, and a solo is just a solo
//   the buttons    besides what they switch in the rack: `act`: stomp, steel, mugs, the place's call
//   many notes     the clan runs, the march is quicker; few: a slow walk
//   the same few notes again, later on: the clan knows the tune by now, and for a while hits land twice as wide
//   pipes          highland: the clan · uilleann: the fallen get up as ghosts, and tin that is hit hangs in the air until a breath is let go · gaida: cows
//   rubbing harmony: tin can't stand it and runs · bag: he swells, and so do his blows · crowd, fiddle, tilting, shaking: see `crowd`, `ride`, `update`
// He is a bard: there is nothing to win or lose, only a song, and each song is a story (the user, 2026-12-29). So nobody counts anything, and the ending is the player's:
//   a tune both sides have come to know (three times back to it): they forget to fight and dance, for as long as nobody holds a breath, rubs or changes the pipes
//   stopping for good: the song is over, and how it stopped says how the story ends. The next note begins another one
//   the drummer    now and then he sees something and shouts for it (`bark`): "Horses!". The tin locks into a wall, riders gather on the other side, and a door opens in the wall and shuts again. The fiddle sends them (the user, 2026-12-30: "pipes as signal",
//                  "at right moment", "more loose"). The skill is to wait. Early, wide open, late or never: each is another scene, none of them is wrong, and nobody says how well it was
// Tin castles stand along the road, only because they fall down so well.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mod = (a, n) => ((a % n) + n) % n, ease = (dt, s) => 1 - Math.exp(-dt / s);
export const CLAN = 84, TIN = 130, GHOSTS = 34, HERD = 30, BITS = 240, ROCKS = 10, SHAFTS = 60, MUGS = 24, SHEEP = 5, BLOCKS = 150, ROAD = 120;
export const COLOURS = ['#c8362c', '#e8b23a', '#2f6f4f', '#4fa3c7', '#8a4a9c', '#f0e6cf', '#e07a35', '#27406f'];      // one per step of the stick's circle: the yarn, and the threads of the tartan
// the hill everybody stands on. The picture's shaders have the same sum (GROUND in battle.view.js): change both
export const KNOLL = [6.6, 3.1, 4.2];      // the riders' knoll: how long, high and deep
export const lie = { dip: 0 }, WATER = -1.3;      // dip: the far side is a loch
const shore = z => { const u = clamp((z + 9.5) / 3.5); return 1 - u * u * (3 - 2 * u); };
export const ground = (x, z) => -2.4 * lie.dip * shore(z) + .55 * Math.sin(x * .11) + .35 * Math.sin(z * .19 + x * .05) + .16 * Math.sin(x * .37 + z * .29) - .0035 * z * Math.abs(z) * (z > 0 ? 1 : -.8) + .55 * Math.exp(-z * z * .3);

// ---------- where it happens: on the arrows ----------
// rack: what each brings along in the rack (the glen = the user's own settings); floor: how fierce it is by itself; call: what the fourth button calls
export const REST = 26, PLACES = {
  up: { name: 'Whetstone Glen', call: 'cows', floor: .36, line: 'glen', rack: { kind: 0, harmony: 0, always: 0, beat: 1, send: .35 } },
  right: { name: 'Longneck Loch', call: 'beast', floor: .28, line: 'loch', rack: { kind: 1, harmony: 1, always: 1, beat: 0, send: .6 } },
  down: { name: 'Keep of Seven Fires', call: 'fire', floor: .6, line: 'keep', rack: { kind: 2, harmony: 0, always: 1, beat: 3, send: .28 } },
  left: { name: 'Goosedown Pass', call: 'snow', floor: .32, line: 'snow', rack: { kind: 0, harmony: 4, always: 1, beat: 0, send: .62 } },
}, WAYS = Object.keys(PLACES);

// ---------- what the tune is like ----------
export class Ear {
  constructor() { this.t = 0; this.on = false; this.since = 0; this.quiet = 99; this.pace = 0; this.line = []; this.known = -99; this.sett = []; this.notes = 0; this.longest = 0; }
  // d = the step of the scale. → { breath: how long a breath this note lets go (0..1), knows: they have heard this before }
  note(d) {
    if (this.slip && !this.on && this.t - this.slip.t < .2 && this.slip.d === d) { this.on = true; this.quiet = 0; this.since = this.slip.since; this.slip = null; return { breath: 0, same: true }; }      // the thumb slipped: still the same breath
    const breath = this.slip ? this.slip.breath : this.breath, last = this.line.at(-1); if (last && this.on) last.long = this.t - last.t; this.longest = Math.max(this.longest, this.on ? this.t - this.since : 0);
    this.line.push({ d, t: this.t, long: 0 }); if (this.line.length > 200) this.line.shift(); this.slip = null; this.on = true; this.since = this.t; this.quiet = 0; this.pace += .17; this.notes++; this.weave(d);
    return { breath, knows: this.again() };
  }
  off() { const breath = this.breath, last = this.line.at(-1); if (last && this.on) { last.long = this.t - last.t; this.longest = Math.max(this.longest, last.long); } if (this.on) this.slip = { d: last?.d, since: this.since, t: this.t, breath }; this.on = false; return breath; }
  get breath() { return this.on ? clamp((this.t - this.since - .8) / 3.2) : 0; }
  // five notes that were there before, not only up or down the scale, and not what has just been played
  again() {
    const L = this.line.filter((n, i) => n.long > .11 || i === this.line.length - 1).map(n => n.d), last = L.slice(-5); if (last.length < 5 || new Set(last).size < 3 || this.t - this.known < 14) return false;
    const ways = last.slice(1).map((d, i) => Math.sign(d - last[i])); if (ways.every(w => w === ways[0])) return false;
    for (let i = L.length - 11; i >= 0; i--) if (last.every((d, k) => L[i + k] === d)) { this.known = this.t; return true; } return false;
  }
  // the tartan: a stripe per note, as wide as it was long. Only the last ones are kept, so it goes on changing
  weave(d) { const s = this.sett, c = mod(d, 8), was = this.line.at(-2); if (s.length) s.at(-1).w = clamp((was?.long ?? .2) * 9, 1.5, 12); s.push({ c, w: 2 }); if (s.length > 11) s.shift(); }
  update(dt) { this.t += dt; if (!this.on) this.quiet += dt; this.pace *= Math.exp(-dt / (this.on ? 1.1 : 2.2)); }
  get speed() { return clamp(this.pace / 1.1); }
}

// ---------- the lay: what happened, in the order it did ----------
// The user (2026-12-29) wanted the first words gone ("weaksauce"): "something more esoteric", "bardic". So: half-lines that lean on each other, as in Blind Harry's Wallace, Barbour's Bruce and the Gododdin, with kennings and riddles. All of it is ours.
// Rules for a new one: two halves of a breath each, one hard picture, nothing explained, no jokes that wink. Wool = the loom-kin, ram-coats; tin = kettles, lids, rivets, the forge's sons; the bag = a dead sheep that sings. What one line starts another may finish (the wren, the goose)
const LINES = {
  first: ['A small breath, borrowed|from a dead sheep\'s belly.', 'Sing, skin that grazed once,|of the grief of kettles.', 'Nine reeds were cut for him.|He kept the one that bit.', 'Before the iron was, breath was.|Hear it said by a boot-high man.'],
  hold: ['One thread of wind,|and ten thousand hung from it.', 'The air stood up|like a hare in barley.', 'Who holds the note holds|the wolf by one whisker.', 'Long, long the thread.|The spider forgot her house.'],
  release: ['Then went the word out|that has no letters.', 'The sky was uncorked.|Iron learned swallows.', 'As chaff from the flail-floor,|the sons of the forge.', 'Bellow of bull, birth of bell:|the field lay combed.', 'He opened his hand|and the winter flew out.'],
  stop: ['Quiet, the oldest king,|sat down among them.', 'No wind in the wool.|The ravens did their sums.'],
  back: ['Breath came home to him|by the low road.', 'Again the dead sheep|opened her mouth.', 'The thread was not cut.|It was only behind the moon.'],
  ghosts: ['Up came the grass-sleepers,|owing nobody.', 'Gold at the throat, mead in the bone,|late from Catraeth.', 'Lighter than husks|are those who paid already.'],
  cows: ['Red hills with horns on|walked through the war.', 'The thatch-browed sisters|asked no man\'s leave.', 'Older than kings, that tread.|Sweeter, that breath.'],
  clan: ['Down came the loom-kin,|thistle in the teeth.', 'Ram-coat, oat-heart,|and the hill behind them.'],
  knows: ['The tune had a house now.|They knew which stair creaked.', 'What is sung thrice|may be sworn upon.', 'Old wine, that turn of it.|They drank it standing.'],
  rub: ['Two winds in one skin|like cats in a creel.', 'He wed the wrong notes.|The rivets wept.'],
  ride: ['Horsehair cried out|and the horses heard their name.', 'Hoof under moon, hoof under grass:|the fiddle\'s own daughters.'],
  breach: ['A door stood open in the iron.|The hooves had the key of it.', 'Where the hedge gaped, the river|remembered it was a river.', 'One stitch slipped,|and the whole coat was off the giant.'], few: ['Three went over the hill|and the hill counted nine.', 'A handful of oats|flung at the thunder.'], shut: ['The door shut.|The knocking went on all night.', 'They broke like water,|and like water came round.'],
  holler: ['One throat was a gate.|The whole herd went through.', 'Yell of heron, yell of hame:|the slope let go its feet.'],
  tilt: ['The hill shrugged,|as a mare shrugs flies.', 'Whoever carries the world|changed hands.'],
  shake: ['She that lies under the hill|turned in her stone blanket.', 'The table of the world|had one leg short.'],
  swell: ['A moon in a goatskin|and no room for the night.'], flat: ['The bag lay down|like a field after hay.'],
  near: ['Goose-feathers planted|where no goose had been.', 'Eighteen thorns,|and the rose not looking.'], castle: ['A house of lids,|the rain\'s own drum.'],
  dance: ['Ram-coat and rivet|went round the one sun.', 'Hand asked of hand|whose hand it was.'], fight: ['Then somebody remembered|whose father it had been.', 'The ring broke, as rings do,|at the smallest finger.'],
  glen: ['Morning, the grey mare,|let down her milk.', 'Heather held its purple breath|the length of the glen.'],
  loch: ['Here comes the rain|to visit its mother.', 'Black water, black bread.|Ask not who kneads it.'],
  keep: ['Seven windows had the keep|and a guest at each: fire.', 'Red bird on the roof-straw,|who let you in?'],
  snow: ['The sky was plucked,|and the goose not dead.', 'White, the old arithmetic:|many into none.'],
  beast: ['Long-neck, loch\'s daughter,|rose for the reel.', 'What wears one ripple|and a hundred fathoms?', 'She counts by drowned bells.|She had counted enough.'],
  fire: ['The night shed its nails|and they fell point down.', 'Hot crows, homing,|the coal still in their beaks.'], avalanche: ['The mountain drew its shirt|over its head.', 'Slow, slow, said the snow,|and then did not.'],
  still: ['Here is the stone|at the middle of the plum.', 'Nothing, and the wind\'s hand|asleep in it.', 'The wheel has a place|that does not turn.'],
  gather: ['Two walls, one of wool,|and a wren\'s width between.', 'They whetted the silence|on both its sides.', 'First foot is a song.|Last foot sings it.', 'Iron smelled the thistle.|Thistle smelled the rain.'],
  dare: ['One ran out, a flame.|One ran home, a candle.', 'A cock crowed at a wall,|and the wall was a while answering.'], loose: ['The wren flew up.|The walls fell inward.', 'A drop too many, said the cup,|and was the sea.'],
  apart: ['Each took back his shadow|and counted its legs.', 'The tide went out of them.|It knew the way.'], clash: ['Ram met anvil.|Both claimed the ringing.', 'Shear-song, shield-song,|two mouths at one loaf.', 'Strike, and the spark asks|which of you was its mother.'],
  howl: ['A white dog sang the third part,|long, and to the moon.', 'The least of the pack|had the most of the grief.'], poke: ['A thumb came out of heaven|and tried the crust.', 'Who presses the world down|to see it rise?'],
  edge: ['There is a rim to the world.|Tin found it.', 'They marched off the map|into the tablecloth.'],
  endlong: ['The last note walked home|alone, over water.'], endslow: ['They bore away what they had been,|and a tune that weighed less.'], endfast: ['The thread was bitten through.|Ask the moth who wore it.'], enddance: ['The peat burned down to blue.|None could say what the war was called.'],
};
// what a song is called when it's over: the two things in it that nobody will forget
const CALLED = { breach: 'the Iron Door', beast: 'the Long Neck', cows: 'the Red Hills Walking', ghosts: 'the Grass-Sleepers', dance: 'the One Sun', avalanche: 'the White Shirt', loose: 'the Wren', fire: 'the Hot Crows', ride: 'the Horsehair Daughters', still: 'the Plum Stone', rub: 'Two Winds', howl: 'the White Dog', edge: 'the World\'s Rim', shake: 'the Stone Blanket', keep: 'Seven Fires', snow: 'the Plucked Goose', loch: 'the Black Bread', release: 'the Word with No Letters', hold: 'the One Thread', glen: 'the Grey Mare' };

const agent = (i, more) => ({ i, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, face: 0, roll: 0, spin: 0, tip: 0, state: 'off', t: 0, arm: 0, step: Math.random() * TAU, ...more });
const R = (a, b) => a + Math.random() * (b - a);

export class Battle {
  // on(what, ...) tells the picture: 'yarn', 'blow', 'clank', 'rock', 'word', 'knock', 'dance', 'end', 'fire'
  constructor({ on = () => {} } = {}) {
    this.on = on; this.ear = new Ear(); this.t = 0; this.x = 0; this.v = 0; this.beat = 0; this.fury = 0; this.tilt = [0, 0]; this.bag = .6; this.kind = 0; this.sour = false; this.knows = 0; this.charge = 0; this.riding = 0; this.lane = 0; this.held = 0; this.look = 0;
    this.goal = 46; this.dancing = false; this.over = false; this.times = 0; this.stopped = false; this.still = false; this.place = 0; this.want = null; this.stir = .15; this.loose = 0; this.front = 0; this.walk = 0; this.turn = 0; this.gap = 1; this.surge = 0; this.dare = null; this.lastD = null; this.phrase = []; this.nth = 0; this.beast = null; this.pos = 0; this.half = 0; this.begun = false; this.said = {}; this.saidAt = -99; this.ballad = []; this.bags = {};
    this.knoll = { x: 0, z: -6.6, y: 0, up: 0 }; this.clan = Array.from({ length: CLAN }, (_, i) => agent(i, { a: i * 2.39996, r: 2.7 + 7.2 * Math.sqrt((i + 1) / CLAN), hue: Math.random(), big: R(.9, 1.2) })); this.tin = Array.from({ length: TIN }, (_, i) => agent(i, { a: i * 2.39996, r: R(3, 9), head: true, big: R(.92, 1.12) }));
    this.ghosts = Array.from({ length: GHOSTS }, (_, i) => agent(i, { a: i * 2.39996, r: R(2.5, 9), hue: Math.random(), big: R(.9, 1.15), up: 0 })); this.herd = Array.from({ length: HERD }, (_, i) => agent(i, { pony: false, hue: Math.random() })); this.sheep = Array.from({ length: SHEEP }, (_, i) => agent(i));
    this.bits = Array.from({ length: BITS }, (_, i) => agent(i, { kind: 0 })); this.rocks = Array.from({ length: ROCKS }, (_, i) => agent(i)); this.shafts = Array.from({ length: SHAFTS }, (_, i) => agent(i)); this.mugs = Array.from({ length: MUGS }, (_, i) => agent(i)); this.next = { bits: 0, rocks: 0, shafts: 0, mugs: 0 };
    lie.dip = 0; for (const c of this.clan) { c.state = 'go'; c.x = -2.5 - Math.abs(Math.cos(c.a)) * c.r; c.z = Math.sin(c.a) * c.r; c.y = ground(c.x, c.z); } for (const q of this.tin) this.enter(q, true); this.build();
  }
  // the castle: rings of blocks on two towers and a wall between them, along the far side of the road: what stands on this side would hide him
  build() {
    this.blocks = []; const X = this.goal, put = (x, z, h, big, cap) => this.blocks.push(agent(this.blocks.length, { state: 'wall', x: X + x, z, y: ground(X + x, z) + h, h, big, cap, face: 0 }));
    for (const [x, z] of [[-5, -5.6], [5, -5.6]]) for (let k = 0; k < 7; k++) for (let i = 0; i < 6; i++) put(x + Math.cos(i * TAU / 6 + k * .5) * 1.25, z + Math.sin(i * TAU / 6 + k * .5) * 1.25, .5 + k * 1.02, 1, k === 6);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) if (k > 2 || Math.abs(i - 3.5) > 1) put(-3.5 + i, -5.6, .5 + k * 1.02, 1, k === 3 && i % 2 === 0); this.blocks.length = Math.min(BLOCKS, this.blocks.length);
  }
  say(k) {
    if (!LINES[k] || (this.said[k + 'At'] ?? -99) > this.t - 24 || (this.t - this.saidAt < 6.5 && !/^(end|first|dance|loose)/.test(k))) return; const bag = this.bags[k]?.length ? this.bags[k] : (this.bags[k] = [...LINES[k]].sort(() => Math.random() - .5)), line = bag.pop(); this.said[k] = (this.said[k] ?? 0) + 1; this.said[k + 'At'] = this.t; this.saidAt = this.t; if (!this.ballad.includes(line)) this.ballad.push(line); this.on('word', line);
  }
  // at most six couplets: how it began, how it ended, and what lies evenly between
  told() { const l = this.ballad, n = Math.min(6, l.length); return n < 2 ? [...l] : Array.from({ length: n }, (_, i) => l[Math.round(i * (l.length - 1) / (n - 1))]); }
  get called() { const l = Object.keys(CALLED).filter(k => this.said[k]).slice(0, 2).map(k => CALLED[k]); return 'The Lay of ' + (l.join(' and ') || 'the Small Breath'); }
  enter(q, far = false) { const side = Math.random(); q.state = 'go'; q.head = true; q.tip = q.roll = q.spin = 0; q.vx = q.vy = q.vz = 0; q.x = this.x + (far ? R(9, 30) : side < .7 ? R(17, 26) : R(-4, 16)); q.z = side < .7 || far ? R(-11, 9) : R(-20, -14); q.y = ground(q.x, q.z); q.r = R(2.6, 9.5); if (lie.dip > .3 && q.z < -5.5) { q.z = R(-5.5, 8); q.x = this.x + R(16, 24); q.y = ground(q.x, q.z); } }
  bit(kind, x, y, z, vx, vy, vz, c = 0) { const b = this.bits[this.next.bits++ % BITS]; Object.assign(b, { kind, x, y, z, vx, vy, vz, c, state: 'fly', t: 0, roll: R(0, 6), tip: R(0, 6), spin: R(-14, 14), long: R(2.5, 5) }); }

  // ---------- two lines ----------
  // the glen is the gathering: both sides face each other and pace, he walks up and down between them, and what he plays works them up (stir). When it's full they can't wait any longer
  // (loose, for some bars), and then they stand there again. The keep is the clash: every new pitch runs the lines into each other, and they spring apart for the next (gap: 1 = apart, 0 = locked)
  get mild() { return !this.order && this.place === 0 && this.loose <= 0 && !this.dancing; }
  get clashing() { return !this.order && this.place === 2 && !this.dancing; }
  rouse(v) { if (this.mild && !this.still && this.begun) this.stir = Math.min(1, this.stir + v); }
  // where somebody stands in his line. side -1 = wool, 1 = tin
  spot(q, side) {
    const deep = 5.2 * ((q.i * .7549) % 1) ** .8, z = -7.6 + 11.6 * ((q.i * .618034) % 1); if (this.clashing) return [this.x + .3 + side * (.45 + 2.3 * this.gap + deep), z];
    const s = this.stir, w = this.t * (.5 + .7 * s) + q.i * 2.4, bold = this.dare?.q === q ? this.dare.far : 0; return [this.front + side * (4.3 - 1.1 * s - bold + deep + .35 * Math.sin(w * 1.3) * (1 + s)), z + Math.sin(w) * (1.3 - .5 * s)];
  }
  clash(x, z, how) {
    const hard = how * (.3 + .7 * Math.min(1.4, this.gap)), cx = this.x + .3 + (x - this.x) * .45; this.surge = .2; this.say('clash');
    for (const [list, side] of [[this.clan, -1], [this.tin, 1]]) { let n = Math.round((side < 0 ? 1.4 : 3.5) * hard + .4); for (const q of list) if (q.state === 'go') { const far = Math.abs(q.x - this.x); if (far < 11) q.vx -= side * 7 * hard; if (Math.random() < .3) q.arm = 1; } for (const q of [...list].filter(q => q.state === 'go' && Math.abs(q.x - this.x) < 7).sort((a, b) => (a.x - cx) ** 2 + (a.z - z) ** 2 - (b.x - cx) ** 2 - (b.z - z) ** 2).slice(0, n)) this.knock(q, side, R(-.7, .7), .8 + .45 * hard, side < 0); }
    this.on('clash', cx, z, hard);
  }

  // ---------- the drummer's call ----------
  // order: t = s since he shouted, open = how wide the door is (0..1), shutting, sent = null until the fiddle, then how: 'wide', 'few', 'late' or 'self' (nobody played: he does it himself). Its place goes along with the piper, slowly
  // The clock is the picture's, not the music's: a door that opens over some seconds, stands and shuts. From the third call on it sometimes only pretends first
  get warded() { return !!this.order && this.order.sent !== 'wide'; }      // the wall holds, whoever plays at it
  bark() {
    if (this.order || !this.rolls || this.dancing || this.beast || this.want != null || this.loose > 0) return false; const n = this.calls = (this.calls ?? 0) + 1; this.dare = null; this.stampede = this.slide = 0;
    this.order = { t: 0, from: 4.6, rise: n < 3 ? 6 : R(4, 7.5), stay: n < 3 ? 2.6 : 1.9, fall: 2.4, feint: n > 2 && Math.random() < .4, open: 0, shutting: false, sent: null, after: 0, hit: false, bid: false, x: this.x, z: this.place === 1 ? -1.6 : -3.4 }; Object.assign(this.knoll, { x: this.x - 1.1, z: this.place === 1 ? -5.4 : -6.6 }); this.knoll.y = ground(this.knoll.x, this.knoll.z) - .5;
    this.herd.filter(h => h.state === 'off').slice(0, 12).forEach((h, k) => { const [x, z] = this.stall(k); Object.assign(h, { state: 'wait', pony: true, ball: false, k, t: R(0, 9), face: 0, v: 0, rear: 0, x: x - R(9, 13), z, y: ground(x - 10, z) }); }); this.saidAt = this.t; this.on('order', n); return true;
  }
  // a knoll comes up out of the ground behind him, for the riders to stand on: everybody else would hide them. up = how far it has (0..1); its shape is the same sum in the picture
  stall(k) { const n = this.knoll; return [n.x + 2.9 - (k % 6) * 1.25 - (k > 5 ? .6 : 0), n.z + .55 - Math.floor(k / 6) * 1.3 - (k % 2) * .2]; }
  floor(x, z) { const n = this.knoll, g = ground(x, z); if (n.up < .01) return g; const r = ((x - n.x) / KNOLL[0]) ** 2 + ((z - n.z) / KNOLL[2]) ** 2; return r < 1 ? Math.max(g, n.y + KNOLL[1] * n.up * (1 - r) * (1 - r)) : g; }
  // where the wall is: s m along it from its middle, row = how far behind
  wall(s, row = 0) { const o = this.order; return [o.x + 5.2 + .76 * s + .65 * row, o.z + .65 * s - .76 * row]; }
  // the fiddle: whoever waits goes, as many as see a door
  send(self = false) {
    const o = this.order; if (!o || o.sent || (o.t < 2.2 && !self)) return false; const { open, shutting } = o, riders = this.herd.filter(h => h.state === 'wait').sort((a, b) => a.k - b.k);
    o.sent = self ? 'self' : open > .62 ? 'wide' : shutting ? 'late' : 'few'; o.power = { self: .3, wide: .7 + .3 * open, few: .16 + .5 * open, late: .22 + .4 * open }[o.sent]; const many = self ? 4 : o.sent === 'few' ? 3 + Math.round(6 * open) : 12;
    riders.forEach((h, i) => { h.rear = 0; if (i < many) Object.assign(h, { state: 'charge', late: i * .06, v: 5, off: (i % 2 ? 1 : -1) * R(.1, 1) * (.4 + 2 * open), past: false }); else { h.state = 'leave'; h.late = R(.6, 1.6); } });
    if (o.sent === 'wide') this.herd.filter(h => h.state === 'off').slice(0, 14).forEach((h, i) => { const z = o.z - R(0, 4); Object.assign(h, { state: 'charge', pony: true, ball: false, late: .35 + i * .07, v: 9, off: R(-2.4, 2.4), past: false, x: o.x - R(12, 15), z, y: ground(o.x - 13, z), t: R(0, 9), face: 0, rear: 0 }); });      // and more than anybody saw behind them
    this.on('sent', o.sent, o.power); return true;
  }
  // they are there: the wall comes down from the door outwards, as far as there was a door
  breach() {
    const o = this.order, p = o.power, [x, z] = this.wall(0); o.hit = true; for (const q of this.tin) if (q.state === 'go') { const s = Math.abs((q.x - x) * .76 + (q.z - z) * .65); if (s < 1.2 + 8.5 * p && Math.random() < .3 + .7 * p) q.falls = this.t + s * .11 + R(0, .12); else if (s < 9) { q.state = 'hop'; q.vy = R(1.5, 4); } }
    if (o.sent === 'wide') { this.charge = Math.max(this.charge, 1 + 5 * p); this.knows = Math.max(this.knows, 4); this.fury = Math.max(this.fury, .8); } this.on('breach', x, z, p, o.sent); this.saidAt = -99; this.say(o.sent === 'wide' ? 'breach' : o.sent === 'late' ? 'shut' : 'few');
  }
  dismiss(soon = R(30, 46)) { if (!this.order) return; for (const h of this.herd) if (h.state === 'wait') { h.state = 'leave'; h.late = R(0, .8); } this.order = null; this.nextCall = this.t + soon; this.front = this.x + .5; this.walk = 0; this.stir = Math.max(this.stir, .3); this.on('dismiss'); }
  orders(dt) {
    const o = this.order; this.knoll.up += ((o ? 1 : 0) - this.knoll.up) * ease(dt, o ? .5 : .9); if (!o) return; if (!this.rolls || this.dancing) { this.dismiss(); return; } o.t += dt; o.x += (this.x - o.x) * ease(dt, 1.4);
    if (!o.sent) {
      let u = o.t - o.from, open = 0; if (o.feint) { if (u > 0 && u < 2.4) open = .38 * Math.sin(u / 2.4 * Math.PI) ** 2; u -= 3.4; } if (u > 0) { const k = clamp(u / o.rise), down = clamp((u - o.rise - o.stay) / o.fall); open = k * k * (3 - 2 * k) * (1 - down * down); o.shutting = down > 0; if (down >= 1) { o.open = 0; this.send(true); return; } } o.open = open; if (open > .24 && !o.bid) { o.bid = true; this.on('bide'); }
    } else { o.after += dt; if (o.sent !== 'wide' && o.after > .5) o.open *= Math.exp(-dt / .5); if (o.after > (o.sent === 'wide' ? 4.6 : 3.4)) this.dismiss(); }
  }
  // the riders. off = where in the door each goes through; past it they fan out, or shy if it's shut
  riders(h, dt) {
    const o = this.order, y0 = () => { h.y = this.floor(h.x, h.z); }, turn = (vx, vz) => { const w = Math.atan2(-vz, vx), d = Math.atan2(Math.sin(w - h.face), Math.cos(w - h.face)); h.face += d * ease(dt, .12); };
    if (h.state === 'wait') { if (!o) { h.state = 'leave'; h.late = 0; return; } const [x, z] = this.stall(h.k), dx = x - h.x, dz = z - h.z, far = Math.hypot(dx, dz), v = Math.min(9, far * 2.2); h.v = v; h.x += dx / (far || 1) * v * dt; h.z += dz / (far || 1) * v * dt; h.t += dt * (.12 + v / 9); h.rear = v > 1 ? 0 : o.open * Math.max(0, Math.sin(this.t * 2.6 + h.k * 2.1)) ** 2; turn(v > 1.5 ? dx : 1, v > 1.5 ? dz : .15); y0(); return; }
    if ((h.late -= dt) > 0) return; h.t += dt; h.v += ((h.state === 'leave' ? 7 : 13.5) - h.v) * ease(dt, .45);
    if (h.state === 'leave') { turn(-1, -.15); h.x -= h.v * dt; }
    else {
      if (!h.past) { const at = o ? this.wall(h.off) : [h.x + 9, h.z], dx = at[0] - h.x, dz = at[1] - h.z, d = Math.hypot(dx, dz) || 1; h.dx = dx / d; h.dz = dz / d; if (d < 1.1 || !o) { h.past = true; if (o && !o.hit) this.breach(); const shy = o && o.sent === 'late' && o.power < .5; h.dx = shy ? -.95 : .9; h.dz = shy ? -.3 + R(-.1, .1) : -.42 + h.off * .22; } }
      h.x += h.dx * h.v * dt; h.z += h.dz * h.v * dt; turn(h.dx, h.dz); for (const q of this.tin) if (q.state === 'go' && Math.abs(q.x - h.x) < 1.1 && Math.abs(q.z - h.z) < .95 && (h.past || !o || o.hit)) this.knock(q, h.dx * 1.2, h.dz + (q.z - h.z), 1.35);
    }
    y0(); if (h.x > this.x + 26 || h.x < this.x - 25 || h.z < -26) { h.state = 'off'; h.y = -99; }
  }

  // ---------- somebody is sent flying ----------
  knock(q, dx, dz, how = 1, wool = false) {
    if (q.state === 'fly' || q.state === 'off') return false; const l = Math.hypot(dx, dz) || 1, v = R(2.5, 5) * how; q.state = 'fly'; q.t = 0; q.vx = dx / l * v + R(-1, 1); q.vz = dz / l * v + R(-1, 1); q.vy = R(4.2, 7) * Math.sqrt(how); q.spin = R(4, 11) * (Math.random() < .5 ? -1 : 1); q.hang = !wool && this.kind === 1 && this.tin.reduce((n, o) => n + (o.state === 'fly' && o.hang ? 1 : 0), 0) < 15;
    if (wool) return true; if (q.head && Math.random() < .55) { q.head = false; this.bit(0, q.x, q.y + 1.2, q.z, q.vx * R(.4, 1.5), q.vy + R(1, 3), q.vz * R(.4, 1.5)); }
    for (let i = 0; i < 2; i++) this.bit(1 + Math.floor(Math.random() * 3), q.x, q.y + .7, q.z, q.vx + R(-2, 2), q.vy * R(.5, 1.2), q.vz + R(-2, 2)); this.on('knock', q.x, q.y + .7, q.z); return true;
  }
  // everything in reach is thrown away from x, z. wool: the clan goes up in the air as well
  blow(x, z, r, how, wool = false) {
    if (this.mild && how < 1.4) { for (const q of this.tin) if (q.state === 'go' && (q.x - x) ** 2 + (q.z - z) ** 2 < (r + 1.6) ** 2) { q.state = 'hop'; q.vy = R(2.2, 4.4) * how; } for (const c of this.clan) if (c.state === 'go' && (c.x - x) ** 2 + (c.z - z) ** 2 < (r + 2) ** 2) c.arm = 1; this.on('blow', x, z, r, how, 0); return 0; }      // not yet: they only jump
    let n = 0; const ward = this.warded; for (const q of this.tin) { const dx = q.x - x, dz = q.z - z; if (ward && q.state === 'go') { if (dx * dx + dz * dz < r * r) { q.state = 'hop'; q.vy = R(1, 2.4); } continue; } if (dx * dx + dz * dz < r * r && q.state !== 'lie' && this.knock(q, dx + .01, dz, how)) n++; }
    if (wool) for (const c of this.clan) { const dx = c.x - x, dz = c.z - z; if (c.state === 'go' && dx * dx + dz * dz < r * r * .5) this.knock(c, dx, dz, how * .8, true); }
    if (this.place % 2 === 0 && Math.abs(this.goal - x) < r + 7) for (const b of this.blocks) if (b.state === 'wall' && Math.hypot(b.x - x, b.z - z) < r + 1.4 && Math.random() < .8) { b.state = 'fly'; b.vx = (b.x - x) * R(.5, 1.6) * how; b.vy = R(3, 8) * how; b.vz = (b.z - z) * R(.5, 1.6) * how; b.spin = R(-6, 6); this.on('knock', b.x, b.y, b.z); }
    for (let i = 0; i < Math.min(8, 1 + r * 1.1); i++) { const a = R(0, TAU); this.bit(4, x + Math.cos(a) * r * .3, ground(x, z) + .1, z + Math.sin(a) * r * .3, Math.cos(a) * R(1, 4) * how, R(3, 7) * how, Math.sin(a) * R(1, 4) * how); } this.on('blow', x, z, r, how, n); return n;
  }

  // ---------- the tune ----------
  // v = which piper, d = the step of the scale, loud 0..1
  note(v, d, loud = .8) {
    if (!this.begun || this.over) { this.begun = true; this.over = false; this.still = false; this.said = {}; this.ballad = []; this.times = 0; this.nextCall = this.t + 15; this.on('song'); this.say('first'); } else if (this.stopped && !this.still) this.say('back'); this.stopped = this.still;
    const a = mod(d, 8) * TAU / 8, far = R(2.9, 3.9) + (d > 7 ? 1.6 : 0) + (d < 0 ? -.4 : 0), x = this.x + Math.sin(a) * far, z = -Math.cos(a) * far * .92, big = (this.knows > 0 ? 1.55 : 1) * (.75 + .5 * loud) * (this.bag > .65 ? 1 + (this.bag - .65) * 1.6 : this.bag < .12 ? .35 : 1);
    if (this.still) { if (!v) this.ear.note(d); this.on('yarn', v, x, z, mod(d, 8), loud); this.on('glow', x, z, mod(d, 8)); return; }
    if (v) { this.on('yarn', 1, x, z, mod(d, 8)); if (!this.dancing) this.blow(x, z, .95 * big, .8); return; }
    const { breath, knows, same } = this.ear.note(d); if (same) return; this.phrase.push({ d, far, at: Math.round(this.pos * 2) }); if (this.phrase.length > 8) this.phrase.shift(); this.nth = 0; this.on('yarn', 0, x, z, mod(d, 8), loud); if (knows && ++this.times >= 3 && !this.sour && !this.order) this.dance(true); if (knows) { this.knows = 9; this.charge = Math.max(this.charge, 2.5); this.say('knows'); this.on('knows'); }
    if (breath > .12) this.release(breath); else if (!this.dancing) { this.blow(x, z, 1.35 * big, .85 + .3 * loud); if (this.clashing && d !== this.lastD) this.clash(x, z, .6 + .5 * loud); } this.rouse(.0032 + .03 * breath); this.lastD = d;
  }
  off(v) { if (v) return; this.lastly = this.ear.off(); }
  // a lapse: the clan goes on with the last phrase, in its own rhythm (eighths). A strike without a sound; the picture and the hand get it
  echo(h) {
    const L = this.phrase; if (L.length < 3 || this.dancing) return; const from = L[0].at, long = Math.max(4, Math.ceil((L.at(-1).at - from + 1) / 4) * 4), i = mod(h - (this.echoed ??= h), Math.min(long, 16)); for (const q of L) if (Math.min(q.at - from, 15) === i) {
      const a = mod(q.d, 8) * TAU / 8, x = this.x + Math.sin(a) * (q.far + .8), z = -Math.cos(a) * (q.far + .8) * .92; let c = null, low = 99; for (const o of this.clan) if (o.state === 'go') { const d = (o.x - x) ** 2 + (o.z - z) ** 2; if (d < low) { low = d; c = o; } } if (c) c.arm = 1; this.blow(x, z, 1.25, .8); if (this.clashing && q.d !== this.lastD) this.clash(x, z, .5); this.lastD = q.d; this.on('echo', c?.x ?? this.x, c?.y ?? 0, c?.z ?? 0, x, z, mod(q.d, 8)); return; }
  }
  // ---------- places and buttons ----------
  // an arrow: comes on the next beat. The one he's in = stillness, and back
  go(k) { const i = typeof k === 'number' ? k : WAYS.indexOf(k); if (k === 'centre' || (i === this.place && this.want == null)) { this.hush(!this.still); return; } if (i < 0) return; this.want = i; if (!this.begun) this.arrive(); }
  hush(on) { if (on === this.still) return; this.still = on; this.want = null; if (on) { this.stillAt = this.t; this.stopped = true; this.dance(false); this.charge = 0; this.beast = null; this.stampede = 0; this.say('still'); this.flock(); } else { this.stopped = !this.begun; this.charge = 2.5; if (this.begun) this.say('back'); } this.on('still', on); }
  arrive() {
    this.dismiss(12); this.nextCall = Math.max(this.nextCall ?? 0, this.t + 9);
    const was = this.still; this.place = this.want; this.want = null; this.still = false; if (this.begun) this.stopped = false; if (this.dancing) { this.dancing = false; this.times = 0; } this.beast = null; this.stampede = 0; this.charge = 3; this.stir = .15; this.loose = 0; this.front = this.x + .5; this.walk = 0; this.gap = 1; this.surge = 0; this.dare = null; this.lastD = null; this.ear.quiet = Math.min(this.ear.quiet, 1); const p = PLACES[WAYS[this.place]];
    if (this.begun) { this.blow(this.x, 0, 4.5, 1.1); this.saidAt = -99; this.say(p.line); } this.on('place', this.place, p, was);
  }
  act(k) {
    if (this.still || this.over || !this.begun) { this.on('act', k, false); return; } this.on('act', k, true); if (this.dancing) return; this.ear.quiet = Math.min(this.ear.quiet, 1); this.rouse(k === 'square' ? .14 : .08);
    if (k === 'cross') { this.blow(this.x, 0, 3.2, .8); for (const q of this.tin) if (q.state === 'go' && Math.hypot(q.x - this.x, q.z) < 12) { q.state = 'hop'; q.vy = R(4, 7.5); } for (const c of this.clan) if (c.state === 'go' && Math.random() < .5) c.arm = 1; }
    if (k === 'square' && this.mild) { for (const q of [...this.clan, ...this.tin]) if (Math.random() < .8) q.arm = R(.7, 1); return; }
    if (k === 'square') { this.charge = Math.max(this.charge, 1.2); let n = 26; for (const c of this.clan) { c.arm = 1; if (n && c.foe && c.state === 'go' && c.foe.state === 'go') { this.knock(c.foe, c.foe.x - c.x, c.foe.z - c.z, 1.15); n--; } } }
    if (k === 'triangle') this.crowd('mug', 16);
    if (k === 'circle') this.call();
  }
  // a thumb comes down on the world at x, z (metres from him): a click of the touchpad. It never lands on him
  poke(x, z) {
    const far = Math.hypot(x, z); if (far < 3) { const k = 3 / (far || 1); x = (far ? x : 1) * k; z *= k; } x += this.x; if (!this.begun || this.still || this.over) { this.on('poke', x, z); return; } this.blow(x, z, 3.1, 1.5, true); for (const q of [...this.tin, ...this.clan]) if (q.state === 'go' && Math.hypot(q.x - x, q.z - z) < 9) { q.state = 'hop'; q.vy = R(2, 5); } this.rouse(.08); this.ear.quiet = Math.min(this.ear.quiet, 1); this.say('poke'); this.on('poke', x, z);
  }
  call() {
    const k = PLACES[WAYS[this.place]].call, at = Math.floor(this.pos);
    if (k === 'cows') { this.stampede = Math.max(this.stampede ?? 0, 3.5); this.say('cows'); } if (k === 'beast' && !this.beast) { this.beast = { from: this.pos, bite: at + 4, to: at + 8, x: this.x + 2.6 + this.v, z: -3.6, done: false }; for (const q of this.tin) q.hang = false; this.say('beast'); this.on('rise', this.beast.x); }
    if (k === 'fire') { for (let i = 0; i < 6; i++) this.stone(at, at + 2 + i * .5); this.say('fire'); } if (k === 'snow') { this.slide = 6; this.say('avalanche'); }
  }
  stone(from, to) { const a = R(0, TAU), d = R(3.2, 8), k = this.rocks[this.next.rocks++ % ROCKS], tx = this.x + this.v * 1.2 + Math.cos(a) * d, tz = Math.max(Math.sin(a) * d * .8, lie.dip > .3 ? -5 : -99); if (k.state === 'off') { Object.assign(k, { state: 'fly', from, to, ax: tx + 19, az: tz - R(5, 12), tx, tz, close: d < 3.8 }); this.on('fire', k); } }
  release(b) { this.held = 0; if (this.dancing && b > .5) this.dance(false); if (this.dancing) { this.on('release', b); return; } const n = this.blow(this.x, 0, 2.6 + (this.mild ? 3.2 : 7.5) * b, 1 + .9 * b); this.surge = .5; this.rouse(.1 * b); this.on('release', b, n); if (b > .3) this.say('release'); for (const q of this.tin) if (q.hang) q.hang = false; if (b > .4) this.charge = Math.max(this.charge, 1 + 2 * b); }
  // both sides know the tune: they dance. And back to it: whoever held a breath, rubbed or changed the pipes has broken the spell
  dance(on) {
    if (on === this.dancing) return; this.dancing = on; if (!on) { this.times = 0; this.charge = 2; this.say('fight'); this.on('fight'); return; } let i = 0; this.say('dance');
    for (const q of this.tin) { q.hang = false; q.head = true; } const near = (a, b) => Math.hypot(a.x - this.x, a.z) - Math.hypot(b.x - this.x, b.z), wool = [...this.clan].sort(near), tin = [...this.tin].sort(near); while (wool.length || tin.length) { for (const l of [wool, tin]) if (l.length) l.shift().slot = i++; } this.on('dance');      // one of wool, one of tin, all the way round
  }

  // ---------- the others in the rack ----------
  // it keeps time by itself as well (BEAT), so most of these are small
  crowd(k, many = 4) {
    if (this.dancing || this.stopped) return; const near = (q, r) => (q.x - this.x) ** 2 + q.z ** 2 < r * r;
    if (k === 'stomp') { for (const q of this.tin) if (q.state === 'go' && near(q, 9) && Math.random() < .5) { q.vy = R(1.2, 2.6); q.state = 'hop'; } this.on('blow', this.x, 0, 3.5, 0, 0); }
    if (k === 'clap') { let n = many; for (const c of this.clan) if (n && c.foe && c.state === 'go' && c.foe.state === 'go') { c.arm = 1; this.knock(c.foe, c.foe.x - c.x, c.foe.z - c.z, .9); n--; } }
    if (k === 'mug') { let n = many; for (const c of this.clan) if (n && c.state === 'go' && Math.random() < .4) { const q = this.tin[Math.floor(Math.random() * TIN)]; if (q.state !== 'go' || !near(q, 11)) continue; const m = this.mugs[this.next.mugs++ % MUGS], t = R(.55, .9); Object.assign(m, { state: 'fly', x: c.x, y: c.y + 1.3, z: c.z, vx: (q.x - c.x) / t, vz: (q.z - c.z) / t, vy: (q.y + .6 - c.y - 1.3) / t + 7 * t, t: 0, spin: R(-12, 12), roll: 0 }); c.arm = 1; n--; } }
    if (k === 'holler') { this.charge = Math.max(this.charge, 1.5); this.rouse(.006); this.say('holler'); }
  }
  // the fiddle: for as long as it sounds, ponies. at = how high its note is, -1..1: which side they come by on
  ride(on, at = 0) { if (on && !this.fiddling) this.send(); this.fiddling = on; if (this.warded) { this.riding = 0; return; } if (on && !this.order && this.riding <= 0 && !this.dancing) this.say('ride'); this.riding = on && !this.still ? .5 : 0; this.lane = at; }
  run(pony) { const q = this.herd.find(h => h.state === 'off'); if (!q) return; const side = pony ? (this.lane < 0 ? -1 : 1) : Math.random() < .6 ? -1 : 1; Object.assign(q, { state: 'run', pony, x: this.x - R(17, 22), z: side * (pony ? 2.6 + Math.abs(this.lane) * 4 + R(-.5, .5) : R(2.6, 8)), v: R(8.5, 11), t: 0, face: 0, ball: false }); if (q.z > 5.5) q.z = 5.5; }
  bagpipes(k) { if (k === this.kind) return; this.kind = k; this.dance(false); for (const q of this.tin) q.hang = false; this.say(['clan', 'ghosts', 'cows'][k] ?? 'clan'); if (k === 0) this.charge = 2.5; }

  roll() { const q = this.herd.find(h => h.state === 'off'); if (q) Object.assign(q, { state: 'run', ball: true, pony: false, x: this.x + R(15, 21), z: (Math.random() < .72 ? -1 : 1) * R(2.8, 7), v: -R(7, 10), t: 0, face: 0, fat: R(.7, 1.5) }); if (q?.z > 4.5) q.z = 4.5; }

  // ---------- on every beat ----------
  onBeat(n) {
    const { ear, dancing: won } = this; if (won || this.stopped || !this.begun) return; const f = this.fury; if (n % 4 === 0 && this.t > (this.nextCall ?? 1e9)) this.bark(); if (this.warded) return;
    if (this.mild) {      // somebody runs out, waves it about and thinks better of it
      if (n % 4 === 0 && Math.random() < .55 + .4 * this.stir) { const wool = Math.random() < .5, side = wool ? -1 : 1, list = (wool ? this.clan : this.tin).filter(q => q.state === 'go' && (this.front - q.x) * -side < 8 && q.z < 1); if (list.length) { const q = list[Math.floor(Math.random() * list.length)]; this.dare = { q, wool, till: n + 3, far: Math.max(0, Math.abs(q.x - this.front) - 1.9) }; if (Math.random() < .3) this.say('dare'); } } if (this.dare) { this.dare.q.arm = 1; if (n >= this.dare.till) this.dare = null; }
      for (const q of n % 2 ? this.tin : this.clan) if (Math.random() < .1 + .5 * this.stir) q.arm = 1; if (n % 16 === 9) this.say('gather'); if (n % 64 > 60) this.run(false); return;
    }
    // whoever has somebody in front of them hits, most of them on the beat. Both sides fall, the tin more often
    for (const c of [...this.clan, ...(this.kind === 1 ? this.ghosts : [])]) { const q = c.foe; if (!q || q.state !== 'go' || c.state !== 'go') continue; const r = Math.random(); if (r < .3) c.arm = 1; if (r < .04 + .1 * f + (this.knows > 0 ? .15 : 0)) this.knock(q, q.x - c.x, q.z - c.z, .8); else if (r > .95 - .03 * f && !c.up && ear.breath < .1) { q.arm = 1; this.knock(c, c.x - q.x, c.z - q.z, .7, true); } else if (r > .7) q.arm = 1; }
    // stones from far off: they land on a beat, and never on him
    if (ear.breath < .2 && (this.place === 2 ? Math.random() < .55 + .3 * f : n % 2 === 0 && this.place !== 3 && f > .3 && Math.random() < .25 + .45 * f)) this.stone(n, n + 3);
    if (n % (this.place === 2 ? 8 : 16) === 5) this.volley();
    // and what each place does by itself
    if (this.place === 0 && (n % 32 > 27)) this.run(false); if (this.place === 1 && n % 16 === 0 && ear.breath < .2) { const x = this.x + R(-7, 8), z = R(-5, -3); this.on('bolt', x, z); this.blow(x, z, 2.4, 1.3); } if (this.place === 1 && n % 64 === 40) this.call(); if (this.place === 3 && (n % 16 > 12 || Math.random() < .12)) this.roll(); if (this.kind === 2 && n % 4 === 1) this.run(false);
  }
  // a snare: blades all round, and a few go down on it. A kick: whoever is nearest is lifted off the ground a little
  strike() { if (this.dancing || this.held > .1) return; let n = 1 + Math.round(3 * this.fury); for (const c of this.clan) if (c.foe && c.state === 'go') { if (Math.random() < .6) c.arm = 1; if (n && c.foe.state === 'go' && Math.random() < .25) { this.knock(c.foe, c.foe.x - c.x, c.foe.z - c.z, .85); n--; } } }
  stamp() { if (this.dancing || this.fury < .3) return; for (const q of this.tin) if (q.state === 'go' && Math.random() < .3 && Math.hypot(q.x - this.x, q.z) < 6) { q.state = 'hop'; q.vy = 1 + 2 * this.fury; } }
  // arrows: they come down in a neat ring round him, and he walks on
  volley() { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, s = this.shafts[this.next.shafts++ % SHAFTS], x = this.x + this.v * 1.1 + Math.cos(a) * 1.25 + R(-.06, .06), z = Math.sin(a) * 1.05 + R(-.06, .06); Object.assign(s, { state: 'fly', t: 0, long: 1.1 + i * .012, tx: x, tz: z, ax: x + 15, az: z - 5 }); } this.volleyed = this.t + 1.3; }

  // ---------- time ----------
  // pos = where the rack is, in beats
  update(dt, pos, { bag = .6, lean = [0, 0], shake = 0, sour = false } = {}) {
    dt = Math.min(dt, .05); const { ear } = this; ear.update(dt); this.t += dt; this.bag = bag; this.lean = lean; if (sour && !this.sour && ear.on) { this.say('rub'); this.dance(false); } this.sour = sour && ear.on;
    const breath = ear.breath, playing = ear.on || ear.quiet < 1.1, rolls = this.rolls = this.begun && !this.still && !this.over && (ear.quiet < REST || this.riding > 0); this.pos = pos; this.held = breath;
    if (ear.slip && this.t && ear.t - ear.slip.t >= .2) { const b = ear.slip.breath; ear.slip = null; if (b > .12 && !this.still) this.release(b * .7); } if (breath > .35) this.say('hold'); if (bag > .92 && ear.on) this.say('swell'); if (bag < .08 && this.begun) this.say('flat');
    if (this.begun && !this.stopped && !rolls) { this.stopped = true; this.say('stop'); this.flock(); this.on('stop'); }
    if (this.stopped && !this.over && (this.still ? Math.min(ear.quiet, this.t - this.stillAt) > 9 : ear.quiet > REST + 7) && ear.notes > 11) { this.over = true; this.say(this.dancing ? 'enddance' : this.lastly > .3 ? 'endlong' : this.kind === 1 || this.wasFury < .4 ? 'endslow' : 'endfast'); ear.notes = 0; this.times = 0; this.dancing = false; this.on('end', this.told(), this.called); }
    if (ear.on) this.wasFury = this.fury;
    if (this.volleyed && this.t > this.volleyed) { this.volleyed = 0; this.say('near'); }
    const least = PLACES[WAYS[this.place]].floor, aimed = rolls && this.mild ? .14 + .62 * this.stir + .12 * ear.speed : rolls ? least + (1 - least) * ear.speed : 0; this.fury += (aimed - this.fury) * ease(dt, !rolls ? .5 : aimed > this.fury ? 1.2 : 5);      // it swells quickly and ebbs slowly
    lie.dip += ((this.place === 1 ? 1 : 0) - lie.dip) * ease(dt, .5); this.knows = Math.max(0, this.knows - dt); this.charge = Math.max(0, this.charge - dt); this.stampede = Math.max(0, (this.stampede ?? 0) - dt);
    // the lines
    if (this.loose > 0 && rolls) { this.loose -= dt; if (this.loose <= 0) { this.loose = 0; this.stir = .2; this.front = this.x + .5; this.walk = 0; this.say('apart'); this.on('apart'); } }
    if (this.mild && rolls) { this.stir = clamp(this.stir + dt * (ear.on ? .005 + .012 * breath : -.004), .1); if (this.stir >= 1) { this.loose = 15; this.charge = 4; this.dare = null; this.saidAt = -99; this.say('loose'); this.on('loose'); } }
    if (this.surge > 0 && (this.surge -= dt) <= 0) { this.surge = 0; if (this.clashing) for (const [list, side] of [[this.clan, -1], [this.tin, 1]]) for (const q of list) if (q.state === 'go' && Math.abs(q.x - this.x) < 9) q.vx += side * R(2.5, 6); }      // and they bounce off each other
    this.gap += ((this.surge > 0 ? 0 : breath > .12 ? 1 + .7 * breath : 1) - this.gap) * ease(dt, this.surge > 0 ? .05 : .24);
    this.orders(dt);
    // the march. In the gathering he walks up and down between them
    const want = this.dancing || !rolls ? 0 : (.8 + 1.9 * ear.speed + (this.knows > 0 ? .5 : 0)) * (1 - .85 * breath) * (this.order ? .18 : 1); if (this.mild && rolls) { const w = .5 + .35 * this.stir; this.walk += dt * w * (1 - .8 * breath); this.v += (clamp(1.7 * Math.sin(this.walk) + this.front - this.x, -1.5) * 1.1 * (1 - .8 * breath) - this.v) * ease(dt, .25); } else this.v += (want - this.v) * ease(dt, .35); this.turn += ((this.v < -.12 ? 1 : 0) - this.turn) * ease(dt, .22); this.x += this.v * dt; if (this.place % 2 === 0 && this.x > this.goal - 16 && this.x < this.goal) this.say('castle'); if (this.x > this.goal + 26) { this.goal += ROAD; this.build(); }
    const b = Math.floor(pos); if (b !== this.beat) { this.beat = b; if (this.want != null) this.arrive(); this.onBeat(b); this.on('beat', b); }
    const h = Math.floor(pos * 2); if (h !== this.half) { this.half = h; if (rolls && !ear.on && ear.quiet > .7 && this.riding <= 0) this.echo(h); else this.echoed = null; }
    this.tilt = lean.map((v, i) => { const a = Math.abs(v) < .18 ? 0 : (v - Math.sign(v) * .18) / .82; return this.tilt[i] + (a - this.tilt[i]) * ease(dt, .1); }); if (Math.hypot(...this.tilt) > .5) this.say('tilt');
    if (shake > .55 && this.t - (this.shook ?? -9) > .35) { this.shook = this.t; if (this.begun) this.say('shake'); if (!this.dancing) for (const q of this.tin) if (q.state === 'go' && Math.hypot(q.x - this.x, q.z) < 13) { if (Math.random() < .4) this.knock(q, R(-1, 1), R(-1, 1), .9); else { q.state = 'hop'; q.vy = R(3, 6); } } this.on('shake', shake); }
    if (this.riding > 0) { this.pony = (this.pony ?? 0) - dt; if (this.pony < 0 && !this.dancing) { this.pony = .24; this.run(true); } } if (this.stampede > 0) { this.cow = (this.cow ?? 0) - dt; if (this.cow < 0) { this.cow = .22; this.run(false); } } if (this.slide > 0) { this.slide -= dt; this.ball = (this.ball ?? 0) - dt; if (this.ball < 0) { this.ball = .38; this.roll(); } }
    const m = this.beast; if (m) { if (!m.done && pos >= m.bite) { m.done = true; const n = this.blow(m.x, m.z, 3.1, 1.5); this.on('bite', m.x, m.z, n); } if (pos > m.to || pos < m.from - 1) this.beast = null; }
    this.people(dt, breath, rolls); this.things(dt, pos);
  }
  flock() { this.sheep.forEach((s, i) => Object.assign(s, { state: 'walk', x: this.x - 9 - i * 1.1 - R(0, .5), z: 2.1 + R(-.35, .35), face: 0 })); }

  people(dt, breath, playing) {
    const { x: X, tilt, dancing: won } = this, grid = new Map(), key = (x, z) => Math.floor(x / 1.1) * 4096 + Math.floor(z / 1.1), idle = !playing, swing = this.ear.speed;
    if (won) this.round = (this.round ?? 0) + dt * (playing ? .25 + .5 * swing : 0) * (Math.floor(this.beat / 16) % 2 ? -1 : 1);
    for (const list of [this.clan, this.tin]) for (const q of list) if (q.state === 'go') { const k = key(q.x, q.z); grid.has(k) ? grid.get(k).push(q) : grid.set(k, [q]); }
    const fall = q => {      // through the air, down, and still for a while. → landed for good
      const g = q.hang ? 1.2 : 15; q.t += dt; q.vy -= g * dt; if (q.hang) { q.vx *= Math.exp(-dt * 1.6); q.vz *= Math.exp(-dt * 1.6); q.vy *= Math.exp(-dt * .9); if (q.y - ground(q.x, q.z) < 2.2) q.vy += 3.4 * dt; q.spin *= Math.exp(-dt * .8); if (Math.abs(q.spin) < .7) q.spin = .7 * Math.sign(q.spin || 1); if (q.t > 9) q.hang = false; if (q.z > .3 && Math.abs(q.x - X) < 3.4) q.vx += (q.x < X ? -3 : 3) * dt; if (q.z > 1.5) q.vz -= 4 * dt; }
      q.vx += tilt[0] * 12 * dt; q.vz -= tilt[1] * 9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.roll += q.spin * dt; const h = ground(q.x, q.z);
      if (lie.dip > .5 && q.z < -7 && q.y < WATER && q.vy < 0) { this.on('splash', q.x, q.z); if (q.head == null) { q.vy = 7; q.vz = 6; q.y = WATER; return false; } q.state = 'gone'; return true; }      // tin sinks, wool skips out again
      if (q.y < h && q.vy < 0) { q.y = h; if (q.vy < -5 && q.state !== 'lie') { q.vy *= -.35; q.vx *= .6; q.vz *= .6; q.spin *= .5; this.on('clank', q.x, h, q.z, q.head != null); } else { q.vy = 0; return true; } } return false;
    };
    const walk = (q, tx, tz, v, turn = .12) => { const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz), s = d > .12 ? Math.min(v, d * 3) / d : 0; q.vx += (dx * s - q.vx) * ease(dt, .14); q.vz += (dz * s - q.vz) * ease(dt, .14); const go = Math.hypot(q.vx, q.vz); q.step += go * dt * 5.2; q.go = go; if (go > .35 && turn) q.want = Math.atan2(-q.vz, q.vx); };
    const settle = (q, slip) => {
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of grid.get(key(q.x + i * 1.1, q.z + j * 1.1)) ?? []) { if (o === q) continue; const dx = q.x - o.x, dz = q.z - o.z, d = dx * dx + dz * dz; if (d < .72 && d > 1e-6) { const l = Math.sqrt(d), push = (.85 - l) * 3.2 * dt / l; q.x += dx * push; q.z += dz * push; } }
      if (!won && q.z > 4.2) q.z += (4.2 - q.z) * ease(dt, .5);      // the near side stays thin: the camera stands there
      if (lie.dip > .3 && q.z < -6) q.z += (-6 - q.z) * ease(dt, .3);
      const dx = q.x - X, dz = q.z, d = Math.hypot(dx, dz * 1.1); if (d < 1.75 && d > 0) { q.x += dx / d * (1.75 - d) * ease(dt, .12); q.z += dz / d * (1.75 - d) * ease(dt, .12); }      // nobody ever touches him
      if (!won && q.z > .2 && q.z < 11 ) { const side = q.x - X + .3 - q.z * this.look, lane = 2.8 + .16 * q.z + (idle || breath > .1 ? .35 : 0) + (side < 0 ? .9 : 0); if (Math.abs(side) < lane) q.x += (side < 0 ? -1 : 1) * Math.min(4.5 * dt, lane - Math.abs(side)); }      // and nobody stands between him and us: he is small
      q.x += (q.vx + tilt[0] * slip) * dt; q.z += (q.vz - tilt[1] * slip) * dt; q.y = this.floor(q.x, q.z); const t = Math.atan2(Math.sin((q.want ?? 0) - q.face), Math.cos((q.want ?? 0) - q.face)); q.face += t * ease(dt, .13); q.arm = Math.max(0, q.arm - dt * 3.2);
    };
    const aside = q => { const dx = q.x - X; if (q.z > .1 && Math.abs(dx) < 2.9) q.x += (dx < 0 ? -1 : 1) * 2.6 * dt; };      // the fallen roll out of the way too
    const look = q => { q.want = Math.atan2(q.z, X - q.x); }, RINGED = [18, 30, 42, 56, 68], dance = q => { let ring = 0, k = q.slot; while (k >= RINGED[ring]) k -= RINGED[ring++]; const a = k / RINGED[ring] * TAU + this.round * (ring % 2 ? -1 : 1) * 2.4 / (1 + ring * .6), r = 3.3 + ring * 2.05; walk(q, X + Math.cos(a) * r, Math.sin(a) * r * .9, 5, 0); q.want = Math.atan2(Math.sin(a), -Math.cos(a)); q.dance = playing; };
    const lines = this.begun && !idle && (this.mild || this.clashing), ram = (q, x) => { if (!this.clashing) return; q.x += this.v * dt; if (Math.abs(q.x - X) < 9) q.x += (x - q.x) * ease(dt, this.surge > 0 ? .075 : .3); };      // legs alone are too slow for it
    for (const c of this.clan) {
      q: { if (c.state === 'fly' || c.state === 'lie') { if (c.state === 'fly') { if (fall(c)) { c.state = 'lie'; c.t = 0; } } else { c.t += dt; c.roll += ((Math.round((c.roll - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2) - c.roll) * ease(dt, .08); c.x += tilt[0] * 2 * dt; aside(c); c.y = ground(c.x, c.z); if (c.t > 2.2 + c.hue * 2.5 && !idle) { c.state = 'go'; c.roll = 0; } } break q; }
        c.dance = false; if (won && !idle) { dance(c, true); settle(c, 0); break q; } c.foe = null; let low = this.clashing ? 5 : this.charge > 0 ? 30 : 7; if (this.begun && !idle && !this.mild && !this.warded && (!this.clashing || this.gap < .45)) for (const q of this.tin) { if (q.state !== 'go') continue; const d = (q.x - c.x) ** 2 + (q.z - c.z) ** 2 + ((q.x - X) ** 2 + q.z ** 2) * .03; if (d < low) { low = d; c.foe = q; } }
        const rush = this.charge > 0 ? 5.2 : 2.4 + 1.6 * this.fury, limp = this.bag < .12 ? .4 : 1;
        if (idle) { c.vx *= Math.exp(-dt * 6); c.vz *= Math.exp(-dt * 6); c.go = 0; look(c); } else if (breath > .12 && !lines && !this.warded) { const a = c.a, r = 2.1 + c.r * .32; walk(c, X + Math.cos(a) * r, Math.sin(a) * r, 2.6); if (c.go < .5) c.want = Math.atan2(-(c.z), c.x - X); }
        else if (this.warded) { const round = c.x > X - 2 && c.z > -2; walk(c, round && c.z > -1.2 ? Math.max(c.x, X + 3.3) : X - 3.9 - Math.abs(Math.cos(c.a)) * c.r * .8, round || c.x > X - 1.5 ? -2.8 : .9 + Math.sin(c.a) * c.r * .34, c.x > X - 2 ? 6.5 : 4, 0); c.want = c.go > 2.4 ? c.want : .25; if (Math.random() < dt * .5 * this.order.open) c.arm = 1; }      // they wait with the horses
        else if (lines) { const [x, z] = this.spot(c, -1); ram(c, x); walk(c, x, z, (this.surge > 0 ? 12 : this.dare?.q === c ? 5 : c.x > X ? 6 : 3.6 + this.v) * limp, 0); c.want = c.go > 3.8 && c.vx < -2 && !this.clashing ? Math.PI : .12 * Math.sin(this.t + c.i); }      // a long note: they stand close round him, facing outwards
        else if (c.foe && Math.hypot(c.x - X, c.z) < 13) { const q = c.foe, dx = c.x - q.x, dz = c.z - q.z, d = Math.hypot(dx, dz) || 1; walk(c, q.x + dx / d * .95, q.z + dz / d * .95, rush * limp, 0); c.want = Math.atan2(dz, -dx); }
        else walk(c, X - .6 + Math.cos(c.a) * c.r + (this.charge > 0 ? 6 : 0), Math.sin(c.a) * c.r * .85, (Math.hypot(c.x - X, c.z) > 11 ? 6 : 3.2 + this.v) * limp); settle(c, 1.2); if (c.x < X - 26) { c.x = X - 17; c.z = R(-9, 7); } }
    }
    const top = won ? TIN : Math.round(TIN * (.55 + .45 * this.fury)); let up = 0;
    for (const q of this.tin) {
      if (q.state === 'fly') { if (fall(q)) { if (q.state === 'gone') { q.state = 'off'; continue; } q.state = 'lie'; q.t = 0; q.long = R(1.4, 3.4); } continue; }
      if (q.state === 'lie') { q.t += dt; q.x += tilt[0] * 5 * dt; q.z -= tilt[1] * 4 * dt; aside(q); q.y = ground(q.x, q.z); q.roll += ((Math.round((q.roll - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2) - q.roll) * ease(dt, .06); if (q.t > q.long && !idle) { if (won || Math.random() < .3) { q.state = 'go'; q.roll = 0; } else q.state = 'off'; } continue; }
      if (q.state === 'off') { q.y = -99; if (won) { this.enter(q); q.slot ??= q.i; } else if (this.begun && !idle && this.tin.length - up > 0 && q.i < Math.max(top, this.warded ? 110 : 0) && Math.random() < dt * (this.warded ? 5 : 1.6)) { this.enter(q); if (this.warded) { const [x, z] = this.wall(0, 9); q.x = x + R(-3, 5); q.z = this.place === 1 ? R(-5.5, 3) : z + R(-3, 4); } } continue; } up++;
      if (q.falls) { if (this.t > q.falls) { q.falls = 0; if (q.state === 'go' || q.state === 'hop') { const s = Math.sign((q.x - this.x - 5.2)) || 1; q.state = 'go'; this.knock(q, .5 + s * .5, -.6 + R(-.4, .6), 1 + .5 * (this.order?.power ?? .5)); continue; } } }
      if (q.state === 'hop') { q.vy -= 15 * dt; q.y += q.vy * dt; const h = ground(q.x, q.z); if (q.y <= h) { q.y = h; q.state = 'go'; q.vy = 0; } continue; }
      q.dance = false; if (won && !idle) { dance(q); settle(q, 0); continue; } if ( Math.hypot(...tilt) > .62 && Math.random() < dt * 2.2) { this.knock(q, tilt[0], -tilt[1], .6); continue; }
      if (idle || !this.begun) { q.vx *= Math.exp(-dt * 6); q.vz *= Math.exp(-dt * 6); q.go = 0; look(q); if (!this.begun && q.x - X > 13) walk(q, X + 11 + q.r * .5, q.z, 1.1); }
      else if (this.order) { q.shy = false; const o = this.order, col = q.i % 15 - 7, side = col === 0 ? (Math.floor(q.i / 15) % 2 ? 1 : -1) : Math.sign(col), row = Math.floor(q.i / 15), [x, z] = this.wall(col * .84 + side * 3 * o.open, row * .82 + .7 * o.open); walk(q, x, z, Math.hypot(x - q.x, z - q.z) > 3 ? 8.5 : 4, 0); q.want = o.shutting && !o.sent ? Math.PI + .5 : q.go > 3.4 && !o.open ? Math.atan2(-q.vz, q.vx) : -2.45 + .16 * Math.sin(this.t * 1.4 + q.i); }      // the wall, and the door in it
      else if (this.sour) { const dx = q.x - X, d = Math.hypot(dx, q.z) || 1; q.shy = true; walk(q, q.x + dx / d * 6, q.z + q.z / d * 6, 4.6); if (d > 17) q.vx = q.vz = 0; }
      else if (lines) { q.shy = false; const [x, z] = this.spot(q, 1); ram(q, x); walk(q, x, z, this.surge > 0 ? 12 : this.dare?.q === q ? 5 : q.x < X ? 6 : 3.4 + Math.abs(this.v), 0); q.want = Math.PI + .12 * Math.sin(this.t + q.i); }
      else { q.shy = false; const a = q.a + this.t * .05 * (q.i % 2 ? 1 : -1), r = q.r * (1 - .72 * breath) + 2.1 * breath, fx = X + Math.cos(a) * r + (1 - breath) * 1.6, fz = Math.sin(a) * r * .9; walk(q, fx, fz, (1.7 + 1.5 * this.fury + (Math.hypot(q.x - X, q.z) > 12 ? 1.8 : 0)) * (1 - .45 * breath)); if (Math.hypot(q.x - X, q.z) < 7) look(q); }
      settle(q, 6.5); if (q.x < X - 19 || Math.abs(q.z) > 24) this.enter(q);
    }
    // the fallen of other years: only while the uilleann pipes play
    const many = this.kind === 1 && !won && this.begun ? 1 : 0; for (const g of this.ghosts) { g.up += ((many && !idle ? 1 : 0) - g.up) * ease(dt, 1.2 + g.hue); if (g.up < .02) { g.state = 'off'; g.y = -99; if (many && !idle) { g.state = 'go'; g.up = .03; g.x = X + Math.cos(g.a) * g.r; g.z = Math.sin(g.a) * g.r; } continue; } g.foe = null; let low = 40; for (const q of this.tin) { if (q.state !== 'go') continue; const d = (q.x - g.x) ** 2 + (q.z - g.z) ** 2; if (d < low) { low = d; g.foe = q; } } if (g.foe && !idle) { const q = g.foe, dx = g.x - q.x, dz = g.z - q.z, d = Math.hypot(dx, dz) || 1; walk(g, q.x + dx / d * .9, q.z + dz / d * .9, 2.8, 0); g.want = Math.atan2(dz, -dx); } else walk(g, X + Math.cos(g.a) * g.r, Math.sin(g.a) * g.r, 2.4); settle(g, 0); g.y += -.9 + g.up * 1.25 + .12 * Math.sin(this.t * 1.7 + g.a); }
    for (const h of this.herd) { if (h.state === 'wait' || h.state === 'charge' || h.state === 'leave') { this.riders(h, dt); continue; } if (h.state !== 'run') continue; h.t += dt; h.x += h.v * dt; h.z += tilt[1] * -1.5 * dt; if (Math.abs(h.z) < 2.3) h.z = 2.3 * Math.sign(h.z || 1); h.y = ground(h.x, h.z); if (!won && !this.warded) for (const q of this.tin) if (q.state === 'go' && Math.abs(q.x - h.x) < 1.2 && Math.abs(q.z - h.z) < 1) this.knock(q, Math.sign(h.v), (q.z - h.z) * 1.4, 1.35); for (const c of this.clan) if (c.state === 'go' && Math.abs(c.x - h.x - .8) < 1.4 && Math.abs(c.z - h.z) < 1.1) c.z += Math.sign(c.z - h.z || 1) * 5 * dt; if (h.x > X + 24 || h.x < X - 24) { h.state = 'off'; h.y = -99; } }
    for (const s of this.sheep) { if (s.state !== 'walk') continue; s.x += (idle ? 1.15 : 5.5) * dt; s.step += (idle ? 7 : 20) * dt; s.y = ground(s.x, s.z); if (s.x > X + 15) { s.state = 'off'; s.y = -99; } }
  }
  things(dt, pos) {
    const drop = (b, bounce) => { b.t += dt; b.vy -= 15 * dt; b.vx += this.tilt[0] * 9 * dt; b.vz -= this.tilt[1] * 7 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.roll += b.spin * dt; const h = ground(b.x, b.z) + .08; if (b.y < h) { b.y = h; if (b.vy < -2) b.vy *= -bounce; else b.vy = 0; b.vx *= .72; b.vz *= .72; b.spin *= .6; } };
    for (const b of this.bits) if (b.state === 'fly') { drop(b, .42); if (b.t > b.long) { b.state = 'off'; b.y = -99; } }
    for (const m of this.mugs) if (m.state === 'fly') { m.t += dt; m.vy -= 14 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; m.roll += m.spin * dt; if (m.y < ground(m.x, m.z)) { m.state = 'off'; this.blow(m.x, m.z, .8, .8); m.y = -99; } }
    for (const k of this.rocks) if (k.state === 'fly') { const u = clamp((pos - k.from) / (k.to - k.from)), h = ground(k.tx, k.tz); k.x = k.ax + (k.tx - k.ax) * u; k.z = k.az + (k.tz - k.az) * u; k.y = h + .3 + 4 * (1 - u) + 26 * u * (1 - u); k.roll += dt * 7; if (u >= 1 || pos < k.from - 1) { k.state = 'off'; if (!this.dancing) this.blow(k.tx, k.tz, 2, 1.25, true); this.on('rock', k.tx, k.tz, k.close); k.y = -99; } }
    for (const s of this.shafts) if (s.state === 'fly') { s.t += dt; const u = clamp(s.t / s.long); s.x = s.ax + (s.tx - s.ax) * u; s.z = s.az + (s.tz - s.az) * u; const h = ground(s.tx, s.tz); s.y = h + 3 * (1 - u) + 18 * u * (1 - u); s.dy = -3 + 18 * (1 - 2 * u); if (u >= 1) { s.state = 'in'; s.t = 0; s.y = h; } } else if (s.state === 'in') { s.t += dt; if (s.t > 7) { s.state = 'off'; s.y = -99; } }
    for (const b of this.blocks) if (b.state === 'fly') { drop(b, .3); if (b.z > 0 && Math.abs(b.x - this.x) < 3) b.vz -= 20 * dt; if (b.t > 7) { b.state = 'off'; b.y = -99; } }
  }
}
