// Device screens: painters for <hb-screen px> LED panels, shared by every instrument.
// Each factory takes the device's own param map (local ids: p.cutoff, p.on) and, where it
// needs sound, a live() getter returning { running, analyser, meters } or a level() 0..1.
// Painters only read: params, the clock and analyser taps.
import { rise, fall } from './envelope.js';
import { fmt, pixelText, textWidth, drawSprite } from '../kit/kit.js';
import { PAL, LEAD_SPRITES, CREATURES } from './sprites.js';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// stable pseudo-random from integers
const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const px = (cx, x, y, c) => { if (c) cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), 1, 1); };
function ring(cx, x0, y0, r, c, sy = 1) {
  cx.fillStyle = c;
  const n = Math.max(12, Math.round(r * 7));
  for (let i = 0; i < n; i++) cx.fillRect(Math.round(x0 + Math.cos(i / n * TAU) * r), Math.round(y0 + Math.sin(i / n * TAU) * r * sy), 1, 1);
}
function disc(cx, x0, y0, r, c) {
  cx.fillStyle = c;
  for (let y = -r; y <= r; y++) { const hw = Math.round(Math.sqrt(r * r - y * y)); cx.fillRect(Math.round(x0 - hw), Math.round(y0 + y), hw * 2 + 1, 1); }
}
const CANDY = ['#ff8fc7', '#6fe3ff', '#ffd23f', '#3fd28b', '#c48cff', '#ff8a3d'];
// LED ladder colour by height 0..1
export const ledColor = f => (f > 0.85 ? '#ff4f7b' : f > 0.6 ? '#ffd23f' : '#3fd28b');
export { clamp, hash, px, ring, disc, CANDY };

// small-integer ratio if the interval is close to one (just intonation), else null
export function ratioName(r) {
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


// ---------- activity levels: one shared animation loop smooths each tracked analyser ----------
const tracked = new Set(), lbuf = new Float32Array(512);
const rmsLevel = an => {
  an.getFloatTimeDomainData(lbuf);
  let s = 0;
  for (const x of lbuf) s += x * x;
  return clamp((20 * Math.log10(Math.sqrt(s / lbuf.length) + 1e-6) + 60) / 45, 0, 1);
};
const levelTick = () => {
  for (const t of tracked) { const an = t.get(); t.v = Math.max(an ? rmsLevel(an) : 0, t.v - 0.03); }
  requestAnimationFrame(levelTick);
};
requestAnimationFrame(levelTick);
// get() returns an AnalyserNode while the source is sounding, else null. Returns level()
// (0..1, falls back slowly); level.stop() ends tracking.
export function trackLevel(get) {
  const t = { get, v: 0 };
  tracked.add(t);
  const level = () => t.v;
  level.stop = () => tracked.delete(t);
  return level;
}

// ---- filter: LED spectrum analyser with the filter curve over it ----
export function filterPainter(p, live) {
  const ghost = new OfflineAudioContext(1, 1, 44100).createBiquadFilter();
  let freqs, mag, ph, phase = 0, last = performance.now(), spec = null;
  return (cx, w, h, u, now, c) => {
    const L = live();
    const dt = (now - last) / 1000; last = now;
    if (L.running) phase += dt * p.breath.value * Math.PI * 2;
    const cut = p.cutoff.value, swing = cut * p.depth.value * 0.85, hz = clamp(cut + swing * Math.sin(phase), 20, 20000);
    const fAt = x => 20 * 1000 ** (x / w), X = f => Math.log10(f / 20) / 3 * w;
    const top = 8, H = h - top - 1;
    // sweep band
    cx.fillStyle = '#2a1f3d';
    const x0 = Math.round(X(clamp(cut - swing, 20, 20000))), x1 = Math.round(X(clamp(cut + swing, 20, 20000)));
    cx.fillRect(x0, top, Math.max(1, x1 - x0), H);
    // spectrum bars: 2 wide, 1 gap, segmented
    if (L.running && L.analyser) {
      const a = L.analyser, bin = a.context.sampleRate / a.fftSize;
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
    ghost.type = p.fmode.option;
    ghost.frequency.value = hz;
    ghost.Q.value = p.fmode.value ? 0.5 + p.res.value * 0.6 : p.res.value;
    ghost.getFrequencyResponse(freqs, mag, ph);
    cx.fillStyle = '#ffd23f';
    let py = null;
    for (let i = 0; i < w; i++) {
      const y = Math.round(clamp(top + (24 - 20 * Math.log10(mag[i] + 1e-9)) / 70 * H * 0.9, top, h - 1));
      if (py != null) for (let yy = Math.min(py, y); yy <= Math.max(py, y); yy++) cx.fillRect(i, yy, 1, 1);
      py = y;
    }
    pixelText(cx, ['LP', 'BP', 'HP'][p.fmode.value], 1, 1, 1, '#ff8fc7');
    pixelText(cx, fmt.hz(hz).replace(' ', ''), w - 1, 1, 1, '#fff3e0', 'right');
  };
}

// ---- space: starfield (density follows the tail) + dry hit, reverb envelope, echoes, shimmer ----
export function tailPainter(p) {
  return (cx, w, h, u, now, c) => {
    const decay = p.decay.value, r = p.reverb.value, sh = p.shimmer.value, t = now / 1000;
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
    const e = p.echo.value, tm = p.time.value;           // echo taps
    cx.fillStyle = '#ff8fc7';
    for (let k = 1, lvl = e; lvl > 0.001 && k * tm <= T; k++, lvl *= 0.5) { const y = Y(20 * Math.log10(lvl)); cx.fillRect(X(k * tm), y, 1, top + H - y); }
    const dry = Y(20 * Math.log10(1 - r * 0.6));         // dry hit
    cx.fillStyle = '#fff3e0'; cx.fillRect(X(0), dry, 2, top + H - dry);
    cx.fillStyle = '#3a3550'; cx.fillRect(0, top + H, w, 1);
    for (let s = 5; s < T; s += 5) pixelText(cx, s + 'S', X(s), h - 5, 1, '#6c6790', 'center');
    pixelText(cx, decay.toFixed(1) + 'S', w - 1, 1, 1, '#fff3e0', 'right');
  };
}

// ---- output meter: two LED ladders with peak hold and a clip LED ----
export function meterPainter(live) {
  const meterBuf = new Float32Array(1024), held = [{ v: 0, t: 0 }, { v: 0, t: 0 }], show = [0, 0];
  let clipUntil = 0;
  return (cx, w, h, u, now) => {
    const L = live();
    const segs = Math.floor((h - 6) / 2), bw = Math.floor((w - 3) / 2);
    for (let ch = 0; ch < 2; ch++) {
      let pk = 0;
      if (L.running && L.meters) {
        L.meters[ch].getFloatTimeDomainData(meterBuf);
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
}

// ---------- FX: one picture per effect type ----------
export const FX_ART = {
  phaser(cx, w, h, t, s, c) {           // a spectrum with notches sweeping through it
    for (let x = 0; x < w; x++) {
      let d = 0;
      for (let k = 0; k < 3; k++) {
        const nx = w * (0.15 + 0.7 * (0.5 + 0.5 * Math.sin(t * s.rate * TAU + k * 2.1)));
        d += Math.exp(-((x - nx) ** 2) / (6 + s.tone * 14)) * s.mix;
      }
      const top = Math.round(h * 0.3 + h * 0.5 * clamp(d, 0, 1) + Math.sin(x * 0.4 + t) * 0.6);
      for (let y = top; y < h; y++) px(cx, x, y, y === top ? c.fg : (y - top) % 3 ? c.acc : c.alt);
    }
  },
  flanger(cx, w, h, t, s) {             // comb teeth squeezing in and out: the jet sweep
    const spacing = 3 + 5 * (0.5 + 0.5 * Math.sin(t * s.rate * TAU));
    for (let x = 0; x < w; x++) {
      const v = 0.5 + 0.5 * Math.cos((x / spacing) * TAU);
      const hh = Math.round(h * (0.2 + 0.6 * (1 - s.mix * 0.8 + s.mix * 0.8 * v)));
      cx.fillStyle = CANDY[Math.floor(x / spacing) % CANDY.length];
      cx.fillRect(x, h - hh, 1, hh);
    }
  },
  tape(cx, w, h, t, s, c) {             // two spinning reels; wobble shakes the tape
    const wob = Math.sin(t * (2 + s.rate * 6)) * s.mix * 1.5, r = Math.min(h * 0.3, w * 0.18);
    const reels = [w * 0.28, w * 0.72];
    for (const [i, x0] of reels.entries()) {
      const y0 = h * 0.5 + (i ? -wob : wob) * 0.5;
      ring(cx, x0, y0, r, c.fg);
      disc(cx, x0, y0, Math.max(1, r * 0.3), c.acc);
      for (let k = 0; k < 3; k++) {
        const a = t * (1 + s.rate * 3) + k * TAU / 3;
        for (let q = r * 0.35; q < r; q++) px(cx, x0 + Math.cos(a) * q, y0 + Math.sin(a) * q, c.dim);
      }
    }
    const heat = `hsl(${30 - s.tone * 30}, 100%, ${55 + s.tone * 10}%)`;
    for (let x = reels[0]; x < reels[1]; x++) px(cx, x, h * 0.5 + r + Math.sin(x * 0.5 + t * 8) * wob, heat);
  },
  resonator(cx, w, h, t, s, c) {        // two strings ringing in standing waves
    [0.38, 0.68].forEach((yy, i) => {
      const mode = i ? 3 : 2, env = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + s.rate * 1.5) + i));
      for (let x = 0; x < w; x++) {
        const a = Math.sin(Math.PI * mode * x / w) * Math.sin(t * 22 + i) * h * 0.16 * env * (0.3 + s.mix);
        px(cx, x, h * yy + a, i ? c.alt : c.acc);
      }
      px(cx, 0, h * yy, c.fg); px(cx, w - 1, h * yy, c.fg);
    });
  },
  ring(cx, w, h, t, s, c) {             // a ringed planet with a face
    const x0 = w / 2, y0 = h * 0.52, r = Math.min(h * 0.26, w * 0.2), spin = t * (0.5 + s.rate * 2);
    for (let i = 0; i < 40; i++) {      // back half of the ring
      const a = i / 40 * TAU + spin;
      if (Math.sin(a) < 0) px(cx, x0 + Math.cos(a) * r * 2, y0 + Math.sin(a) * r * 0.45, c.dim);
    }
    disc(cx, x0, y0, r, '#c48cff');
    px(cx, x0 - r * 0.4, y0 - 1, '#1a1a22'); px(cx, x0 + r * 0.4, y0 - 1, '#1a1a22');
    px(cx, x0 - r * 0.6, y0 + 1, '#ff8fc7'); px(cx, x0 + r * 0.6, y0 + 1, '#ff8fc7');
    for (let i = 0; i < 40; i++) {      // front half
      const a = i / 40 * TAU + spin;
      if (Math.sin(a) >= 0) px(cx, x0 + Math.cos(a) * r * 2, y0 + Math.sin(a) * r * 0.45, i % 4 ? c.acc : c.fg);
    }
  },
  crush(cx, w, h, t, s, c) {            // a sine chopped into stairs: fewer bits = bigger steps
    const levels = Math.round(2 + (1 - s.tone) * 10), hold = 1 + Math.round(s.rate * 3);
    let prev = null;
    for (let x = 0; x < w; x++) {
      const xs = Math.floor(x / hold) * hold, v = Math.sin(xs * 0.25 + t * 3);
      const q = Math.round((v * 0.5 + 0.5) * (levels - 1)) / (levels - 1);
      const y = Math.round(h * 0.15 + (1 - q) * h * 0.7);
      if (prev != null) for (let yy = Math.min(prev, y); yy <= Math.max(prev, y); yy++) px(cx, x, yy, c.acc);
      px(cx, x, y, c.fg);
      prev = y;
    }
  },
  orbit(cx, w, h, t, s, c) {            // a note circling a little head; dimmer when behind
    const x0 = w / 2, y0 = h * 0.55, a = t * (0.4 + s.rate * 2.2) * TAU / 2;
    const nx = x0 + Math.cos(a) * w * 0.36, ny = y0 + Math.sin(a) * h * 0.18, behind = Math.sin(a) < 0;
    const note = () => pixelText(cx, '♪', nx - 1, ny - 4, 1, behind ? c.dim : c.alt);
    if (behind) note();
    disc(cx, x0, y0, Math.min(h * 0.22, 6), '#ffd8b0');
    px(cx, x0 - 2, y0 - 1, '#1a1a22'); px(cx, x0 + 2, y0 - 1, '#1a1a22');
    cx.fillStyle = '#ff8fc7'; cx.fillRect(Math.round(x0 - 1), Math.round(y0 + 2), 3, 1);
    if (!behind) note();
  },
};

export function fxPainter(p) {
  return (cx, w, h, u, now, c) => {
    const type = p.type.option, on = p.on.value;
    const s = { mix: p.mix.value, rate: 0.1 + p.motion.value * 1.4, tone: p.tone.value };
    const t = on ? now / 1000 : 0;
    cx.globalAlpha = on ? 1 : 0.3;
    FX_ART[type]?.(cx, w, h, t, s, c);
    cx.globalAlpha = 1;
    pixelText(cx, p.type.format(), 2, 2, 1, on ? c.fg : c.dim);
    // mix gauge down the right edge
    cx.fillStyle = c.dim; cx.fillRect(w - 2, 1, 1, h - 2);
    cx.fillStyle = on ? c.fg : c.dim; const mh = Math.round((h - 2) * s.mix); cx.fillRect(w - 2, h - 1 - mh, 1, mh);
    if (!on) pixelText(cx, 'zz', w - 5, h - 7, 1, c.dim, 'right');
  };
}

// ---------- texture layers ----------
export const TEX_ART = {
  glass(cx, w, h, t, lv, m) {
    for (let i = 0; i < 7; i++) {
      const cyc = t * (0.4 + m) + hash(i) * 5, k = Math.floor(cyc), f = cyc - k;
      const x = 2 + hash(i, k) * (w - 4), y = 2 + hash(k, i) * (h - 9), a = Math.sin(f * Math.PI) * lv;
      cx.globalAlpha = a;
      px(cx, x, y, '#ffffff');
      if (a > 0.5) { px(cx, x - 1, y, '#6fe3ff'); px(cx, x + 1, y, '#6fe3ff'); px(cx, x, y - 1, '#6fe3ff'); px(cx, x, y + 1, '#6fe3ff'); }
    }
    cx.globalAlpha = 1;
  },
  stars(cx, w, h, t, lv, m) {
    for (let i = 0; i < 26; i++) {
      const x = ((hash(i) * w - t * (2 + m * 10) * (0.3 + hash(i, 3))) % w + w) % w, y = hash(i, 1) * (h - 7);
      cx.globalAlpha = (0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i))) * (0.3 + lv * 0.7);
      px(cx, x, y, i % 5 ? '#ffffff' : '#ffd23f');
    }
    cx.globalAlpha = 1;
  },
  choir(cx, w, h, t, lv, m) {
    ['#ff8fc7', '#c48cff', '#6fe3ff'].forEach((col, i) => {
      for (let x = 0; x < w; x++) px(cx, x, h * (0.25 + i * 0.18) + Math.sin(x * 0.18 + t * (1 + m * 2) + i * 2) * (1 + lv * 4), col);
    });
  },
  bowl(cx, w, h, t, lv, m) {
    for (let k = 0; k < 4; k++) {
      const f = (t * (0.15 + m * 0.4) + k / 4) % 1;
      cx.globalAlpha = (1 - f) * (0.3 + lv * 0.7);
      ring(cx, w / 2, (h - 6) / 2, 1 + f * w * 0.45, '#ffd23f', 0.55);
    }
    cx.globalAlpha = 1;
  },
  overtones(cx, w, h, t, lv, m) {
    const n = 8, bw = Math.max(1, Math.floor((w - 4) / n) - 1);
    for (let i = 0; i < n; i++) {
      const v = (1 / (i + 1)) * (0.5 + 0.5 * Math.sin(t * (0.5 + m * 2) * (1 + i * 0.3) + i)) * (0.3 + lv);
      const hh = Math.max(1, Math.round(v * (h - 8)));
      cx.fillStyle = CANDY[i % CANDY.length];
      cx.fillRect(2 + i * (bw + 1), h - 7 - hh, bw, hh);
    }
  },
  waves(cx, w, h, t, lv, m) {
    [0.3, 0.5, 0.7].forEach((yy, i) => {
      for (let x = 0; x < w; x++) {
        const y = h * yy * 0.9 + Math.sin(x * 0.2 - t * (1 + m * 3) * (1 + i * 0.4)) * (1 + lv * 3);
        px(cx, x, y, i === 0 ? '#ffffff' : i === 1 ? '#6fe3ff' : '#5b8cff');
      }
    });
  },
  radio(cx, w, h, t, lv, m) {
    const k = Math.floor(t * 20);
    for (let i = 0; i < 40 * (0.3 + m); i++) px(cx, hash(i, k) * w, hash(k, i) * (h - 7), '#4a4a47');
    const needle = Math.round(w * (0.5 + 0.4 * Math.sin(t * 0.3)));
    for (let x = 0; x < w; x++) px(cx, x, h * 0.45 + Math.sin(x * 0.7 + t * 9) * lv * 5 * Math.exp(-((x - needle) ** 2) / 40), '#3fd28b');
    cx.fillStyle = '#ff4f7b'; cx.fillRect(needle, 1, 1, h - 8);
  },
  crackle(cx, w, h, t, lv, m) {
    const k = Math.floor(t * (6 + m * 20));
    for (let i = 0; i < 1 + Math.round(lv * 5); i++) {
      const x = hash(i, k) * w, y = hash(k, i + 9) * (h - 7);
      px(cx, x, y, '#ffd23f'); px(cx, x + 1, y, '#ff8a3d'); px(cx, x, y + 1, '#ff8a3d');
    }
  },
  data(cx, w, h, t, lv, m) {
    for (let col = 0; col < Math.floor(w / 4); col++) {
      const sp = 3 + hash(col) * 6 * (0.3 + m), head = (t * sp + hash(col, 2) * 20) % (h + 10);
      for (let r = 0; r < 4; r++) {
        const y = Math.floor(head) - r * 6;
        if (y < -5 || y > h - 12) continue;
        cx.globalAlpha = (1 - r / 4) * (0.35 + lv * 0.65);
        pixelText(cx, hash(col, Math.floor(head / 6) - r) > 0.5 ? '1' : '0', col * 4, y, 1, r ? '#3fd28b' : '#c8ffd8');
      }
    }
    cx.globalAlpha = 1;
  },
};

export function layerPainter(p, level) {
  return (cx, w, h, u, now, c) => {
    const tex = p.tex.option, on = p.on.value, lv = on ? level() : 0;
    cx.globalAlpha = on ? 1 : 0.3;
    TEX_ART[tex]?.(cx, w, h, now / 1000, Math.max(lv, on ? 0.15 : 0.4), p.motion.value);
    cx.globalAlpha = 1;
    cx.fillStyle = '#0a0a0a'; cx.fillRect(0, h - 7, w, 7);
    pixelText(cx, p.tex.format(), 1, h - 6, 1, on ? c.fg : c.dim);
    // activity bar along the bottom edge
    cx.fillStyle = c.acc; cx.fillRect(w - 1 - Math.round(lv * 14), h - 4, Math.round(lv * 14), 2);
  };
}

// ---------- lead sprite: bobs while a note plays, notes float out ----------
export function leadPainter(p, playing) {
  const floats = [];
  let lastGate = false;
  return (cx, w, h, u, now, c) => {
    const name = p.patch.option, spr = LEAD_SPRITES[name], t = now / 1000;
    const on = playing();
    if (on && (!lastGate || Math.random() < 0.03)) floats.push({ x: w * 0.62, y: h * 0.45, t0: t, col: CANDY[floats.length % CANDY.length] });
    lastGate = on;
    const s = Math.max(1, Math.floor(Math.min((h - 8) / spr.length, (w * 0.55) / spr[0].length)));
    const bob = on ? Math.round(Math.sin(t * 8) * 1) : 0;
    drawSprite(cx, spr, 3, Math.round((h - 7 - spr.length * s) / 2) + bob, s, PAL);
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i], a = t - f.t0;
      if (a > 1.6) { floats.splice(i, 1); continue; }
      cx.globalAlpha = 1 - a / 1.6;
      pixelText(cx, '♪', f.x + a * 9 + Math.sin(a * 6) * 2, f.y - a * 10, 1, f.col);
      cx.globalAlpha = 1;
    }
    pixelText(cx, name, 1, h - 6, 1, c.fg);
  };
}

// ---------- voice cards: a creature that sings with its voice, and an LED ladder ----------
// a shared moment of joy (a discovery): every creature cheers for a few seconds
let cheerUntil = 0;
export const celebrate = (ms = 3500) => { cheerUntil = performance.now() + ms; };
const cheering = now => now < cheerUntil;

export const VOICE_LOOK = [['cat', '#ff9a6b'], ['bunny', '#7fa2ff'], ['alien', '#5fe0a0'], ['star', '#ffd23f']];

export function creaturePainter(p, [kind, body], level) {
  const spr = CREATURES[kind];
  return (cx, w, h, u, now, c) => {
    const on = p.on.value, lv = level(), t = now / 1000;
    const cheer = cheering(now), awake = (on && lv > 0.05) || cheer;
    const hop = cheer ? Math.round(Math.abs(Math.sin(t * 9)) * 3) : awake ? Math.round(Math.abs(Math.sin(t * (2 + p.pitch.norm * 6))) * lv * 3) : 0;
    // as big as the window allows, on the left; the voice's note on the right
    const s = Math.max(1, Math.min(Math.floor((h - 3) / spr.length), Math.floor(w * 0.45 / spr[0].length)));
    const x0 = 3, y0 = h - spr.length * s - 1 - hop * s;
    const note = fmt.note(p.pitch.value).split(' ')[0];
    pixelText(cx, note, w - 2, 3, h >= 20 ? 2 : 1, on ? '#fff3e0' : c.dim, 'right');
    const pal = { ...PAL, B: body, e: awake ? '#1a1a22' : body, q: cheer || (awake && lv > 0.35) ? '#ff4f7b' : '#1a1a22' };
    cx.globalAlpha = on ? 1 : 0.45;
    drawSprite(cx, spr, x0, y0, s, pal);
    if (!awake) {                                         // closed eyes: a line where the eyes were
      spr.forEach((row, r) => [...row].forEach((ch, k) => { if (ch === 'e') { cx.fillStyle = '#1a1a22'; cx.fillRect(x0 + (k - 1) * s, y0 + r * s + Math.floor(s / 2), 2 * s, Math.max(1, s / 2)); } }));
      pixelText(cx, 'z', x0 + spr[0].length * s + 2 + Math.round((t % 2) * 2), Math.max(0, y0 - Math.round((t % 2) * 3)), 1, c.dim);
    } else if (cheer) {                                   // a discovery: hearts and a bounce
      pixelText(cx, '♥', x0 + spr[0].length * s + 2, Math.max(0, y0 - Math.round((t * 4) % 4)), 1, '#ff4f7b');
      pixelText(cx, '!', x0 + spr[0].length * s + 7, Math.max(0, y0 + 1), 1, '#ffd23f');
    } else if (lv > 0.5) {                                // little notes when it's really singing
      pixelText(cx, '♪', x0 + spr[0].length * s + 2, Math.max(0, y0 + 2 - Math.round((t * 3) % 3) * 2), 1, body);
    }
    cx.globalAlpha = 1;
  };
}
export function ladderPainter(col, level) {
  return (cx, w, h) => {
    const segs = Math.floor(h / 2), lit = Math.round(level() * segs);
    for (let s = 0; s < segs; s++) {
      cx.fillStyle = s < lit ? (s > segs * 0.8 ? '#ffffff' : col) : '#24222c';
      cx.fillRect(0, h - 1 - s * 2, w, 1);
    }
  };
}

// ---------- studio effects ----------
// delay: each echo as a bar, alternating sides, along a ruler of beats
export function delayPainter(p, seconds, tempo) {
  return (cx, w, h, u, now, c) => {
    const s = seconds(), beat = 60 / tempo(), T = beat * 4, mid = Math.floor(h / 2), X = t => Math.round(2 + t / T * (w - 5));
    cx.fillStyle = '#2b4a4a';
    for (let b = 0; b <= 4; b++) cx.fillRect(X(b * beat), 1, 1, h - 2);
    cx.fillRect(0, mid, w, 1);
    cx.fillStyle = c.fg; cx.fillRect(X(0), 2, 2, h - 4);
    let lvl = p.mix.value;
    for (let k = 1; k * s <= T + 0.001 && lvl > 0.02; k++, lvl *= p.repeats.value) {
      const len = Math.max(1, Math.round(lvl * (h / 2 - 2))), left = k % 2 === 1;
      cx.fillStyle = left ? '#6fe3ff' : '#ffd23f';
      cx.fillRect(X(k * s), left ? mid - len : mid + 1, 2, len);
    }
  };
}
// a curve across the screen, with no gaps between columns
function trace(cx, w, at) {
  let prev = null;
  for (let x = 0; x < w; x++) {
    const y = at(x), a = Math.min(prev ?? y, y);
    cx.fillRect(x, a, 1, Math.max(prev ?? y, y) - a + 1);
    prev = y;
  }
}
// drive: a sine before (dim) and after the distortion
export function drivePainter(p, shapes) {
  return (cx, w, h, u, now, c) => {
    const f = Object.values(shapes)[p.shape.value], g = 0.6 * 12 ** p.drive.value;
    const Y = v => Math.round(h / 2 - 0.5 - clamp(v, -1, 1) * (h / 2 - 2)), sine = x => Math.sin(x / w * TAU * 2);
    cx.fillStyle = c.dim; trace(cx, w, x => Y(sine(x)));
    cx.fillStyle = c.acc; trace(cx, w, x => Y(f(sine(x) * g)));
    pixelText(cx, p.shape.option, 2, 2, 1, c.fg);
  };
}
// eq: the curve over the live spectrum
export function eqPainter(p, live) {
  const ac = new OfflineAudioContext(1, 1, 44100), [lo, md, hi] = [0, 1, 2].map(() => ac.createBiquadFilter());
  lo.type = 'lowshelf'; lo.frequency.value = 140; md.type = 'peaking'; md.Q.value = 0.9; hi.type = 'highshelf'; hi.frequency.value = 5000;
  let freqs, mag, ph, spec;
  return (cx, w, h, u, now, c) => {
    if (freqs?.length !== w) { freqs = Float32Array.from({ length: w }, (_, x) => 30 * 600 ** (x / w)); mag = new Float32Array(w); ph = new Float32Array(w); }
    const an = live();
    if (an) {
      spec ??= new Float32Array(an.frequencyBinCount);
      an.getFloatFrequencyData(spec);
      const hz = an.context.sampleRate / an.fftSize;
      cx.fillStyle = '#31402f';
      for (let x = 0; x < w; x += 2) {
        const n = Math.round(clamp((spec[Math.min(spec.length - 1, Math.round(freqs[x] / hz))] + 100) / 80, 0, 1) * (h - 2));
        cx.fillRect(x, h - n, 1, n);
      }
    }
    lo.gain.value = p.low.value; md.gain.value = p.mid.value; md.frequency.value = p.midhz.value; hi.gain.value = p.high.value;
    const sum = new Float32Array(w);
    for (const b of [lo, md, hi]) { b.getFrequencyResponse(freqs, mag, ph); for (let x = 0; x < w; x++) sum[x] += 20 * Math.log10(mag[x]); }
    cx.fillStyle = '#3a3a37'; cx.fillRect(0, Math.round(h / 2), w, 1);
    cx.fillStyle = c.acc; trace(cx, w, x => Math.round(h / 2 - clamp(sum[x] / 18, -1, 1) * (h / 2 - 2)));
  };
}
// compressor: how much it is turning things down right now
export function reductionPainter(get) {
  let show = 0;
  return (cx, w, h, u, now, c) => {
    const r = clamp(-get(), 0, 24);
    show = r > show ? r : show - (show - r) * 0.12;
    pixelText(cx, 'turning down', 2, 2, 1, '#8d8a80');
    pixelText(cx, show.toFixed(1) + ' dB', w - 2, 2, 1, c.fg, 'right');
    const n = Math.floor((w - 4) / 3), lit = Math.round(show / 24 * n);
    for (let i = 0; i < n; i++) { cx.fillStyle = i < lit ? (i > n * 0.6 ? '#ff4f7b' : '#ffd23f') : '#2a2620'; cx.fillRect(w - 4 - i * 3, 10, 2, h - 12); }
  };
}

// ---------- LFO: two cycles of its shape, and where it is now ----------
export function lfoPainter(p, shapes, live, seed) {
  return (cx, w, h, u, now, c) => {
    const dev = live(), f = shapes[p.shape.option], on = dev && p.on.value, turns = dev?.turns ?? 0, n = Math.floor(turns), base = n - (n % 2);
    const Y = v => Math.round(h / 2 - 0.5 - v * (h / 2 - 3)), at = x => { const t = x / w * 2, k = Math.floor(t); return f(t - k, base + k, seed); };
    cx.fillStyle = '#24402a'; cx.fillRect(0, Math.round(h / 2), w, 1);
    cx.fillStyle = on ? c.acc : c.dim; trace(cx, w, x => Y(at(x)));
    if (!on) return;
    const x = Math.round((turns - base) / 2 * w), y = Y(dev.value);
    cx.fillStyle = '#ffffff'; cx.fillRect(x - 1, y - 1, 3, 3);
    cx.globalAlpha = 0.3; cx.fillRect(x, 0, 1, h); cx.globalAlpha = 1;
  };
}

// ---------- sampler: the recording, the part in use, and what is sounding ----------
export function samplePainter(p, sizes, live) {
  return (cx, w, h, u, now, c) => {
    const dev = live();
    if (dev?.take) {
      const t = dev.ac.currentTime - dev.clock.at, k = clamp(t / dev.clock.len, 0, 1);
      pixelText(cx, t < 0 ? 'starts on the next bar' : 'recording', w / 2, h / 2 - 8, 1, '#ff4f7b', 'center');
      cx.fillStyle = '#3a1b26'; cx.fillRect(4, Math.round(h / 2) + 2, w - 8, 4);
      cx.fillStyle = '#ff4f7b'; cx.fillRect(4, Math.round(h / 2) + 2, Math.round((w - 8) * k), 4);
      return;
    }
    if (!dev?.buf) {
      pixelText(cx, dev ? 'empty' : 'asleep', w / 2, h / 2 - 8, 1, c.dim, 'center');
      pixelText(cx, dev ? 'get something playing, then press sample' : 'press space to start', w / 2, h / 2 + 1, 1, c.fg, 'center');
      return;
    }
    const len = sizes[p.size.option], from = p.start.value * (1 - len), x0 = Math.round(from * w), x1 = Math.max(x0 + 2, Math.round((from + len) * w)), mid = Math.floor(h / 2);
    cx.fillStyle = '#2c2440'; cx.fillRect(x0, 0, x1 - x0, h);
    for (let x = 0; x < w; x++) {
      const v = Math.max(1, Math.round(Math.sqrt(dev.peaks[Math.floor(x / w * 256)]) * (mid - 1)));
      cx.fillStyle = x >= x0 && x < x1 ? '#ffd23f' : '#6d678a';
      cx.fillRect(x, mid - v, 1, v * 2);
    }
    cx.fillStyle = '#ffffff';
    for (const v of dev.voices) if (v.at != null && !v.end) cx.fillRect(Math.round(v.at * w), 0, 1, h);
  };
}

// ---------- envelope: its shape (note held for a while, then let go), and how high it is now ----------
export function envPainter(p, live) {
  return (cx, w, h, u, now, c) => {
    const dev = live(), notes = p.trigger.value === 0, s = { attack: p.attack.value, decay: p.decay.value, sustain: p.sustain.value, release: p.release.value };
    // square-root time: short attacks stay visible next to long tails
    const hold = s.attack + s.decay * 1.1, total = notes ? hold + s.release : hold, top = rise(hold, 0, s, true);
    const at = x => (notes ? (x < hold ? rise(x, 0, s, true) : fall(x - hold, top, s.release)) : rise(x, 0, s, false));
    const W = w - 12, Y = v => Math.round(h - 3 - v * (h - 7)), lit = dev && p.on.value;
    cx.fillStyle = '#24402a'; cx.fillRect(0, h - 2, w, 1);
    if (notes) { const x = Math.round(Math.sqrt(hold / total) * W); for (let y = 2; y < h - 2; y += 3) cx.fillRect(x, y, 1, 1); }
    cx.fillStyle = lit ? c.acc : c.dim;
    let last = Y(0);
    for (let x = 0; x < W; x++) { const y = Y(at((x / W) ** 2 * total)); cx.fillRect(x, Math.min(y, last), 1, Math.abs(y - last) + 1); last = y; }
    // the level now, as a bar on the right
    cx.fillStyle = '#24402a'; cx.fillRect(w - 7, 2, 5, h - 5);
    if (lit) { const y = Y(dev.value); cx.fillStyle = '#ffffff'; cx.fillRect(w - 7, y, 5, h - 3 - y); }
  };
}

// ---------- arpeggiator: the notes it runs through, the one playing lit ----------
export function arpPainter(p, live) {
  return (cx, w, h, u, now, c) => {
    const dev = live(), list = dev && p.on.value ? dev.notes() : [];
    if (!list.length) { pixelText(cx, !dev ? 'press space to start' : p.on.value ? 'hold a key: A to L' : 'off', w / 2, h / 2 - 3, 1, c.dim, 'center'); return; }
    const lo = Math.log2(Math.min(...list)), hi = Math.log2(Math.max(...list)), cell = Math.min(16, Math.floor((w - 2) / list.length)), x0 = Math.round((w - cell * list.length) / 2);
    list.forEach((hz, i) => {
      const y = Math.round(h - 5 - (hi > lo ? (Math.log2(hz) - lo) / (hi - lo) : 0.5) * (h - 14)), on = i === dev.at;
      cx.fillStyle = on ? '#ffffff' : '#4fb3ff';
      cx.fillRect(x0 + i * cell + 1, y, Math.max(1, cell - 2), 3);
      if (on) pixelText(cx, fmt.note(hz).split(' ')[0], clamp(x0 + (i + 0.5) * cell, 7, w - 7), y - 7, 1, '#ffffff', 'center');
    });
  };
}

// ---------- poly synth: a strip of keys, the sounding ones lit ----------
export function polyPainter(p, live, home) {
  return (cx, w, h, u, now, c) => {
    const dev = live(), n = Math.floor(w / 3), lo = home() * 2 ** (p.oct.value - 0.5), x0 = Math.floor((w - n * 3) / 2);
    for (let i = 0; i < n; i++) { cx.fillStyle = i % 12 === 6 ? '#4a3f63' : '#2a2438'; cx.fillRect(x0 + i * 3, h - 7, 2, 5); }
    for (const v of dev?.voices ?? []) {
      const i = Math.round(12 * Math.log2(v.hz / lo)), a = v.end ? clamp((v.end - dev.ac.currentTime) / 2, 0.1, 0.6) : 1;
      if (i < 0 || i >= n) continue;
      cx.globalAlpha = a; cx.fillStyle = '#ffd23f'; cx.fillRect(x0 + i * 3, 3, 2, h - 12);
      cx.fillStyle = '#ffffff'; cx.fillRect(x0 + i * 3, h - 7, 2, 5); cx.globalAlpha = 1;
    }
    if (!dev) pixelText(cx, 'press space', w / 2, 3, 1, c.dim, 'center');
  };
}

// ---------- pitch shifter: the sound (middle line) and its copy, one line per octave ----------
export function pitchPainter(p) {
  return (cx, w, h, u, now) => {
    const Y = st => Math.round(h / 2 - st / 24 * (h / 2 - 4)), st = p.shift.value + p.bend.value, t = now / 1000, m = p.mix.value;
    for (const o of [-24, -12, 0, 12, 24]) { cx.fillStyle = o ? '#2b2440' : '#4a3f6b'; for (let x = 0; x < w; x += 3) cx.fillRect(x, Y(o), 1, 1); }
    const wave = (y, f, col, a) => { cx.globalAlpha = a; cx.fillStyle = col; for (let x = 0; x < w; x++) cx.fillRect(x, Math.round(y + Math.sin(x * 0.22 * f - t * 3) * 2), 1, 1); cx.globalAlpha = 1; };
    wave(Y(0), 1, '#8f8aff', 0.25 + 0.75 * (1 - m));
    wave(Y(st), 2 ** (st / 12), '#ff8a3d', 0.15 + 0.85 * m);
  };
}

// ---------- volume follower: the last few seconds of what it hears ----------
export function followPainter(live) {
  const past = [];
  return (cx, w, h, u, now, c) => {
    const dev = live();
    past.push(dev ? dev.value : 0);
    while (past.length > w) past.shift();
    cx.fillStyle = dev ? c.acc : c.dim;
    past.forEach((v, i) => { const y = Math.round(v * (h - 5)); cx.fillRect(w - past.length + i, h - 2 - y, 1, y + 1); });
    if (dev) { cx.fillStyle = '#ffffff'; cx.fillRect(w - 2, h - 2 - Math.round(dev.value * (h - 5)), 2, 2); }
  };
}

// ---------- freeze: the sound running by; frozen, it stands still and ice grows on it ----------
export function freezePainter(p, level, live) {
  const past = [];
  let held = null, n = -1;
  return (cx, w, h, u, now) => {
    const on = p.hold.value && live(), mid = Math.floor(h / 2);
    past.push(level());
    while (past.length > w) past.shift();
    if (!on) held = null;
    else if (!held || n !== live().n) { held = [...past]; n = live().n; }
    (held ?? past).forEach((v, i, a) => {
      const x = w - a.length + i, y = Math.round(v * (mid - 3)) + (held && v > 0.02 ? Math.round(hash(i, n) * 3) : 0);
      cx.fillStyle = held ? (hash(i, 3) < 0.25 ? '#ffffff' : '#9fe8ff') : '#3f6f9a';
      cx.fillRect(x, mid - y, 1, y * 2 + 1);
    });
    if (!held) return;
    for (let i = 0; i < 9; i++) {
      cx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(now / 700 + i * 2)); cx.fillStyle = '#ffffff';
      const x = Math.floor(hash(i, n + 1) * (w - 4)) + 2, y = Math.floor(hash(i, n + 2) * (h - 4)) + 2;
      cx.fillRect(x - 1, y, 3, 1); cx.fillRect(x, y - 1, 1, 3);
    }
    cx.globalAlpha = 1;
  };
}
