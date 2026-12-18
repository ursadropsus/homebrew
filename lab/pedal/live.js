// The live versions of the pedal, drawn with three.js on one canvas over the whole wall.
//   B: everything is live.   C: the body is a picture (an <img> under the canvas); knobs, footswitch,
//   lamp and cables are live.
// A parallel camera sees every pedal the same wherever it sits, so the wall is one scene and every part
// (a screw, a knob cap) is drawn once for all pedals (instancing). Nothing is drawn unless something moved.
import * as THREE from 'three';
import { GLTFLoader } from '../../kit/three/loaders/GLTFLoader.js';

const FLIP = h => -h;                  // the layout's y goes down, 3D goes up

export async function createLive(canvas, L) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'default' });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.autoClear = false;
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';

  // ---------- shapes from Blender ----------
  const parts = {};
  const url = new URL('../../devices/bodies/delay/shapes.glb', import.meta.url).href;
  (await new GLTFLoader().loadAsync(url)).scene.traverse(o => { if (o.isMesh) (parts[o.userData.part] ??= []).push({ geo: o.geometry, mat: o.material.name }); });

  // ---------- the room that gets reflected: the same soft boxes as in make.py ----------
  const room = new THREE.Scene();
  room.background = new THREE.Color(0.75, 0.82, 1).multiplyScalar(0.42);
  const glow = (w, h, at, power, color) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at); m.lookAt(0, 0, 0); room.add(m);
  };
  glow(3.5, 3.5, [-4.5, 6, 8], 20, [1, 0.97, 0.92]);
  glow(0.8, 6, [7, -1, 5], 9, [0.8, 0.9, 1]);
  const pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();

  // ---------- materials ----------
  const std = (color, roughness, metalness = 0, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...more });
  const C = L.colors, coat = { clearcoat: 0.35, clearcoatRoughness: 0.12 };
  const mats = { paint: std(C.paint, 0.42, 0, coat), metal: std(C.metal, 0.2, 1), satin: std(C.metal, 0.38, 1), black: std('#0b0b0e', 0.3, 0, coat),
    mark: std('#ffffff', 0.5), markdark: std('#2a2833', 0.5), lamp: std('#5a2a12', 0.12, 0, { clearcoat: 1, emissive: C.lamp, emissiveIntensity: 0 }),
    blue: std(C.blue, 0.36, 0, coat), dark: std(C.dark, 0.36, 0, coat), white: std(C.white, 0.36, 0, coat) };
  const cableMat = std('#d8552c', 0.5);

  // ---------- one scene per version: B may change its view, C must match its pictures ----------
  const scenes = {};
  const cam = new THREE.OrthographicCamera(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1), hundred = new THREE.Vector3(100, 100, 100), at = new THREE.Vector3();
  let W = 1, H = 1, spots = { b: [], c: [] };

  function build(kind) {
    const scene = new THREE.Scene(), list = spots[kind], n = list.length, all = kind === 'b';
    scene.environment = env; scene.environmentIntensity = 0.85;
    const s = { scene, n, set: [], view: { ...L.view } };
    scenes[kind] = s;
    if (!n) return;
    const sun = new THREE.DirectionalLight('#fff7ea', 1.75);
    sun.position.set(W / 2 - 450, -H / 2 + 600, 800); sun.target.position.set(W / 2, -H / 2, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 9; sun.shadow.normalBias = 1;
    const half = Math.hypot(W, H) / 2 + 80;
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 2600 });
    scene.add(sun, sun.target);
    // one part, at one place on every pedal. turn/lift: what can move
    const add = (name, x, y, z = 0, turn = 0) => {
      const meshes = parts[name].map(({ geo, mat }) => {
        const mesh = new THREE.InstancedMesh(geo, mats[mat], n);
        mesh.castShadow = all; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);   // C's shadows are in its picture
        return mesh;
      });
      const place = (angle, lift) => {
        q.setFromAxisAngle(Z, angle);
        list.forEach((p, i) => { m4.compose(at.set(p.x + x, FLIP(p.y + y), lift), q, hundred); for (const m of meshes) m.setMatrixAt(i, m4); });
        for (const m of meshes) m.instanceMatrix.needsUpdate = true;
      };
      place(turn, z);
      return place;
    };
    const [w, h] = L.size, scr = L.screen, sw = L.switch;
    if (all) {
      add('body', w / 2, h / 2);
      add('screen', scr.x + scr.w / 2, scr.y + scr.h / 2);
      for (const j of L.jacks) add('jack', j.x, j.y);
      L.screws.forEach(([x, y], i) => add('screw', x, y, 0, [0.4, 1.9, 2.6, 0.9][i]));
      add('lampring', L.lamp.x, L.lamp.y);
      add('switchnut', sw.x, sw.y);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, H * 2), new THREE.ShadowMaterial({ opacity: 0.36 }));
      wall.position.set(W / 2, -H / 2, -L.depth); wall.receiveShadow = true; scene.add(wall);
    } else {                                    // catches the live cable's shadow on the picture
      const front = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.35 }));
      list.forEach(p => { const f = front.clone(); f.scale.set(w - 6, h - 6, 1); f.position.set(p.x + w / 2, FLIP(p.y + h / 2), 0); f.receiveShadow = true; scene.add(f); });
    }
    const knobs = {};
    for (const k of L.knobs) knobs[k.id] = add(`knob_${k.kind}_${k.color}`, k.x, k.y);
    const button = add('button', sw.x, sw.y, sw.up);
    add('lamp', L.lamp.x, L.lamp.y);
    // the lamp's light on the panel: added on top of whatever is there, also of a picture
    const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(150, 150), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(C.lamp) }, on: { value: 0 } },
      vertexShader: 'varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 v; uniform vec3 c; uniform float on; void main() { float d = length(v), a = on * .55 * pow(max(0., 1. - d), 2.6); gl_FragColor = vec4(c * a, 0.); }',
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, premultipliedAlpha: true }), n);
    list.forEach((p, i) => halo.setMatrixAt(i, m4.compose(at.set(p.x + L.lamp.x, FLIP(p.y + L.lamp.y), 0.6), q.identity(), one)));
    halo.frustumCulled = false; scene.add(halo);
    // a cable from OUT, up and over the top edge
    const out = L.jacks.find(j => j.id === 'out'), V = (x, y, z) => new THREE.Vector3(x, y, z);
    const path = new THREE.CatmullRomCurve3([V(0, 0, 6), V(0, 0, 34), V(5, 10, 50), V(16, 40, 40), V(22, 72, 6)]);
    for (const [geo, mat] of [[new THREE.TubeGeometry(path, 40, 3.4, 12), cableMat], [new THREE.CylinderGeometry(7, 7.6, 26, 32).rotateX(Math.PI / 2).translate(0, 0, 20), mats.black]]) {
      const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
      list.forEach((p, i) => mesh.setMatrixAt(i, m4.compose(at.set(p.x + out.x, FLIP(p.y + out.y), 0), q.identity(), one)));
      scene.add(mesh);
    }
    s.knob = (id, norm) => knobs[id](-(L.sweep[0] + L.sweep[1] * norm) * Math.PI / 180, 0);
    s.press = down => button(0, down ? sw.down : sw.up);
    s.light = v => { halo.material.uniforms.on.value = v; };
    s.sun = sun;
  }
  // The shifted view. The camera really stands at an angle, so highlights are right; its picture is then
  // straightened: a point lands at its own x and y, moved by its height. No perspective: position is no matter.
  function aim({ side, top }) {
    const v = new THREE.Vector3(side, top, 1).normalize();
    cam.position.set(W / 2, -H / 2, 0).addScaledVector(v, 1500);
    cam.up.set(0, 1, 0); cam.lookAt(W / 2, -H / 2, 0); cam.updateMatrixWorld(true);
    const want = new THREE.Matrix4().set(2 / W, 0, -side * 2 / W, -1,  0, 2 / H, -top * 2 / H, 1,  0, 0, 0, 0,  0, 0, 0, 1);
    want.multiply(cam.matrixWorld);             // from camera space to the screen: x and y
    const e = want.elements, near = 1, far = 3000;
    cam.projectionMatrix.set(e[0], e[4], 0, e[12],  e[1], e[5], 0, e[13],  0, 0, -2 / (far - near), -(far + near) / (far - near),  0, 0, 0, 1);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  let dirty = true;
  const state = { knobs: {}, pressed: false, lamp: 0 };
  function refresh() {
    for (const s of Object.values(scenes)) if (s.n) { for (const [id, v] of Object.entries(state.knobs)) s.knob(id, v); s.press(state.pressed); s.light(state.lamp); }
    dirty = true;
  }
  const api = {
    gpu, calls: 0, triangles: 0,
    // the wall: its size in layout units, pixels per unit, and where the pedals are
    layout(w, h, px, where) {
      [W, H] = [w, h]; spots = where;
      renderer.setPixelRatio(1); renderer.setSize(Math.round(w * px), Math.round(h * px), false);
      for (const s of Object.values(scenes)) s.scene.traverse(o => { o.isInstancedMesh && o.dispose(); if (o.isDirectionalLight) o.shadow.dispose(); });
      build('b'); build('c'); refresh();
      for (const s of Object.values(scenes)) renderer.compile(s.scene, cam);
    },
    knob(id, norm) { if (state.knobs[id] === norm) return; state.knobs[id] = norm; for (const s of Object.values(scenes)) s.knob?.(id, norm); dirty = true; },
    press(down) { state.pressed = down; for (const s of Object.values(scenes)) s.press?.(down); dirty = true; },
    lamp(v) { if (Math.abs(v - state.lamp) < 0.004) return; state.lamp = v; mats.lamp.emissiveIntensity = v * 1.6; for (const s of Object.values(scenes)) s.light?.(v); dirty = true; },
    view(side, top) { Object.assign(scenes.b.view, { side, top }); dirty = true; },
    draw() {
      if (!dirty) return false;
      dirty = false;
      renderer.clear(); api.calls = api.triangles = 0;
      for (const s of [scenes.b, scenes.c]) if (s?.n) { aim(s.view); renderer.render(s.scene, cam); api.calls += renderer.info.render.calls; api.triangles += renderer.info.render.triangles; }
      return true;
    },
    renderer,
  };
  return api;
}
