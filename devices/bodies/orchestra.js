// ORCHESTRA: a stage in a box by Casa Lumen. The plates under the stage say who the knobs and the keyboard are for: a section, or everyone.
// Move over the players to hear them, on the beat (HAND ON); with HOVER PLAYS off only while the button is down. Click one to lock them in: they hold their note or come back by themselves (CLICK)
// until they're clicked again. What they play and when is in devices/orchestra.js (touch, lock). Drag the conductor up and down to swell everybody.
// Below it: what shapes the section that is picked, and a mixing desk with a strip for each (two plug-ins, level, left / right); the one
// under EVERYONE is for the whole orchestra. SOUNDS LIKE sets all of it at once (TEMPLATES).
// The stage and the players are pictures ("extras" in layout.json); who sits where is in there too. Players light up and bow when they really play.
import { makeBody } from './body.js';
import { number, place, raised } from './names.js';
import { frames } from './grundwerk.js';
import { SECTIONS, WAYS, MADE_OF, STRUCK_OF, TEMPLATES, CLICKS, CROWD, BEATS, ROUNDS, template } from '../orchestra.js';
import { PLUGINS, PLUGIN_NAMES } from '../plugins.js';

const PARTS = Object.keys(SECTIONS), SECTION_KNOBS = ['How', 'Players', 'Bow', 'Vib', 'Tone', 'Oct', 'Real', 'Made', 'Size', 'Slow', 'Loose'], KIN = ['Players', 'Vib', 'Made'];      // KIN: only means the same for sections of one kind
const pictures = Object.fromEntries(['stage', 'players', 'band', 'winds'].map(f => { const img = new Image(); img.src = new URL(`orchestra/${f}.webp`, import.meta.url).href; return [f, img]; }));
// where the bow crosses the strings, from a player's foot, how it lies (an angle) and how long it is
const BOWS = { violin: { x: 13, y: -38, a: 1.05, long: 30 }, viola: { x: 16, y: -35, a: 1.1, long: 31 }, cello: { x: -8, y: -23, a: 0.1, long: 34 }, bass: { x: -7, y: -23, a: 0.06, long: 36 } };
// percussion and keys: where a hand is and where its stick lands, from the player's foot
const STICKS = { timpani: [[-11, -27, -23, -20], [11, -27, 22, -20]], bells: [[20, -50, 15, -56]], bassdrum: [[-6, -16, 5, -24]], gong: [[-8, -22, 6, -31]], glockenspiel: [[-9, -27, -11, -16], [9, -27, 12, -16]] };
const PLUCK = WAYS.indexOf('plucked'), SHORT = WAYS.indexOf('short'), TREMBLE = WAYS.indexOf('trembling');

export default await makeBody('orchestra', [36, 27], {
  extra: (L, n, q) => `<div class="hall" role="application" tabindex="0" aria-label="the orchestra on its stage: arrows pick a player, enter locks them in or lets them go" style="${place(L.stage)}" title="move over the players to play them · click to hold, click again to let go · drag the conductor up and down"><canvas></canvas></div><button class="letgo" style="left:42px;top:356px" title="everybody who is locked in stops" hidden></button><button class="letgo hovers" data-toggle="${q('hover')}" style="right:42px;top:356px" title="players sound as the mouse moves over them. Off: only while you hold the button">hover plays</button>
    ${L.windows.map(w => `<select class="plugin win" data-win="${w.id}" aria-label="${w.id === 'beat' ? 'what you play by hand lands on' : 'a click on a player'}" title="${w.id === 'beat' ? 'what you play by hand on the stage waits for the next beat. free: at once' : 'what a click on a player does, until you click them again'}" style="${place(w)}">${w.id === 'beat' ? Object.keys(BEATS).map((o, i) => `<option value="${i}">${o}</option>`).join('') : [4, 0, 1, 2, 3].map(i => `<option value="${i}">${i === 4 ? 'holds the note' : 'every ' + Object.keys(ROUNDS)[i]}</option>`).join('')}</select>`).join('')}
    ${L.keys.map(k => `<button class="who" data-who="${k.id}" title="${k.id ? `the knobs and the keyboard are for the ${k.label}` : 'the knobs and the keyboard are for all sections together'}" style="${place(k)};${raised(L, 6)}">${k.label}</button>${k.join ? `<button class="join" data-toggle="${q(PARTS[k.id - 1] + 'Join')}" aria-label="${k.label} with everyone" title="${k.label}: play along when everyone plays. Off: only with their own cable or plate" style="${place({ x: k.join - 5, y: k.y, w: 16, h: k.h })};${raised(L, 5)}"></button>` : ''}`).join('')}
    <span class="whose" style="left:60px;top:482px"></span><span class="whose made" style="left:506px;top:482px"></span>
    ${L.slots.map(s => `<select class="plugin" data-slot-of="${q(s.id)}" aria-label="${s.id.startsWith('all') ? 'whole orchestra' : SECTIONS[s.id.slice(0, -3)].label}: plug-in ${s.id.at(-1)}" style="${place(s)}">${PLUGIN_NAMES.map((name, i) => `<option value="${i}">${i ? name : '· · ·'}</option>`).join('')}</select>`).join('')}
    <select class="plugin like" data-like aria-label="sounds like" title="a whole orchestra to start from: sets players, shaping and plug-ins of every section. Ctrl+Z brings yours back" style="${place(L.like)}"><option value="" hidden>your own</option>${Object.keys(TEMPLATES).map(t => `<option>${t}</option>`).join('')}</select>
    ${WAYS.map((w, i) => { const q = L.knobs[0], left = i < 2, high = i === 1 || i === 2; return `<span class="option" data-way="${i}" style="left:${q.x + (left ? -26 : 26)}px;top:${q.y + (high ? -17 : 17)}px;transform:translate(${left ? -100 : 0}%,-50%)">${w}</span>`; }).join('')}
    ${number('ORCHESTRA', n, 'right:32px;top:40px')}`,
  mount(el, inst, host, L, pickKnobs) {
    const { p } = inst, hall = el.querySelector('.hall'), canvas = hall.firstChild, c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const { w: W, h: H } = L.stage, { cell: [CW, CH], foot: [FX, FY], players: KINDS, looks: LOOKS } = L.sheet, { cell: [BW, BH], foot: [BX, BY], players: BAND } = L.band, WIND = L.winds, winds = s => WIND.players.includes(s.who), tilt = L.hall.tilt * Math.PI / 180, sin = Math.sin(tilt), cos = Math.cos(tilt);
    const on = (x, deep, up) => [W / 2 + x, L.hall.front - deep * sin - up * cos];
    const { tiers, wide, centre } = L.hall, seatAt = (r, a) => on(r * wide * Math.cos(a * Math.PI / 180), centre + r * Math.sin(a * Math.PI / 180), Math.max(0, ...tiers.filter(([q]) => q < r).map(q => q[1])));
    // everybody, the back rows first
    const seats = PARTS.flatMap(part => {
      const count = {};
      return L.seats[part].map(([who, r, a], i) => { const [x, y] = seatAt(r, a), nth = count[who] = (count[who] ?? -1) + 1; return { part, who, nth, i, x, y, struck: !!SECTIONS[part].struck, hits: 0, look: (i * 2 + (who === 'viola' || who === 'bass' || who === 'trumpet')) % LOOKS, glow: 0, turn: i * 1.7 }; });
    }).sort((a, b) => a.y - b.y);
    const crew = {}; for (const s of seats) crew[s.who] = (crew[s.who] ?? 0) + 1;
    // clicking along a section goes up the scale, from its left to its right
    for (const part of PARTS) if (!SECTIONS[part].struck) seats.filter(s => s.part === part).sort((a, b) => a.x - b.x).forEach((s, i, all) => { s.step = part === 'low' ? all.length - 1 - i : i; });

    // ---------- who the knobs and keys are for ----------
    let shown = Math.max(0, p.keys.base - 1), moving = false;
    const plates = [...el.querySelectorAll('.who')], ways = [...el.querySelectorAll('[data-way]')], whose = el.querySelector('.whose'), made = el.querySelector('.made'), stuff = part => { const i = p[part + 'Made'].base; return i ? `, of ${(SECTIONS[part].struck ? STRUCK_OF : MADE_OF)[i]}` : ''; };
    const way = () => {
      const part = PARTS[shown], { struck, ways: words = WAYS, of, label } = SECTIONS[part];
      made.textContent = !p.keys.base ? '' : inst.dev?.parts[part]?.loading === 'on its way' ? 'fetching the recordings…' : p[part + 'Real'].base < 0.02 ? 'made here' + stuff(part) : `${p[part + 'Real'].base > 0.98 ? 'recorded' : 'recorded and made here'}${p[part + 'Real'].base > 0.98 ? '' : stuff(part)}`;
      ways.forEach((o, i) => { o.textContent = words[i]; o.classList.toggle('picked', i === p[part + 'How'].base); });
      whose.textContent = !p.keys.base ? 'all sections together' : struck ? `${label} · ${p[part + 'Players'].option}` : label;
    };
    PARTS.forEach(part => { if (SECTIONS[part].struck) for (const [id, text] of [['Players', 'who'], ['Bow', 'touch'], ['Vib', 'ring']]) el.querySelector(`hb-knob[param="${p[part + id].id}"] .lbl`).textContent = text; });
    const choose = () => {
      const k = p.keys.base;
      shown = Math.max(0, k - 1);
      pickKnobs(shown);
      plates.forEach(b => { b.setAttribute('aria-pressed', +b.dataset.who === k); });
      way(); drawn = '';
    };
    plates.forEach(b => b.addEventListener('click', () => p.keys.set(+b.dataset.who, 'ui')));
    // with EVERYONE picked, a knob takes the other sections along: they keep their distance to each other
    for (const id of SECTION_KNOBS) PARTS.forEach((part, i) => {
      const q = p[part + id]; let was = q.base;
      inst.unsubs.push(q.on((_, __, src) => {
        const d = q.base - was; was = q.base;
        if (['How', 'Players', 'Real', 'Made'].includes(id)) way();
        if (id === 'Made' && src === 'ui' && !moving && d && p[part + 'Real'].base > 0.7) host.say?.('mostly recorded now', 'turn REAL down to hear what it is made of');
        if (moving || p.keys.base || i !== shown || (src && src !== 'ui' && src !== 'reset') || (!d && src !== 'reset')) return;
        moving = true;
        for (const other of PARTS) if (other !== part && (SECTIONS[other].struck === SECTIONS[part].struck || !KIN.includes(id))) { const o = p[other + id]; if (src === 'reset') o.reset(); else o.set(id === 'How' ? q.base : o.base + d, 'ui'); }
        moving = false;
      }));
    });
    // ---------- the desk ----------
    for (const k of L.knobs) if (k.label && !k.each) el.querySelector(`hb-knob[param="${p[k.id].id}"] .lbl`).textContent = k.label;
    el.querySelectorAll('.plugin').forEach(box => { box.addEventListener('keydown', e => { if (e.code !== 'Escape') e.stopPropagation(); }); box.addEventListener('pointerdown', e => e.stopPropagation()); });
    for (const s of L.slots) {
      const box = el.querySelector(`[data-slot-of="${p[s.id].id}"]`), q = p[s.id], of = id => el.querySelector(`hb-knob[param="${p[s.id.replace('Fx', id)].id}"]`), [amount, shape] = [of('Amt'), of('Set')];
      const show = () => { const kind = PLUGINS[q.option]; box.value = q.base; box.classList.toggle('used', !!kind); for (const k of [amount, shape]) k.classList.toggle('idle', !kind); box.title = kind ? `SHAPE: ${kind[1]}` : 'plug an effect in here'; };
      box.addEventListener('change', () => { q.set(+box.value, 'ui'); box.blur(); });
      inst.unsubs.push(q.on(show)); show();
    }
    for (const { id } of L.windows) { const box = el.querySelector(`[data-win="${id}"]`), show = () => { box.value = p[id].base; }; box.addEventListener('change', () => { p[id].set(+box.value, 'ui'); box.blur(); }); inst.unsubs.push(p[id].on(show)); show(); }
    const like = el.querySelector('.like'), all = Object.keys(TEMPLATES).map(name => [name, Object.entries(template(name, p))]); let asking = 0;
    const which = () => { asking = 0; like.value = all.find(([, want]) => want.every(([id, v]) => Math.abs(p[id].base - v) < 0.004))?.[0] ?? ''; };
    like.addEventListener('change', () => {
      moving = true; try { for (const [id, v] of all.find(([name]) => name === like.value)[1]) p[id].set(v, 'ui'); } finally { moving = false; }
      way(); host.say?.(like.value, host.conductor ? '' : 'ctrl+z brings yours back'); like.blur();
    });
    for (const [id] of all[0][1]) inst.unsubs.push(p[id].on(() => { if (!asking) asking = setTimeout(which, 120); }));
    inst.unsubs.push(() => clearTimeout(asking)); which();
    // a section's knob that is put away has its plate as a stand-in, for cables
    el.querySelectorAll('hb-knob').forEach(k => { const id = k.getAttribute('param').split('.').pop(), r = PARTS.findIndex(t => id.startsWith(t) && SECTION_KNOBS.includes(id.slice(t.length))); if (r >= 0) k.dataset.standin = `.who[data-who="${r + 1}"]`; });

    // ---------- playing it by hand ----------
    const [, podium] = on(0, centre, 11), arms = () => podium - 34;
    const at = e => { const b = hall.getBoundingClientRect(); return [(e.clientX - b.x) / b.width * W, (e.clientY - b.y) / b.height * H]; };
    const baton = ([x, y]) => Math.abs(x - W / 2) < 44 && y > podium - 76;
    const near = ([x, y]) => { let best = null, far = 1; for (const s of seats) { const d = Math.hypot(x - s.x, (y - s.y + 28) * 0.8) / (s.struck ? 44 : 34); if (d < far) { far = d; best = s; } } return best; };
    let hand = null, over = null;                        // over: who the mouse (or the keyboard) points at
    const locked = s => (inst.opts.locked ?? []).some(l => l[0] === s.part && l[1] === s.i), by = s => ({ who: s.who, seat: s.i });
    // on a harp or a row of bells it matters where
    const place_ = (s, x) => { const k = CLICKS[s.who], steps = k?.steps ?? [0, 1, 2, 3, 4, 5, 6, 7]; return k ? steps[Math.max(0, Math.min(steps.length - 1, Math.floor(((x - s.x) / k.wide + 0.5) * steps.length)))] : s.step ?? 0; };
    const lift = () => { if (hand?.arp) host.lift(hand.arp, 'click'); inst.dev?.touch(null); if (hand) hand.arp = hand.x = null; };
    const play = (s, x) => {
      const step = s && place_(s, x); if (!s || (s === hand.seat && step === hand.step)) return;
      const run = s === hand.seat && s.struck; if (hand.seat) hand.moved = true;
      hand.seat = s; hand.step = step;
      if (locked(s)) { lift(); return; }                 // they play already
      const part = inst.parts.get(s.part), hz = inst.dev.pitch({ part: s.part, who: s.who, step });
      if (host.arpFor(part)) { lift(); hand.arp = part; part.dev.hand = by(s); host.press(part, 'click', hz); return; }      // an ARPEGGIATOR has a beat of its own
      if (hand.arp) lift();
      host.dispatchEvent(new CustomEvent('press', { detail: { type: inst.type, hz } }));
      inst.dev.touch(hand.x = { part: s.part, ...by(s), step, run });
    };
    const toggle = (s, step, x) => {
      if (locked(s)) { inst.dev.free(s.part, s.i); host.say(s.who, 'let go', 1200); }
      else if ((inst.opts.locked ?? []).filter(l => l[0] === s.part).length >= CROWD) { lift(); host.say(`${SECTIONS[s.part].label}: ${CROWD} locked in`, 'let somebody go first', 2200); return; }
      else { inst.dev.lock(x ?? { part: s.part, ...by(s), step }); host.say(`${s.who} locked in`, `${p.round.option !== 'hold' ? 'again every ' + p.round.option : inst.dev.parts[s.part].brief ? 'again every bar' : 'holds the note'} · click again to let go`, 1800); }
      host.dispatchEvent(new Event('links'));
    };
    hall.addEventListener('pointerdown', e => {
      if (e.button) return;
      const q = at(e);
      if (baton(q)) { let_go(); hand = { id: e.pointerId, y: q[1], from: p.conduct.norm }; }
      else {
        const s = near(q); if (!s) return;
        p.keys.set(PARTS.indexOf(s.part) + 1, 'ui');
        if (!inst.on()) { host.say('press space', 'to start'); return; }
        // who is sounding under the mouse goes on sounding
        hand = Object.assign(hand ?? { seat: null }, { id: e.pointerId, play: true, hover: false, moved: false, since: performance.now() }); play(s, q[0]); hand.moved = false;
      }
      hall.setPointerCapture(e.pointerId); e.preventDefault();
    });
    hall.addEventListener('pointermove', e => {
      const q = at(e), lead = !hand?.play && (hand != null || baton(q));
      hall.classList.toggle('conducts', lead); over = lead ? null : near(q);
      // nothing pressed: whoever the mouse is over plays, and stops when it's over nobody
      if ((!hand || hand.hover) && !e.buttons && p.hover.base && inst.on()) {
        if (over) { hand ??= { play: true, hover: true, seat: null }; hand.id = e.pointerId; play(over, q[0]); } else let_go();
        return;
      }
      if (hand?.id !== e.pointerId) return;
      if (hand.play) play(near(q), q[0]); else p.conduct.setNorm(Math.max(0, Math.min(1, hand.from + (hand.y - q[1]) / (e.shiftKey ? 900 : 180))), 'ui');
    });
    hall.addEventListener('pointerleave', () => { over = null; if (hand?.hover) let_go(); });
    // a short click locks a player in, or lets them go
    hall.addEventListener('pointerup', () => {
      if (!hand?.play || hand.moved || !inst.on() || performance.now() - hand.since > 450) return;
      const { seat, step, x, arp } = hand; if (arp) lift();
      toggle(seat, step, x);
    });
    const up = e => { if (hand?.hover) return; if (e.type === 'pointerup' && hand?.play && p.hover.base && hall.matches(':hover')) hand.hover = true; else let_go(); };
    const let_go = () => { if (hand) lift(); hand = null; };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) hall.addEventListener(ev, up);
    inst.unsubs.push(p.hover.on(v => { if (!v && hand?.hover) let_go(); }));
    hall.addEventListener('keydown', e => {
      const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (go) {
        // the nearest one that way
        const from = over ?? { x: W / 2, y: H / 2 }; let best = null, far = Infinity;
        for (const s of seats) { const x = s.x - from.x, y = s.y - from.y, along = x * go[0] + y * go[1], off = Math.abs(x * go[1]) + Math.abs(y * go[0]); if (s !== over && along > 3 && along + off * 2 < far) { far = along + off * 2; best = s; } }
        over = best ?? over; if (over) host.say(over.who, locked(over) ? 'locked in · enter lets go' : 'enter locks them in', 1400);
      } else if (e.code === 'Enter' && over && !e.repeat) { if (inst.on()) toggle(over, over.step ?? 0); else host.say('press space', 'to start'); } else return;
      e.preventDefault(); e.stopPropagation();
    });
    hall.addEventListener('blur', () => { over = null; });
    const letgo = el.querySelector('.letgo:not(.hovers)'); let count = 0;
    letgo.addEventListener('click', () => { if (inst.dev) inst.dev.free(); else delete inst.opts.locked; host.dispatchEvent(new Event('links')); letgo.blur(); });
    inst.unsubs.push(let_go);

    // ---------- the picture ----------
    let seen = true, drawn = '', time = 0, beat = 0, loading = false;
    const eye = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; }); eye.observe(hall); inst.unsubs.push(() => eye.disconnect());
    inst.unsubs.push(p.keys.on(choose)); choose();
    const level = Object.fromEntries(PARTS.map(k => [k, 0])), buf = new Float32Array(512);
    function listen(dt) {
      let any = 0;
      for (const k of PARTS) {
        const m = inst.on() ? inst.dev.parts[k].meter : null; let e = 0;
        if (m) { m.getFloatTimeDomainData(buf); for (const x of buf) e += x * x; }
        const v = Math.min(1, Math.sqrt(e / buf.length) * 5) ** 0.6; level[k] += (v - level[k]) * (1 - Math.exp(-dt / (v > level[k] ? 0.03 : 0.25)));
        any = Math.max(any, level[k]);
      }
      return any;
    }
    inst.level = () => Math.max(...Object.values(level));
    // how many of them take part: at the section's usual size everyone does
    const picked = s => { const of = SECTIONS[s.part].of[p[s.part + 'Players'].value]; return !of || of === s.who; };
    const seated = s => s.struck ? (picked(s) ? 1 : 0) : Math.max(1, Math.round(crew[s.who] * Math.min(1, p[s.part + 'Players'].value / SECTIONS[s.part].players)));
    // who plays which note now: the notes are shared out among those who play that instrument
    function busy(s, now) {
      if (!inst.on()) return null;
      const notes = inst.dev.parts[s.part].notes.filter(n => n.ins === s.who && (n.seat == null || n.seat === s.i) && n.t <= now && now < n.end + 0.08).slice(-4);
      if (!notes.length) return null;
      if (s.struck) return notes.at(-1);
      const own = notes.findLast(n => n.seat != null); if (own) return own;
      const share = seated(s);
      return s.nth < share ? notes[s.nth % notes.length] : null;
    }
    function bow(s, note, now) {
      const b = BOWS[s.who], len = b.long; let off = -0.1;
      if (note && note.how !== PLUCK && !calm.matches) {
        const age = now - note.t, stroke = 1.3 + (s.nth % 3) * 0.02;
        off = note.how === SHORT ? 0.34 - 0.6 * Math.min(1, age / 0.16) : note.how === TREMBLE ? 0.1 * Math.sin(now * 62 + s.turn) - 0.2 : 0.4 * Math.cos((age + s.turn * 0.012) / stroke * Math.PI);
      }
      if (note?.how === PLUCK || (!note && p[s.part + 'How'].value === PLUCK)) return;      // the bow is put down
      c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.translate(off * len, 0); c.lineCap = 'round';
      c.strokeStyle = '#f6ecd6'; c.lineWidth = 1; c.beginPath(); c.moveTo(-len / 2, 1.2); c.lineTo(len / 2, 1.2); c.stroke();
      c.strokeStyle = '#4c1d10'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-len / 2, 0); c.quadraticCurveTo(0, -1.4, len / 2, 0); c.stroke();
      c.restore();
    }
    // sticks come down as the note sounds, the hands take turns
    function sticks(s, note, now) {
      if (note && note !== s.was) { s.was = note; s.hits++; }
      const all = STICKS[s.who]; if (!all) return;
      all.forEach(([hx, hy, tx, ty], i) => {
        const age = s.was ? now - s.was.t : 9, mine = all.length < 2 || s.hits % all.length === i, up = calm.matches ? 0.6 : note?.how === 3 ? Math.abs(Math.sin(now * 20 + i * Math.PI / 2)) : mine ? 1 - Math.exp(-Math.max(0, age) / 0.1) : 1;
        const x = tx + (hx < 0 && all.length < 2 ? -5 : 0) * up, y = ty - 11 * up;
        c.lineCap = 'round'; c.strokeStyle = '#ecd3a0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(x, y); c.stroke();
        c.fillStyle = s.who === 'glockenspiel' || s.who === 'bells' ? '#7a3320' : '#fff6e4'; c.beginPath(); c.arc(x, y, s.who === 'glockenspiel' ? 2 : s.who === 'gong' || s.who === 'bassdrum' ? 4 : 2.9, 0, 7); c.fill();
      });
    }
    const wind = s => { const [w, h] = WIND.cell; c.drawImage(pictures.winds, (WIND.players.indexOf(s.who) * WIND.looks + s.look % WIND.looks) * w * 2, 0, w * 2, h * 2, -WIND.foot[0], -WIND.foot[1], w, h); };
    const person = i => c.drawImage(pictures.players, i * CW * 2, 0, CW * 2, CH * 2, -FX, -FY, CW, CH);
    function conductor(now, any) {
      const v = p.conduct.value, swing = calm.matches ? 0 : any * 0.16 * Math.sin(beat * Math.PI), lift = -0.35 + 1.15 * v;
      c.save(); c.translate(W / 2, podium);
      c.fillStyle = 'rgba(40,10,10,.35)'; c.beginPath(); c.ellipse(4, 1, 15, 6, 0, 0, 7); c.fill();
      for (const side of [1, -1]) {
        c.save(); c.translate(side * 7, -27); c.scale(side, 1); c.rotate(-lift - swing * side);
        c.drawImage(pictures.players, 13 * CW * 2, 0, (side > 0 ? 88 : 64) * 2, CH * 2, -FX, -FY + 46 * cos, side > 0 ? 88 : 64, CH); c.restore();
      }
      person(12); c.restore();
    }
    frames(inst, dt => {
      const crowd = inst.opts.locked?.length ?? 0; if (crowd !== count) { count = crowd; letgo.hidden = !crowd; letgo.textContent = `${crowd} locked in · let go`; }
      if (!seen || !pictures.players.complete || !pictures.stage.complete || !pictures.band.complete || !pictures.winds.complete) return;
      const busyLoading = PARTS.some(k => inst.dev?.parts[k]?.loading === 'on its way'); if (busyLoading !== loading) { loading = busyLoading; way(); }
      const any = listen(dt), now = inst.on() ? inst.dev.ac.currentTime : 0, ratio = Math.min(3, Math.max(1, devicePixelRatio || 1));
      time += dt; beat = inst.on() ? host.position(now) / 4 : 0;
      let awake = any > 0.01 || hand != null;
      for (const s of seats) {
        s.note = busy(s, now);
        const goal = s.note ? 0.35 + 0.65 * level[s.part] : hand?.seat === s ? 0.3 : 0; s.glow += (goal - s.glow) * (1 - Math.exp(-dt / (goal > s.glow ? 0.03 : 0.2)));
        if (s.glow > 0.01) awake = true; else s.glow = 0;
      }
      const state = awake ? '' : [over?.x, over?.y, JSON.stringify(inst.opts.locked ?? 0), p.conduct.value, p.keys.base, ratio, ...PARTS.flatMap(k => [p[k + 'How'].value, p[k + 'Players'].value])].join();
      if (state && state === drawn) return;                  // nobody moves: the picture stays as it is
      drawn = state;
      if (canvas.width !== Math.round(W * ratio)) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
      c.setTransform(ratio, 0, 0, ratio, 0, 0); c.imageSmoothingQuality = 'high';
      c.drawImage(pictures.stage, 0, 0, W, H);
      // light on the floor: warm where somebody plays
      c.globalCompositeOperation = 'lighter';
      for (const s of seats) if (s.glow) { c.save(); c.translate(s.x, s.y); c.scale(1, 0.5); const g = c.createRadialGradient(0, 0, 4, 0, 0, 46); g.addColorStop(0, `rgba(255,190,90,${(s.glow * 0.5).toFixed(3)})`); g.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = g; c.fillRect(-46, -46, 92, 92); c.restore(); }
      c.globalCompositeOperation = 'source-over';
      // a ring round the feet: gold for who is locked in, thin for who the mouse points at
      for (const s of seats) {
        const on = locked(s); if (!on && s !== over) continue;
        const pulse = on && s.note && !calm.matches ? Math.exp(-(now - s.note.t) / 0.25) : 0, r = (s.struck ? 34 : 19) + 5 * pulse;
        c.lineWidth = on ? 2.4 + 1.6 * pulse : 1.2; c.strokeStyle = on ? '#ffc54a' : 'rgba(255,240,210,.65)'; c.beginPath(); c.ellipse(s.x, s.y - 1, r, r * 0.42, 0, 0, 7); c.stroke();
        if (on) { c.fillStyle = `rgba(255,197,74,${(0.18 + 0.3 * pulse).toFixed(2)})`; c.fill(); }
      }
      for (const s of seats) {
        const q = s.note, plays = s.nth < seated(s) || !!q || locked(s), kick = q && !calm.matches ? Math.exp(-(now - q.t) / 0.09) : 0;
        const sway = calm.matches || !s.glow ? 0 : s.glow * 0.06 * Math.sin(time * 2.1 + s.turn);
        c.save(); c.translate(s.x, s.y);
        c.fillStyle = 'rgba(50,16,8,.34)'; c.beginPath(); c.ellipse(4, s.struck ? -3 : 1, s.struck ? 36 : 15, s.struck ? 9 : 6.5, 0, 0, 7); c.fill();
        c.rotate(s.struck ? sway * 0.3 : sway); c.translate(0, -2.4 * kick * (s.struck || q?.how === PLUCK || q?.how === SHORT ? 1 : 0.5));
        c.filter = s.glow ? `brightness(${(1 + s.glow * 0.4).toFixed(2)})` : plays ? 'none' : 'brightness(.6) saturate(.7)';
        if (s.struck) c.drawImage(pictures.band, BAND.indexOf(s.who) * BW * 2, 0, BW * 2, BH * 2, -BX, -BY, BW, BH); else if (winds(s)) wind(s); else person(KINDS.indexOf(s.who) * LOOKS + s.look);
        c.filter = 'none';
        if (s.struck) sticks(s, q, now); else if (plays && !winds(s)) bow(s, q, now);
        c.restore();
      }
      conductor(now, any);
    });
  },
});
