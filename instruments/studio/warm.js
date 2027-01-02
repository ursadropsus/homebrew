// While somebody is still choosing on the opening screen, the studio comes in behind it: its code, and the pictures of the rack and
// the place they are likely to see first. The studio is some 250 small files, each found only once the one before it is there; this way
// that wait happens while the player reads. No list to keep: whatever these files need, the browser finds itself.
import { keyIn } from './modes.js';
import { STARTER } from './starter.js';

// main.js and the files that look up the picked mode as they load are only fetched here, never run
const FETCHED = ['main.js', 'progress.js', 'phenomena.js', 'till.js', 'book.js', 'thrills.js'];
const RUN = ['host.js', 'studio.js', 'cables.js', 'pullback.js', 'window.js', 'desk.js', 'bar.js', 'clicks.js', 'midi.js', 'latency.js', 'direct.js', 'shelf.js', 'shop.js', 'travel.js', 'tree.js', 'ribbons.js', 'lessons.js', 'basics.js', 'pages.js', 'acts.js', 'home.js', 'code.js', 'project.js', 'jars.js', 'refill.js', 'song.js', 'labels.js', 'inside.js', 'mixdesk.js', 'masterdesk.js', 'demo.js', 'projector.js', 'arrive.js', 'fit.js', 'paint.js',
  '../../devices/faces.js', '../../devices/help.js', '../../devices/dress.js', '../../devices/gifts.js', '../../devices/bodies/tinygame.build.js', '../../scenes/scenes.js'];
const WORKER = ['stage-worker.js', 'light.js', 'replay.js', 'hold.js', 'brush.js', 'glitch.js', 'dark.js', 'project.js'];
const here = f => new URL(f, import.meta.url).href, fetchLater = url => fetch(url, { priority: 'low' }).then(r => r.blob()).catch(() => {});

let code = null;
export const warmCode = () => (code ??= (() => {
  for (const f of FETCHED) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: here(f) }));
  return Promise.all(RUN.map(f => import(here(f)))).catch(() => {});      // what fails here is asked for again by the studio, which says so
})());

const read = (m, k) => { try { return JSON.parse(localStorage.getItem(keyIn(m, k))); } catch { return null; } };
const done = new Set();
// what a mode shows first: the modules on its rack and its place
export async function warmMode(m) {
  if (done.has(m)) return;
  done.add(m);
  await warmCode();
  const [{ getReady }, { SCENES }, { preloadDesk }, { preloadDials }] = await Promise.all(['../../devices/faces.js', '../../scenes/scenes.js', 'desk.js', 'bar.js'].map(f => import(here(f)))).catch(() => [{}, {}, {}, {}]);
  if (!getReady) { done.delete(m); return; }
  const rack = read(m, 'homebrew.studio.current')?.devices?.map(d => d.type) ?? (m === 'career' ? ['blip', 'slime'] : m === 'sandbox' ? STARTER.devices.map(d => d.type) : ['blip', 'sitar', 'seq', 'nebula']);
  const id = read(m, 'homebrew.studio.scene')?.scene, scene = SCENES.find(s => s.id === id) ?? SCENES[1];
  Promise.all([getReady(rack), preloadDesk(), preloadDials()]).catch(() => {});
  if (rack.includes('guitar')) for (const f of ['guitars.json', 'guitar-nylon.ogg']) fetchLater(here(`../../devices/recordings/${f}`));      // large, and silent until it's there (the starter has two)
  if (!scene.folder) return;
  const base = new URL(`../../scenes/${scene.folder}`, import.meta.url).href;
  for (const f of WORKER) fetchLater(here(`../../scenes/${f}`));
  fetchLater(base + 'place.json');
  import(base + 'look.js').then(l => { for (const f of new Set(Object.values(l.pictures))) fetchLater(`${base}${f}.webp`); for (const f of Object.values(l.files ?? {})) fetchLater(base + f); }).catch(() => {});
}
