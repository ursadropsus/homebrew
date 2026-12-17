// DB-4 8-bit screens and device dressing: the macro screen, the sound-reactive glow and the
// nameplates. Device screens (fx, textures, lead, creatures) come from devices/painters.js.
import { pixelText, spriteCanvas } from '../../kit/kit.js';
import { P, MACROS, RACK } from './params.js';
import { PAL, ICONS } from '../../devices/sprites.js';
import { clamp, px, fxPainter, layerPainter, leadPainter, creaturePainter, ladderPainter, VOICE_LOOK } from '../../devices/painters.js';

const dev = id => RACK.find(d => d.id === id).p;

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
      const v = m ? levels.voices[m[1] - 1]() : tex ? levels[tex.id.slice(-1) - 1]() : outLvl * 0.7;
      const q = Math.round(v * 20) / 20;
      if (last.get(el) !== q) { last.set(el, q); el.style.setProperty('--pulse', q); }
    }
  };
  requestAnimationFrame(pulse);
  [0, 1, 2, 3].forEach(i => {
    const s = document.getElementById(`creature${i + 1}`), l = document.getElementById(`ladder${i + 1}`);
    if (s) s.paint = creaturePainter(dev(`blip${i + 1}`), VOICE_LOOK[i], levels.voices[i]);
    if (l) l.paint = ladderPainter(VOICE_LOOK[i][1], levels.voices[i]);
  });
  const $ = id => document.getElementById(id);
  [1, 2].forEach(n => { const s = $(`fxscreen${n}`); if (s) s.paint = fxPainter(dev(`zap${n}`)); });
  [1, 2, 3].forEach(n => { const s = $(`texscreen${n}`); if (s) s.paint = layerPainter(dev(`sprout${n}`), levels[n - 1]); });
  if ($('leadscreen')) $('leadscreen').paint = leadPainter(dev('melody'), () => engine.running && (engine.held?.length > 0 || !!P['lead.hold'].value));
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
