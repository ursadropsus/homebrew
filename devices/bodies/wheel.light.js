// The light on what the pottery wheel shows (wheel.view.js) and on the pieces that stand in the places (scenes/pieces.js), as GLSL: lamp, a light from our side (keyC), the place all round (`place`, 64 × 32 with its smaller copies), glass over it.
export const LIGHT = `
uniform sampler2D place; uniform vec3 lampAt, lampC, keyC, eye; uniform float inside; const float PI = 3.14159265;
vec3 lin(vec3 c) { return c * (c * (c * .305306011 + .682171111) + .012522878); }
vec3 out_(vec3 c) { c *= 1.05; c = clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.); return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// the place all round: the picture of it, folded round to the side one looks from
vec3 around(vec3 d, float blur) { vec2 u = .5 + .5 * d.xy / (1. + .35 * abs(d.z)); return lin(textureLod(place, clamp(u, .02, .98), blur).rgb) * mix(1., .72, smoothstep(-.2, .8, d.z)); }
vec3 lit(vec3 w, vec3 n, vec3 smoothN, vec3 base, float rough, float metal, float coat, float ao) {
  vec3 v = normalize(eye - w), l = lampAt - w; float far = length(l); l /= far; float near = 1. / (1. + far * far * .035);
  vec3 key = normalize(vec3(-.55, .75, .62)), sum = vec3(0.), f0 = mix(vec3(.04), base, metal), dif = base * (1. - metal);
  float nv = max(dot(n, v), .02), a = rough * rough, a2 = a * a;
  for (int i = 0; i < 2; i++) { vec3 L = i == 0 ? l : key, C = i == 0 ? lampC * near : keyC, h = normalize(L + v); float nl = dot(n, L), wrap = max(0., (nl + .22) / 1.22) * smoothstep(-.35, .25, dot(smoothN, L)), nh = max(dot(n, h), 0.), vh = max(dot(v, h), 0.), d = nh * nh * (a2 - 1.) + 1.;
    vec3 F = f0 + (1. - f0) * pow(1. - vh, 5.); nl = max(nl, 0.); float g = .5 / (mix(2. * nl * nv, nl + nv, a) + 1e-4); sum += C * (dif * wrap + F * min(a2 / (PI * d * d) * g * PI, 24.) * nl);
    if (coat > 0.) { float ch = max(dot(smoothN, h), 0.), c2 = .0022, cd = ch * ch * (c2 - 1.) + 1., cl = max(dot(smoothN, L), 0.); sum += C * coat * .04 * min(c2 / (PI * cd * cd), 90.) * cl; } }
  vec3 sky = around(n, 4.5) * 1.05 + around(vec3(0., 1., 0.), 5.) * .35 * (n.y * .5 + .5) + .035; sum += dif * sky * ao;
  vec3 F = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.); sum += around(reflect(-v, n), rough * 5.5) * F * ao * mix(1.4, 2.2, metal);
  if (coat > 0.) { float cv = max(dot(smoothN, v), 0.), Fc = .04 + .96 * pow(1. - cv, 5.); sum = sum * (1. - coat * Fc * .7) + around(reflect(-v, smoothN), .6) * Fc * coat * 2.2 * ao; }
  return sum; }`;
