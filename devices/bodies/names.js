// What is printed with HTML on a body: names around a stepped knob, and which module of its kind this is.
// names: [html, ...] around the turn of a stepped knob; far: how far from its middle
export const around = (L, id, names, far) => {
  const k = L.knobs.find(k => k.id === id);
  return names.map((name, i) => {
    const a = (L.sweep[0] + L.sweep[1] * i / (names.length - 1)) * Math.PI / 180, s = Math.sin(a), x = Math.abs(s) < 0.1 ? -50 : s < 0 ? -100 : 0;
    return `<span class="option" data-of="${id}" style="left:${(k.x + far * s).toFixed(1)}px;top:${(k.y - far * Math.cos(a)).toFixed(1)}px;transform:translate(${x}%,-50%)">${name}</span>`;
  }).join('');
};
export const number = (name, n, style) => `<span class="number" aria-label="${name} ${n}" style="${style}">no. ${n}</span>`;
export function pick(el, inst, id) {
  const all = [...el.querySelectorAll(`.option[data-of="${id}"]`)], show = () => all.forEach((o, i) => o.classList.toggle('picked', i === (inst.p[id].gate ? inst.p[id].value : inst.p[id].base)));
  inst.unsubs.push(inst.p[id].on(show)); show();
}
// on a module that plays others: which ones. say: the words before it, none: what it says without a cable
export function plays(el, host, id, none, say = 'plays') {
  const all = host.seqTargets(id).map(t => host.nameOf(t));
  el.textContent = !all.length ? none : all.length === 1 ? `${say} ${all[0]}` : `${say} ${all.length} instruments`;
  el.title = all.length > 1 ? all.join('\n') : '';
}
// where something from the layout goes; inset: smaller all round, so text stays clear of round corners
export const place = (q, inset = 0) => `left:${q.x + inset}px;top:${q.y + inset}px;width:${q.w - inset * 2}px;height:${q.h - inset * 2}px`;
// how far a thing this high above the front has moved in the picture: for what HTML prints on keys and buttons
export const raised = (L, h) => `--up:${-L.view.side * h}px,${L.view.top * h}px`;
