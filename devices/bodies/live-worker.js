// The drawing half of live.js, in a worker so that starting the graphics chip, compiling shaders and
// drawing never hold up the page. Knobs, footswitch, lamp and plugs of modules with a body, with three.js.
// One hidden renderer serves the whole rack: it draws one module at a time, only when something on it
// changed, and copies the result into that module's own canvas. So there is one WebGL context for all.
//
// Space: 1 unit = 1 CSS pixel, the layout's x and y (y goes down, so 3D uses -y), heights towards you.
import * as THREE from '../../kit/three/three.module.js';
import { GLTFLoader } from '../../kit/three/loaders/GLTFLoader.js';

const items = new Map(), bodies = new Map();      // id → module on the rack · name → its 3D parts
let renderer = null, env = null, alive = false, queued = false, dpr = 1, crash = null;

// soft boxes to reflect: the same light as in the Blender scripts
function makeRoom() {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0.75, 0.82, 1).multiplyScalar(0.42);
  for (const [w, h, at, power, color] of [[3.5, 3.5, [-4.5, 6, 8], 20, [1, 0.97, 0.92]], [0.8, 6, [7, -1, 5], 9, [0.8, 0.9, 1]]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at); m.lookAt(0, 0, 0); room.add(m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  env?.dispose();
  env = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  for (const b of bodies.values()) b.built?.setEnv();
}
function start() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ canvas: new OffscreenCanvas(16, 16), alpha: true, antialias: true });      // throws when there is no WebGL
  renderer.setPixelRatio(1);
  renderer.setScissorTest(true);
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  alive = true;
  makeRoom();
  // a graphics driver that restarts takes the picture with it: plain knobs meanwhile, then back
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; postMessage({ alive }); });
  renderer.domElement.addEventListener('webglcontextrestored', () => { alive = true; makeRoom(); for (const i of items.values()) { i.dirty = true; i.lampDone = 0; } queue(); postMessage({ alive }); });
}

// A parallel camera at a slight angle whose picture is straightened, so the front is exactly flat:
// each point lands at its own x and y, moved along by its height. rect: x0, y0, x1, y1 of the layout.
function shiftedView(cam, [x0, y0, x1, y1], { side, top }) {
  const w = x1 - x0, h = y1 - y0, v = new THREE.Vector3(side, top, 1).normalize(), mid = new THREE.Vector3((x0 + x1) / 2, -(y0 + y1) / 2, 0);
  cam.position.copy(mid).addScaledVector(v, 500);
  cam.up.set(0, 1, 0); cam.lookAt(mid); cam.updateMatrixWorld(true);
  const e = new THREE.Matrix4().set(2 / w, 0, -side * 2 / w, -1 - 2 * x0 / w, 0, 2 / h, -top * 2 / h, 1 + 2 * y0 / h, 0, 0, 0, 0, 0, 0, 0, 1).multiply(cam.matrixWorld).elements;
  cam.projectionMatrix.set(e[0], e[4], 0, e[12], e[1], e[5], 0, e[13], 0, 0, -2 / 1000, -1, 0, 0, 0, 1);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}

// paint on a moving part (instruments/studio/paint.js): a picture laid on its shape from the front, so it turns with it and has its light
function painted(mat, skin) {
  const m = mat.clone(); m.customProgramCacheKey = () => 'paint';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { paintMap: { value: skin.tex }, paintSize: { value: skin.size } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPaint;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = position.xy * 100.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPaint; uniform sampler2D paintMap; uniform float paintSize;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec4 pt = texture2D(paintMap, vec2(.5 + vPaint.x / paintSize, .5 - vPaint.y / paintSize)); diffuseColor.rgb = mix(diffuseColor.rgb, pow(pt.rgb / max(pt.a, .004), vec3(2.2)), pt.a);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .62, pt.a);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - pt.a;');
  };
  return m;
}
function wear(i, more) {
  i.skins ??= {};
  for (const [part, p] of Object.entries(more ?? {})) {
    let s = i.skins[part];
    if (!p || (s && s.w !== p.w)) { if (s) { s.tex.dispose(); for (const m of s.mats.values()) m.dispose(); delete i.skins[part]; } s = null; } if (!p) continue;
    const d = p.data; for (let k = 0; k < d.length; k += 4) { const a = d[k + 3] / 255; d[k] *= a; d[k + 1] *= a; d[k + 2] *= a; }
    if (s) s.tex.image.data.set(d); else { s = i.skins[part] = { w: p.w, size: p.size, tex: new THREE.DataTexture(new Uint8Array(d.buffer, d.byteOffset, d.length), p.w, p.w), mats: new Map() }; s.tex.minFilter = s.tex.magFilter = THREE.LinearFilter; }
    s.tex.needsUpdate = true;
  }
}
async function build(L, shapes, box) {
  start();
  const parts = {};
  (await new GLTFLoader().loadAsync(shapes)).scene.traverse(o => { if (o.isMesh) (parts[o.userData.part] ??= []).push({ geo: o.geometry, mat: o.material.name }); });
  const std = (color, roughness, metalness = 0, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...more });
  const C = L.colors, coat = { clearcoat: 0.35, clearcoatRoughness: 0.12 };
  const mats = { metal: std(C.metal, 0.2, 1), satin: std(C.metal, 0.38, 1), black: std('#0b0b0e', 0.3, 0, coat), mark: std('#ffffff', 0.5), markdark: std('#2a2833', 0.5),
    lamp: std(C.glass ?? '#5a2a12', 0.12, 0, { clearcoat: 1, emissive: C.lamp ?? '#000', emissiveIntensity: 0 }) };
  for (const { color: c } of [...(L.paints ?? []).map(color => ({ color })), ...L.knobs, ...L.toggles ?? [], ...L.pushes ?? []]) { if (!c) continue; const [rough, metal, shine] = L.finish?.[c] ?? [0.36, 0, 1]; mats[c] = std(C[c], rough, metal, shine ? coat : {}); }
  const scene = new THREE.Scene(), moving = new THREE.Group(), [w, h] = L.size;
  const setEnv = () => { scene.environment = env; scene.environmentIntensity = 0.85; };
  setEnv();
  scene.add(moving);
  const sun = new THREE.DirectionalLight('#fff7ea', 1.75);
  sun.position.set(w / 2 - 225, -h / 2 + 300, 400); sun.target.position.set(w / 2, -h / 2, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.normalBias = 1;
  const half = Math.hypot(w, h) / 2 + 20;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 1200 });
  scene.add(sun, sun.target);
  const add = (name, at, z = 0, into = moving) => {
    const g = new THREE.Group();
    for (const { geo, mat } of parts[name]) g.add(new THREE.Mesh(geo, mats[mat]));
    g.scale.setScalar(100); g.position.set(at.x, -at.y, z); into.add(g);
    return g;
  };
  const knobs = Object.fromEntries(L.knobs.map(k => [k.id, add(`knob_${k.kind}_${k.color}`, k)])), slides = L.knobs.filter(k => L.kinds[k.kind].travel);
  for (const k of slides) knobs[k.id].traverse(o => { o.castShadow = true; });      // a slider's shadow moves with it
  const button = L.switch && add('button', L.switch, L.switch.up);
  const levers = Object.fromEntries((L.toggles ?? []).map(t => { const g = add('lever', t, 6); g.traverse(o => { o.castShadow = true; }); return [t.id, g]; }));
  const keys = (L.pushes ?? []).map(q => { const g = add(`push_${q.id}`, q, q.up); g.traverse(o => { o.castShadow = true; }); return { q, g }; });
  if (L.lamp) add('lamp', L.lamp, 0, scene);
  // plugs throw a shadow on the picture; the shadows of everything else are already in it
  const plugs = Object.fromEntries(L.jacks.map(j => {
    const g = new THREE.Group(); g.position.set(j.x, -j.y, 0); moving.add(g);
    for (const [geo, mat] of [[new THREE.CylinderGeometry(7, 7.6, 22, 40).rotateX(Math.PI / 2).translate(0, 0, L.plug - 11), mats.black], [new THREE.CylinderGeometry(7.9, 7.9, 3, 40).rotateX(Math.PI / 2).translate(0, 0, L.plug - 18), mats.satin]]) {
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m);
    }
    return [j.id, g];
  }));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w - 6, h - 6), new THREE.ShadowMaterial({ opacity: 0.35 }));
  front.position.set(w / 2, -h / 2, 0); front.receiveShadow = true; moving.add(front);
  // the lamp's light on the panel, full on; the page fades this layer up and down
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { c: { value: new THREE.Color(C.lamp ?? '#000').convertLinearToSRGB() } },
    vertexShader: 'varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 v; uniform vec3 c; void main() { float a = .5 * pow(max(0., 1. - length(v)), 2.4); gl_FragColor = vec4(c * a, a); }' }));
  if (L.lamp) halo.position.set(L.lamp.x, -L.lamp.y, 0.6); halo.visible = false; scene.add(halo);

  const cam = new THREE.OrthographicCamera();
  let shadowOf = null;
  // draw onto a canvas that covers `rect` of the layout
  function shoot(canvas, rect) {
    const pw = Math.round((rect[2] - rect[0]) * dpr), ph = Math.round((rect[3] - rect[1]) * dpr), el = renderer.domElement;
    if (el.width < pw || el.height < ph) renderer.setSize(Math.max(el.width, pw), Math.max(el.height, ph), false);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    renderer.setViewport(0, 0, pw, ph); renderer.setScissor(0, 0, pw, ph);
    shiftedView(cam, rect, L.view);
    renderer.render(scene, cam);
    const cx = canvas.getContext('2d');
    cx.clearRect(0, 0, pw, ph);
    cx.drawImage(el, 0, el.height - ph, pw, ph, 0, 0, pw, ph);
  }
  const body = {
    setEnv() { setEnv(); shadowOf = null; },
    draw(canvas, state, skins = {}) {
      const bare = [];      // painted parts wear their paint only while this module is drawn: all of its kind share the shapes
      for (const [part, s] of Object.entries(skins)) { const id = part.slice(2), g = part[0] === 'k' ? knobs[id] : part[0] === 'p' ? keys.find(k => k.q.id === id)?.g : button;
        g?.traverse(o => { if (!o.isMesh || [mats.mark, mats.markdark].includes(o.material)) return; bare.push([o, o.material]); let m = s.mats.get(o.material); if (!m) s.mats.set(o.material, m = painted(o.material, s)); o.material = m; }); }
      for (const [id, g] of Object.entries(knobs)) if (!slides.some(k => k.id === id)) g.rotation.z = -(L.sweep[0] + L.sweep[1] * (state.knobs[id] ?? 0)) * Math.PI / 180;
      for (const k of slides) { const { travel, across } = L.kinds[k.kind], off = travel * ((state.knobs[k.id] ?? 0) - 0.5); if (across) knobs[k.id].position.x = k.x + off; else knobs[k.id].position.y = -k.y + off; }
      if (button) button.position.z = state.down ? L.switch.down : L.switch.up;
      for (const [id, g] of Object.entries(plugs)) g.visible = !!state.plugs[id];
      for (const [id, g] of Object.entries(levers)) g.rotation.x = (state.toggles?.[id] ? -1 : 1) * 0.6;      // on is up
      for (const { q, g } of keys) g.position.z = state.toggles?.[`!${q.id}`] ? q.down : state.toggles?.[q.id] ? q.low : q.up;      // on: it stays in; under a finger: deeper
      const key = [...keys.map(({ g }) => g.position.z), ...Object.keys(plugs).map(id => +!!state.plugs[id]), ...Object.keys(levers).map(id => +!!state.toggles?.[id]), ...slides.map(k => state.knobs[k.id])].join();
      if (key !== shadowOf) { shadowOf = key; renderer.shadowMap.needsUpdate = true; }
      shoot(canvas, box); for (const [o, m] of bare) o.material = m;
    },
    drawLamp(canvas) {
      moving.visible = false; halo.visible = true; mats.lamp.emissiveIntensity = 1.5;
      shoot(canvas, [L.lamp.x - 75, L.lamp.y - 75, L.lamp.x + 75, L.lamp.y + 75]);
      moving.visible = true; halo.visible = false; mats.lamp.emissiveIntensity = 0;
    },
  };
  // warm up: every shader this body needs is compiled now, not when it is first seen
  const spare = new OffscreenCanvas(1, 1), state = { knobs: {}, plugs: Object.fromEntries(L.jacks.map(j => [j.id, true])) };
  await renderer.compileAsync(scene, cam);
  body.draw(spare, state); if (L.lamp) body.drawLamp(spare);
  spare.getContext('2d').getImageData(0, 0, 1, 1);      // waits until the graphics chip is really done
  return body;
}

function queue() { if (!queued) { queued = true; requestAnimationFrame(flush); } }
function flush() {
  queued = false;
  if (!alive) return;
  for (const i of items.values()) {
    if (!i.dirty) continue;
    i.dirty = false;
    const { built } = bodies.get(i.name);
    if (i.lamp && i.lampDone !== dpr) { i.lampDone = dpr; built.drawLamp(i.lamp); }
    built.draw(i.canvas, i.state, i.skins);
  }
}
onmessage = async ({ data: m }) => {
  if (m.dpr) dpr = Math.min(3, m.dpr);
  if (m.prepare) {
    const b = {}, { name, layout, shapes, box } = m.prepare;
    bodies.set(name, b);
    try { b.built = await build(layout, shapes, box); } catch (err) { postMessage({ ready: name, error: err.message }); return; }
    postMessage({ ready: name });
  } else if (m.attach) { const i = { name: m.name, canvas: m.canvas, lamp: m.lamp, state: m.state, dirty: true, lampDone: 0 }; wear(i, m.paint); items.set(m.attach, i); }
  else if (m.paint) { const i = items.get(m.paint); if (i) { wear(i, m.more); i.dirty = true; } }
  else if (m.draw) Object.assign(items.get(m.draw), { state: m.state, dirty: true });
  else if (m.detach) { const i = items.get(m.detach); if (i?.skins) wear(i, Object.fromEntries(Object.keys(i.skins).map(k => [k, null]))); items.delete(m.detach); }
  else if (m.test) (crash ??= renderer.getContext().getExtension('WEBGL_lose_context'))[m.test]();      // for trying out the plain knobs
  queue();
};
