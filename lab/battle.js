// Measures THE WEE PIPER (piper/battle.js). In any page's console: const b = await import('/lab/battle.js'); b.dry() plays a made-up song to it without a picture:
// what was said and when, how often each thing happened, ms per frame, and whether a number ever broke.
// b.robot() = a made controller that plays it with everything a PS5 one has: robot.stop() ends it, robot.set = what it holds right now instead.
import { Battle } from '../piper/battle.js';
export function dry(seconds = 300) {
  const did = {}, said = []; let t = 0, next = 1, d = 0, i = 0, last = [], worst = 0; const b = new Battle({ on: (w, l) => { did[w] = (did[w] ?? 0) + 1; if (w === 'word') said.push(`${b.t.toFixed(0)} ${l}`); } }), riff = [0, 2, 4, 3, 7, 4, 1, 2], t0 = performance.now(); let n = 0;
  while (t < seconds) {
    t += 1 / 60; n++; const rest = t % 100 > 88; if (t > next && !rest) { const p = Math.random(); if (p < .04) { b.off(0); next = t + 1.6; } else { d = t % 40 < 20 ? riff[i++ % 8] : Math.max(0, Math.min(7, d + Math.round((Math.random() - .5) * 4))); b.note(0, d, .8); b.note(1, d + 2, .8); next = t + (p > .95 ? 3.5 : .2 + Math.random() * .3); } } else if (rest && b.ear.on) b.off(0);
    if (Math.random() < .0007) b.bagpipes(Math.floor(Math.random() * 3)); if (Math.random() < .01) b.crowd(['stomp', 'clap', 'mug', 'holler'][Math.floor(Math.random() * 4)]); b.ride(t % 30 > 26, .3); if (Math.random() < .0008) b.go(['up', 'right', 'down', 'left'][Math.floor(Math.random() * 4)]); if (Math.random() < .002) b.poke(Math.random() * 12 - 6, Math.random() * 8 - 5); b.look = Math.sin(t / 20) * .9; if (Math.random() < .004) b.act(['cross', 'square', 'triangle', 'circle'][Math.floor(Math.random() * 4)]); if (Math.random() < .03) { b.strike(); b.stamp(); }
    const a = performance.now(); b.update(1 / 60, t * 104 / 60, { bag: .3 + .7 * Math.abs(Math.sin(t / 9)), lean: [t % 50 > 47 ? .9 : 0, 0], shake: t % 41 < .1 ? 1 : 0, sour: t % 70 > 66 }); worst = Math.max(worst, performance.now() - a);
    for (const q of [...b.clan, ...b.tin, ...b.ghosts]) { if (!Number.isFinite(q.x + q.y + q.z + q.roll + q.face)) throw new Error(`broken: ${q.state}`); if (q.state === 'go' && q.y > -50 && Math.hypot(q.x - b.x, q.z) < 1.2) did.tooclose = (did.tooclose ?? 0) + 1; } last = b.ballad;
  }
  return { did, said, last, x: Math.round(b.x), ms: +((performance.now() - t0) / n).toFixed(3), worst: +worst.toFixed(1) };
}
const KEYS = ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'create', 'options', 'l3', 'r3', 'up', 'down', 'left', 'right', 'ps', 'pad'];
const here = () => (window.piper?.wall.show ? window.piper.wall : window.piper?.battle ?? window.studio?.battle);      // the game's own page, or the demo in the studio
export function robot() {
  const real = navigator.getGamepads, t0 = performance.now(), it = { set: null, stop() { navigator.getGamepads = real; } }, line = [0, 2, 4, 5, 4, 2, 3, 1];
  navigator.getGamepads = () => { const t = (performance.now() - t0) / 1000, k = Math.floor(t / .288), n = Math.floor(t / 14) % 3, d = n === 2 && t % 14 > 8 ? 4 : line[k % 8], a = d * Math.PI / 4, h = it.set ?? { lx: Math.sin(a), ly: Math.cos(a) }, b = h.b ?? {};
    return [{ index: 0, id: 'robot', connected: true, timestamp: t + 1, axes: [h.lx ?? 0, -(h.ly ?? 0), h.rx ?? 0, -(h.ry ?? 0)], buttons: KEYS.map(q => ({ pressed: !!b[q], value: q === 'l2' ? h.l2 ?? 0 : q === 'r2' ? h.r2 ?? 0 : b[q] ? 1 : 0 })) }, null, null, null]; }; dispatchEvent(new Event('gamepadconnected')); return it;
}
// The preview pane draws about once a second: in the studio's console, pump(studio.battle) draws the open battle at full speed instead. → { cost: ms per frame, stop() }
export function pump(battle) {
  let last = performance.now(), on = true; const cost = [], c = new MessageChannel(); c.port1.onmessage = () => { const s = battle.show; if (!s || !on) return; const n = performance.now(); if (n - last >= 15) { s.paint(Math.min(.05, (n - last) / 1000)); cost.push(performance.now() - n); if (cost.length > 600) cost.shift(); last = n; } c.port2.postMessage(0); }; c.port2.postMessage(0);
  return { cost, stop() { on = false; } };
}
// opens the battle, in the game's page (piper/) or in the studio, with the made controller at it, drawn at full speed. In the console: await b.start(); then b.at('right'), b.at('down')... goes to a place
export async function start() {
  const wait = s => new Promise(r => setTimeout(r, s * 1000)); if (window.piper) { document.getElementById('candle').click(); for (let i = 0; i < 60 && !window.piper.wall.show; i++) await wait(.25); window.piper.wall.show?.onward(); const bot = robot(); for (let i = 0; i < 60 && !here()?.show; i++) await wait(.25); return { bot, run: pump(here()) }; }
  const key = [...document.querySelectorAll('button')].find(q => /tracks the studio plays/.test(q.title + q.getAttribute('aria-label'))); key.click(); await wait(.6); [...document.querySelectorAll('button, li, a')].filter(q => /Wee Piper/.test(q.textContent)).at(-1).click(); const bot = robot();
  for (let i = 0; i < 60 && !here()?.show; i++) await wait(.25); return { bot, run: pump(here()) };
}
export async function at(k, seconds = 5) { const { b } = here().show; b.go(k); await new Promise(r => setTimeout(r, seconds * 1000)); return `${b.place} fury ${b.fury.toFixed(2)}`; }
// a still of the open battle over the page (the pane's own pictures come late): shot() after a pause, unshot() takes it away
export function shot() { const s = here().show; s.paint(.001); let i = document.querySelector('#shot'); if (!i) { i = new Image(); i.id = 'shot'; i.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99999'; document.body.append(i); } i.src = s.renderer.domElement.toDataURL('image/jpeg', .93); }
// the wall before the battle (piper/wall.view.js): lights the candle and stays there. bot.set = { lx, ly, rx, ry }; piper.wall.show.now says how far he is
export async function wall() { const wait = s => new Promise(r => setTimeout(r, s * 1000)), bot = robot(); bot.set = {}; document.getElementById('candle').click(); for (let i = 0; i < 60 && !here()?.show; i++) await wait(.25); return { bot, run: pump(here()) }; }
export const unshot = () => document.querySelector('#shot')?.remove();
// the drummer's call, answered in every way there is, in every place: how many of the tin went down, who came too near him, what was said. when = how wide the door has to be before the fiddle goes (null = never, 'late' = once it shuts)
export function calls(rounds = 3) {
  const out = []; for (const place of [0, 1, 2, 3]) for (const [name, when] of [['early', 0], ['half', .35], ['wide', .95], ['late', 'late'], ['ignored', null]]) {
    const sum = { place, name, sent: '', open: 0, down: 0, riders: 0, near: 9, lane: 0, nan: false, first: 0, gap: 0 }; for (let k = 0; k < rounds; k++) {
      let t = 0, i = 0, next = 1, told = 0, down = 0, sentAt = 0, begun = 0, ended = 0; const b = new Battle({ on: (w, a) => { if (w === 'knock' && sentAt && t - sentAt < 5) down++; if (w === 'sent') { sentAt = t; sum.sent = a; sum.riders = b.herd.filter(h => h.state === 'charge').length; } if (w === 'order') { told++; begun = t; } if (w === 'dismiss') ended = t; } }); b.calls = k * 3;
      while (t < 90 && !(ended && t > ended + 1)) {
        t += 1 / 60; if (t > next) { b.note(0, [0, 2, 4, 3, 7, 1][i++ % 6], .8); next = t + .4; if (i === 2 && place) b.go(place); } if (i === 1) b.nextCall = Math.min(b.nextCall ?? 99, place ? 12 : 10); const o = b.order;
        b.ride(!!o && !o.sent && o.t > 3 && when != null && (when === 'late' ? o.shutting && o.open < .5 : o.open >= when), 0); if (o && !o.sent) sum.open = Math.max(sum.open, +o.open.toFixed(2)); b.update(1 / 60, t * 1.8);
        if (o) for (const q of [...b.tin, ...b.clan, ...b.herd]) { if (q.state === 'off') continue; if (!(q.x + q.y + q.z < 1e9)) sum.nan = true; if (/fly|lie|hop/.test(q.state)) continue; const dx = q.x - b.x, d = Math.hypot(dx, q.z); if (d < sum.near) { sum.near = +d.toFixed(2); sum.who = (b.tin.includes(q) ? 'tin' : b.clan.includes(q) ? 'clan' : 'horse') + ' ' + q.state + ' ' + o.t.toFixed(1); } if (o.t > 3 && q.z > 1 && Math.abs(dx) < 1.6) sum.lane++; }
      } sum.down += down / rounds; sum.first += begun / rounds; sum.gap += (ended - begun) / rounds;
    } sum.down = Math.round(sum.down); sum.first = +sum.first.toFixed(1); sum.gap = +sum.gap.toFixed(1); out.push(sum);
  } return out;
}
// several moments of the open battle side by side over the page: sheet([snap(), snap()...]); until(() => b.order?.open > .9) waits for one
export const snap = () => { const s = here().show; s.paint(.001); return s.renderer.domElement.toDataURL('image/jpeg', .9); }, until = async (f, most = 40) => { const t = performance.now(); while (!f() && performance.now() - t < most * 1000) await new Promise(r => setTimeout(r, 30)); };
export function sheet(list, wide = 2) { document.querySelector('#sheet')?.remove(); if (!list) return; const d = document.createElement('div'); d.id = 'sheet'; d.style.cssText = `position:fixed;inset:0;z-index:99999;display:grid;background:#000;gap:2px;grid-template-columns:repeat(${wide},1fr)`; for (const u of list) d.append(Object.assign(new Image(), { src: u, style: 'width:100%;height:100%;object-fit:contain;min-height:0' })); document.body.append(d); }
