// DELAY as a guitar pedal. A picture of the body (made by delay/make.py), the moving parts drawn live
// over it (live.js), and HTML on top: labels, the LED screen and the knobs you actually grab. So
// parameters, cables, tooltips, undo and the keyboard work as on any other panel.
import { helpFor } from '../help.js';
import { delayPainter, trackLevel } from '../painters.js';
import { DIVISIONS } from '../effects.js';

const here = f => new URL(`delay/${f}`, import.meta.url).href;
const L = await (await fetch(here('layout.json'))).json();
const [W, H] = L.size, M = L.margin, LEFT = 4, TOP = 11;     // where the pedal's front sits in its box on the rack
export const SIZE = [9, 14];                                 // rack cells of 30 px
const BOX = [SIZE[0] * 30 - 6, SIZE[1] * 30 - 6];
const lift = h => [-L.view.side * h, L.view.top * h];        // how far something this high moves in the picture
const at = (o, w, h = w) => `left:${o.x - w / 2}px;top:${o.y - h / 2}px;width:${w}px;height:${h}px`;

let live = null, picture = null;
// everything slow happens here, once, before a pedal is needed
export function preload() {
  return (live ??= import('./live.js').then(async m => {
    picture = new Image(); picture.src = here('body.webp');
    const [ok] = await Promise.all([m.prepare('delay', L, here('shapes.glb'), [-LEFT, -TOP, BOX[0] - LEFT, BOX[1] - TOP]), picture.decode()]);
    return ok ? m : null;
  }).catch(err => { console.warn('no live 3D:', err.message); return null; }));
}

export const html = (q, n) => `
  <img class="shell" src="${here('body.webp')}" alt="" draggable="false" style="left:${LEFT - M.left}px;top:${TOP - M.top}px;width:${W + M.left + M.right}px;height:${H + M.top + M.bottom}px">
  <canvas class="parts"></canvas>
  <div class="front" style="left:${LEFT}px;top:${TOP}px;width:${W}px;height:${H}px">
    <canvas class="lit" style="${at(L.lamp, 150)}"></canvas>
    <hb-screen px="2" style="left:${L.screen.x}px;top:${L.screen.y}px;width:${L.screen.w}px;height:${L.screen.h}px"></hb-screen>
    <b class="name" style="left:21px;top:${L.lamp.y - 17}px">DELAY ${n}</b><small class="maker" style="left:22px;top:${L.lamp.y + 8}px">homebrew echo box</small>
    ${L.knobs.map(k => { const { r, h } = L.kinds[k.kind], [x, y] = lift(h); return `<hb-knob param="${q(k.id)}"${k.color === 'white' ? '' : ` color="${k.color}"`} style="--d:${r * 2}px;--lift-x:${x}px;--lift-y:${y}px;left:${k.x - r}px;top:${k.y - r}px"></hb-knob>`; }).join('')}
    <button class="stomp" data-toggle="${q('on')}" aria-label="echoes" title="${helpFor('delay', 'on')}" style="${at(L.switch, L.switch.r * 2)}"></button>
  </div>`;

export function mount(el, inst, host) {
  const { p } = inst, $ = s => el.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const level = inst.level = trackLevel(() => (inst.on() ? inst.dev?.echoes : null));
  // sockets: where they are on this body, and how far a plug sticks out (cables.js ends the cable there)
  for (const j of L.jacks) {
    const jack = $(`[data-port="${j.id}"]`), [dx, dy] = lift(L.plug);
    jack.style.cssText = `left:${LEFT + j.x - 15}px;top:${TOP + j.y - 15}px`;
    Object.assign(jack.dataset, { plug: j.id, dx: dx.toFixed(1), dy: dy.toFixed(1) });
  }
  el.dataset.draw = 'waiting';
  let parts = null, gone = false;
  const state = { down: false, plugs: {} };
  const turn = k => parts?.knob(k.id, p[k.id].norm);
  const press = down => { state.down = down; parts?.press(down); };
  preload().then(m => {
    if (gone) return;
    if (!m) { el.dataset.draw = 'flat'; return; }
    parts = m.attach('delay', $('.parts'), $('.lit'), how => { el.dataset.draw = how; });
    L.knobs.forEach(turn); press(state.down);
    for (const [id, on] of Object.entries(state.plugs)) parts.plug(id, on);
  });
  el.addEventListener('hb-plug', e => { const id = e.target.dataset.plug; state.plugs[id] = e.detail; parts?.plug(id, e.detail); });
  const stomp = $('.stomp'), up = () => press(false);
  stomp.addEventListener('pointerdown', e => { if (!e.button) press(true); });
  stomp.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'Space') press(true); });
  for (const ev of ['keyup', 'blur']) stomp.addEventListener(ev, up);
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  inst.unsubs.push(() => { gone = true; parts?.dispose(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); },
    ...L.knobs.map(k => p[k.id].on(() => turn(k))));
  // the lamp: off, dim while the machine is stopped, and brighter with every echo
  const lit = $('.lit'), paint = delayPainter(p, () => DIVISIONS[p.time.option] * 15 / host.tempo.value, () => host.tempo.value);
  let shown = null;
  $('hb-screen').paint = (...a) => {
    paint(...a);
    const v = !p.on.value ? 0 : !inst.on() ? 0.3 : calm.matches ? 0.8 : 0.5 + 0.5 * level(), s = v.toFixed(2);
    if (s !== shown) { shown = s; lit.style.opacity = s; }
  };
}
