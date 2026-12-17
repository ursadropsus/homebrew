// DB-4 module screens, drawn as chunky LED panels (<hb-screen px="2">). The device screens
// come from devices/painters.js; the chord ruler (a view across all four voices) lives here.
import { fmt, pixelText, textWidth } from '../../kit/kit.js';
import { P, RACK } from './params.js';
import { ratioName, trackLevel, filterPainter, tailPainter, meterPainter } from '../../devices/painters.js';

const VOICE_COLORS = ['#ff7a3d', '#5b8cff', '#3fd28b', '#ffd23f'];
const noteOnly = hz => fmt.note(hz).split(' ')[0];
const dev = id => RACK.find(d => d.id === id).p;

export function mountVisuals(engine) {
  // ---- chord: the four voices as LED blips on a note ruler ----
  const LO = 27.5, HI = 540;
  document.getElementById('chord').paint = (cx, w, h, u, now, c) => {
    const X = f => Math.round(2 + (Math.log2(f / LO) / Math.log2(HI / LO)) * (w - 4));
    const laneTop = 1, laneH = Math.floor((h - 9) / 4);
    for (let m = 21; m <= 72; m++) {                      // semitone ticks, C octaves brighter
      const x = X(440 * 2 ** ((m - 69) / 12)), isC = m % 12 === 0;
      cx.fillStyle = isC ? '#3a3550' : '#1d1b26';
      cx.fillRect(x, isC ? 0 : h - 9, 1, isC ? h - 7 : 2);
      if (isC) pixelText(cx, 'C' + (m / 12 - 1), x + 1, h - 6, 1, '#6c6790');
    }
    const f1 = P['v1.pitch'].value;
    for (let i = 0; i < 4; i++) {
      const n = i + 1, on = P[`v${n}.on`].value, f = P[`v${n}.pitch`].value;
      const wob = engine.running && engine.voices ? engine.voices[i].dr[0] : 0;
      const x = X(f * 2 ** (wob / 1200)), y = laneTop + laneH * i + Math.floor(laneH / 2), col = VOICE_COLORS[i];
      cx.fillStyle = col;
      cx.globalAlpha = on ? 1 : 0.3;
      cx.fillRect(x - 1, y - 2, 3, 5); cx.fillRect(x - 2, y - 1, 5, 3);   // a fat LED blip
      if (on) { cx.globalAlpha = 0.25; cx.fillRect(x - 3, y - 3, 7, 7); }
      cx.globalAlpha = 1;
      let label = noteOnly(f);
      if (i > 0) { const rn = ratioName(f / f1); if (rn) label += ' ' + rn; }
      const tw = textWidth(label), right = x + 5 + tw < w;
      pixelText(cx, label, right ? x + 5 : x - 5 - tw, y - 2, 1, on ? '#fff3e0' : '#55516e');
    }
  };

  const out = () => ({ running: engine.running, analyser: engine.analyser, meters: engine.meters });
  document.getElementById('filterscope').paint = filterPainter(dev('puff'), out);
  document.getElementById('tail').paint = tailPainter(dev('nebula'));
  document.getElementById('meter').paint = meterPainter(out);

  // ---- activity levels (0..1): texture layers and the four voices ----
  const levels = [1, 2, 3].map(n => trackLevel(() => (engine.running && engine.layers?.[n - 1].layer.tex ? engine.layers[n - 1].meter : null)));
  levels.voices = [1, 2, 3, 4].map(n => trackLevel(() => (engine.running ? engine.voices?.[n - 1].meter : null)));
  return levels;
}
