// Tapping the beat: DRUMS' TAP button. Four taps or more, along with what you hear; the first is the "one". When the
// taps stop, the rack takes their tempo, so the 16 steps last four taps, and the drums fall in on the beat.
// If a VIDEO is playing, the taps are meant for it: it learns its beat from them and goes into SYNC.

export const ENOUGH = 4;

// taps: times in seconds → { per: seconds per beat, first: when the first beat was, beats }. Forgotten taps don't matter
export function fitTaps(taps) {
  const gaps = taps.slice(1).map((t, i) => t - taps[i]), usual = [...gaps].sort((a, b) => a - b)[gaps.length >> 1];
  let k = 0;
  const at = [0, ...gaps.map(g => (k += Math.max(1, Math.round(g / usual))))];
  const mean = x => x.reduce((a, b) => a + b, 0) / x.length, mk = mean(at), mt = mean(taps);
  const per = at.reduce((s, x, i) => s + (x - mk) * (taps[i] - mt), 0) / at.reduce((s, x) => s + (x - mk) ** 2, 0);
  return { per, first: mt - mk * per, beats: k + 1 };
}
// the VIDEO someone would tap along with: one that plays, first of all one that isn't in SYNC yet
function playing(host) {
  const on = [...host.inst?.values() ?? []].filter(i => i.type === 'video' && i.dev?.clip && i.p.play.value && i.p.level.value > 0.02 && Math.abs(i.dev.region().speed) > 0.05);
  return on.find(i => !i.dev.beat) ?? on[0] ?? null;
}
// → { tap: to call with the event of each press, stop, now: what the taps say so far }. quiet(true) while tapping, so the old
// beat isn't in the way. idle: taps count while the rack is stopped too (they only set the tempo); then: what to say at the end
export function tapper(host, quiet, { idle = false, then = 'the drums loop every 4 taps' } = {}) {
  let taps = [], video = null, timer = 0, still = false;
  const stop = () => { clearTimeout(timer); taps = []; quiet(false); };
  const done = () => {
    const list = taps, v = video && host.inst.get(video.id) === video && video.dev?.clip ? video : null;
    stop();
    if (still ? host.running : !host.running) return;
    if (list.length < ENOUGH) { host.say('a few more taps', `at least ${ENOUGH}, the first on the one`, 2800); return; }
    const beat = fitTaps(list.map(x => x.t)), bpm = still ? host.tempoOf(beat.per) : v ? v.dev.tapped(beat, list.map(x => x.pos)) : host.beatAt(beat);
    host.dispatchEvent(new Event('links'));                  // also remembers the clip's beat for undo
    host.say(`${bpm} bpm`, v ? `the drums loop in time with ${host.nameOf(v)}` : then, 3200);
  };
  const tap = e => {
    if (!host.running && !idle) { host.say('press space', 'to start'); return false; }
    const late = Math.min(0.2, Math.max(0, (performance.now() - e.timeStamp) / 1000)), ac = host.ac;
    if (still === host.running) { stop(); still = !host.running; }
    const t = still ? performance.now() / 1000 - late : ac.currentTime - late - (ac.outputLatency || 0);       // when what was heard then left the rack
    if (taps.length && t - taps.at(-1).t < 0.15) return false;      // a finger that bounced
    if (!taps.length) { video = still ? null : playing(host); quiet(true); }
    taps.push({ t, pos: video?.dev ? video.dev.heard() - late * video.dev.region().speed : 0 });
    const beat = taps.length > 1 ? fitTaps(taps.map(x => x.t)) : null;
    host.say(`tap ${taps.length}`, taps.length < ENOUGH ? (video ? `along with ${host.nameOf(video)}` : 'keep going') : `${Math.round(60 / beat.per)} bpm · stop when it fits`, 2500);
    clearTimeout(timer);
    timer = setTimeout(done, Math.max(650, beat ? beat.per * 1700 : 2500));
    return true;
  };
  const now = () => (taps.length ? { count: taps.length, bpm: taps.length > 2 ? Math.min(host.tempo.max, Math.round(60 / fitTaps(taps.map(x => x.t)).per)) : 0 } : null);
  return { tap, stop, now };
}
