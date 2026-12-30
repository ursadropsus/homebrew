// The way a crack of SWARM goes: straight, with a sharp bend now and then, starting on the crack it came from; always the same for the same crack. In heights of the pane, for the panel and the full view alike.
// c = what the worklet reports (its x over the pane is 0..WIDE); wide = how many times as wide as high the pane is drawn; lines = Map of the ones before, by id
export const WIDE = 3.2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function lineOf(c, lines, wide) {
  const many = 3 + Math.round(c.len * 9), mum = c.from && lines.get(c.from), out = [mum ? mum[clamp(Math.round(c.u * (mum.length - 1)), 0, mum.length - 1)] : [c.x * wide / WIDE, c.y]]; let a = c.dir, [x, y] = out[0], s = c.id * 9301 % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280 - .5;
  for (let i = 0; i < many; i++) { const kink = r(); a += Math.abs(kink) > .36 ? kink * 1.5 : r() * .16; const d = c.len / many * (1 + r()); x += Math.cos(a) * d; y += Math.sin(a) * d; out.push([x, y]); }
  lines.set(c.id, out); if (lines.size > 500) lines.delete(lines.keys().next().value); return out;
}
