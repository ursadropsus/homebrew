// FIREFLIES, drawn live (critter-worker.js): the flies in the lantern and the haze they light. Each fly is a spark with a soft halo;
// the haze is drifting noise inside the glass, lit by every fly near it, so the whole lantern breathes with the flashes.
// Drawn on black and laid over the body with `screen` (bodies.css): it only ever adds light.
//   f[i]: x, y (up), z of fly i in layout px, and how bright it is (0 = not there, below 0 = black: a hole with a violet rim)
//   k: 0 how much in step the swarm is, 1 how many flies, 2 the lantern's middle x, 3 its floor (y up), 4 its top, 5 its middle z, 6 its radius
export const frag = `
void main() {
  vec3 rd = look(), ro = front() - rd * 200.;
  vec3 C = vec3(k[2], 0, k[5]); float R = k[6], Y0 = k[3], Y1 = k[4];
  int n = int(k[1]);
  vec3 col = vec3(0);
  vec3 warm = vec3(1., .86, .38), green = vec3(.62, 1., .32), violet = vec3(.4, .17, 1.);
  float open = 1.;                                                                 // how much light the black ones leave here
  // the sparks
  for (int i = 0; i < 24; i++) {
    if (i >= n) break;
    vec4 q = f[i];
    float d = length(cross(q.xyz - ro, rd)), g = abs(q.w);
    if (q.w < 0.) {
      float e = d - 3. - 4. * g;
      col += violet * g * (1.1 * exp(-e * e / 3.) + .3 * exp(-d * d / (120. + 260. * g)));
      open *= 1. - .97 * smoothstep(4. + 4. * g, 1. + 3. * g, d);
      continue;
    }
    vec3 tint = mix(green, warm, .5 + .5 * sin(float(i) * 2.3 + seed));
    float r = 3.5 + 8. * g;
    col += tint * (g * 2.6 + .1) * exp(-d * d / (3. + 6. * g));                 // the fly itself, faintly there even when dark
    col += tint * g * .45 * exp(-d * d / (2. * r * r));                           // its halo: it ends, or the whole box would glow
  }
  // the haze: where this ray is inside the glass, a few looks into drifting noise, lit by the flies near each
  vec2 oc = ro.xz - C.xz, dx = rd.xz; float a = dot(dx, dx), b = dot(oc, dx), c = dot(oc, oc) - R * R, h = b * b - a * c;
  if (h > 0.) {
    float s0 = (-b - sqrt(h)) / a, s1 = (-b + sqrt(h)) / a;
    vec3 fog = vec3(0);
    for (int j = 0; j < 7; j++) {
      vec3 p = ro + rd * mix(s0, s1, (float(j) + .5) / 7.);
      if (p.y < Y0 || p.y > Y1) continue;
      float dens = smoothstep(.38, .75, fbm(p * .022 + vec3(0, -t * .06, t * .03) + seed)) * (.35 + .65 * smoothstep(Y1, Y0, p.y));
      vec3 lit = vec3(0);
      for (int i = 0; i < 24; i++) { if (i >= n) break; vec3 e = f[i].xyz - p; lit += (f[i].w < 0. ? violet * .6 : mix(green, warm, .5 + .5 * sin(float(i) * 2.3 + seed))) * abs(f[i].w) * exp(-dot(e, e) / 2400.); }
      fog += dens * lit;
    }
    col += fog * (s1 - s0) / 7. * .006 * (.6 + .4 * awake);
  }
  // in step, the whole lantern glows a little on every flash
  col *= (.9 + .25 * k[0]) * open;
  col = develop(max(col * 1.2 - .003, 0.));                                       // nothing faint is left over the whole box
  o = vec4(col, max(col.r, max(col.g, col.b)));
}`;
