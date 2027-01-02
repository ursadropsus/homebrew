// The manual's first page, and the sections behind it: EXPLORE BY MODULE, EXPLORE BY IDEA, TIPS AND TRICKS and the piper's page (docs in CLAUDE.md, "THE HOME PAGE"). Only html: main.js shows it and hears the clicks.
//   the first page has a few pictures to click and no lists. A list belongs in its section, which has a whole spread
//   [data-basics] starts the basics · [data-part] a section · [data-page] a module's page · [data-lesson] an exploration · [data-topic] a tip
import { FACES, GROUPS } from '../../devices/faces.js';
import { PAGES } from './pages.js';
import { LESSONS } from './lessons.js';
import { BASICS, BUTTONS, TOPICS, ROW } from './basics.js';

const body = (type, f) => new URL(`../../devices/bodies/${type}/${f}.webp`, import.meta.url).href;
const icon = type => `<img src="${body(type, 'icon')}" alt="">`;
const place = id => `<img src="${new URL(`../../scenes/${id}/card.webp`, import.meta.url).href}" alt="">`;
const ink = d => `<svg class="ink" viewBox="0 0 74 74" aria-hidden="true">${d}</svg>`;
// several close-ups with a cable running through them
const joined = (types, w = 100) => { const n = types.length, h = 74, x = i => (i + .5) * w / n; return `<span class="joined">${types.map(icon).join('')}<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${types.slice(1).map((_, i) => { const d = `M${x(i)} 60C${x(i) + 6} 82 ${x(i + 1) - 6} 82 ${x(i + 1)} 60`; return `<path class="shade" d="${d}"/><path d="${d}"/>`; }).join('')}</svg></span>`; };

// what each exploration and each tip looks like: a new one needs a line here
const IDEAS = { beat: ['drums', 'seq'], play: ['poly', 'arp'], move: ['lfo', 'puff'], sample: ['sampler', 'sprout'], fx: ['pitch', 'drive'], patch: ['delay', 'freeze'], mix: ['eq', 'comp'] };
const TIPS = {
  keys: ink('<rect x="17" y="13" width="40" height="42" rx="7"/><path d="M17 50v5q0 7 7 7h26q7 0 7-7v-5"/><path d="M30 44L37 24L44 44M32.500 37h9"/>'),
  save: ink('<path d="M15 15h36l8 8v36H15z"/><path d="M25 15v14h22V15M41 18v8M23 59V39h28v20M29 46h16M29 52h16"/>'),
  rec: ink('<rect x="10" y="18" width="54" height="34" rx="6"/><path d="M10 46v6q0 6 6 6h42q6 0 6-6v-6"/><circle class="red" cx="37" cy="34" r="9"/>'),
  mic: icon('tape'), midi: icon('midikeys'), modes: icon('slime'), places: place('campfire'),
  paint: ink('<path class="wash a" d="M12 24Q30 12 60 22"/><path class="wash b" d="M14 42Q34 32 58 40"/><path class="wash c" d="M12 59Q28 50 46 58"/><path d="M64 12L45 45M45 45q-8 2-9 14q10-3 13-11z" fill="#fffdf4"/>'),
};
const KEYS = {
  start: ink('<rect x="9" y="20" width="56" height="30" rx="5"/><path d="M9 45v6q0 5 5 5h46q5 0 5-5v-6"/><path class="red" d="M31 27L46 35L31 43Z"/>'),
  rhythm: ink('<path d="M27 12h20l9 48H18z"/><path d="M21 46h32M37 46L53 16"/><circle class="red" cx="48" cy="25" r="5"/>'),
  demos: ink('<circle cx="37" cy="37" r="25"/><path class="red" d="M30 25L50 37L30 49Z"/>'),
  clear: ink('<rect x="10" y="38" width="54" height="22" rx="4"/><path d="M12 36L20 14H62L64 36M24 15L20 35M37 15L35 35M50 15L50 35"/><path class="red" d="M20 45h34v8H20z"/>'),
  book: ink('<path d="M37 20Q24 11 9 16V56Q24 51 37 60Q50 51 65 56V16Q50 11 37 20V60"/><path d="M16 26q8-2 14 2M16 35q8-2 14 2M44 28q6-4 14-2M44 37q6-4 14-2"/>'),
  counts: ink('<path d="M22 20h30v6q6 4 6 12v18q0 5-5 5H21q-5 0-5-5V38q0-8 6-12z"/><path d="M20 13h34v7H20z"/><path class="red" d="M37 33l3 7 7.500 .5-6 5 2 7.500-6.500-4-6.500 4 2-7.500-6-5 7.500-.5z"/>'),
  corner: ink('<path d="M8 52Q22 30 34 44Q46 20 66 52M8 60H66"/><circle class="red" cx="24" cy="20" r="7"/>'),
  list: icon('drums'),
  masterdesk: ink('<circle cx="37" cy="37" r="15"/><path d="M37 8v7M37 59v7M8 37h7M59 37h7M16.5 16.5l5 5M52.5 52.5l5 5M57.5 16.5l-5 5M21.5 52.5l-5 5"/><path class="red" d="M29 40h16v4H29zM29 32h11v4H29z"/>'),
  mixdesk: ink('<rect x="8" y="12" width="58" height="50" rx="5"/><path d="M20 20V54M37 20V54M54 20V54"/><path class="red" d="M14 40h12v8H14zM31 26h12v8H31zM48 33h12v8H48z"/>'),
};

const card = (attr, art, title, words, more = '') => `<button class="card ${more}" ${attr}><span class="art">${art}</span><span class="cap"><b>${title}</b><small>${words}</small></span></button>`;
const row = (attr, art, title, words, got) => `<li><button class="entry${got ? ' got' : ''}" ${attr}><span class="art">${art}</span><span><b>${title}</b><small>${words}</small></span></button></li>`;
const rows = list => `<ul class="rows">${list.join('')}</ul>`;

export function homePage({ got = {}, at }) {
  const n = BASICS.steps.length;
  return {
    left: `<div class="contents home"><b>The manual</b>
      ${card(at || got.basics ? 'data-basics' : 'data-part="hello"', ROW, BASICS.title, at ? `go on with step ${at + 1} of ${n}` : got.basics ? 'done · read it again whenever you like' : `new here? ${n} short steps, on a small rack of their own`, got.basics && !at ? 'got' : 'first')}
      ${card('data-part="buttons"', `<span class="loose">${KEYS.start}${KEYS.clear}${KEYS.demos}</span>`, 'What the buttons do', 'start, tempo, demos, an empty rack', 'slim')}
      ${card('data-part="tips"', `<span class="loose">${place('campfire')}<kbd>A</kbd>${icon('midikeys')}</span>`, 'Tips and tricks', 'saving, recording, a microphone, paint', 'slim')}</div>`,
    right: `<b>Explore</b>
      ${card('data-part="modules"', `<span class="wall">${Object.keys(PAGES).slice(0, 5).map(icon).join('')}</span>`, 'By module', 'pick a machine, find out what it does and hear it')}
      ${card('data-part="ideas"', joined(['drums', 'poly', 'lfo'], 150), 'By idea', 'pick something to do: make a beat, sample yourself, bend a sound')}
      <button class="weemargin" data-part="piper" title="the Wee Piper: who is he?" aria-label="The Wee Piper"></button>`,
  };
}

// the DRONE's screen on the hello page: a cat in pixels that blinks
const CAT = (() => { const px = (rows, cls) => rows.flatMap((r, y) => [...r].map((c, x) => (c === '#' ? `<rect class="${cls}" x="${x}" y="${y}" width=".86" height=".86"/>` : ''))).join('');
  return `<svg class="cat" viewBox="-7 -1.500 25 11" aria-hidden="true">${px(['#.........#', '##.......##', '###########', '###########', '##.##.##.##', '##.##.##.##', '###########', '.####.####.'], 'fur')}${px(['', '', '', '', '..#.....#..', ''], 'lidded')}</svg>`; })();
const more = (title, html) => `<details class="more"><summary>${title}</summary><div>${html}</div></details>`;
const intro = (title, words, rest) => `<div class="contents part"><b>${title}</b>${words.map(w => `<p>${w}</p>`).join('')}${rest}</div>`;
// modules that share a page (the TINY boxes) share a tile: all of them in one picture
const face = t => (PAGES[t].all ? `<span class="together">${PAGES[t].all.map(icon).join('')}</span><span>${PAGES[t].name}</span>` : `${icon(t)}<span>${FACES[t].model}</span>`);
// groups of one or two modules stand side by side as long as they fit into a row of three
const tiles = groups => `<div class="kinds">${groups.map(([name, types]) => `<section style="--n:${Math.min(3, types.length)}"><div class="chapter">${name}</div><div class="lookup">${types.map(t => `<button data-page="${t}" title="${PAGES[t].all ? PAGES[t].all.map(m => FACES[m].model).join(', ') : FACES[t].blurb}">${face(t)}</button>`).join('')}</div></section>`).join('')}</div>`;

// SECTIONS: name (in the running heads and on the buttons that lead back) and page() → { left, right }
export const SECTIONS = {
  // the very first page, before the basics: what is this? The DRONE that says hello is the first thing one hears
  hello: { name: 'Hello', n: 1, aside: true, page: () => ({
    left: `<div class="hello" role="img" aria-label="a small red machine with a cat's face, humming"><span class="who"><img src="${body('blip', 'sketch')}" alt="">${CAT}</span><span class="hum">hmmmmmm</span></div>`,
    right: `<b>Hello!</b>
      <p>This is Homebrew. It's a table full of strange little music machines, and they're here for you to play with.</p>
      <p>You put them in a rack, join them with cables, and turn the dials to see what happens. Some of them you may know, like a piano or a drum machine. In others, ants write the tune, or a slime sits in a jar and eats what you play.</p>
      <p>You don't need to know anything about music, and you can't break anything. There's no right way to do this. If you like how it sounds, it's right.</p>
      <p>Put on headphones if you have some. Then turn the page, and we'll make a first sound.</p>
      <div class="foot stay"><button class="tear" data-home>look around by myself</button><button class="tear ready" data-basics>turn the page ›</button></div>` }) },
  buttons: { name: 'What the buttons do', n: 14, page() {
    const all = BUTTONS.map(t => row(`data-topic="${t.id}"`, KEYS[t.id], t.title, t.blurb));
    return { left: intro('What the buttons do', ['Round the rack there are keys and dials that belong to no module. Here is what they\'re for, a page each.'], rows(all.slice(0, 4))),
      right: rows(all.slice(4)) + '<p class="soon">REC, SAVE / LOAD and the key that changes the mode are under <button class="inline" data-part="tips">tips and tricks</button>.</p>' };
  } },
  modules: { name: 'By module', n: 59, page() {
    const groups = GROUPS.map(([name, types]) => [name, types.filter(t => PAGES[t])]).filter(g => g[1].length), all = Object.keys(PAGES).reduce((n, t) => n + (PAGES[t].all?.length ?? 1), 0), over = [];
    // with few of them the left page has room for drawings; with many, the first groups go there
    if (all > 12) for (let k = 0; groups.length > 1 && k + groups[0][1].length <= all * .4;) { k += groups[0][1].length; over.push(groups.shift()); }
    return { left: intro('Explore by module', ['Each module in here has two pages. The first says what it is, what it does to a sound and why you might want it.', 'The second has a few things to try, on a small rack that\'s set up for it. You press one, and listen to what changes. Your own rack waits meanwhile, and comes back just as you left it.'],
      over.length ? tiles(over) : `<div class="inks">${['nebula', 'puff', 'tsalal'].map(t => `<img src="${body(t, 'sketch')}" alt="">`).join('')}</div>`), right: tiles(groups) + `<p class="soon">${all} modules so far. The others are still being written.</p>` };
  } },
  ideas: { name: 'By idea', n: 19, page({ got = {} }) {
    const all = LESSONS.map(l => row(`data-lesson="${l.id}"`, joined(IDEAS[l.id]), l.title, l.blurb, got[l.id]));
    return { left: intro('Explore by idea', ['Here you start with something you\'d like to do, and meet the modules that do it.', 'Each one is a few small steps on your own rack. The book says what to add and what to turn as you go. Take them in any order, and stop whenever you like.'], rows(all.slice(0, 3))), right: rows(all.slice(3)) };
  } },
  tips: { name: 'Tips and tricks', n: 29, page() {
    const all = TOPICS.map(t => row(`data-topic="${t.id}"`, TIPS[t.id], t.title, t.blurb));
    return { left: intro('Tips and tricks', ['Things that are good to know, whatever you play. A page each, in any order.'], rows(all.slice(0, 4))), right: rows(all.slice(4)) };
  } },
  // he has a game of his own (piper/): said here first, and only the button leads there, into another tab (main.js stops the rack)
  piper: { name: 'The Wee Piper', n: 28, page: () => ({
    left: '<div class="wee large" role="img" aria-label="a very small piper, asleep on his feet"></div>',
    right: `<b>The Wee Piper</b>
      <p>He's a very small bagpiper, and he has a small game of his own. Everything in it is made of clay and moves like a stop-motion film.</p>
      <p>It begins on a castle wall, in the snow, and he's asleep. You wake him, move his pipes, and whatever you play becomes the story. There's nothing to win or lose, and you can't play a wrong note.</p>
      <a class="hear" href="../../piper/" target="_blank" rel="noopener">▶ play his game</a>
      <p class="soon">It opens in a tab of its own. Your rack stops and waits for you here, just as it is.</p>
      ${more('How to play him', '<p>He has two pipes, one for each hand. A game controller is best: each stick moves one pipe.</p><p>Without one, use <b>W A S D</b> for one pipe and the <b>arrow keys</b> for the other, or take hold of a pipe with the mouse.</p>')}
      ${more('What he has to do with the studio', '<p>His pipes are the BAGPIPES from the module list, so you can have them on your own rack as well.</p><p>Under DEMOS at the top you can also try The Wee Piper without leaving the studio. That is the battle, the part of his game that comes after the wall.</p>')}` }) },
};
