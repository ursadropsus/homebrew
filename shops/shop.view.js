// A shop one can walk about in (docs/career.md): over the whole window, on foot, while the rack is quiet and the page rests (body.riding, as for TRACK WORLD).
// A tiny dot in the middle is where one looks: a module there says its name and price. A click takes it off its place, the real thing, to turn it round; another puts it back.
// The room's light was worked out in Blender once (shops/<id>/make.py --only light, rest) and lies on it as a picture; modules are never part of that: each brings its own shape
// and colours (shops/goods, made by goods.py) and is lit here, by the lamp over its place and by what is all round (`round`). So a module can go anywhere.
// How a frame is made: the room upside down into a small picture (the polished floor), then the room, then what is held, then both together with glow and film.
import * as THREE from '../kit/three/three.module.js';

const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', ArrowLeft: 'left', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run', KeyQ: 'turnl', KeyR: 'turnr' };      // Q and R: for whoever has no mouse
const REACH = 3, SEE = 6, PACE = 2.1, RUN = 1.8, SPEEDS = [0.35, 0.5, 0.7, 0.85, 1, 1.25, 1.6, 2, 2.6], MOUSE = 0.0013, BODY = 0.2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (dt, k) => 1 - Math.exp(-dt * k);
const TYPES = { uint16: Uint16Array, uint32: Uint32Array, uint8: Uint8Array, int8: Int8Array };

// ---------- files ----------
async function shapes(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url.pathname ?? url}: ${r.status}`);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  for (const p of head.parts) {
    const g = p.shape = new THREE.BufferGeometry(), arr = ([at, type, k], count) => new TYPES[type](b, 4 + n + at, count * k);
    for (const [name, d] of Object.entries(p.data)) g.setAttribute({ at: 'position', n: 'normal' }[name] ?? name, new THREE.BufferAttribute(arr(d, p.count), d[2], true));
    g.setIndex(new THREE.BufferAttribute(arr([p.index[0], p.index[1], 1], p.index[2]), 1));
    const [x, y, z, w, h, d] = p.box; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2), Math.hypot(w, h, d) / 2);
  }
  return head;
}
async function picture(url, wrap = THREE.ClampToEdgeWrapping) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const t = new THREE.Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  t.flipY = false; t.wrapS = t.wrapT = wrap; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}

// ---------- how everything looks ----------
const COMMON = 'uniform float flip, time; uniform vec3 eye; uniform sampler2D around;\nvec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }\n'
  + 'vec3 shine(vec3 d, float lod) { return lin(textureLod(around, vec2(.5 + atan(d.x, -d.z + (abs(d.x) + abs(d.z) < 1e-5 ? 1e-4 : 0.)) / 6.2831853, .5 + asin(clamp(d.y, -1., 1.)) / 3.14159265), lod).rgb) * 4.; }\n';
const VERT = `${COMMON} uniform vec3 low, span; attribute vec4 ink, rough; attribute vec2 spot, tile; varying vec3 wp, wn, vo; varying vec4 vink; varying float vr; varying vec2 vspot, vtile, vuv2;
void main() { vo = low + position * span; vec4 p = modelMatrix * vec4(low + position * span, 1.); gl_Position = projectionMatrix * viewMatrix * p; wp = p.xyz; wn = mat3(modelMatrix) * normal; wp.y *= flip; wn.y *= flip; vink = ink; vr = rough.x; vspot = spot; vtile = tile * 40. - 20.; vuv2 = uv; }`;
const FRAG = `${COMMON} uniform sampler2D light, tiles, pic, mirror; uniform float top, loud, all; uniform vec2 res; uniform vec3 lamp, lampc; varying vec3 wp, wn, vo; varying vec4 vink; varying float vr; varying vec2 vspot, vtile, vuv2;
float schlick(float f, float c) { return f + (1. - f) * pow(1. - c, 5.); }
void main() {
  vec3 n = wn / max(length(wn), 1e-5), e = vec3(eye.x, eye.y * flip, eye.z), v = normalize(e - wp); if (dot(n, v) < 0.) n = -n; float nv = clamp(dot(n, v), .001, 1.); vec3 r = reflect(-v, n), c = vec3(0.), nx = dFdx(wn), ny = dFdy(wn); float a = 1., bend = min(1., sqrt(dot(nx, nx) + dot(ny, ny))), fine = length(fwidth(vo));      // bend: how much the surface turns within a pixel. What turns a lot shines broadly, or thin rims look like rope; fine: how much of the thing one pixel covers, for the same reason
#if KIND == 0 || KIND == 1 || KIND == 2        // the room: 0 plain, 1 wood, 2 the floor
  vec3 li = lin(texture2D(light, vspot).rgb) * top; float open = clamp(dot(li, vec3(.5)), 0., 1.);
  #if KIND == 0
  c = lin(vink.rgb) * li + shine(r, 4.5) * schlick(.03, nv) * SATIN * open;
  #elif KIND == 1
  c = lin(texture2D(tiles, vtile / 2.).rgb) * li + shine(r, 2.6) * schlick(.04, nv) * .55 * open;
  #else
  float far = length(e - wp); c = lin(texture2D(tiles, vtile / 2.).rgb) * li;
  c = mix(c, textureLod(mirror, vec2(gl_FragCoord.x, gl_FragCoord.y) / res, clamp(3.1 - far * .22, 1.2, 3.)).rgb, schlick(.045, nv) * .8);
  #endif
#elif KIND == 3                                // small things that carry their light with them
  c = lin(vink.rgb) * loud;
#elif KIND == 4                                // a drawing in ink on paper
  c = lin(vink.rgb) * loud * mix(vec3(.88, .78, .58), vec3(.024, .007, .009), texture2D(pic, vuv2).a);
#elif KIND == 5                                // brass
  c = vec3(.652, .361, .072) * (shine(r, 2.2 + bend * 4. + min(2.5, fine * 400.)) * 1.15 + .02) + (1. - vec3(.652, .361, .072)) * shine(r, 2.2 + bend * 4. + min(2.5, fine * 400.)) * pow(1. - nv, 5.);
#elif KIND == 6                                // what shines by itself
  c = lin(vink.rgb) * mix(2.2, 3.4, nv);
#elif KIND == 7 || KIND == 8 || KIND == 9      // a module: 7 its front picture, 8 one colour, 9 glass
  vec3 base = lin(vink.rgb), to = lamp - wp; float metal = vink.a, d2 = dot(to, to); to /= sqrt(d2); float nl = max(dot(n, to), 0.), rg = clamp(max(sqrt(vr * vr + bend * .8), metal * min(.62, fine * 34.)), .08, 1.);
  #if KIND == 7
  base = lin(texture2D(pic, vuv2).rgb); metal = 0.;
  #endif
  vec3 h = normalize(to + v), li = lampc / d2; float nh = max(dot(n, h), 0.), al = rg * rg + .003, dd = nh * nh * (al * al - 1.) + 1., spec = min(al * al / (3.14159 * dd * dd) * .25 / max(.25, nv + nl), 24.);
  vec3 f0 = mix(vec3(.04), base, metal), f = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rg * .8);
  c = base * (1. - metal) * (shine(n, 6.) * 1.5 * all + li * nl) + shine(r, 1. + rg * 5.) * f * mix(1., all, .5) * (.75 + .25 * metal) + li * nl * spec * f0;
  #if KIND == 9
  a = clamp(.05 + .5 * pow(1. - nv, 2.5) + dot(li * nl * spec * f0, vec3(.3)), 0., .85); c = shine(r, .5) * (.25 + pow(1. - nv, 3.)) + li * nl * spec * f0;
  #endif
#elif KIND == 10                               // its little window: a slow wave in lamps
  vec2 g = vuv2 * res, q = floor(g), w = fract(g) - .5; float x = q.x / res.x, y = (sin(x * 11. + time * 1.4) * .5 + sin(x * 23. - time * .9) * .3) * .34 + .5, on = 1. - smoothstep(.0, 1.3, abs(q.y - floor(y * res.y)));
  c = vec3(1., .56, .2) * (on * 1.5 + .012) * smoothstep(.5, .28, max(abs(w.x), abs(w.y)));
#elif KIND == 11                               // the evening outside
  float y = clamp((wp.y + 8.) / 34., 0., 1.); c = vec3(.0110, .0232, .0844); vec3 s1 = vec3(.0887, .0612, .2016), s2 = vec3(1., .434, .162), s3 = vec3(1., .254, .168), s4 = vec3(.584, .117, .323), s5 = vec3(.102, .069, .332), s6 = vec3(.0203, .0296, .156);
  c = mix(c, s1, smoothstep(0., .27, y)); c = mix(c, s2, smoothstep(.27, .284, y)); c = mix(c, s3, smoothstep(.284, .33, y)); c = mix(c, s4, smoothstep(.33, .45, y)); c = mix(c, s5, smoothstep(.45, .68, y)); c = mix(c, s6, smoothstep(.68, 1., y)); c *= 1.35;
  c = mix(c, vec3(2.4, 1.05, .42), smoothstep(2.62, 2.56, length(vec2(wp.z + 32., wp.y - 4.))) * step(.284, y));
  if (y < .277) { float dz = abs(wp.z + 32.), deep = .277 - y; c += vec3(1.1, .42, .2) * smoothstep(1.6 + deep * 14., 0., dz) * (.35 + .65 * step(.35, fract(sin(floor(y * 420.) * 12.9 + floor(time * 1.6) * .7) * 43758.5))) * .5; }
#elif KIND == 12                               // the soft shadow a module stands in
  vec2 q = abs(vuv2 - .5) * 2.; a = .62 * smoothstep(1., .35, q.x) * smoothstep(1., .2, q.y); c = vec3(.012, .006, .004);
#elif KIND == 13                               // fireflies
  float q = length(vuv2 - .5) * 2.; a = pow(max(0., 1. - q), 2.) * vink.a; c = vec3(1.6, 2.2, .45);
#endif
  c = clamp(c, 0., 40.); c /= max(1., max(c.r, max(c.g, c.b)) / 5.); gl_FragColor = vec4(c, a);      // nothing impossible may get into the glow: it would spread as black blocks
}`;
const LENS = `uniform sampler2D room, held; uniform float blur, dim, fade, time, ratio; uniform vec2 res; varying vec2 vUv;
#include <tonemapping_pars_fragment>
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec3 c = texture2D(room, vUv).rgb;
  if (blur > .002) { vec3 s = vec3(0.); for (int i = 0; i < 20; i++) { float k = sqrt((float(i) + .5) / 20.), a = float(i) * 2.39996; s += textureLod(room, vUv + vec2(cos(a), sin(a) * ratio) * k * .02 * blur, 1. + 2.4 * blur).rgb; } c = mix(c, s / 20., min(1., blur * 6.)); }
  vec3 g = vec3(0.); for (int i = 3; i < 7; i++) { float l = float(i), o = exp2(l) * .5; vec2 p = o / res; g += max(vec3(0.), (textureLod(room, vUv + p, l).rgb + textureLod(room, vUv - p, l).rgb + textureLod(room, vUv + vec2(p.x, -p.y), l).rgb + textureLod(room, vUv + vec2(-p.x, p.y), l).rgb) * .25 - .55); }
  c = (c + g * .07) * dim; vec4 h = texture2D(held, vUv); c = c * (1. - h.a) + h.rgb;
  c = AgXToneMapping(c); c = pow(max(c, vec3(0.)), vec3(1. / 2.2)); c = pow(c, vec3(1.12)); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.14);
  vec2 q = vUv - .5; c *= 1. - dot(q, q) * .34; c += (hash(gl_FragCoord.xy + fract(time) * 91.) - .5) * .013; gl_FragColor = vec4(c * fade, 1.);
}`;

// what(type) → { name, maker, line, price (html), state }: what the page knows of a module. rest(on): the page rests; quiet(): the rack stops, and gives a function that starts it again
export function createStore({ what, rest = () => {}, quiet = async () => () => {}, say = () => {} }) {
  let show = null;
  async function open(id, from = document.activeElement) {
    if (show) return; const here = new URL(`./${id}/`, import.meta.url), goods = new URL('./goods/', import.meta.url), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const box = document.createElement('div'); box.className = 'ride store'; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'a shop to walk about in');
    box.innerHTML = `<canvas></canvas><i class="sdot"></i><p class="sglance" aria-live="polite"><b></b><span></span></p><div class="sinfo"><h2></h2><small></small><p></p><span class="sprice"></span><em class="sstate"></em><em class="sback">turn it with the mouse · wheel: closer · click: put it back</em></div>
      <p class="shint"></p><div class="sload" role="progressbar" aria-label="opening the shop"><span>the lights are coming on</span><i><u></u></i></div><div class="spause"><b>click to walk about</b><span>mouse: look · W A S D: walk · shift: faster · click or E: pick up, put back<br>− and +: mouse speed · esc: leave</span></div><button class="sleave" title="back to the rack (esc)">leave</button>`;
    document.body.append(box); const $ = q => box.querySelector(q), canvas = $('canvas');
    let over = false, start = null; const mine = []; const keep = x => (mine.push(x), x);
    let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch { box.remove(); say('no 3D here', 'this browser has no WebGL for it', 3500); return; }
    renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.info.autoReset = false;

    // ---------- hands ----------
    const keys = new Set(), taps = new Set(), me = { x: 0, z: 0, vx: 0, vz: 0, look: 0, tilt: -0.04, gone: 0 }; let locked = false, loose = false, had = false, asking = false, edge = 0, frame = 0, last = performance.now(), sharp = 1, slow = 0, ready = false, hinted = 0;
    const hold = { it: null, t: 0, on: false, x: 0, y: 0, vx: 0, vy: 0, near: 1 }; let aim = null;
    // the mouse is caught as in any first-person game: asked for on the way in, and by any click or step after esc gave it back. `loose`: this browser never gives it
    // (the desktop app's own pane), so the mouse steers uncaught, and at the edge of the window one goes on turning
    let pace = 4; try { pace = clamp(Math.round(+(localStorage.getItem('homebrew.studio.store.mouse') ?? 4)), 0, SPEEDS.length - 1) || 0; } catch {}
    const live = () => locked || loose, shown = () => { box.classList.toggle('locked', live()); box.classList.toggle('paused', ready && !live()); };
    async function grab(clicked = true) {
      if (live() || asking || over) return; asking = true; let raw = true;
      for (let i = 0; i < 9 && !over && document.pointerLockElement !== canvas; i++) {      // Chrome says no for about a second after esc
        try { await canvas.requestPointerLock(raw ? { unadjustedMovement: true } : undefined); await new Promise(ok => setTimeout(ok, 30)); if (document.pointerLockElement === canvas) break; }
        catch (err) { if (err.name === 'NotSupportedError' && raw) { raw = false; continue; } if (err.name === 'WrongDocumentError' || !canvas.requestPointerLock) { loose = true; break; } if (!clicked) break; }
        await new Promise(ok => setTimeout(ok, 180)); if (!document.hasFocus()) break;
      }
      if (clicked && !had && !over && document.pointerLockElement !== canvas && document.hasFocus()) loose = true; asking = false; shown();
    }
    const turn = (dx, dy) => { if (hold.on) { hold.vx += dx * 0.011; hold.vy += dy * 0.011; } else { const k = MOUSE * SPEEDS[pace]; me.look -= dx * k; me.tilt = clamp(me.tilt - dy * k, -1.35, 1.35); } };
    const act = () => { if (hold.on) { back(); return; } aim = look(); if (aim && aim.far <= REACH) take(aim.it); };
    const down = e => {
      e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); if (hold.on) back(); else close(); return; } if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button')) return;
      if (e.code === 'Minus' || e.code === 'Equal' || e.code === 'NumpadAdd' || e.code === 'NumpadSubtract') { e.preventDefault(); pace = clamp(pace + (/Equal|Add/.test(e.code) ? 1 : -1), 0, SPEEDS.length - 1); try { localStorage.setItem('homebrew.studio.store.mouse', pace); } catch {} hint(`mouse speed ${pace + 1} of ${SPEEDS.length}`, 2); return; }
      if (['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); if (!e.repeat) act(); return; } const k = KEYS[e.code]; if (!k) return; e.preventDefault(); keys.add(k); taps.add(k); if (ready) grab();
    }, up = e => { e.stopImmediatePropagation(); keys.delete(KEYS[e.code]); }, move = e => {
      if (live()) turn(clamp(e.movementX, -700, 700), clamp(e.movementY, -700, 700)); const x = e.clientX / innerWidth * 2 - 1; edge = loose && Math.abs(x) > 0.86 ? Math.sign(x) * (Math.abs(x) - 0.86) / 0.14 : 0;
    }, press = e => { if (e.target.closest('button')) return; e.preventDefault(); if (!ready) return; if (!live()) { if (!e.button) grab(); } else if (!e.button) { act(); if (loose) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} } else if (e.button === 2 && hold.on) back(); }, gone_ = () => { edge = 0; }, menu = e => e.preventDefault();
    const lock = () => { locked = document.pointerLockElement === canvas; if (locked) { had = true; loose = false; } else { keys.clear(); if (hold.on) back(); } shown(); }, away = () => { keys.clear(); edge = 0; }, wheel = e => { if (hold.on) hold.near = clamp(hold.near * Math.exp(-e.deltaY * 0.0012), 0.7, 1.7); };
    addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('blur', away); box.addEventListener('pointermove', move); box.addEventListener('pointerdown', press); box.addEventListener('pointerleave', gone_); box.addEventListener('contextmenu', menu); document.addEventListener('pointerlockchange', lock); box.addEventListener('wheel', wheel, { passive: true }); $('.sleave').addEventListener('click', () => close());
    const sound = type => document.dispatchEvent(new CustomEvent('hb-small', { detail: { type, x: innerWidth / 2 } }));
    const hint = (text, s = 7) => { $('.shint').textContent = text; $('.shint').classList.add('on'); hinted = s; };

    // ---------- the room ----------
    const scene = new THREE.Scene(), all = new THREE.Group(), cam = new THREE.PerspectiveCamera(58, 1, 0.04, 140), hand = new THREE.Scene(), things = []; scene.add(all); for (const s of [scene, hand]) s.matrixWorldAutoUpdate = true;
    const C = { flip: { value: 1 }, time: { value: 0 }, eye: { value: cam.position }, around: { value: null }, light: { value: null }, mirror: { value: null }, top: { value: 1 }, loud: { value: 4 }, res: { value: new THREE.Vector2() } };
    const mat = (KIND, u = {}, o = {}, SATIN = '.35') => keep(new THREE.ShaderMaterial({ defines: { KIND, SATIN }, uniforms: { ...C, low: { value: new THREE.Vector3() }, span: { value: new THREE.Vector3(1, 1, 1) }, all: { value: 1 }, ...u }, vertexShader: VERT, fragmentShader: FRAG, ...o }));
    const boxOf = p => ({ low: { value: new THREE.Vector3(...p.box.slice(0, 3)) }, span: { value: new THREE.Vector3(...p.box.slice(3)) } }), SEEN = { transparent: true, depthWrite: false }, BOTH = { side: THREE.DoubleSide };
    const target = o => keep(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, ...o }));
    const T = {      // what is held is drawn twice as large instead: its thin brass rims reflect more than a pixel can hold
      mirror: target({ samples: 0 }), room: target({ samples: 4 }), held: target({ samples: 0, generateMipmaps: false, minFilter: THREE.LinearFilter }) }; C.mirror.value = T.mirror.texture;
    const lens = keep(new THREE.ShaderMaterial({ uniforms: { room: { value: T.room.texture }, held: { value: T.held.texture }, blur: { value: 0 }, dim: { value: 1 }, fade: { value: 0 }, time: C.time, ratio: { value: 1 }, res: { value: new THREE.Vector2() }, toneMappingExposure: { value: 1.68 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: LENS, depthTest: false, depthWrite: false }));
    const film = new THREE.Scene(), sheet = keep(new THREE.PlaneGeometry(2, 2)); { const m = new THREE.Mesh(sheet, lens); m.frustumCulled = false; film.add(m); } const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const plane = keep(new THREE.PlaneGeometry(1, 1)); let ground = null, walk = null;

    async function build() {
      let n = 0, total = 5; const bar = k => { n += k; const s = Math.round(n / total * 100); $('.sload').ariaValueNow = s; $('.sload u').style.transform = `scaleX(${n / total})`; }, tick = p => p.then(v => (bar(1), v));
      const files = u => new URL(u, here); const [R, light, walnut, floor, round] = await Promise.all([shapes(files('room.bin')), picture(files('light.webp')), picture(files('walnut.webp'), THREE.MirroredRepeatWrapping), picture(files('floor.webp'), THREE.MirroredRepeatWrapping), picture(files('round.webp'), THREE.RepeatWrapping)].map(tick)); if (over) return;
      for (const t of [light, walnut, floor, round]) keep(t); C.light.value = light; C.around.value = round; C.top.value = R.light; C.loud.value = R.loud; walk = R.walk; me.x = walk.from[0]; me.z = -walk.from[1]; me.look = walk.from[2];
      for (const p of R.parts) {
        const u = boxOf(p), k = p.name; keep(p.shape); let m;
        if (k === 'plain') m = mat(0, u, BOTH); else if (k === 'plain-satin') m = mat(0, u, BOTH, '1.'); else if (k === 'walnut') m = mat(1, { ...u, tiles: { value: walnut } }, BOTH); else if (k === 'floor') m = mat(2, { ...u, tiles: { value: floor } });
        else if (k === 'small') m = mat(3, u, BOTH); else if (k === 'metal') m = mat(5, u, BOTH); else if (k === 'glow') m = mat(6, u); else { const pic = { value: null }; m = mat(4, { ...u, pic }, BOTH); picture(new URL(`../devices/bodies/${k.slice(8)}/sketch.webp`, import.meta.url)).then(t => { pic.value = keep(t); }).catch(() => {}); }
        const o = new THREE.Mesh(p.shape, m); if (k === 'floor') ground = o; all.add(o);
      }
      const sky = new THREE.Mesh(plane, mat(11, {}, BOTH)); sky.scale.set(150, 38, 1); sky.rotation.y = -Math.PI / 2; sky.position.set(40, 11, -10); all.add(sky);
      // the modules: each kind once, as often as it stands here
      const kinds = [...new Set(R.spots.map(s => s.type))]; total += kinds.length; const got = {};
      await Promise.all(kinds.map(async k => { const g = await shapes(new URL(`${k}.bin`, goods)); g.pic = g.picture ? keep(await picture(new URL(`${k}.webp`, goods))) : null; for (const p of g.parts) keep(p.shape); got[k] = g; bar(1); })); if (over) return;
      for (const s of R.spots) {
        const g = got[s.type], it = new THREE.Group(), [w, h, d] = g.size.map(v => v / 100), lamp = { value: new THREE.Vector3(...s.lamp) }, lampc = { value: new THREE.Vector3(...s.color) }, round_ = { value: s.round }, u = { lamp, lampc, all: round_ };
        for (const p of g.parts) { const m = p.name === 'pic' ? mat(7, { ...boxOf(p), ...u, pic: { value: g.pic } }, BOTH) : p.name === 'glass' ? mat(9, { ...boxOf(p), ...u }, { ...SEEN }) : mat(8, { ...boxOf(p), ...u }, BOTH), o = new THREE.Mesh(p.shape, m); o.renderOrder = p.name === 'glass' ? 3 : 1; it.add(o); }
        if (g.screen) { const [x, y, a, b] = g.screen, o = new THREE.Mesh(plane, mat(10, { res: { value: new THREE.Vector2(Math.round(a / 4), Math.round(b / 4)) } })); o.position.set((x + a / 2 - g.size[0] / 2) / 100, (g.size[1] / 2 - y - b / 2) / 100, 0.012); o.scale.set((a - 4) / 100, (b - 4) / 100, 1); it.add(o); }
        if (s.type === 'jar') it.flies = Array.from({ length: 9 }, (_, i) => { const q = new Float32Array(16), o = new THREE.Mesh(keep(plane.clone()), mat(13, {}, { ...SEEN, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor })); o.geometry.setAttribute('ink', new THREE.BufferAttribute(q.fill(1), 4)); o.scale.setScalar(0.09); o.renderOrder = 2; it.add(o); return { o, q, k: i * 2.4 + s.m[14] }; });
        new THREE.Matrix4().fromArray(s.m).decompose(it.position, it.quaternion, it.scale); it.home = { p: it.position.clone(), q: it.quaternion.clone(), s: it.scale.x, lamp: lamp.value.clone(), color: lampc.value.clone(), round: s.round };
        Object.assign(it, { type: s.type.split('-')[0], kind: s.type, half: new THREE.Vector3(w / 2, h / 2, d / 2 + 0.12), size: [w, h, d], lit: { lamp, lampc, round: round_ } }); it.updateMatrixWorld(true); it.back = it.matrixWorld.clone().invert(); it.deep = !['pianos-1', 'piano'].includes(s.type); all.add(it); things.push(it);
        const sh = it.shade = new THREE.Mesh(plane, mat(12, {}, { ...SEEN, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        if (s.hung) { sh.position.copy(new THREE.Vector3(0, -0.12, -d + 0.02).applyMatrix4(it.matrixWorld)); sh.quaternion.copy(it.quaternion); sh.scale.set(w * it.scale.x * 1.35, h * it.scale.x * 1.35, 1); }
        else { const foot = new THREE.Vector3(0, -h / 2, -d / 2).applyMatrix4(it.matrixWorld), across = new THREE.Vector3(1, 0, 0).applyQuaternion(it.quaternion); sh.position.copy(foot).setY(new THREE.Vector3(0, -h / 2, 0).applyMatrix4(it.matrixWorld).y + 0.003); sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, new THREE.Vector3(0, 1, 0).cross(across), new THREE.Vector3(0, 1, 0))); sh.scale.set(w * it.scale.x * 1.14, 0.26, 1); }
        all.add(sh);
      }
      size(); renderer.compile(scene, cam); if (over) return; start = await quiet(); if (over) { start?.(); return; } ready = true; $('.sload').classList.add('gone'); box.classList.add('ready'); last = performance.now(); shown(); hint('W A S D to walk · shift: faster · click a module to pick it up · esc: leave', 8);
    }

    // ---------- looking, taking, putting back ----------
    const ray = new THREE.Ray(), near_ = new THREE.Ray(), hit = new THREE.Vector3(), B = new THREE.Box3(), way = new THREE.Vector3();
    function look() {
      if (hold.on || !ready) return null; way.set(0, 0, 0.5).unproject(cam).sub(cam.position).normalize(); ray.set(cam.position, way); let best = null;
      for (const it of things) { if (it === hold.it) continue; near_.copy(ray).applyMatrix4(it.back); B.min.copy(it.half).negate(); B.max.copy(it.half); B.min.z = -it.size[2]; B.max.z = 0.12; if (!near_.intersectBox(B, hit)) continue; const d = hit.applyMatrix4(it.matrixWorld).distanceTo(cam.position); if (d < SEE && (!best || d < best.far)) best = { it, far: d }; }
      return best;
    }
    let told = null;
    function glance() {
      const a = look(); aim = a; const key = a ? `${a.it.type} ${a.far <= REACH}` : ''; if (key === told) return; told = key; box.classList.toggle('can', !!a && a.far <= REACH); const p = $('.sglance'); p.classList.toggle('on', !!a); if (!a) return;
      const w = what(a.it.type); p.querySelector('b').textContent = w.name; p.querySelector('span').innerHTML = w.price;
    }
    function take(it) {
      if (hold.it) { settle(); } hold.it = it; hold.on = true; hold.x = 0.5; hold.y = 0.12; hold.vx = hold.vy = 0; hold.near = 1; hand.add(it); it.shade.visible = false; sound('up'); const w = what(it.type), q = $('.sinfo');
      q.querySelector('h2').textContent = w.name; q.querySelector('small').textContent = w.maker; q.querySelector('p').textContent = w.line; q.querySelector('.sprice').innerHTML = w.price; q.querySelector('.sstate').textContent = w.state ?? ''; box.classList.add('holding'); $('.shint').classList.remove('on');
    }
    function back() { if (!hold.on) return; hold.on = false; box.classList.remove('holding'); }
    function settle() { const it = hold.it; if (!it) return; hold.it = null; hold.t = 0; all.add(it); it.position.copy(it.home.p); it.quaternion.copy(it.home.q); it.scale.setScalar(it.home.s); it.updateMatrixWorld(true); it.shade.visible = true; Object.assign(it.lit.round, { value: it.home.round }); it.lit.lamp.value.copy(it.home.lamp); it.lit.lampc.value.copy(it.home.color); sound('down'); }
    const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), L = new THREE.Vector3();
    function carry(dt) {
      const it = hold.it; if (!it) return; hold.t = clamp(hold.t + (hold.on ? dt : -dt) / (calm ? 0.01 : 0.55)); if (!hold.on && hold.t <= 0) { settle(); return; }
      hold.x += hold.vx * dt * 5; hold.y = clamp(hold.y + hold.vy * dt * 5, -1.45, 1.45); const slowing = Math.exp(-dt * 7); hold.vx *= slowing; hold.vy *= slowing;
      const k = hold.t * hold.t * (3 - 2 * hold.t), wide = Math.min(1, cam.aspect / 1.6), s = Math.min(0.66 * wide / it.size[0], 0.5 / it.size[1]) * hold.near, h = it.home;
      P.set(-0.2 * wide, 0, -1.05).applyQuaternion(cam.quaternion).add(cam.position); Q.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(E.set(hold.y, hold.x, 0))); L.set(-0.75, 0.8, -0.1).applyQuaternion(cam.quaternion).add(cam.position);
      // it turns round its own middle, not round its front
      const mid = new THREE.Vector3(0, 0, it.size[2] / 2 * s).applyQuaternion(Q); it.position.lerpVectors(h.p, P.add(mid), k); it.position.y += Math.sin(k * Math.PI) * 0.05; it.quaternion.slerpQuaternions(h.q, Q, k); it.scale.setScalar(h.s + (s - h.s) * k); it.updateMatrixWorld(true);
      it.lit.lamp.value.lerpVectors(h.lamp, L, k); it.lit.lampc.value.copy(h.color).lerp(way.set(1.7, 1.4, 1.08), k); it.lit.round.value = h.round + (1.5 - h.round) * k;
    }
    // ---------- walking ----------
    const inside = (x, y) => walk.rooms.some(([a, b, c, d]) => x > a + BODY && x < c - BODY && y > b + (b > 1 ? 0 : BODY) && y < d - (d < 8 ? 0 : BODY));
    const free = (x, y) => inside(x, y) && !walk.round.some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 < (r + BODY * 0.6) ** 2) && !walk.boxes.some(([a, b, c, d]) => x > a - BODY * 0.6 && x < c + BODY * 0.6 && y > b - BODY * 0.6 && y < d + BODY * 0.6);
    function step(dt) {
      const has = k => +(keys.has(k) || taps.has(k)); let f = has('up') - has('down'), s = has('right') - has('left'); if (hold.on) f = s = 0; else me.look += ((has('turnl') - has('turnr')) * 1.9 - edge * 2.2) * dt; const n = Math.hypot(f, s) || 1, sn = Math.sin(me.look), cs = Math.cos(me.look), k = soft(dt, 14), go = PACE * (has('run') ? RUN : 1); taps.clear();
      me.vx += ((-sn * f + cs * s) / n * go - me.vx) * k; me.vz += ((-cs * f - sn * s) / n * go - me.vz) * k; let dx = me.vx * dt, dz = me.vz * dt; if (Math.hypot(dx, dz) < 1e-6) return;
      // against something: along it, whichever way is free
      const at = (x, z) => free(x, -z); if (at(me.x + dx, me.z + dz)) { me.x += dx; me.z += dz; me.gone += Math.hypot(dx, dz); return; }
      for (const a of [0.35, -0.35, 0.8, -0.8, 1.25, -1.25]) { const c = Math.cos(a), q = Math.sin(a), x = (dx * c - dz * q) * c, z = (dx * q + dz * c) * c; if (at(me.x + x, me.z + z)) { me.x += x; me.z += z; me.gone += Math.hypot(x, z); return; } } me.vx = me.vz = 0;
    }
    function size() {
      const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, Math.sqrt(2.6e6 / (W * H))) * sharp, id = `${W} ${H} ${k}`; if (box.dataset.size === id) return; box.dataset.size = id; renderer.setPixelRatio(k); renderer.setSize(W, H, false); const { width: w, height: h } = canvas;
      T.room.setSize(w, h); T.held.setSize(w * 2, h * 2); T.mirror.setSize(w >> 1, h >> 1); C.res.value.set(w, h); lens.uniforms.res.value.set(w, h); lens.uniforms.ratio.value = w / h; cam.aspect = w / h; cam.fov = cam.aspect > 1.5 ? 56 : 64; cam.updateProjectionMatrix();
    }
    let sway = 0, seen = 0;
    function paint(now = performance.now()) {
      const gone = (now - last) / 1000, dt = clamp(gone, 0, 0.1); last = now; if (!ready) return; C.time.value += dt; if (hinted > 0 && (hinted -= dt) <= 0) $('.shint').classList.remove('on');
      if (gone < 0.3 && !document.hidden) { slow = slow * 0.98 + gone * 0.02; if (slow > 0.027 && C.time.value > 5 && sharp > 0.6) { sharp -= 0.12; slow = 0.012; } } size(); step(dt);
      const v = Math.hypot(me.vx, me.vz); sway += ((calm ? 0 : Math.min(1, v / PACE)) - sway) * soft(dt, 6); const st = me.gone / 0.72 * Math.PI;
      cam.position.set(me.x, walk.eyes + (Math.abs(Math.sin(st)) - 0.6) * 0.022 * sway, me.z); cam.rotation.set(me.tilt, me.look, 0, 'YXZ'); cam.updateMatrixWorld(true); carry(dt); glance();
      for (const it of things) if (it.flies) for (const y of it.flies) { const t = C.time.value * 0.35 + y.k; y.o.position.set(Math.sin(t * 1.3 + y.k) * 0.42, 0.1 + Math.sin(t * 0.9 + y.k * 2) * 0.35, -0.98 + Math.cos(t + y.k * 3) * 0.42); y.o.quaternion.copy(it.quaternion).invert().multiply(cam.quaternion); y.q.fill(Math.max(0, Math.sin(C.time.value * 0.8 + y.k * 5)) ** 2); y.o.geometry.attributes.ink.needsUpdate = true; }
      seen = Math.min(1, seen + dt / (calm ? 0.01 : 0.9)); const k = hold.t * hold.t * (3 - 2 * hold.t); lens.uniforms.fade.value = seen; lens.uniforms.blur.value = k; lens.uniforms.dim.value = 1 - 0.5 * k; renderer.info.reset();
      if (k < 1 || hold.moved !== hold.it) {      // while something is held nobody walks: the room behind it stays as it is
        C.flip.value = -1; all.scale.y = -1; if (ground) ground.visible = false; for (const it of things) if (it.deep) it.visible = false; renderer.setRenderTarget(T.mirror); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, cam);
        C.flip.value = 1; all.scale.y = 1; if (ground) ground.visible = true; for (const it of things) it.visible = true; renderer.setRenderTarget(T.room); renderer.clear(); renderer.render(scene, cam); hold.moved = k === 1 ? hold.it : null;
      }
      renderer.setRenderTarget(T.held); renderer.setClearColor(0x000000, 0); renderer.clear(); if (hold.it) renderer.render(hand, cam); renderer.setRenderTarget(null); renderer.render(film, flat);
    }
    const run = now => { if (over) return; frame = requestAnimationFrame(run); paint(now); };
    function close() {
      if (over) return; over = true; cancelAnimationFrame(frame); if (locked) document.exitPointerLock?.(); removeEventListener('keydown', down, true); removeEventListener('keyup', up, true); removeEventListener('blur', away); document.removeEventListener('pointerlockchange', lock);
      rest(false); show = null; start?.(); const end = () => { for (const x of mine) { x.image?.close?.(); x.dispose?.(); } renderer.dispose(); renderer.forceContextLoss(); box.remove(); }; if (calm || document.hidden) end(); else { box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }); setTimeout(end, 360); } from?.focus?.({ preventScroll: true });
    }
    // how long the graphics card takes for a frame: it is asked for a pixel at the end, so it has to be done
    async function cost(n = 60) { const gl = renderer.getContext(), px = new Uint8Array(4); paint(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < n; i++) { paint(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { ms: +((performance.now() - t) / n).toFixed(2), triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, size: [canvas.width, canvas.height] }; }
    show = { me, hold, things, cam, renderer, lens, keys, paint, step, cost, close, take: t => take(things.find(i => i.kind === t || i.type === t)), back, free: (x, y) => free(x, y), get live() { return live(); }, get aim() { return aim; }, get ready() { return ready; }, get sharp() { return sharp; } };
    box.focus({ preventScroll: true }); grab(false); if (calm) rest(true); else { box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 }); setTimeout(() => { if (!over) rest(true); }, 470); } frame = requestAnimationFrame(run);
    try { await build(); } catch (err) { console.warn('the shop did not open:', err); close(); say('the shop did not open', 'try again in a moment', 3500); }
  }
  return { open, get show() { return show; }, close: () => show?.close() };
}
