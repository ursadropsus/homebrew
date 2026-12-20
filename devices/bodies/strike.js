// STRIKE: a small stage by Casa Lumen. Click the thing to hit it there (bow and scrape: hold and drag). It swings in the modes
// that really sound, slowed down until you can see them.
// The thing, what it hangs in and what hits it are pictures of their own ("extras" in layout.json), drawn on one canvas.
import { makeBody } from './body.js';
import { around, number, pick, place } from './names.js';
import { frames } from './grundwerk.js';
import { trackLevel } from '../painters.js';
import { THINGS, THING_NAMES, tables } from '../objects.js';
import { BOW } from '../strike.js';

const HITS = ['mallet', 'stick', 'pluck', 'bow', 'scrape'];        // as in objects.js, short enough to go around the knob
const BEHIND = ['string', 'bell'];                                // what holds these is drawn first, the others are held from the front
const REACH = { string: 40, bar: 17, tube: 17, bell: 11 };         // how many pixels a full swing is
// where things are in the picture, from the middle of the stage (they hang a little in front of it, so a little to the left and down)
const LINE = { string: [-206.700, 404, 3.100], bar: [-196, 380, 4], tube: [-205, 400, 3.400] }, DISC = { x: -5.500, y: 3.600, r: 79 };
const CUP = { x: -6.200, lip: 76, top: -55, r: [75, 64, 58, 56, 53, 51, 49, 48, 48, 46, 42, 34, 12] };      // its half width, from lip to top
const cup = w => { const x = Math.max(0, Math.min(1, w)) * 12, i = Math.min(11, Math.floor(x)); return CUP.r[i] + (CUP.r[i + 1] - CUP.r[i]) * (x - i); };
const on = v => Math.max(0, Math.min(1, v));

// a place on a thing (where, side) → a point, and back
function spot(name, where, side) {
  if (LINE[name]) { const [x, w, y] = LINE[name]; return [x + w * (Math.cos(side) < 0 ? 1 - where / 2 : where / 2), y]; }
  if (name === 'bell') return [CUP.x + Math.cos(side) * cup(where) * 0.94, CUP.lip + (CUP.top - CUP.lip) * where];
  return [DISC.x + DISC.r * (1 - where) * Math.cos(side), DISC.y + DISC.r * (1 - where) * Math.sin(side)];
}
function under(name, x, y) {
  if (LINE[name]) { const u = on((x - LINE[name][0]) / LINE[name][1]); return { where: 1 - Math.abs(2 * u - 1), side: u > 0.5 ? Math.PI : 0 }; }
  if (name === 'bell') { const where = on((y - CUP.lip) / (CUP.top - CUP.lip)); return { where, side: Math.acos(Math.max(-1, Math.min(1, (x - CUP.x) / (cup(where) * 0.94)))) }; }
  return { where: on(1 - Math.hypot(x - DISC.x, y - DISC.y) / DISC.r), side: Math.atan2(y - DISC.y, x - DISC.x) };
}
const shape = (t, k, w) => { const x = on(w) * 256, i = Math.min(255, Math.floor(x)), f = x - i; return t.shapes[k * 257 + i] * (1 - f) + t.shapes[k * 257 + i + 1] * f; };
const turn = (t, k, a) => (t.side[k] ? Math.sin(t.turns[k] * a) : Math.cos(t.turns[k] * a));

// a disc's modes as small pictures, worked out once each
const GRID = 72, fields = new Map();
function field(t, k) {
  const id = t.name + k;
  if (!fields.has(id)) {
    const f = new Float32Array(GRID * GRID);
    for (let i = 0; i < f.length; i++) { const u = (i % GRID + 0.5) / GRID * 2 - 1, v = (Math.floor(i / GRID) + 0.5) / GRID * 2 - 1; f[i] = shape(t, k, 1 - Math.hypot(u, v)) * turn(t, k, Math.atan2(v, u)); }
    fields.set(id, f);
  }
  return fields.get(id);
}
// pictures and their shadows, shared by every STRIKE on the rack
const pictures = new Map();
function picture(file) {
  if (!pictures.has(file)) {
    const q = { img: new Image(), shade: null };
    q.ready = new Promise(ok => { q.img.onload = ok; });
    q.img.onload = () => {
      const s = (q.shade = new OffscreenCanvas(q.img.width / 2, q.img.height / 2)), c = s.getContext('2d');
      c.filter = 'blur(5px)'; c.drawImage(q.img, 0, 0, s.width, s.height);
      c.filter = 'none'; c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0a0205'; c.fillRect(0, 0, s.width, s.height);
      pictures.fresh = (pictures.fresh ?? 0) + 1;
    };
    q.img.src = new URL(`strike/${file}.webp`, import.meta.url).href;
    pictures.set(file, q);
  }
  return pictures.get(file);
}

export default await makeBody('strike', [24, 13], {
  extra: (L, n) => `<button class="thingstage" style="${place(L.stage)}" aria-label="hit it" title="click to hit it there · bow and scrape: hold and drag"><canvas></canvas></button>
    ${around(L, 'thing', THING_NAMES, 30)}${around(L, 'hit', HITS, 30)}${number('STRIKE', n, 'left:318px;top:39px')}`,
  mount(el, inst, host, L) {
    const { p } = inst, stage = el.querySelector('.thingstage'), canvas = stage.firstChild, c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const { w: W, h: H } = L.stage, name = () => THING_NAMES[p.thing.value];
    inst.level = trackLevel(() => inst.on() ? inst.meter() : null);
    pick(el, inst, 'thing'); pick(el, inst, 'hit');
    // another thing is best hit in another place: picking one by hand takes WHERE along
    let was = p.thing.base;
    inst.unsubs.push(p.thing.on((v, _, src) => { if ((!src || src === 'ui') && p.thing.base !== was) p.where.set(THINGS[THING_NAMES[p.thing.base]].spot, 'ui'); was = p.thing.base; }));

    // ---------- hitting it ----------
    let hand = null, side = 0;
    const at = e => { const b = stage.getBoundingClientRect(); return under(name(), ((e.clientX - b.x) / b.width - 0.5) * W, ((e.clientY - b.y) / b.height - 0.5) * H); };
    const aim = q => { side = inst.dev.side = q.side; p.where.set(q.where, 'ui'); };
    const ready = () => { if (inst.on()) return true; host.say('press space', 'to start'); return false; };
    stage.addEventListener('pointerdown', e => {
      if (e.button || !ready()) return;
      stage.setPointerCapture(e.pointerId);
      aim(at(e)); hand = e.pointerId;
      inst.dev.apply();
      host.press(inst, 'click', inst.dev.again());
    });
    stage.addEventListener('pointermove', e => { if (hand === e.pointerId && inst.dev && p.hit.value >= BOW) { aim(at(e)); inst.dev.move(); } });
    const lift = () => { if (hand == null) return; hand = null; host.lift(inst, 'click'); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(ev, lift);
    // Enter or space on it
    stage.addEventListener('keydown', e => { if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && ready()) { e.preventDefault(); host.press(inst, 'key', inst.dev.again()); } });
    const up = () => { if (inst.dev) host.lift(inst, 'key'); };
    stage.addEventListener('keyup', e => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); up(); } });
    stage.addEventListener('blur', up);

    // ---------- the picture ----------
    let seen = true, drawn = '', time = 0;
    const eye = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; }); eye.observe(stage); inst.unsubs.push(() => eye.disconnect());
    for (const f of THING_NAMES) { picture('thing-' + f); picture('hold-' + f); }
    const tools = HITS.map((_, i) => { const { file, rect: [x0, y0, x1, y1] } = L.extras.find(x => x.file === `tool-${i}`); picture(file); return { file, x: x0 - L.stage.x - W / 2 - 8.8, y: y0 - L.stage.y - H / 2 + 5.8, w: x1 - x0, h: y1 - y0 }; });
    const small = new OffscreenCanvas(GRID, GRID), sc = small.getContext('2d'), img = sc.createImageData(GRID, GRID), sum = new Float32Array(GRID * GRID);

    function swung(t, live, ratio) {
      const { img: pic } = picture('thing-' + t.name), far = REACH[t.name], x0 = -W / 2, y0 = -H / 2, cut = Math.round(1.5 * ratio) / ratio;      // strips are whole pixels of the screen: no seams
      if (!live.length) { c.drawImage(pic, x0, y0, W, H); return; }
      if (LINE[t.name]) {                                   // bent: cut into strips, each a little higher or lower
        const [from, long] = LINE[t.name];
        for (let x = 0; x < W; x += cut) {
          const u = on((x + cut / 2 + x0 - from) / long), w = 1 - Math.abs(2 * u - 1), far2 = u > 0.5 ? -1 : 1;
          let y = 0; for (const m of live) y += m.now * shape(t, m.k, w) * (t.turns[m.k] ? far2 : 1);
          c.drawImage(pic, x * 2, 0, cut * 2, H * 2, x0 + x, y0 - Math.tanh(y) * far, cut, H);
        }
      } else if (t.name === 'bell') {                       // its sides go in and out: strips that are wider or narrower
        for (let y = 0; y < H; y += cut) {
          const w = on((y + cut / 2 + y0 - CUP.lip) / (CUP.top - CUP.lip)), r = 92;
          let l = 0, q = 0; for (const m of live) { const s = m.now * shape(t, m.k, w); l += s * turn(t, m.k, Math.PI); q += s * turn(t, m.k, 0); }
          l = Math.tanh(l) * far; q = Math.tanh(q) * far;
          c.drawImage(pic, (CUP.x - r - x0) * 2, y * 2, r * 4, cut * 2, CUP.x - r - l, y0 + y, r * 2 + l + q, cut);
        }
      } else {                                              // a disc: light and shade on its waves
        c.drawImage(pic, x0, y0, W, H);
        sum.fill(0);
        for (const m of live) { const f = field(t, m.k); for (let i = 0; i < f.length; i++) sum[i] += m.now * f[i]; }
        for (let i = 0; i < sum.length; i++) {
          const x = i % GRID, s = sum[i], v = Math.tanh(((x ? s - sum[i - 1] : 0) + (i >= GRID ? s - sum[i - GRID] : 0)) * 7 + s * 0.5);
          img.data[i * 4] = v > 0 ? 255 : 30; img.data[i * 4 + 1] = v > 0 ? 244 : 8; img.data[i * 4 + 2] = v > 0 ? 214 : 14; img.data[i * 4 + 3] = Math.abs(v) * 185;
        }
        sc.putImageData(img, 0, 0);
        c.save(); c.beginPath(); c.arc(DISC.x, DISC.y, DISC.r - 1, 0, 7); c.clip(); c.imageSmoothingQuality = 'high';
        c.drawImage(small, DISC.x - DISC.r, DISC.y - DISC.r, DISC.r * 2, DISC.r * 2); c.restore();
      }
    }
    function held(t) { c.drawImage(picture('hold-' + t.name).img, -W / 2, -H / 2, W, H); }
    // how far the hitter is from the thing (0 = touching), and how far along it has moved
    function reach(kind, now) {
      const hits = inst.dev?.hits ?? [], next = hits.find(h => h.t > now), last = hits.findLast(h => h.t <= now), since = last ? now - last.t : 9;
      if (kind >= BOW) { const busy = inst.dev?.held.length > 0; return calm.matches ? [busy ? 0 : 14, 0] : [busy ? 0 : 14, busy ? (kind === BOW ? Math.sin(now * 2.4) * 48 : Math.sin(now * 7) * 12) : 0]; }
      const back = 16 * (1 - Math.exp(-since / 0.09)), come = next && next.t - now < 0.06 ? (next.t - now) / 0.06 : 1;
      return calm.matches ? [since < 0.15 ? 0 : 16, 0] : [Math.min(back, 24 * come), 0];
    }
    function tool(t, now) {
      const kind = p.hit.value, q = tools[kind], pic = picture(q.file), [far, along] = reach(kind, now), [x, y] = spot(t.name, p.where.value, inst.dev?.side ?? side);
      if (!pic.shade) return;
      const [ax, ay] = kind === BOW ? [0.9, 0] : [0.62, -0.78], mx = x + ax * far + (kind === BOW ? 0 : 0.62 * along), my = y + ay * far - (kind === BOW ? along : 0.78 * along), pluck = kind === 2 ? far * 0.03 : 0;
      c.save(); c.translate(mx, my); c.rotate(kind === BOW ? 0 : far * 0.006 - pluck);
      c.globalAlpha = 0.5; c.drawImage(pic.shade, q.x + 6 + far * 0.35, q.y + 9 + far * 0.4, q.w, q.h);
      c.globalAlpha = 1; c.drawImage(pic.img, q.x, q.y, q.w, q.h); c.restore();
    }
    frames(inst, dt => {
      if (!seen) return;
      const t = tables()[p.thing.value], dev = inst.on() ? inst.dev : null, swing = dev?.swing?.thing === t.name ? dev.swing : null, now = dev ? dev.ac.currentTime : 0;
      const last = dev?.hits.at(-1), busy = swing || (last && now - last.t < 0.8) || dev?.held.length, ratio = Math.min(3, Math.max(1, devicePixelRatio || 1));
      const state = busy ? '' : [p.thing.value, p.hit.value, p.where.value, dev?.side ?? side, ratio, pictures.fresh].join();
      if (state && state === drawn) return;                 // nothing moves: the picture stays as it is
      drawn = state; time += dt;
      if (canvas.width !== Math.round(W * ratio)) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
      c.setTransform(ratio, 0, 0, ratio, W * ratio / 2, H * ratio / 2);
      c.clearRect(-W / 2, -H / 2, W, H);
      const pic = picture('thing-' + t.name); if (!pic.shade || !picture('hold-' + t.name).shade) return;
      // the loudest modes, each at its own speed (about a thousand times slower than they sound)
      const live = swing ? Array.from(swing.swing, (a, k) => ({ k, a })).filter(m => m.a > 2e-3).sort((a, b) => b.a - a.a).slice(0, 12).map(m => ({ k: m.k, now: m.a * (calm.matches ? 1 : Math.cos(time * 9 * (t.ratio[m.k] / t.at) ** 0.75)) })) : [];
      const glow = swing ? Math.min(1, swing.level * 1.2) : 0;
      if (glow > 0.02) { const g = c.createRadialGradient(0, 0, 10, 0, 0, 190); g.addColorStop(0, `rgba(255,176,84,${(glow * 0.4).toFixed(3)})`); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(-W / 2, -H / 2, W, H); }
      c.globalAlpha = 0.6; for (const f of ['hold-', 'thing-']) c.drawImage(picture(f + t.name).shade, -W / 2 + 8, -H / 2 + 10, W, H); c.globalAlpha = 1;
      if (BEHIND.includes(t.name)) held(t);
      swung(t, live, ratio);
      if (!BEHIND.includes(t.name)) held(t);
      tool(t, now);
    });
  },
});
