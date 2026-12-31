// DELTA BLUES by Levee & Daughters: a porch. The guitar across it is one of two (a switch swaps them): the glass on its neck is the band's, and it can be the player's:
// press on a string to pick it, move to slide, hold still and it begins to shake. The boot taps, the harmonica breathes; a click sends either away.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { FEELS, FORMS, GUITARS, OPEN } from '../delta.js';

const CHORDS = { 0: 'I', 5: 'IV', 7: 'V' };
export default await makeBody('delta', [30, 19], {
  extra: (L, n, q) => {
    const key = id => { const b = L.buttons.find(x => x.id === id); return `${place(b)};${raised(L, b.lift)}`; }, K = L.neck, rect = ([x0, y0, x1, y1]) => `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`, art = f => new URL(`delta/${f}.webp`, import.meta.url).href, ex = f => L.extras.find(e => e.file === f).rect, B = ex('boot');
    return `<hb-screen class="count" style="${place(L.screen)}"></hb-screen>
    ${GUITARS.map(g => `<img class="guitar g-${g}" alt="" draggable="false" src="${art('guitar-' + g)}" style="${rect(ex('guitar-' + g))}">`).join('')}
    <svg class="wires" aria-hidden="true" viewBox="0 0 ${L.size[0]} ${L.size[1]}" style="${raised(L, K.top)}">${OPEN.map((_, i) => `<path stroke-width="${(2.3 - i * 0.26).toFixed(2)}"/>`).join('')}</svg>
    <i class="slideglass his" style="${raised(L, K.top + 4)}"></i><i class="slideglass mine" style="${raised(L, K.top + 4)}"></i>
    <button class="fretneck" data-neck aria-label="slide guitar: arrow keys move the glass and choose a string, enter picks it" title="play it: press on a string to pick it, move along to slide, hold still and it shakes" style="left:${K.nut}px;top:${K.y - 27}px;width:${K.scale * (1 - 2 ** (-K.frets / 12))}px;height:54px;${raised(L, K.top)}"></button>
    <button class="tapper" data-toggle="${q('foot')}" aria-label="boot" title="the boot on the boards: a click stops it, another starts it again" style="${rect(B)}"><img alt="" draggable="false" src="${art('boot')}"></button>
    <button class="blower" data-toggle="${q('harp')}" aria-label="harmonica" title="somebody with a harmonica behind him: a click brings them in or sends them home" style="${place(L.harp)};${raised(L, 14)}"><i></i></button>
    <button class="cap k-own" data-toggle="${q('slide')}" aria-label="he plays the slide" title="does he play the slide, or is it yours?" style="${key('plays')}">slide</button>
    <button class="cap k-own" data-toggle="${q('thumb')}" aria-label="his thumb plays the bass" title="the bass under his thumb" style="${key('thumbs')}">thumb</button>
    <button class="cap k-cry" data-do="cry" style="${key('cry')}" title="on the next beat: the high cry">cry</button>
    <button class="cap" data-do="turn" style="${key('turn')}" title="from the next bar: the last two bars of the song, and round again">turn</button>
    ${around(L, 'form', Object.keys(FORMS), 25)}${around(L, 'feel', Object.keys(FEELS), 25)}${number('DELTA BLUES', n, 'left:810px;top:12px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, still = matchMedia('(prefers-reduced-motion: reduce)'), K = L.neck, paths = [...el.querySelectorAll('.wires path')], neck = $('.fretneck'), his = $('.slideglass.his'), own = $('.slideglass.mine'), boot = $('.tapper img'), breath = $('.blower i');
    pick(el, inst, 'form'); pick(el, inst, 'feel'); const swap = () => { el.dataset.guitar = p.guitar.option; }; inst.unsubs.push(p.guitar.on(swap)); swap();
    const drawn = {}, put = (k, node, prop, v) => { if (drawn[k] !== v) { drawn[k] = v; node.style[prop] = v; } }, awake = () => { if (host.running && inst.dev) return true; host.say('press space', 'to start'); return false; };
    const x = fret => K.nut + K.scale * (1 - 2 ** (-fret / 12)), row = s => K.y + (2.5 - s) * K.gap, bridge = K.nut + K.scale, fretAt = px => -12 * Math.log2(1 - Math.max(0, Math.min(K.scale * 0.7, px - K.nut)) / K.scale);
    const light = b => { b.classList.add('busy'); setTimeout(() => b.classList.remove('busy'), 500); };
    for (const [k, f] of [['cry', d => d.cry()], ['turn', d => d.turn()]]) $(`[data-do="${k}"]`).addEventListener('click', e => { if (!awake()) return; if (!p.on.value || (k === 'cry' && !p.slide.value)) { host.say(p.on.value ? 'the slide is yours' : 'he has stopped playing', p.on.value ? 'bring him back with the SLIDE key' : 'the footswitch starts him', 2400); return; } f(inst.dev); light(e.currentTarget); });

    // ---------- the glass in the player's hand ----------
    let mine = null, rest = 0, shaking = false; const reach = K.reach, wake = () => { shaking = false; clearTimeout(rest); rest = setTimeout(() => { if (mine) { shaking = true; inst.dev?.hand(mine.s, mine.fret, 'still'); } }, 170); };
    const press = (s, fret) => { mine = { s, fret: Math.max(0, Math.min(reach, fret)) }; inst.dev?.hand(s, mine.fret, 'pick'); wake(); }, move = fret => { if (!mine) return; const f = Math.max(0, Math.min(reach, fret)); if (shaking && Math.abs(f - mine.fret) < 0.12) return; mine.fret = f; inst.dev?.hand(mine.s, f); wake(); }, drop = () => { if (!mine) return; clearTimeout(rest); inst.dev?.hand(mine.s, 0, 'off'); mine = null; };
    neck.addEventListener('pointerdown', e => {
      if (e.button || !awake()) return; neck.setPointerCapture(e.pointerId); const at = m => { const r = neck.getBoundingClientRect(); return { fret: fretAt(K.nut + (m.clientX - r.left) / r.width * neck.offsetWidth), s: Math.max(0, Math.min(5, Math.round(2.5 - ((m.clientY - r.top) / r.height * 54 - 27) / K.gap))) }; }, a = at(e); press(a.s, a.fret);
      const on = m => move(at(m).fret), ends = ['pointerup', 'pointercancel', 'lostpointercapture'], off = () => { drop(); neck.removeEventListener('pointermove', on); for (const k of ends) neck.removeEventListener(k, off); }; neck.addEventListener('pointermove', on); for (const k of ends) neck.addEventListener(k, off);
    });
    let spot = 12, string = 5; neck.addEventListener('keydown', e => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key], up = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (way || up) { e.preventDefault(); e.stopPropagation(); if (way) { spot = Math.max(0, Math.min(reach, spot + way)); move(spot); } else string = Math.max(0, Math.min(5, string + up)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && awake()) press(string, spot); }
    });
    neck.addEventListener('keyup', e => { if (e.key === 'Enter') drop(); }); neck.addEventListener('blur', drop);

    let then = 0, tap = 0, hisX = x(12), hisA = 0, sing = 0; const C = L.screen, wave = Array(6).fill(0);
    $('.count').paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, seen = d?.seen, dt = Math.max(0, Math.min(0.1, (now - then) / 1000)), z = w / C.w, W = C.w, H = C.h, calm = still.matches ? 0.3 : 1; then = now; if (mine && !host.running) drop();
      // the glass lies where the loudest string is stopped
      let best = -1, loud = 0.02; if (seen) for (let s = 0; s < 6; s++) if (seen.strings[s][1] > loud) { loud = seen.strings[s][1]; best = s; } if (best >= 0) { const to = x(Math.max(0, Math.min(19, d.fretOf(best, seen.strings[best][0])))); hisX += (to - hisX) * (1 - Math.exp(-dt * 40)); hisA = 1; } else hisA *= Math.exp(-dt * 1.6);
      put('hx', his, 'left', `${hisX.toFixed(1)}px`); put('ho', his, 'opacity', (mine ? 0 : hisA).toFixed(2)); const hz = mine && seen?.strings[8 + mine.s], mx = mine ? x(hz?.[1] > 0.004 ? Math.max(0, Math.min(19, d.fretOf(mine.s, hz[0]))) : mine.fret) : 0; if (mine) put('mx', own, 'left', `${mx.toFixed(1)}px`); put('mo', own, 'opacity', mine ? '1' : '0');
      paths.forEach((path, s) => {
        const y = row(s), a = seen ? Math.max(seen.strings[s][1], seen.strings[8 + s][1], s < 2 ? seen.strings[6 + s][1] : 0) : 0; wave[s] += (Math.min(1, a * 2.2) - wave[s]) * (1 - Math.exp(-dt * 25)); const from = mine ? (mine.s === s ? mx : K.nut) : hisA > 0.25 && s > 1 ? hisX : K.nut, v = wave[s] < 0.015 ? 0 : Math.sin(now * 0.12 + s * 1.9) * wave[s] * 3 * calm, line = `M${K.nut} ${y}H${from.toFixed(1)}Q${((from + bridge) / 2).toFixed(1)} ${(y + v).toFixed(1)} ${bridge} ${y}`; if (drawn['w' + s] !== line) { drawn['w' + s] = line; path.setAttribute('d', line); }
      });
      const f = seen?.lv[2] ?? 0; if (f > 0.05) tap = Math.max(tap, Math.min(1, f * 4)); tap *= Math.exp(-dt * 14); put('b', boot, 'transform', `rotate(${(-(p.foot.value && d && p.on.value ? 7 : 0) * (1 - tap) * calm).toFixed(1)}deg)`); sing += (Math.min(1, (seen?.lv[3] ?? 0) * 5) - sing) * (1 - Math.exp(-dt * 8)); put('h', breath, 'opacity', sing.toFixed(2));

      // the song on a strip of paper: its bars with their chords, and where he is
      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#16120e'; cx.fillRect(0, 0, W, H); const heard = host.heardStep?.() ?? -1, per = d?.per, b = d && per && heard >= 0 && p.on.value ? heard / per : null, at = b === null ? null : d.now(Math.floor(b)), form = FORMS[p.form.option], n = form.length, bw = (W - 14) / n;
      cx.textBaseline = 'middle'; cx.font = '9px "levee label"'; cx.textAlign = 'left'; cx.fillStyle = '#d8963a'; cx.fillText(p.feel.option.toUpperCase(), 7, 9); cx.textAlign = 'right'; cx.fillStyle = '#8f8064'; cx.fillText(!at ? 'NOBODY HOME' : at.cry ? 'CRYING' : !p.slide.value ? 'YOUR TURN' : hisA > 0.5 ? 'SINGING' : 'LISTENING', W - 7, 9); cx.textAlign = 'center';
      form.forEach((c, i) => { const bx = 7 + i * bw, on = at?.bar === i; cx.fillStyle = on ? '#5fa8d4' : c ? '#3a3026' : '#2a231b'; cx.fillRect(bx, 17, bw - 2, 18); cx.fillStyle = on ? '#0d0b09' : '#c9b78e'; cx.fillText(CHORDS[c], bx + bw / 2 - 1, 26.5); if (on) { cx.fillStyle = '#f1e4c4'; cx.fillRect(bx, 37, (bw - 2) * (at.beat + b % 1) / 4, 2); } });
      cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
