// PARIS: a boulevard in the blue hour, just after the rain, painted. The place is a painting that is painted on: life.js says who is about,
// painter.js lays them into the picture and goes over all of it with one brush, twelve times a second. Here it is only hung behind the rack.
// The street is ours, made and painted by the scripts in this folder in the manner of the impressionists; none of their pictures is in it.
import { projector } from '../project.js';
import { createLife } from './life.js';
export { files, createPainter as painter, SHADERS } from './painter.js';

export const pictures = {};
export const paint = { x: .5, y: .30, w: .30, depth: .5 };      // where a DRAWPAD's square hangs: in the evening sky

export const frag = `
uniform sampler2D painting;
void main() {
  vec3 c = texture(painting, look(.5)).rgb;
  c = mix(c, dot(c, vec3(.3, .59, .11)) * vec3(.66, .92, 1.26), .80 * frost);
  o = vec4(c + (hash(gl_FragCoord.xy + fract(t) * 61.) - .5) / 200., 1); }`;

export function create(place) {
  const at = projector(place), { x = 0, height, pitch, lens } = place.camera, [W, H] = place.size;
  // where a spot of the street is in the picture, in its pixels, and how long a metre is there
  const spot = (X, y, z) => { const [u, v] = at(X - x, y, z); return [u * W, v * H, lens / 36 * W / (y * Math.cos(pitch) + (z - height) * Math.sin(pitch))]; };
  const life = createLife(spot), [lx, ly] = spot(-9.2, 24.5, 4.25);
  let glow = 1;
  return {
    life, spot,
    pop() { life.pass(); },
    beat(b) { life.keep(b); },
    frame(dt, t, at_, m) {
      const street = life.go(dt); glow += (street.lamps[1][3] - glow) * (1 - Math.exp(-dt * 3));
      const power = .78 + .10 * glow + .08 * m.mid + .10 * m.hit;
      return { values: { street }, dots: [], glow: power,
        lamp: { x: lx / W, y: ly / H, depth: .5, c: [1, .64, .30], power, reach: .38, flare: .5, tongue: 1, shade: [.34, .24, .62] } };
    },
  };
}
