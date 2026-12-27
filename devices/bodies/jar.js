// JAR: a glass jar on a walnut base by Casa Lumen. Fireflies inside glow and wander with the loop it holds;
// a paper label says what's in it; keys on the lid open it (so does a double click anywhere on the jar), copy it and keep it on the shelf (main.js: 'hb-open', 'hb-copy', 'hb-shelve').
import { raf as nextFrame, caf } from '../../kit/frames.js';
import { makeBody } from './body.js';
import { holdsOf, lookOf, picture, words } from './label.js';

// where things are seen in the picture (the jar stands behind the front, so it shows a little right and up)
const GLASS = { x: 64, y: 60, w: 170, h: 124 }, LID = { x: 72, y: 10, w: 150, h: 48 }, LABEL = { x: 87, y: 99, w: 126, h: 80.5 }, STATE = { x: 84, y: 62, w: 130, h: 14 };
const at = q => `left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px`;

export default await makeBody('jar', [9, 10], {
  extra: () => `<div class="fireflies" style="${at(GLASS)}"><canvas></canvas></div>
    <div class="lidkeys" style="${at(LID)}"><button data-lid="open" title="go inside: change the rack it holds, then close it again · or take everything out">open</button><button data-lid="copy" title="another jar like this one, switched off: open it and change it a little">copy</button><button data-lid="shelve" title="keep it on the jar shelf too">shelf</button></div>
    <button class="jarlabel" style="${at(LABEL)}" aria-label="its label"><img alt="" draggable="false"></button><i class="jarstate" style="${at(STATE)}"></i>`,
  mount(el, inst) {
    const { opts } = inst, $ = s => el.querySelector(s);
    const tell = what => el.dispatchEvent(new CustomEvent('hb-' + what, { bubbles: true, detail: inst.id })), open = () => tell('open');
    $('.lidkeys').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); tell(b.dataset.lid); } });
    el.addEventListener('dblclick', e => { if (!e.target.closest('hb-knob, button')) open(); });
    $('.jarlabel').addEventListener('click', e => { e.stopPropagation(); tell('label'); });
    let shown = null, from = null, held = null;      // what is in it is only worked out for another rack
    inst.labelled = () => { const name = opts.name ?? `jam ${inst.n}`; if (from !== opts.recipe) { from = opts.recipe; held = holdsOf(from); } return { name, holds: held, look: lookOf(opts.label, name), paint: opts.labelPaint ?? [] }; };
    const label = inst.relabel = () => {
      $('.lidkeys').hidden = !opts.recipe;
      const held = opts.recipe?.devices?.length ?? 0;
      const mine = inst.labelled(), turn = JSON.stringify(mine); if (turn !== shown) { shown = turn; picture(mine).then(url => { if (shown === turn) $('.jarlabel img').src = url; }).catch(() => {}); }
      $('.jarstate').textContent = opts.redo && inst.making != null ? `recording · ${Math.round(inst.making * 100)}%` : opts.redo ? 'sounds as before' : !opts.sample ? 'empty' : `${opts.bars} bars · ${Math.round(opts.bpm)} bpm`;
      $('.jarlabel').title = `${held ? `${held} module${held === 1 ? '' : 's'} in it. ` : ''}${words(mine.holds)} · click: name, shape, paper, and your brush`;
    };
    label();
    fireflies($('.fireflies canvas'), inst);
  },
});

// a dozen small lights. More of them come out and they glow brighter the louder the loop is; they wander slowly,
// and pulse with the loop's place (so a jar that is off sits dark)
function fireflies(canvas, inst) {
  const cx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)'), N = 14;
  const flies = Array.from({ length: N }, (_, i) => ({ x: Math.random(), y: 0.25 + Math.random() * 0.6, a: Math.random() * 6.28, s: 0.02 + Math.random() * 0.03, ph: Math.random(), k: i / N }));
  let raf = 0, last = performance.now(), loud = 0, wave = null;
  const frame = now => {
    raf = nextFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = devicePixelRatio || 1;
    if (!w) return;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, w, h);
    // how loud the jar is now, smoothed
    let level = 0;
    const m = inst.on() && inst.p.on.value ? inst.meter() : null;
    if (m) { wave ??= new Float32Array(m.fftSize); m.getFloatTimeDomainData(wave); let s = 0; for (const v of wave) s += v * v; level = Math.min(1, Math.sqrt(s / wave.length) * 5); }
    loud += (level - loud) * Math.min(1, dt * (level > loud ? 8 : 1.5));
    const out = 0.15 + loud * 0.85, place = inst.dev?.where?.(inst.dev.ac.currentTime) ?? 0;
    cx.globalCompositeOperation = 'lighter';
    for (const f of flies) {
      if (f.k > out) continue;
      if (!calm.matches) {
        f.a += (Math.random() - 0.5) * dt * 3;
        f.x += Math.cos(f.a) * f.s * dt * (0.4 + loud); f.y += Math.sin(f.a) * f.s * dt * 0.7 * (0.4 + loud);
        if (f.x < 0.05 || f.x > 0.95) { f.a = Math.PI - f.a; f.x = Math.max(0.05, Math.min(0.95, f.x)); }
        if (f.y < 0.12 || f.y > 0.88) { f.a = -f.a; f.y = Math.max(0.12, Math.min(0.88, f.y)); }
      }
      const pulse = 0.5 + 0.5 * Math.sin((place * 8 + f.ph) * Math.PI * 2), glow = (0.2 + 0.8 * loud) * (0.45 + 0.55 * pulse);
      if (glow < 0.03) continue;
      const x = f.x * w, y = f.y * h, r = 3 + 9 * glow, g = cx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255, 246, 170, ${0.95 * glow})`); g.addColorStop(0.25, `rgba(214, 255, 120, ${0.5 * glow})`); g.addColorStop(1, 'rgba(160, 255, 90, 0)');
      cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  };
  raf = nextFrame(frame);
  inst.unsubs.push(() => caf(raf));
}
