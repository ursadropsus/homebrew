// CHICHA BAND by Fosforo. Four players on coloured floors (a click takes one out), and the guitar across the front: the band's guitarist lights up its frets,
// and it can be played: press on the neck to pick a note, move along it to slide, up or down to bend. Every fret is a note of the tune's scale. Below it lie its pedals.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { GROOVES, PLAYERS, TUNES, WHO } from '../chicha.js';

const NAMES = Object.keys(PLAYERS), PUMP = [1.5, 1.6, 2.2, 2.2, 1.4], PEDALS = { wah: 'wah', fuzz: 'fuzz', trem: 'tremolo', echo: 'echo' }, NEON = ['#ff4fa0', '#fff04a', '#38f0a0'];

export default await makeBody('chicha', [30, 19], {
  extra: (L, n, q) => {
    const key = id => { const b = L.buttons.find(x => x.id === id); return `${place(b)};${raised(L, b.lift)}`; }, O = L.organ, w = O.w / O.keys, G = L.gourd, K = L.neck;
    const inside = { drums: 0, bass: 2 }, cut = (b, m) => `<i class="cutout" data-x="${m.x - m.r}" data-y="${m.y - m.r}" style="left:${m.x - m.r - b.x - 5}px;top:${m.y - m.r - b.y - 5}px;width:${m.r * 2}px;height:${m.r * 2}px"></i>`;
    const more = { guiro: b => `<i class="scraper" style="left:${G.x - b.x - 5 - G.w * 0.3}px;top:${G.y - b.y - 44}px"></i>`, organ: b => Array.from({ length: O.keys }, (_, i) => `<i class="okey" style="left:${O.x + w * i - b.x - 5}px;top:${O.y - b.y - 5}px;width:${w - 1.5}px;height:${O.h}px"></i>`).join('') };
    return `<hb-screen class="count" style="${place(L.screen)}"></hb-screen>
    ${L.boxes.map(b => `<button class="spk" data-toggle="${q(b.id)}" aria-label="${PLAYERS[b.id].label}" title="${PLAYERS[b.id].label}: a click takes them out, another brings them back" style="${place(b, 5)}">${b.id in inside ? L.moves.filter(m => m.p === inside[b.id]).map(m => cut(b, m)).join('') : more[b.id](b)}<i class="heat"></i></button>`).join('')}
    <svg class="wires" aria-hidden="true" viewBox="0 0 ${L.size[0]} ${L.size[1]}" style="${raised(L, K.top)}">${[0, 1, 2, 3, 4, 5].map(i => `<path stroke-width="${(1 + i * 0.22).toFixed(2)}"/>`).join('')}</svg>
    ${L.frets.map(f => `<i class="fretglow" style="left:${f.x}px;top:${K.y}px;width:${f.w}px;height:${K.h}px;${raised(L, 13)}"></i>`).join('')}
    <button class="fretneck" aria-label="guitar: arrow keys choose a fret, enter picks it" title="play it: press on the neck, move along it to slide, up or down to bend" style="left:${L.frets[0].x}px;top:${K.y - 7}px;width:${L.frets.at(-1).x + L.frets.at(-1).w - L.frets[0].x}px;height:${K.h + 14}px;${raised(L, 14)}"></button>
    ${L.pedals.map(b => `<button class="pedal" data-toggle="${q(b.id)}" aria-label="${PEDALS[b.id]}" style="left:${b.x + 4}px;top:${b.y + 68}px;width:${b.w - 8}px;height:${b.h - 72}px;${raised(L, 11)}"><i class="led"></i><b>${PEDALS[b.id]}</b></button>`).join('')}
    <button class="cap k-own" data-toggle="${q('guitar')}" aria-label="the guitar plays along" title="does the guitarist play, or is the guitar yours?" style="${key('mute')}">plays</button>
    <button class="cap" data-do="break" style="${key('break')}" title="the next bar: one hit together, then silence until the timbales roll back in">break</button>
    <button class="cap k-solo" data-do="solo" style="${key('solo')}" title="from the next bar: eight bars for the next player">solo</button>
    ${around(L, 'tune', Object.keys(TUNES), 25)}${around(L, 'groove', Object.keys(GROOVES), 25)}${around(L, 'who', WHO, 25)}${number('CHICHA BAND', n, 'left:420px;top:50px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), all = s => [...el.querySelectorAll(s)], { p } = inst, still = matchMedia('(prefers-reduced-motion: reduce)'), shell = $('.shell'), M = L.margin, K = L.neck, F = L.frets, box = Object.fromEntries(L.boxes.map((b, i) => [b.id, all('.spk')[i]]));
    for (const k of ['tune', 'groove', 'who']) pick(el, inst, k);
    for (const c of all('.cutout')) { c.style.backgroundImage = `url("${shell.src}")`; c.style.backgroundSize = `${L.size[0] + M.left + M.right}px ${L.size[1] + M.top + M.bottom}px`; c.style.backgroundPosition = `${-(M.left + +c.dataset.x)}px ${-(M.top + +c.dataset.y)}px`; }
    const pieces = NAMES.map(k => [...(box[k]?.querySelectorAll('.cutout') ?? [])]), heat = NAMES.map(k => box[k]?.querySelector('.heat')), okeys = all('.okey'), glows = all('.fretglow'), wires = all('.wires path'), stick = $('.scraper'), neck = $('.fretneck');
    const glow = Array(F.length).fill(0), press = Array(okeys.length).fill(0), swing = Array(6).fill(0), from = Array(6).fill(K.nut), bent = Array(6).fill(0), move = [0, 0, 0, 0, 0], drawn = {}; let rub = null;
    const set = (key, node, prop, v) => { if (drawn[key] !== v) { drawn[key] = v; node.style[prop] = v; } }, awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };
    const ready = () => { if (!awake()) return false; if (p.on.value) return true; host.say('the band is off', 'the footswitch starts it', 2200); return false; }, light = b => { b.classList.add('busy'); setTimeout(() => b.classList.remove('busy'), 500); };
    $('[data-do="break"]').addEventListener('click', e => { if (ready()) { inst.dev.stops(); light(e.currentTarget); } });
    $('[data-do="solo"]').addEventListener('click', e => { if (ready()) { const who = inst.dev.give(); light(e.currentTarget); if (who) host.say(`solo: ${PLAYERS[who].label}`, 'from the next bar', 2200); else host.say('nobody is left to solo', 'bring guitar, organ or drums back', 2600); } });

    // ---------- the guitar in the player's hands ----------
    const wireOf = n => Math.max(0, Math.min(5, 5 - Math.floor(n / F.length * 6))), rowOf = i => K.y + 5 + i * (K.h - 10) / 5; let mine = null;
    const play = (n, bend = 0) => { inst.dev?.hand(n, bend); const i = wireOf(n); if (mine && mine.n === n) { mine.bend = bend; bent[mine.i] = -bend * 5 * (mine.way ?? 1); return; } if (mine) bent[mine.i] = 0; swing[i] = 1; from[i] = F[n].x + F[n].w - 3; bent[i] = 0; glow[n] = 1.2; mine = { n, i, bend, way: mine?.way }; };
    const drop = () => { if (!mine) return; inst.dev?.hand(null); bent[mine.i] = 0; swing[mine.i] *= 0.3; mine = null; };
    neck.addEventListener('pointerdown', e => {
      if (e.button || !awake()) return; neck.setPointerCapture(e.pointerId); const y0 = e.clientY, scale = () => neck.getBoundingClientRect(), at = m => { const r = scale(), x = F[0].x + (m.clientX - r.left) / r.width * (F.at(-1).x + F.at(-1).w - F[0].x); let n = F.findIndex(f => x < f.x + f.w); if (n < 0) n = F.length - 1; return n; };
      play(at(e)); const on = m => { const far = (m.clientY - y0) / (scale().height / (K.h + 14)), bend = Math.max(0, Math.min(2, (Math.abs(far) - 7) / 14)); if (mine) mine.way = far < 0 ? 1 : -1; play(at(m), bend); }, off = () => { drop(); neck.removeEventListener('pointermove', on); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) neck.removeEventListener(k, off); };
      neck.addEventListener('pointermove', on); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) neck.addEventListener(k, off);
    });
    let finger = 5; neck.addEventListener('keydown', e => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (way) { e.preventDefault(); e.stopPropagation(); finger = Math.max(0, Math.min(F.length - 1, finger + way)); glow[finger] = Math.max(glow[finger], 0.7); if (mine) play(finger); }
      else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && awake()) play(finger); }
    });
    neck.addEventListener('keyup', e => { if (e.key === 'Enter') drop(); }); neck.addEventListener('blur', drop);

    let then = 0, lead = null; const C = L.screen;
    $('.count').paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, s = d?.seen, dt = Math.max(0, Math.min(0.1, (now - then) / 1000)), z = w / C.w, W = C.w, H = C.h, calm = still.matches ? 0.25 : 1; then = now; if (mine && !host.running) drop();
      const heard = host.heardStep?.() ?? -1, unit = d && heard >= 0 ? d.unit(heard) : 0, at = d && heard >= 0 && p.on.value ? d.now(unit) : null;
      NAMES.forEach((k, i) => {
        const want = s && d ? Math.min(1, s.lv[i] * PUMP[i]) : 0; move[i] += (want - move[i]) * (1 - Math.exp(-dt / (want > move[i] ? 0.012 : 0.09))); const v = Math.round(move[i] * 60) / 60;
        pieces[i].forEach((c, n) => set(k + n, c, 'transform', `scale(${(1 + v * (i ? 0.075 : 0.05) * calm).toFixed(3)})`)); if (heat[i]) set('h' + i, heat[i], 'opacity', (v * 0.8).toFixed(2));
      });
      const ac = d?.ac, t = ac ? ac.currentTime - (ac.outputLatency || 0) : 0; if (d) for (const q of d.shown) if (!q.done && q.t <= t) {
        q.done = true; if (q.scrape) { rub = q; continue; } const n = d.fretOf(q.hz); if (q.keys) { press[((n % okeys.length) + okeys.length) % okeys.length] = 1; continue; }
        if (n >= 0 && n < F.length) { glow[n] = Math.min(1, 0.5 + q.g * 0.6); const i = wireOf(n); if (mine?.i !== i) { swing[i] = Math.min(1, 0.35 + q.g * 0.6); from[i] = F[n].x + F[n].w - 3; } }
      }
      const z0 = rub && t < rub.t + rub.len ? (t - rub.t) / rub.len : rub ? 1 : 0, back = rub ? Math.max(0, 1 - Math.max(0, t - rub.t - rub.len) * 7) : 0; set('stick', stick, 'transform', `translateX(${(z0 * back * (rub?.len > 0.13 ? 74 : 34) * calm).toFixed(1)}px) rotate(24deg)`);
      const g = Math.exp(-dt * 6), f = Math.exp(-dt * 9), slow = Math.exp(-dt * 3.2); if (mine) { glow[mine.n] = Math.max(glow[mine.n], 0.85); swing[mine.i] = Math.max(swing[mine.i], 0.25); }
      glow.forEach((v, n) => { glow[n] = v < 0.02 ? 0 : v * g; set('g' + n, glows[n], 'opacity', Math.min(1, glow[n]).toFixed(2)); }); press.forEach((v, n) => { press[n] = v < 0.02 ? 0 : v * f; set('k' + n, okeys[n], 'opacity', (press[n] * 0.85).toFixed(2)); });
      wires.forEach((path, i) => { const y = rowOf(i); swing[i] = swing[i] < 0.02 ? 0 : swing[i] * slow; const x = swing[i] || bent[i] ? from[i] : K.nut, yy = y + bent[i], a = Math.sin(now * 0.13 + i * 2) * swing[i] * 3.4 * calm, line = x === K.nut ? `M${K.nut} ${y}H${K.bridge}` : `M${K.nut} ${y}L${x.toFixed(1)} ${yy.toFixed(1)}Q${((x + K.bridge) / 2).toFixed(1)} ${((yy + y) / 2 + a).toFixed(1)} ${K.bridge} ${y}`; if (drawn['w' + i] !== line) { drawn['w' + i] = line; path.setAttribute('d', line); } });
      if (at?.solo !== lead) { lead = at?.solo; for (const k in box) box[k].classList.toggle('leads', k === lead); }

      // the poster over the band: what they play, who has the word, where in the eight bars they are
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#0c0a10'; cx.fillRect(0, 0, W, H); const beat = at ? (unit % 16) / 16 : 0, hue = at ? Math.floor(unit / 4) % 3 : 0;
      cx.save(); cx.translate(W - 34, H / 2 - 3); for (let k = 0; k < 12; k++) { const a = Math.PI * 2 * (k / 12) + (at && !still.matches ? beat * Math.PI / 6 : 0); cx.fillStyle = NEON[(k + hue) % 3]; cx.globalAlpha = at ? 0.25 + move[k % 5] * 0.7 : 0.14; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, 40, a, a + 0.27); cx.fill(); } cx.restore(); cx.globalAlpha = 1;
      cx.textBaseline = 'middle'; cx.textAlign = 'left'; cx.font = '13px "fosforo label"'; cx.fillStyle = NEON[1]; cx.fillText(p.tune.option.toUpperCase(), 9, 12); cx.font = '9px "fosforo label"'; cx.fillStyle = at?.stops ? '#ffffff' : NEON[0]; cx.fillText(!at ? 'NOBODY IS DANCING YET' : at.stops ? 'BREAK!' : at.solo ? `${PLAYERS[at.solo].label.toUpperCase()} SOLO` : 'THE TUNE', 9, 25);
      for (let i = 0; i < 8; i++) { const bw = (W - 14) / 8 - 3, x = 8 + i * (bw + 3); cx.fillStyle = '#2b2433'; cx.fillRect(x, 33, bw, 3); if (at && i <= at.bar) { cx.fillStyle = at.solo ? NEON[2] : NEON[0]; cx.fillRect(x, 33, i === at.bar ? bw * (unit % 16 + 1) / 16 : bw, 3); } }
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
