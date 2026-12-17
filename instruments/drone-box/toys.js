// DB-4 8-bit screens: little animated pictures of what each effect, texture layer and lead
// sound is doing. Read-only: they draw from params, the clock and engine analyser taps.
import { pixelText, drawSprite, spriteCanvas, fmt } from '../../kit/kit.js';
import { P, MACROS } from './params.js';
import { PAL, ICONS, LEAD_SPRITES, CREATURES } from './sprites.js';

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

// ---------- FX: one picture per effect type ----------
const FX_ART = {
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

function fxPainter(n) {
  return (cx, w, h, u, now, c) => {
    const type = P[`FX${n}.type`].option, on = P[`FX${n}.on`].value;
    const s = { mix: P[`FX${n}.mix`].value, rate: 0.1 + P[`FX${n}.motion`].value * 1.4, tone: P[`FX${n}.tone`].value };
    const t = on ? now / 1000 : 0;
    cx.globalAlpha = on ? 1 : 0.3;
    FX_ART[type]?.(cx, w, h, t, s, c);
    cx.globalAlpha = 1;
    pixelText(cx, type, 2, 2, 1, on ? c.fg : c.dim);
    // mix gauge down the right edge
    cx.fillStyle = c.dim; cx.fillRect(w - 2, 1, 1, h - 2);
    cx.fillStyle = on ? c.fg : c.dim; const mh = Math.round((h - 2) * s.mix); cx.fillRect(w - 2, h - 1 - mh, 1, mh);
    if (!on) pixelText(cx, 'zz', w - 5, h - 7, 1, c.dim, 'right');
  };
}

// ---------- texture layers ----------
const TEX_ART = {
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

function layerPainter(n, levels) {
  return (cx, w, h, u, now, c) => {
    const tex = P[`L${n}.tex`].option, on = P[`L${n}.on`].value, lv = on ? levels[n - 1] : 0;
    cx.globalAlpha = on ? 1 : 0.3;
    TEX_ART[tex]?.(cx, w, h, now / 1000, Math.max(lv, on ? 0.15 : 0.4), P[`L${n}.motion`].value);
    cx.globalAlpha = 1;
    cx.fillStyle = '#0a0a0a'; cx.fillRect(0, h - 7, w, 7);
    pixelText(cx, tex, 1, h - 6, 1, on ? c.fg : c.dim);
    // activity bar along the bottom edge
    cx.fillStyle = c.acc; cx.fillRect(w - 1 - Math.round(lv * 14), h - 4, Math.round(lv * 14), 2);
  };
}

// ---------- lead sprite: bobs while a note plays, notes float out ----------
function leadPainter(engine) {
  const floats = [];
  let lastGate = false;
  return (cx, w, h, u, now, c) => {
    const name = P['lead.patch'].option, spr = LEAD_SPRITES[name], t = now / 1000;
    const playing = engine.running && (engine.held?.length > 0 || !!P['lead.hold'].value);
    if (playing && (!lastGate || Math.random() < 0.03)) floats.push({ x: w * 0.62, y: h * 0.45, t0: t, col: CANDY[floats.length % CANDY.length] });
    lastGate = playing;
    const s = Math.max(1, Math.floor(Math.min((h - 8) / spr.length, (w * 0.55) / spr[0].length)));
    const bob = playing ? Math.round(Math.sin(t * 8) * 1) : 0;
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

// ---------- macro screen: what each big knob is pushing right now ----------
function macroPainter() {
  const ids = Object.keys(MACROS), cols = ['#ff8fc7', '#ffd23f', '#3fd28b', '#c48cff'];
  return (cx, w, h, u, now, c) => {
    const bw = Math.floor((w - 2) / ids.length);
    ids.forEach((id, i) => {
      const v = P[id].value, x = 1 + i * bw, mid = Math.round((h - 7) / 2), len = Math.round(Math.abs(v) * (mid - 1));
      cx.fillStyle = c.dim; cx.fillRect(x + 1, mid, bw - 3, 1);
      cx.fillStyle = cols[i];
      cx.fillRect(x + 2, v > 0 ? mid - len : mid + 1, bw - 5, len);
      // face on each bar: happier the further it's pushed
      const fy = v > 0 ? mid - len - 3 : mid + len + 1;
      px(cx, x + bw / 2 - 2, clamp(fy, 0, h - 10), c.fg); px(cx, x + bw / 2 + 1, clamp(fy, 0, h - 10), c.fg);
      pixelText(cx, MACROS[id].label.slice(0, 4), x + bw / 2 - 1, h - 6, 1, cols[i], 'center');
    });
  };
}

// ---------- voice cards: a creature that sings with its voice, and an LED ladder ----------
const VOICE_LOOK = [['cat', '#ff9a6b'], ['bunny', '#7fa2ff'], ['alien', '#5fe0a0'], ['star', '#ffd23f']];

function creaturePainter(i, levels) {
  const [kind, body] = VOICE_LOOK[i], spr = CREATURES[kind];
  return (cx, w, h, u, now, c) => {
    const on = P[`v${i + 1}.on`].value, lv = levels.voices[i], t = now / 1000;
    const awake = on && lv > 0.05, hop = awake ? Math.round(Math.abs(Math.sin(t * (2 + P[`v${i + 1}.pitch`].norm * 6))) * lv * 3) : 0;
    // as big as the window allows, on the left; the voice's note on the right
    const s = Math.max(1, Math.min(Math.floor((h - 3) / spr.length), Math.floor(w * 0.45 / spr[0].length)));
    const x0 = 3, y0 = h - spr.length * s - 1 - hop * s;
    const note = fmt.note(P[`v${i + 1}.pitch`].value).split(' ')[0];
    pixelText(cx, note, w - 2, 3, h >= 20 ? 2 : 1, on ? '#fff3e0' : c.dim, 'right');
    const pal = { ...PAL, B: body, e: awake ? '#1a1a22' : body, q: awake && lv > 0.35 ? '#ff4f7b' : '#1a1a22' };
    cx.globalAlpha = on ? 1 : 0.45;
    drawSprite(cx, spr, x0, y0, s, pal);
    if (!awake) {                                         // closed eyes: a line where the eyes were
      spr.forEach((row, r) => [...row].forEach((ch, k) => { if (ch === 'e') { cx.fillStyle = '#1a1a22'; cx.fillRect(x0 + (k - 1) * s, y0 + r * s + Math.floor(s / 2), 2 * s, Math.max(1, s / 2)); } }));
      pixelText(cx, 'z', x0 + spr[0].length * s + 2 + Math.round((t % 2) * 2), Math.max(0, y0 - Math.round((t % 2) * 3)), 1, c.dim);
    } else if (lv > 0.5) {                                // little notes when it's really singing
      pixelText(cx, '♪', x0 + spr[0].length * s + 2, Math.max(0, y0 + 2 - Math.round((t * 3) % 3) * 2), 1, body);
    }
    cx.globalAlpha = 1;
  };
}
function ladderPainter(i, levels) {
  const col = VOICE_LOOK[i][1];
  return (cx, w, h) => {
    const segs = Math.floor(h / 2), lit = Math.round(levels.voices[i] * segs);
    for (let s = 0; s < segs; s++) {
      cx.fillStyle = s < lit ? (s > segs * 0.8 ? '#ffffff' : col) : '#24222c';
      cx.fillRect(0, h - 1 - s * 2, w, 1);
    }
  };
}

export function mountToys(engine, levels) {
  // sound-reactive light: each module's glow follows its own level (voices, layers) or the output
  const sections = [...document.querySelectorAll('.rack .section')], outBuf = new Float32Array(256);
  const last = new Map();
  let outLvl = 0;
  let lastPulse = 0;
  const pulse = now => {
    requestAnimationFrame(pulse);
    if (now - lastPulse < 50) return;
    lastPulse = now;
    if (engine.running && engine.meters) {
      engine.meters[0].getFloatTimeDomainData(outBuf);
      let s = 0;
      for (const x of outBuf) s += x * x;
      outLvl = Math.max(clamp((20 * Math.log10(Math.sqrt(s / outBuf.length) + 1e-6) + 50) / 40, 0, 1), outLvl - 0.03);
    } else outLvl = 0;
    for (const el of sections) {
      const th = el.dataset.theme || '', m = th.match(/^blip(\d)/);
      const tex = el.querySelector('[id^="texscreen"]');
      const v = m ? levels.voices[m[1] - 1] : tex ? levels[tex.id.slice(-1) - 1] : outLvl * 0.7;
      const q = Math.round(v * 20) / 20;
      if (last.get(el) !== q) { last.set(el, q); el.style.setProperty('--pulse', q); }
    }
  };
  requestAnimationFrame(pulse);
  [0, 1, 2, 3].forEach(i => {
    const s = document.getElementById(`creature${i + 1}`), l = document.getElementById(`ladder${i + 1}`);
    if (s) s.paint = creaturePainter(i, levels);
    if (l) l.paint = ladderPainter(i, levels);
  });
  const $ = id => document.getElementById(id);
  [1, 2].forEach(n => { const s = $(`fxscreen${n}`); if (s) s.paint = fxPainter(n); });
  [1, 2, 3].forEach(n => { const s = $(`texscreen${n}`); if (s) s.paint = layerPainter(n, levels); });
  if ($('leadscreen')) $('leadscreen').paint = leadPainter(engine);
  if ($('macroscreen')) $('macroscreen').paint = macroPainter();
  // nameplates: <section data-model="PUFF-05" data-icon="cloud">
  document.querySelectorAll('[data-model]').forEach(el => {
    const tag = document.createElement('div');
    tag.className = 'model';
    if (ICONS[el.dataset.icon]) tag.append(spriteCanvas(ICONS[el.dataset.icon], PAL, 2));
    tag.append(el.dataset.model);
    el.append(tag);
    const h3 = el.querySelector(':scope > h3');
    if (el.dataset.jp && h3) { const jp = document.createElement('small'); jp.className = 'jp'; jp.textContent = el.dataset.jp; h3.append(jp); }
    const sn = document.createElement('div');
    sn.className = 'serial';
    const code = [...el.dataset.model].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 9000, 7);
    sn.textContent = `SN ${el.dataset.model.replace(/[^A-Z]/g, '').slice(0, 4)}-${1000 + code} · 2045`;
    el.append(sn);
    if (el.dataset.deco) { const d = document.createElement('i'); d.className = 'deco ' + el.dataset.deco; el.append(d); }
  });
}
