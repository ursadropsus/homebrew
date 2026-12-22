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
