// The rack is 1080 px wide. Where the window leaves it less than that, it is drawn smaller until it fits, so nothing of it is out of reach.
// CSS `zoom` and not a transform: a transformed rack can't have the light on it (its gaps would turn black), and this way it stays sharp.
// Inside, everything goes on in the rack's own px; only what turns the mouse or a getBoundingClientRect into those needs `fit.k`.
const LEAST = 0.4, BAR = 16;      // never smaller than this · room for the scrollbar
// Browsers from before `zoom` was settled measure in other px: there the rack keeps its size and scrolls sideways instead
const works = () => {
  const o = document.createElement('div'), i = document.createElement('div');
  o.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:10px;zoom:.5;visibility:hidden'; i.style.cssText = 'width:40px;height:4px';
  o.append(i); document.body.append(o);
  const ok = Math.abs(i.getBoundingClientRect().width - 20) < .5 && i.offsetWidth === 40; o.remove();
  return ok;
};
export const fit = { k: 1 };
export function createFit({ wrap, rack, changed }) {
  const can = works();
  document.body.classList.toggle('sideways', !can);
  const measure = () => {
    if (!can) return;
    const k = Math.max(LEAST, Math.min(1, Math.floor((wrap.getBoundingClientRect().width - BAR) / rack.offsetWidth * 1000) / 1000));
    if (k === fit.k || !(k > 0)) return;
    const middle = wrap.scrollTop;
    fit.k = k; document.body.style.setProperty('--fit', k);
    wrap.scrollTop = middle;
    changed();
  };
  addEventListener('resize', measure);
  measure();
}
