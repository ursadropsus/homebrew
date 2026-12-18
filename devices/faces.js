// Device faces: the front panel of each device type, for any instance in a rack.
// FACES[type] = {
//   family, label, size: [cols, rows] in rack cells (dimension is part of the character:
//   each family has its own form factor), model, icon, jp, deco, theme(n),
//   html(q)   panel markup; q(local) → the instance's full param id
//   mount(el, inst, host)  wire screens and controls. inst: { p, n, dev (live device or null),
//     on() (host running and the device built), meter() (its channel's analyser), unsubs }
//     mount may set inst.level (0..1 getter) for the sound-reactive glow
// }
import { fmt } from '../kit/params.js';
import { FX } from './fx.js';
import { LIBRARY } from './textures.js';
import { LEADS } from './leads.js';
import { trackLevel, filterPainter, tailPainter, fxPainter, layerPainter, leadPainter,
         creaturePainter, ladderPainter, delayPainter, drivePainter, eqPainter, reductionPainter, VOICE_LOOK, clamp, hash, ledColor } from './painters.js';
import { keyOf, SCALES } from './melody.js';
import { TRACKS, TRACK_LABELS, STEPS, randomBeat } from './drums.js';
import { SEQ_STEPS, SEQ_ROWS, REST, randomTune } from './sequencer.js';
import { DIVISIONS, DRIVES } from './effects.js';

const k = (q, id, size = '', color = '') => `<hb-knob param="${q(id)}"${size ? ` size="${size}"` : ''}${color ? ` color="${color}"` : ''}></hb-knob>`;
const key = (q, id, label = 'on') => `<button class="key" data-toggle="${q(id)}"><span class="led"></span>${label}</button>`;
const BLIP_COLORS = ['orange', 'blue', 'green', 'yellow'];

export const FACES = {
  blip: {
    family: 'voice', label: 'voice', size: [6, 16], model: 'DRONE', icon: 'robot', jp: 'ドローン', deco: 'vent',
    theme: n => `blip${((n - 1) % 4) + 1}`,
    blurb: 'a steady, layered tone',
    html: (q, n) => `
      <hb-screen class="creature" px="2" led="round" data-tip="voice|sings along with its voice · asleep when off"></hb-screen>
      <div class="head">${key(q, 'on')}</div>
      <div class="row"><hb-screen class="ladder" px="2"></hb-screen>${k(q, 'pitch', 'l', BLIP_COLORS[(n - 1) % 4])}</div>
      <div class="row">${k(q, 'level', 's')}${k(q, 'wave', 's', 'dark')}</div>
      <div class="row trio">${k(q, 'spread', 's')}${k(q, 'drift', 's')}${k(q, 'width', 's')}</div>`,
    mount(el, inst) {
      const look = VOICE_LOOK[(inst.n - 1) % 4], level = inst.level = trackLevel(() => inst.on() ? inst.dev?.meter : null);
      el.querySelector('.creature').paint = creaturePainter(inst.p, look, level);
      el.querySelector('.ladder').paint = ladderPainter(look[1], level);
    },
  },

  air: {
    family: 'instrument', label: 'air', size: [5, 7], model: 'NOISE', icon: 'cloud', jp: 'ノイズ', deco: 'grille',
    theme: () => 'wobble',
    blurb: 'soft noise, like wind',
    html: q => `<hb-screen class="wind" px="2" led="crt"></hb-screen><div class="row">${k(q, 'air', '', 'blue')}</div>`,
    mount(el, inst) {
      inst.level = trackLevel(() => inst.on() ? inst.meter() : null);
      el.querySelector('.wind').paint = (cx, w, h, u, now) => {
        const a = inst.p.air.value, t = now / 1000;
        for (let i = 0; i < 6 + a * 30; i++) {
          const y = hash(i) * h, x = ((hash(i, 2) * w + t * (4 + hash(i, 3) * 18)) % (w + 6)) - 3;
          cx.globalAlpha = 0.25 + 0.6 * a; cx.fillStyle = i % 4 ? '#bfefff' : '#ffffff';
          cx.fillRect(Math.round(x), Math.round(y + Math.sin(t + i) * 1.5), 2 + Math.round(a * 3), 1);
        }
        cx.globalAlpha = 1;
      };
    },
  },

  sprout: {
    family: 'instrument', label: 'layer', size: [13, 8], model: 'TEXTURE', icon: 'sprout', jp: 'テクスチャ', deco: 'cart',
    theme: () => 'sprout',
    blurb: 'background sounds: glass, choir, waves',
    html: q => `<hb-screen px="2" led="crt"></hb-screen>
      <div class="row">${key(q, 'on')}${k(q, 'tex', '', 'green')}${k(q, 'level', 's')}${k(q, 'motion', 's', 'green')}${k(q, 'tone', 's')}</div>`,
    mount(el, inst) {
      const level = inst.level = trackLevel(() => inst.on() && inst.dev?.layer.tex ? inst.dev.meter : null);
      el.querySelector('hb-screen').paint = layerPainter(inst.p, level);
    },
  },

  melody: {
    family: 'instrument', label: 'lead', size: [22, 9], model: 'LEAD', icon: 'note', jp: 'リード', deco: 'dots',
    theme: () => 'melody',
    blurb: 'a melody synth you play',
    html: q => `<div class="row">${k(q, 'patch', '', 'orange')}${k(q, 'colour', 's')}${k(q, 'scale', '', 'dark')}${k(q, 'oct', 's')}${k(q, 'glide', 's')}${k(q, 'attack', 's')}${k(q, 'release', 's')}${k(q, 'wave', 's', 'dark')}${k(q, 'level', 's')}</div>
      <div class="body"><hb-screen px="2"></hb-screen><hb-ribbon label="ribbon"></hb-ribbon>${key(q, 'hold', 'hold')}</div>`,
    mount(el, inst, host) {
      const { p } = inst, ribbon = el.querySelector('hb-ribbon');
      inst.level = trackLevel(() => inst.on() ? inst.meter() : null);
      el.querySelector('hb-screen').paint = leadPainter(p, () => host.running && (inst.dev?.held.length > 0 || !!p.hold.value));
      const zones = () => (SCALES[p.scale.option] || SCALES['minor pent']).length * 2 + 1;
      const kk = () => keyOf(host.home(), p);
      const marks = () => {
        const s = SCALES[p.scale.option], K = kk(), n = zones(), name = hz => fmt.note(hz).split(' ')[0].replace(/-?\d+$/, '');
        if (!s) ribbon.setMarks(Array.from({ length: 25 }, (_, i) => ({ x: i / 24, major: i % 12 === 0, label: i % 12 === 0 || i % 12 === 7 ? name(K.semiHz(i)) : '' })));
        else ribbon.setMarks(Array.from({ length: n }, (_, d) => ({ x: (d + 0.5) / n, major: d % s.length === 0, label: name(K.degreeHz(d)) })));
      };
      inst.unsubs.push(p.scale.on(marks), p.oct.on(marks), host.onKey(marks));
      marks();
      ribbon.addEventListener('hb-ribbon', e => {
        const { x, y, gate } = e.detail;
        if (!host.running || !inst.dev) { if (gate) host.say('press space', 'to start'); return; }
        if (!gate) { inst.dev.noteOff('ribbon'); inst.dev.vibrato(0); return; }
        const K = kk(), hz = SCALES[p.scale.option] ? K.degreeHz(Math.min(zones() - 1, Math.floor(x * zones()))) : K.semiHz(x * 24);
        inst.dev.noteOn('ribbon', hz);
        inst.dev.vibrato(y);
      });
    },
  },

  puff: {
    family: 'effect', label: 'filter', size: [12, 9], model: 'FILTER', icon: 'cloud', jp: 'フィルター', deco: 'grille',
    theme: () => 'puff',
    blurb: 'darkens the sound and sweeps it',
    html: q => `<hb-screen px="2" led="vfd"></hb-screen>
      <div class="row">${k(q, 'cutoff', 'l')}${k(q, 'res', '', 'purple')}${k(q, 'fmode', 's', 'dark')}${k(q, 'breath', 's')}${k(q, 'depth', 's')}</div>`,
    mount(el, inst, host) {
      el.querySelector('hb-screen').paint = filterPainter(inst.p, () => ({ running: host.running, analyser: inst.dev?.analyser }));
    },
  },

  ensemble: {
    family: 'effect', label: 'chorus', size: [6, 7], model: 'CHORUS', icon: 'wave', jp: 'コーラス', deco: 'dots',
    theme: () => 'wobble',
    blurb: 'makes it wider and thicker',
    html: q => `<hb-screen class="sway" px="2"></hb-screen><div class="row">${k(q, 'ensemble', '', 'blue')}</div>`,
    mount(el, inst) {
      el.querySelector('.sway').paint = (cx, w, h, u, now) => {
        const e = inst.p.ensemble.value, t = now / 1000;
        ['#ff8fc7', '#6fe3ff', '#ffd23f'].forEach((col, i) => {
          cx.fillStyle = col;
          for (let x = 0; x < w; x++) cx.fillRect(x, Math.round(h / 2 + Math.sin(x * 0.35 + t * 0.55 * 6.28 + i * 2.09) * (0.5 + e * (h / 2 - 2))), 1, 1);
        });
      };
    },
  },

  nebula: {
    family: 'effect', label: 'space', size: [17, 8], model: 'REVERB', icon: 'star', jp: 'リバーブ', deco: 'stripes',
    theme: () => 'nebula',
    blurb: 'puts it in a big space, with echoes',
    html: q => `<div class="row"><hb-screen px="2" led="round"></hb-screen>${k(q, 'reverb')}${k(q, 'decay', 's')}${k(q, 'shimmer', '', 'yellow')}${k(q, 'echo', 's')}${k(q, 'time', 's')}</div>`,
    mount(el, inst) { el.querySelector('hb-screen').paint = tailPainter(inst.p); },
  },

  zap: {
    family: 'effect', label: 'fx', size: [12, 8], model: 'MULTI-FX', icon: 'bow', jp: 'エフェクト', deco: 'stripes',
    theme: () => 'zap',
    blurb: 'phaser, old tape, bitcrush and more',
    html: q => `<hb-screen px="2"></hb-screen>
      <div class="row">${key(q, 'on')}${k(q, 'type', '', 'pink')}${k(q, 'mix', 's')}${k(q, 'motion', 's', 'green')}${k(q, 'tone', 's')}</div>`,
    mount(el, inst) { el.querySelector('hb-screen').paint = fxPainter(inst.p); },
  },

  drums: {
    family: 'instrument', label: 'drums', size: [20, 11], model: 'DRUMS', icon: 'drum', jp: 'ドラム', deco: 'vent',
    theme: () => 'drums',
    blurb: 'a drum machine: click steps to make a beat',
    html: q => `<hb-grid class="beatgrid"></hb-grid>
      <div class="row">${key(q, 'on')}${k(q, 'kit', 's', 'orange')}${k(q, 'tune', 's')}${k(q, 'decay', 's')}${k(q, 'tone', 's')}${k(q, 'level', 's', 'dark')}
      <div class="stack"><button class="key" data-new title="make up a random beat (ctrl+z to undo)">new beat</button><button class="key" data-clear title="empty every step (ctrl+z to undo)">clear</button></div></div>`,
    mount(el, inst, host) {
      const { p } = inst, grid = el.querySelector('hb-grid');
      inst.level = trackLevel(() => inst.on() ? inst.meter() : null);
      grid.setup({ cols: STEPS, rows: TRACK_LABELS,
        value: (r, c) => (p[TRACKS[r]].value >> c) & 1,
        set: (r, c, on) => { const t = p[TRACKS[r]]; t.set(on ? t.value | (1 << c) : t.value & ~(1 << c), 'ui'); },
        playhead: () => { const s = p.on.value ? host.heardStep() : -1; return s < 0 ? -1 : s % STEPS; },
        hit: r => { if (inst.on()) inst.dev.hit(r); else host.say('press space', 'to start'); } });
      inst.unsubs.push(...TRACKS.map(t => p[t].on(() => grid.render())));
      const fill = beat => TRACKS.forEach((t, i) => p[t].set(beat[i], 'ui'));
      el.querySelector('[data-new]').addEventListener('click', () => fill(randomBeat()));
      el.querySelector('[data-clear]').addEventListener('click', () => fill(TRACKS.map(() => 0)));
    },
  },

  seq: {
    family: 'player', label: 'sequencer', size: [20, 12], model: 'SEQUENCER', icon: 'steps', jp: 'シーケンサー', deco: 'dots',
    theme: () => 'seq',
    blurb: 'plays a LEAD for you: click notes to write a tune',
    html: q => `<div class="plays"></div><hb-grid class="notegrid"></hb-grid>
      <div class="row">${key(q, 'on')}${k(q, 'rate', 's', 'blue')}${k(q, 'length', 's')}${k(q, 'gate', 's')}${k(q, 'order', 's', 'dark')}${k(q, 'chance', 's')}
      <div class="stack"><button class="key" data-new title="make up a random tune (ctrl+z to undo)">new tune</button><button class="key" data-clear title="empty every step (ctrl+z to undo)">clear</button></div></div>`,
    mount(el, inst, host) {
      const { p } = inst, grid = el.querySelector('hb-grid'), plays = el.querySelector('.plays');
      const steps = Array.from({ length: SEQ_STEPS }, (_, i) => p[`s${i + 1}`]), rowOf = d => SEQ_ROWS - 1 - d;
      // rows are the notes of the lead's scale, highest at the top
      const names = () => {
        const lead = host.seqTarget(inst.id);
        return Array.from({ length: SEQ_ROWS }, (_, r) => (lead ? fmt.note(keyOf(host.home(), lead.p).degreeHz(rowOf(r))).split(' ')[0] : '·'));
      };
      grid.setup({ cols: SEQ_STEPS, rows: names(),
        value: (r, c) => steps[c].value === rowOf(r),
        set: (r, c, on) => { if (on) steps[c].set(rowOf(r), 'ui'); else if (steps[c].value === rowOf(r)) steps[c].set(REST, 'ui'); },
        active: c => c < p.length.value,
        playhead: () => (inst.on() && p.on.value ? inst.dev.now : -1) });
      // follow the lead it plays: which one, its scale and octave
      let following = null, offs = [];
      const relabel = () => grid.label(names());
      const follow = () => {
        const lead = host.seqTarget(inst.id);
        plays.textContent = lead ? `plays LEAD ${lead.n}` : 'nothing to play: add a LEAD';
        plays.classList.toggle('lost', !lead);
        if (lead !== following) {
          offs.forEach(f => f());
          offs = lead ? [lead.p.scale.on(relabel), lead.p.oct.on(relabel)] : [];
          following = lead;
        }
        relabel();
      };
      host.addEventListener('change', follow);
      inst.unsubs.push(() => { host.removeEventListener('change', follow); offs.forEach(f => f()); }, host.onKey(relabel),
        p.length.on(() => grid.render()), ...steps.map(s => s.on(() => grid.render())));
      const fill = tune => steps.forEach((s, i) => s.set(tune[i], 'ui'));
      el.querySelector('[data-new]').addEventListener('click', () => fill(randomTune(p.length.value)));
      el.querySelector('[data-clear]').addEventListener('click', () => fill(steps.map(() => REST)));
      follow();
    },
  },

  delay: {
    family: 'effect', label: 'delay', size: [13, 8], model: 'DELAY', icon: 'echo', jp: 'ディレイ', deco: 'dots',
    theme: () => 'delay',
    blurb: 'echoes in time with the tempo',
    html: q => `<hb-screen px="2"></hb-screen><div class="row">${k(q, 'time', '', 'blue')}${k(q, 'repeats', 's')}${k(q, 'tone', 's')}${k(q, 'width', 's')}${k(q, 'mix', 's', 'dark')}</div>`,
    mount(el, inst, host) { el.querySelector('hb-screen').paint = delayPainter(inst.p, () => DIVISIONS[inst.p.time.option] * 15 / host.tempo.value, () => host.tempo.value); },
  },

  drive: {
    family: 'effect', label: 'drive', size: [10, 8], model: 'DRIVE', icon: 'flame', jp: '歪み', deco: 'vent',
    theme: () => 'drive',
    blurb: 'warmth, up to heavy distortion',
    html: q => `<hb-screen px="2" led="crt"></hb-screen><div class="row">${k(q, 'drive', '', 'dark')}${k(q, 'shape', 's')}${k(q, 'tone', 's')}${k(q, 'level', 's')}</div>`,
    mount(el, inst) { el.querySelector('hb-screen').paint = drivePainter(inst.p, DRIVES); },
  },

  eq: {
    family: 'effect', label: 'eq', size: [10, 8], model: 'EQ', icon: 'sliders', jp: 'イコライザー', deco: 'grille',
    theme: () => 'eq',
    blurb: 'more or less bass, middle and treble',
    html: q => `<hb-screen px="2" led="vfd"></hb-screen><div class="row">${k(q, 'low', 's', 'orange')}${k(q, 'mid', 's', 'yellow')}${k(q, 'midhz', 's')}${k(q, 'high', 's', 'blue')}</div>`,
    mount(el, inst) { el.querySelector('hb-screen').paint = eqPainter(inst.p, () => (inst.on() ? inst.dev.analyser : null)); },
  },

  comp: {
    family: 'effect', label: 'compressor', size: [12, 7], model: 'COMPRESSOR', icon: 'press', jp: 'コンプ', deco: 'grille',
    theme: () => 'comp',
    blurb: 'evens out loud and quiet',
    html: q => `<hb-screen px="2"></hb-screen><div class="row">${k(q, 'threshold', 's', 'dark')}${k(q, 'ratio', 's')}${k(q, 'attack', 's')}${k(q, 'release', 's')}${k(q, 'gain', 's')}</div>`,
    mount(el, inst) { el.querySelector('hb-screen').paint = reductionPainter(() => (inst.on() ? inst.dev.comp.reduction : 0)); },
  },
};

// what a device is called everywhere: DRONE 1, FILTER 2 …
export const nameOf = inst => `${FACES[inst.type].model} ${inst.n}`;

// what the list on the left offers, in this order
export const GROUPS = [
  ['sounds', ['blip', 'sprout', 'air', 'melody', 'drums']],
  ['sequencers', ['seq']],
  ['effects', ['nebula', 'delay', 'puff', 'ensemble', 'drive', 'zap']],
  ['mixing tools', ['eq', 'comp']],
];
export { clamp, ledColor, FX, LIBRARY, LEADS };
