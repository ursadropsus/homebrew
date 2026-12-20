// The PROJECTOR of a demo: the film of its VIDEO thrown large over the rack, the words of the song, and effects. Only a picture: it makes no sound,
// takes no clicks and goes when the demo goes. A demo asks for it with `beam`:
//   lines    words on the film's clock (s), so they come again when the film jumps back, and stop when it stops:
//            { from, to, at: [when each word starts], say: [words], script: [the same words in Urdu], means } or with `big: [numbers of the words thrown large]`
//   titles   words on the demo's clock: { bar, to, big | script + say + means + at }
//   fx       how strong an effect is, by bar: { film | red | dust | bolt | strings | snake | fire | embers | stars | rings | thread: [[bar, 0..1], …] }, straight lines in between
//   whale    [{ from, to }]: the bars in which it swims across
//   cut      { bar, at: [when each string snaps, on the film's clock] }
// Drawn in dots of about 3 px, like the LED screens. Nothing here flashes: one bolt a bar at most, and the film comes through makePicture, which limits it.
import { pixelText, textWidth } from '../../kit/pixel.js';
import { makePicture } from '../../kit/picture.js';

const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const dice = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };          // always the same for the same n
const along = (keys, bar) => {
  if (!keys?.length || bar < keys[0][0]) return 0;
  const i = keys.findLastIndex(k => k[0] <= bar), [b, v] = keys[i], next = keys[i + 1];
  return next ? mix(v, next[1], (bar - b) / (next[0] - b)) : v;
};
const FLAME = Array.from({ length: 37 }, (_, i) => { const k = i / 36; return [255 * clamp(k * 2.6), 235 * clamp(k * 1.9 - 0.55), 170 * clamp(k * 3 - 2.1), 255 * clamp(k * 1.7)]; });
// larger letters than the ones on the screens, 5 × 7: a row is two hex digits
const TALL = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110F',
  H: '1111111F111111', I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F', M: '111B1515111111', N: '11111915131111',
  O: '0E11111111110E', P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E',
  V: '11111111110A04', W: '11111115151B11', X: '11110A040A1111', Y: '11110A04040404', Z: '1F01020408101F', "'": '04040800000000',
};
const tall = word => [...word.toUpperCase()].flatMap((ch, n) => Array.from({ length: 7 }, (_, y) => parseInt((TALL[ch] ?? '00000000000000').slice(y * 2, y * 2 + 2), 16)).flatMap((bits, y) => [0, 1, 2, 3, 4].filter(x => bits & (16 >> x)).map(x => [n * 6 + x, y])));
const STRINGS = ['255,120,90', '255,175,90', '255,222,140', '255,236,190', '255,190,110', '255,130,100'];

export function makeProjector(studio, beam, { film = 'video1', calm = false } = {}) {
  const el = Object.assign(document.createElement('canvas'), { className: 'projector' });
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);
  const layer = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
  const g = el.getContext('2d'), draw = makePicture(), [small, sg] = layer(), [fire, fg] = layer();
  let frame = 0, last = 0, W = 0, H = 0, dot = 3, heat = null, burnt = 0, shown = 0, was = 0, font = false, lastLine = null;
  if ([...beam.lines ?? [], ...beam.titles ?? []].some(l => l.script)) {
    const face = new FontFace('hb-nastaliq', `url(${new URL('demos/fonts/NotoNastaliqUrdu.ttf', import.meta.url)})`, { weight: '400 700' });
    face.load().then(f => { document.fonts.add(f); font = true; }).catch(() => {});                          // without it the words stand in our letters only
  }
  const fit = () => {
    const r = devicePixelRatio || 1;
    dot = Math.max(2, Math.round(2.6 * r)) / r;
    W = Math.ceil(innerWidth / dot); H = Math.ceil(innerHeight / dot);
    el.width = W; el.height = H; el.style.width = `${W * dot}px`; el.style.height = `${H * dot}px`;
    fire.width = Math.ceil(W / 3); fire.height = 44; heat = new Float32Array(fire.width * fire.height);
  };
  addEventListener('resize', fit); fit();

  // ---- where things are, in dots ----
  const box = q => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && { x: r.left / dot, y: r.top / dot, w: r.width / dot, h: r.height / dot }; };
  // the demo's bar as it is heard, with the part in between
  const barNow = t => { const h = studio.beat.heard.findLast(x => x.t <= t); return h ? (h.s + Math.min(1, (t - h.t) / (15 / studio.tempo.value))) / 16 : 0; };

  // ---- the film, thrown large ----
  function picture(inst, pos, dt, amount, room) {
    const clip = inst.dev.clip, { p } = inst;
    if (small.width !== clip.w || small.height !== clip.h) { small.width = clip.w; small.height = clip.h; }
    const i = clamp(Math.floor(pos * clip.fps), 0, clip.n - 1);
    const out = draw(clip.data, i * clip.w * clip.h * 4, clip.w, clip.h, { light: p.light.value, pixels: Math.max(1, Math.round(p.pixels.value)), look: p.look.value, mirror: p.mirror.value, trails: p.trails.value }, dt);
    // light, not paint: what is dark in the film leaves the rack as it is
    const d = new Uint8ClampedArray(out.data);
    for (let k = 0; k < d.length; k += 4) d[k + 3] = Math.max(d[k], d[k + 1], d[k + 2]) ** 1.5 / 16 * amount;
    sg.putImageData(new ImageData(d, clip.w, clip.h), 0, 0);
    const s = Math.max(room.w / clip.w, room.h / clip.h), w = clip.w * s, h = clip.h * s;
    g.save(); g.beginPath(); g.rect(room.x, room.y, room.w, room.h); g.clip();
    g.imageSmoothingEnabled = true; g.drawImage(small, room.x + (room.w - w) / 2, room.y + (room.h - h) / 2, w, h);
    g.restore();
  }
  function red(k, room) {
    const c = g.createLinearGradient(0, room.y, 0, room.y + room.h);
    c.addColorStop(0, `rgba(190,14,22,${0.42 * k})`); c.addColorStop(0.55, `rgba(120,6,20,${0.2 * k})`); c.addColorStop(1, 'rgba(60,0,10,0)');
    g.fillStyle = c; g.fillRect(room.x, room.y, room.w, room.h);
  }
  // sand in the wind: long thin dashes, the near ones faster
  function dust(k, room, t) {
    for (let i = 0, n = Math.round(260 * k); i < n; i++) {
      const near = dice(i), v = 60 + 340 * near * near, x = room.x + room.w + 40 - ((t * v + dice(i + 500) * 4000) % (room.w + 80));
      const y = room.y + ((dice(i + 900) * room.h + Math.sin(t * 0.7 + i) * 9 + t * 7 + 20) % room.h);
      g.fillStyle = `rgba(${mix(190, 255, near) | 0},${mix(96, 190, near) | 0},${mix(52, 120, near) | 0},${0.2 + 0.5 * near})`;
      g.fillRect(Math.round(x), Math.round(y), 2 + Math.round(v / 26), near > 0.8 ? 2 : 1);
    }
  }
  // one bolt on the "one" of a bar, fading away over a beat
  function bolt(k, room, bar) {
    const n = Math.floor(bar), old = (bar - n) * 4;
    if (old > 1) return;
    const path = (x, y, down, seed) => { const pts = [[x, y]]; for (let i = 0; y < down && i < 40; i++) { x += (dice(seed + i) - 0.5) * 30; y += 7 + dice(seed + i + 50) * 13; pts.push([x, y]); } return pts; };
    const main = path(room.x + room.w * (0.15 + 0.7 * dice(n * 7.7)), room.y, room.y + room.h * (0.5 + 0.35 * dice(n)), n * 31);
    const fork = main[Math.floor(main.length / 2)], side = path(...fork, fork[1] + room.h * 0.2, n * 57), a = k * (1 - old) ** 1.6;
    for (const [pts, wide] of [[main, 1], [side, 0.5]]) for (const [w, c] of [[7, `rgba(150,110,255,${a * 0.22})`], [3, `rgba(205,185,255,${a * 0.5})`], [1, `rgba(255,255,255,${a})`]]) {
      g.strokeStyle = c; g.lineWidth = Math.max(1, w * wide); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    }
  }
  // strings across the rack. They swing when STRIKE is hit, and snap at their moments
  function strings(k, room, now, pos, cuts) {
    const hit = [...studio.inst.values()].find(i => i.type === 'strike')?.dev?.hits.findLast(h => h.t <= now), ring = hit ? Math.exp(-(now - hit.t) * 4.5) : 0, n = STRINGS.length;
    for (let i = 0; i < n; i++) {
      const x0 = room.x + room.w * (0.08 + 0.84 * i / (n - 1)), lean = (i - 2.5) * 5, gone = cuts?.[i] != null && pos >= cuts[i] ? pos - cuts[i] : -1, own = 0.4 + 0.6 * dice(i + Math.floor((hit?.t ?? 0) * 100));
      const part = (from, to) => {
        for (const [w, a] of [[3, 0.16], [1, 0.75]]) {
          g.strokeStyle = `rgba(${STRINGS[i]},${a * k * (gone < 0 ? 1 : Math.max(0, 1 - gone / 1.1))})`; g.lineWidth = w; g.beginPath();
          for (let q = 0; q <= 24; q++) {
            const u = q / 24, y = mix(from, to, u), swing = gone < 0 ? Math.sin(u * Math.PI) * ring * 7 * Math.sin(now * (46 + i * 7)) * own : Math.sin(u * 9 + gone * 22) * 12 * Math.exp(-gone * 2) * u;
            const x = x0 + lean * (y - room.y) / room.h + (calm ? 0 : swing);
            q ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          g.stroke();
        }
      };
      if (gone < 0) { part(room.y, room.y + room.h); continue; }
      const mid = room.y + room.h * (0.3 + 0.4 * dice(i + 3)), back = Math.min(1, gone * 2.2) ** 0.6;      // both ends spring back
      part(room.y, mix(mid, room.y + 20, back)); part(room.y + room.h, mix(mid, room.y + room.h - 20, back));
    }
  }
  // the snake round the VIDEO, as long as k says: at 1 it has its tail in its mouth
  function snake(k, b, t) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2 + 11, ry = b.h / 2 + 11, q = v => Math.sign(v) * Math.abs(v) ** 0.42;
    const at = u => { const a = (u + t * 0.035) * Math.PI * 2; return [cx + rx * q(Math.cos(a)), cy + ry * q(Math.sin(a))]; };
    // a step of the same length everywhere, or the corners would bunch up its scales
    const path = []; let [lx, ly] = at(0);
    for (let i = 0; i <= 900; i++) { const [x, y] = at(i / 900); if (i && Math.hypot(x - lx, y - ly) < 3.4) continue; path.push([x, y]); lx = x; ly = y; }
    const m = Math.round(path.length * k);
    for (let i = 0; i < m; i++) {
      const [x, y] = path[i], thick = 2 + 6.5 * Math.min(1, i / 60), band = Math.floor(i / 5) % 3, beat = 0.75 + 0.25 * Math.sin(i * 0.12 - t * 6);
      g.fillStyle = band === 0 ? `rgb(${250 * beat | 0},${196 * beat | 0},70)` : band === 1 ? `rgb(30,${168 * beat | 0},${140 * beat | 0})` : `rgb(14,${104 * beat | 0},${98 * beat | 0})`;
      g.beginPath(); g.arc(x, y, thick / 2 + 1, 0, 7); g.fill();
    }
    if (m < 8) return;
    const [x, y] = path[m - 1], [px, py] = path[m - 4], bite = k > 0.97 ? 0.1 : 0.35 + 0.2 * Math.sin(t * 5);
    g.save(); g.translate(x, y); g.rotate(Math.atan2(y - py, x - px));
    for (const side of [-1, 1]) {
      g.save(); g.rotate(bite * side);
      g.fillStyle = '#ffd86a'; g.beginPath(); g.moveTo(-5, 0); g.lineTo(-3, side * 7); g.lineTo(6, side * 6); g.lineTo(15, side * 1.5); g.lineTo(13, 0); g.fill();
      g.fillStyle = '#b3122a'; g.fillRect(1, side > 0 ? 3 : -5, 3, 3);
      g.restore();
    }
    g.restore();
  }
  // a fire along the bottom: every cell takes the heat from below and loses a little
  function flames(k, room, dt) {
    const w = fire.width, h = fire.height, cool = mix(5.5, 1.25, k);
    burnt = Math.min(0.1, burnt + dt);
    for (; burnt > 1 / 30; burnt -= 1 / 30) {
      for (let x = 0; x < w; x++) heat[(h - 1) * w + x] = k > 0.01 ? mix(24, 36, Math.random()) : 0;
      for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) heat[y * w + clamp(x - (Math.random() * 3 | 0) + 1, 0, w - 1)] = Math.max(0, heat[(y + 1) * w + x] - Math.random() * cool);
    }
    const pic = fg.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const c = FLAME[clamp(Math.round(heat[i]), 0, 36)]; pic.data.set(c, i * 4); pic.data[i * 4 + 3] = c[3] * 0.85; }
    fg.putImageData(pic, 0, 0);
    g.imageSmoothingEnabled = false; g.drawImage(fire, room.x, room.y + room.h - h * 3, room.w, h * 3);
  }
  function embers(k, room, t) {
    for (let i = 0, n = Math.round(150 * k); i < n; i++) {
      const long = room.h / (14 + 46 * dice(i + 70)), life = t / long + dice(i), age = life % 1, x = room.x + dice(i + 200 + Math.floor(life) * 13) * room.w + Math.sin(t * 1.6 + i) * 8;
      g.fillStyle = `rgba(255,${mix(210, 70, age) | 0},${mix(120, 20, age) | 0},${(1 - age) * (0.55 + 0.45 * Math.sin(t * 9 + i * 3))})`;
      const s = dice(i + 40) > 0.75 ? 2 : 1;
      g.fillRect(x | 0, room.y + room.h * (1 - age) | 0, s, s);
    }
  }

  // ---- space: stars, rings, a thread between the modules, a whale ----
  // stars flying towards you out of the middle; the stronger, the faster
  const far = Array.from({ length: 170 }, (_, i) => ({ a: dice(i) * 6.283, r: 0.06 + dice(i + 300), z: dice(i + 600) }));
  function stars(k, room, dt) {
    const cx = room.x + room.w / 2, cy = room.y + room.h * 0.45, big = Math.hypot(room.w, room.h) * 0.16;
    far.forEach((s, i) => {
      s.z -= dt * (0.05 + 0.5 * k * k);
      if (s.z < 0.06) s.z += 0.94;
      const at = z => [cx + Math.cos(s.a) * s.r * big / z, cy + Math.sin(s.a) * s.r * big / z], [x, y] = at(s.z), [x2, y2] = at(s.z + 0.012 + 0.07 * k * k);
      if (x < room.x || x > room.x + room.w || y < room.y || y > room.y + room.h) return;
      g.strokeStyle = `rgba(${i % 5 ? '255,236,214' : '120,226,255'},${clamp((1 - s.z) * 1.3) * Math.min(1, k * 1.6)})`; g.lineWidth = s.z < 0.3 ? 2 : 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(Math.max(room.x, Math.min(room.x + room.w, x2)), y2); g.stroke();
    });
  }
  const glow = (colour, size) => { const [c, q] = layer(); c.width = c.height = size; const r = q.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); colour.forEach(([s, v]) => r.addColorStop(s, v)); q.fillStyle = r; q.fillRect(0, 0, size, size); return c; };
  const bead = glow([[0, '#fff6c8'], [0.22, '#ffc93d'], [0.5, 'rgba(255,122,10,.55)'], [1, 'rgba(255,70,0,0)']], 32), knot = glow([[0, '#ffffff'], [0.25, '#8ff2ff'], [0.55, 'rgba(0,190,255,.5)'], [1, 'rgba(0,120,255,0)']], 32);
  // three rings of glowing beads, tilted and turning. They swell on every beat
  function rings(k, room, t, kick) {
    const cx = room.x + room.w / 2, cy = room.y + room.h * 0.46;
    g.save(); g.beginPath(); g.rect(room.x, room.y, room.w, room.h); g.clip(); g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 3; j++) {
      const r = room.w * (0.2 + 0.15 * j) * (1 + 0.035 * kick), flat = 0.3 + 0.16 * Math.sin(t * 0.23 + j * 0.9), lean = 0.28 * Math.sin(t * 0.17 + j * 2), n = 44 + j * 26, c = Math.cos(lean), s = Math.sin(lean);
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283 + t * (j % 2 ? -0.16 : 0.12), x = Math.cos(a) * r, y = Math.sin(a) * r * flat, near = 0.5 + 0.5 * Math.sin(a), size = (7 + 9 * dice(i + j * 100)) * (0.55 + 0.6 * near) * (1 + 0.55 * kick);
        g.globalAlpha = k * (0.22 + 0.5 * near); g.drawImage(bead, cx + x * c - y * s - size / 2, cy + x * s + y * c - size / 2, size, size);
      }
    }
    g.restore();
  }
  // a thread from module to module, a new one on every beat, and it weaves on as long as it is there
  function thread(k, room, bar, kick) {
    const spots = [...document.querySelectorAll('.case .dev')].map(d => { const r = d.getBoundingClientRect(); return [(r.left + r.width / 2) / dot, (r.top + r.height / 2) / dot]; }).filter(([, y]) => y > room.y - 60 && y < room.y + room.h + 60);
    if (spots.length < 2) return;
    const beat = bar * 4, n = Math.floor(beat), step = Math.min(1, (beat - n) * 1.7) ** 0.7, at = i => spots[((i * (spots.length > 4 && spots.length % 3 ? 3 : 1)) % spots.length + spots.length) % spots.length];
    g.save(); g.beginPath(); g.rect(room.x, room.y, room.w, room.h); g.clip(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = n - 9; i <= n; i++) {
      const [x0, y0] = at(i - 1), [x1, y1] = at(i), mx = (x0 + x1) / 2 + (y1 - y0) * 0.22 * (i % 2 ? 1 : -1), my = (y0 + y1) / 2 - (x1 - x0) * 0.22 * (i % 2 ? 1 : -1), end = i === n ? step : 1, old = k * (1 - (beat - i) / 10);
      for (const [w, c] of [[6, `rgba(0,150,255,${0.16 * old})`], [2.6, `rgba(40,215,255,${0.5 * old})`], [1, `rgba(225,252,255,${0.9 * old})`]]) {
        g.strokeStyle = c; g.lineWidth = w; g.beginPath();
        for (let q = 0; q <= 22; q++) { const u = q / 22 * end, v = 1 - u, x = v * v * x0 + 2 * v * u * mx + u * u * x1, y = v * v * y0 + 2 * v * u * my + u * u * y1; q ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
      const s = (i === n - 1 ? 30 + 26 * kick : 16) * (0.4 + 0.6 * old); g.globalAlpha = clamp(old * 1.2); g.drawImage(knot, x0 - s / 2, y0 - s / 2, s, s); g.globalAlpha = 1;
    }
    g.restore();
  }
  // the whale, drawn once in dots: facing left, with a city on its back whose windows are lit anew on every beat
  const WHALE = [236, 112];
  let body = null, windows = [];
  function build() {
    const [c, q] = layer(); [c.width, c.height] = WHALE;
    const fill = (colour, d) => { q.fillStyle = colour; q.fill(new Path2D(d)); };
    const back = x => 60 - 25 * Math.sin(clamp((x - 8) / 176) * Math.PI) ** 0.62;
    for (let x = 62, i = 0; x < 150; i++) {                 // the city
      const w = 5 + Math.floor(dice(i + 5) * 5), tall = 8 + 34 * Math.exp(-(((x - 104) / 24) ** 2)) * (0.65 + 0.5 * dice(i + 20)), top = back(x) - tall;
      q.fillStyle = i % 2 ? '#541018' : '#6d1720'; q.fillRect(x, top, w, tall + 8);
      q.fillStyle = '#92242c'; q.fillRect(x, top, 1, tall + 4);
      for (let y = Math.ceil(top) + 2; y < back(x) - 1; y += 3) for (let u = x + 2; u < x + w - 1; u += 2) windows.push([u, y]);
      x += w + (dice(i + 60) > 0.7 ? 2 : 0);
    }
    q.fillStyle = '#92242c'; q.fillRect(105, 2, 1, 16);
    fill('#7a161d', 'M6 63 Q22 40 62 35 Q118 29 156 47 Q176 57 194 57 Q206 50 226 33 Q226 50 206 61 Q220 70 230 88 Q208 80 190 67 Q168 76 128 86 Q70 98 30 84 Q10 76 6 63Z');
    q.globalCompositeOperation = 'source-atop';
    q.fillStyle = '#a8282e'; for (let i = 0; i < 9; i++) q.fillRect(20 + i * 6, 38 + i * 0.6, 150 - i * 12, 1);
    q.strokeStyle = '#4b0c14'; q.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) { q.beginPath(); q.moveTo(9 + i * 1.5, 67 + i * 2.5); q.quadraticCurveTo(50, 76 + i * 3.1, 96 - i * 3, 78 + i * 2.6); q.stroke(); }
    for (let y = 30; y < 100; y += 2) for (let x = y % 4 ? 0 : 1; x < 236; x += 2) if (dice(x * 3.1 + y * 7.7) > 0.78) { q.fillStyle = 'rgba(20,0,6,.35)'; q.fillRect(x, y, 1, 1); }      // rough, like stone
    q.globalCompositeOperation = 'source-over';
    fill('#5e1219', 'M74 80 Q66 96 48 109 Q80 106 100 82Z');
    q.fillStyle = '#ffd98a'; q.fillRect(40, 60, 3, 2);
    body = c;
  }
  function whale(k, room, bar, u) {
    if (!body) build();
    const [w, h] = WHALE, s = room.w * 0.72 / w, x0 = mix(room.x + room.w, room.x - w * s, u), y0 = room.y + room.h * 0.3 + Math.sin(bar * 1.57) * 8, n = Math.floor(bar * 4);
    const bend = x => Math.sin(bar * 3.14 - x / w * 3.4) * (1 + 13 * (x / w) ** 2);               // the tail does the swimming
    g.save(); g.beginPath(); g.rect(room.x, room.y, room.w, room.h); g.clip(); g.globalAlpha = k; g.imageSmoothingEnabled = false;
    for (let x = 0; x < w; x += 2) g.drawImage(body, x, 0, 2, h, x0 + x * s, y0 + bend(x) * s, 2 * s + 0.6, h * s);
    windows.forEach(([x, y], i) => { const lit = dice(i + n * 3.3); if (lit < 0.45) return; g.fillStyle = lit > 0.9 ? '#fff3c4' : '#ffbe4d'; g.fillRect(x0 + x * s, y0 + (y + bend(x)) * s, Math.max(1, s), Math.max(1, s)); });
    g.restore();
  }

  // ---- words ----
  // something dark behind them: the rack has white modules too
  const shade = (cx, cy, w, h, k) => {
    g.save(); g.translate(cx, cy); g.scale(w / 2, h / 2);
    const c = g.createRadialGradient(0, 0, 0.25, 0, 0, 1);
    c.addColorStop(0, `rgba(6,2,8,${0.8 * k})`); c.addColorStop(0.6, `rgba(6,2,8,${0.6 * k})`); c.addColorStop(1, 'rgba(6,2,8,0)');
    g.fillStyle = c; g.fillRect(-1, -1, 2, 2); g.restore();
  };
  // pixel letters with a dark edge. upto: how many words are sung, the last one in gold
  function row(words, upto, cx, y, scale, k) {
    scale = Math.max(1, Math.min(scale, Math.floor(W * 0.9 / textWidth(words.join(' ')))));
    let x = Math.round(cx - textWidth(words.join(' '), scale) / 2);
    g.globalAlpha = k;
    words.forEach((w, i) => {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) pixelText(g, w, x + dx, y + dy, scale, '#0a0408');
      pixelText(g, w, x, y, scale, i > upto ? '#8d7f86' : i === upto ? '#ffd23f' : '#fff3e2');
      x += (w.length + 1) * 4 * scale;
    });
    g.globalAlpha = 1;
  }
  // Nastaliq, written from right to left as it is sung, with light at the pen
  function script(line, n, part, cx, y, wide, k) {
    const all = line.script.join(' '), font = size => `600 ${size}px hb-nastaliq`; let size = 46;
    g.save(); g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
    g.font = font(size);
    let w = g.measureText(all).width;
    if (w > wide) { size *= wide / w; g.font = font(size); w = g.measureText(all).width; }
    const upTo = m => (m <= 0 ? 0 : g.measureText(line.script.slice(0, m).join(' ') + ' ').width), right = cx + w / 2, done = Math.min(w + 6, mix(upTo(n), upTo(n + 1), clamp(part * 1.15))), pen = right - done;
    g.globalAlpha = k;
    g.beginPath(); g.rect(pen, y - size * 2, done + size, size * 3.4); g.clip();
    g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#1a0408'; g.strokeText(all, right, y);
    g.fillStyle = '#fff1dc'; g.fillText(all, right, y);
    if (done < w) { const c = g.createLinearGradient(pen, 0, pen + 34, 0); c.addColorStop(0, '#ffb52e'); c.addColorStop(1, 'rgba(255,181,46,0)'); g.fillStyle = c; g.fillText(all, right, y); }
    g.restore();
    if (done < w && k > 0.5) { const py = y - size * 0.25, c = g.createRadialGradient(pen, py, 0, pen, py, 13); c.addColorStop(0, 'rgba(255,214,120,.85)'); c.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = c; g.fillRect(pen - 14, py - 14, 28, 28); }
  }
  // one word, as large as the rack is wide, made of round dots. age: seconds since it was sung
  function large(word, age, long, cx, y, wide, k) {
    const long_ = word.length * 6 - 1, scale = Math.min(12, wide / long_), pop = calm ? 1 : 1 + 0.16 * Math.exp(-age * 16), cells = tall(word);
    g.save(); g.translate(cx, y + scale * 3.5); g.scale(pop, pop); g.globalAlpha = k * clamp((long - age) / 0.12);
    for (const [r, c, off] of [[0.66, '#14040a', 0], [0.5, '#e0182c', 0.16], [0.46, '#fff1dc', 0]]) {
      g.fillStyle = c; g.beginPath();
      for (const [px, py] of cells) { const x = scale * (px - long_ / 2 + 0.5 + off), yy = scale * (py - 3 + off); g.moveTo(x + r * scale, yy); g.arc(x, yy, r * scale, 0, 7); }
      g.fill();
    }
    g.restore();
  }
  function speak(line, s, room, k) {
    const cx = room.x + room.w / 2, low = room.y + room.h * 0.74, { at } = line, n = at.findLastIndex(x => x <= s), from = at[n] ?? line.from, part = clamp((s - from) / Math.max(0.12, Math.min(0.9, (at[n + 1] ?? line.to) - from)));
    if (line.script) {
      shade(cx, low + 2, room.w * 1.02, 190, k);
      if (font) script(line, n, part, cx, low, room.w * 0.86, k);
      row(line.say, n, cx, low + 34, 2, k);
      if (line.means) row([line.means], 1, cx, low + 51, 1, k);
      return;
    }
    shade(cx, low + 22, room.w * 0.95, 70, k); row(line.say, n, cx, low + 16, 2, k);
    const b = line.big?.findLast(i => at[i] <= s);
    if (b == null) return;
    const next = line.big.find(i => at[i] > at[b]), long = Math.min(1.4, (next != null ? at[next] : line.to) - at[b]);
    if (s - at[b] < long) large(line.say[b].replace(/[^\w']/g, ''), s - at[b], long, cx, room.y + room.h * [0.1, 0.16, 0.06][b % 3], room.w * 0.94, k);
  }

  function paint(now) {
    frame = requestAnimationFrame(paint);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
    const ac = studio.ac, room = box('#rackwrap');
    if (!ac || !room) return;
    room.h = Math.min(room.h, H - room.y);
    const t = ac.currentTime - (ac.outputLatency || 0), bar = barNow(t), clock = now / 1000, inst = studio.inst.get(film), dev = inst?.dev, rolls = !!dev?.clip && !!inst.p.play.value, pos = rolls ? dev.heard() : -1;
    const fx = name => along(beam.fx[name], bar), on = (name, fn) => { const k = fx(name); if (k > 0.01) fn(k); };
    const kick = Math.exp(-(bar * 4 % 1) * 5);               // 1 on the beat, then down
    if (rolls) on('film', k => picture(inst, pos, dt, k * (calm ? 0.5 : 1), room));
    on('red', k => red(k, room));
    if (!calm) {
      on('stars', k => stars(k, room, dt));
      on('rings', k => rings(k, room, clock, kick));
      on('dust', k => dust(k, room, clock));
      on('bolt', k => bolt(k, room, bar));
      if (fx('fire') > 0.01 || heat.some(v => v > 0.5)) flames(fx('fire'), room, dt);
      on('embers', k => embers(k, room, clock));
    }
    on('strings', k => strings(k, room, t, pos, beam.cut && bar >= beam.cut.bar ? beam.cut.at : null));
    on('thread', k => thread(k, room, bar, calm ? 0 : kick));
    for (const p of beam.whale ?? []) if (bar >= p.from && bar < p.to) whale(1, room, calm ? p.from : bar, calm ? 0.5 : (bar - p.from) / (p.to - p.from));
    on('snake', k => { const b = box(`.dev[data-id="${film}"]`); if (b) snake(k, b, calm ? 0 : clock); });
    // the words last, on top. When the film stops in the middle of a line, it fades
    const line = rolls ? beam.lines?.findLast(l => pos >= l.from - 0.06 && pos < l.to) : null;
    shown = clamp(shown + (line ? dt / 0.12 : -dt / 0.25));
    if (line) { lastLine = line; was = pos; }
    if (lastLine && shown > 0) speak(lastLine, was, room, shown * clamp((lastLine.to - was) / 0.2));
    for (const l of beam.titles ?? []) if (bar >= l.bar && bar < l.to) {
      const k = clamp(Math.min(bar - l.bar, l.to - bar) * 3), sec = 240 / studio.tempo.value;
      if (l.big) large(l.big, (bar - l.bar) * sec, 99, room.x + room.w / 2, room.y + room.h * 0.4, room.w * 0.8, k);
      else speak({ ...l, from: l.bar * sec, to: l.to * sec, at: l.at.map(a => a * sec) }, bar * sec, room, k);
    }
  }
  frame = requestAnimationFrame(paint);
  return { stop() { cancelAnimationFrame(frame); removeEventListener('resize', fit); el.remove(); } };
}
