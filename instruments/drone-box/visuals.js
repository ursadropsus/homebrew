// DB-4 bespoke screens: each one draws what its module is doing, from params + engine taps.
import { fmt, MONO } from '../../kit/kit.js';
import { P } from './params.js';

const VOICE_COLORS = ['#ff5f1f', '#3d6bff', '#22b573', '#ffc21a'];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const noteOnly = hz => fmt.note(hz).split(' ')[0];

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
  // ---- chord view: the four voices as lanes on a note ruler ----
  const LO = 27.5, HI = 540;
  document.getElementById('chord').paint = (cx, w, h, u, now, c) => {
    const pad = 6 * u, laneH = (h - 26 * u) / 4, X = f => pad + (Math.log2(f / LO) / Math.log2(HI / LO)) * (w - pad * 2);
    cx.font = `600 ${11 * u}px ${MONO}`;
    cx.textBaseline = 'middle';
    // octave grid (C) and faint semitone ticks
    for (let m = 21; m <= 72; m++) {
      const f = 440 * 2 ** ((m - 69) / 12), x = X(f), isC = m % 12 === 0;
      cx.fillStyle = isC ? '#2a2a27' : '#151514';
      cx.fillRect(x, 0, isC ? 2 : 1, h - 18 * u);
      if (isC) { cx.fillStyle = c.dim; cx.fillText('C' + (m / 12 - 1), x + 3 * u, h - 9 * u); }
    }
    const f1 = P['v1.pitch'].value;
    for (let i = 0; i < 4; i++) {
      const n = i + 1, on = P[`v${n}.on`].value, f = P[`v${n}.pitch`].value;
      const wob = engine.running && engine.voices ? engine.voices[i].dr[0] : 0; // analogue drift, in cents
      const x = X(f * 2 ** (wob / 1200)), y = 4 * u + laneH * (i + 0.5), r = 6 * u;
      cx.globalAlpha = on ? 1 : 0.35;
      cx.strokeStyle = cx.fillStyle = VOICE_COLORS[i];
      cx.lineWidth = Math.max(1, 1.5 * u);
      cx.beginPath();
      cx.arc(x, y, r, 0, Math.PI * 2);
      on ? cx.fill() : cx.stroke();
      let label = noteOnly(f);
      if (i > 0) { const rn = ratioName(f / f1); if (rn) label += ' ' + rn; }
      cx.fillStyle = on ? c.fg : c.dim;
      const tx = x + r + 4 * u, tw = cx.measureText(label).width;
      cx.fillText(label, tx + tw > w ? x - r - 4 * u - tw : tx, y);
      cx.globalAlpha = 1;
    }
  };

  // ---- filter: response curve over the live spectrum, breathing sweep shown as a band ----
  const ghost = new OfflineAudioContext(1, 1, 44100).createBiquadFilter();
  const N = 160, freqs = new Float32Array(N), mag = new Float32Array(N), ph = new Float32Array(N);
  for (let i = 0; i < N; i++) freqs[i] = 20 * 1000 ** (i / (N - 1));
  let phase = 0, last = performance.now(), spec = null;
  document.getElementById('filterscope').paint = (cx, w, h, u, now, c) => {
    const dt = (now - last) / 1000; last = now;
    if (engine.running) phase += dt * P.breath.value * Math.PI * 2;
    const X = f => (Math.log10(f / 20) / 3) * w, Y = db => h * (0.12 + (24 - db) / 70 * 0.85);
    const cut = P.cutoff.value, swing = cut * P.depth.value * 0.85;
    const live = clamp(cut + swing * Math.sin(phase), 20, 20000);
    // live spectrum of the whole output, dim, behind everything
    if (engine.running && engine.analyser) {
      const a = engine.analyser;
      spec ??= new Float32Array(a.frequencyBinCount);
      a.getFloatFrequencyData(spec);
      cx.fillStyle = '#26261f';
      cx.beginPath();
      cx.moveTo(0, h);
      const bin = engine.ac.sampleRate / a.fftSize;
      for (let x = 0; x <= w; x += 2) {
        const f = 20 * 1000 ** (x / w), db = spec[Math.min(spec.length - 1, Math.round(f / bin))];
        cx.lineTo(x, clamp(h - (db + 100) / 80 * h, 0, h));
      }
      cx.lineTo(w, h);
      cx.fill();
    }
    // sweep range
    cx.fillStyle = 'rgba(255,95,31,0.10)';
    const x0 = X(clamp(cut - swing, 20, 20000)), x1 = X(clamp(cut + swing, 20, 20000));
    cx.fillRect(x0, 0, x1 - x0, h);
    // 0 dB line
    cx.fillStyle = '#2a2a27';
    cx.fillRect(0, Y(0), w, 1);
    ghost.type = P.fmode.option;
    ghost.frequency.value = live;
    ghost.Q.value = P.fmode.value ? 0.5 + P.res.value * 0.6 : P.res.value;
    ghost.getFrequencyResponse(freqs, mag, ph);
    cx.strokeStyle = c.acc;
    cx.lineWidth = Math.max(1.5, 2 * u / 2);
    cx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = X(freqs[i]), y = clamp(Y(20 * Math.log10(mag[i] + 1e-9)), 0, h);
      i ? cx.lineTo(x, y) : cx.moveTo(x, y);
    }
    cx.stroke();
    cx.font = `600 ${12 * u}px ${MONO}`;
    cx.textBaseline = 'top';
    cx.fillStyle = c.fg;
    cx.fillText(['LP', 'BP', 'HP'][P.fmode.value], 6 * u, 6 * u);
    cx.fillStyle = c.dim;
    const lbl = fmt.hz(live);
    cx.fillText(lbl, w - cx.measureText(lbl).width - 6 * u, 6 * u);
  };

  // ---- space: dry hit, reverb tail, echo taps and shimmer over time ----
  document.getElementById('tail').paint = (cx, w, h, u, now, c) => {
    const decay = P.decay.value, T = Math.max(3, Math.min(22, decay * 1.1)), top = 14 * u, H = h - top - 14 * u;
    const X = t => 4 * u + (t / T) * (w - 8 * u), Y = db => top + clamp(-db / 60, 0, 1) * H;
    cx.font = `600 ${10 * u}px ${MONO}`;
    cx.textBaseline = 'top';
    for (let s = 0; s <= T; s += T > 10 ? 5 : 1) {
      cx.fillStyle = '#1f1f1d';
      cx.fillRect(X(s), top, 1, H);
      cx.fillStyle = c.dim;
      if (s && (T <= 10 || s % 5 === 0)) cx.fillText(s + 's', X(s) + 2 * u, h - 12 * u);
    }
    const r = P.reverb.value;
    // reverb envelope (dB falls linearly to -60 at `decay`), filled
    if (r > 0.01) {
      const db0 = 20 * Math.log10(r);
      cx.fillStyle = 'rgba(255,194,26,0.22)';
      cx.strokeStyle = '#ffc21a';
      cx.lineWidth = Math.max(1, 1.5 * u);
      cx.beginPath();
      cx.moveTo(X(0.045), top + H);
      for (let t = 0.045; t <= T; t += T / 80) cx.lineTo(X(t), Y(db0 - 60 * (t / decay)));
      cx.lineTo(X(T), top + H);
      cx.fill();
      cx.beginPath();
      for (let t = 0.045; t <= T; t += T / 80) { const y = Y(db0 - 60 * (t / decay)); t === 0.045 ? cx.moveTo(X(t), y) : cx.lineTo(X(t), y); }
      cx.stroke();
    }
    // shimmer: sparks rising out of the tail
    const sh = P.shimmer.value;
    if (sh > 0.01 && r > 0.01) {
      for (let i = 0; i < 24; i++) {
        const t = ((i * 0.37) % 1) * Math.min(T, decay), y0 = Y(20 * Math.log10(r) - 60 * (t / decay));
        const lift = ((now / 1000 * 0.25 + i * 0.13) % 1) * H * 0.6 * sh;
        cx.globalAlpha = sh * (1 - lift / (H * 0.6 + 1)) * 0.9;
        cx.fillStyle = c.fg;
        cx.fillRect(X(t), y0 - lift, 2 * u, 2 * u);
      }
      cx.globalAlpha = 1;
    }
    // echo taps (feedback 0.5 each repeat)
    const e = P.echo.value, tm = P.time.value;
    cx.fillStyle = c.acc;
    for (let k = 1, lvl = e; lvl > 0.001 && k * tm <= T; k++, lvl *= 0.5) cx.fillRect(X(k * tm), Y(20 * Math.log10(lvl)), Math.max(2, 2 * u), top + H - Y(20 * Math.log10(lvl)));
    // dry hit
    cx.fillStyle = c.fg;
    cx.fillRect(X(0), Y(20 * Math.log10(1 - r * 0.6)), Math.max(2, 2.5 * u), top + H - Y(20 * Math.log10(1 - r * 0.6)));
    const lbl = `${decay.toFixed(1)}s`;
    cx.fillStyle = c.dim;
    cx.fillText(lbl, w - cx.measureText(lbl).width - 4 * u, 2 * u);
  };

  // ---- output meter: stereo LED ladders with peak hold and clip light ----
  const meterBuf = new Float32Array(1024), held = [{ v: 0, t: 0 }, { v: 0, t: 0 }], show = [0, 0];
  let clipUntil = 0;
  const SEG = 16;
  document.getElementById('meter').paint = (cx, w, h, u, now, c) => {
    const bw = w * 0.32, gap = w * 0.12, segH = (h - 22 * u) / SEG;
    for (let ch = 0; ch < 2; ch++) {
      let pk = 0;
      if (engine.running && engine.meters) {
        engine.meters[ch].getFloatTimeDomainData(meterBuf);
        for (const x of meterBuf) pk = Math.max(pk, Math.abs(x));
      }
      if (pk > 0.98) clipUntil = now + 1500;
      const lvl = clamp((20 * Math.log10(pk + 1e-6) + 48) / 48, 0, 1);
      show[ch] = Math.max(lvl, show[ch] - 0.02); // smooth fall
      if (lvl >= held[ch].v || now > held[ch].t) held[ch] = { v: lvl, t: now + 1200 };
      const x = gap + ch * (bw + gap);
      for (let s = 0; s < SEG; s++) {
        const y = h - 4 * u - (s + 1) * segH, lit = show[ch] * SEG > s, hold = Math.floor(held[ch].v * SEG) === s && held[ch].v > 0.02;
        const col = s >= SEG - 2 ? '#ff3b30' : s >= SEG - 5 ? '#ffc21a' : '#22b573';
        cx.fillStyle = lit || hold ? col : '#1b1b19';
        cx.fillRect(x, y + 1, bw, segH - 2);
      }
    }
    cx.fillStyle = now < clipUntil ? '#ff3b30' : '#3a1512';
    cx.beginPath();
    cx.arc(w / 2, 9 * u, 5 * u, 0, Math.PI * 2);
    cx.fill();
  };

  // ---- layer activity lights (DOM, driven from the layer analysers) ----
  const acts = [...document.querySelectorAll('.act')], layerBuf = new Float32Array(512);
  const tick = () => {
    acts.forEach((el, i) => {
      const L = engine.layers?.[i];
      let v = 0;
      if (engine.running && L?.tex) {
        L.meter.getFloatTimeDomainData(layerBuf);
        let s = 0;
        for (const x of layerBuf) s += x * x;
        v = clamp((20 * Math.log10(Math.sqrt(s / layerBuf.length) + 1e-6) + 60) / 45, 0, 1);
      }
      const prev = +el.style.getPropertyValue('--lvl') || 0;
      el.style.setProperty('--lvl', Math.max(v, prev - 0.03).toFixed(3));
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
