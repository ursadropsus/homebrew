// The will: how a career begins (docs/career.md). A letter from someone who left you their workshop, with three blanks: the
// heirloom, the knack and the place. Picking fills them in; signing keeps the choices in the career's origin and starts the studio.
// Who wrote it is never said. The letter is ink on paper; what can be picked is in colour (module pictures, creatures, postcards).
import { HEIRLOOMS, KNACKS, SHOPS, loadMakers } from './career.js';
import { SCENES } from '../../scenes/scenes.js';
import { keyIn } from './modes.js';

const thumb = t => new URL(`../../devices/bodies/${t}/thumb.webp`, import.meta.url).href;
const card = id => new URL(`../../scenes/${id}/card.webp`, import.meta.url).href;
const PLACES = SCENES.filter(s => s.folder && SHOPS[s.id]);      // a career begins where something is sold
// how the letter says where the place is ("the key to my place …")
const AT = { campfire: 'by the campfire', balcony: 'on the city balcony', beach: 'on the beach', orbit: 'in orbit', foundry: 'at the foundry', coast: 'on the neon coast' };
// a mind without a body: an inked whorl, for the infomorph
const MIND = `<svg viewBox="0 0 120 90" class="mind" aria-hidden="true"><path d="M60 45c0-4 5-6 8-3s1 10-6 11-14-6-12-15 13-15 22-11 15 14 11 24-17 18-28 15-21-15-18-27 18-23 32-22"/>
  <path class="dots" d="M18 20h1M100 18h1M106 64h1M14 70h1M30 8h1M90 80h1"/></svg>`;

// the workshop: an ink drawing (will/make.py), with spots where the choices appear in colour: the heirloom on the bench, the place's
// postcard on the pegboard, the knack's creature on the shelf (workshop.json says where; w = width there, as a share of the picture)
const ROOM = new URL('will/workshop.webp', import.meta.url).href;
const SIZE = { heirloom: 1.5, place: 1.5, knack: 1.9 };      // how much bigger than the spot's own width each picture is drawn

export async function showWill(el, done) {
  const [makers, spots] = await Promise.all([loadMakers(), fetch(new URL('will/workshop.json', import.meta.url)).then(r => r.json()).catch(() => null)]);
  el.innerHTML = `<div class="room"><img class="ink" src="${ROOM}" alt="">${spots ? ['place', 'knack', 'heirloom'].map(k => `<span class="put ${k}" data-put="${k}"
    style="left:${spots[k].x * 100}%;top:${spots[k].y * 100}%;width:${spots[k].w * SIZE[k] * 100}%"></span>`).join('') : ''}</div><div class="page"></div>`;
  const page = el.querySelector('.page'), shown = {};
  // what was picked pops out of the drawing at its spot
  const furnish = () => {
    for (const k of ['heirloom', 'knack', 'place']) {
      const at = el.querySelector(`[data-put="${k}"]`);
      if (!at || shown[k] === pick[k]) continue;
      shown[k] = pick[k];
      const c = CHOICES[k].list.find(x => x.id === pick[k]);
      at.innerHTML = c ? c.pic : '';
      at.classList.remove('popped'); void at.offsetWidth; if (c) at.classList.add('popped');
    }
  };
  const pick = { heirloom: null, knack: null, place: null };
  let open = 'heirloom';
  const who = id => (SHOPS[id] ?? []).map(m => makers[m]?.name).filter(Boolean).join(' · ');
  const CHOICES = {
    heirloom: { title: 'what they kept back for you', list: HEIRLOOMS.map(h => ({ id: h.type, name: h.what, fill: h.what, line: h.why, pic: `<img src="${thumb(h.type)}" alt="">` })) },
    knack: { title: 'a knack, for the rest of your life', list: KNACKS.map(k => ({ id: k.id, name: k.id === 'infomorph' ? 'infomorph' : k.what, fill: k.what, line: k.says, pic: k.creature ? `<img src="${thumb(k.creature)}" alt="">` : MIND })) },
    place: { title: 'where the key fits', list: PLACES.map(s => ({ id: s.id, name: s.name, fill: AT[s.id] ?? `at ${s.name}`, line: who(s.id) ? `sold there: ${who(s.id)}` : '', pic: `<img src="${card(s.id)}" alt="">`, postcard: true })) },
  };
  const named = (k, id) => CHOICES[k].list.find(c => c.id === id)?.fill;
  const SAY = { heirloom: 'pick the heirloom', knack: 'pick the knack', place: 'pick the place' };
  const blank = k => `<button class="blank${pick[k] ? ' filled' : ''}${open === k ? ' open' : ''}" data-blank="${k}" aria-label="${SAY[k]}${pick[k] ? ': ' + named(k, pick[k]) : ''}">${pick[k] ? named(k, pick[k]) : '&nbsp;'.repeat(14)}</button>`;

  function draw() {
    const h = HEIRLOOMS.find(x => x.type === pick.heirloom), ready = pick.heirloom && pick.knack && pick.place;
    page.innerHTML = `<div class="letter">
        <p>If you are reading this, the workshop is yours.</p>
        <p>Most of it went to settle what I owed. I kept back what mattered.</p>
        <p class="leave">To you I leave my ${blank('heirloom')}, my knack for ${blank('knack')}, and the key to my place ${blank('place')}.</p>
        <p>Feed the creatures. They will feed you.</p>
        <p class="sign">— x</p>
        <p class="ps${h ? ' on' : ''}">${h ? `P.S. The ${h.what}: ${h.why}.` : '&nbsp;'}</p>
        <button class="signit" ${ready ? '' : 'disabled'}>${ready ? 'sign, and begin' : 'fill in the blanks'}</button>
      </div>
      <div class="tray" role="group" aria-label="${CHOICES[open].title}">
        <h3>${CHOICES[open].title}</h3>
        <div class="things${open === 'place' ? ' cards' : ''}">${CHOICES[open].list.map((c, i) => `<button class="thing${pick[open] === c.id ? ' picked' : ''}${c.postcard ? ' postcard' : ''}" data-id="${c.id}" style="--i:${i}">
          <span class="pic">${c.pic}</span><b>${c.name}</b><small>${c.line}</small></button>`).join('')}</div>
      </div>`;
    for (const b of el.querySelectorAll('[data-blank]')) b.addEventListener('click', () => { open = b.dataset.blank; draw(); el.querySelector('.thing')?.focus(); });
    for (const b of el.querySelectorAll('.thing')) b.addEventListener('click', () => choose(b.dataset.id));
    el.querySelector('.signit').addEventListener('click', sign);
    furnish();
  }
  // a choice fills its blank (written in, see will.css) and the next empty blank opens
  function choose(id) {
    pick[open] = id;
    const next = ['heirloom', 'knack', 'place'].find(k => !pick[k]);
    const was = open;
    if (next) open = next;
    draw();
    el.querySelector(`[data-blank="${was}"]`).classList.add('written');
    (next ? el.querySelector('.thing') : el.querySelector('.signit'))?.focus({ preventScroll: true });
  }
  function sign() {
    try {
      localStorage.setItem(keyIn('career', 'homebrew.studio.origin'), JSON.stringify(pick));
      localStorage.setItem(keyIn('career', 'homebrew.studio.scene'), JSON.stringify({ scene: pick.place, light: 0.6 }));
    } catch {}
    el.classList.add('signed');
    setTimeout(done, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);
  }
  draw();
  el.hidden = false;
  el.querySelector('.thing')?.focus({ preventScroll: true });
}
