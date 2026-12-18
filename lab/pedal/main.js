// The pedal lab: today's DELAY panel and the pedal drawn three ways, all on one set of parameters,
// with the real Delay behind them.   A: pictures from Blender.   B: live 3D.   C: a picture of the
// body with live parts. Plan and results: docs/next-chapter.md, section 9.
import { define, mountKit, bindToggle } from '../../kit/kit.js';
import { declare } from '../../kit/device.js';
import { Delay, DIVISIONS } from '../../devices/effects.js';
import { FACES } from '../../devices/faces.js';
import { dress } from '../../devices/dress.js';
import { delayPainter } from '../../devices/painters.js';
import { helpFor } from '../../devices/help.js';
import { createLive } from './live.js';

// how long the page's own frame work takes: every animation callback is timed
const frameWork = { now: 0, last: 0 }, raf = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = cb => raf(t => { const t0 = performance.now(); try { cb(t); } finally { frameWork.now += performance.now() - t0; } });

const $ = id => document.getElementById(id);
const L = await (await fetch(new URL('layout.json', import.meta.url))).json();
const [PW, PH] = L.size, calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- parameters and sound ----------
const p = declare(Delay, 'delay'), tempo = define({ id: 'tempo', label: 'tempo', min: 40, max: 200, step: 1, default: 100 });
const on = define({ id: 'delay.on', label: 'echoes', min: 0, max: 1, step: 1, default: 1 });
mountKit();
let ac = null, dev, send, dry, meter, master, nextNote = 0, beat = 0;
const TUNE = [220, 329.6, 261.6, 392, 0, 293.7, 0, 0];
function startSound() {
  if (ac) return ac.resume();
  ac = new AudioContext();
  const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  dev = new Delay({ ac, tempo }, p);
  // the footswitch: off closes the way into the echoes, so the last ones ring out. The device passes
  // the plain sound along too, so that moves over to a way around it: the two always add up to one.
  send = gain(on.value); dry = gain(1 - on.value); master = gain(0.5); meter = ac.createAnalyser(); meter.fftSize = 1024;
  send.connect(dev.ins.in.node); dev.outs.out.node.connect(master); dry.connect(master); dev.wet.connect(meter);
  const limit = ac.createDynamicsCompressor(); master.connect(limit).connect(ac.destination);
  nextNote = ac.currentTime + 0.1;
  setInterval(() => {
    if (ac.state !== 'running') return;
    if (nextNote < ac.currentTime) nextNote = ac.currentTime + 0.05;
    while (nextNote < ac.currentTime + 0.2) {
      const hz = TUNE[beat++ % TUNE.length];
      if (hz) {
        const o = ac.createOscillator(), g = gain(0), f = ac.createBiquadFilter();
        o.type = 'triangle'; o.frequency.value = hz; f.frequency.value = 2400;
        g.gain.setValueAtTime(0, nextNote); g.gain.linearRampToValueAtTime(0.5, nextNote + 0.004); g.gain.setTargetAtTime(0, nextNote + 0.01, 0.07);
        o.connect(f).connect(g); g.connect(send); g.connect(dry); o.start(nextNote); o.stop(nextNote + 0.6);
        o.onended = () => { g.disconnect(); };
      }
      nextNote += 60 / tempo.value;
    }
  }, 50);
}
on.on(v => { if (ac) { send.gain.setTargetAtTime(v, ac.currentTime, 0.01); dry.gain.setTargetAtTime(1 - v, ac.currentTime, 0.01); } });
$('sound').addEventListener('click', async () => {
  const start = !ac || ac.state !== 'running';
  if (start) await startSound(); else await ac.suspend();
  $('sound').setAttribute('aria-pressed', start);
  document.body.classList.toggle('powered', start);
});

// ---------- the panels ----------
const seconds = () => DIVISIONS[p.time.option] * 15 / tempo.value;
const pics = document.querySelector('.pics'), over = document.querySelector('.over'), wall = $('wall');
const html = s => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
const G = L.margin, FULL = `left:${-G.left}px;top:${-G.top}px;width:${PW + G.left + G.right}px;height:${PH + G.top + G.bottom}px`;
let offs = [], lampA = [];
const keep = off => offs.push(off);
const img = name => new URL(`img/${name}.webp`, import.meta.url).href;

function today(x, y) {
  const el = html('<div class="rack"><div class="section today" data-theme="delay" data-model="DELAY" data-icon="echo" data-jp="ディレイ" data-deco="dots"></div></div>'), box = el.firstElementChild;
  box.innerHTML = FACES.delay.html(id => 'delay.' + id);
  Object.assign(box.style, { left: x + 'px', top: y + 'px', width: '384px', height: '234px' });
  over.append(el); dress(box);
  box.querySelector('hb-screen').paint = delayPainter(p, seconds, () => tempo.value);
  for (const k of box.querySelectorAll('hb-knob')) k.title = helpFor('delay', k.getAttribute('param').slice(6));
}
function pedal(kind, x, y) {
  const el = html(`<div class="pedal" data-kind="${kind}" style="left:${x}px;top:${y}px;width:${PW}px;height:${PH}px"></div>`);
  const at = (o, w, h = w) => `left:${o.x - w / 2}px;top:${o.y - h / 2}px;width:${w}px;height:${h}px`;
  const s = L.screen, sw = L.switch;
  el.innerHTML = `
    <span class="plug" style="left:54px;top:28px">in</span><span class="plug" style="right:54px;top:28px">out</span>
    <span class="maker" style="left:0;right:0;top:28px;text-align:center">homebrew</span>
    <hb-screen px="2" style="left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px"></hb-screen>
    <b class="name" style="left:22px;top:338px">DELAY</b><span class="maker" style="left:23px;top:366px">echo box</span>
    ${L.knobs.map(k => { const d = L.kinds[k.kind].r * 2; return `<hb-knob param="delay.${k.id}" title="${helpFor('delay', k.id)}" style="--d:${d}px;left:${k.x - d / 2}px;top:${k.y - d / 2}px"></hb-knob>`; }).join('')}
    <button class="stomp" aria-label="echoes on or off" title="Echoes on or off · the last ones ring out" style="${at(sw, sw.r * 2)}"></button>`;
  over.append(el);
  el.querySelector('hb-screen').paint = delayPainter(p, seconds, () => tempo.value);
  const lift = (side, top) => el.querySelectorAll('hb-knob').forEach((k, i) => { const h = L.kinds[L.knobs[i].kind].h; k.style.setProperty('--lift-x', -side * h + 'px'); k.style.setProperty('--lift-y', top * h + 'px'); });
  lift(L.view.side, L.view.top); el.lift = lift;
  const stomp = el.querySelector('.stomp');
  bindToggle(stomp, on);
  stomp.addEventListener('pointerdown', () => press(true));
  stomp.addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'Enter') press(true); });
  stomp.addEventListener('keyup', () => press(false)); stomp.addEventListener('blur', () => press(false));
  if (kind !== 'b') pics.append(html(`<div class="pic" style="left:${x}px;top:${y}px"><div class="pic" style="${FULL}"><img src="${img('body')}" alt=""></div></div>`));
  if (kind === 'a') {
    const pic = pics.lastElementChild, glow = html(`<div class="pic" style="${FULL}"><img src="${img('glow')}" alt=""></div>`);
    pic.append(glow); lampA.push(glow.firstElementChild);
    const btn = html(`<div class="pic" style="${at(sw, 60)};background:url(${img('switch')}) 0 0 / 200% 100%"></div>`);
    pic.append(btn); presses.add(btn);
    L.knobs.forEach((k, i) => {
      const half = L.kinds[k.kind].r + 12, r = L.kinds[k.kind].r, q = p[k.id], n = L.frames, c = L.columns, rows = Math.ceil(n / c);
      const sheet = html(`<div class="sheet" style="inset:${r - half}px;background-image:url(${img(`knob_${k.kind}_${k.color}`)});background-size:${c * 100}% ${rows * 100}%"></div>`);
      const turn = () => { const f = Math.round(q.norm * (n - 1)); sheet.style.backgroundPosition = `${(f % c) / (c - 1) * 100}% ${Math.floor(f / c) / (rows - 1) * 100}%`; };
      el.querySelectorAll('.knob')[i].append(sheet); keep(q.on(turn)); turn();
    });
    el.append(html(`<svg class="cord" width="1" height="1" aria-hidden="true"><g transform="translate(208 33)"><path d="M1 6C-8 -2 -8 -22 10 -76" stroke="rgba(0,0,0,.35)" stroke-width="7" transform="translate(5 4)"/><circle cx="-2" cy="1.5" r="7.4" fill="#17161b" stroke="#000" stroke-width="1"/><path d="M-1 3L-6 4.6" stroke="#17161b" stroke-width="14.4"/><path d="M-7 4C-14 -8 -4 -30 14 -78" stroke="#d8552c" stroke-width="6.6"/><path d="M-8.5 3C-15.5 -9 -5.5 -31 12.5 -79" stroke="rgba(255,255,255,.4)" stroke-width="1.4"/></g></svg>`));
  }
  return el;
}
const presses = new Set();
function press(down) { live.press(down); for (const b of presses) b.style.backgroundPosition = down ? '100% 0' : '0 0'; }
addEventListener('pointerup', () => press(false)); addEventListener('pointercancel', () => press(false));

// ---------- the wall ----------
const live = await createLive($('live'), L);
const sides = { side: $('side'), top: $('top') };
for (const k of ['side', 'top']) { sides[k].value = L.view[k]; sides[k].addEventListener('input', tilt); }
function tilt() {
  live.view(+sides.side.value, +sides.top.value);
  for (const el of over.querySelectorAll('[data-kind="b"]')) el.lift(+sides.side.value, +sides.top.value);
}
let size = [1, 1], shown = '';
function show(kind, count = 20) {
  offs.forEach(f => f()); offs = []; lampA = []; presses.clear();
  over.replaceChildren(); pics.replaceChildren();
  shown = kind;
  const where = { b: [], c: [] }, put = (k, x, y) => { if (k === 'today') today(x, y); else { pedal(k, x, y); where[k]?.push({ x, y }); } };
  if (kind === 'all') {
    size = [1400, 620];
    today(40, 180);
    const name = (x, w, t, s) => over.append(html(`<div class="caption" style="left:${x}px;top:540px;width:${w}px">${t}<small>${s}</small></div>`));
    name(40, 384, 'Today', 'drawn with CSS');
    [['a', 'A · Pictures', 'rendered in Blender'], ['b', 'B · Live 3D', 'drawn every time something moves'], ['c', 'C · Mixed', 'picture of the body, live parts']]
      .forEach(([k, t, s], i) => { const x = 480 + i * 310; put(k, x, 100); name(x, PW, t, s); });
  } else if (count) {
    const [cw, ch, cols] = kind === 'today' ? [404, 256, 5] : [290, 500, 7], c = Math.min(cols, count), rows = Math.ceil(count / c);
    size = [c * cw + 40, rows * ch + 20];
    for (let i = 0; i < count; i++) put(kind, 35 + (i % c) * cw, (kind === 'today' ? 20 : 70) + Math.floor(i / c) * ch);
  } else size = [1000, 600];
  fit(where);
  document.querySelectorAll('[data-show]').forEach(b => b.setAttribute('aria-pressed', b.dataset.show === kind));
  document.querySelectorAll('.onlyb').forEach(b => { b.hidden = !where.b.length; b.style.display = where.b.length ? '' : 'none'; });
  spots = where; tilt();
}
let spots = { b: [], c: [] };
function fit(where = spots) {
  const box = $('scroll'), s = Math.min(1.3, box.clientWidth / size[0], box.clientHeight / size[1]);
  Object.assign(wall.style, { width: size[0] + 'px', height: size[1] + 'px', transform: `scale(${s})` });
  $('live').style.display = where.b.length + where.c.length ? '' : 'none';
  live.layout(size[0], size[1], where.b.length + where.c.length ? s * devicePixelRatio : 0.01, where);
}
addEventListener('resize', () => { fit(); tilt(); });
for (const k of L.knobs) { const q = p[k.id], turn = () => live.knob(k.id, q.norm); q.on(turn); turn(); }
document.querySelectorAll('[data-show]').forEach(b => b.addEventListener('click', () => show(b.dataset.show)));
let moving = false;
$('moving').addEventListener('click', () => { moving = !moving; $('moving').setAttribute('aria-pressed', moving); });

// ---------- every frame ----------
const buf = new Float32Array(1024), gaps = []; let glow = 0, before = 0, told = 0;
function frame(now) {
  if (moving) L.knobs.forEach((k, i) => p[k.id].setNorm(0.5 + 0.48 * Math.sin(now / 700 + i), 'ui'));
  let level = 0;
  if (ac?.state === 'running') { meter.getFloatTimeDomainData(buf); for (const x of buf) level = Math.max(level, Math.abs(x)); }
  glow = Math.max(on.value ? (calm.matches ? 0.75 : 0.45 + Math.min(0.55, level * 1.6)) : 0, on.value ? glow - 0.03 : glow * 0.8);
  if (!on.value && glow < 0.01) glow = 0;
  live.lamp(glow); for (const g of lampA) g.style.opacity = glow.toFixed(3);
  live.draw();
  requestAnimationFrame(frame);
}
raf(function tick(t) {                    // closes each frame's books before the next one starts
  frameWork.last = frameWork.now; frameWork.now = 0;
  gaps.push(t - before); before = t; if (gaps.length > 60) gaps.shift();
  if (t - told > 500) { told = t; const g = [...gaps].sort((a, b) => a - b); $('stats').textContent = `${g[g.length >> 1].toFixed(1)} ms between frames · ${frameWork.last.toFixed(1)} ms script`; }
  raf(tick);
});
show('all');
requestAnimationFrame(frame);

// ---------- measuring: window.lab.run() in the console, or tools in docs ----------
const q = (a, f) => +[...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))].toFixed(2);
const frames = (n, each) => new Promise(done => { let last = 0, i = 0; raf(function k(t) { if (i) each?.(t - last, frameWork.now, i); last = t; if (i++ < n) raf(k); else done(); }); });
async function measure(kind, count, move, n = 240) {
  const t0 = performance.now(); show(kind, count); const build = performance.now() - t0;
  let worstStart = 0; await frames(40, gap => { worstStart = Math.max(worstStart, gap); });
  moving = move; await frames(20);
  const gap = [], work = []; await frames(n, (g, w) => { gap.push(g); work.push(frameWork.last || w); });
  moving = false;
  return { kind, count, move, gap: q(gap, 0.5), gap95: q(gap, 0.95), worst: q(gap, 1), script: q(work, 0.5), script95: q(work, 0.95), build: +build.toFixed(0), firstFreeze: +worstStart.toFixed(0), calls: live.calls, triangles: live.triangles, visible: document.visibilityState, audio: ac?.state ?? 'off' };
}
async function run() {
  if (!ac) $('sound').click();
  const rows = [];
  for (const [kind, count] of [['none', 0], ['today', 1], ['a', 1], ['b', 1], ['c', 1], ['today', 20], ['a', 20], ['b', 20], ['c', 20]])
    for (const move of count ? [false, true] : [false]) rows.push(await measure(kind, count, move));
  show('all');
  return { gpu: live.gpu, window: [innerWidth, innerHeight], dpr: devicePixelRatio, rows };
}
window.lab = { show, measure, run, live, p, on, get sound() { return ac && { ac, send, dry, dev, meter }; } };
// ?report=PORT: run all measurements and hand them to a collector on this computer
const port = +new URLSearchParams(location.search).get('report');
if (port) { const r = await run(); await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', mode: 'no-cors', body: JSON.stringify(r) }); document.title = 'measured'; }
