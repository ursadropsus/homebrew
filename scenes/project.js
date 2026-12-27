// Where a point in a scene (metres: x right, y ahead, z up) is in its picture, 0..1 from the top left, seen through the
// camera Blender used (place.json). The shader's ray() is the way back.
export function projector(place) {
  const { height, pitch, lens } = place.camera, A = place.size[0] / place.size[1], wide = 36 / lens, c = Math.cos(pitch), s = Math.sin(pitch);
  return (x, y, z) => {
    const dz = z - height, ahead = y * c + dz * s, up = dz * c - y * s;
    return [0.5 + x / ahead / wide, 0.5 - up / ahead / wide * A];
  };
}

// the part of a picture (shape = width / height) that fills the window: { x, y, cw, ch } as shares of the picture. There is
// picture left below for scrolling, and a little at the sides
export function framed([w, h], shape) {
  const tall = 0.89;                                                          // share of the height in view in a 16:9 window
  let cw = 0.975, ch = cw * shape * h / w;
  if (ch > tall) { cw *= tall / ch; ch = tall; }
  // narrow windows look a little to the right, where the rack leaves more open; very wide ones cut the sky, not the ground
  const x = Math.min(1 - cw - 0.0125, Math.max(0.0125, (1 - cw) * 0.5 + (0.975 - cw) * 0.24));
  return { cw, ch, x, y: tall - ch + 0.01 };
}

// Somebody tilts a controller and the whole place tips along: tip = [right, forward, shake], -1..1. Used by the place (stage-worker.js) and by the rack that stands in it
// (pullback.js) alike, or the two would come apart. All of it is eased by them
export const ROLL = .042;                                                   // radians, leaned over all the way
export const askew = (tip, now) => tip[0] * ROLL + Math.sin(now * .037) * tip[2] * .009;
export const zoomed = (r, tip, shape) => (1 - .035 * Math.max(0, tip[1])) / (Math.cos(r) + shape * Math.abs(Math.sin(r)));      // so far in that no corner of the picture shows. shape = width / height of the window
export const glance = (mouse, lean) => mouse * (1 - .6 * Math.abs(lean)) + 1.3 * lean;      // one looks where it leans
