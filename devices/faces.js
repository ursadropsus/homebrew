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
         creaturePainter, ladderPainter, VOICE_LOOK, clamp, hash, ledColor } from './painters.js';
import { keyOf, SCALES } from './melody.js';

const k = (q, id, size = '', color = '') => `<hb-knob param="${q(id)}"${size ? ` size="${size}"` : ''}${color ? ` color="${color}"` : ''}></hb-knob>`;
const key = (q, id, label = 'on') => `<button class="key" data-toggle="${q(id)}"><span class="led"></span>${label}</button>`;
const BLIP_COLORS = ['orange', 'blue', 'green', 'yellow'];

export const FACES = {
  blip: {
    family: 'voice', label: 'voice', size: [6, 16], model: 'BLIP', icon: 'robot', jp: 'ボイス', deco: 'vent',
    theme: n => `blip${((n - 1) % 4) + 1}`,
    blurb: 'a drone voice: four drifting oscillators',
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
    family: 'instrument', label: 'air', size: [5, 7], model: 'HUSH', icon: 'cloud', jp: '風', deco: 'grille',
    theme: () => 'wobble',
    blurb: 'wind in an antenna: slow swelling noise',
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
    family: 'instrument', label: 'layer', size: [13, 8], model: 'SPROUT', icon: 'sprout', jp: 'レイヤー', deco: 'cart',
    theme: () => 'sprout',
    blurb: 'a texture layer: glass, stars, choir, radio…',
    html: q => `<hb-screen px="2" led="crt"></hb-screen>
      <div class="row">${key(q, 'on')}${k(q, 'tex', '', 'green')}${k(q, 'level', 's')}${k(q, 'motion', 's', 'green')}${k(q, 'tone', 's')}</div>`,
    mount(el, inst) {
      const level = inst.level = trackLevel(() => inst.on() && inst.dev?.layer.tex ? inst.dev.meter : null);
      el.querySelector('hb-screen').paint = layerPainter(inst.p, level);
    },
  },

  melody: {
    family: 'instrument', label: 'lead', size: [22, 9], model: 'MELODY', icon: 'note', jp: 'メロディ', deco: 'dots',
    theme: () => 'melody',
    blurb: 'a mono lead with a ribbon: nine sounds',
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
    family: 'effect', label: 'filter', size: [12, 9], model: 'PUFF', icon: 'cloud', jp: 'フィルター', deco: 'grille',
    theme: () => 'puff',
    blurb: 'a breathing filter: LP · BP · HP with a slow sweep',
    html: q => `<hb-screen px="2" led="vfd"></hb-screen>
      <div class="row">${k(q, 'cutoff', 'l')}${k(q, 'res', '', 'purple')}${k(q, 'fmode', 's', 'dark')}${k(q, 'breath', 's')}${k(q, 'depth', 's')}</div>`,
    mount(el, inst, host) {
      el.querySelector('hb-screen').paint = filterPainter(inst.p, () => ({ running: host.running, analyser: inst.dev?.analyser }));
    },
  },

  ensemble: {
    family: 'effect', label: 'chorus', size: [6, 7], model: 'WOBBLE', icon: 'wave', jp: 'コーラス', deco: 'dots',
    theme: () => 'wobble',
    blurb: 'string-machine chorus: three swaying delays',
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
    family: 'effect', label: 'space', size: [17, 8], model: 'NEBULA', icon: 'star', jp: '空間', deco: 'stripes',
    theme: () => 'nebula',
    blurb: 'reverb with shimmer, and a tape echo',
    html: q => `<div class="row"><hb-screen px="2" led="round"></hb-screen>${k(q, 'reverb')}${k(q, 'decay', 's')}${k(q, 'shimmer', '', 'yellow')}${k(q, 'echo', 's')}${k(q, 'time', 's')}</div>`,
    mount(el, inst) { el.querySelector('hb-screen').paint = tailPainter(inst.p); },
  },

  zap: {
    family: 'effect', label: 'fx', size: [12, 8], model: 'ZAP', icon: 'bow', jp: 'エフェクト', deco: 'stripes',
    theme: () => 'zap',
    blurb: 'one effect slot: phaser, flanger, tape, crush…',
    html: q => `<hb-screen px="2"></hb-screen>
      <div class="row">${key(q, 'on')}${k(q, 'type', '', 'pink')}${k(q, 'mix', 's')}${k(q, 'motion', 's', 'green')}${k(q, 'tone', 's')}</div>`,
    mount(el, inst) { el.querySelector('hb-screen').paint = fxPainter(inst.p); },
  },
};

// what the device browser offers, by family
export const FAMILIES = [
  ['voice', 'voices'], ['instrument', 'instruments'], ['effect', 'effects'],
];
export { clamp, ledColor, FX, LIBRARY, LEADS };
