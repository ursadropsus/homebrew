// Phones and tablets: the studio needs a mouse, a keyboard and a wide window, so it says so before anything large is fetched, shows what
// is waiting and helps the link over to a computer. "Open it here anyway" loads the page again as wide as a computer's (a phone only zooms
// out to a new width while a page loads) and is remembered until the tab is closed.
// Only the kind of pointer counts, never the width: a small window on a computer gets the studio (fit.js).
const is = q => matchMedia(q).matches, ANYWAY = 'homebrew.anyway';
const width = content => document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'viewport', content }));
// touch first, and no mouse or trackpad beside it (some phones call their pen one, so a small screen counts as a phone whatever it says)
export const onPhone = () => is('(pointer: coarse)') && (!is('(any-pointer: fine)') || Math.min(screen.width, screen.height) < 600);

export function showPhone(goOn) {
  const el = document.getElementById('phone'), send = document.getElementById('phonesend'), note = document.getElementById('phonenote');
  let anyway = false; try { anyway = !!sessionStorage.getItem(ANYWAY); } catch {}
  if (anyway) { const z = (screen.width / 1280).toFixed(3); width(`width=1280, initial-scale=${z}, minimum-scale=${z}`); return goOn(); }
  width('width=device-width, initial-scale=1');
  document.body.classList.add('onphone');
  const url = new URL('../../', import.meta.url).href, canShare = !!navigator.share;
  el.querySelector('img').src = el.querySelector('img').dataset.src;      // only phones fetch it
  send.textContent = canShare ? 'Send the link to my computer' : 'Copy the link';
  send.addEventListener('click', async () => {
    try {
      if (canShare) await navigator.share({ title: 'Homebrew', url });
      else { await navigator.clipboard.writeText(url); note.textContent = 'Copied. Open it on a computer.'; }
    } catch (err) { if (err.name !== 'AbortError') note.textContent = url; }      // closing the share sheet is no error; otherwise the address itself, to copy by hand
  });
  document.getElementById('phoneopen').addEventListener('click', () => {
    try { sessionStorage.setItem(ANYWAY, '1'); location.reload(); } catch { document.body.classList.remove('onphone'); el.hidden = true; goOn(); }      // no storage: as it is
  });
  el.hidden = false;
}
