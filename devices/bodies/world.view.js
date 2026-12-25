// The picture of TRACK WORLD (rules, places and sound: ../world.js): a land at night over the whole window, seen on foot. three.js, one canvas, on the page; everything else rests meanwhile (body.riding, as for RIDE).
// Loaded when the gadget's key is first pressed. Out again: esc twice (the browser takes the first one, to give the mouse back), the key at the top right, or the rack stopping. close() puts everything back.
// Light follows the sound, but softly: nothing here flashes. With reduced motion the ground doesn't heave and the view doesn't dip.
import * as THREE from '../../kit/three/three.module.js';
import { CORE, CROWN, STEPS, TOP, World, placesOf } from '../world.js';

const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', ArrowLeft: 'turnl', ArrowRight: 'turnr', KeyQ: 'turnl', KeyE: 'turnr', Space: 'jump', ShiftLeft: 'run', ShiftRight: 'run' };
const RINGS = 12, SPARKS = 420, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const NOISE = `float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;
const FAR = `float far(vec3 p) { float d = distance(p, cameraPosition); return exp(-d * d * 0.00011); }`;

const SKY = { v: `varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
  f: `varying vec3 d; uniform vec3 tone; uniform float time, awake; ${NOISE}
  void main() {
    vec3 n = normalize(d); float up = max(n.y, 0.0); vec3 c = mix(vec3(0.012, 0.022, 0.07), vec3(0.0015, 0.003, 0.014), sqrt(up)); c += tone * exp(-up * 7.0) * (0.05 + 0.2 * awake);
    vec2 g = vec2(atan(n.z, n.x) * 40.0, n.y * 60.0), i = floor(g); float r = hash(i), s = smoothstep(0.16, 0.0, length(fract(g) - 0.5 - (vec2(r, hash(i + 7.0)) - 0.5) * 0.6));
    c += vec3(0.75, 0.85, 1.0) * s * step(0.93 - 0.12 * awake, r) * (0.6 + 0.4 * sin(time * (0.4 + r) + r * 50.0)) * smoothstep(0.02, 0.3, n.y);
    float a = atan(n.z, n.x), w = sin(a * 3.0 + time * 0.05) * 0.09 + sin(a * 7.0 - time * 0.08) * 0.04; c += tone * awake * 0.34 * exp(-pow((n.y - 0.34 - w) * 7.0, 2.0)) * (0.65 + 0.35 * sin(a * 46.0 + sin(a * 9.0 + time * 0.2) * 3.0));
    gl_FragColor = vec4(pow(c, vec3(0.4545)), 1.0); }` };
const LAND = { v: `varying vec3 w; varying float heave; uniform vec4 rings[${RINGS}]; uniform float calm;
  void main() { vec3 p = position; heave = 0.0; for (int k = 0; k < ${RINGS}; k++) { vec4 r = rings[k]; if (r.w > 0.0 && r.z < 3.0) { float d = (distance(p.xz, r.xy) - r.z * 22.0) / 2.6; heave += exp(-d * d - r.z * 1.3) * r.w; } }
    p.y += heave * 0.55 * (1.0 - calm); w = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  f: `varying vec3 w; varying float heave; uniform vec3 tone; uniform vec4 rings[${RINGS}]; uniform vec3 inks[${RINGS}]; uniform vec4 lamps[24]; uniform vec3 hues[24]; uniform int many; uniform float edge, awake; ${NOISE} ${FAR}
  void main() {
    float r = length(w.xz); vec2 g = w.xz / 1.5, i = floor(g), q = fract(g) - 0.5; float px = fwidth(g.x) + fwidth(g.y), dot_ = smoothstep(0.07 + px, 0.05, length(q)) / (1.0 + px * 6.0);
    vec3 c = vec3(0.0025, 0.005, 0.014), lit = vec3(0.05, 0.07, 0.11) + tone * 0.08 * awake;
    for (int k = 0; k < ${RINGS}; k++) { vec4 q2 = rings[k]; if (q2.w > 0.0 && q2.z < 3.0) { float d = (distance(w.xz, q2.xy) - q2.z * 22.0) / 2.2; lit += inks[k] * exp(-d * d - q2.z * 1.1) * q2.w * 0.9; } }
    for (int k = 0; k < 24; k++) { if (k >= many) break; float d = distance(w.xz, lamps[k].xy); lit += hues[k] * exp(-d * 0.17) * lamps[k].z; c += hues[k] * exp(-d * 0.12) * lamps[k].w * 0.16; }
    c += lit * (0.05 + dot_ * 1.6); float shore = smoothstep(edge - 5.0, edge, r); c = mix(c, vec3(0.006, 0.012, 0.04) + tone * 0.06, shore * 0.8);
    c = mix(vec3(0.009, 0.017, 0.055) + tone * (0.03 + 0.12 * awake), c, far(w)); gl_FragColor = vec4(pow(c, vec3(0.4545)), 1.0 - smoothstep(edge - 1.0, edge + 7.0, r)); }` };
// steps and towers: dark stone with light in its edges
const STONE = { v: `varying vec3 w, n; varying vec2 u; void main() { u = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }`,
  f: `varying vec3 w, n; varying vec2 u; uniform vec3 ink, tone; uniform float lit, gone, bands, awake, base; ${NOISE} ${FAR}
  void main() {
    if (gone > 0.0 && hash(floor(gl_FragCoord.xy / 2.0)) < gone) discard;
    float sun = 0.35 + 0.65 * max(0.0, dot(n, normalize(vec3(0.3, 0.8, 0.4)))); vec3 c = vec3(0.009, 0.013, 0.032) * sun;
    if (bands > 0.0) { float h = w.y - base, f = abs(fract(h / ${(1.15).toFixed(2)}) - 0.5), line = smoothstep(0.47, 0.5, f); c += ink * (line * (0.12 + lit) + awake * 0.16 * (0.4 + 0.6 * h / bands)); }
    else { float r = length(u - 0.5) * 2.0, top = step(0.5, n.y); c += ink * mix(0.35 + lit * 0.8, 0.09 + 0.4 * lit + smoothstep(0.8, 0.97, r) * (0.5 + 0.7 * lit), top); }
    c = mix(vec3(0.009, 0.017, 0.055) + tone * (0.03 + 0.12 * awake), c, far(w)); gl_FragColor = vec4(pow(c, vec3(0.4545)), 1.0); }` };
const BEAM = { v: `varying vec2 u; varying vec3 w; void main() { u = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  f: `varying vec2 u; varying vec3 w; uniform vec3 ink; uniform float lit; void main() { gl_FragColor = vec4(ink * lit * pow(1.0 - u.y, 1.6), 1.0); }` };

export function createWorld({ studio, isSource, sizeOf, nameOf, color, power, rest, say }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)'); let show = null, busy = false;
  const mat = (s, uniforms, more) => new THREE.ShaderMaterial({ vertexShader: s.v, fragmentShader: s.f, uniforms, ...more });

  async function open(from) {
    if (show || busy) return; busy = true;
    try {
      if (!studio.running) await power(true);
      const places = placesOf(studio, isSource, sizeOf).slice(0, 24); if (!places.length) { say('nothing to walk to', 'add something that makes a sound first', 3000); return; }
      begin(places, from);
    } catch (err) { console.warn('no world:', err); say('TRACK WORLD did not open', err.message.includes('WebGL') ? 'it needs WebGL, which is off in this browser' : 'try again in a moment', 3500); document.querySelector('.world')?.remove(); } finally { busy = false; }
  }

  function begin(places, from) {
    const calm = still.matches, box = document.createElement('div'); box.className = 'ride world'; box.tabIndex = -1; box.setAttribute('role', 'application'); box.setAttribute('aria-label', 'TRACK WORLD: W A S D walk, the mouse or Q and E look, space jumps and held glides, esc leaves');
    box.innerHTML = '<canvas></canvas><div class="wname"></div><div class="wtally"></div><div class="whint"></div><div class="wpause"><b>click to walk</b><span>W A S D walk · mouse looks · shift runs<br>space jumps, hold it to glide<br>follow a sound, climb it, wake it</span></div><button class="rideback" title="back to the rack (esc)">esc · back</button>';
    const renderer = new THREE.WebGLRenderer({ canvas: box.firstChild, antialias: true, powerPreference: 'high-performance' });
    document.body.append(box); const $ = s => box.querySelector(s), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 1, 0.08, 900), tone = new THREE.Vector3(0.2, 0.35, 0.6), aim = new THREE.Vector3(), glad = { value: 0 }, time = { value: 0 }, T = { value: tone };
    const world = new World(studio, places, { calm, on: event }), hue = places.map(p => { const c = new THREE.Color(color(p.lead)), h = {}; c.getHSL(h); return new THREE.Color().setHSL(h.h, clamp(h.s, 0.45, 0.9), 0.6); });

    // ---------- things ----------
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat(SKY, { tone: T, time, awake: glad }, { side: THREE.BackSide, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -2; scene.add(sky);
    const size = world.edge + 10, plane = new THREE.PlaneGeometry(size * 2, size * 2, 180, 180); plane.rotateX(-Math.PI / 2); const pos = plane.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, world.hill(pos.getX(i), pos.getZ(i)));
    const vec = n => Array.from({ length: n }, () => new THREE.Vector4()), col = n => Array.from({ length: n }, () => new THREE.Vector3()), land = { tone: T, awake: glad, rings: { value: vec(RINGS) }, inks: { value: col(RINGS) }, lamps: { value: vec(24) }, hues: { value: col(24) }, many: { value: places.length }, edge: { value: world.edge }, calm: { value: +calm } };
    const ground = new THREE.Mesh(plane, mat(LAND, land, { transparent: true })); ground.frustumCulled = false; ground.renderOrder = -1; scene.add(ground); const v3 = c => new THREE.Vector3(c.r, c.g, c.b);
    const loader = new THREE.TextureLoader(), tower = new THREE.CylinderGeometry(CORE, CORE * 1.12, TOP + 3, 40, 1), crown = new THREE.CylinderGeometry(CROWN, CROWN * 0.8, 0.35, 40), beam = new THREE.CylinderGeometry(1.4, CROWN, 90, 28, 1, true), arch = new THREE.TorusGeometry(2.6, 0.13, 8, 40, Math.PI), discs = new Map();
    const disc = r => { if (!discs.has(r)) discs.set(r, new THREE.CylinderGeometry(r, r * 0.86, 0.22, 36)); return discs.get(r); };
    const sights = places.map((p, i) => {
      const ink = { value: v3(hue[i]) }, stone = more => ({ ink, tone: T, lit: { value: 0 }, gone: { value: 0 }, bands: { value: 0 }, awake: { value: 0 }, base: { value: p.y }, ...more });
      const body = new THREE.Mesh(tower, mat(STONE, stone({ bands: { value: TOP } }))), top = new THREE.Mesh(crown, mat(STONE, stone())), light = new THREE.Mesh(beam, mat(BEAM, { ink, lit: { value: 0 } }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      body.position.set(p.x, p.y + TOP / 2 - 1.6, p.z); top.position.set(p.x, p.y + TOP - 0.175, p.z); light.position.set(p.x, p.y + TOP + 45, p.z); scene.add(body, top, light);
      const steps = p.steps.map(s => { const m = new THREE.Mesh(disc(s.r), mat(STONE, stone())); m.position.set(s.x, s.y - 0.11, s.z); scene.add(m); return m; });
      // the module itself floats over its tower
      const look = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, alphaTest: 0.05, color: 0x000000 }), sign = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), look); sign.visible = false; scene.add(sign);
      loader.load(new URL(`./${p.lead.type}/thumb.webp`, import.meta.url).href, t => { if (over) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; look.map = t; look.needsUpdate = true; const { width: w, height: h } = t.image, k = 9 / Math.max(w, h * 1.25); sign.scale.set(w * k, h * k, 1); sign.visible = true; }, undefined, () => {});
      // one gate on the way to it for every effect its sound goes through
      const r = Math.hypot(p.x, p.z) || 1; p.fx.forEach((f, n) => { const d = r - 9 - n * 3.2; if (d < 4) return; const x = p.x / r * d, z = p.z / r * d, c = new THREE.Color(color(f)), g = new THREE.Mesh(arch, mat(STONE, stone({ ink: { value: v3(c) }, lit: { value: 0.4 } }))); g.position.set(x, world.hill(x, z) - 0.2, z); g.rotation.y = Math.atan2(p.x, p.z); scene.add(g); });
      return { body, top, light, steps, sign, high: p.y + TOP + 6.4 };
    });
    // dust in the air, and sparks when something wakes
    const dust = new Float32Array(SPARKS * 3), shade = new Float32Array(SPARKS * 3), bits = Array.from({ length: SPARKS }, () => ({ x: (Math.random() * 2 - 1) * world.edge, y: Math.random() * 18, z: (Math.random() * 2 - 1) * world.edge, vx: 0, vy: 0, vz: 0, hot: 0, c: null })), cloud = new THREE.BufferGeometry(); let nextBit = 0;
    cloud.setAttribute('position', new THREE.BufferAttribute(dust, 3)); cloud.setAttribute('color', new THREE.BufferAttribute(shade, 3)); const spot = document.createElement('canvas'); spot.width = spot.height = 32; { const cx = spot.getContext('2d'), g = cx.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = g; cx.fillRect(0, 0, 32, 32); }
    const glitter = new THREE.Points(cloud, new THREE.PointsMaterial({ size: 0.28, map: new THREE.CanvasTexture(spot), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glitter.frustumCulled = false; scene.add(glitter);

    // ---------- hands ----------
    const keys = new Set(), taps = new Set(), hands = { x: 0, z: 0, jump: false, run: false }; let locked = false, drag = null, over = false, frame = 0, last = performance.now(), dip = 0, dv = 0, wide = 74, began = false, hinted = 0, eye = null;
    const walk = () => { began = true; box.classList.add('on'); box.focus({ preventScroll: true }); try { Promise.resolve($('canvas').requestPointerLock?.()).catch(() => {}); } catch {} };
    const turn = (dx, dy) => { const { me } = world; me.look -= dx * 0.0023; me.tilt = clamp(me.tilt - dy * 0.0021, -1.35, 1.35); };
    const down = e => {
      e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; const k = KEYS[e.code]; if (!k || (k === 'jump' && e.target.closest?.('button'))) return; e.preventDefault(); if (!began) walk(); keys.add(k); taps.add(k);      // a tap shorter than a frame counts too
    }, up = e => { e.stopImmediatePropagation(); keys.delete(KEYS[e.code]); }, move = e => { if (locked) turn(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200)); else if (drag) { turn((e.clientX - drag[0]) * 1.6, (e.clientY - drag[1]) * 1.6); drag = [e.clientX, e.clientY]; } };
    const press = e => { if (e.target.closest('button')) return; e.preventDefault(); if (!locked) { walk(); drag = [e.clientX, e.clientY]; } }, let_ = () => { drag = null; }, lock = () => { locked = document.pointerLockElement === $('canvas'); if (locked) drag = null; box.classList.toggle('locked', locked); if (!locked) { keys.clear(); if (began) box.classList.remove('on'); } }, away = () => keys.clear();
    addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('blur', away); box.addEventListener('pointermove', move); box.addEventListener('pointerdown', press); addEventListener('pointerup', let_); document.addEventListener('pointerlockchange', lock); $('.rideback').addEventListener('click', () => close());

    // ---------- what happens ----------
    function hint(text, s = 5) { $('.whint').textContent = text; $('.whint').classList.add('on'); hinted = s; }
    function event(what, p, v) {
      if (what === 'land' && !calm) dv -= Math.min(v, 16) * 0.16;
      if (what === 'wake') { const c = hue[p.i]; for (let k = 0; k < 130; k++) { const b = bits[nextBit++ % SPARKS], a = Math.random() * 6.283, s = 2 + Math.random() * 6; Object.assign(b, { x: p.x, y: p.y + TOP + 1.5, z: p.z, vx: Math.cos(a) * s, vy: 3 + Math.random() * 8, vz: Math.sin(a) * s, hot: 1, c }); } hint(`${nameOf(p.lead)} is awake`, 4); }
      if (what === 'done') hint('all of it is awake: this is your track', 9);
    }
    function build(dt) {
      const { me } = world, awake = world.awake / Math.max(1, world.count); time.value = world.time; glad.value += (awake - glad.value) * (1 - Math.exp(-dt * 0.8));
      if (world.tone != null) { const c = new THREE.Color().setHSL((world.tone * 7 % 12) / 12, 0.62, 0.55); aim.set(c.r, c.g, c.b); } tone.lerp(aim, 1 - Math.exp(-dt * 1.1));      // the chord's colour: neighbours in the circle of fifths are neighbours here
      for (let i = 0; i < RINGS; i++) { const r = world.rings[i]; land.rings.value[i].set(r?.x ?? 0, r?.z ?? 0, r ? world.time - r.at : 9, r?.k ?? 0); if (r) land.inks.value[i].copy(v3(hue[r.p.i])); }
      places.forEach((p, i) => {
        const s = sights[i], loud = p.level, far = Math.hypot(p.x - me.x, p.z - me.z); land.lamps.value[i].set(p.x, p.z, 0.15 + loud * 0.5 + p.glow * 0.9, p.glow * (0.7 + loud * 0.6)); land.hues.value[i].copy(v3(hue[i]));
        s.body.material.uniforms.lit.value = loud * 0.5 + p.glow * 0.25; s.body.material.uniforms.awake.value = p.glow; s.top.material.uniforms.lit.value = p.glow * 0.8 + loud * 0.3; s.light.material.uniforms.lit.value = p.heard ? 0.02 + loud * 0.05 + p.glow * (0.16 + loud * 0.12) : 0;
        p.steps.forEach((t, k) => { const m = s.steps[k], u = m.material.uniforms, left = t.until - world.time, there = world.solid(t); m.position.set(t.x, t.y - 0.11, t.z); u.lit.value = p.awake ? 0.3 + t.lit * 0.6 : t.lit; u.gone.value = there ? (p.kind === 'notes' && !p.awake ? clamp(1 - left / 1.1) * 0.6 : 0) : 0.93; });      // it thins out for a second before it's gone
        const g = 0.07 + loud * 0.16 + p.glow * 0.8; s.sign.material.color.setRGB(g, g, g * 1.06); s.sign.position.set(p.x, s.high + (calm ? 0 : Math.sin(world.time * 0.6 + i) * 0.35), p.z); s.sign.rotation.y = Math.atan2(me.x - p.x, me.z - p.z); p.far = far;
      });
      bits.forEach((b, i) => {
        if (b.hot > 0) { b.vy -= 5 * dt; b.vx *= 1 - dt; b.vz *= 1 - dt; b.hot -= dt * 0.32; if (b.hot <= 0) { b.vx = b.vy = b.vz = 0; b.c = null; b.y = Math.max(0.5, b.y); } } else { b.y += dt * 0.18; if (b.y > 18) b.y = 0; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; dust.set([b.x, b.y, b.z], i * 3); const c = b.c, k = c ? b.hot : 0.16 + 0.2 * glad.value; shade.set(c ? [c.r * k * 1.4, c.g * k * 1.4, c.b * k * 1.4] : [tone.x * k, tone.y * k, tone.z * k], i * 3);
      }); cloud.attributes.position.needsUpdate = cloud.attributes.color.needsUpdate = true;
      const near = places.filter(p => p.far < 17).sort((a, b) => a.far - b.far)[0], name = near ? nameOf(near.lead) + (near.list.length > 1 ? ` and ${near.list.length - 1} more` : '') : ''; if ($('.wname').textContent !== name && name) $('.wname').textContent = name; $('.wname').classList.toggle('on', !!name && began);
      const tally = `${world.awake} of ${world.count} awake`; if ($('.wtally').textContent !== tally) $('.wtally').textContent = tally; if (hinted > 0 && (hinted -= dt) <= 0) $('.whint').classList.remove('on');
    }
    function paint(now = performance.now()) {
      const dt = clamp((now - last) / 1000, 0, 0.1); last = now; const has = k => +(keys.has(k) || taps.has(k)), { me } = world; hands.x = has('right') - has('left'); hands.z = has('up') - has('down'); hands.jump = !!has('jump'); hands.run = !!has('run'); me.look += (has('turnl') - has('turnr')) * 2.1 * dt; taps.clear();
      world.tick(dt, hands); build(dt); for (let i = 0; i < 3; i++) { dv += (-dip * 160 - dv * 17) * dt / 3; dip += dv * dt / 3; }
      const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, Math.sqrt(2.1e6 / (W * H))); if (box.dataset.size !== `${W} ${H} ${k}`) { box.dataset.size = `${W} ${H} ${k}`; renderer.setPixelRatio(k); renderer.setSize(W, H, false); cam.aspect = W / H; }
      wide += ((me.glide && !calm ? 82 : 74) - wide) * (1 - Math.exp(-dt * 3)); cam.fov = wide; cam.updateProjectionMatrix(); eye = eye == null || !me.on ? me.y : eye + (me.y - eye) * (1 - Math.exp(-dt * 22)); const c = Math.cos(me.tilt); cam.position.set(me.x, eye + 1.65 + dip, me.z); cam.lookAt(me.x + Math.sin(me.look) * c, eye + 1.65 + dip + Math.sin(me.tilt), me.z + Math.cos(me.look) * c);
      renderer.render(scene, cam);
    }
    function run(now) { if (over) return; if (!studio.running) { close(); return; } frame = requestAnimationFrame(run); paint(now); }
    function close() {
      if (over) return; over = true; cancelAnimationFrame(frame); world.close(); if (locked) document.exitPointerLock?.(); removeEventListener('keydown', down, true); removeEventListener('keyup', up, true); removeEventListener('blur', away); removeEventListener('pointerup', let_); document.removeEventListener('pointerlockchange', lock);
      rest(false); show = null; scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); renderer.dispose(); renderer.forceContextLoss();
      const end = () => box.remove(); if (calm || document.hidden) end(); else { box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }); setTimeout(end, 360); } from?.focus?.({ preventScroll: true });
    }
    show = { world, paint, close, keys, get over() { return over; } }; paint(last); box.focus({ preventScroll: true }); hint('it has gone quiet: listen for where the sounds come from', 8);
    if (calm) rest(true); else { box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 }); setTimeout(() => { if (!over) rest(true); }, 620); } frame = requestAnimationFrame(run);
  }
  return { open, get show() { return show; }, close: () => show?.close() };
}
