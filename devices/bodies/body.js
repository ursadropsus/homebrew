// What every module with a modelled body shares. A picture of the body (made by make.py), the moving parts
// drawn live over it (live.js), and HTML on top: labels, displays and the knobs you actually grab. So
// parameters, cables, tooltips, undo and the keyboard work as on any other panel.
// A module gives: its folder, its size in rack cells, and what is special about it (extra HTML, mount).
// extra(layout, number, q): q(id) is the full name of a setting, for buttons with data-toggle.
// A knob with `each` (a list of names) is one knob for several settings, name + id: only one of them is out at a time,
// and mount(..., pick) gets pick(i) to change that.
import { helpFor } from '../help.js';
import { getParam } from '../../kit/params.js';

const at = (o, w, h = w) => `left:${o.x - w / 2}px;top:${o.y - h / 2}px;width:${w}px;height:${h}px`;

// a short fingerprint of a layout's text
export const print = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

// box: its space in px, and where its front is in there, for something that isn't on the rack (the mixer's strips)
export async function makeBody(type, size, { extra = () => '', mount = () => {}, box = null } = {}) {
  const text = await (await fetch(new URL(`${type}/layout.json`, import.meta.url))).text(), L = JSON.parse(text);
  // pictures carry their layout's fingerprint: after a new render with other margins a browser can't pair a picture it kept with the new layout
  const here = f => `${new URL(`${type}/${f}`, import.meta.url).href}?v=${print(text)}`;
  const [W, H] = L.size, M = L.margin, BOX = box?.size ?? size.map(c => c * 30 - 6), [LEFT, TOP] = box?.front ?? [4, 11];      // front: where it sits in its box
  // modules of one kind can differ in paint ("variants" in the layout): number 1 gets the first, and so on
  const pictures = L.variants ? L.variants.map((_, i) => here(`body-${i}.webp`)) : [here('body.webp')];
  const lift = h => [-L.view.side * h, L.view.top * h];      // how far something this high moves in the picture

  // everything slow happens here, once: when the first one is about to be added (the mouse is on it in the list) or is on the rack
  let live = null;
  const preload = () => (live ??= import('./live.js').then(async m => {
    const ready = src => { const picture = new Image(); picture.src = src; return picture.decode(); };
    const [ok] = await Promise.all([m.prepare(type, L, here('shapes.glb'), [-LEFT, -TOP, BOX[0] - LEFT, BOX[1] - TOP]), Promise.all(pictures.map(ready)), document.fonts.load(`10px "${L.maker} label"`)]);
    if (!ok) live = null;                                   // a download can fail: the next one added tries again
    return ok ? m : null;
  }).catch(err => { live = null; console.warn('no live 3D:', err.message); return null; }));

  const html = (q, n) => `
  <img class="shell" src="${pictures[(n - 1) % pictures.length]}" alt="" draggable="false" style="left:${LEFT - M.left}px;top:${TOP - M.top}px;width:${W + M.left + M.right}px;height:${H + M.top + M.bottom}px">
  <canvas class="parts"></canvas>
  <div class="front"${L.base ? ` data-solid="${L.base.y}"` : ''} data-relief="${here('relief.webp')}" style="left:${LEFT}px;top:${TOP}px;width:${W}px;height:${H}px">
    ${L.lamp ? `<canvas class="lit" style="${at(L.lamp, 150)}"></canvas>` : ''}
    ${extra(L, n, q)}
    ${(L.toggles ?? []).map(t => `<button class="lever" data-toggle="${q(t.id)}"${getParam(q(t.id))?.canMod ? ` data-press="${q(t.id)}"` : ''} aria-label="${t.label}" title="${t.tip ?? helpFor(type, t.id) ?? ''}" style="${at(t, 30, 44)}"><i>${t.label}</i></button>`).join('')}
    ${(L.pushes ?? []).map(t => `<button class="push" data-toggle="${q(t.id)}" aria-label="${t.label}" title="${helpFor(type, t.id)}" style="${at(t, t.w, t.h)};--up:${lift(t.up).map(v => v + 'px')};--low:${lift(t.low).map(v => v + 'px')};--down:${lift(t.down).map(v => v + 'px')}"><i>${t.label}</i></button>`).join('')}
    ${L.jacks.filter(j => j.slot != null).map(j => `<div class="out" style="left:${j.x - 20}px;top:${j.y - 15}px;width:${L.out}px"><button class="jack" data-slot="${j.slot}"${j.note ? ' data-note' : ''} data-plug="${j.id}" data-dx="${lift(L.plug)[0].toFixed(1)}" data-dy="${lift(L.plug)[1].toFixed(1)}" aria-label="output ${j.slot + 1}" title="drag this onto any knob to move it · drop on nothing to unplug"></button><i>out ${j.slot + 1}</i><span class="to"></span></div>`).join('')}
    ${L.knobs.flatMap(k => (k.each ?? ['']).map((name, i) => ({ ...k, id: name + k.id, away: i > 0 }))).map(k => { const { r, h, travel = 0, long = 0, across } = L.kinds[k.kind], [x, y] = lift(h), run = travel ? travel + long : r * 2, tall = across ? r * 2 : run, wide = across ? run : r * 2; return `<hb-knob param="${q(k.id)}"${travel ? ` slide="${travel}" cap="${long}"${across ? ' across' : ''}` : ''}${k.color === 'white' ? '' : ` color="${k.color === 'blue' ? 'blue' : 'dark'}"`} style="--d:${wide}px;--lift-x:${x}px;--lift-y:${y}px;${travel ? `--long:${long}px;--tall:${tall}px;` : ''}left:${k.x - wide / 2}px;top:${k.y - tall / 2}px"${k.away ? ' hidden' : ''}></hb-knob>`; }).join('')}
    ${L.switch ? `<button class="stomp" data-toggle="${q(L.switch.id ?? 'on')}" title="${helpFor(type, L.switch.id ?? 'on')}" style="${at(L.switch, L.switch.r * 2)}"></button>` : ''}
  </div>`;

  function mountBody(el, inst, host) {
    const { p } = inst, $ = s => el.querySelector(s);
    // sockets: where they are on this body, and how far a plug sticks out (cables.js ends the cable there)
    for (const j of L.jacks) {
      if (j.slot != null) continue;                           // a knob cable's socket is already in place (html)
      const jack = $(`[data-port="${j.id}"]`), name = jack.parentElement.querySelector('i'), [dx, dy] = lift(L.plug);
      jack.style.cssText = `left:${LEFT + j.x - 15}px;top:${TOP + j.y - 15}px`;
      name.style.cssText = `left:${LEFT + j.label[0]}px;top:${TOP + j.label[1]}px`;
      Object.assign(jack.dataset, { plug: j.id, dx: dx.toFixed(1), dy: dy.toFixed(1) });
    }
    // a picture whose download failed (a busy server, a network blip) is asked for again, a few times, instead of staying broken
    for (const img of el.querySelectorAll('img')) {
      let tries = 0;
      const again = () => { if (tries++ < 4) setTimeout(() => { img.src = img.src.replace(/[?#].*$/, '') + '?again=' + tries; }, 250 * 2 ** tries); };
      img.addEventListener('error', again);
      if (img.complete && !img.naturalWidth && img.getAttribute('src')) again();
    }
    el.dataset.draw = 'waiting';
    let parts = null, gone = false;
    const skin = el.skin = { L, lift, norm: {}, worn: {}, wear(more) { Object.assign(skin.worn, more); parts?.paint(more); } };      // for the brush (paint.js): what moves here, how far it is turned, and the paint on it
    const state = { down: false, plugs: {} };
    // what isn't round turns in the relief too (make.py --only relief), so its shadow does: x, y, radius, angle each. A change gives a new list: that's how the page knows
    const turning = [...L.knobs.filter(k => ['pointer', 'drop'].includes(L.kinds[k.kind].style)).map(k => ({ id: k.id, x: k.x, y: k.y, r: L.kinds[k.kind].r * 1.2 + 2, h: L.kinds[k.kind].h })), ...(L.toggles ?? []).map(t => ({ id: t.id, x: t.x, y: t.y, r: 21, h: 9 }))].slice(0, 24);
    if (turning.length) el.turns = new Float32Array(turning.flatMap(q => [q.x + lift(q.h)[0], q.y + lift(q.h)[1] - (L.base?.y ?? 0), q.r, 0]));
    const swing = (id, angle) => { const i = turning.findIndex(q => q.id === id); if (i < 0 || Math.abs(el.turns[i * 4 + 3] - angle) < .01) return; el.turns = el.turns.slice(); el.turns[i * 4 + 3] = angle; };
    const flip = t => { parts?.toggle(t.id, !!p[t.id].value); swing(t.id, p[t.id].value ? 0 : Math.PI); }, toggles = [...L.toggles ?? [], ...L.pushes ?? []];
    let out = 0;                                              // which of its settings a knob with `each` shows
    const local = (k, i = out) => (k.each ? k.each[i] + k.id : k.id), turn = k => { const q = p[local(k)], v = Math.min(1, Math.max(0, q.norm + (q.span ? q.offset : 0))); parts?.knob(k.id, v); skin.norm[k.id] = v; swing(k.id, (L.sweep[0] + L.sweep[1] * v) * Math.PI / 180); };      // a cable turns the cap; the lit arc stays where it's set
    const shared = L.knobs.filter(k => k.each), knobFor = (k, i) => $(`hb-knob[param="${p[local(k, i)].id}"]`);
    for (const k of shared) k.each.forEach((_, i) => { knobFor(k, i).querySelector('.lbl').textContent = k.label; });
    const pick = to => { out = to; for (const k of shared) { k.each.forEach((_, i) => { knobFor(k, i).hidden = i !== to; }); turn(k); } };
    const press = down => { state.down = down; parts?.press(down); };
    L.knobs.forEach(turn); toggles.forEach(flip);
    el.classList.add('coming');                               // an empty place until picture and shapes are there; ready already: never seen
    preload().then(m => {
      if (gone) return;
      el.classList.remove('coming');
      if (!m) { el.dataset.draw = 'flat'; return; }
      parts = m.attach(type, $('.parts'), $('.lit'), how => { el.dataset.draw = how; });
      L.knobs.forEach(turn); toggles.forEach(flip); press(state.down); if (Object.keys(skin.worn).length) parts.paint(skin.worn);
      for (const [id, on] of Object.entries(state.plugs)) parts.plug(id, on);
    });
    el.addEventListener('hb-plug', e => { const id = e.target.dataset.plug; state.plugs[id] = e.detail; parts?.plug(id, e.detail); });
    inst.unsubs.push(() => { gone = true; parts?.dispose(); }, ...L.knobs.flatMap(k => (k.each ?? ['']).map((_, i) => p[local(k, i)].on(() => turn(k)))), ...toggles.map(t => p[t.id].on((v, q, by) => (by === 'auto' && q.lag ? setTimeout(() => gone || flip(t), q.lag) : flip(t)))));
    const stomp = $('.stomp'), up = () => press(false);
    if (stomp) {
      stomp.setAttribute('aria-label', p[L.switch.id ?? 'on'].label);
      stomp.addEventListener('pointerdown', e => { if (!e.button) press(true); });
      stomp.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'Space') press(true); });
      for (const ev of ['keyup', 'blur']) stomp.addEventListener(ev, up);
      addEventListener('pointerup', up); addEventListener('pointercancel', up);
      inst.unsubs.push(() => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
    }
    for (const t of L.pushes ?? []) {                        // the key goes down with the finger, and stays in while it's on
      const b = $(`.push[data-toggle="${p[t.id].id}"]`), sink = on => parts?.toggle('!' + t.id, on);
      b.addEventListener('pointerdown', e => { if (!e.button) sink(true); });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(ev, () => sink(false));
    }
    mount(el, inst, host, L, pick);
  }
  return { size, L, body: `modelled ${L.maker}`, html, mount: mountBody, preload };
}
