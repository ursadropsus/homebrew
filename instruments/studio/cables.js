// Patch cables, drawn over the whole page. Three kinds, and a cable only fits its own kind:
//   audio  OUT of a sound or effect → IN of an effect, or a mixer channel
//   notes  SEQUENCER / ARPEGGIATOR / MARBLES → a device that plays notes
//   knob   LFO / ENVELOPE / VOLUME FOLLOWER → any knob that can move
//   wire   a box's OUT (TIMER: ON, DONE) → a button it presses (MUTE, SOLO), or the IN of a box. It ends in a hand (signals.js)
// A sound's OUT also fits the IN of a VOLUME FOLLOWER. That one only listens: the sound keeps its own way, and the
// cable is another way to set LISTENS TO. The IN of DRUMS is the same: it says where GRAB takes a beat from. So is the IN
// of a TEXTURE: that sound, or that DRUMS' hits, set it off. And that of STRIKE: the sound strikes the thing.
// A CROSSFADER has two INs, A and B: a cable dropped on its left half goes into A, on its right half into B. A COMBINER has four, and takes it in the first free one.
// How to handle them:
//   drag from a socket, drop on the other end    plug in (the whole panel counts: a knob cable takes the nearest knob that fits)
//   the same with Shift held                     audio: add a cable, keep the ones already there
//   drag from a plugged IN                       pick that cable up again
//   notes                                        a cable more each time: one SEQUENCER plays as many instruments as you like
//   drop on nothing                              unplug (a sound then gets its own mixer channel)
//   click a socket, then click the other end     the same without dragging (Enter works too); Esc cancels
import { fit } from './fit.js';
import { getParam } from '../../kit/params.js';
import { SLOTS } from '../../devices/lfo.js';
import { isMover, isPlayable, takesHands, isEffect, isSource, hasTwo, hasOuts, SOCKETS, isPlayer, splitId, TYPES } from './studio.js';
import { SPECIES } from '../../devices/creature.js';
import { createCords } from './cords.js';
const hasHands = type => !!TYPES[type]?.hands;           // GAMEPAD: notes come out at every part of it, each from a socket of its own
const TURNS = 'hb-knob, [data-press]', paramOf = el => el.getAttribute('param') ?? el.dataset.press;      // what a knob cable fits: a knob, or a switch that a press steps on
const slotsOf = type => TYPES[type].slots ?? SLOTS;      // how many knobs it can move

const COLORS = ['#ff8a3d', '#6fe3ff', '#ffd23f', '#ff8fc7'];
const NOTES = '#4fb3ff', WIRE = '#5dffb0';
const REACH = 51;      // from the tip of a wire's finger to where the wire comes in (devices/bodies/finger/layout.json)
const pressed = el => { const b = el?.closest?.('.strip [data-toggle]'); return b && getParam(b.dataset.toggle)?.wired ? b : null; };      // a button a wire can press
const NS = 'http://www.w3.org/2000/svg';
export const cableColor = (inst, slot) => COLORS[(slot + inst.n - 1 + ({ env: 2, follow: 1 }[inst.type] ?? 0)) % COLORS.length];
const listens = type => type === 'follow' || type === 'drums' || type === 'sprout' || type === 'strike' || type === 'tape' || type === 'band' || type === 'dub' || type === 'industrial' || type === 'captive' || type === 'harmonizer' || !!SPECIES[type]?.listens;
const STRAIGHT = ['strike', 'tape', 'band', 'dub', 'industrial', 'captive', 'harmonizer'];      // these take the sound right from what is plugged in, before its channel
const eats = type => !!SPECIES[type];
const grabs = type => type === 'drums';
const listenTip = { harmonizer: 'plug the OUT of a VOICE RECORDER, SINGER or TAPE PLAYER in here and it becomes the choir · mute its own channel to hear only that · with the microphone on it hears you instead', captive: 'plug the OUT of a SINGER, a VOICE RECORDER or any other sound in here and it loses its voice: only a whisper is left · mute its own channel to hear only that', industrial: 'plug the OUT of any sound in here and it goes through the furnace too, as the layer YOURS · mute its own channel to hear only that', drums: 'plug the OUT of a VIDEO or any other sound in here, then press GRAB · empty: grabs the whole mix', follow: 'plug the OUT of a sound in here to follow only that · empty: follows the whole mix', sprout: 'plug in DRUMS and the hits set this texture off · any other sound: it plays as loud as that', tape: 'plug the OUT of any sound in here and REC records that · empty: the microphone', band: 'plug the OUT of a VOICE RECORDER or SINGER in here and the band plays along with that · MIC on: it hears you instead', dub: 'plug the OUT of a VOICE RECORDER, SINGER or any other sound in here and TALK records that · empty: the microphone', strike: 'plug the OUT of any sound in here and it strikes the thing, on the notes you played last' };

// the sockets at the top left of a panel
const port = (kind, label, title) => `<span><button class="jack" data-port="${kind}" aria-label="${title}" title="${title}"></button><i>${label}</i></span>`;
export function portsFor(type) {
  const audio = isSource(type) || isEffect(type), box = TYPES[type].box;
  const html = (box ? Object.entries({ ...box.ins, ...box.outs }).map(([k, tip]) => port('w-' + k, k, tip)).join('') : '') + (hasTwo(type) ? SOCKETS[type].map((k, i) => port(k, 'abcd'[i], `sound ${'ABCD'[i]} goes in here · drag a plugged cable off to move it`)).join('') : isEffect(type) ? port('in', 'in', 'sound goes in here · drag a plugged cable off to move it') : '')
    + (isPlayable(type) ? port('notes', 'notes', type === 'arp' ? 'a SEQUENCER, CHORDS, GAMEPAD or anything else that sends notes plugs in here and holds the keys' : TYPES[type].parts ? 'plugged in here, everyone plays together' : 'a SEQUENCER, ARPEGGIATOR, MARBLES or PINBALL plugs in here') : '')
    + Object.entries(TYPES[type].parts ?? {}).map(([k, { label }]) => (isPlayable(type) ? port('notes:' + k, 'notes', `${label}: a SEQUENCER, ARPEGGIATOR, MARBLES or PINBALL plugs in here`) : '') + port('out:' + k, hasOuts(type) ? k : 'out', hasOuts(type) ? `OUT ${label}: drag this to an effect, a mixer channel or an IN · shift: keep its other cables too · drop on nothing: unplug it, and it's silent` : type === 'drums' ? `${label}: drag this to an effect or a mixer channel (an empty place in the mixer = a new one), and it leaves the other drums · drop on nothing: back with the others` : `${label}: drag this to an effect or a mixer channel, and they leave the others · drop on nothing: back with the others`)).join('')
    + (audio ? port('out', hasOuts(type) ? 'a' : 'out', 'drag this to an effect or a mixer channel · shift: keep the other cables too · drop on nothing: its own mixer channel') : '')
    + (listens(type) ? port('listen', 'in', listenTip[type] ?? `plug the OUT of a sound in here: it eats what that plays · ${SPECIES[type]?.eats}`) : '')
    + (isPlayer(type) && !hasHands(type) ? port('play', 'notes', 'drag this to a LEAD, POLY SYNTH, ORCHESTRA, STRIKE, SAMPLER or TEXTURE · again to another: it plays both') : '');
  return html && `<div class="ports">${html}${audio ? '<em class="dest"></em>' : ''}</div>`;
}

// The drawing itself is cords.js (WebGL). The older one, SVG, is still here: shift+C changes between them, and it's what there is without WebGL.
// lamp() = what lights the place · follow(draw): the pull-back moves the rack and then has the cables drawn, so they never lag behind it
// cam() = { x, y, k } while the rack is drawn smaller somewhere else (pullback.js): the drawing is too, so it needs places as they'd be without
export function createCables({ studio, els, say, describe, nameOf, cam = () => null, still = () => null, ribboned = () => false, lamp = () => null, follow = null }) {
  const svg = document.createElementNS(NS, 'svg');
  svg.classList.add('cables');
  svg.setAttribute('aria-hidden', 'true');
  document.body.append(svg);
  const tag = document.createElement('div');       // at the end of the cable in hand: what happens if you let go here
  tag.className = 'cabletag'; tag.hidden = true; tag.setAttribute('aria-hidden', 'true');
  document.body.append(tag);
  const drawn = new Map();              // key → { g, d }
  let cords = null;                     // the WebGL drawing, or null: SVG
  // the cable in hand. kind 'knob' (slot), 'audio' or 'notes'; end: what it still needs, 'to' or 'from'
  // only: the one cable being moved (its far end), so the device's others stay
  let drag = null, hot = null;          // hot: the device or row under the mouse

  const all = () => [...studio.inst.values()];
  const movers = () => all().filter(i => isMover(i.type));
  // sockets and knobs are asked for on every frame: each is looked up once, and again when it has gone
  const found = new Map(), once = (key, look) => { let e = found.get(key); if (!e?.isConnected) { e = look(); if (e) found.set(key, e); else found.delete(key); } return e; };
  const jackOf = (inst, slot, note = false) => {      // a GAMEPAD has two at every part: its notes and its dial
    const key = `${inst.id} ${slot}${note ? ' note' : ''}`, e = once(key, () => els.get(inst.id)?.querySelector(`.out:not([hidden]) .jack[data-slot="${slot}"]${note ? '[data-note]' : ':not([data-note])'}`));
    if (!e?.parentElement.hidden) return e; found.delete(key); return null;      // a GAMEPAD shows the sockets its controller has: a cable in another one is there, but not to be seen
  };
  // the socket of a GAMEPAD next to the mouse: what a cable dropped on it is for
  const handAt = inst => { const at = j => { const r = j.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - drag.x, r.y + r.height / 2 - drag.y); }; return +[...els.get(inst.id).querySelectorAll('.out:not([hidden]) .jack[data-note]')].reduce((a, b) => (at(b) < at(a) ? b : a)).dataset.slot; };
  const portOf = (id, kind) => { const [base, part] = splitId(id); return once(`${id}:${kind}`, () => els.get(base)?.querySelector(`.jack[data-port="${part ? kind + ':' + part : kind}"]`)); };
  // which part of a module notes dropped here are for: the nearest NOTES socket
  function partAt(inst, el) {
    if (!inst.parts?.size || !isPlayable(inst.type)) return inst;
    const on = el.closest('.jack')?.dataset.port?.split(':'), at = j => { const r = j.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - drag.x, r.y + r.height / 2 - drag.y); };
    const part = on ? on[1] : [...els.get(inst.id).querySelectorAll('.jack[data-port^="notes"]')].reduce((a, b) => (at(b) < at(a) ? b : a)).dataset.port.split(':')[1];
    return part ? inst.parts.get(part) : inst;
  }
  const rowOf = id => document.querySelector(`.strip[data-row="${id}"] .jack`);
  // a knob that is put away (another drum of DRUMS is picked) has a stand-in on its panel
  const knobOf = id => { const k = once(id, () => document.querySelector(`hb-knob[param="${id}"], [data-press="${id}"]`)); if (k?.dataset.press) return k; return k?.hidden ? k.closest('.dev').querySelector(k.dataset.standin) : k?.querySelector('.knob'); };
  // which input of this device a cable is at. CROSSFADER: its left half is A, its right half B. COMBINER: the socket under the mouse, else the first free one
  const portAt = (dev, type, el) => {
    if (!hasTwo(type)) return null;
    const jack = el.closest('.jack')?.dataset.port, r = dev.getBoundingClientRect();
    if (type !== 'cross') { const all = SOCKETS[type], id = dev.dataset.id, used = new Set(studio.wires.filter(w => w[1] === id && w[0] !== drag.inst.id).map(w => w[2] ?? 'in')), to = all.includes(jack) ? jack : all.find(k => !used.has(k)) ?? all.at(-1); return to === 'in' ? null : to; }
    return jack === 'b' || (jack !== 'in' && drag.x > r.x + r.width / 2) ? 'b' : null;
  };
  const ended = (inst, port) => `${nameOf(inst)}${hasTwo(inst.type) ? ' ' + (port ?? 'a').toUpperCase() : ''}`;
  const nameOfEnd = id => (studio.inst.has(id) ? nameOf(studio.inst.get(id)) : `mixer channel ${id.slice(2)}`);

  // a VOLUME FOLLOWER hears the whole mixer channel a sound is on
  const hear = (follower, id, n = studio.rowNumber(id)) => ({ why: n ? '' : 'this sound has no mixer channel of its own', go: () => studio.hear(follower.id, id, n), done: follower.type === 'strike' ? `${id ? nameOf(studio.inst.get(id)) : `mixer channel ${n}`} strikes ${nameOf(follower)}` : eats(follower.type) ? `${nameOf(follower)} eats what ${id ? nameOf(studio.inst.get(id)) : `mixer channel ${n}`} plays` : follower.type === 'sprout' ? `${id ? nameOf(studio.inst.get(id)) : `mixer channel ${n}`} sets off ${nameOf(follower)}` : grabs(follower.type) ? `${nameOf(follower)} can grab ${id ? nameOf(studio.inst.get(id)) : `mixer channel ${n}`}` : follower.type === 'captive' ? `${id ? nameOf(studio.inst.get(id)) : `mixer channel ${n}`} whispers in ${nameOf(follower)}` : follower.type === 'industrial' ? `${id ? nameOf(studio.inst.get(id)) : `mixer channel ${n}`} burns in ${nameOf(follower)}` : follower.type === 'band' ? `${nameOf(follower)} plays along with ${id ? nameOf(studio.inst.get(id)) : `mixer channel ${n}`}` : `${nameOf(follower)} follows mixer channel ${n}` });
  // the knob of this panel that a knob cable dropped anywhere on it goes to
  function nearest(panel, { x, y }) {
    let best = null, d = Infinity;
    for (const k of panel.querySelectorAll(TURNS)) {
      if (!getParam(paramOf(k))?.canMod) continue;
      const r = (k.querySelector('.knob') ?? k).getBoundingClientRect(), far = Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y);
      if (r.width && far < d) { d = far; best = k; }
    }
    return best;
  }

  // what's under the mouse, for the cable in hand:
  // null (nothing to plug into), or { el, why ('' = it fits), go(keep), done }
  function target(el) {
    if (!el?.closest) return null;
    // a GAMEPAD's cable: on a knob it turns the knob, anywhere else on an instrument it plays it
    const { kind, inst, slot, end, only } = drag;
    if (kind === 'wire') {
      const panel = el.closest('.dev'), other = panel && studio.inst.get(panel.dataset.id), box = other && TYPES[other.type].box, jack = el.closest('.jack')?.dataset.port;
      if (end === 'from') {      // from an empty IN: which box sets it off. Its DONE, unless it's dropped right on another OUT
        if (!other) return null; if (other === inst && !jack) return null; if (!box) return { el: panel, why: 'no wire comes out of this' };
        const out = jack && box.outs[jack.slice(2)] ? jack.slice(2) : Object.keys(box.outs).at(-1);
        return { el: panel, why: '', go: () => studio.wire(other.id, out, `${inst.id}:${drag.input}`), done: `${nameOf(other)} ${out.toUpperCase()} starts ${other === inst ? 'itself again' : nameOf(inst)}` };
      }
      const strip = el.closest('.strip[data-row]');
      if (strip) {
        const b = pressed(el) ?? [...strip.querySelectorAll('[data-toggle]')].filter(pressed).map(b => { const r = b.getBoundingClientRect(); return [Math.hypot(r.x + r.width / 2 - drag.x, r.y + r.height / 2 - drag.y), b]; }).sort((a, z) => a[0] - z[0])[0]?.[1]; if (!b) return null;
        const id = b.dataset.toggle, off = id !== only && studio.wiresOf(inst.id).some(w => w[0] === drag.out && w[1] === id);
        return { el: b, why: '', off, go: () => studio.batch(() => { if (only) studio.wire(inst.id, drag.out, only, false); studio.wire(inst.id, drag.out, id, !off); }), done: `${off ? 'unplug ' : `${nameOf(inst)} ${drag.out.toUpperCase()} presses `}${describe(id)}` };
      }
      if (!other) return null;
      if (!box) return { el: panel, why: 'nothing on it a wire can press yet: try MUTE or SOLO in the mixer' };
      const into = jack && box.ins[jack.slice(2)] ? jack.slice(2) : Object.keys(box.ins)[0], to = `${other.id}:${into}`, off = to !== only && studio.wiresOf(inst.id).some(w => w[0] === drag.out && w[1] === to);
      if (other === inst && !(jack && box.ins[jack.slice(2)])) return null;      // into itself (it goes round) only right on the socket
      return { el: panel, why: '', off, go: () => studio.batch(() => { if (only) studio.wire(inst.id, drag.out, only, false); studio.wire(inst.id, drag.out, to, !off); }), done: `${off ? 'unplug ' : ''}${nameOf(inst)} ${drag.out.toUpperCase()} starts ${other === inst ? 'itself again' : nameOf(other)}` };
    }
    if (kind === 'knob') {
      const panel = el.closest('.dev, .strip');
      if (panel?.dataset.id === inst.id && !el.closest(TURNS)) return null;
      const knob = el.closest(TURNS) ?? (panel && nearest(panel, drag)), id = knob && paramOf(knob);
      if (!knob) return panel ? { el: panel, why: 'nothing on it can be moved' } : null;
      const why = id.split('.')[0] === inst.prefix ? "a device can't turn its own knobs" : getParam(id)?.canMod ? '' : "this knob can't be moved by a cable";
      if (!hasHands(inst.type)) return { el: knob, why, go: () => studio.link(inst.id, slot, id), done: describe(id) };
      const mine = studio.linksOf(inst.id).filter(l => l[0] === slot), off = mine.some(l => l[1] === id);      // one socket turns as many as you like; dropped on one it turns already, that cable comes out
      return { el: knob, why, off, go: () => studio.dial(inst.id, slot, id, !off), done: `${off ? 'unplug ' : mine.length ? 'also ' : ''}${describe(id)}` };
    }
    const dev = el.closest('.dev'), other = dev && studio.inst.get(dev.dataset.id);
    if (other && other.id === splitId(inst.id)[0]) return { el: dev, same: true, why: 'same device' };
    if (kind === 'notes') {
      if (!other) return null;
      if (only && isPlayer(other.type)) return { el: dev, why: '', go: () => { if (slot != null) studio.aimHand(inst.id, slot, only, false); else studio.aimNot(inst.id, only); if (hasHands(other.type)) studio.aimHand(other.id, handAt(other), only); else studio.aimAlso(other.id, only); }, done: `${nameOf(other)} plays ${nameOf(studio.inst.get(only))}` };
      const [player, plays] = end === 'to' ? [inst, isPlayable(other.type) ? partAt(other, el) : other] : [other, inst], had = isPlayer(player.type) ? studio.seqTargets(player.id).filter(t => t.id !== only && t !== plays).length : 0;
      const why = !isPlayer(player.type) ? 'it sends no notes' : plays.type === 'env' ? 'it hears every note already: see TRIGGERED BY' : !takesHands(player.type, plays.type) ? "it doesn't play notes" : studio.circles(player.id, plays.id) ? 'its notes would come back to it' : '';
      if (hasHands(player.type)) {
        const by = slot ?? (why ? 0 : handAt(player)), again = studio.handsOf(player.id).some(([s, t]) => s === by && t !== only && t !== plays.id);
        return { el: dev, why, go: () => studio.batch(() => { if (only) studio.aimHand(player.id, by, only, false); studio.aimHand(player.id, by, plays.id); }), done: `${TYPES[player.type].list[by].name} ${again ? 'also plays' : 'plays'} ${nameOf(plays)}` };
      }
      return { el: dev, why, go: () => (only ? studio.aimInstead(player.id, only, plays.id) : studio.aimAlso(player.id, plays.id)), done: `${nameOf(player)} ${had ? 'also plays' : 'plays'} ${nameOf(plays)}` };
    }
    const strip = el.closest('.strip[data-row]');
    if (end === 'from' && listens(inst.type)) {
      if (strip) return { el: strip, ...hear(inst, null, +strip.dataset.row.slice(2)) };
      return other ? { el: dev, ...(studio.isAudio(other.id) ? hear(inst, other.id) : { why: 'it makes no sound' }) } : null;
    }
    if (end === 'to' && other && listens(other.type)) return { el: dev, ...hear(other, inst.id) };
    if (end === 'to' && other && isMover(other.type)) return { el: dev, why: 'it takes no sound: drag one of its OUTs to a knob' };
    if (end === 'from') {
      if (!other) return null;
      return { el: dev, why: studio.whyNot(other.id, inst.id), go: keep => studio.plug(other.id, inst.id, { add: keep, port: drag.port }), done: `${nameOf(other)} → ${ended(inst, drag.port)}` };
    }
    const row = strip, bus = el.closest('[data-bus]');
    if (bus) {
      const name = bus.dataset.bus;
      return { el: bus, why: hasOuts(inst.type) ? 'it sends a sound to several places: put it behind one' : inst.type === 'combine' ? 'it brings sounds together: plug them into it' : hasTwo(inst.type) ? 'it fades between two sounds: plug them into it' : isEffect(inst.type) && !isSource(inst.type) ? '' : 'only effects go here', go: () => studio.toBus(inst.id, name), done: `${nameOf(inst)} → ${name === 'space' ? 'reverb bus' : 'master'}` };
    }
    const id = other?.id ?? row?.dataset.row;
    // an empty place in the mixer (or, with every place taken, anywhere on it): a channel of its own
    const free = !id && end === 'to' && (el.closest('.strip.cover') ?? (document.querySelector('.strip.cover') ? null : el.closest('#mixer')));
    if (free) {
      const outs = studio.outsOf(inst.id), alone = outs.length === 1 && !studio.inst.has(outs[0]) && studio.insOf(outs[0]).length === 1;
      return { el: free, why: alone ? 'it has a mixer channel of its own already' : '', go: keep => studio.batch(() => studio.plug(inst.id, studio.addChannel().id, { add: keep, only })), done: `${nameOf(inst)} → a new mixer channel` };
    }
    if (!id) return null;
    const port = other && portAt(dev, other.type, el);
    return { el: dev ?? row, why: studio.whyNot(inst.id, id), go: keep => studio.plug(inst.id, id, { add: keep, only, port }), done: `${nameOf(inst)} → ${other ? ended(other, port) : nameOfEnd(id)}` };
  }

  // ---------- plugging ----------
  // what a socket starts: its own cable, or (a plugged input) the one already in it
  function grab(jack) {
    const row = jack.closest('.strip')?.dataset.row;      // a channel of the mixer: the cable that is in it
    if (row) return { kind: 'audio', inst: studio.inst.get(studio.insOf(row).at(-1)), end: 'to', only: row };
    const { slot } = jack.dataset, [port, part] = jack.dataset.port?.split(':') ?? [], whole = studio.inst.get(jack.closest('.dev').dataset.id), inst = part ? whole.parts.get(part) : whole;
    if (slot != null) return { kind: 'note' in jack.dataset ? 'notes' : 'knob', inst, slot: +slot, end: 'to' };
    if (port === 'play') return { kind: 'notes', inst, end: 'to' };
    if (port?.startsWith('w-')) {
      const k = port.slice(2), to = `${inst.id}:${k}`; if (TYPES[inst.type].box.outs[k]) return { kind: 'wire', inst, out: k, end: 'to' };
      const by = all().findLast(i => studio.wiresOf(i.id).some(w => w[1] === to));      // the wire that is in this IN already
      return by ? { kind: 'wire', inst: by, out: studio.wiresOf(by.id).findLast(w => w[1] === to)[0], end: 'to', only: to } : { kind: 'wire', inst, input: k, end: 'from' };
    }
    if (port === 'out') return { kind: 'audio', inst, end: 'to', only: null };
    if (port === 'notes') {
      const player = all().findLast(i => isPlayer(i.type) && studio.seqTargets(i.id).includes(inst));
      return player ? { kind: 'notes', inst: player, end: 'to', only: inst.id, ...(hasHands(player.type) && { slot: studio.handsOf(player.id).findLast(h => h[1] === inst.id)[0] }) } : { kind: 'notes', inst, end: 'from' };
    }
    if (port === 'listen') return { kind: 'audio', inst, end: 'from' };
    const second = SOCKETS[inst.type]?.includes(port) && port !== 'in' ? port : null, from = studio.wires.findLast(w => w[1] === inst.id && (w[2] ?? null) === second)?.[0];
    return from ? { kind: 'audio', inst: studio.inst.get(from), end: 'to', only: inst.id } : { kind: 'audio', inst, end: 'from', port: second };
  }
  function begin(jack, e) {
    drag = { ...grab(jack), x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, armed: false };
    jack.dispatchEvent(new Event('hb-grab'));
    document.body.classList.add('patching');
    document.body.dataset.patch = drag.kind;
    const ends = drag.kind === 'wire' ? '.dev, .strip [data-toggle]' : drag.kind === 'knob' ? TURNS : drag.kind === 'audio' ? '.dev, .strip[data-row], .strip.cover, [data-bus]' : '.dev';
    for (const el of document.querySelectorAll(ends)) { const t = target(el); el.classList.toggle('canplug', !!t && !t.why); }
    document.body.style.setProperty('--held', drag.kind === 'knob' ? cableColor(drag.inst, drag.slot) : drag.kind === 'wire' ? WIRE : '#ffd23f');
    document.body.dataset.end = drag.end;
    point(null);
  }
  // show where the cable in hand would go: the target lights up, and the tag at its end says what it is
  function point(t) {
    const fits = t && !t.why && !t.same;
    document.querySelectorAll('.plughere').forEach(k => k !== t?.el && k.classList.remove('plughere'));
    if (fits) t.el.classList.add('plughere');
    drag.snap = fits && drag.kind === 'knob' ? t.el.querySelector('.knob') : null;
    tag.hidden = false;
    tag.classList.toggle('fits', !!fits); tag.classList.toggle('no', !!t?.why && !t.same);
    tag.textContent = fits ? t.done : t && !t.same ? t.why : hint();
    tag.style.transform = `translate(${Math.min(innerWidth - tag.offsetWidth - 8, drag.x + 16)}px, ${Math.min(innerHeight - 34, drag.y + 18)}px)`;
  }
  const hint = () => (drag.kind === 'wire' ? (drag.end === 'from' ? 'drop on the box that should set it off' : 'drop on a MUTE or SOLO in the mixer, or on another box') : drag.kind === 'knob' ? 'drop on a glowing knob' : drag.kind === 'notes' ? (drag.only ? 'drop on another instrument or SEQUENCER · on nothing: unplug' : drag.end === 'to' ? 'drop on a synth, SAMPLER, TEXTURE or ORCHESTRA' : 'drop on a SEQUENCER, ARPEGGIATOR or MARBLES')
    : drag.end === 'to' ? 'drop on an effect, a mixer channel, DRUMS, TEXTURE, STRIKE, VOICE RECORDER, ACCOMPANIST, DUB VOICE, INDUSTRIAL BAND, CAPTIVE or a VOLUME FOLLOWER' : listens(drag.inst.type) ? (drag.inst.type === 'strike' ? 'drop on the sound that strikes it' : drag.inst.type === 'sprout' ? 'drop on DRUMS or another sound' : drag.inst.type === 'captive' ? 'drop on the sound that should whisper' : drag.inst.type === 'industrial' ? 'drop on the sound to burn' : grabs(drag.inst.type) ? 'drop on the sound to grab from' : 'drop on the sound to follow') : 'drop on a sound');
  function finish() {
    drag = null; tag.hidden = true;
    document.body.classList.remove('patching');
    delete document.body.dataset.patch;
    document.querySelectorAll('.canplug, .plughere').forEach(k => k.classList.remove('canplug', 'plughere'));
    render();
  }
  function plug(t, keep) {
    if (t.same) return false;
    if (t.why) { say("can't plug here", t.why, 2600); return false; }
    const { kind } = drag;
    t.go(keep);
    document.dispatchEvent(new CustomEvent('hb-cable', { detail: { on: !t.off, x: drag.x } }));
    if (t.off) { say('unplugged', t.done.slice(7), 2000); return true; }
    say(keep && kind === 'audio' ? 'cable added' : 'plugged in', t.done, 2000);
    return true;
  }
  function drop() {
    const { kind, inst, slot, end, only } = drag;
    const missed = () => say('not plugged in', hint(), 3200);
    if (kind === 'wire') {
      const mine = end === 'to' ? studio.wiresOf(inst.id).filter(w => w[0] === drag.out) : [], one = only ?? (mine.length === 1 ? mine[0][1] : null);
      if (!one) return mine.length ? say('not plugged in', 'to unplug one, drag from here to what it leads to', 3200) : missed();
      studio.wire(inst.id, drag.out, one, false); document.dispatchEvent(new CustomEvent('hb-cable', { detail: { on: false, x: drag.x } }));
      return say('unplugged', one.includes(':') ? nameOf(studio.inst.get(one.split(':')[0])) : describe(one), 2000);
    }
    if (end === 'from') {
      if (!listens(inst.type) || !inst.p.from.base) return missed();
      studio.hear(inst.id, null); say('unplugged', eats(inst.type) ? `${nameOf(inst)} has nothing to eat and falls asleep` : inst.type === 'strike' ? `${nameOf(inst)} rings only when you play it` : inst.type === 'sprout' ? `${nameOf(inst)} plays by itself` : inst.type === 'captive' ? `${nameOf(inst)} whispers only its own words` : inst.type === 'industrial' ? `${nameOf(inst)} plays without you` : inst.type === 'band' ? `${nameOf(inst)} hears only the microphone` : `${nameOf(inst)} ${grabs(inst.type) ? 'grabs' : 'listens to'} the whole mix`, 2200); return;
    }
    let where = '';
    if (kind === 'knob' && hasHands(inst.type)) {
      const mine = studio.linksOf(inst.id).filter(l => l[0] === slot); if (mine.length !== 1) return mine.length ? say('not plugged in', 'to unplug one, drag from here to the knob it turns', 3200) : missed();
      studio.dial(inst.id, slot, mine[0][1], false); where = describe(mine[0][1]);
    } else if (kind === 'knob') { if (!inst.opts.links?.[slot]) return missed(); studio.link(inst.id, slot, null); }
    else if (kind === 'notes') {
      const all = slot != null ? studio.handsOf(inst.id).filter(h => h[0] === slot).map(h => studio.inst.get(h[1])) : studio.seqTargets(inst.id), one = only ?? (all.length === 1 ? all[0].id : null);
      if (!one) return all.length ? say('not plugged in', 'to unplug one, pull it out of the instrument it plays', 3200) : missed();
      if (slot != null) studio.aimHand(inst.id, slot, one, false); else studio.aimNot(inst.id, one); where = `${nameOf(studio.inst.get(one))}`;
    }
    else {
      if (!studio.unplug(inst.id, only)) return;
      if (hasOuts(inst.type) && inst.part) where = `${nameOf(inst)} is silent until you plug it in`;
      else if (inst.part) where = `${inst.label} ${inst.type === 'drums' ? 'is' : 'are'} back with the others`;
      else if (!studio.outsOf(inst.id).some(o => studio.inst.has(o))) where = `${nameOf(inst)} is on mixer channel ${studio.channelOf(inst.id).id.slice(2)}`;
    }
    document.dispatchEvent(new CustomEvent('hb-cable', { detail: { on: false, x: drag.x } }));
    say('unplugged', where, 2000);
  }
  document.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (drag?.armed) {                  // second click of click-click patching
      const t = target(e.target);
      if (t && !t.same) { e.preventDefault(); e.stopPropagation(); if (plug(t, e.shiftKey)) finish(); return; }
      finish();
      if (!e.target.closest?.('.jack')) return;
    }
    const jack = e.target.closest?.('.jack');
    if (!jack) return;
    e.preventDefault(); e.stopPropagation();
    begin(jack, e);
  }, true);
  document.addEventListener('pointermove', e => {
    if (!drag) { hot = e.target.closest?.('.dev')?.dataset.id ?? e.target.closest?.('.strip[data-row]')?.dataset.row ?? null; return; }
    Object.assign(drag, { x: e.clientX, y: e.clientY });
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true;
    const t = target(document.elementFromPoint(e.clientX, e.clientY));
    point(t);
  });
  document.addEventListener('pointerup', e => {
    if (!drag || drag.armed) return;
    if (!drag.moved) { arm(); return; }
    const t = target(document.elementFromPoint(e.clientX, e.clientY));
    if (t) plug(t, e.shiftKey); else drop();
    finish();
  });
  document.addEventListener('pointercancel', () => drag && finish());
  // a device that goes away while its cable is in hand (undo)
  studio.addEventListener('change', () => { if (drag && !studio.inst.has(drag.inst.id)) finish(); });
  // carrying a cable: the wheel scrolls the page, it doesn't turn the knob underneath
  document.addEventListener('wheel', e => { if (drag) e.stopPropagation(); }, { capture: true, passive: true });
  function arm() {
    const { kind, end } = drag;
    drag.armed = true;
    say('now click ' + (kind === 'wire' ? (end === 'to' ? 'a MUTE, a SOLO or another box' : 'the box that sets it off') : kind === 'knob' ? 'a glowing knob' : kind === 'audio' ? (end === 'to' ? 'an effect or mixer channel' : 'a sound') : end === 'to' ? 'a LEAD or other synth' : 'a SEQUENCER'), 'esc to cancel', 4000);
  }
  document.addEventListener('keydown', e => {
    if (drag && e.code === 'Escape') { finish(); e.stopImmediatePropagation(); return; }
    if (e.code !== 'Enter') return;
    const jack = e.target.closest?.('.jack'), t = drag?.armed && target(e.target);
    if (t && !t.same) { e.preventDefault(); e.stopImmediatePropagation(); if (plug(t, e.shiftKey)) finish(); }
    else if (jack) {
      e.preventDefault();
      const r = jack.getBoundingClientRect();
      begin(jack, { clientX: r.x + 40, clientY: r.y + 40 });
      arm();
    }
  }, true);

  // ---------- panels: what each socket is plugged into ----------
  const colors = new Map();             // audio cables take the light of the device they come from
  const colorOf = id => { let c = colors.get(id); if (!c) colors.set(id, (c = getComputedStyle(els.get(splitId(id)[0])).getPropertyValue('--glow').trim() || '#e8e4d8')); return c; };
  function render() {
    for (const inst of movers()) for (let s = 0; s < slotsOf(inst.type); s++) {
      const id = inst.opts.links?.[s], row = jackOf(inst, s)?.closest('.out');
      if (!row) continue;
      row.classList.toggle('plugged', !!id);
      row.style.setProperty('--cable', cableColor(inst, s));
      row.querySelector('.to').textContent = id ? [id, ...(inst.opts.fan ?? []).filter(f => f[0] === s).map(f => f[1])].map(describe).join(' + ') : 'drag to a knob';
    }
    for (const inst of movers()) els.get(inst.id)?.classList.toggle('unplugged', !inst.opts.links?.some(Boolean) && !(hasHands(inst.type) && studio.seqTargets(inst.id).length));      // its first socket asks for a cable
    for (const id of colors.keys()) if (!studio.inst.has(id)) colors.delete(id);
    for (const [id, el] of els) {
      const dest = el.querySelector('.ports .dest');
      if (!dest || !studio.inst.has(id)) continue;
      const bus = studio.busOf(id);
      dest.textContent = '→ ' + (bus ? (bus === 'space' ? 'reverb bus' : 'master') : studio.outsOf(id).map(nameOfEnd).join(' + '));
    }
  }
  studio.addEventListener('links', render);
  studio.addEventListener('change', render);

  // ---------- drawing ----------
  const bend = (a, b) => {              // hangs like a real cable: longer spans sag more
    const sag = 26 + Math.hypot(b.x - a.x, b.y - a.y) * 0.22;
    const bow = Math.max(0, 70 - Math.abs(b.x - a.x));      // straight up or down: curve out to the side, clear of the sockets
    return [a, { x: a.x - bow, y: a.y + sag }, { x: b.x - bow, y: b.y + sag }, b];
  };
  const path = (a, b) => { const [, p, q] = bend(a, b); return `M${a.x} ${a.y}C${p.x} ${p.y} ${q.x} ${q.y} ${b.x} ${b.y}`; };
  // a point on a drawn cable, u from 0 (its start) to 1 (its end)
  const along = (c, u) => {
    const [a, p, q, b] = c.pts, v = 1 - u, k0 = v * v * v, k1 = 3 * v * v * u, k2 = 3 * v * u * u, k3 = u * u * u;
    return { x: k0 * a.x + k1 * p.x + k2 * q.x + k3 * b.x, y: k0 * a.y + k1 * p.y + k2 * q.y + k3 * b.y };
  };
  // a body's plug sticks out of its socket: the cable starts at its end (data-dx, data-dy)
  // the picture may stand askew (a tilted GAMEPAD, `r` of the camera): where a point would be if it didn't
  const upright = (x, y, r) => { const X = x - innerWidth / 2, Y = y - innerHeight / 2, c = Math.cos(r), s = Math.sin(r); return [innerWidth / 2 + X * c + Y * s, innerHeight / 2 - X * s + Y * c]; };
  const spot = (x, y, dx = 0, dy = 0, fine = false) => { const c = cam(), round = fine ? v => v : Math.round; if (c?.r) [x, y] = upright(x, y, c.r); return c ? { x: round((x - c.x) / c.k + dx), y: round((y - c.y) / c.k + dy) } : { x: Math.round(x + dx * fit.k), y: Math.round(y + dy * fit.k) }; };
  // where something is. Inside a module that rests out of sight (.away) measuring would wake it: where it is on its module is kept for a second
  const kept = new WeakMap();
  const rectOf = el => {
    const dev = cam() ? null : el.closest('.dev.away'); if (!dev) return el.getBoundingClientRect();
    const d = dev.getBoundingClientRect(), now = performance.now(); let k = kept.get(el);
    if (!k || now > k.until) { const r = el.getBoundingClientRect(); kept.set(el, (k = { x: r.x - d.x, y: r.y - d.y, w: r.width, h: r.height, until: now + 1000 + Math.random() * 500 })); }
    return new DOMRect(d.x + k.x, d.y + k.y, k.w, k.h);
  };
  // Out in the place the camera moves, but the sockets stay where they are on the rack: measured about once a second, or when the rack itself moves
  const held = new WeakMap();
  const place = (el, end, dx, dy) => {
    const measure = () => { const r = rectOf(el); return spot(r.x + r.width / 2, end ? r.bottom : r.y + r.height / 2, dx, dy, !!s); }, s = still();
    if (!s) return measure();
    let k = held.get(el);
    if (!k || k.key !== s.key || k.end !== end || performance.now() > k.until || el.closest('.leaning')) { const p = measure(); held.set(el, (k = { key: s.key, end, x: p.x, y: p.y + s.scroll, until: performance.now() + 1000 + Math.random() * 500 })); }
    return { x: k.x, y: k.y - s.scroll };
  };
  // Where a wire's hand is: its finger on the lower edge of the button, from the side where there's nothing to read; off, it waits a little way off. Under the mouse it's see-through
  const buttonOf = id => once('press ' + id, () => document.querySelector(`.strip [data-toggle="${id}"]`)), reach = new Map();
  function handOn(b, on, key) {
    const r = b.getBoundingClientRect(); if (!r.width) return null;
    const row = [...b.parentElement.querySelectorAll('[data-toggle]')].filter(pressed), turn = (row.indexOf(b) * 2 < row.length - 1 ? 1 : -1) * .42, k = r.width / (b.offsetWidth || r.width);
    let s = reach.get(key); if (!s) reach.set(key, (s = { off: on ? 0 : 1, show: 1, t: performance.now() })); const t = performance.now(), dt = Math.min(100, t - s.t); s.t = t;
    s.off += ((on ? 0 : 1) - s.off) * (calm.matches ? 1 : 1 - Math.exp(-dt / 35)); if (Math.abs(s.off - (on ? 0 : 1)) < .01) s.off = on ? 0 : 1;
    const out = [-Math.sin(turn), Math.cos(turn)], far = (s.off * 6 - 1) * k, x = r.x + r.width / 2 + out[0] * far, y = r.bottom - 3 * k + out[1] * far, wrist = { x: x + out[0] * REACH * k, y: y + out[1] * REACH * k };
    const near = Math.hypot(mouse.x - (x + wrist.x) / 2, mouse.y - (y + wrist.y) / 2) < 44 * k ? .22 : 1; s.show += (near - s.show) * (1 - Math.exp(-dt / 70)); if (Math.abs(near - s.show) < .01) s.show = near;
    return { x, y, turn, wrist, k, show: s.show };
  }
  const mouse = { x: -999, y: -999 }; document.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  const centre = el => place(el, false, +(el.dataset?.dx ?? 0), +(el.dataset?.dy ?? 0));
  let inUse = new Set();                // sockets on bodies with a cable drawn in them: those show a plug
  const foot = el => place(el, true, 0, 1);
  function put(key, a, b, col, kind, src) {
    let c = drawn.get(key);
    if (cords) { if (!c) drawn.set(key, (c = { lv: 0 })); Object.assign(c, { key, a, b, col, kind, src }); return; }
    if (!c) {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', kind);
      g.innerHTML = '<path class="shade"/><path class="glow"/><path class="wire"/><path class="shine"/><circle class="plug" r="6"/><circle class="plug" r="6"/>' + (kind === 'knobs' ? '<circle class="bead" r="3.2"/>' : '');
      svg.append(g);
      svg.append(fx);                   // the sparks stay on top
      drawn.set(key, (c = { g, d: '', lv: 0, shown: -1 }));
    }
    c.src = src;
    const d = path(a, b);
    if (c.d === d && c.col === col) return;
    Object.assign(c, { d, col, pts: bend(a, b) });
    c.g.style.color = col;
    const [shade, glow, wire, shine, p0, p1] = c.g.children;
    wire.setAttribute('d', d); shine.setAttribute('d', d); shade.setAttribute('d', d); glow.setAttribute('d', d);
    p0.setAttribute('cx', a.x); p0.setAttribute('cy', a.y); p1.setAttribute('cx', b.x); p1.setAttribute('cy', b.y);
  }

  // ---------- light on the cables ----------
  // a note a player sends runs down its cable and lands at its end exactly when it's heard; a drum hit leaves the OUT
  // as it's heard. Audio cables glow as loud as what they carry, knob cables carry a bead that moves with the movement.
  // Only ever added on top: the picture never stops or waits for anything.
  const fx = document.createElementNS(NS, 'g');
  fx.setAttribute('class', 'sparks');
  svg.append(fx);
  const TRAVEL = 170, RING = 300, MOST = 64;       // ms
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let sparks = [];
  function spark(key, at, loud, lands, col, most = 1) {
    if (sparks.length >= MOST) sparks.shift().el?.remove();
    loud = Math.max(0.25, Math.min(1, loud ?? 1)) * most;
    if (cords) { sparks.push({ key, at, loud, lands }); return; }
    const el = document.createElementNS(NS, 'g');
    el.setAttribute('class', 'spark');
    el.style.color = col;
    el.innerHTML = '<circle class="ring" r="6"/><circle class="halo" r="7"/><circle class="tail" r="1.8"/><circle class="tail" r="2.6"/><circle class="core" r="2.8"/>';
    el.style.display = 'none';
    fx.append(el);
    sparks.push({ key, at, loud, lands, el });
  }
  studio.addEventListener('sent', ({ detail: { from, to, t, loud, slot } }) => spark(`${from}${slot == null ? '' : '/' + slot}>${to}`, studio.heardAt(t), loud, true, NOTES, slot == null ? 1 : 1.7));      // from a hand on a GAMEPAD: brighter, for whoever watches
  studio.addEventListener('struck', ({ detail: { from, out = from, t } }) => {
    const at = studio.heardAt(t);
    for (const [k, c] of drawn) if (c.src === out && k !== 'hand') spark(k, at, 0.7, false, c.col);
  });
  const show = (el, p, r) => { el.setAttribute('cx', p.x.toFixed(1)); el.setAttribute('cy', p.y.toFixed(1)); if (r != null) el.setAttribute('r', r.toFixed(1)); };
  let goneAt = 0;                       // everything is hidden (HIDE ALL) where the rack can't be seen from afar: they fade with it first. Before a pull-back they stay
  function light(now, dt) {
    const away = document.body.classList.contains('viewing') && !document.body.classList.contains('pulling') && !cam(); if (!away) goneAt = now;
    const hidden = document.body.classList.contains('landing') || (document.body.classList.contains('no-cables') && !drag) || (away && now - goneAt > 950);
    if (cords) { carry(now, dt, hidden); return; }
    // sparks: a note's runs before it's heard and rings at the instrument; a hit's rings at the OUT and runs after
    sparks = sparks.filter(s => {
      const c = drawn.get(s.key), run = s.lands ? (now - s.at + TRAVEL) / TRAVEL : (now - s.at) / TRAVEL, ring = (now - s.at) / RING;
      if (ring > 1 && run > 1) { s.el.remove(); return false; }
      if (!c?.pts || hidden || (run < 0 && ring < 0)) { s.el.style.display = 'none'; return true; }
      s.el.style.display = '';
      const [rim, halo, t1, t2, core] = s.el.children, moving = run >= 0 && run <= 1 && !calm.matches;
      for (const [el, back] of [[halo, 0], [t1, 0.16], [t2, 0.08], [core, 0]]) {
        el.style.display = moving && run - back >= 0 ? '' : 'none';
        if (moving) show(el, along(c, Math.max(0, run - back)));
      }
      halo.style.opacity = (0.25 + 0.3 * s.loud).toFixed(2);
      if (ring >= 0 && ring <= 1) {
        rim.style.display = '';
        show(rim, s.lands ? c.pts[3] : c.pts[0], calm.matches ? 9 : 6 + ring * (10 + 10 * s.loud));
        rim.style.opacity = ((1 - ring) * (1 - ring) * (0.45 + 0.55 * s.loud)).toFixed(2);
      } else rim.style.display = 'none';
      return true;
    });
    if (hidden) return;
    // glow: quick up, slow down (about a fifth of a second)
    const fall = Math.exp(-dt / 180), heard = new Map(), level = id => { let v = heard.get(id); if (v == null) heard.set(id, (v = studio.level(id))); return v; };
    for (const c of drawn.values()) {
      if (c.src && !c.mover) c.lv = Math.max(Math.min(1, Math.sqrt(level(c.src)) * 1.2), c.lv * fall);      // a root: quiet sounds still glow a little
      else if (c.mover) {
        const d = c.mover.dev, on = studio.running && d && c.mover.p.on?.value;
        c.lv = on ? Math.abs(d.depth?.(c.slot) ?? 0.5) * Math.min(1, Math.abs(d.out ? d.out(c.slot) : d.value)) : c.lv * fall;
        const bead = c.g.lastChild;
        bead.style.display = on && !calm.matches ? '' : 'none';
        const v = d?.out ? d.out(c.slot) : d?.value, both = c.mover.type === 'lfo' || (c.mover.type === 'drawpad' && c.slot < 2) || !!d?.both?.(c.slot);
        if (on && !calm.matches) show(bead, along(c, Math.max(0, Math.min(1, both ? (v + 1) / 2 : v))));
      }
      const q = Math.round(c.lv * 40) / 40;
      if (q !== c.shown) { c.shown = q; c.g.children[1].style.opacity = (q * 0.6).toFixed(3); }
    }
  }
  // the same for the WebGL drawing: what each cable carries, then all of them at once
  const wrap = document.getElementById('rackwrap');
  const inHand = document.getElementsByClassName('dragging');
  let scrolled = null, solid = [], solidAt = 0, solidFor = null;      // solidFor: out in the place, which still rack they were measured on
  function carry(now, dt, hidden) {
    cords.el.hidden = hidden;
    sparks = sparks.filter(s => {
      s.run = calm.matches ? -1 : s.lands ? (now - s.at + TRAVEL) / TRAVEL : (now - s.at) / TRAVEL; s.ring = (now - s.at) / RING;
      if (s.ring >= 0 && !s.told) { s.told = true; cords.nudge(s.key, s.loud, s.lands); }
      return s.ring <= 1 || (s.run >= 0 && s.run <= 1) || now < s.at;
    });
    if (hidden) { scrolled = null; return; }
    const fall = Math.exp(-dt / 90), heard = new Map(), level = id => { let v = heard.get(id); if (v == null) heard.set(id, (v = studio.level(id))); return v; };
    for (const c of drawn.values()) {
      if (c.mover) {
        const d = c.mover.dev, on = studio.running && d && c.mover.p.on?.value, both = c.mover.type === 'lfo' || (c.mover.type === 'drawpad' && c.slot < 2) || !!d?.both?.(c.slot), v = d?.out ? d.out(c.slot) : d?.value;
        c.lv = on ? Math.abs(d.depth?.(c.slot) ?? 0.5) * Math.min(1, Math.abs(v)) * .5 : c.lv * fall;
        if (hasHands(c.mover.type)) { c.stir = Math.max(on ? Math.min(1, Math.abs(v - (c.last ?? v)) * 7) : 0, (c.stir ?? 0) * Math.exp(-dt / 260)); c.last = v; c.lv = Math.max(c.lv, c.stir); }      // a hand that moves lights its cable up
        c.bead = on && !calm.matches ? Math.max(0, Math.min(1, both ? (v + 1) / 2 : v)) : null;
      } else c.lv = c.src ? Math.max(Math.min(1, Math.sqrt(level(c.src)) * 1.1), c.lv * fall) : 0;
      if (c.wire) c.lv = studio.running && studio.signals.lit(c.wire, now) ? 1 : 0;
      if (c.lv < .004) c.lv = 0;
      c.held = (c.key === 'hand' && !drag?.snap) || (!!drag && drag.kind === 'knob' && !drag.snap && c.b.x === drag.x && c.b.y === drag.y);
      c.inside = !c.held && c.kind !== 'audio row' && !(c.end instanceof Element && !wrap.contains(c.end));      // both ends on the rack: nothing of it shows beside the rack's window
    }
    // where shadows can fall: the modules and the mixer
    const small = cam();
    if (small || drag || now - solidAt > 300 || inHand.length) solidAt = 0;
    const box = wrap.getBoundingClientRect(), at = { x: wrap.scrollLeft, y: wrap.scrollTop }, shift = scrolled && !small ? { x: (scrolled.x - at.x) * fit.k, y: (scrolled.y - at.y) * fit.k } : { x: 0, y: 0 };
    scrolled = at;
    const rest = small && still();
    if (!rest || solidFor?.key !== rest.key || now - solidFor.at > 1000) {
      solidFor = rest ? { key: rest.key, at: now, y: rest.scroll } : null;
      if (!solidAt || shift.x || shift.y) { solidAt = now; solid = [...els.values(), ...document.querySelectorAll('.side .strip, .side [data-bus]')].map(e => { const r = e.getBoundingClientRect(); if (small?.r) { const [x, y] = upright(r.x + r.width / 2, r.y + r.height / 2, small.r), w = e.offsetWidth * small.k, h = e.offsetHeight * small.k; return [(x - w / 2 - small.x) / small.k, (y - h / 2 - small.y) / small.k, w / small.k, h / small.k]; } return small ? [(r.x - small.x) / small.k, (r.y - small.y) / small.k, r.width / small.k, r.height / small.k] : [r.x, r.y, r.width, r.height]; }); }
    } else if (solidFor.y !== rest.scroll) { const d = solidFor.y - rest.scroll; solid = solid.map(r => [r[0], r[1] + d, r[2], r[3]]); solidFor.y = rest.scroll; }
    cords.draw({ list: [...drawn.values()], dt, cam: small, lamp: small ? null : lamp(), solid, clip: [box.x, box.y, box.x + wrap.clientWidth * fit.k, box.bottom], top: 64, shift, sparks: sparks.filter(s => s.run >= 0 || s.ring >= 0) });
  }
  function style(modern) {
    if (modern === !!cords) return !!cords;
    for (const c of drawn.values()) c.g?.remove();
    for (const s of sparks) s.el?.remove();
    drawn.clear(); sparks = [];
    if (modern) { try { cords = createCords({ bend, calm }); document.body.append(cords.el); } catch (err) { console.warn('plain cables:', err.message); cords = null; } } else { cords.el.remove(); cords = null; }
    svg.style.display = cords ? 'none' : '';
    return !!cords;
  }

  let last = performance.now();
  function frame() {
    requestAnimationFrame(frame);
    if (!(cords && follow && cam())) turn();
  }
  function turn(now = performance.now()) {
    if (document.body.classList.contains('riding') || document.body.classList.contains('desking')) return;
    const seen = new Set(), used = new Set(), hand = drag && { x: drag.x, y: drag.y }, at = x => { if (!(x instanceof Element)) return x; if (x.dataset.plug) used.add(x); return centre(x); };
    const draw = (key, from, to, col, kind, src, mover, slot) => { if (from && to) { seen.add(key); put(key, at(from), at(to), col, kind, src); if (mover) Object.assign(drawn.get(key), { mover, slot }); if (cords) drawn.get(key).end = to; } };
    for (const inst of movers()) if (hasHands(inst.type)) for (const [s, id] of studio.linksOf(inst.id)) {
      const end = knobOf(id), key = `${inst.id}.${s}>${id}`; draw(key, jackOf(inst, s), end && foot(end), cableColor(inst, s), 'knobs', null, inst, s);
      if (cords && end) { const c = drawn.get(key); if (c) c.end = end; }
    } else for (let s = 0; s < slotsOf(inst.type); s++) {
      const id = inst.opts.links?.[s], mine = drag?.kind === 'knob' && drag.inst === inst && drag.slot === s;
      if (!id && !mine) continue;
      const end = !mine && knobOf(id);
      draw(`${inst.id}.${s}`, jackOf(inst, s), mine ? (drag.snap ? foot(drag.snap) : hand) : end && foot(end), cableColor(inst, s), 'knobs', null, inst, s);
      if (cords && end) { const c = drawn.get(`${inst.id}.${s}`); if (c) c.end = end; }
    }
    // cables to the mixer only show for the device (or row) you point at or select: every sound has one
    const picked = document.querySelector('.dev.selected')?.dataset.id;
    for (const [a, b, port] of studio.wires) {
      const row = !studio.inst.has(b);
      if (row && (cam() || ![splitId(a)[0], b].some(x => x === hot || x === picked))) continue;
      if (drag?.kind === 'audio' && drag.inst.id === a && drag.only === b) continue;       // in hand
      if (!row && ribboned(a, b)) continue;                                               // two TINY boxes side by side: ribbons.js
      draw(`${a}>${b}`, portOf(a, 'out'), row ? rowOf(b) : portOf(b, port ?? 'in'), colorOf(a), row ? 'audio row' : 'audio', a);
    }
    // what a VOLUME FOLLOWER listens to: everything plugged into that mixer channel (of a SPLITTER: the one OUT in its IN)
    for (const f of all()) if (listens(f.type) && f.p.from.base && !(drag?.inst === f && drag.end === 'from')) {
      for (const a of studio.oneOut(f.opts) || STRAIGHT.includes(f.type) && studio.inst.has(f.opts.hears?.[0]) ? [f.opts.hears[0]] : studio.insOf('ch' + f.p.from.base)) draw(`${a}~${f.id}`, portOf(a, 'out'), portOf(f.id, 'listen'), colorOf(a), 'audio listen', a);
    }
    for (const i of all()) if (hasHands(i.type)) for (const [slot, id] of studio.handsOf(i.id)) {
      if (!(drag?.kind === 'notes' && drag.inst === i && drag.only === id && drag.slot === slot)) draw(`${i.id}/${slot}>${id}`, jackOf(i, slot, true), portOf(id, 'notes') ?? portOf(id, 'listen'), NOTES, 'notes');
    }
    for (const i of all()) if (isPlayer(i.type) && !hasHands(i.type)) for (const to of studio.seqTargets(i.id)) {
      if (!(drag?.kind === 'notes' && drag.inst === i && drag.only === to.id)) draw(`${i.id}>${to.id}`, portOf(i.id, 'play'), portOf(to.id, 'notes'), NOTES, 'notes');
    }
    for (const i of all()) for (const [out, end] of studio.wiresOf(i.id)) {
      if (drag?.kind === 'wire' && drag.inst === i && drag.only === end && drag.out === out) continue;      // in hand
      const key = `${i.id}:${out}>${end}`, from = portOf(i.id, 'w-' + out);
      if (end.includes(':')) { const [to, into] = end.split(':'); draw(key, from, portOf(to, 'w-' + into), WIRE, 'wire'); }
      else if (!cam()) { const b = buttonOf(end), h = b && handOn(b, studio.running && studio.signals.lit(`${i.id}:${out}`, now), key); if (h) { draw(key, from, h.wrist, WIRE, 'wire'); const c = drawn.get(key); if (c) { c.hand = h; c.end = b; } } }      // the mixer stays behind when the rack goes out
      const c = drawn.get(key); if (c) c.wire = `${i.id}:${out}`;
    }
    if (drag?.kind === 'wire') {
      const tip = { x: drag.x, y: drag.y }, h = drag.end === 'to' && { ...tip, turn: 0, wrist: { x: tip.x, y: tip.y + REACH }, k: 1, show: 1 };
      draw('hand', portOf(drag.inst.id, 'w-' + (drag.out ?? drag.input)), h ? h.wrist : hand, WIRE, 'wire'); const c = drawn.get('hand'); if (c) { c.hand = h || null; c.wire = drag.out ? `${drag.inst.id}:${drag.out}` : null; }
    }
    else if (drag?.kind === 'knob' && hasHands(drag.inst.type)) draw('hand', jackOf(drag.inst, drag.slot), drag.snap ? foot(drag.snap) : hand, cableColor(drag.inst, drag.slot), 'knobs');
    else if (drag && drag.kind !== 'knob') {
      const { kind, inst, end } = drag, mine = kind === 'audio' ? (end === 'to' ? 'out' : listens(inst.type) ? 'listen' : drag.port ?? 'in') : end === 'to' ? 'play' : 'notes';
      draw('hand', kind === 'notes' && drag.slot != null ? jackOf(inst, drag.slot, true) : portOf(inst.id, mine), hand, kind === 'audio' ? colorOf(inst.id) : NOTES, kind);
    }
    for (const [k, c] of drawn) if (!seen.has(k)) { c.g?.remove(); drawn.delete(k); }
    if (!drag && document.body.classList.contains('no-cables')) used.clear();
    const tell = (jack, on) => jack.dispatchEvent(new CustomEvent('hb-plug', { bubbles: true, detail: on }));
    for (const j of used) if (!inUse.has(j)) tell(j, true);
    for (const j of inUse) if (!used.has(j)) tell(j, false);
    inUse = used;
    light(now, Math.min(100, now - last)); last = now;
  }
  style(true);
  follow?.(() => cords && turn());
  requestAnimationFrame(frame);
  render();
  // START: current runs through every cable, from where it starts, `delayOf(module's element)` ms from now
  function current(delayOf) {
    if (calm.matches || !cords) return;
    const now = performance.now();
    for (const [key, c] of drawn) {
      if (key === 'hand' || sparks.length >= MOST) continue;
      const over = c.a && document.elementFromPoint(c.a.x, c.a.y)?.closest?.('.dev, .strip');
      sparks.push({ key, at: now + (delayOf(over) ?? 450), loud: .9, lands: false });
    }
  }
  return { render, style, current, arrive: plugged => cords?.arrive(plugged), get cords() { return cords; } };
}
