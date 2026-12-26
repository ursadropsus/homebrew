// The painted pieces that stand in the places (SET IT OUT on the pottery wheel): kept beside the shelf (pots.js), the same in all modes. Each is a piece of its own: { id, scene, s, g, p: shape, glaze and strokes as on the shelf, of: the pot it was,
// turn, box, foot, sheet: its pictures (scenes/pieces.js), and its spot (spotAt in scenes/grounds.js) }. The stage's worker draws them; here is who stands where.
export const ROOM = 12;      // in one place
export function createOutside({ backdrop, pots }) {
  let all = [];
  const spot = r => Object.fromEntries(['x', 'y', 'u', 'up', 'depth', 'front', 'key', 'expo', 'box', 'foot'].map(k => [k, r[k]]));
  async function show(r, more) { try { const pic = await createImageBitmap(r.sheet, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (all.includes(r) && backdrop.scene.id === r.scene) backdrop.stand({ id: r.id, pic, ...spot(r), ...more }, [pic]); } catch {} }
  const api = {
    in: scene => all.filter(r => r.scene === scene), get: id => all.find(r => r.id === id), of: pot => all.filter(r => r.of === pot),
    async keep(r, more) { all = [...all.filter(o => o.id !== r.id), r]; await show(r, more); await pots.keepOut(r); },
    async take(id) { all = all.filter(o => o.id !== id); backdrop.stand({ id, gone: true }); await pots.dropPot(id); },
  };
  backdrop.stands(() => { for (const r of api.in(backdrop.scene.id)) show(r); });      // a place comes up: whoever stands there
  pots.allOut().then(l => { all = [...l, ...all]; for (const r of api.in(backdrop.scene.id)) show(r); }).catch(() => {});
  return api;
}
