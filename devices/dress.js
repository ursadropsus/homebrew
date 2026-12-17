// Device dressing: nameplate sticker (icon + model), Japanese sub-label, serial number and
// a decoration, generated from data-model / data-icon / data-jp / data-deco on a section.
import { spriteCanvas } from '../kit/kit.js';
import { PAL, ICONS } from './sprites.js';

export function dress(el) {
  if (el.querySelector(':scope > .model')) return;
  const tag = document.createElement('div');
  tag.className = 'model';
  if (ICONS[el.dataset.icon]) tag.append(spriteCanvas(ICONS[el.dataset.icon], PAL, 2));
  tag.append(el.dataset.model);
  el.append(tag);
  const h3 = el.querySelector(':scope > h3');
  if (el.dataset.jp && h3) { const jp = document.createElement('small'); jp.className = 'jp'; jp.textContent = el.dataset.jp; h3.append(jp); }
  const sn = document.createElement('div');
  sn.className = 'serial';
  const code = [...(el.dataset.serial || el.dataset.model)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 9000, 7);
  sn.textContent = `SN ${el.dataset.model.replace(/[^A-Z]/g, '').slice(0, 4)}-${1000 + code} · 2045`;
  el.append(sn);
  if (el.dataset.deco) { const d = document.createElement('i'); d.className = 'deco ' + el.dataset.deco; el.append(d); }
}
