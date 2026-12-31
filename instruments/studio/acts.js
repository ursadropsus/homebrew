// A PAGE THAT TAKES ITS TIME: some racks in the manual can't be tried out in any order, because one module has to hear another first (the user, 2027-01-01: "it needs to be time-gated").
// Such a page (`acts` in pages.js) has a run of its own: its first entries (`act` instead of `set`) happen one after another by the rack's clock, the page shows how far each one is,
// and the other tries wait until all of them are through. There is no going back a step, only from the top.
// A run is made by a function here: (studio, tell) → { step(s, t, dur), top(), done, now, how: { act: [0..1, words] } }. step is called just before the devices get the same step.
import { getParam } from '../../kit/params.js';

const put = (id, v) => getParam(id)?.set(v, 'motor');

// RIDDIM SECTION, the user's rack: a TAPE PLAYER is heard, a DUB VOICE listens to it, needs a moment to cut it into words, plays those, and then the band drops in
function dubplate(studio, tell) {
  const UNTIL = 8.5, ALONE = 36;       // s of the tape: where a sentence ends · steps the words have for themselves, at least
  const dev = id => studio.inst.get(id)?.dev, how = {}; let last = -1, act = null, began = 0, at = 0;
  const run = {
    how, get now() { return act; }, get done() { return act === 'in'; },
    top() { act = null; began = at = 0; for (const [id, v] of [['riddim1.on', 0], ['dub1.on', 0], ['cassette1.on', 0], ['riddim1.bass', 0], ['riddim1.skank', 0], ['riddim1.bubble', 0]]) put(id, v); dev('dub1')?.say('hush'); how.tape = [0, 'next']; how.cut = how.drop = [0, 'waits']; },
    step(s, t, dur) {
      const tape = dev('cassette1'), dub = dev('dub1'), band = dev('riddim1'); if (!tape || !dub || !band) return;
      if (s <= last && act !== 'in') { dub.finish(); run.top(); }      // the rack was stopped in the middle of it: from the top
      last = s;
      if (!act) {
        if (tape.failed) { how.tape = [0, 'the tape could not be loaded']; return; }
        if (!tape.tape || dub.state !== 'ready' || s % 4) return;
        act = 'tape'; began = t; tape.jump(0); put('cassette1.on', 1); tell('cassette1.on'); dub.record();
      }
      if (act === 'tape') {
        const pos = t - began < 0.5 ? 0 : tape.seen.pos; how.tape = [Math.min(1, pos / UNTIL), 'plays, and DUB VOICE listens'];
        if (pos >= UNTIL) { act = 'cutting'; began = s; dub.finish(); put('cassette1.on', 0); how.tape = [1, 'heard']; how.cut = [0, 'cutting it into words']; tell('dub1.on'); }
      } else if (act === 'cutting') {
        if (dub.state === 'ready' && dub.words.length) { act = 'cut'; at = Math.ceil((s + ALONE) / 16) * 16; put('dub1.on', 1); began = s; }
        else if (s - began > 40) run.top();      // nothing was heard: once more
      }
      if (act === 'cut') {
        how.cut = [(s - began) / (at - began), `${dub.words.length} words, thrown about`]; how.drop = [0, at - s > 16 ? 'soon' : 'any moment now'];
        if (s === at - 8) { put('riddim1.on', 1); band.enter(at); tell('riddim1.bass'); }      // the drummer first, with a roll
        if (s >= at) { act = 'in'; for (const k of ['bass', 'skank', 'bubble']) put('riddim1.' + k, 1); how.cut = [1, 'goes on']; how.drop = [1, 'in']; tell('riddim1.bass', 'irie!', 'everything is just as it should be'); }
      }
    },
  };
  run.top(); return run;
}

// SPACE BAND, the user's idea (2027-01-01): the Apollo 11 tape plays, and the band flies with it: ORBIT, then VOYAGE at the lift-off, MOON LOUNGE once the Eagle has landed.
// The tape is pushed along a little in its hiss, so that what is said falls on a bar line: at 84 BPM lift-off and landing are 51 bars apart, almost to the tenth. Other tempos: the nearest bar.
// Every act has a key on the page that flies there (`go`), and nothing is locked meanwhile
function flight(studio, tell) {
  const LIFT = 41.9, STILL = 178.7, LAND = 187.6, DOWN = 212.8, END = 232.2;       // s of the tape: "lift-off!" · "we copy you down, Eagle" · "...has landed" is said · on the ladder · its end. Measured
  const FROM = { count: [0, LIFT, 0], away: [21.6, LIFT, 0], land: [161, LAND, 1], step: [209, 0, 2] };       // act: where the tape goes in (at the earliest), what has to fall on a bar line, how the band is by then
  const BAND = [[0, 0.3434343], [1, 0.45], [2, 0.42]], how = {}, dev = id => studio.inst.get(id)?.dev, part = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  let last = -1, want = null, wait = 0, phase = 0, said = '';
  const be = n => { phase = n; put('space1.vibe', BAND[n][0]); put('space1.level', BAND[n][1]); }, say = (aim, ...x) => { const k = aim + x[0]; if (k !== said) { said = k; tell(aim, ...x); } };
  const run = {
    how, done: true, get now() { return phase; },
    top() { want = 'count'; wait = 0; said = ''; put('cassette1.on', 0); dev('space1')?.float(false); be(0); how.count = [0, 'next']; how.away = how.land = how.step = [0, '']; },
    go(act) { want = act; wait = 0; },
    step(s, t, dur) {
      const tape = dev('cassette1'), band = dev('space1'); if (!tape || !band) return;
      if (s <= last) { const to = want; run.top(); want = to ?? want; } last = s; const bar = 16 * dur, speed = tape.p.speed.value;
      if (want) {
        if (tape.failed) { how.count = [0, 'the tape could not be loaded']; return; } if (!tape.tape) { how.count = [0, 'winding the tape']; return; }
        const [from, at, n] = FROM[want];
        if (!wait) { band.float(false); band.liftAt = -99; be(n); const turning = tape.p.on.value && tape.seen.speed > 0.9; tape.jump(from); put('cassette1.on', 1); wait = s + (turning ? 1 : 8); say('cassette1.on'); }
        if (s < wait) return;
        if (at) { const left = at - (t + (16 - s % 16) % 16 * dur - studio.ac.currentTime) * speed, k = Math.floor((left - from) / (bar * speed)); if (k >= 0) tape.jump(left - k * bar * speed); }
        want = null; wait = s + 2; return;
      }
      if (s < wait) return;
      const pos = tape.seen.pos + (tape.p.on.value ? Math.max(0, t - tape.seen.t) * speed : 0), line = x => Math.round((s + (x - pos) / (dur * speed)) / 16) * 16;
const act = (a, b, now, after) => { const x = part(pos, a, b); return [x, x >= 1 ? after : x > 0 ? now : '']; };
      how.count = act(-0.1, LIFT, `lift-off in ${Math.ceil(LIFT - pos)}`, 'gone'); how.away = act(LIFT, LAND, pos < 64 ? 'climbing' : pos < STILL ? 'going down to the Moon' : 'the engine is off', 'there'); how.land = act(LAND, DOWN, 'the bar is open', 'cheers'); how.step = act(DOWN, END, 'on the ladder', 'the tape is over, the band plays on');
      if (!tape.p.on.value) return;
      if (phase === 0) { const at = line(LIFT); if (s === at - 32) { band.liftAt = s; say('space1.lift'); } if (s >= at) { be(1); say('space1.vibe', 'lift-off!', 'VIBE goes to VOYAGE'); } }
      else if (phase === 1) { if (s >= line(LAND)) { band.float(false); be(2); say('space1.vibe', 'the eagle has landed', 'VIBE goes to MOON LOUNGE'); } else if (pos >= STILL) band.float(true); }
    },
  };
  run.top(); return run;
}
export const ACTS = { dubplate, flight };
