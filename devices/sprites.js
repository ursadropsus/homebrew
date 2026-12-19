// DB-4 pixel art: nameplate icons for each device and a little sprite per lead sound.
// Rows are padded to equal width, so they can be drawn without counting characters.

export const PAL = {
  k: '#1a1a22', w: '#ffffff', l: '#c9c9c3', p: '#ffb3cf', r: '#ff4f7b', y: '#ffd23f', o: '#ff8a3d',
  b: '#5b8cff', n: '#2b2f5e', c: '#6fe3ff', g: '#3fd28b', m: '#c48cff', t: '#b07a4a',
};

const pad = rows => { const n = Math.max(...rows.map(r => r.length)); return rows.map(r => r.padEnd(n, '.')); };
const sprites = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, pad(v)]));

export const ICONS = sprites({
  robot: ['....r....', '....k....', '.kkkkkkk.', '.kwwwwwk.', '.kwkwkwk.', '.kpwwwpk.', '.kwkkkwk.', '.kwwwwwk.', '.kkkkkkk.'],
  cloud: ['..kkk....', '.kwwwkkk.', 'kwwwwwwwk', 'kwkwwwkwk', 'kwwwkwwwk', 'kpwwwwwpk', '.kkkkkkk.'],
  star: ['....y....', '...yyy...', 'yyyyyyyyy', '.yykyky..', '..yyyyy..', '.yyy.yyy.', '.yy...yy.'],
  bow: ['.rr...rr.', 'rrrr.rrrr', 'rrrrprrrr', 'rrrr.rrrr', '.rr...rr.'],
  speaker: ['...kk....', '..kwk..g.', 'kkwwk...g', 'kwwwk.g.g', 'kkwwk...g', '..kwk..g.', '...kk....'],
  sprout: ['.gg...gg.', 'gggg.gggg', '.ggg.ggg.', '....g....', '....g....', '.ooooooo.', '..okoko..', '..ooooo..'],
  note: ['...bbbbb', '...bbbbb', '...b...b', '...b...b', '.bbb.bbb', 'bbbbbbbb', '.bb..bb.'],
  bolt: ['...yyyy', '..yyyy.', '.yyyy..', 'yyyyyyy', '...yyy.', '..yyy..', '.yy....', 'y......'],
  wave: ['.........', '.bb...bb.', 'b..b.b..b', '....b....', '.........'],
  drum: ['.r.....r.', '..r...r..', '.kkkkkkk.', 'kwwwwwwwk', 'kkkkkkkkk', 'krrrrrrrk', 'krryryrrk', '.kkkkkkk.'],
  steps: ['b........', 'b..bb....', '...bb..bb', '.......bb', 'kkkkkkkkk', '.b..b..b.'],
  echo: ['cc.......', 'cc.cc....', 'cc.cc.n..', 'cc.cc.n.n', 'cc.cc.n.n', 'cc.cc.n..', 'cc.cc....', 'cc.......'],
  flame: ['....r....', '...rr....', '..rror...', '.rroorr..', '.royyor..', '.royyor..', '..rooor..', '...rrr...'],
  sliders: ['.k..k..k.', '.k..k.ggg', 'rrr.k..k.', '.k..k..k.', '.k.yyy.k.', '.k..k..k.', '.k..k..k.'],
  press: ['kkkkkkkkk', '...kk....', '..kkkk...', '...kk....', 'yyyyyyyyy', '...kk....', '..kkkk...', 'kkkkkkkkk'],
  chord: ['kkkkkkkkk', 'kwkwkwkwk', 'kwkwkwkwk', 'kwwwwwwwk', 'kywrwbwwk', 'kywrwbwwk', 'kkkkkkkkk'],
  snow: ['....b....', '.b..b..b.', '..b.b.b..', '...bbb...', 'bbbbwbbbb', '...bbb...', '..b.b.b..', '.b..b..b.', '....b....'],
  again: ['rr.......', 'rr.oo....', 'rr.oo.yy.', 'rr.oo.yy.', 'rr.oo.yy.', 'rr.oo.yy.', 'rr.oo....', 'rr.......'],
  cross: ['b.......r', 'bb.....rr', '.bb...rr.', '..bb.rr..', '...kkk...', '..rr.bb..', '.rr...bb.', 'rr.....bb'],
  updown: ['..o......', '.ooo.....', 'ooooo....', '..o...b..', '..o...b..', '....bbbbb', '.....bbb.', '......b..'],
  ear: ['..kkkk...', '.k....k..', '.k.kk.k.g', '....k.k.g', '...kk.k.g', '...k.k...', '...k.....', '...kk....'],
  envelope: ['...y.....', '..yyy....', '..y.yy...', '.yy..yyyy', '.y......y', 'yy......y', 'y.......y', 'y.......y'],
  arp: ['......bb.', '......bb.', '...bb....', '...bb...b', 'bb......b', 'bb...bb..', '.....bb..', '.........'],
  video: ['.b.....b.', '..b...b..', 'kkkkkkkkk', 'kcccccckk', 'kccwcccyk', 'kccwwcckk', 'kccwcccrk', 'kcccccckk', 'kkkkkkkkk'],
  sampler: ['.kkkkkkk.', 'kwwwwwwwk', 'kwrwrwrwk', 'krrrrrrrk', 'kwrwrwrwk', 'kwwwwwwwk', 'kkykykykk', '.kkkkkkk.'],
  sparkle: ['....w....', '....w....', '..w.w.w..', '...www...', 'wwwwwwwww', '...www...', '..w.w.w..', '....w....'],
});

export const LEAD_SPRITES = sprites({
  classic: ['.....r......', '.....k......', '..kkkkkkkk..', '..kwwwwwwk..', '..kwkwwkwk..', '..kpwwwwpk..', '..kwwkkwwk..', '..kwwwwwwk..', '..kkkkkkkk..', '...kk..kk...'],
  theremin: ['........k...', '........k.c.', '........k..c', '........k.c.', '........k...', '..kkkkkkkk..', '.kooooooook.', '.kowowowook.', '.kooooooook.', '..kk....kk..'],
  flute: ['........c...', '.......cc..c', '........c.cc', '...........c', '', 'kkkkkkkkkkkk', 'kyykykykyyyk', 'kkkkkkkkkkkk'],
  strings: ['.....k......', '.....k......', '....oko.....', '...ookoo....', '....oko.....', '...ookoo....', '..oookooo...', '..oookooo...', '...ookoo....', '....ooo.....'],
  vox: ['...kkkkkk...', '..kppppppk..', '.kppkppkppk.', '.kppppppppk.', '.krpppppprk.', '.kpppkkpppk.', '.kpppkkpppk.', '..kppppppk..', '...kkkkkk...'],
  synth: ['kkkkkkkkkkkk', 'kmmmmmmmmmmk', 'kmcmymmgmmmk', 'kkkkkkkkkkkk', 'kwkwkwwkwkwk', 'kwkwkwwkwkwk', 'kwwwwwwwwwwk', 'kwkwkwkwkwkk', 'kkkkkkkkkkkk'],
  glass: ['y.........y.', '..cccccccc..', '..cwcccccc..', '..cccccccc..', '...cccccc...', '....cccc....', '.....cc.....', '.....cc.....', '...cccccc...'],
  kalimba: ['....l...l...', '..l.l.l.l.l.', '..l.l.l.l.l.', 'kkkkkkkkkkkk', 'kttttttttttk', 'kttttkkttttk', 'kttttkkttttk', 'kttttttttttk', 'kkkkkkkkkkkk'],
  whale: ['........c.c.', '.........c..', '...bbbbb.c..', '..bbbbbbbb.b', '.bbkbbbbbbbb', '.bbbbbbbbbb.', '.bpwwwwwwbb.', '..bwwwwwbb..', '...bbbbbb...'],
  rubber: ['............', '...yyyyyy...', '..yyyyyyyyk.', '.yykyyyykyk.', '.yykyyyykyk.', '.ypyyyyyypk.', '.yyykkkkyyk.', '..yyyyyyyk..', '...ooooook..', '.oooooooooo.'],
  toy: ['rrrrrrrrrrrr', 'rwwwwwwwwwwr', 'rrrrrrrrrrrr', 'kwkwkwwkwkwk', 'kwkwkwwkwkwk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk', '.rr......rr.', '.rr......rr.'],
});

// voice-card creatures. B = body (the voice's colour), e = eye, q = mouth, p = blush
export const CREATURES = sprites({
  cat: ['.k......k.', 'kBk....kBk', 'kBBkkkkBBk', 'kBBBBBBBBk', 'kBeBBBBeBk', 'kpBBqqBBpk', 'kBBBBBBBBk', '.kBBBBBBk.', '..kk..kk..'],
  bunny: ['..kk..kk..', '.kBk..kBk.', '.kBk..kBk.', '.kBBkkBBk.', 'kBBBBBBBBk', 'kBeBBBBeBk', 'kpBBqqBBpk', '.kBBBBBBk.', '..kkkkkk..'],
  alien: ['....w.....', '....k.....', '..kkkkkk..', '.kBBBBBBk.', 'kBBeBBeBBk', 'kBpBqqBpBk', 'kBBBBBBBBk', 'kBkkBBkkBk'],
  star: ['....kk....', '...kBBk...', 'kkkBBBBkkk', 'kBBeBBeBBk', '.kBBqqBBk.', '..kpBBpk..', '.kBBkkBBk.', 'kBk....kBk', 'kk......kk'],
});
