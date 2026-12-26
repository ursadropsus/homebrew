// What the bodies of creatures share (docs/creatures.md): the live picture between the stand and the glass (critters.js), the glass
// over it (a picture of its own: "extras" in the layout), a still of the creature for when it can't be drawn, and how it looks
// alive: it wakes when it eats, sleeps when it can't, blinks, and follows the mouse with its eyes.
// creatureFace(type, own) → { extra, mount } for makeBody. own(inst, look, now, dt) → the species' k[] (or { k, f }), see its look.js.
import { critter } from './critters.js';
import { KINDS, SPECIES } from '../creature.js';

const at = ([x0, y0, x1, y1]) => `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
const mouse = { x: -1e4, y: -1e4 };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

// outs: names for its knob cables' sockets
export function creatureFace(type, own, { outs } = {}) {
  const file = f => new URL(`${type}/${f}`, import.meta.url).href;
  return {
    extra: L => {
      const glass = L.extras?.find(e => e.file === 'glass');
      return `<div class="critter" data-species="${type}" style="${at(L.creature.rect)}"><img class="still" src="${file('still.webp')}" alt="" draggable="false"><canvas></canvas></div>
        ${glass ? `<img class="glassover" src="${file('glass.webp')}" alt="" draggable="false" style="${at(glass.rect)}">` : ''}`;
    },
    mount(el, inst, host, L) {
      if (outs) el.querySelectorAll('.out i').forEach((i, k) => { i.textContent = outs[k]; });
      const box = el.querySelector('.critter'), [x0, y0, x1, y1] = L.creature.rect, C = SPECIES[type];
      const look = { s: {}, box, shut: 1, eyes: 0, awake: 0, level: 0, running: false, colour: inst.opts.seed ?? 0 };
      let blink = 0, nextBlink = 2;
      const state = (dt, now) => {
        const d = inst.dev, b = d?.belly, tz = d?.taste;
        look.running = !!(host.running && d && inst.p.on.value);
        look.awake = b?.fed ?? 0;
        look.level = tz?.level ?? 0;
        // blinking: now and then, and asleep the eyes stay shut
        nextBlink -= dt;
        if (nextBlink < 0) { blink = 1; nextBlink = 1.5 + Math.random() * 4.5; }
        blink = Math.max(0, blink - dt * 7);
        const asleep = (look.awake < 0.06 && !(d?.tickle?.excited > 0.05)) || !look.running;
        look.shut += ((asleep ? 1 : Math.min(1, blink * 2)) - look.shut) * Math.min(1, dt * (asleep ? 2 : 25));
        // the eyes follow the mouse, left and right
        const r = box.getBoundingClientRect(), want = Math.max(-1, Math.min(1, (mouse.x - r.x - r.width / 2) / 260));
        look.eyes += (want - look.eyes) * Math.min(1, dt * 4);
        const mine = own(inst, look, now, dt), { k, f } = Array.isArray(mine) ? { k: mine } : mine;
        return { rect: [x0, y0, x1 - x0, y1 - y0], view: [L.view.side, L.view.top], t: now % 1000, seed: (inst.opts.seed ?? 0) * 7.31 + inst.n * 0.17,
          awake: look.awake, full: b?.full ?? 0, hit: tz?.hit ?? 0, low: tz?.low ?? 0, mid: tz?.mid ?? 0, high: tz?.high ?? 0, level: look.level, on: inst.p.on.value ? 1 : 0,
          k: Float32Array.from({ length: 16 }, (_, i) => k[i] ?? 0), f };
      };
      inst.unsubs.push(critter(box.querySelector('canvas'), type, state));
      // what it's doing, in words, under the mouse
      const say = () => {
        const b = inst.dev?.belly;
        const what = !host.running ? 'asleep: the rack is stopped' : !inst.p.on.value ? 'switched off' : !host.fed?.(inst) ? `asleep: ${C.hungry}` : inst.dev.tickle?.says ? inst.dev.tickle.says : inst.dev.rush ? 'full of sugar: twice the points' : b.full > 0.5 ? 'full of the same: something new wakes it up' : b.appetite > 0.25 ? 'eating' : 'awake, waiting for food';
        const now = inst.dev?.turned ? C.turned : C;
        box.title = `${now.eats} · makes ${KINDS[now.kind].label.toUpperCase()}\nnow: ${what}`;
      };
      const timer = setInterval(say, 1000); say();
      inst.unsubs.push(() => clearInterval(timer));
    },
  };
}
