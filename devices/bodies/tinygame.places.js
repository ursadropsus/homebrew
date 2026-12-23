// What is behind the bottles of TINY GAME: a small place per written tune (the order of WORLDS in ../tinytunes.js), in the screen's own pixels.
// still(cx, W, H, floor) paints what doesn't move, once a level; move(cx, W, H, floor, q) what does, every frame: q = { pos: 16ths (0 when stopped), ms, beat: 1 on the beat and falling, calm }.
// Kept darker than the sand, so the bottles stay in front.
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const luck = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// a sky in a few colours, mixed with a pattern of dots as on an old machine
function sky(cx, w, h, stops) {
  const list = stops.map(hex); for (let y = 0; y < h; y++) { const at = y / h * (list.length - 1) * 3, k = Math.floor(at), f = at - k; for (let x = 0; x < w; x++) { const s = Math.min(k + (f > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? 1 : 0), (list.length - 1) * 3), i = Math.min(list.length - 2, Math.floor(s / 3)), t = s / 3 - i; cx.fillStyle = `rgb(${list[i].map((v, c) => Math.round(v + (list[i + 1][c] - v) * t))})`; cx.fillRect(x, y, 1, 1); } }
}
const disc = (cx, x, y, r, c) => { cx.fillStyle = c; for (let j = -r; j <= r; j++) { const k = Math.round(Math.sqrt(r * r - j * j)); cx.fillRect(Math.round(x - k), Math.round(y + j), k * 2, 1); } };
const hills = (cx, w, floor, y, tall, seed, c) => { cx.fillStyle = c; for (let x = 0; x < w; x++) { const v = Math.round(y - tall * (0.5 + 0.3 * Math.sin(x / 31 + seed) + 0.2 * Math.sin(x / 13 + seed * 2.3))); cx.fillRect(x, v, 1, floor - v); } };
const town = (cx, w, floor, seed, low, high, c, lit) => { for (let x = -3, k = 0; x < w; k++) { const wide = 13 + Math.floor(luck(k + seed) * 17), tall = low + Math.floor(luck(k + seed + 50) * (high - low)); cx.fillStyle = c; cx.fillRect(x, floor - tall, wide - 1, tall); if (luck(k + seed + 9) < 0.3) cx.fillRect(x + (wide >> 1), floor - tall - 7, 1, 7); if (lit) for (let j = 4; j < tall - 3; j += 5) for (let i = 2; i < wide - 4; i += 4) if (luck(k * 31 + j * 7 + i + seed) < 0.34) { cx.fillStyle = lit; cx.fillRect(x + i, floor - tall + j, 2, 2); } x += wide; } };
const dots = (cx, w, h, n, seed, c) => { cx.fillStyle = c; for (let i = 0; i < n; i++) cx.fillRect(Math.floor(luck(i + seed) * w), Math.floor(luck(i + seed + 300) * h), 1, 1); };

export const PLACES = [
  { // morning: the sun comes up behind hills, birds go by
    still(cx, w, h, f) { sky(cx, w, f, ['#1d1b45', '#4b2a5e', '#8f4560', '#c9705a']); hills(cx, w, f, f - 22, 34, 1, '#3a2450'); },
    move(cx, w, h, f, { pos, ms, beat, calm }) { disc(cx, w * 0.72, f - 46, 17 + (calm ? 0 : Math.round(beat * 2)), '#ffb86b'); disc(cx, w * 0.72, f - 46, 13, '#ffd896'); hills(cx, w, f, f - 6, 26, 4, '#281a3e'); if (calm) return; cx.fillStyle = '#2a1c40'; for (let i = 0; i < 4; i++) { const x = (ms / 70 + i * 13) % (w + 60) - 30, y = 32 + i * 5 + Math.sin(ms / 500 + i) * 3, up = Math.floor(ms / 160 + i) & 1; cx.fillRect(x | 0, y | 0, 2, 1); cx.fillRect((x | 0) - 2, (y | 0) - (up ? 1 : -1), 2, 1); cx.fillRect((x | 0) + 2, (y | 0) - (up ? 1 : -1), 2, 1); } },
  },
  { // arcade: a grid that rolls towards you
    still(cx, w, h, f) { sky(cx, w, f, ['#0a0820', '#160d38', '#341458']); dots(cx, w, f - 60, 60, 5, '#6a5cc0'); },
    move(cx, w, h, f, { pos, ms, beat, calm }) { const y0 = f - 48; cx.fillStyle = beat > 0.5 && !calm ? '#c23cae' : '#8d2c8c'; cx.fillRect(0, y0, w, 1); const go = calm ? 0 : (pos / 4) % 1; for (let i = 0; i < 7; i++) { const k = ((i + go) / 7) ** 2; cx.fillRect(0, Math.round(y0 + k * 48), w, 1); } for (let i = -12; i <= 12; i++) for (let y = 0; y < 48; y += 1) cx.fillRect(Math.round(w / 2 + i * (7 + y * 0.72)), y0 + y, 1, 1);
      const A = ['..#..#..', '.######.', '##.##.##', '########', calm || Math.floor(pos / 4) & 1 ? '.#....#.' : '#.#..#.#']; cx.fillStyle = '#5148a8'; for (let k = 0; k < 6; k++) A.forEach((r, j) => { for (let i = 0; i < 8; i++) if (r[i] === '#') cx.fillRect(38 + k * 36 + (calm ? 0 : (Math.floor(pos / 4) % 8 < 4 ? Math.floor(pos / 4) % 4 : 4 - Math.floor(pos / 4) % 4) * 3) + i, 28 + j, 1, 1); }); },
  },
  { // rain: a town under clouds
    still(cx, w, h, f) { sky(cx, w, f, ['#141c33', '#20304c', '#33495f']); town(cx, w, f, 3, 26, 62, '#1b2840', '#b99a55'); town(cx, w, f, 40, 10, 30, '#121b2e'); },
    move(cx, w, h, f, { ms, calm }) { cx.fillStyle = '#6f93b8'; for (let i = 0; i < 70; i++) { const y = calm ? luck(i) * f : (luck(i) * f + ms * (0.13 + luck(i + 9) * 0.08)) % f, x = (luck(i + 77) * w - y * 0.12 + w) % w; cx.fillRect(x | 0, y | 0, 1, 4); } cx.fillStyle = '#28344e'; for (let k = 0; k < 6; k++) { const x = (k * 57 + (calm ? 0 : ms / 260)) % (w + 70) - 60; for (const [dx, dy, a] of [[0, 4, 50], [6, 0, 34], [14, -4, 18]]) cx.fillRect((x + dx) | 0, 17 + dy + (k % 3) * 5, a, 5); } },
  },
  { // parade: bunting, a striped tent
    still(cx, w, h, f) { sky(cx, w, f, ['#2a1140', '#5a1c4c', '#8c2f4a']); for (let x = 0; x < w; x++) { const far = Math.abs(x - w / 2) / (w / 2), top = f - 22 - Math.round((1 - far) ** 1.6 * 60); cx.fillStyle = Math.floor((x - w / 2) / (16 - far * 5) + 100) & 1 ? '#6d2346' : '#40173f'; cx.fillRect(x, top, 1, f - top); } },
    move(cx, w, h, f, { ms, beat, calm }) { for (const [y, dip, off] of [[17, 13, 0], [14, 26, 5]]) for (let k = 0; k < 23; k++) { const x = k * 13 - 4 + off, t = (x % 94) / 94, yy = y + Math.round(dip * 4 * t * (1 - t)), sway = calm ? 0 : Math.round(Math.sin(ms / 420 + k * 0.7) * 1 + beat); cx.fillStyle = ['#c0566a', '#4f8fa8', '#c79a3e', '#7058b0'][(k + (off ? 2 : 0)) % 4]; for (let j = 0; j < 7; j++) cx.fillRect(x + Math.ceil(j / 2) + Math.round(sway * j / 7), yy + j, 8 - j, 1); } },
  },
  { // midnight: a big moon over a town, windows go on and off
    still(cx, w, h, f) { sky(cx, w, f, ['#07091f', '#0f1540', '#24265c']); dots(cx, w, f - 40, 70, 8, '#7c86c8'); disc(cx, 58, 44, 19, '#c9cdf0'); disc(cx, 50, 39, 4, '#a9aede'); disc(cx, 65, 50, 3, '#a9aede'); disc(cx, 62, 36, 2, '#a9aede'); town(cx, w, f, 12, 22, 74, '#141539', '#c9a24e'); },
    move(cx, w, h, f, { pos, calm }) { town(cx, w, f, 90, 8, 34, '#0a0b24'); const s = calm ? 0 : Math.floor(pos / 2); cx.fillStyle = '#ff7ab0'; for (let k = 0; k < 9; k++) if (luck(k + s * 1.7) < 0.5) cx.fillRect(12 + k * 31, f - 5 - Math.floor(luck(k + 4) * 9), 2, 2); },
  },
  { // snow: pines in the dusk
    still(cx, w, h, f) { sky(cx, w, f, ['#16204a', '#2f3f78', '#5b6da3']); hills(cx, w, f, f - 28, 30, 2, '#46578f'); const pine = (x, y, s, c) => { cx.fillStyle = c; for (let k = 0; k < 3; k++) for (let j = 0; j < s; j++) cx.fillRect(x - Math.floor(j * 0.7) - k, y + k * (s - 2) + j, Math.floor(j * 0.7) * 2 + 1 + k * 2, 1); }; for (let k = 0; k < 15; k++) pine(Math.round(k * 20 + luck(k) * 12), f - 46 + Math.round(luck(k + 5) * 12), 13, k % 2 ? '#22335f' : '#1a2750'); cx.fillStyle = '#8fa0cc'; cx.fillRect(0, f - 6, w, 6); },
    move(cx, w, h, f, { ms, calm }) { for (let i = 0; i < 80; i++) { const v = 0.012 + luck(i) * 0.02, y = (luck(i + 40) * f + (calm ? 0 : ms * v)) % f, x = (luck(i + 90) * w + (calm ? 0 : Math.sin(ms / 900 + i) * 6) + w) % w; cx.fillStyle = i % 3 ? '#9fb0dc' : '#dfe8ff'; cx.fillRect(x | 0, y | 0, 1, 1); } },
  },
  { // market: lanterns over the stalls
    still(cx, w, h, f) { sky(cx, w, f, ['#1c1030', '#3a1c3c', '#6b3338']); town(cx, w, f, 25, 30, 66, '#2a1530', '#8c5a34'); for (let x = 0; x < w; x++) { cx.fillStyle = (x >> 3) & 1 ? '#7a2f3a' : '#a0743c'; cx.fillRect(x, f - 22, 1, 9 + ((x % 16) > 7 ? 1 : 0)); } cx.fillStyle = '#1c0f22'; cx.fillRect(0, f - 12, w, 12); },
    move(cx, w, h, f, { ms, pos, beat, calm }) { for (let k = 0; k < 10; k++) { const x = 14 + k * 28 + (calm ? 0 : Math.round(Math.sin(ms / 800 + k * 1.3) * 1.5)), t = (k % 5) / 4, y = 22 + Math.round(12 * 4 * t * (1 - t) * 0.6), on = !calm && (Math.floor(pos / 4) + k) % 2 === 0 ? beat : 0; cx.fillStyle = '#53303a'; cx.fillRect(x, 14, 1, y - 14); cx.fillStyle = on > 0.4 ? '#ffc777' : k % 2 ? '#d07b45' : '#b8504a'; cx.fillRect(x - 3, y, 7, 7); cx.fillRect(x - 2, y - 1, 5, 9); cx.fillStyle = '#ffe2a6'; cx.fillRect(x - 1, y + 2, 3, 3); } },
  },
  { // rocket: past a planet with rings, stars run down
    still(cx, w, h, f) { sky(cx, w, f, ['#05061a', '#0d0f33', '#1b1547']); disc(cx, w - 62, 52, 24, '#4a3a8c'); disc(cx, w - 67, 47, 18, '#6450ad'); for (let x = -40; x <= 40; x++) { cx.fillStyle = '#a58ad6'; if (Math.abs(x) > 23 || x % 1 === 0) cx.fillRect(w - 62 + x, 52 + Math.round(x * 0.22 + (Math.abs(x) < 24 ? 6 : 0) * Math.sqrt(1 - Math.min(1, (x / 24) ** 2))), 1, 2); } },
    move(cx, w, h, f, { ms, pos, calm }) { for (let i = 0; i < 70; i++) { const d = 1 + (i % 3), y = (luck(i) * f + (calm ? 0 : ms * 0.018 * d * d)) % f; cx.fillStyle = ['#4d5290', '#8088c8', '#e4e8ff'][i % 3]; cx.fillRect((luck(i + 33) * w) | 0, y | 0, 1, d); } if (calm) return; const x = (ms / 45) % (w + 160) - 40, y = 96 - x * 0.2; cx.fillStyle = '#d9deef'; cx.fillRect(x | 0, y | 0, 9, 4); cx.fillStyle = '#e2574c'; cx.fillRect((x | 0) + 9, (y | 0) + 1, 3, 2); cx.fillStyle = Math.floor(pos) & 1 ? '#ffb84d' : '#ff7a3c'; cx.fillRect((x | 0) - 5, (y | 0) + 1, 5, 2); },
  },
];
