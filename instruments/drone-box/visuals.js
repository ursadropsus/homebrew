// DB-4 module screens, drawn as chunky LED panels (<hb-screen px="2">): each shows what its
// module is doing, from params + engine analyser taps. Coordinates are in LED cells.
import { fmt, pixelText, textWidth } from '../../kit/kit.js';
import { P } from './params.js';

const VOICE_COLORS = ['#ff7a3d', '#5b8cff', '#3fd28b', '#ffd23f'];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const noteOnly = hz => fmt.note(hz).split(' ')[0];
const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// LED ladder colour by height 0..1
const ledColor = f => (f > 0.85 ? '#ff4f7b' : f > 0.6 ? '#ffd23f' : '#3fd28b');

// small-integer ratio if the interval is close to one (just intonation), else null
function ratioName(r) {
  let best = null;
  for (let q = 1; q <= 8; q++) {
    const p = Math.round(r * q);
    if (p < 1) continue;
    const cents = Math.abs(1200 * Math.log2(r / (p / q)));
    if (cents < 12 && (!best || q < best.q)) best = { p, q };
  }
  if (!best) return null;
  const g = (a, b) => (b ? g(b, a % b) : a), d = g(best.p, best.q);
  return `${best.p / d}:${best.q / d}`;
}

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

  // ---- filter: LED spectrum analyser with the filter curve over it ----
  const ghost = new OfflineAudioContext(1, 1, 44100).createBiquadFilter();
  let freqs, mag, ph, phase = 0, last = performance.now(), spec = null;
  document.getElementById('filterscope').paint = (cx, w, h, u, now, c) => {
    const dt = (now - last) / 1000; last = now;
    if (engine.running) phase += dt * P.breath.value * Math.PI * 2;
    const cut = P.cutoff.value, swing = cut * P.depth.value * 0.85, live = clamp(cut + swing * Math.sin(phase), 20, 20000);
    const fAt = x => 20 * 1000 ** (x / w), X = f => Math.log10(f / 20) / 3 * w;
    const top = 8, H = h - top - 1;
    // sweep band
    cx.fillStyle = '#2a1f3d';
    const x0 = Math.round(X(clamp(cut - swing, 20, 20000))), x1 = Math.round(X(clamp(cut + swing, 20, 20000)));
    cx.fillRect(x0, top, Math.max(1, x1 - x0), H);
    // spectrum bars: 2 wide, 1 gap, segmented
    if (engine.running && engine.analyser) {
      const a = engine.analyser, bin = engine.ac.sampleRate / a.fftSize;
      spec ??= new Float32Array(a.frequencyBinCount);
      a.getFloatFrequencyData(spec);
      for (let x = 0; x < w - 1; x += 3) {
        const db = spec[Math.min(spec.length - 1, Math.round(fAt(x + 1) / bin))];
        const v = clamp((db + 95) / 70, 0, 1), segs = Math.round(v * H / 2);
        for (let s = 0; s < segs; s++) { cx.fillStyle = ledColor(s * 2 / H); cx.fillRect(x, h - 1 - s * 2 - 1, 2, 1); }
      }
    }
    // response curve
    if (!freqs || freqs.length !== w) { freqs = new Float32Array(w); mag = new Float32Array(w); ph = new Float32Array(w); for (let i = 0; i < w; i++) freqs[i] = fAt(i); }
    ghost.type = P.fmode.option;
    ghost.frequency.value = live;
    ghost.Q.value = P.fmode.value ? 0.5 + P.res.value * 0.6 : P.res.value;
    ghost.getFrequencyResponse(freqs, mag, ph);
    cx.fillStyle = '#ffd23f';
    let py = null;
    for (let i = 0; i < w; i++) {
      const y = Math.round(clamp(top + (24 - 20 * Math.log10(mag[i] + 1e-9)) / 70 * H * 0.9, top, h - 1));
      if (py != null) for (let yy = Math.min(py, y); yy <= Math.max(py, y); yy++) cx.fillRect(i, yy, 1, 1);
      py = y;
    }
    pixelText(cx, ['LP', 'BP', 'HP'][P.fmode.value], 1, 1, 1, '#ff8fc7');
    pixelText(cx, fmt.hz(live).replace(' ', ''), w - 1, 1, 1, '#fff3e0', 'right');
  };

  // ---- space: starfield (density follows the tail) + dry hit, reverb envelope, echoes, shimmer ----
  document.getElementById('tail').paint = (cx, w, h, u, now, c) => {
    const decay = P.decay.value, r = P.reverb.value, sh = P.shimmer.value, t = now / 1000;
    const T = Math.max(3, Math.min(22, decay * 1.1)), top = 2, H = h - top - 7;
    const X = s => Math.round(1 + (s / T) * (w - 2)), Y = db => Math.round(top + clamp(-db / 60, 0, 1) * H);
    const stars = Math.round(6 + r * decay * 4);
    for (let i = 0; i < stars; i++) {
      cx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.3 + i * 1.7));
      cx.fillStyle = i % 7 ? '#8f8ad8' : '#ffd23f';
      cx.fillRect(Math.floor(hash(i) * w), Math.floor(hash(i, 1) * (h - 7)), 1, 1);
    }
    cx.globalAlpha = 1;
    if (r > 0.01) {                                      // reverb envelope, dithered fill
      const db0 = 20 * Math.log10(r);
      for (let x = X(0.05); x < w - 1; x++) {
        const s = (x - 1) / (w - 2) * T, y = Y(db0 - 60 * (s / decay));
        if (y >= top + H) continue;
        cx.fillStyle = '#ffd23f'; cx.fillRect(x, y, 1, 1);
        cx.fillStyle = '#6b5414';
        for (let yy = y + 1; yy < top + H; yy++) if ((x + yy) % 2 === 0) cx.fillRect(x, yy, 1, 1);
      }
    }
    if (sh > 0.01 && r > 0.01) {                         // shimmer sparks rising out of the tail
      for (let i = 0; i < 18; i++) {
        const s = ((i * 0.37) % 1) * Math.min(T, decay), y0 = Y(20 * Math.log10(r) - 60 * (s / decay));
        const lift = ((t * 0.25 + i * 0.13) % 1) * H * 0.7 * sh;
        cx.globalAlpha = sh * (1 - lift / (H * 0.7 + 1));
        cx.fillStyle = '#ffffff'; cx.fillRect(X(s), Math.round(y0 - lift), 1, 1);
      }
      cx.globalAlpha = 1;
    }
    const e = P.echo.value, tm = P.time.value;           // echo taps
    cx.fillStyle = '#ff8fc7';
    for (let k = 1, lvl = e; lvl > 0.001 && k * tm <= T; k++, lvl *= 0.5) { const y = Y(20 * Math.log10(lvl)); cx.fillRect(X(k * tm), y, 1, top + H - y); }
    const dry = Y(20 * Math.log10(1 - r * 0.6));         // dry hit
    cx.fillStyle = '#fff3e0'; cx.fillRect(X(0), dry, 2, top + H - dry);
    cx.fillStyle = '#3a3550'; cx.fillRect(0, top + H, w, 1);
    for (let s = 5; s < T; s += 5) pixelText(cx, s + 'S', X(s), h - 5, 1, '#6c6790', 'center');
    pixelText(cx, decay.toFixed(1) + 'S', w - 1, 1, 1, '#fff3e0', 'right');
  };

  // ---- output meter: two LED ladders with peak hold and a clip LED ----
  const meterBuf = new Float32Array(1024), held = [{ v: 0, t: 0 }, { v: 0, t: 0 }], show = [0, 0];
  let clipUntil = 0;
  document.getElementById('meter').paint = (cx, w, h, u, now) => {
    const segs = Math.floor((h - 6) / 2), bw = Math.floor((w - 3) / 2);
    for (let ch = 0; ch < 2; ch++) {
      let pk = 0;
      if (engine.running && engine.meters) {
        engine.meters[ch].getFloatTimeDomainData(meterBuf);
        for (const x of meterBuf) pk = Math.max(pk, Math.abs(x));
      }
      if (pk > 0.98) clipUntil = now + 1500;
      const lvl = clamp((20 * Math.log10(pk + 1e-6) + 48) / 48, 0, 1);
      show[ch] = Math.max(lvl, show[ch] - 0.02);
      if (lvl >= held[ch].v || now > held[ch].t) held[ch] = { v: lvl, t: now + 1200 };
      const x = 1 + ch * (bw + 1);
      for (let s = 0; s < segs; s++) {
        const lit = show[ch] * segs > s, hold = Math.floor(held[ch].v * segs) === s && held[ch].v > 0.02;
        cx.fillStyle = lit || hold ? ledColor(s / segs) : '#1c2a1c';
        cx.fillRect(x, h - 2 - s * 2, bw, 1);
      }
    }
    cx.fillStyle = now < clipUntil ? '#ff3b30' : '#3a1512';
    cx.fillRect(Math.floor(w / 2) - 2, 1, 4, 2);
  };

  // ---- activity levels (0..1): texture layers and the four voices ----
  const levels = [0, 0, 0], voiceLevels = [0, 0, 0, 0], buf = new Float32Array(512);
  const rmsLevel = an => {
    an.getFloatTimeDomainData(buf);
    let s = 0;
    for (const x of buf) s += x * x;
    return clamp((20 * Math.log10(Math.sqrt(s / buf.length) + 1e-6) + 60) / 45, 0, 1);
  };
  const tick = () => {
    levels.forEach((prev, i) => {
      const L = engine.layers?.[i];
      levels[i] = Math.max(engine.running && L?.tex ? rmsLevel(L.meter) : 0, prev - 0.03);
    });
    voiceLevels.forEach((prev, i) => {
      const V = engine.voices?.[i];
      voiceLevels[i] = Math.max(engine.running && V ? rmsLevel(V.meter) : 0, prev - 0.03);
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  levels.voices = voiceLevels;
  return levels;
}
