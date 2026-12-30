// THE WEE PIPER, the game: a page of its own, without the studio's page. The sound is a rack like any other (docs/wee-piper.md), played by the studio's engine with only the modules in modules.js;
// so a chapter's sound is made in the studio and comes here as a rack doc. So far there are two: the wall (wall.view.js), slow and nearly alone, and from there the battle, with the demo's rack.
import { Studio } from './modules.js';
import { soundWay } from '../instruments/studio/latency.js';
import { awake } from '../instruments/studio/awake.js';
import { connect, listen, pad } from '../kit/pads.js';
import { RACK as WALL, createWall } from './wall.view.js';
import { createBattle } from './battle.view.js';
import weepiper from '../instruments/studio/demos/weepiper.js';

const $ = id => document.getElementById(id), title = $('title'), candle = $('candle'), hands = $('hands'), said = $('said');
let quiet = 0; const say = (what, more = '', ms = 3000) => { said.textContent = [what, more].filter(Boolean).join(': '); clearTimeout(quiet); quiet = setTimeout(() => { said.textContent = ''; }, ms); };
const studio = new Studio({ space: 'piper.' });
soundWay({ key: 'homebrew.studio.sound', studio, say }); studio.quick = true;      // the way to the sound card that is set in the studio; somebody always plays live here
studio.conductor = { step() {}, stop() {} };      // the battle beats its drums from here
studio.load(WALL);

const exit = ['the candle', 'back to the candle'], rest = on => { title.hidden = on; };
const battle = createBattle({ studio, say, exit, rest }), wall = createWall({ studio, say, exit, rest, on: toBattle }); let busy = false;
function dark() { studio.stop(); awake(false); document.body.classList.remove('lit'); busy = false; title.hidden = false; candle.focus({ preventScroll: true }); }
function toBattle() { studio.load(weepiper.rack); battle.open(dark); }
async function light() {
  if (busy) return; busy = true; document.body.classList.add('lit');
  try { studio.load(WALL); await Promise.all([studio.start(), new Promise(r => setTimeout(r, 900))]); awake(true); wall.open(dark); } catch (err) { console.warn('no game:', err); dark(); say('the candle went out', 'try again in a moment'); }
}
candle.addEventListener('click', light);
document.addEventListener('visibilitychange', () => { if (!document.hidden && studio.running) awake(true); });

// a controller shows that it is there. All of a PS5 one (touchpad, tilt, triggers) only comes after the browser has asked once
const look = () => { const p = pad(0), text = !p ? 'press any button on your controller' : p.name === 'DualSense' && !p.full && navigator.hid ? 'let the touchpad in' : ''; if (hands.dataset.says !== text) { hands.dataset.says = text; hands.textContent = text; hands.hidden = !text; } };
listen(look); look();
hands.addEventListener('click', async () => { try { if (await connect() === null) say('this browser has no way to it', 'chrome and edge do'); } catch { say('no list came up'); } look(); });

window.piper = { studio, battle, wall };
