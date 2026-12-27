// THE SHELF AS A SONG: PLAY on the jar shelf goes through the jars from left to right, each once, at its own speed. The rack is quiet meanwhile
// (studio.singing: its clock rests and its volume is down), but everything behind the volume knob is the same: meters, place, REC.
// Each jar hands over exactly at its end. What rings on (jar.tail, made by refill.js from the rack it holds) plays over the start of the next one.
// The list is read again at every join, so jars can be moved, copied or changed while it plays. At the end of the row all of it stops.
const EDGE = 0.006, AHEAD = 0.5, LEAD = 0.25;      // s: fade at a join, how early the next one is handed over, before the first one

// jars() → the shelf as it is now; now(id | null) is told as one is heard; power(on): the rack's own switch
export function createSong({ studio, jars, now, power, say }) {
  let song = null;
  const bufs = new Map();      // recordings unpacked: the one that plays and the next
  const bring = id => {
    if (!bufs.has(id)) bufs.set(id, studio.samples.get(id).then(s => { if (!s) return null; const b = studio.ac.createBuffer(2, s.l.length, s.rate); b.copyToChannel(s.l, 0); b.copyToChannel(s.r, 1); return b; }).catch(() => null));
    return bufs.get(id);
  };
  // who comes after this one; if it has been taken away, whoever stands in its place now
  const next = s => { const list = jars(), i = list.findIndex(j => j.id === s.id); return i < 0 ? [list[s.at], s.at] : [list[i + 1], i + 1]; };
  function sound(s, buf, t, { from = EDGE, to = null } = {}) {
    const src = studio.ac.createBufferSource(), g = studio.ac.createGain(); src.buffer = buf; src.connect(g).connect(s.out);
    if (from) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + from); }
    if (to) { g.gain.setValueAtTime(1, to - EDGE); g.gain.linearRampToValueAtTime(0, to); }
    src.start(t); src.onended = () => g.disconnect();
  }
  // from: the jar to begin with, else the first
  async function play(from) {
    const list = jars(), first = Math.max(0, list.findIndex(j => j.id === from)); if (!list.length) return;
    if (song) halt(); studio.singing = true; const s = song = { id: null, at: first, end: 0, out: null, told: [] };
    await power(true); if (song !== s) return; if (!studio.running) { halt(); return; }
    for (const i of studio.inst.values()) i.dev?.allNotesOff?.(); studio.master.dev.apply();
    const out = s.out = studio.ac.createGain(), v = studio.master.p.volume; out.gain.value = v.value; out.connect(studio.master.dev.ins.return.node);
    s.off = v.on(() => out.gain.setTargetAtTime(v.value, studio.ac.currentTime, 0.03));
    await hand(s); if (song === s) s.timer = setInterval(() => turn(s), 50);
  }
  // hand the next jar over: it starts exactly where the one before ends
  async function hand(s) {
    s.busy = true;
    try {
      for (let skip = 0; ; skip++) {
        const [jar, at] = s.id == null ? [jars()[s.at], s.at] : next(s); if (!jar || skip > 200) { s.last = true; return; }
        const buf = await bring(jar.sample); if (song !== s) return;
        const [still] = s.id == null ? [jars()[s.at]] : next(s); if (still?.id !== jar.id || still.sample !== jar.sample) continue;      // moved meanwhile
        if (!buf) { say(jar.name, 'its recording is not on this computer any more', 3200); s.id = jar.id; s.at = at; continue; }
        const { ac } = studio, late = s.end && s.end < ac.currentTime + 0.01, t = Math.round((s.end && !late ? s.end : ac.currentTime + (s.end ? 0.03 : LEAD)) * ac.sampleRate) / ac.sampleRate, same = s.sample === jar.sample;
        if (s.ring && !same) sound(s, s.ring, t);
        // its end is cut only if somebody else comes, which isn't known yet: the fade is as short as a join
        sound(s, buf, t, { from: same ? 0 : 0.002, to: next({ id: jar.id, at })[0]?.sample === jar.sample ? null : t + buf.duration });
        Object.assign(s, { id: jar.id, at, sample: jar.sample, end: t + buf.duration, ring: null, tail: jar.tail }); s.told.push({ id: jar.id, t, len: buf.duration });
        return;
      }
    } finally { s.busy = false; }
  }
  function turn(s) {
    const t = studio.ac.currentTime, seen = t - (studio.ac.outputLatency || 0);
    while (s.told[0] && s.told[0].t <= seen) now(s.told.shift());
    const jar = jars().find(j => j.id === s.id); if (jar?.tail && jar.sample === s.sample) s.tail = jar.tail;      // made just now
    if (s.tail && !s.ring) bring(s.tail).then(b => { if (song === s && s.tail) s.ring = b; });
    const after = next(s)[0]; if (after) bring(after.sample);
    if (!s.busy && !s.last && t > s.end - AHEAD) hand(s).then(() => { if (song !== s) return; const keep = new Set([s.sample, s.tail, next(s)[0]?.sample]); for (const id of bufs.keys()) if (!keep.has(id)) bufs.delete(id);
      if (s.last) { const { ac } = studio, at = Math.max(s.end, ac.currentTime + 0.01); if (s.ring) sound(s, s.ring, at); s.over = at + (s.ring?.duration ?? 0) + 0.1; } });
    if (s.over && t > s.over) power(false);
  }
  // called by the rack's switch: whoever stops the rack stops the song
  function halt() {
    const s = song; song = null; studio.singing = false; bufs.clear(); if (!s) return;
    clearInterval(s.timer); s.off?.(); now(null);
    if (s.out) { const t = studio.ac.currentTime; s.out.gain.cancelScheduledValues(t); s.out.gain.setTargetAtTime(0, t, 0.05); setTimeout(() => s.out.disconnect(), 500); }
  }
  return { play, halt, get on() { return !!song; }, get at() { return song; } };
}
