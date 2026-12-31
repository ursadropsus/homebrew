// PHRASING by Casa Lumen: the tune goes by in the window, its phrases under one arc each. Notes to the right are still to come. A note that is left out is only a ring.
import { makeBody } from './body.js';
import { number, place, plays } from './names.js';
import { KEEPS } from '../phrasing.js';

export default await makeBody('phrase', [14, 11], {
  extra: (L, n) => `<hb-screen class="phrases" style="${place(L.screen)}"></hb-screen><div class="plays" style="left:150px;top:273px;width:184px"></div>${number('PHRASING', n, 'left:352px;top:273px')}`,
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, C = L.screen, WIDE = 34, HERE = 8, told = $('.plays'), follow = () => plays(told, host, inst.id, 'plug it into an instrument');      // WIDE: how many 16ths fit, HERE: where the present is
    host.addEventListener('change', follow); inst.unsubs.push(() => host.removeEventListener('change', follow)); follow();
    $('hb-screen').paint = (cx, w, h) => {
      const z = w / C.w, W = C.w, H = C.h, d = inst.dev, go = !!d && host.running, src = d?.source(); cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#0d1326'; cx.fillRect(0, 0, W, H);
      const at = go ? Math.max(0, host.position(d.ac.currentTime)) : 0, unit = W / WIDE, x = s => (s - at + (go ? HERE : 2)) * unit, on = p.on.value && inst.on();
      cx.strokeStyle = '#1c2747'; cx.lineWidth = 1; for (let s = Math.ceil((at - HERE) / 4) * 4; x(s) < W; s += 4) if (s >= 0) { cx.globalAlpha = s % 16 ? 0.45 : 1; cx.beginPath(); cx.moveTo(x(s), 0); cx.lineTo(x(s), H); cx.stroke(); } cx.globalAlpha = 1;
      // KEEP: a brass line where what is kept begins again
      const round = KEEPS[p.keep.option]; if (round && on) { const a = Math.max(0, p.kept.value - round); cx.strokeStyle = '#d9a441'; cx.lineWidth = 2; for (let s = a + Math.ceil((at - HERE - a) / round) * round; x(s) < W; s += round) if (s >= 0) { cx.beginPath(); cx.moveTo(x(s), 0); cx.lineTo(x(s), H); cx.stroke(); } }
      const { list, known } = src ? d.read(src, Math.floor(at)) : { list: [], known: false };
      if (!list.length) { cx.fillStyle = '#7f8bb0'; cx.font = '10px "lumen label"'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(!d ? 'PRESS START' : src ? 'LISTENING' : 'PLUG A SEQUENCER INTO NOTES', W / 2, H / 2); cx.setTransform(1, 0, 0, 1, 0, 0); return; }
      const high = Math.max(...list.map(q => q.pitch)), low = Math.min(...list.map(q => q.pitch)), y = q => H - 16 - (high > low ? (q.pitch - low) / (high - low) : 0.5) * (H - 54), step = 15 / host.tempo.value, off = i => (known && on ? d.shift(list, i, step) / step * unit : 0);
      // an arc from the first note of a phrase to its last
      if (on && known) for (let i = 0; i < list.length; i = list[i].b + 1) {
        const { a, b } = list[i], x0 = x(list[a].s) + off(a) + 2, x1 = x(list[b].s) + off(b) + 5; if (x1 < -4 || x0 > W + 4 || a === b) continue; let top = Infinity; for (let k = a; k <= b; k++) top = Math.min(top, y(list[k]));
        const now = at >= list[a].s && at < (list[b + 1]?.s ?? list[b].s + 8); cx.strokeStyle = now ? '#ffc54a' : '#8a6a33'; cx.lineWidth = now ? 2 : 1.3; cx.beginPath(); cx.moveTo(x0, y(list[a]) - 9); cx.quadraticCurveTo((x0 + x1) / 2, Math.max(-14, top - 32), x1, y(list[b]) - 9); cx.stroke();
      }
      list.forEach((q, i) => {
        let k = i + 1; while (on && list[k]?.left) k++; const next = list[k], x0 = x(q.s) + off(i), here = at >= q.s && at < (next?.s ?? q.s + 2); if (x0 > W + 4 || x(next?.s ?? q.s) < -unit * 10) return;
        if (q.left && on) { cx.strokeStyle = '#56628c'; cx.lineWidth = 1; cx.beginPath(); cx.arc(x0 + 3, y(q), 2.4, 0, 7); cx.stroke(); return; }
        const to = next ? x(next.s) + off(k) : x0 + unit * 2, full = Math.min(to - x0, unit * 10), plain = Math.min(full, unit * 1.2), breath = q.goal ? Math.min(full * 0.6, (0.04 + 0.36 * p.breath.value) / step * unit) : 0;
        const long = known && on ? plain + (full - breath - plain) * p.join.value : plain, thick = on && known ? 2.5 + 4.5 * Math.max(0, Math.min(1.2, d.weight(list, i))) : 5; cx.fillStyle = here && go ? '#fff1cc' : q.s < at ? '#a9854a' : q.goal && on ? '#e8b04b' : '#c9b48a';
        cx.beginPath(); cx.roundRect(x0, y(q) - thick / 2, Math.max(3, long - 1), thick, thick / 2); cx.fill();
      });
      if (go) { cx.fillStyle = '#5fd0c8'; cx.fillRect(HERE * unit - 0.5, 0, 1, H); } cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
