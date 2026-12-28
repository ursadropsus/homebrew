// The toys of THE WEE PIPER: everybody is put together from a few plain shapes, all in one material (`felt`): wool with a soft edge, tin that shines, and the tartan the tune is weaving. Prototype, no Blender yet.
// kind of a surface: 0 wool, 1 tin, 2 tartan, 3 wool in the wearer's own colour (hair, tint), 4 smooth (eyes, skin), 5 fire
import * as THREE from '../../kit/three/three.module.js';
export const NOISE = `float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;

// the shadows of clouds going over the land, for everything that stands on it; and snow, on whatever faces up
export const CLOUDS = `uniform float cloudy, snow, time; float shade(vec2 p) { float n = noise(p * .075 + vec2(time * .11, time * .03)) * .7 + noise(p * .19 + vec2(time * .16, 4.)) * .3; return 1. - cloudy * smoothstep(.42, .62, n); }`;
export function felt(L, more = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...more });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tartan: L.tartan, skyUp: L.up, skyLow: L.low, sunny: L.sunny, cloudy: L.cloudy, snow: L.snow, time: L.time });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; attribute vec3 tint; varying float vKind; varying vec3 vTint, vAt, vN; varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind; vTint = tint; vAt = position; vN = normal; { vec4 w = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n vW = (modelMatrix * w).xz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tartan; uniform vec3 skyUp, skyLow, sunny; varying float vKind; varying vec3 vTint, vAt, vN; varying vec2 vW;\n${NOISE}\n${CLOUDS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool tin = vKind > .5 && vKind < 1.5, plaid = vKind > 1.5 && vKind < 2.5, own = vKind > 2.5 && vKind < 3.5, smoothy = vKind > 3.5 && vKind < 4.5, fiery = vKind > 4.5; vec2 flat2 = abs(vN.y) > .8 ? vAt.xz : abs(vN.x) > abs(vN.z) ? vAt.zy : vAt.xy;
        if (plaid) diffuseColor.rgb = texture2D(tartan, flat2 * 1.25 + .5).rgb; if (own) diffuseColor.rgb *= vTint;
        if (!tin && !smoothy) diffuseColor.rgb *= .74 + .4 * noise(flat2 * 34.) + .16 * noise(flat2 * 90.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float up = inverseTransformDirection(normal, viewMatrix).y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .86, .95), snow * smoothstep(.3, .62, up + .25 * noise(vAt.xz * 9.) - .1) * (smoothy ? .25 : .85)); diffuseColor.rgb *= .35 + .65 * shade(vW); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tin ? .34 : smoothy ? .5 : 1.;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = tin ? .55 : 0.;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 eye = normalize(vViewPosition); float edge = 1. - max(0., dot(normal, eye)); vec3 back = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
          if (fiery) totalEmissiveRadiance += diffuseColor.rgb * (2.2 + .9 * sin(time * 9. + vW.x * 3.) * sin(time * 5.3 + vW.x)); else if (tin) { float h = smoothstep(-.25, .5, back.y); totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(.05, .06, .05), mix(skyLow, skyUp, smoothstep(.1, .9, back.y)) * 1.15, h) * (.55 + .8 * edge * edge); }
          else totalEmissiveRadiance += diffuseColor.rgb * (mix(skyLow, sunny, .5) * pow(edge, 2.4) * .85 + (plaid ? .3 * sunny : vec3(0.))); }`);
  };
  return m;
}

// shapes → one geometry. A part: [shape, colour, kind, x, y, z, { r: [rx, ry, rz], s: scale or [sx, sy, sz] }]
export function toy(parts) {
  const P = [], N = [], C = [], K = [], T = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const [shape, colour, kind, x, y, z, { r = [0, 0, 0], s = 1 } = {}] of parts) {
    const g = (shape.index ? shape.toNonIndexed() : shape.clone()), [sx, sy, sz] = Array.isArray(s) ? s : [s, s, s]; m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(...r)), new THREE.Vector3(sx, sy, sz)); g.applyMatrix4(m); c.set(colour);
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) { C.push(c.r, c.g, c.b); K.push(kind); T.push(1, 1, 1); } g.dispose();
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['kind', K, 1], ['tint', T, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g;
}
const ball = (d = 10) => new THREE.SphereGeometry(1, d, Math.round(d * .75)), tube = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), ring = (r, t, arc = Math.PI * 2, n = 14) => new THREE.TorusGeometry(r, t, 6, n, arc), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), H = Math.PI / 2;
const SKIN = '#e2a07c', STEEL = '#aeb9c4', DARK = '#3b444e', RED = '#a32a24', BRASS = '#d9a441', LEATHER = '#5a3a24', CREAM = '#efe6d2';

// everybody looks along +x; feet at 0. Arms and legs are on their own, with the joint at 0
export const clansman = () => toy([
  [ball(12), '#6d7b52', 0, 0, .78, 0, { s: [.34, .36, .37] }], [tube(.3, .47, .4, 14), '#ffffff', 2, 0, .46, 0], [tube(.33, .33, .07, 14), LEATHER, 4, 0, .64, 0], [ball(8), CREAM, 0, .36, .47, 0, { s: [.08, .13, .12] }], [box(.1, .75, .16), '#ffffff', 2, .02, .84, .1, { r: [-.75, 0, .1] }],
  [ball(12), SKIN, 4, .03, 1.2, 0, { s: [.27, .26, .27] }], [ball(8), '#ffffff', 3, .13, 1.04, 0, { s: [.25, .29, .27] }], [cone(.2, .36), '#ffffff', 3, .2, .83, 0, { r: [Math.PI, 0, .25] }], [ball(8), '#ffffff', 3, -.1, 1.17, 0, { s: [.25, .28, .31] }], [ball(8), '#d98463', 4, .31, 1.2, 0, { s: .075 }], [box(.05, .05, .13), '#ffffff', 3, .25, 1.32, .1], [box(.05, .05, .13), '#ffffff', 3, .25, 1.32, -.1],
  [ball(6), '#17130f', 4, .275, 1.255, .1, { s: .036 }], [ball(6), '#17130f', 4, .275, 1.255, -.1, { s: .036 }], [ball(10), '#2c4a73', 0, -.02, 1.42, 0, { s: [.32, .1, .33], r: [0, 0, .12] }], [ball(6), RED, 0, -.02, 1.53, 0, { s: .08 }],
]);
export const foot = () => toy([[tube(.075, .09, .3, 8), CREAM, 0, 0, -.15, 0], [ball(8), LEATHER, 0, .05, -.29, 0, { s: [.15, .08, .09] }]]);
export const sword = () => toy([[tube(.085, .08, .34, 8), '#6d7b52', 0, .15, 0, 0, { r: [0, 0, H] }], [ball(7), SKIN, 4, .35, 0, 0, { s: .09 }], [box(.05, .06, .26), BRASS, 1, .36, .1, 0], [box(.035, .95, .1), '#dfe8ee', 1, .37, .6, 0], [cone(.05, .14, 4), '#dfe8ee', 1, .37, 1.14, 0]]);
export const targe = () => toy([[tube(.085, .08, .3, 8), '#6d7b52', 0, .13, 0, 0, { r: [0, 0, H] }], [tube(.29, .29, .07, 16), '#7b4a28', 0, .32, 0, 0, { r: [0, 0, H] }], [ball(8), BRASS, 1, .37, 0, 0, { s: [.05, .09, .09] }], [ring(.22, .022), BRASS, 1, .355, 0, 0, { r: [0, H, 0] }]]);
export const tinman = () => toy([
  [tube(.3, .36, .62, 12), STEEL, 1, 0, .68, 0], [tube(.375, .375, .07, 12), RED, 1, 0, .42, 0], [tube(.33, .33, .05, 12), BRASS, 1, 0, .93, 0], [ball(8), STEEL, 1, 0, .9, .33, { s: .13 }], [ball(8), STEEL, 1, 0, .9, -.33, { s: .13 }], [box(.03, .3, .3), RED, 1, .325, .7, 0], [tube(.075, .075, .035, 10), BRASS, 1, .335, .74, 0, { r: [0, 0, H] }], [box(.035, .14, .045), BRASS, 1, .335, .65, 0],      // a keyhole
 
  [ring(.07, .02), DARK, 1, 0, 1.02, 0, { r: [H, 0, 0] }], [ring(.07, .02), DARK, 1, 0, 1.08, 0, { r: [H, .2, 0] }], [ring(.07, .02), DARK, 1, 0, 1.14, 0, { r: [H, -.2, 0] }],      // the spring its head sits on
  [tube(.03, .03, .2, 6), BRASS, 1, -.42, .7, 0, { r: [0, 0, H] }], [ring(.1, .032), BRASS, 1, -.55, .7, .1, { r: [0, H, 0] }], [ring(.1, .032), BRASS, 1, -.55, .7, -.1, { r: [0, H, 0] }],      // and the key it is wound up with
]);
export const tinhead = () => toy([[tube(.2, .24, .34, 12), STEEL, 1, 0, .17, 0], [cone(.21, .16, 12), STEEL, 1, 0, .42, 0], [box(.05, .05, .3), '#101418', 4, .2, .21, 0], [box(.05, .2, .035), BRASS, 1, .215, .13, 0], [ball(6), '#ffd98a', 4, .215, .212, .075, { s: .026 }], [ball(6), '#ffd98a', 4, .215, .212, -.075, { s: .026 }], [ball(8), RED, 0, -.04, .58, 0, { s: [.16, .15, .06], r: [0, 0, .5] }]]);
export const spear = () => toy([[tube(.05, .05, .3, 6), DARK, 1, .15, 0, 0, { r: [0, 0, H] }], [tube(.022, .022, 1.7, 6), '#8a6a42', 0, .32, .3, 0], [cone(.06, .22, 4), '#e8eef2', 1, .32, 1.24, 0]]);
export const tinfoot = () => toy([[tube(.06, .06, .3, 6), DARK, 1, 0, -.15, 0], [box(.22, .08, .15), STEEL, 1, .04, -.3, 0]]);
const legs = (c, h, l, w) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [tube(.09, .07, h, 6), c, 0, a * l, h / 2, b * w, { r: [0, 0, a * .35] }]);
export const cow = () => { const G = '#c4662a', D = '#8f4318', fringe = []; for (let i = 0; i < 9; i++) fringe.push([cone(.08, .5, 5), i % 2 ? G : D, 0, .98 + (i % 3) * .05, 1.06, -.2 + i * .05, { r: [Math.PI, 0, .2] }]); for (let i = 0; i < 16; i++) fringe.push([cone(.12, .5, 5), i % 3 ? G : D, 0, -.65 + (i % 8) * .18, .55, i < 8 ? .4 : -.4, { r: [Math.PI + (i < 8 ? -.15 : .15), 0, 0] }]); return toy([[ball(12), G, 0, 0, .9, 0, { s: [.86, .46, .46] }], [ball(10), D, 0, -.1, 1.08, 0, { s: [.7, .36, .38] }], [ball(10), G, 0, .95, 1.1, 0, { s: [.34, .32, .3] }], [ball(8), '#e9b7a0', 4, 1.24, .97, 0, { s: [.13, .13, .18] }], ...legs(D, .55, .5, .26), ...fringe,
  [ring(.42, .05, 1.5, 10), CREAM, 4, .9, 1.38, .42, { r: [H * .9, 0, 0], s: [1, 1, 1] }], [ring(.42, .05, 1.5, 10), CREAM, 4, .9, 1.38, -.42, { r: [-H * .9, 0, 0] }], [tube(.02, .03, .6, 5), D, 0, -.88, .8, 0, { r: [0, 0, -.3] }]]); };
export const pony = () => toy([[ball(12), '#7a6a58', 0, 0, .92, 0, { s: [.72, .36, .32] }], [ball(8), '#7a6a58', 0, .68, 1.3, 0, { s: [.2, .42, .17], r: [0, 0, -.6] }], [ball(8), '#8c7b67', 0, .98, 1.5, 0, { s: [.3, .16, .14], r: [0, 0, -.35] }], [box(.5, .34, .08), CREAM, 0, .52, 1.5, 0, { r: [0, 0, -.9] }], [cone(.13, .7, 6), CREAM, 0, -.82, .82, 0, { r: [0, 0, -.5] }], ...legs('#5f5244', .66, .48, .17),
  [ball(10), '#6d7b52', 0, -.05, 1.56, 0, { s: [.26, .3, .28] }], [tube(.26, .38, .26, 12), '#ffffff', 2, -.05, 1.3, 0], [ball(10), SKIN, 4, 0, 1.92, 0, { s: .22 }], [ball(8), '#ffffff', 3, .06, 1.78, 0, { s: [.22, .24, .23] }], [ball(8), '#2c4a73', 0, -.03, 2.1, 0, { s: [.27, .09, .27] }], [ball(6), RED, 0, -.03, 2.19, 0, { s: .07 }], [box(.04, .95, .09), '#dfe8ee', 1, .42, 2.0, .3, { r: [0, 0, -.7] }]]);
export const ewe = () => { const w = []; for (let i = 0; i < 13; i++) w.push([ball(7), i % 2 ? '#f4efe2' : '#e4dcc8', 0, Math.cos(i * 2.4) * .28, .5 + Math.sin(i * 1.7) * .13, Math.sin(i * 2.4) * .16, { s: .2 }]); return toy([...w, [ball(8), '#2b2622', 0, .47, .62, 0, { s: [.17, .13, .11], r: [0, 0, -.3] }], [ball(5), '#f4efe2', 4, .53, .68, .08, { s: .03 }], [ball(5), '#f4efe2', 4, .53, .68, -.08, { s: .03 }], ...[[.2, .1], [.2, -.1], [-.2, .1], [-.2, -.1]].map(([x, z]) => [tube(.035, .03, .34, 5), '#2b2622', 0, x, .17, z])]); };
export const scraps = () => [tinhead(), toy([[tube(.2, .2, .04, 10), RED, 1, 0, 0, 0], [ball(6), BRASS, 1, 0, .03, 0, { s: .06 }]]), toy([[ring(.12, .045), BRASS, 1, 0, 0, 0], [box(.34, .05, .05), BRASS, 1, 0, 0, 0], [box(.05, .34, .05), BRASS, 1, 0, 0, 0]]), toy([[box(.24, .09, .15), STEEL, 1, 0, 0, 0], [tube(.06, .06, .16, 6), DARK, 1, -.05, .1, 0]]), toy([[ball(6), '#4a3524', 0, 0, 0, 0, { s: [.15, .09, .12] }], [cone(.07, .16, 5), '#6f8a3c', 0, 0, .11, 0]])];
export const block = () => toy([[box(.98, .98, .98), '#97a3b0', 1, 0, 0, 0], [box(1.02, .1, 1.02), '#6e7a88', 1, 0, .44, 0], ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].flatMap(([a, b]) => [[ball(5), BRASS, 1, a * .38, b * .3 - .04, .5, { s: .05 }], [ball(5), BRASS, 1, -.5, b * .3 - .04, a * .38, { s: .05 }]])]);
export const boulder = () => toy([[new THREE.IcosahedronGeometry(.42, 1), '#5a4a42', 0, 0, 0, 0], [new THREE.IcosahedronGeometry(.3, 0), '#7d5a45', 0, .16, .12, 0]]);
export const arrow = () => toy([[tube(.018, .018, .8, 5), '#c9a66b', 0, .4, 0, 0, { r: [0, 0, H] }], [box(.2, .1, .015), CREAM, 0, .74, 0, 0], [box(.2, .015, .1), CREAM, 0, .74, 0, 0]]);
export const mug = () => toy([[tube(.1, .09, .2, 9), '#b9854f', 0, 0, 0, 0], [tube(.09, .09, .05, 9), '#fff6dd', 0, 0, .11, 0], [ring(.06, .018), BRASS, 1, .12, 0, 0]]);

// ---------- what stands about in the four places ----------
export const pine = () => toy([[tube(.1, .16, 1, 7), '#4a3324', 0, 0, .5, 0], ...[[1.05, 1.5, 1.35], [.85, 1.35, 2.15], [.62, 1.2, 2.9], [.36, .95, 3.6]].map(([a, h, y], i) => [cone(a, h, 9), i % 2 ? '#2f5a3c' : '#264c36', 0, 0, y, 0, { r: [0, i, .04 * (i % 2 ? 1 : -1)] }])]);
export const stander = () => toy([[new THREE.IcosahedronGeometry(1, 1), '#7d8088', 0, 0, .95, 0, { s: [.46, 1.35, .3], r: [.05, .3, .08] }], [new THREE.IcosahedronGeometry(1, 0), '#66705a', 0, .1, .1, .1, { s: [.7, .3, .55] }]]);
export const birch = () => toy([[tube(.05, .1, 3, 7), '#d9d6c8', 0, 0, 1.5, 0, { r: [0, 0, .07] }], ...[[.5, 1.9, .1], [-.6, 2.3, 0], [.2, 2.9, .3], [-.2, 2.8, -.4], [.1, 3.4, 0]].map(([x, y, z], i) => [ball(8), i % 2 ? '#8c8a3e' : '#a8923f', 0, x, y, z, { s: [.62, .42, .55] }])]);
export const keep = () => toy([[tube(1.5, 1.8, 6.4, 12), '#4b4650', 0, 0, 3.2, 0], [tube(1.8, 1.55, .6, 12), '#5c5560', 0, 0, 6.5, 0], ...Array.from({ length: 8 }, (_, i) => [box(.5, .6, .4), '#5c5560', 0, Math.cos(i * .785) * 1.55, 7.05, Math.sin(i * .785) * 1.55, { r: [0, -i * .785 + H, 0] }]), ...[[0, 2.2], [.7, 3.9], [-.6, 4.8], [.1, 5.5]].map(([a, y]) => [box(.34, .62, .2), '#ffb04a', 5, Math.sin(a) * 1.62, y, Math.cos(a) * 1.6, { r: [0, a, 0] }]), [box(5, 2.8, .8), '#443f48', 0, 3.6, 1.4, -.2], [box(.7, 1.1, .2), '#ffa23a', 5, 4.1, .8, .22]]);
export const hut = () => toy([[box(1.9, 1.1, 1.5), '#8d8068', 0, 0, .55, 0], [cone(1.65, 1.2, 4), '#5d4526', 0, 0, 1.65, 0, { r: [0, H / 2, 0], s: [1, 1, .85] }], [box(.4, .75, .1), '#ffa845', 5, .2, .4, .76], [box(.3, .3, .1), '#ffa845', 5, -.5, .65, .76]]);
export const brazier = () => toy([[tube(.03, .03, 1.1, 5), DARK, 1, .15, .5, .08, { r: [.15, 0, -.25] }], [tube(.03, .03, 1.1, 5), DARK, 1, -.15, .5, .08, { r: [.15, 0, .25] }], [tube(.03, .03, 1.1, 5), DARK, 1, 0, .5, -.15, { r: [-.25, 0, 0] }], [tube(.32, .2, .3, 9), DARK, 1, 0, 1.1, 0], [ball(8), '#ffb347', 5, 0, 1.24, 0, { s: [.25, .13, .25] }]]);
export const banner = () => toy([[tube(.03, .035, 3.6, 6), '#6b4a2c', 0, 0, 1.8, 0], [box(.95, 1.2, .03), '#ffffff', 2, .5, 2.9, 0], [ball(6), BRASS, 1, 0, 3.65, 0, { s: .07 }]]);
export const reed = () => toy(Array.from({ length: 9 }, (_, i) => [cone(.03, 1 + (i % 4) * .25, 4), i % 2 ? '#7d7a3c' : '#5e6a35', 0, Math.cos(i * 2.4) * .35, .5, Math.sin(i * 2.4) * .3, { r: [Math.sin(i) * .15, 0, Math.cos(i * 3) * .15] }]));
export const snowball = () => toy([[new THREE.IcosahedronGeometry(1, 2), '#eaf1fa', 0, 0, 0, 0], [cone(.1, .5, 5), '#2f5a3c', 0, .5, .8, 0, { r: [0, 0, -.6] }], [ball(6), LEATHER, 0, -.6, .6, .5, { s: .2 }]]);
// she of the loch: links of a neck, and a head that has found the music
export const link = () => toy([[ball(12), '#5fb894', 0, 0, 0, 0], [ball(8), '#b9d2a0', 0, .4, -.1, 0, { s: [.72, .75, .7] }], [cone(.2, .5, 5), '#e07a5a', 0, -.95, .2, 0, { r: [0, 0, 1.1] }]]);
export const beast = () => toy([[ball(16), '#5fb894', 0, 0, 0, 0, { s: [.72, .52, .56] }], [ball(14), '#7accaa', 0, .55, -.1, 0, { s: [.56, .34, .46] }], [ball(8), '#b9d2a0', 0, .5, -.3, 0, { s: [.5, .16, .38] }], ...[.33, -.33].flatMap(z => [[ball(10), '#f6f1de', 4, .2, .42, z, { s: .2 }], [ball(8), '#16120f', 4, .34, .46, z * 1.06, { s: .1 }], [ball(5), '#ffffff', 4, .42, .51, z * 1.1, { s: .03 }], [ball(6), '#1c3a33', 4, 1.02, .04, z * .45, { s: .04 }], [cone(.09, .3, 6), '#e07a5a', 0, -.15, .62, z * .7, { r: [0, 0, .4] }], [ball(8), '#e8967a', 4, .45, .06, z * 1.25, { s: .1 }]]), [ball(10), '#2c4a73', 0, -.05, .56, 0, { s: [.34, .1, .34], r: [0, 0, .15] }], [ball(6), RED, 0, -.07, .68, 0, { s: .09 }]]);

// ---------- the wee piper himself, and his sister ----------
// a group of parts that move by themselves: { all, body, head, eyes, lids, cheeks, bag, legs, drones }. girl: the one who joins in when there are two of them
export function piper(mat, hair, girl) {
  const all = new THREE.Group(), add = (g, x = 0, y = 0, z = 0, to = all) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; }, body = new THREE.Group(), head = new THREE.Group(); all.add(body); head.position.set(.04, .74, 0); body.add(head);
  add(toy([[ball(16), girl ? '#a8473c' : '#2f5d46', 0, 0, .52, 0, { s: [.26, .28, .28] }], [tube(.21, .39, .3, 20), '#fff', 2, 0, .3, 0], [tube(.25, .25, .06, 16), LEATHER, 4, 0, .43, 0], [box(.07, .07, .02), BRASS, 1, .25, .43, 0, { r: [0, H, 0] }], [ball(10), '#f7efdc', 0, .31, .29, 0, { s: [.06, .1, .09] }], [ball(6), LEATHER, 0, .36, .25, 0, { s: .03 }], [ball(6), LEATHER, 0, .355, .25, .05, { s: .025 }], [ball(6), LEATHER, 0, .355, .25, -.05, { s: .025 }]]), 0, 0, 0, body);
  // the head: far too large, most of it hair
  const curls = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -.12 + .36 * (i / 26), r = .34 * Math.sqrt(1 - (y * 1.3) ** 2), x = Math.cos(a) * r; if (x < .12) curls.push([ball(7), i % 3 ? hair[0] : hair[1], 0, x - .05, .2 + y, Math.sin(a) * r, { s: .125 }]); } if (girl) for (const z of [-.36, .36]) for (let k = 0; k < 4; k++) curls.push([ball(7), hair[k % 2], 0, -.02, .12 - k * .12, z + Math.sign(z) * k * .02, { s: .105 - k * .012 }]);
  for (let k = 0; k < 7; k++) curls.push([ball(7), hair[k % 2], 0, .24, .37 - Math.abs(k - 3) * .02, -.24 + k * .08, { s: .085 }]);
  add(toy([[ball(20), SKIN, 4, 0, .2, 0, { s: [.32, .31, .34] }], ...curls, [ball(8), '#dd7f62', 4, .335, .19, 0, { s: .05 }], ...[.17, -.17].flatMap(z => [[ball(5), '#c9764f', 4, .285, .17, z * .8, { s: .013 }], [ball(5), '#c9764f', 4, .27, .2, z * 1.1, { s: .012 }], [ball(5), '#c9764f', 4, .3, .145, z * .6, { s: .011 }]]),
    [ball(16), girl ? '#7a3f8a' : '#27406f', 0, -.04, .48, .02, { s: [.36, .11, .38], r: [.12, 0, .1] }], [tube(.3, .3, .06, 16), '#fff', 2, -.01, .42, .01, { r: [.12, 0, .1] }], [ball(10), '#d8392d', 0, -.05, .62, .03, { s: .105 }]]), 0, 0, 0, head);
  const lids = add(toy([.13, -.13].map(z => [ring(.055, .014, Math.PI, 8), '#2a1a12', 4, .3, .235, z, { r: [0, H, 0] }])), 0, 0, 0, head), eyes = add(toy([.13, -.13].flatMap(z => [[ball(10), '#1a120d', 4, .288, .245, z, { s: [.035, .06, .05] }], [ball(6), '#ffffff', 4, .318, .268, z + .015, { s: .014 }]])), 0, 0, 0, head), brows = add(toy([.13, -.13].map(z => [box(.03, .025, .1), hair[1], 0, .315, 0, z])), 0, .33, 0, head);
  const cheeks = [.17, -.17].map(z => add(toy([[ball(12), '#e88f74', 4, 0, 0, 0, { s: [.09, .095, .1] }]]), .245, .115, z, head)); [lids, eyes, brows].forEach(m => (m.castShadow = false));
  // the bag under his arm, three drones over his shoulder, and the chanter
  const bag = add(toy([[ball(16), '#fff', 2, 0, 0, 0, { s: [.25, .19, .17] }]]), .06, .5, .3, body), drones = new THREE.Group(); drones.position.set(-.02, .6, .28); body.add(drones);
  [[-.1, .85, -.34], [0, .62, -.16], [.1, .62, .02]].forEach(([x, l, r], i) => add(toy([[tube(.026, .034, l, 8), '#2a1c16', 4, x - Math.sin(-r) * l * .5 - .05, l * .5, 0, { r: [.25, 0, -r] }], [tube(.045, .045, .06, 8), CREAM, 4, x - Math.sin(-r) * l * .55 - .05, l * .55, .02, { r: [.25, 0, -r] }], [tube(.055, .035, .1, 8), CREAM, 4, x - Math.sin(-r) * l - .05, l, .12 * l, { r: [.25, 0, -r] }]]), 0, 0, 0, drones));
  const cords = add(toy([[ring(.16, .014, Math.PI), '#d8a02c', 0, -.08, .42, .1, { r: [0, 0, Math.PI] }], [ball(6), '#d8a02c', 0, -.08, .23, .1, { s: .035 }]]), 0, 0, 0, drones);
  const pipe = add(toy([[tube(.03, .02, .42, 8), '#2a1c16', 4, 0, -.2, 0], [tube(.045, .05, .06, 8), CREAM, 4, 0, -.42, 0], [tube(.012, .012, .3, 6), '#2a1c16', 4, .02, .12, 0, { r: [0, 0, -.35] }], [ball(8), SKIN, 4, .02, -.14, .05, { s: .062 }], [ball(8), SKIN, 4, .02, -.28, -.05, { s: .062 }]]), .4, .66, .04, body); pipe.rotation.z = .5;
  add(toy([[tube(.07, .06, .34, 8), girl ? '#a8473c' : '#2f5d46', 0, .2, .52, .2, { r: [.3, 0, 1.3] }], [tube(.07, .06, .34, 8), girl ? '#a8473c' : '#2f5d46', 0, .22, .48, -.2, { r: [-.3, 0, 1.2] }]]), 0, 0, 0, body);
  const legs = [.11, -.11].map(z => add(toy([[tube(.06, .065, .2, 8), SKIN, 4, 0, -.05, 0], [tube(.075, .07, .14, 8), '#f3ead6', 0, 0, -.14, 0], [tube(.082, .082, .035, 8), '#d8392d', 0, 0, -.08, 0], [ball(10), '#33241c', 0, .04, -.22, 0, { s: [.12, .06, .075] }]]), 0, .27, z));
  return { all, body, head, lids, eyes, brows, cheeks, bag, drones, cords, pipe, legs };
}

// ---------- his dog, who sings along; and a thumb out of heaven, in a mitten ----------
export function pup(mat) {
  const all = new THREE.Group(), add = (g, x = 0, y = 0, z = 0, to = all) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; }, W1 = '#fbf6ea', W2 = '#e9e0cd', body = new THREE.Group(), head = new THREE.Group(), jaw = new THREE.Group(); all.add(body); body.position.y = .2; head.position.set(.2, .17, 0); body.add(head); jaw.position.set(.13, -.02, 0); head.add(jaw);
  const fur = []; for (let i = 0; i < 16; i++) fur.push([ball(7), i % 2 ? W1 : W2, 0, -.2 + (i % 8) * .055, .02 + .05 * Math.sin(i * 2.1), (i < 8 ? 1 : -1) * .09, { s: [.075, .1, .06] }]);
  add(toy([[ball(12), W1, 0, 0, .04, 0, { s: [.25, .14, .13] }], ...fur, [tube(.115, .12, .05, 12), '#ffffff', 2, .17, .1, 0, { r: [0, 0, -.9] }]]), 0, 0, 0, body);
  add(toy([[ball(12), W1, 0, .02, .05, 0, { s: [.145, .13, .135] }], ...[0, 1, 2, 3, 4, 5].map(i => [ball(6), i % 2 ? W1 : W2, 0, .03, .04 + .1 * Math.sin(i * 1.05), .1 * Math.cos(i * 1.05), { s: .06 }]), [ball(8), W2, 0, .15, .02, 0, { s: [.09, .05, .065] }], [ball(7), '#17110d', 4, .235, .045, 0, { s: .03 }], ...[.055, -.055].flatMap(z => [[ball(6), '#17110d', 4, .14, .1, z, { s: .021 }], [cone(.045, .12, 5), W1, 0, -.02, .2, z * 1.4, { r: [z * 3, 0, .1] }]])]), 0, 0, 0, head);
  add(toy([[ball(7), W1, 0, .035, -.02, 0, { s: [.07, .03, .05] }], [ball(6), '#d9606a', 4, .06, 0, 0, { s: [.045, .012, .03] }]]), 0, 0, 0, jaw); const tail = add(toy([[cone(.04, .2, 6), W1, 0, 0, .09, 0]]), -.22, .1, 0, body), legs = [[.13, .07], [.13, -.07], [-.14, .07], [-.14, -.07]].map(([x, z]) => add(toy([[tube(.04, .035, .18, 7), W1, 0, 0, -.07, 0], [ball(6), W2, 0, .015, -.15, 0, { s: [.05, .03, .04] }]]), x, .18, z));
  return { all, body, head, jaw, tail, legs };
}
export const thumb = () => toy([[new THREE.CapsuleGeometry(1.15, 2.6, 8, 20), SKIN, 4, 0, 2.45, 0], [ball(16), '#f3c3a8', 4, 0, 1.35, -.86, { s: [.72, .98, .35] }], [ring(1.16, .05), '#c98a68', 4, 0, 2.75, 0, { r: [H, 0, 0] }], [tube(1.75, 1.5, 3, 20), '#ffffff', 2, 0, 5.1, 0], [ring(1.5, .2), '#a32a24', 0, 0, 3.65, 0, { r: [H, 0, 0] }], [ring(1.5, .2), '#c8362c', 0, 0, 3.95, 0, { r: [H, 0, 0] }], [tube(2.1, 1.75, 7, 20), '#ffffff', 2, 0, 10, 0]]);
