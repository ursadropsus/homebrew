// The film reel (docs/trailer.md): with ?film in the address, a small panel plays the trailer's shots one after another and can record
// the tab while it does. What it records: the tab's picture and sound (homebrew-reel.webm) and a log (homebrew-reel.json) of when each shot
// and each part of it was heard and where its module was on the page, about 30 times a second, so the edit can cut and zoom without guessing.
// Times in the log are seconds since the slate: a white frame at the very start, easy to find in the video.
import { SHOTS } from './shots.js';

export function mountReel(page) {
  const panel = document.createElement('div');
  panel.className = 'reel';
  panel.innerHTML = `<b>FILM REEL</b><small>${SHOTS.length} shots · ${Math.round(SHOTS.reduce((a, s) => a + s.seconds, 0))} s</small>
    <button data-go="film">film</button><button data-go="rehearse">rehearse</button><small class="why"></small>`;
  Object.assign(panel.style, { position: 'fixed', right: '16px', bottom: '16px', zIndex: 9999, display: 'grid', gap: '6px', padding: '12px 14px',
    background: '#111c', color: '#eee', font: '12px/1.3 monospace', borderRadius: '8px', width: '170px' });
  document.body.append(panel);
  const why = panel.querySelector('.why');
  panel.addEventListener('click', e => { const go = e.target.closest('button')?.dataset.go; if (go) run(go === 'film').catch(err => { why.textContent = err.message; panel.hidden = false; }); });

  async function run(filming) {
    let rec = null, stream = null;
    const chunks = [];
    if (filming) {
      // the tab itself, its sound included: Chrome asks which tab, and offers this one first
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 60, width: { ideal: 3840 }, height: { ideal: 2160 } },
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude',
      });
      const type = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
      rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 40e6, audioBitsPerSecond: 256e3 });
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      stream.getVideoTracks()[0].addEventListener('ended', () => page.endDemo(false));      // sharing stopped: the reel stops too
    }
    panel.hidden = true;
    await new Promise(r => setTimeout(r, 600));                     // Chrome's "sharing this tab" bar settles
    const log = { started: new Date().toISOString(), w: innerWidth, h: innerHeight, dpr: devicePixelRatio,
      video: stream?.getVideoTracks()[0].getSettings() ?? null, shots: [], frames: [] };
    window.reelLog = log;
    rec?.start(1000);
    const t0 = performance.now(), now = () => +((performance.now() - t0) / 1000).toFixed(3);
    slate();
    let shot = null;
    const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(v => Math.round(v)); };
    const watch = setInterval(() => {
      if (!shot) return;
      log.frames.push({ t: now(), shot: shot.id, focus: box(page.els.get(shot.focus)), all: Object.fromEntries([...page.els].map(([id, el]) => [id, box(el)])) });
    }, 33);
    // each shot is a demo: chained by `next`, every part tells the log when it is heard
    const chain = SHOTS.map((s, i) => ({ ...s, score: s.score.map(p => ({ ...p, act: pg => {
      if (p.at === 0) { shot = s; log.shots.push({ id: s.id, title: s.title, t: now(), focus: s.focus, parts: [] }); }
      log.shots.at(-1)?.parts.push({ t: now(), name: p.name });
      p.act?.(pg);
    } })) }));
    chain.forEach((s, i) => { s.next = chain[i + 1]; });
    const done = new Promise(r => { chain.at(-1).after = r; });
    await new Promise(r => setTimeout(r, 400));
    page.startDemo(chain[0]);
    await done;
    await new Promise(r => setTimeout(r, 1500));
    clearInterval(watch);
    log.end = now();
    if (rec) {
      await new Promise(r => { rec.onstop = r; rec.stop(); });
      stream.getTracks().forEach(t => t.stop());
      save(new Blob(chunks, { type: rec.mimeType }), 'homebrew-reel.webm');
      save(new Blob([JSON.stringify(log)], { type: 'application/json' }), 'homebrew-reel.json');
    }
    window.reelLog = log;
    panel.hidden = false;
    why.textContent = filming ? 'saved to your downloads' : 'rehearsed: window.reelLog';
  }
}
// a white frame over everything, for a moment: lines the log up with the video
function slate() {
  const w = document.createElement('div');
  Object.assign(w.style, { position: 'fixed', inset: 0, background: '#fff', zIndex: 10000 });
  document.body.append(w);
  setTimeout(() => w.remove(), 120);
}
function save(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
