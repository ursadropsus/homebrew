// The two keys under the channels that open the MIXING DESK and the MASTERING DESK. Each is a small likeness of its desk (devices/bodies/deskkeys)
// with a live window. MIXING DESK: a bar per channel in its sound's colour, as high as it's heard, and a line where its fader stands.
// MASTERING DESK: a sun that burns as bright as the song is loud, rays from bass (below) to treble (above), and a lamp per plate that does something.
import { raf } from '../../kit/frames.js';
import { print } from '../../devices/bodies/body.js';
import { STAGES } from '../../devices/mastering.js';

const at = f => new URL(`../../devices/bodies/deskkeys/${f}`, import.meta.url).href, text = await (await fetch(at('layout.json'))).text(), L = JSON.parse(text), M = L.margin, [W, H] = L.size;
const RAYS = 15, TURN = 2.6;      // rays per side · how far round they go, from straight down
const box = (x, y, w, h) => `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;

// color(channel) for the bars · levelOf(channel) → 0..1
export function createDeskKeys({ studio, color, levelOf, open }) {
  const el = Object.assign(document.createElement('div'), { className: 'widekeys' }), [X, Y, R] = L.sun;
  const make = (i, name, title, [x, y, w, h], go, more = '') => {
    const b = Object.assign(document.createElement('button'), { className: 'widekey', title, innerHTML: `<img class="shell" src="${at(`body-${i}.webp`)}?v=${print(text)}" alt="" draggable="false" style="${box(-M.left, -M.top, W + M.left + M.right, H + M.top + M.bottom)}"><canvas style="${box(x, y, w, h)}"></canvas>${more}` });
    b.dataset.desk = i ? 'master' : 'mix'; b.setAttribute('aria-label', name); b.addEventListener('click', e => { e.stopPropagation(); b.blur(); go(); }); el.append(b); return b;
  };
  const mix = make(0, 'mixing desk', 'The same mixer over the whole window: see how loud everybody is, who covers whom, and where they stand', L.window, () => open('mix'));
  const last = make(1, 'mastering desk', 'The last step, for the whole song at once: dark or bright, held together, how wide, how loud. It shows you round', [X - R, Y - R, 2 * R, 2 * R], () => open('master'),
    L.gems.map(([x, y, c]) => `<i class="gem" style="left:${x - 4.5}px;top:${y - 4.5}px;--c:${c}"></i>`).join(''));
  const pen = (canvas, w, h) => { const k = Math.min(3, Math.max(2, devicePixelRatio || 1)), g = canvas.getContext('2d'); if (canvas.width !== Math.round(w * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); return g; };
  const wide = mix.querySelector('canvas'), round = last.querySelector('canvas'), gems = [...last.querySelectorAll('.gem')];

  function bars(list) {
    const [, , w, h] = L.window, g = pen(wide, w, h), n = Math.max(7, list.length), step = (w - 12) / n, bw = Math.min(15, step * .62), low = h - 5, tall = h - 11;
    g.strokeStyle = 'rgba(120, 170, 255, .13)'; g.lineWidth = 1; for (const r of [150, 170, 196]) { g.beginPath(); g.arc(w * .5, h + 128, r, 0, 7); g.stroke(); }      // the rim of a planet, as in the desk's own window
    for (let i = 0; i < n; i++) {
      const c = list[i], x = 6 + step * (i + .5) - bw / 2; g.fillStyle = c ? 'rgba(160, 190, 235, .13)' : 'rgba(160, 190, 235, .05)'; g.fillRect(x, c ? low - tall : low - 1, bw, c ? tall : 1); if (!c) continue;
      const y = Math.round(tall * c.v); g.globalAlpha = c.off ? .25 : 1; g.fillStyle = c.color; g.fillRect(x, low - y, bw, y); g.globalAlpha = 1;
      g.fillStyle = c.off ? 'rgba(220, 232, 255, .3)' : '#eef5ff'; g.fillRect(x - 1.5, low - tall * c.at - .75, bw + 3, 1.5);
    }
  }
  function sun(heat, rays) {
    const g = pen(round, 2 * R, 2 * R), q = g.createRadialGradient(R, R, 0, R, R, R), add = (p, c) => q.addColorStop(p, c);
    add(0, `rgba(255, 246, 214, ${.3 + .7 * heat})`); add(.3, `rgba(255, 190, 84, ${.24 + .7 * heat})`); add(.44, `rgba(255, 120, 34, ${.12 + .5 * heat})`); add(1, 'rgba(120, 26, 6, 0)'); g.fillStyle = q; g.beginPath(); g.arc(R, R, R, 0, 7); g.fill();
    g.strokeStyle = `rgba(255, 205, 120, ${.35 + .6 * heat})`; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i < RAYS; i++) for (const s of [-1, 1]) { const a = Math.PI / 2 + s * (.12 + TURN * i / RAYS), r = 12.5, e = r + .6 + 11 * rays[i]; g.moveTo(R + r * Math.cos(a), R + r * Math.sin(a)); g.lineTo(R + e * Math.cos(a), R + e * Math.sin(a)); }
    g.stroke();
  }

  // ---------- drawn only when something on them has changed, and about 30 times a second at most ----------
  const P = studio.master.p, rays = new Float32Array(RAYS), spec = new Float32Array(512), wave = new Float32Array(1024); let heat = 0, then = 0, was = '', shone = '', lit = '';
  const works = stage => !!P.mastered.value && (stage === 'loud' || !!P[stage + 'On'].value && (stage === 'glue' ? ['above'] : STAGES[stage].map(p => p.id).filter(id => !/Hz$/.test(id))).some(id => Math.abs(P[id].norm - P[id].toNorm(P[id].default)) > .004));
  (function frame(t) {
    raf(frame); if (t - then < 30 || document.body.classList.contains('viewing') || document.body.classList.contains('riding') || document.body.classList.contains('desking')) return; const dt = Math.min(.2, (t - then) / 1000); then = t;
    const list = studio.channels.map(ch => ({ color: color(ch), v: studio.hushed(ch.p) ? 0 : levelOf(ch)(), at: ch.p.level.value / ch.p.level.max, off: !!studio.hushed(ch.p) })), now = list.map(c => `${c.color}${Math.round(c.v * 58)},${Math.round(c.at * 58)}${c.off ? 'x' : ''}`).join() + devicePixelRatio;
    if (now !== was) { was = now; bars(list); }
    const ear = studio.running ? studio.meters?.[0] : null; let goal = 0; if (ear) { ear.getFloatTimeDomainData(wave); let e = 0; for (const x of wave) e += x * x; goal = Math.min(1, Math.max(0, (10 * Math.log10(e / wave.length + 1e-9) + 42) / 34)); ear.getFloatFrequencyData(spec); }
    heat += (goal - heat) * Math.min(1, dt * (goal > heat ? 9 : 2.2)); if (heat < .002) heat = 0;
    for (let i = 0; i < RAYS; i++) { let v = 0; if (ear) { const a = Math.max(1, Math.floor(1.6 ** (i * .84))), b = Math.min(511, Math.max(a + 1, Math.floor(1.6 ** ((i + 1) * .84)))); let top = -140; for (let k = a; k < b; k++) top = Math.max(top, spec[k]); v = Math.min(1, Math.max(0, (top + 84 + i * 1.6) / 62)); } rays[i] = Math.max(v, rays[i] - dt * 2.4); if (rays[i] < .004) rays[i] = 0; }
    const look = Math.round(heat * 90) + ':' + Array.from(rays, v => Math.round(v * 22)).join() + devicePixelRatio; if (look !== shone) { shone = look; sun(heat, rays); }
    const on = ['tone', 'glue', 'width', 'loud'].map(s => +works(s)).join(''); if (on !== lit) { lit = on; gems.forEach((e, i) => e.classList.toggle('glows', on[i] === '1')); }
  })(0);
  return { el, L };
}
