// Short vibrations for moves.
// Android: the browser can vibrate. iPhone: pages can't, but a switch gives a tick when a real finger flips it. So there the
// squares and buttons that make a move carry an invisible label for a switch, and the finger taps that (tick). A finger that drags
// a piece holds a switch as well, one that lies over the piece (grip, Hold).
const PATTERN = { move: 11, capture: [16, 34, 22], check: [11, 42, 11, 42, 24], castle: [11, 60, 11], good: [12, 45, 30], bad: [38, 55, 38], end: [16, 50, 16, 50, 16, 50, 60] };
const finger = matchMedia('(pointer:coarse)').matches, motor = finger && typeof navigator.vibrate === 'function';
const apple = finger && !motor && 'switch' in HTMLInputElement.prototype;
let on = true;

export const canBuzz = motor || apple;
export const setBuzz = v => { on = v; };
export function buzz(kind = 'move') { if (on && motor) try { navigator.vibrate(PATTERN[kind]); } catch { /* not allowed here */ } }
// after: the position once the move is made
export const feel = (after, m) => buzz(after.ending() === 'mate' ? 'end' : after.inCheck() ? 'check' : m.cap ? 'capture' : m.castle ? 'castle' : 'move');

// The opponent's move comes when no finger is on the screen. Android vibrates all the same. An iPhone lets a page flip a switch by
// itself only up to iOS 26.4, through the switch's label and within a second of a tap, which Safari hands on to timers set during it.
// From iOS 26.5 on such a click no longer counts (WebKit fc1ef83), and there is no other way. The first line finds out which one it is.
const flips = apple && (() => { let yes = false; const l = document.createElement('label'); l.innerHTML = '<input type="checkbox">'; l.firstChild.onclick = e => { yes = e.isTrusted; }; l.click(); return yes; })();
let due = false, timers = [], knob = null;
const knock = () => {
  if (!due) return; due = false;
  if (!knob) { knob = document.createElement('label'); knob.innerHTML = '<input type="checkbox" switch>'; }
  knob.click();
};
if (flips) for (const type of ['touchend', 'click']) document.addEventListener(type, e => {
  if (!e.isTrusted) return;
  timers.forEach(clearTimeout); timers = [];
  for (let t = 200; t < 1000; t += 30) timers.push(setTimeout(knock, t));
}, { capture: true, passive: true });
export function feelReply(after, m) { feel(after, m); if (flips && on) { due = true; setTimeout(knock, 45); } }

export const tick = () => on && apple ? '<label class="tick" aria-hidden="true"><input type="checkbox" switch tabindex="-1"></label>' : '';
export const ticks = apple;
// the switch clicks a second time on its own; only the finger's click counts
if (apple) document.addEventListener('click', e => { if (e.target.closest?.('.tick,.grip') && e.target.tagName === 'INPUT') e.stopPropagation(); }, true);

export const grip = () => on && apple ? '<i class="grip" aria-hidden="true"><input type="checkbox" switch tabindex="-1"></i>' : '';

// The switch under a finger that drags. Safari ticks each time the finger crosses the switch's middle, once it has held the switch
// for 0.2 s, and when the finger lets go of a switch that it has not crossed yet. So the switch is made much wider than the screen
// and moves along with the finger, which stays a quarter of the way in. To tick, it jumps: the finger is then three quarters in.
// Seen in WebKit's CheckboxSwitch.cpp; first done by github.com/ilyassesalama/vibration.
const WIDE = 4000, HELD = 250;
export class Hold {
  constructor(host, touch) {
    Object.assign(this, { host, input: host.firstChild, id: touch.identifier, start: performance.now(), far: false, spot: -1, due: false });
    this.place(touch.clientX);
  }
  place(x) {
    const s = this.input.style, r = this.host.getBoundingClientRect();
    s.inset = 'auto'; s.top = '0'; s.height = '8px'; s.width = WIDE + 'px'; s.pointerEvents = 'none';
    s.left = `${x - r.left - WIDE * (this.far ? 0.75 : 0.25)}px`;
    this.input.offsetWidth; // Safari reads the new place right after this
  }
  // spot: the square under the finger that the piece can go to, or -1. Every new one ticks once.
  move(x, spot) {
    if (spot !== this.spot) { this.spot = spot; this.due = spot >= 0; }
    if (this.due && performance.now() - this.start >= HELD) { this.due = false; this.far = !this.far; }
    this.place(x);
  }
  // tick: the piece was dropped where it can go
  end(tick, then) {
    const i = this.input, rest = () => { i.removeAttribute('style'); i.checked = false; then(); };
    if (tick) { i.checked = !i.checked; setTimeout(rest); return; } // forgets the crossings, so letting go ticks
    // a switch that is not drawn does not tick; it stays away until Safari's 0.2 s are over
    i.style.display = 'none'; i.offsetWidth;
    setTimeout(rest, Math.max(0, this.start + HELD + 50 - performance.now()));
  }
}
