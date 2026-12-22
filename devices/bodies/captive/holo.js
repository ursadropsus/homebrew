// The head in CAPTIVE's cell (head.json, modelled by head.py), lit by hand into a coarse picture like the one in SINGER's box, but this one sits in the dark. `s` says what it does:
//   jaw, front, high, tip, shut, round: the mouth, 0..1 · glow: how loud · turn, nod: radians · near: how close to the bars, 0..1 · blink 0..1 · voice: 0..2 (its colour) · torn: 0..1 · power 0..1 · calm
const H = await (await fetch(new URL('head.json', import.meta.url))).json();
const N = H.v.length / 5, T = H.f.length / 4, CELL = 1.6, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), dice = i => { const x = Math.sin(i * 91.7 + 4.3) * 24634.6; return x - Math.floor(x); }, CHANCE = Float32Array.from({ length: T }, (_, i) => dice(i));
const LIGHT = [[255, 178, 92], [116, 214, 255], [150, 232, 120]], EYES = [[255, 226, 150], [255, 74, 60], [226, 255, 130]];

export function prisoner() {
  const lo = document.createElement('canvas'), lx = lo.getContext('2d'), P = new Float32Array(N * 3), order = Array.from({ length: T }, (_, i) => i), deep = new Float32Array(T), tint = [...LIGHT[0]], eye = [...EYES[0]]; let drawn = 0, tear = 0, next = 0, bands = [];
  function head(s) {
    const w = lo.width, h = lo.height, v = H.v, f = H.f, k = h * (0.33 + 0.1 * s.near), cy = Math.cos(s.turn), sy = Math.sin(s.turn), cn = Math.cos(s.nod), sn = Math.sin(s.nod), dim = 0.24 + 0.3 * s.near + 0.55 * s.glow;
    for (let j = 0; j < 3; j++) { tint[j] += (LIGHT[s.voice][j] - tint[j]) * 0.15; eye[j] += (EYES[s.voice][j] - eye[j]) * 0.15; }
    for (let i = 0; i < N; i++) {
      let x = v[i * 5], y = v[i * 5 + 1], z = v[i * 5 + 2]; const jw = v[i * 5 + 3], lip = v[i * 5 + 4], la = Math.abs(lip);
      if (lip) { y -= lip * (0.026 * s.shut + 0.018 * s.round); x *= 1 - 0.42 * s.round * la; z += 0.09 * s.round * la; }
      if (jw) { const a = s.jaw * 0.24 * jw, ca = Math.cos(a), sa = Math.sin(a), dy = y + 0.1, dz = z + 0.05; y = -0.1 + dy * ca - dz * sa - 0.17 * s.jaw * jw; z = -0.05 + dy * sa + dz * ca; }
      y += 0.12; const t = clamp((y + 1.05) / 0.35) ** 2, X = x * (1 - t + t * cy) + z * t * sy, Z0 = z * (1 - t + t * cy) - x * t * sy, Y = y * (1 - t + t * cn) - Z0 * t * sn, Z = Z0 * (1 - t + t * cn) + y * t * sn, far = 4.2 / (4.2 - Z);
      P[i * 3] = w * (0.5 + s.sway) + X * k * far; P[i * 3 + 1] = h * 0.52 - Y * k * far; P[i * 3 + 2] = Z;
    }
    for (let i = 0; i < T; i++) deep[i] = P[f[i * 4] * 3 + 2] + P[f[i * 4 + 1] * 3 + 2] + P[f[i * 4 + 2] * 3 + 2]; order.sort((a, b) => deep[a] - deep[b]);
    lx.clearRect(0, 0, w, h); lx.lineWidth = 0.7; lx.lineJoin = 'round'; const [cr, cg, cb] = tint, q = (l, a = 1) => `rgba(${cr * l | 0}, ${cg * l | 0}, ${cb * l | 0}, ${a})`;
    for (const i of order) {
      const a = f[i * 4] * 3, b = f[i * 4 + 1] * 3, c = f[i * 4 + 2] * 3, part = f[i * 4 + 3], ax = P[a], ay = P[a + 1], bx = P[b] - ax, by = P[b + 1] - ay, ex = P[c] - ax, ey = P[c + 1] - ay, facing = by * ex - bx * ey; if (facing <= 0) continue;
      lx.beginPath(); lx.moveTo(ax, ay); lx.lineTo(P[b], P[b + 1]); lx.lineTo(P[c], P[c + 1]); lx.closePath(); const bz = (P[b + 2] - P[a + 2]) * k, ez = (P[c + 2] - P[a + 2]) * k, nx = -(by * ez - bz * ey), ny = -(bz * ex - bx * ez), l = Math.hypot(nx, ny, facing) || 1, nz = facing / l;
      // one lamp from above and to the side, a little from below when it speaks
      const lit = clamp((-0.62 * nx - 0.5 * ny) / l + 0.35 * nz), low = clamp(0.8 * ny / l + 0.3 * nz) * s.glow, rim = (1 - nz) ** 2, L = clamp(0.06 + (lit * lit * 1.05 + rim * 0.22) * dim + low * 0.4);
      if (part === 1) { const e = 1 - s.blink; lx.fillStyle = `rgba(${eye[0] | 0}, ${eye[1] | 0}, ${eye[2] | 0}, ${(0.35 + 0.65 * Math.max(s.glow, s.near * 0.7)) * e + 0.02})`; lx.fill(); continue; }
      if (part === 5) { const m = clamp(0.1 + lit * 0.8 + rim * 0.2) * (0.5 + 0.5 * dim); lx.fillStyle = `rgb(${176 * m | 0}, ${132 * m | 0}, ${104 * m | 0})`; lx.fill(); lx.strokeStyle = 'rgba(0, 0, 0, .5)'; lx.stroke(); continue; }
      if (part >= 2) { lx.fillStyle = part === 4 ? `rgba(200, 80, 70, ${0.3 + 0.4 * lit})` : `rgba(236, 226, 200, ${0.25 + 0.5 * lit})`; lx.fill(); continue; }
      if (CHANCE[i] < s.torn * 0.12) { lx.fillStyle = q(0.9, 0.5); lx.fillRect(ax, ay, 1.4, 1.4); continue; }      // missing pieces
      lx.fillStyle = q(L); lx.fill(); if (rim > 0.12 || i % 4 === 0) { lx.strokeStyle = q(1, 0.05 + 0.2 * rim * dim + 0.1 * s.glow); lx.stroke(); }
    }
    lx.globalCompositeOperation = 'destination-out'; const fade = lx.createLinearGradient(0, h * 0.86, 0, h); fade.addColorStop(0, 'rgba(0, 0, 0, 0)'); fade.addColorStop(1, 'rgba(0, 0, 0, .8)'); lx.fillStyle = fade; lx.fillRect(0, h * 0.86, w, h * 0.14); lx.fillStyle = 'rgba(0, 0, 0, .28)'; for (let y = 0; y < h; y += 2) lx.fillRect(0, y, w, 1); lx.globalCompositeOperation = 'source-over';
  }
  // the wall behind it, and the days it has counted there
  function wall(cx, w, h, k, s) {
    cx.fillStyle = '#060707'; cx.fillRect(0, 0, w, h); const [cr, cg, cb] = tint, g = cx.createRadialGradient(w * 0.42, h * 0.3, 0, w * 0.42, h * 0.3, h * 0.75), a = (0.13 + 0.16 * s.glow) * (0.35 + 0.65 * s.power); g.addColorStop(0, `rgba(${cr * 0.75 | 0}, ${cg * 0.7 | 0}, ${cb * 0.7 | 0}, ${a})`); g.addColorStop(1, 'rgba(0, 0, 0, 0)'); cx.fillStyle = g; cx.fillRect(0, 0, w, h);
    cx.strokeStyle = `rgba(210, 205, 190, ${0.1 + 0.16 * s.glow})`; cx.lineWidth = 1.2 * k; cx.lineCap = 'round'; cx.beginPath();
    for (let n = 0; n < 44; n++) { const five = Math.floor(n / 5), i = n % 5, x = (14 + (five % 5) * 51 + i * 7) * k, y = (five < 5 ? 14 : 262) * k + dice(five) * 6 * k, d = (dice(n + 50) - 0.5) * 3 * k; if (i < 4) { cx.moveTo(x + d, y); cx.lineTo(x, y + 21 * k); } else { cx.moveTo(x - 33 * k, y + 17 * k); cx.lineTo(x + d, y + 4 * k); } } cx.stroke();
  }
  return (cx, w, h, k, s, now) => {
    const W = Math.round(w / k / CELL), Hh = Math.round(h / k / CELL); if (lo.width !== W || lo.height !== Hh) { lo.width = W; lo.height = Hh; drawn = 0; } if (now - drawn > 33) { drawn = now; head(s); }
    const bad = Math.max(s.torn, s.voice === 1 ? 0.45 : 0); if (!s.calm && bad > 0.2 && s.power > 0.5 && now > next) { tear = now + 60 + 130 * Math.random(); next = tear + 340 + 4200 * (1 - bad) * (0.2 + Math.random()); bands = Array.from({ length: 2 + Math.round(3 * bad) }, () => [Math.floor(Math.random() * Hh), 2 + Math.floor(Math.random() * 10), Math.round((Math.random() - 0.5) * 26 * bad)]); }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.imageSmoothingEnabled = true; wall(cx, w, h, k, s); cx.imageSmoothingEnabled = false; const px = w / W;
    if (s.voice === 2) { cx.globalAlpha = 0.16 + 0.16 * s.glow; const z = 1.42; cx.drawImage(lo, (w - w * z) / 2 - w * 0.1, h * (1 - z) * 0.42, w * z, h * z); }      // the bigger one
    cx.globalAlpha = 0.45 + 0.55 * s.power; cx.drawImage(lo, 0, 0, w, h); if (now < tear) for (const [y, n, dx] of bands) cx.drawImage(lo, 0, y, W, n, dx * px, y * px, w, n * px); cx.globalAlpha = 1; cx.imageSmoothingEnabled = true;
  };
}
