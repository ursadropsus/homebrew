// A demo that comes with a video: reads the file once, keeps it in memory, and gives it to the demo's VIDEO as soon as it's there (later than the
// first bar is fine: it starts with its next cue). In the rack, that VIDEO has opts.wants = WAITS. The clips aren't 0BSD, see README.md here.
import { readClip, keepClip } from '../../../kit/clips.js';

const files = new Map();                               // the files themselves: a sharper picture than the VIDEO's own small ones, for a screen in the scene (cinema.js)
export const fileOf = file => files.get(file) ?? null;
export const WAITS = 'on its way';
export function clipBringer(file, name) {
  const id = 'demo_' + file.replace(/\W/g, '_');
  let reading = null;
  return async studio => {
    reading ??= fetch(new URL(file, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => { files.set(file, b); return readClip(new File([b], name + '.mp4', { type: 'video/mp4' })); });
    try {
      const clip = await reading, inst = studio.inst.get('video1');
      if (inst?.opts.wants !== WAITS) return;              // another rack by now
      keepClip(id, clip);
      delete inst.opts.wants;
      inst.opts.sample = id;
      inst.dev?.recall();
    } catch (err) { reading = null; console.info('the clip did not come, the others play without it:', err.message); }
  };
}
