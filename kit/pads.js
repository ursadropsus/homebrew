// Game controllers: up to four, each always in the same place while it's connected. Every one is the same kind of state here, whatever made it:
//   sticks lx ly rx ry (-1..1, up is +) · triggers l2 r2 (0..1) · b = buttons by their DualSense names · touch = two fingers { on, x, y } (0..1, up is +)
//   accel in g. `full` = its touchpad and how it's held really come in (a DualSense, connected with the CONNECT key)
// Two ways in: the browser's own Gamepad API (any controller, there as soon as a button is pressed), and WebHID for all of a DualSense. One that is
// here through the second is left out of the first. Everybody who listens is told of each change: listen(fn(place)) → a way to stop.
import { SONY, MODELS, isDualSense, read, calibration, common, bluetooth, GRIPS } from './dualsense.js';

export const BUTTONS = ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'create', 'options', 'l3', 'r3', 'up', 'down', 'left', 'right', 'ps', 'pad'];      // in the Gamepad API's order
const ROOM = 4, places = Array(ROOM).fill(null), ears = new Set(), blank = () => ({ lx: 0, ly: 0, rx: 0, ry: 0, l2: 0, r2: 0, b: {}, touch: [{ on: false, x: .5, y: .5 }, { on: false, x: .5, y: .5 }], accel: [0, 1, 0] });
const tell = i => { for (const f of ears) f(i); };
export const pad = i => places[i] ?? null;
export const count = () => places.filter(Boolean).length;

function come(p) { const i = places.indexOf(null); if (i < 0) return -1; places[i] = Object.assign(p, { state: blank(), full: false }); return i; }
function go(p) { const i = places.indexOf(p); if (i < 0) return; clearTimeout(p.calm); places[i] = null; tell(i); }

// ---------- any controller ----------
let timer = 0;
export function look() {
  let list = []; try { list = [...navigator.getGamepads?.() ?? []]; } catch {}
  const here = places.some(p => p?.device);
  for (const p of places) if (p && !p.device && !list.some(g => g?.connected && g.index === p.index && g.id === p.id)) go(p);
  for (const g of list) {
    if (!g?.connected || (here && /054c|dualsense/i.test(g.id))) { const p = g && places.find(q => q && !q.device && q.index === g.index); if (p) go(p); continue; }
    let p = places.find(q => q && !q.device && q.index === g.index);
    if (!p) { p = { index: g.index, id: g.id, name: /dualsense|0ce6|0df2/i.test(g.id) ? 'DualSense' : /xbox|xinput|045e/i.test(g.id) ? 'Xbox' : 'controller', at: -1 }; if (come(p) < 0) continue; }
    if (g.timestamp && g.timestamp === p.at) continue; p.at = g.timestamp;
    const s = p.state, a = g.axes; s.lx = a[0] ?? 0; s.ly = -(a[1] ?? 0); s.rx = a[2] ?? 0; s.ry = -(a[3] ?? 0);
    BUTTONS.forEach((k, i) => { if (k === 'l2' || k === 'r2') s[k] = g.buttons[i]?.value ?? 0; else s.b[k] = !!g.buttons[i]?.pressed; });
    tell(places.indexOf(p));
  }
}

// ---------- a DualSense, all of it ----------
async function open(device) {
  if (places.some(p => p?.device === device)) return; if (!device.opened) await device.open();
  const p = { device, name: 'DualSense', seq: 0, chain: Promise.resolve(), air: (device.collections ?? []).some(c => (c.inputReports ?? []).some(r => r.reportId === 0x31)) };
  p.size = 47; for (const c of device.collections ?? []) for (const r of c.outputReports ?? []) if (r.reportId === 2) p.size = Math.max(47, Math.ceil((r.items ?? []).reduce((n, i) => n + (i.reportSize ?? 0) * (i.reportCount ?? 0), 0) / 8));
  let scale = null; try { scale = calibration(await device.receiveFeatureReport(5)); } catch {}
  if (come(p) < 0) return; look();
  // on Bluetooth it starts with sticks and buttons only, also after a sleep, until somebody asks for its calibration: ask until all of it comes
  device.oninputreport = e => {
    const got = read(e.reportId, e.data, p.state, scale, p.air); if (!got) return; p.full = got !== 'short';
    if (!p.full) { const now = performance.now(); p.state.touch.forEach(t => { t.on = false; }); if (now - (p.asked ?? 0) > 700) { p.asked = now; device.receiveFeatureReport(5).then(v => { scale = calibration(v) ?? scale; }).catch(() => {}); } }
    tell(places.indexOf(p));
  };
  tell(places.indexOf(p));
}
const closed = e => { const p = places.find(q => q?.device === e.device); if (p) go(p); };
let met = false;
async function meet() {                                                     // the ones the player let in before are there by themselves
  if (met || !navigator.hid) return; met = true; navigator.hid.addEventListener('disconnect', closed); navigator.hid.addEventListener('connect', e => { if (isDualSense(e.device)) open(e.device).catch(() => {}); });
  for (const d of await navigator.hid.getDevices().catch(() => [])) if (isDualSense(d)) await open(d).catch(() => {});
}
// has to come from a click: the browser asks which one. → its name, '' = none chosen, null = this browser can't
export async function connect() {
  if (!navigator.hid) return null; await meet();
  const [d] = await navigator.hid.requestDevice({ filters: MODELS.map(productId => ({ vendorId: SONY, productId })) }); if (!d) return ''; await open(d); return 'DualSense';
}
const send = (p, state) => { p.chain = p.chain.then(() => { if (p.air) return p.device.sendReport(0x31, bluetooth(state, p.seq = (p.seq + 1) & 15)); const r = new Uint8Array(p.size); r.set(common(state)); return p.device.sendReport(2, r); }).catch(() => {}); };

// ---------- what a hand feels ----------
// first: nothing else may end this one early
export function rumble(i, heavy, light, ms, first = false) {
  const p = places[i]; if (!p) return; const now = performance.now(); if (!first && now < (p.busy ?? 0)) return; if (first) p.busy = now + ms; const c = v => Math.max(0, Math.min(1, v));
  if (p.device) { send(p, { rumble: [Math.round(c(heavy) * 255), Math.round(c(light) * 255)] }); clearTimeout(p.calm); p.calm = setTimeout(() => send(p, { rumble: [0, 0] }), ms); }
  else { try { navigator.getGamepads()[p.index]?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: c(heavy), weakMagnitude: c(light) })?.catch?.(() => {}); } catch {} }
}
export function grip(i, name) { const p = places[i]; if (p?.device && p.grip !== name) { p.grip = name; send(p, { grip: GRIPS[name] ?? GRIPS.free }); } }
export function light(i, rgb) { const p = places[i]; if (p?.device) send(p, { light: rgb }); }

export function listen(fn) {
  ears.add(fn); meet(); if (!timer) timer = setInterval(look, 8);
  return () => { ears.delete(fn); if (!ears.size) { clearInterval(timer); timer = 0; for (let i = 0; i < ROOM; i++) { grip(i, 'free'); rumble(i, 0, 0, 1); } } };
}
