// The way onto the Home Screen: Android browsers offer a button, on an iPhone the person has to do it by hand.
import { W } from './words.js';
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const app = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches;
let offer = null, redraw = () => {};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; redraw(); });
addEventListener('appinstalled', () => { offer = null; redraw(); });
const install = async () => { const e = offer; offer = null; if (e) { e.prompt(); await e.userChoice.catch(() => {}); } redraw(); };

export function installer({ $, store, prefs, icon }) {
  // where: the element to fill. small: the card on the start page, which can be closed for good
  function fill(where, small) {
    const w = W[prefs.lang], show = !app && (ios || offer) && !(small && store.get('noHint', false));
    where.hidden = !show; if (!show) { where.innerHTML = ''; return; }
    where.innerHTML = `<div class="hsc"><b>${w.keep}</b><p>${ios ? w.ios : w.android}</p>${ios ? '' : `<button type="button" class="quiet" data-add>${w.add}</button>`}${small ? `<button type="button" class="x" data-x aria-label="${w.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>` : ''}</div>`;
    where.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) { store.set('noHint', true); draw(); } else install(); };
  }
  const draw = () => { fill($('tip'), true); if ($('tip2')) fill($('tip2'), false); };
  redraw = draw;
  return draw;
}
