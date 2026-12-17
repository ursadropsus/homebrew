// 8-bit helpers: a 3×5 bitmap font and string sprites, drawn with fillRect so they stay
// crisp on pixel screens (<hb-screen px="3">) and on normal canvases alike.

// each glyph: five rows, one octal digit per row (3 bits, left = 4)
const FONT = {
  0: '75557', 1: '26227', 2: '71747', 3: '71317', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717',
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227',
  J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655',
  S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
  ' ': '00000', '.': '00002', ':': '02020', '-': '00700', '+': '02720', '%': '51245', '/': '11244', '#': '57575',
  '·': '00200', '!': '22202', '?': '61202', '<': '12421', '>': '42124', '=': '07070', '~': '00360', '*': '05250',
  ',': '00012', "'": '22000', '(': '12221', ')': '42224', '_': '00007', '^': '25000', '♪': '23264',
};

export const textWidth = (s, scale = 1) => (String(s).length * 4 - 1) * scale;

// top-left anchored; align: 'left' | 'center' | 'right'
// characters the font lacks, mapped to ones it has
const ALIAS = { '−': '-', '–': '-', '—': '-', '¢': 'C', '↕': '|', '↔': '-', '→': '>', '←': '<', '&': '+', '"': "'", '|': '!', 'Ö': 'O', 'É': 'E' };

export function pixelText(cx, s, x, y, scale = 1, color, align = 'left') {
  s = [...String(s).toUpperCase()].map(ch => ALIAS[ch] ?? ch).join('');
  if (align !== 'left') x -= align === 'center' ? Math.floor(textWidth(s, scale) / 2) : textWidth(s, scale);
  if (color) cx.fillStyle = color;
  for (const ch of s) {
    const g = FONT[ch] ?? FONT['?'];
    for (let r = 0; r < 5; r++) {
      const bits = +g[r];
      for (let c = 0; c < 3; c++) if (bits & (4 >> c)) cx.fillRect(x + c * scale, y + r * scale, scale, scale);
    }
    x += 4 * scale;
  }
}

// rows: array of equal-length strings; '.' is transparent, other chars index `palette`
export function drawSprite(cx, rows, x, y, scale, palette) {
  for (let r = 0; r < rows.length; r++)
    for (let c = 0; c < rows[r].length; c++) {
      const col = palette[rows[r][c]];
      if (!col) continue;
      cx.fillStyle = col;
      cx.fillRect(x + c * scale, y + r * scale, scale, scale);
    }
}

// a little canvas holding one sprite, for nameplates and labels
export function spriteCanvas(rows, palette, scale = 2) {
  const cv = document.createElement('canvas');
  cv.width = rows[0].length * scale;
  cv.height = rows.length * scale;
  cv.className = 'sprite';
  drawSprite(cv.getContext('2d'), rows, 0, 0, scale, palette);
  return cv;
}
