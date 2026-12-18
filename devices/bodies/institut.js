// What the instruments by Institut K share on the page: names printed around a knob, and a red jewel lamp.
// names: [html, ...] around the turn of a stepped knob; far: how far from its middle
export const around = (L, id, names, far) => {
  const k = L.knobs.find(k => k.id === id);
  return names.map((name, i) => {
    const a = (L.sweep[0] + L.sweep[1] * i / (names.length - 1)) * Math.PI / 180, s = Math.sin(a), x = Math.abs(s) < 0.1 ? -50 : s < 0 ? -100 : 0;
    return `<span class="option" data-of="${id}" style="left:${(k.x + far * s).toFixed(1)}px;top:${(k.y - far * Math.cos(a)).toFixed(1)}px;transform:translate(${x}%,-50%)">${name}</span>`;
  }).join('');
};
export const number = (L, name, n) => `<span class="number" aria-label="${name} ${n}" style="right:20px;top:${L.size[1] - 46}px">no. ${n}</span>`;
export function pick(el, inst, id) {
  const all = [...el.querySelectorAll(`.option[data-of="${id}"]`)], show = () => all.forEach((o, i) => o.classList.toggle('picked', i === inst.p[id].base));
  inst.unsubs.push(inst.p[id].on(show)); show();
}
// the lamp: off with the switch, dim while the machine is stopped, else as bright as v (0..1) says
export function jewel(el, inst) {
  const lit = el.querySelector('.lit'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let shown = null;
  return v => {
    const s = (!inst.p.on.value ? 0 : !inst.on() ? 0.25 : calm.matches ? 0.7 : 0.2 + 0.8 * Math.min(1, Math.max(0, v))).toFixed(2);
    if (s !== shown) { shown = s; lit.style.opacity = s; }
  };
}
