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
export const ACTS = { dubplate };
