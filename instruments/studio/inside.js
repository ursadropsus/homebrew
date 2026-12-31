// INSIDE A JAR: OPEN on a JAR sets the rack aside and puts the jar's own in its place, to change it. Three ways out: CLOSE THE JAR (it keeps the changes and
// is recorded anew, refill.js), LEAVE IT AS IT WAS, and TAKE IT ALL OUT (what it held stands on the outer rack instead of the jar). Jars in jars: one deeper each time.
// The racks outside are kept (homebrew.studio.inside, outermost first), so a reload comes back to the same place. Undo has a list of its own in there.
// A jar can also be opened on the jar shelf: then it isn't in the rack outside, and what was changed goes back to the shelf (keepShelf).
// The basics' practice rack (basics.js) comes and goes the same way, without a jar: BACK TO MY RACK, or KEEP THIS RACK, which is one step for undo (mayKeep: not in a career).
//   [{ rack: the doc outside, id: the jar in it (or shelf: its id there, and name; or practice: 1), was: what it held on the way in }]
import { soundOf } from './refill.js';

const sum = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + s.length; };
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), whole = doc => sum(JSON.stringify(doc));

// swap(doc): put this rack in place without undo hearing of it; free(): may the rack be swapped now?; done(id): the outer rack is back, id = the jar or null
export function createInside({ studio, el, key, history, swap, say, nameOf, free, soon, entered, done, keepShelf, mayKeep = true }) {
  let stack = []; const lists = [];      // lists: the undo lists of the racks outside, only as long as the page lives
  try { const s = JSON.parse(localStorage.getItem(key)); if (Array.isArray(s)) stack = s.filter(f => f?.rack?.devices && (f.id || f.shelf || f.practice)); } catch {}
  const keep = s => { try { s.length ? localStorage.setItem(key, JSON.stringify(s)) : localStorage.removeItem(key); return true; } catch { return false; } };
  const jarIn = f => f.rack.devices.find(d => d.id === f.id), called = f => { if (f.practice) return 'practice rack'; if (f.shelf) return f.name; const j = jarIn(f); return j?.opts.name ?? `jar ${j?.n ?? ''}`; };

  function render() {
    const practice = !!stack.at(-1)?.practice;
    document.body.classList.toggle('jar-open', stack.length > 0); document.body.classList.toggle('practice', practice); el.hidden = !stack.length;
    if (!stack.length) return;
    if (practice) { el.innerHTML = `<div class="neck"><b>practice rack</b><button class="key" data-out="leave" title="your own rack comes back, just as you left it">back to my rack</button>
      ${mayKeep ? '<button class="key" data-out="keep" title="go on with this one instead of yours · ctrl+z brings yours back">keep this rack</button>' : ''}</div>`; return; }
    el.innerHTML = `<div class="rim"></div><div class="neck"><b>inside ${stack.map(called).map(esc).reverse().join(', in ')}</b>
      <button class="key" data-out="close" title="back to your rack: the jar keeps what you changed and is recorded again">close the jar</button>
      <button class="key" data-out="leave" title="back to your rack: the jar stays as it was before you opened it">leave it as it was</button>
      <button class="key" data-out="spill" ${stack.at(-1).shelf ? 'hidden' : ''} title="everything in here moves onto your rack, and the jar is gone · ctrl+z there puts it in again">take it all out</button></div>`;
  }
  function enter(id) { const jar = studio.inst.get(id); if (jar?.opts.recipe && free()) go({ id }, nameOf(jar), jar.opts.recipe); }
  function practice(doc) { if (stack.at(-1)?.practice) { swap(doc); history.touch(); entered(); return true; } return free() && go({ practice: 1 }, 'practice rack', doc); }
  // one that stands on the shelf: { id, name }, and the rack it came from
  function enterShelf({ id, name }, held) { if (stack.some(f => f.shelf === id)) { say(name, 'is open already', 2200); return; } if (free()) go({ shelf: id, name }, name, held); }
  function go(who, name, held) {
    const recipe = JSON.parse(JSON.stringify(held)), list = history.park(), frame = { rack: studio.doc(), ...who };
    if (!keep([...stack, frame])) { say(name, 'the browser has no room left to put your rack aside', 3200); return false; }
    stack.push(frame); lists[stack.length - 1] = list;
    swap(recipe); history.reset();
    frame.was = whole(studio.doc()); frame.sound = sum(soundOf(studio.doc())); keep(stack);
    render(); entered(); say(who.practice ? name : 'inside ' + name, who.practice ? 'your own rack waits for you' : 'change what you like, then CLOSE THE JAR', 3600); if (!who.practice) setTimeout(soon, 1500);
    return true;
  }
  function out(how) {
    const frame = stack.at(-1); if (!frame || !free()) return;
    const now = studio.doc(), rack = structuredClone(frame.rack), jar = rack.devices.find(d => d.id === frame.id), changed = whole(now) !== frame.was, name = called(frame);
    if (how === 'close' && !now.devices.length) { say('nothing in here', 'a jar needs something in it · or LEAVE IT AS IT WAS', 3200); return; }
    history.park();      // what is still moving in here is settled first
    if (jar && how !== 'leave' && changed) { jar.opts.recipe = now; if (sum(soundOf(now)) !== frame.sound) { jar.opts.redo = 1; jar.opts.bpm = now.panel.tempo; } }
    const anew = !!frame.shelf && how === 'close' && changed && sum(soundOf(now)) !== frame.sound; if (frame.shelf && how === 'close' && changed) keepShelf(frame.shelf, now, anew);
    const list = lists[stack.length - 1] ?? { past: [], future: [], stable: frame.rack };
    swap(how === 'keep' ? now : rack);
    if (jar && how === 'spill') { const held = now.devices.filter(d => d.x != null), corner = k => Math.min(...held.map(d => d[k])); swap(studio.opened(frame.id, held.length ? { x: jar.x - corner('x'), y: jar.y - corner('y') } : undefined)); }
    stack.pop(); lists.length = stack.length; keep(stack); render();
    history.back(list); if (how !== 'leave' && !frame.shelf) history.touch();
    if (frame.practice) { done(null); say(how === 'keep' ? 'on your rack' : 'your rack is back', how === 'keep' ? 'ctrl+z brings back what was there' : 'just as you left it', 2800); return; }
    done(how === 'spill' ? null : frame.id ?? null);
    say(name, how === 'spill' ? `${now.devices.length} module${now.devices.length === 1 ? '' : 's'} on your rack · ctrl+z puts them in again` : anew || (how === 'close' && jar?.opts.redo) ? 'closed · it plays what it had until the new recording is there' : 'closed, as it was', 3400);
  }
  el.addEventListener('click', e => { const b = e.target.closest('[data-out]'); if (b) out(b.dataset.out); });
  render();
  return { enter, enterShelf, practice, out, get deep() { return stack.length; }, get practising() { return stack.some(f => f.practice); }, forget() { stack = []; lists.length = 0; keep(stack); render(); } };
}
