// A jar whose rack was changed (inside.js), or that came without its sound (a save code), is recorded anew from the rack it holds: without a speaker,
// in the hidden page TRACK WORLD uses too (devices/world/render.html), while the rack plays on. Until that is done the jar plays what it had.
//   opts.redo = 1 on a JAR: its recording is older than its rack. Undo may bring such a state back: then the same take is used again, not made twice.
import { page } from '../../devices/world/song.js';
import { seal, SEAM } from '../../devices/jar.js';

const RINGS = 6, SETTLE = 4, SEED = 7;      // s played before the take begins (fades in, tails of what came before); the same dice every time, so only what was changed sounds different
// what a rack sounds like, as text: where its modules stand doesn't matter
export const soundOf = doc => JSON.stringify([(doc.devices ?? []).map(({ x, y, prefix, opts, ...d }) => { const { redo, ...o } = opts ?? {}; return { ...d, opts: o }; }), doc.channels, doc.wires, doc.spaceFx, doc.masterFx, doc.master, doc.panel]);

// fresh() is told when a jar on the rack has its new recording; failed(inst) when it didn't work
// shelf: the jars on the jar shelf (jars.js): work() → { id, rev, recipe, bars, tail: only its ending is missing } or null, done(job, what is new or null)
export function createRefill({ studio, fresh, failed, shelf }) {
  const made = new Map(), hopeless = new Set(), has = id => studio.samples.has(id).catch(() => false);
  let busy = false;
  // → { recipe, sample, bars, bpm, phase }. Jars inside it that need it come first
  async function take(recipe, bars, far) {
    recipe = structuredClone(recipe); bars = Math.max(1, Math.min(16, Math.round(bars) || 4));
    for (const d of recipe.devices ?? []) if (d.type === 'jar' && d.opts?.recipe && (d.opts.redo || !(await has(d.opts.sample)))) { Object.assign(d.opts, await take(d.opts.recipe, d.opts.bars, () => {})); delete d.opts.redo; }
    const key = bars + soundOf(recipe), old = made.get(key); if (old && await has(old.sample)) return { ...old, recipe };
    const T = studio.tempo, bpm = Math.max(T.min, Math.min(T.max, recipe.panel?.tempo ?? T.default)), bar = 240 / bpm, lead = Math.ceil(SETTLE / bar), len = bars * bar;
    const o = await (await page()).rendered(JSON.parse(JSON.stringify({ ...recipe, panel: { ...recipe.panel, tempo: bpm } })), { bars: bars + (SEAM + 0.2) / bar, lead, stems: false, seed: SEED, rate: studio.ac?.sampleRate ?? 48000, before: true, far });
    if (o.errors.length) console.warn('jar', o.errors);
    // taken after the volume knob, which the jar goes through again
    const g = 1 / Math.max(recipe.master?.volume ?? 0.75, 1e-3), on = Math.max(0, Math.round(o.late * o.rate)), [l, r] = seal(o.l.subarray(on), o.r.subarray(on), o.rate, len); for (const c of [l, r]) for (let i = 0; i < c.length; i++) c[i] *= g;
    const sample = 'jar' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), jar = { sample, bars, bpm, phase: (lead * 16) % (bars * 16) };
    await studio.samples.put(sample, { l, r, rate: o.rate, body: len }); made.set(key, jar);
    return { ...jar, recipe };
  }
  // how a jar rings out after its last bar, for the shelf's song → { tail: a recording's id, '' = nothing rings }
  async function ending(recipe, bars) {
    recipe = structuredClone(recipe); bars = Math.max(1, Math.min(16, Math.round(bars) || 4));
    const T = studio.tempo, bpm = Math.max(T.min, Math.min(T.max, recipe.panel?.tempo ?? T.default)), bar = 240 / bpm, key = 'tail' + bars + soundOf(recipe), old = made.get(key); if (old && (!old.tail || await has(old.tail))) return old;
    const lead = bars * bar < SETTLE ? Math.ceil(SETTLE / bar / bars) * bars - bars : 0, o = await (await page()).rendered(JSON.parse(JSON.stringify({ ...recipe, panel: { ...recipe.panel, tempo: bpm } })), { bars, lead, ring: RINGS, stems: false, seed: SEED, rate: studio.ac?.sampleRate ?? 48000, before: true }); if (o.errors.length) console.warn('jar', o.errors);
    const g = 1 / Math.max(recipe.master?.volume ?? 0.75, 1e-3), from = Math.max(0, Math.round((bars * bar + o.late) * o.rate)), [l, r] = [o.l.slice(from), o.r.slice(from)]; let end = 0;
    for (const c of [l, r]) for (let i = 0; i < c.length; i++) { c[i] *= g; if (Math.abs(c[i]) > 4e-4) end = Math.max(end, i); }
    end = Math.min(l.length, end + 2400); const n = Math.min(end, Math.round(o.rate * (end === l.length ? 2.5 : 0.05))), got = { tail: '' };
    for (const c of [l, r]) for (let i = 0; i < n; i++) c[end - 1 - i] *= i / n;
    if (end > 4800) { got.tail = 'jar' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await studio.samples.put(got.tail, { l: l.slice(0, end), r: r.slice(0, end), rate: o.rate, body: end / o.rate }); }
    made.set(key, got); return got;
  }
  const wants = i => i?.type === 'jar' && i.opts.redo && i.opts.recipe, nameless = i => i.opts.bars + soundOf(i.opts.recipe);
  // one piece of work for the shelf → was there any?
  async function one() {
    const job = await shelf?.work(j => !hopeless.has(j.rev + (j.redo ? '' : 'tail'))); if (!job) return false; let got = null;
    try { got = job.tail ? await ending(job.recipe, job.bars) : await take(job.recipe, job.bars, k => shelf.show(job.id, k)); } catch (e) { console.warn('jar', e); hopeless.add(job.rev + (job.tail ? 'tail' : '')); }
    await shelf.done(job, got); return true;
  }
  async function run() {
    if (busy) return; busy = true;
    try {
      for (;;) {
        const inst = [...studio.inst.values()].find(i => wants(i) && !hopeless.has(nameless(i))); if (!inst) { if (await one()) continue; break; }
        const { id } = inst, key = nameless(inst), show = k => { const i = studio.inst.get(id); if (wants(i)) { i.making = k; i.relabel?.(); } };
        let got = null; show(0); try { got = await take(inst.opts.recipe, inst.opts.bars, show); } catch (e) { console.warn('jar', e); hopeless.add(key); }
        // the rack may have changed meanwhile: only the jar that still holds this
        const now = studio.inst.get(id); if (!wants(now) || nameless(now) !== key) continue;
        now.making = null;
        if (got) { Object.assign(now.opts, got); delete now.opts.redo; now.dev?.recall(); }
        now.relabel?.(); if (got) fresh(now); else failed(now);
      }
    } finally { busy = false; }
  }
  return { run, soon: () => page().catch(() => {}) };      // soon: the hidden page comes already, so the first take waits less
}
