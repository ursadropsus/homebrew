// Nothing may stop the rack while somebody plays. Two things did, because a controller or a MIDI keyboard doesn't count as "somebody is there":
//   the screen saver, or the screen or the computer going to sleep: held off while the rack runs (a wake lock, let go on STOP)
//   a page that is covered or in the background: Chrome lets its timers run once a second, later once a minute, and the rack's clock needs twenty a second. So as long as the page is hidden a worker, which isn't slowed down, does the ticking
let lock = null, asking = false, wanted = false;
export async function awake(on) {
  wanted = on;
  if (!on) { lock?.release().catch(() => {}); lock = null; return; }
  if (lock || asking || document.hidden || !navigator.wakeLock) return; asking = true;
  try { const got = await navigator.wakeLock.request('screen'); if (!wanted) { got.release(); return; } lock = got; got.addEventListener('release', () => { if (lock === got) lock = null; }); } catch {} finally { asking = false; }
}
export const held = () => !!lock;

// every = [[ms, what to do]...], the same things the page's own timers do; doing them twice does no harm
export function keepTime(every) {
  let worker = null;
  const look = () => {
    if (!document.hidden) { worker?.terminate(); worker = null; return; } if (worker) return;
    const url = URL.createObjectURL(new Blob([`for (const [i, ms] of ${JSON.stringify(every.map(([ms], i) => [i, ms]))}) setInterval(() => postMessage(i), ms);`], { type: 'text/javascript' }));
    worker = new Worker(url); URL.revokeObjectURL(url); worker.onmessage = ({ data }) => every[data][1]();
  };
  document.addEventListener('visibilitychange', look); look();
}
