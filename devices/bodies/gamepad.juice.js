// What the hands on a controller do, big enough for people who only watch: the whole GAMEPAD leans with the real one, dips where it is pressed and springs back,
// presses throw rings, and a tag at each part says who it plays or which knob it turns. Pictures only; without movement (reduced motion) only the tags are left.
import { getParam } from '../../kit/params.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)'), LEAN = [7, 8.5, 2.6], DIP = 2.3, FADE = 900, POP = 480;      // LEAN: degrees forward, sideways, turned; DIP: degrees for a press at the edge
// each part in the colour of its hand
export const HUE = { cross: '#4d86ff', square: '#ff5fb4', triangle: '#12b896', circle: '#ff6a3d', down: '#e0a012', left: '#e0a012', up: '#e0a012', right: '#e0a012', dpad: '#e0a012', face: '#4d86ff', l1: '#a06bff', r1: '#a06bff', l2: '#ff4d4d', r2: '#ff4d4d',
  t: '#0fa3d6', p: '#0fa3d6', l: '#e8901a', r: '#e8901a', g: '#ff5a48', s: '#ff5a48' };
export const hueOf = id => HUE[id] ?? (id === 'press' || id === 'pinch' ? HUE.p : id === 'create' || id === 'options' ? HUE.down : HUE[id[0]] ?? HUE.down);

export function createJuice({ el, inst, host, size: [W, H], HANDS, spot }) {
  let nameOf = i => i.type; import('../faces.js').then(m => { nameOf = m.nameOf; });      // later: that file loads this one
  const born = performance.now(), s = { x: 0, y: 0, z: 0, d: 0 }, v = { x: 0, y: 0, z: 0, d: 0 }; let last = born, shown = '', pops = [], tags = new Map(), before = new Set(), dials = {};
  const quiet = () => calm.matches || performance.now() - born < 1500 || ['dragging', 'arriving', 'coming', 'building', 'leaving'].some(c => el.classList.contains(c));
  function lean(tip, shaken, down, now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; if (quiet()) { if (shown) { shown = ''; el.style.transform = ''; el.classList.remove('leaning'); } return; }
    const to = { x: tip[1] * LEAN[0], y: tip[0] * LEAN[1], z: tip[0] * LEAN[2], d: 0 };
    for (const { x, y, much } of down) { to.y += (x / W * 2 - 1) * much * DIP; to.x -= (y / H * 2 - 1) * much * DIP; to.d += much; } to.d = Math.min(3, to.d);
    let busy = shaken > .02; for (const k in s) { v[k] += ((to[k] - s[k]) * 300 - v[k] * 17) * dt; s[k] += v[k] * dt; busy ||= Math.abs(s[k]) > .06 || Math.abs(v[k]) > .4; }
    const j = shaken * 5, q = [s.x, s.y, s.z + Math.sin(now * .061) * j * .35, 1 - s.d * .007, Math.sin(now * .083) * j, Math.cos(now * .071) * j].map((n, i) => n.toFixed(i === 3 ? 3 : 1));
    const is = busy ? `translate(var(--dx, 0), var(--dy, 0)) perspective(1500px) translate(${q[4]}px, ${q[5]}px) rotateX(${q[0]}deg) rotateY(${q[1]}deg) rotate(calc(var(--rot, 0deg) + ${q[2]}deg)) scale(${q[3]})` : '';
    if (is === shown) return; shown = is; el.style.transform = is; el.classList.toggle('leaning', !!is);      // cables.js follows the sockets of a leaning one, also far away
  }
  // rings where something was pressed just now. down = [{ id, x, y, much }]
  function press(down, now) {
    const is = new Set(down.filter(d => d.much > .35 && d.id).map(d => d.id)); for (const d of down) if (is.has(d.id) && !before.has(d.id)) pops.push({ x: d.x, y: d.y, t: now, c: hueOf(d.id), big: d.id === 'l2' || d.id === 'r2' ? 1.4 : 1 }); before = is;
    pops = calm.matches ? [] : pops.filter(p => now - p.t < POP).slice(-12);
  }
  const say = (slot, text, at, loud = 1) => { const id = HANDS[slot].id, had = tags.get(slot); tags.set(slot, { id, text, at: had && had.text === text && at - had.at < FADE ? Math.max(at - 120, had.at) : at, loud }); };
  const sent = ({ detail: { from, to, t, slot } }) => { if (from !== inst.id || slot == null) return; const i = host.inst.get(to); if (i) say(slot, nameOf(i), host.heardAt(t)); };
  host.addEventListener?.('sent', sent); inst.unsubs.push(() => host.removeEventListener?.('sent', sent));
  // a dial that moves says which knob it turns
  function turned(now) {
    const d = inst.dev; if (!d) return; for (const [slot, id] of Object.entries(inst.opts.links ?? {})) { if (!id) continue; const is = d.out(+slot), k = (dials[slot] ??= { v: is }); if (Math.abs(is - k.v) < .06) continue; k.v = is; const q = getParam(id), i = host.inst.get(id.split('.')[0]); if (q) say(+slot, `${i ? nameOf(i) + ' · ' : ''}${q.label}`, now); }
  }
  function draw(cx, now) {
    for (const p of pops) { const a = (now - p.t) / POP, e = 1 - (1 - a) ** 3; if (a < 0) continue; cx.strokeStyle = p.c; cx.globalAlpha = (1 - a) ** 1.5; cx.lineWidth = 7 * (1 - a) + 1; cx.beginPath(); cx.arc(p.x, p.y, (22 + 50 * e) * p.big, 0, 7); cx.stroke();
      cx.lineWidth = 3.5 * (1 - a); cx.beginPath(); for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4 + .4, r0 = (34 + 34 * e) * p.big, r1 = (36 + 52 * e) * p.big; cx.moveTo(p.x + Math.cos(w) * r0, p.y + Math.sin(w) * r0); cx.lineTo(p.x + Math.cos(w) * r1, p.y + Math.sin(w) * r1); } cx.stroke(); }
    cx.globalAlpha = 1; for (const [k, q] of tags) if (now - q.at > FADE) tags.delete(k);
    // the newest few, so it stays readable; two at one place stand above each other
    const list = [...tags.values()].filter(q => now >= q.at && spot(q.id)).sort((a, b) => b.at - a.at).slice(0, 5), taken = []; cx.font = `13px ${letters ??= getComputedStyle(el).getPropertyValue('--letters')}`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    for (const q of list) {
      const a = (now - q.at) / FADE, j = spot(q.id), text = q.text.toUpperCase(), w = cx.measureText(text).width + 18, h = 21, grow = calm.matches ? 1 : 1 + .22 * Math.max(0, 1 - a * 7); let x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, j.x + 9.8)), y = Math.max(13, j.y - 27);
      while (taken.some(t => Math.abs(t[0] - x) < (t[2] + w) / 2 && Math.abs(t[1] - y) < h)) y += h + 2; taken.push([x, y, w]);
      cx.save(); cx.globalAlpha = Math.min(1, (1 - a) * 2.6); cx.translate(x, y); cx.scale(grow, grow); cx.fillStyle = hueOf(q.id); cx.beginPath(); cx.roundRect(-w / 2, -h / 2, w, h, 10); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(text, 0, 1); cx.restore();
    }
  }
  let letters = null;
  return { lean, press, turned, draw, get busy() { return pops.length > 0 || tags.size > 0; } };
}
