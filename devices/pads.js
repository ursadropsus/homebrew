// A row of playable keys, matching the keyboard's A to ': POLY SYNTH and SAMPLER. They show the notes of the scale.
import { fmt } from '../kit/params.js';
import { keyOf, SCALES } from './melody.js';

export const pads = style => `<div class="pads" style="${style}">${'ASDFGHJKL;\''.split('').map((c, i) => `<button class="pad" data-i="${i}" tabindex="-1"><b></b><i>${c}</i></button>`).join('')}</div>`;
// wires them up; returns a function that lights the sounding ones (call it while painting)
export function mountPads(el, inst, host, ready) {
  const { p } = inst, row = el.querySelector('.pads'), all = [...row.children];
  const hzOf = i => { const K = keyOf(host.home(), p); return SCALES[p.scale.option] ? K.degreeHz(i) : K.semiHz(i); };
  const label = () => all.forEach((b, i) => { b.firstChild.textContent = fmt.note(hzOf(i)).split(' ')[0]; });
  inst.unsubs.push(p.scale.on(label), p.oct.on(label), host.onKey(label));
  label();
  // press, and slide across them
  let on = null, lit = '';
  const press = b => { if (b === on) return; if (on) host.lift(inst, 'pad' + on.dataset.i); on = b; if (b) host.press(inst, 'pad' + b.dataset.i, hzOf(+b.dataset.i)); };
  row.addEventListener('mousedown', e => e.preventDefault());
  row.addEventListener('pointerdown', e => { const b = e.target.closest('.pad'); if (e.button || !b || !ready()) return; row.setPointerCapture(e.pointerId); press(b); });
  row.addEventListener('pointermove', e => { if (!on) return; const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.pad'); if (b && row.contains(b)) press(b); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) row.addEventListener(ev, () => press(null));
  return () => {
    const held = inst.dev?.held ?? [], now = held.map(h => Math.round(h.hz)).join();
    if (now === lit) return;
    lit = now;
    all.forEach((b, i) => b.classList.toggle('on', held.some(h => Math.abs(h.hz / hzOf(i) - 1) < 0.01)));
  };
}
