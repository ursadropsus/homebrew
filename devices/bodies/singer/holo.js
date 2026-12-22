// The head in SINGER's box: a few hundred facets (head.json, modelled by head.py) lit by hand into a coarse picture, thirty times a second,
// then thrown into the box as a hologram: scan lines, ghosts, tears. No WebGL. `s` says what the voice does:
//   jaw, front, high, tip (tongue), shut, round (lips): 0..1 · glow: how loud · turn, nod: radians · size, machine, breath, glitch, choir: the knobs · power 0..1 · calm
const H = await (await fetch(new URL('head.json', import.meta.url))).json();
const N = H.v.length / 5, T = H.f.length / 4, CELL = 1.5, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const dice = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, CHANCE = Float32Array.from({ length: T }, (_, i) => dice(i));
const PART = new Uint8Array(N); for (let i = 0; i < T; i++) for (let j = 0; j < 3; j++) PART[H.f[i * 4 + j]] = H.f[i * 4 + 3];

export function hologram() {
  const lo = document.createElement('canvas'), lx = lo.getContext('2d'), P = new Float32Array(N * 3), order = Array.from({ length: T }, (_, i) => i), deep = new Float32Array(T);
  let drawn = 0, tear = 0, nextTear = 0, bands = [];

  function head(s, now) {
    const w = lo.width, h = lo.height, v = H.v, f = H.f, k = h * 0.375 * (0.9 + 0.16 * s.size), cy = Math.cos(s.turn), sy = Math.sin(s.turn), cn = Math.cos(s.nod), sn = Math.sin(s.nod), grid = s.machine * 0.085, chin = 1 + (s.size - 0.45) * 0.3;
    for (let i = 0; i < N; i++) {
      let x = v[i * 5], y = v[i * 5 + 1], z = v[i * 5 + 2]; const jw = v[i * 5 + 3], lip = v[i * 5 + 4], la = Math.abs(lip), part = PART[i];
      if (part === 4) { y += (s.high - 0.4) * 0.12 + (z > 0.42 ? s.tip * 0.09 : 0); z += (s.front - 0.5) * 0.12; }
      if (lip) { y -= lip * (0.026 * s.shut + 0.018 * s.round); x *= 1 - 0.42 * s.round * la; z += 0.09 * s.round * la; }
      if (jw) { const a = s.jaw * 0.24 * jw, ca = Math.cos(a), sa = Math.sin(a), dy = y + 0.1, dz = z + 0.05; y = -0.1 + dy * ca - dz * sa - 0.17 * s.jaw * jw; z = -0.05 + dy * sa + dz * ca; }
      if (y < 0) y *= chin; y += 0.12;
      if (grid > 0.003) { x = Math.round(x / grid) * grid; y = Math.round(y / grid) * grid; z = Math.round(z / grid) * grid; }
      const body = clamp((y + 1.05) / 0.35), t = body * body, X = x * (1 - t + t * cy) + z * t * sy, Z0 = z * (1 - t + t * cy) - x * t * sy, Y = y * (1 - t + t * cn) - Z0 * t * sn, Z = Z0 * (1 - t + t * cn) + y * t * sn, far = 4.2 / (4.2 - Z);
      P[i * 3] = w / 2 + X * k * far; P[i * 3 + 1] = h * 0.5 - Y * k * far; P[i * 3 + 2] = Z;
    }
    for (let i = 0; i < T; i++) deep[i] = P[f[i * 4] * 3 + 2] + P[f[i * 4 + 1] * 3 + 2] + P[f[i * 4 + 2] * 3 + 2];
    order.sort((a, b) => deep[a] - deep[b]);
    lx.clearRect(0, 0, w, h); lx.lineWidth = 0.7; lx.lineJoin = 'round';
    for (const i of order) {
      const a = f[i * 4] * 3, b = f[i * 4 + 1] * 3, c = f[i * 4 + 2] * 3, part = f[i * 4 + 3], ax = P[a], ay = P[a + 1], bx = P[b] - ax, by = P[b + 1] - ay, ex = P[c] - ax, ey = P[c + 1] - ay;
      const facing = by * ex - bx * ey; if (facing <= 0) continue;
      lx.beginPath(); lx.moveTo(ax, ay); lx.lineTo(P[b], P[b + 1]); lx.lineTo(P[c], P[c + 1]); lx.closePath();
      const bz = (P[b + 2] - P[a + 2]) * k, ez = (P[c + 2] - P[a + 2]) * k, nx = -(by * ez - bz * ey), ny = -(bz * ex - bx * ez), l = Math.hypot(nx, ny, facing) || 1, nz = facing / l;
      const lit = clamp((-0.45 * nx - 0.55 * ny) / l + 0.62 * nz), rim = (1 - nz) ** 2, g = 0.75 + 0.25 * s.glow;
      if (part === 1) { lx.fillStyle = `rgba(255, ${70 + 90 * s.glow}, ${80 + 60 * s.glow}, ${0.55 + 0.45 * s.glow})`; lx.fill(); continue; }
      if (part === 2 || part === 3) { lx.fillStyle = `rgba(225, 255, 255, ${0.35 + 0.5 * lit})`; lx.fill(); continue; }
      if (part === 4) { lx.fillStyle = `rgba(255, ${100 + 70 * lit}, 120, ${0.4 + 0.4 * lit})`; lx.fill(); continue; }
      if (CHANCE[i] < s.breath * 0.75 - 0.1) { lx.fillStyle = `rgba(150, 240, 255, ${0.3 + 0.5 * lit})`; lx.fillRect(ax, ay + (s.calm ? 0 : Math.sin(now / 300 + i) * s.breath * 3), 1.2, 1.2); continue; }      // it comes apart into dust
      lx.fillStyle = `rgba(${12 + 120 * lit * lit + 60 * rim}, ${46 + 175 * lit * g + 50 * rim}, ${72 + 168 * lit * g + 60 * rim}, .86)`; lx.fill();
      if (rim > 0.04 || i % 3 === 0) { lx.strokeStyle = `rgba(150, 245, 255, ${0.1 + 0.28 * rim + 0.12 * s.glow})`; lx.stroke(); }
    }
    // it has no end below: it fades into the beam
    lx.globalCompositeOperation = 'destination-out'; const fade = lx.createLinearGradient(0, h * 0.8, 0, h * 0.97); fade.addColorStop(0, 'rgba(0, 0, 0, 0)'); fade.addColorStop(1, '#000'); lx.fillStyle = fade; lx.fillRect(0, h * 0.8, w, h * 0.2);
    lx.fillStyle = 'rgba(0, 0, 0, .32)'; for (let y = 0; y < h; y += 2) lx.fillRect(0, y, w, 1);
    lx.globalCompositeOperation = 'source-over';
  }

  function room(cx, w, h, s) {
    const l = w * 0.16, r = w - l, t = h * 0.1, b = h * 0.84, on = 0.25 + 0.75 * s.power;
    cx.fillStyle = '#03090e'; cx.fillRect(0, 0, w, h);
    const back = cx.createRadialGradient(w / 2, h * 0.5, 0, w / 2, h * 0.5, w * 0.6); back.addColorStop(0, `rgba(22, 84, 108, ${0.5 * on})`); back.addColorStop(1, 'rgba(6, 20, 28, 0)'); cx.fillStyle = back; cx.fillRect(0, 0, w, h);
    cx.strokeStyle = `rgba(90, 200, 225, ${0.2 * on})`; cx.lineWidth = Math.max(1, w / 200); cx.beginPath(); cx.rect(l, t, r - l, b - t);
    for (const [x, y, X, Y] of [[0, 0, l, t], [w, 0, r, t], [0, h, l, b], [w, h, r, b]]) { cx.moveTo(x, y); cx.lineTo(X, Y); }
    for (let i = 1; i < 6; i++) { const q = i / 6; cx.moveTo(w * q, h); cx.lineTo(l + (r - l) * q, b); cx.moveTo(l + (r - l) * q, b); cx.lineTo(l + (r - l) * q, t); cx.moveTo(l, t + (b - t) * q); cx.lineTo(r, t + (b - t) * q); }
    for (const q of [0.35, 0.65]) { const x = l * q, y = h - (h - b) * q; cx.moveTo(x, y); cx.lineTo(w - x, y); cx.lineTo(w - x, t * q); cx.lineTo(x, t * q); cx.closePath(); }
    cx.stroke();
    // the lens in the floor and its beam
    cx.globalCompositeOperation = 'lighter'; const y = h * 0.925, beam = cx.createLinearGradient(0, y, 0, h * 0.1), p = s.power * (0.65 + 0.35 * s.glow); beam.addColorStop(0, `rgba(80, 215, 245, ${0.42 * p})`); beam.addColorStop(0.5, `rgba(50, 160, 200, ${0.1 * p})`); beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    cx.fillStyle = beam; cx.beginPath(); cx.moveTo(w * 0.36, y); cx.lineTo(w * 0.06, h * 0.1); cx.lineTo(w * 0.94, h * 0.1); cx.lineTo(w * 0.64, y); cx.fill();
    for (const [q, a] of [[0.17, 0.25], [0.125, 0.5], [0.06, 1]]) { cx.fillStyle = `rgba(120, 235, 255, ${a * (0.12 + 0.6 * p)})`; cx.beginPath(); cx.ellipse(w / 2, y, w * q, w * q * 0.2, 0, 0, 7); cx.fill(); }
    cx.globalCompositeOperation = 'source-over';
  }

  return (cx, w, h, k, s, now) => {
    const W = Math.round(w / k / CELL), Hh = Math.round(h / k / CELL); if (lo.width !== W || lo.height !== Hh) { lo.width = W; lo.height = Hh; drawn = 0; }
    if (now - drawn > 1000 / (30 - 18 * s.machine)) { drawn = now; head(s, now); }
    // a tear now and then, more of them with GLITCH (never more than three a second)
    if (!s.calm && s.power > 0.5 && now > nextTear) { tear = now + 70 + 160 * Math.random() * (0.5 + s.glitch); nextTear = tear + 330 + (300 + 5200 * (1 - s.glitch) ** 2) * (0.2 + Math.random()); bands = Array.from({ length: 2 + Math.round(4 * s.glitch) }, () => [Math.floor(Math.random() * Hh), 2 + Math.floor(Math.random() * 11), Math.round((Math.random() - 0.5) * (10 + 26 * s.glitch))]); }
    const torn = now < tear;
    cx.setTransform(1, 0, 0, 1, 0, 0); room(cx, w, h, s); cx.imageSmoothingEnabled = false;
    const px = w / W, a = 0.16 + 0.84 * s.power, bob = s.calm ? 0 : Math.round(Math.sin(now / 900) * 1.2) * px;
    if (s.choir > 0.02) for (const d of [-1, 1]) { const z = 0.82, dx = d * s.choir * w * 0.27; cx.globalAlpha = a * (0.18 + 0.4 * s.choir); cx.drawImage(lo, (w - w * z) / 2 + dx, h * (1 - z) * 0.55 + bob, w * z, h * z); }
    cx.globalAlpha = a; cx.drawImage(lo, 0, bob, w, h);
    cx.globalCompositeOperation = 'lighter'; const split = torn ? 3 : 1; cx.globalAlpha = a * (torn ? 0.2 : 0.13); cx.drawImage(lo, -split * px, bob, w, h); cx.drawImage(lo, split * px, bob, w, h);
    if (torn) { cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = a; for (const [y, n, dx] of bands) cx.drawImage(lo, 0, y, W, n, dx * px, y * px + bob, w, n * px); }
    cx.globalCompositeOperation = 'lighter';
    if (!s.calm) { const y = (now / 26) % (h * 1.4) - h * 0.2; const g = cx.createLinearGradient(0, y - 14 * k, 0, y + 14 * k); g.addColorStop(0, 'rgba(90, 210, 240, 0)'); g.addColorStop(0.5, `rgba(90, 210, 240, ${0.1 * s.power})`); g.addColorStop(1, 'rgba(90, 210, 240, 0)'); cx.globalAlpha = 1; cx.fillStyle = g; cx.fillRect(0, y - 14 * k, w, 28 * k); }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.imageSmoothingEnabled = true;
  };
}
