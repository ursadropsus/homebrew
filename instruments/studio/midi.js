// A MIDI keyboard, through the browser's own Web MIDI (Chrome, Edge). Keys are real notes: a C is that C, whatever the SCALE; how hard you play
// is how loud it is. A player's OCTAVE knob still moves them. The pedal (64) holds notes. Channel 10 (most drum pads) hits DRUMS, if there is one.
// Knobs, sliders and the mod wheel: point at a knob on the screen, turn one on the keyboard, and they belong together. One that already belongs
// somewhere only moves on with shift held. What belongs to what is kept per mode, by param id, so it fits the rack it was made on.
// Several people at one rack: shift and a key on the keyboard = it keeps the module that is selected now, whatever anybody selects later;
// the same with nothing selected, and it follows the selection again.
// The browser asks the player before it lets a page listen, so nothing is asked until the MIDI key is pressed.
// A MIDI KEYBOARD on the rack gets every message first (`take`): what has a cable there is played there, the rest goes on as said above.
import { getParam } from '../../kit/kit.js';
import { hear, pitchOf, studioPort, quiet as rest, state, bus as parts } from '../../kit/midikeys.js';

export { pitchOf };

const PADS = { 35: 0, 36: 0, 38: 1, 40: 1, 37: 1, 39: 2, 42: 3, 44: 3, 46: 4, 49: 4, 51: 4, 41: 5, 43: 5, 45: 5, 47: 5, 48: 5, 50: 5 };      // General MIDI → TRACKS in drums.js
const PEDAL = 64, TAKEN = new Set([0, 6, 32, 38, PEDAL]);                  // banks: never a knob
const read = (k, or) => { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch { return or; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// play(id, hzOf, loud, own) and lift(id) are the studio's, the same as for the computer's keys; pad(track, loud) → true if there was a drum to hit
export function createMidi({ button, store, wanted, studio, play, lift, pad, chosen, say, may = () => true, played = () => {}, press = () => {} }) {
  const links = read(store, {}), down = new Set(), kept = new Set();      // keys under a finger, and those only the pedal still holds
  let own = null, access = null, pedal = false, shift = false;
  for (const k of ['keydown', 'keyup', 'pointermove']) addEventListener(k, e => { shift = e.shiftKey; }, { capture: true, passive: true });

  const inputs = () => (access ? [...access.inputs.values()].filter(i => i.state === 'connected') : []);
  const off = id => { down.delete(id); if (pedal) kept.add(id); else lift(id); };
  const treads = () => { pedal = state.pedal; if (!pedal) { for (const k of kept) lift(k); kept.clear(); } }; parts.addEventListener('reverse', treads);
  const quiet = () => { rest(); pedal = false; for (const id of [...down, ...kept]) lift(id); down.clear(); kept.clear(); };

  function turned(ch, cc, v) {
    const id = `${ch}.${cc}`, under = [...document.querySelectorAll(':hover')].at(-1)?.closest?.('hb-knob')?.getAttribute('param'), has = getParam(links[id]);
    if (under && under !== links[id] && getParam(under) && (!has || shift) && may()) {
      links[id] = under; write(store, links); say('midi knob ' + cc, 'turns ' + (getParam(under).label ?? 'this one'), 2200);
    }
    const p = getParam(links[id]); if (!p) return;
    const to = p.fromNorm(v / 127); p.set(p.detent ? p.detent(to) : to, 'ui');
  }

  function heard({ data, timeStamp, target }) {
    if (!data || data[0] >= 0xf0) return;                                  // clock and the like
    const m = hear(data, target?.name); if (m?.learnt) return;
    let taken = false; if (m?.part) for (const i of studio.inst.values()) if (i.type === 'midikeys' && i.dev?.take(m)) taken = true;
    if (taken) { if (m.kind === 'key' && m.v) played(timeStamp); return; }
    if (m?.kind === 'hit' && m.v && press(m.part)) return;                 // STOP, PLAY, REC, TAP and the rest
    if (studioPort(target?.name)) { if (/^[kf]\d|^dial$/.test(m?.part) && m.kind === 'turn') turned('d', m.part, Math.round(m.v * 127)); return; }      // the port for studio programs: its notes are buttons, no music
    const what = data[0] >> 4, ch = data[0] & 15, n = data[1], v = data[2] ?? 0, id = `midi${ch}.${n}`;
    if (what === 9 && v) {
      if (ch === 9 && n in PADS && pad(PADS[n], v / 127)) return;
      if (shift) { const c = chosen(); own = c?.id ?? null; say('midi keys', c ? 'keep ' + c.name : 'follow what is selected', 2500); return; }
      if (down.has(id) || kept.has(id)) { kept.delete(id); lift(id); }     // struck again while the pedal holds it
      if (play(id, inst => pitchOf(n, studio.home(), studio.tuning(inst).oct), Math.max(0.08, v / 127), own)) { down.add(id); played(timeStamp); }
    } else if (what === 8 || what === 9) { if (down.has(id)) off(id); }
    else if (what === 11) {
      if (n === PEDAL) treads();
      else if (n >= 120) quiet();
      else if (!TAKEN.has(n)) turned(ch, n, v);
    }
  }

  function look() {
    const all = inputs(); for (const i of all) i.onmidimessage = heard;
    button.setAttribute('aria-pressed', String(all.length > 0)); return all;
  }
  async function start(asked) {
    if (!navigator.requestMIDIAccess) { if (asked) say('no midi in this browser', 'chrome and edge have it', 3500); return; }
    try { access = await navigator.requestMIDIAccess(); } catch { if (asked) say('midi is blocked', 'allow it beside the address', 3500); return; }
    write(wanted, true); let names = look().map(i => i.id).join();
    access.onstatechange = () => {                                         // plugged in or pulled out while the page is open
      const now = look(), is = now.map(i => i.id).join(); if (is === names) return;
      const more = is.length > names.length; names = is; if (!more) quiet(); say(more ? 'midi keyboard' : 'midi', more ? now.at(-1).name : 'unplugged', 2500);
    };
    if (asked) say('midi', inputs()[0]?.name ?? 'ready: plug a keyboard in', 3000);
  }
  function stop() {
    quiet(); if (access) { access.onstatechange = null; for (const i of access.inputs.values()) { i.onmidimessage = null; i.close?.(); } } access = null;
    write(wanted, false); button.setAttribute('aria-pressed', 'false'); say('midi', 'off', 1200);
  }
  button.addEventListener('click', () => (inputs().length ? stop() : start(true)));
  // allowed before and not turned off since: it's there by itself, without asking
  if (read(wanted, false)) navigator.permissions?.query({ name: 'midi' }).then(p => { if (p.state === 'granted') start(false); }).catch(() => {});
  return { heard, quiet, links };
}
