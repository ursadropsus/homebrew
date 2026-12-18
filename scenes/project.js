// Where a point in a scene (metres: x right, y ahead, z up) is in its picture, 0..1 from the top left, seen through the
// camera Blender used (place.json). The shader's ray() is the way back.
export function projector(place) {
  const { height, pitch, lens } = place.camera, A = place.size[0] / place.size[1], wide = 36 / lens, c = Math.cos(pitch), s = Math.sin(pitch);
  return (x, y, z) => {
    const dz = z - height, ahead = y * c + dz * s, up = dz * c - y * s;
    return [0.5 + x / ahead / wide, 0.5 - up / ahead / wide * A];
  };
}
