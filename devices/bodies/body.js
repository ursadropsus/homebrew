// What every module with a modelled body shares. A picture of the body (made by make.py), the moving parts
// drawn live over it (live.js), and HTML on top: labels, displays and the knobs you actually grab. So
// parameters, cables, tooltips, undo and the keyboard work as on any other panel.
// A module gives: its folder, its size in rack cells, and what is special about it (extra HTML, mount).
import { helpFor } from '../help.js';

const LEFT = 4, TOP = 11;                                    // where the front sits in its box on the rack
const at = (o, w, h = w) => `left:${o.x - w / 2}px;top:${o.y - h / 2}px;width:${w}px;height:${h}px`;

export async function makeBody(type, size, { extra = () => '', mount = () => {} } = {}) {
  const here = f => new URL(`${type}/${f}`, import.meta.url).href;
  const L = await (await fetch(here('layout.json'))).json();
  const [W, H] = L.size, M = L.margin, BOX = size.map(c => c * 30 - 6);
  const lift = h => [-L.view.side * h, L.view.top * h];      // how far something this high moves in the picture

  // everything slow happens here, once, before the module is needed
  let live = null;
  const preload = () => (live ??= import('./live.js').then(async m => {
    const picture = new Image(); picture.src = here('body.webp');
    const [ok] = await Promise.all([m.prepare(type, L, here('shapes.glb'), [-LEFT, -TOP, BOX[0] - LEFT, BOX[1] - TOP]), picture.decode(), document.fonts.load(`10px "${L.maker} label"`)]);
    return ok ? m : null;
  }).catch(err => { console.warn('no live 3D:', err.message); return null; }));

  const html = (q, n) => `
  <img class="shell" src="${here('body.webp')}" alt="" draggable="false" style="left:${LEFT - M.left}px;top:${TOP - M.top}px;width:${W + M.left + M.right}px;height:${H + M.top + M.bottom}px">
  <canvas class="parts"></canvas>
  <div class="front" style="left:${LEFT}px;top:${TOP}px;width:${W}px;height:${H}px">
    ${L.lamp ? `<canvas class="lit" style="${at(L.lamp, 150)}"></canvas>` : ''}
    ${extra(L, n)}
    ${L.knobs.map(k => { const { r, h } = L.kinds[k.kind], [x, y] = lift(h); return `<hb-knob param="${q(k.id)}"${k.color === 'white' ? '' : ` color="${k.color === 'blue' ? 'blue' : 'dark'}"`} style="--d:${r * 2}px;--lift-x:${x}px;--lift-y:${y}px;left:${k.x - r}px;top:${k.y - r}px"></hb-knob>`; }).join('')}
    ${L.switch ? `<button class="stomp" data-toggle="${q('on')}" title="${helpFor(type, 'on')}" style="${at(L.switch, L.switch.r * 2)}"></button>` : ''}
  </div>`;

  function mountBody(el, inst, host) {
    const { p } = inst, $ = s => el.querySelector(s);
    // sockets: where they are on this body, and how far a plug sticks out (cables.js ends the cable there)
    for (const j of L.jacks) {
      const jack = $(`[data-port="${j.id}"]`), name = jack.parentElement.querySelector('i'), [dx, dy] = lift(L.plug);
      jack.style.cssText = `left:${LEFT + j.x - 15}px;top:${TOP + j.y - 15}px`;
      name.style.cssText = `left:${LEFT + j.label[0]}px;top:${TOP + j.label[1]}px`;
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
      parts = m.attach(type, $('.parts'), $('.lit'), how => { el.dataset.draw = how; });
      L.knobs.forEach(turn); press(state.down);
      for (const [id, on] of Object.entries(state.plugs)) parts.plug(id, on);
    });
    el.addEventListener('hb-plug', e => { const id = e.target.dataset.plug; state.plugs[id] = e.detail; parts?.plug(id, e.detail); });
    inst.unsubs.push(() => { gone = true; parts?.dispose(); }, ...L.knobs.map(k => p[k.id].on(() => turn(k))));
    const stomp = $('.stomp'), up = () => press(false);
    if (stomp) {
      stomp.setAttribute('aria-label', p.on.label);
      stomp.addEventListener('pointerdown', e => { if (!e.button) press(true); });
      stomp.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'Space') press(true); });
      for (const ev of ['keyup', 'blur']) stomp.addEventListener(ev, up);
      addEventListener('pointerup', up); addEventListener('pointercancel', up);
      inst.unsubs.push(() => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
    }
    mount(el, inst, host, L);
  }
  return { size, body: `modelled ${L.maker}`, html, mount: mountBody, preload };
}
