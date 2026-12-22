// INDUSTRIAL BAND by Dead Shift. Eight furnace windows, one per layer: the fire behind the bars is as loud as the layer, a click brings the shutter down.
// The gauge shows the real pressure (it climbs by itself with BUILDS OVER), its marks where each layer comes in. CUT works for as long as it's held.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { BUILDS, PLAYERS, RIFFS, STYLES } from '../industrial.js';

const NAMES = Object.keys(PLAYERS), FIRE = { drums: '#ff7a1c', bass: '#ff3414', guitars: '#ffa632', machine: '#e8641e', scream: '#fff0b8', piano: '#6fb8ff', drone: '#c42a4a', yours: '#58e08a' }, LIT = [1.5, 2.2, 2.2, 2, 6, 3.4, 5, 2];
const turn = v => -130 + 260 * v;
export default await makeBody('industrial', [30, 19], {
  extra: (L, n, q) => {
    const key = id => { const b = L.buttons.find(x => x.id === id); return `${place(b)};${raised(L, b.lift + 2)}`; }, art = f => new URL(`industrial/${f}.webp`, import.meta.url).href, [x0, y0, x1, y1] = L.extras.find(e => e.file === 'grate').rect, G = L.gauge, r = G.r, pt = (v, d) => { const a = turn(v) * Math.PI / 180; return `${(d * Math.sin(a)).toFixed(1)} ${(-d * Math.cos(a)).toFixed(1)}`; };
    return `<hb-screen class="count" style="${place(L.screen)}"></hb-screen>
    ${L.windows.map(w => `<button class="furnace" data-toggle="${q(w.id)}" aria-label="${PLAYERS[w.id].label}" title="${PLAYERS[w.id].label}: a click shuts the window, another opens it" style="${place(w, 4)};--fire:${FIRE[w.id]}"><i class="ember"></i><i class="flame"></i><i class="white"></i><img alt="" draggable="false" src="${art('shutter')}"></button>`).join('')}
    <img class="grate" alt="" draggable="false" src="${art('grate')}" style="left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px">
    <svg class="dialface" aria-hidden="true" viewBox="${-r} ${-r} ${r * 2} ${r * 2}" style="left:${G.x - r}px;top:${G.y - r}px;width:${r * 2}px;height:${r * 2}px">
      <path d="M${pt(0.8, r - 9)}A${r - 9} ${r - 9} 0 0 1 ${pt(1, r - 9)}" stroke="#c23418" stroke-width="7" fill="none"/><path d="${Array.from({ length: 21 }, (_, k) => `M${pt(k / 20, r - 5)}L${pt(k / 20, r - (k % 5 ? 9 : 14))}`).join('')}" stroke="#2b2622" stroke-width="1.3"/>
      <g class="marks"></g><text y="25">PRESSURE</text><g class="needle"><path d="M-1.8 12L0 ${-r + 13}L1.8 12Z" fill="#1c1b1a"/><circle r="6" fill="#3a3532"/><circle r="2" fill="#a8a39a"/></g><path d="M${pt(0.1, r - 4)}A${r - 4} ${r - 4} 0 0 1 ${pt(0.62, r - 4)}Q0 ${-r * 0.3} ${pt(0.1, r - 4)}" fill="#fff" opacity=".13"/></svg>
    <button class="cap k-shut" aria-label="cut" title="hold it: only the piano, the hum and your own sound are left. Let go, and it all comes back on the beat" style="${key('cut')}">cut</button>
    <button class="cap" data-do="burst" style="${key('burst')}" title="the next bar at full pressure, whatever the wheel says">burst</button>
    ${around(L, 'style', Object.keys(STYLES), 25)}${around(L, 'riff', Object.keys(RIFFS), 25)}${around(L, 'build', Object.keys(BUILDS), 25)}${number('INDUSTRIAL BAND', n, 'left:824px;top:266px')}`;
  },
  mount(el, inst, host, L) {
    const $ = s => el.querySelector(s), { p } = inst, still = matchMedia('(prefers-reduced-motion: reduce)'), ovens = [...el.querySelectorAll('.furnace')].map(b => [b.querySelector('.flame'), b.querySelector('.white')]), needle = $('.needle'), marks = $('.marks'), cut = $('.k-shut'), burst = $('[data-do="burst"]');
    for (const k of ['style', 'riff', 'build']) pick(el, inst, k);
    const notch = () => { const r = L.gauge.r; marks.innerHTML = Object.entries(STYLES[p.style.option].need).filter(([, q]) => q[0] > 0).map(([k, q]) => { const a = turn(q[0]) * Math.PI / 180, d = r - 20; return `<circle cx="${(d * Math.sin(a)).toFixed(1)}" cy="${(-d * Math.cos(a)).toFixed(1)}" r="2.6" fill="${FIRE[k]}" stroke="#2b2622" stroke-width=".7"/>`; }).join(''); }; inst.unsubs.push(p.style.on(notch)); notch();
    const ready = () => { if (!host.running || !inst.dev) { host.say('press space', 'to start'); return false; } if (p.on.value) return true; host.say('the band is off', 'the footswitch starts it', 2200); return false; };
    // CUT, held with the mouse or a key
    let down = false; const press = () => { if (down || !ready()) return; down = true; inst.dev.hold(true); cut.classList.add('busy'); }, lift = () => { if (!down) return; down = false; inst.dev?.hold(false); cut.classList.remove('busy'); };
    cut.addEventListener('pointerdown', e => { if (e.button) return; cut.setPointerCapture(e.pointerId); press(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) cut.addEventListener(k, lift);
    cut.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } }); cut.addEventListener('keyup', e => { if (e.key === 'Enter') lift(); });
    burst.addEventListener('click', () => { if (!ready()) return; inst.dev.burst(); host.say('burst', 'the next bar at full pressure', 1600); });

    const heat = Array(NAMES.length).fill(0), drawn = {}, put = (k, node, prop, v) => { if (drawn[k] !== v) { drawn[k] = v; node.style[prop] = v; } }; let then = 0, now0 = 0, C = L.screen, log = Array(48).fill(0), slot = 0;
    $('.count').paint = (cx, w, h, u, now) => {
      const d = inst.on() && host.running ? inst.dev : null, seen = d?.seen, dt = Math.max(0, Math.min(0.1, (now - then) / 1000)), z = w / C.w, W = C.w, H = C.h, calm = still.matches; then = now;
      const heard = host.heardStep?.() ?? -1, place = d && d.per && heard >= 0 && p.on.value ? heard / d.per : null, at = place === null ? null : d.now(Math.floor(place)), shut = !!d && (d.held || !!at?.cut);
      NAMES.forEach((k, i) => { const want = seen ? Math.min(1, (seen.lv[i] * LIT[i]) ** 0.8) : 0; heat[i] += (want - heat[i]) * (1 - Math.exp(-dt / (want > heat[i] ? 0.015 : 0.16))); const v = heat[i], lick = calm ? 1 : 0.94 + 0.08 * Math.sin(now * 0.021 + i * 2.1) + 0.05 * Math.sin(now * 0.053 + i); put('f' + i, ovens[i][0], 'opacity', Math.min(1, v * 1.3).toFixed(2)); put('s' + i, ovens[i][0], 'transform', `scaleY(${((0.35 + 0.75 * v) * lick).toFixed(3)})`); put('w' + i, ovens[i][1], 'opacity', Math.max(0, v * 1.25 - 0.45).toFixed(2)); });
      // the needle: heavy, and never quite still
      const goal = d && p.on.value ? (at ? at.pr : p.pressure.value) * (shut ? 0.12 : 1) : 0; now0 += (goal - now0) * (1 - Math.exp(-dt / (shut ? 0.09 : 0.22))); put('n', needle, 'transform', `rotate(${(turn(now0) + (calm || !d ? 0 : heat[0] * now0 * 5)).toFixed(1)}deg)`);

      cx.setTransform(z, 0, 0, z, 0, 0); cx.fillStyle = '#0d0b0a'; cx.fillRect(0, 0, W, H); cx.textBaseline = 'middle'; cx.font = '10px "deadshift label"'; cx.textAlign = 'left'; cx.fillStyle = '#ff7a4a'; cx.fillText(`${p.style.option.toUpperCase()} · ${p.riff.option.toUpperCase()}`, 7, 10); cx.textAlign = 'right'; cx.fillStyle = shut ? '#6fb8ff' : at?.burst ? '#ffffff' : '#9a8b78'; const n = BUILDS[p.build.option];
      cx.fillText(!at ? 'COLD' : shut ? 'CUT' : at.burst ? 'BURST' : n ? `${at.at + 1} OF ${n}` : `${Math.round(at.pr * 100)}`, W - 7, 10);
      // how loud it has been: a paper roll
      if (now - slot > 90) { slot = now; log.push(seen ? Math.min(1, seen.lv.reduce((a, b) => a + b, 0) * 0.45) : 0); log.shift(); } const bw = (W - 14) / log.length; log.forEach((v, i) => { const q = 1 + v * (H - 24); cx.fillStyle = v > 0.75 ? '#ff5a2a' : v > 0.4 ? '#c8562c' : '#6a4a3a'; cx.fillRect(7 + i * bw, H - 5 - q, bw - 1, q); }); cx.setTransform(1, 0, 0, 1, 0, 0);
    };
  },
});
