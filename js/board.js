// The board on screen: pieces, highlights, arrows, tapping and dragging.
import { badge, piece } from './icons.js';
import { feel, tick, ticks, grip, Hold } from './haptics.js';

const at = (s, flip) => { const f = s & 7, r = s >> 3; return flip ? [7 - f, r] : [f, 7 - r]; };
const shift = (s, flip) => { const [x, y] = at(s, flip); return `translate3d(${x * 100}%,${y * 100}%,0)`; };

export function miniBoard(pos, { flip = false, move = null, cls = 'best' } = {}) {
  const put = (s, inner) => { const [x, y] = at(s, flip); return inner(`left:${x * 12.5}%;top:${y * 12.5}%`); };
  let h = '';
  if (move) for (const s of [move.from, move.to]) h += put(s, st => `<i style="${st};background:var(--${cls})"></i>`);
  for (let s = 0; s < 64; s++) if (pos.b[s]) h += put(s, st => piece(Math.abs(pos.b[s]), pos.b[s], 'pc').replace('<svg', `<svg style="${st}"`));
  return h;
}

// open: only the outline, for a move that could have been played
function arrow(a, b, flip, color, open) {
  const [x1, y1] = at(a, flip).map(v => v + 0.5), [x2, y2] = at(b, flip).map(v => v + 0.5);
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, head = 0.36;
  const p = (d, o) => `${(x1 + ux * d - uy * o).toFixed(3)} ${(y1 + uy * d + ux * o).toFixed(3)}`;
  const s = 0.28, e = len - 0.08, n = e - head, w = open ? 0.15 : 0.19;
  const look = open ? `fill="#fff" fill-opacity=".5" stroke="${color}" stroke-width=".055" stroke-dasharray=".13 .07"` : `fill="${color}" fill-opacity=".88" stroke="#fff" stroke-opacity=".8" stroke-width=".035"`;
  return `<path ${look} stroke-linejoin="round" d="M${p(s, -w / 2)}L${p(n, -w / 2)}L${p(n, -w * 1.35)}L${p(e, 0)}L${p(n, w * 1.35)}L${p(n, w / 2)}L${p(s, w / 2)}z"/>`;
}

export class Board {
  // onMove(uci) is called with a legal move the person made
  constructor(el, onMove) {
    this.el = el; this.onMove = onMove;
    this.pc = new Map(); this.pos = null; this.flip = false; this.sel = -1; this.movable = false;
    el.innerHTML = '<svg class="arrows" viewBox="0 0 8 8"></svg>';
    this.arrows = el.firstChild;
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.drag && this.moveDrag(e));
    el.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('pointercancel', () => this.endDrag(true));
    el.addEventListener('lostpointercapture', e => { if (this.drag?.id === e.pointerId) this.endDrag(true); });
    // on an iPhone the target square is tapped as a switch, see haptics.js
    el.addEventListener('change', e => { const to = e.target.closest('.to'); if (to && this.sel >= 0) this.tryMove(this.sel, +to.dataset.s); });
    // and a piece is dragged by a switch that lies over it
    if (ticks) for (const k of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) el.addEventListener(k, e => this.touch(e), { passive: true });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') this.select(-1); });
  }

  // Draws all pieces again, after a change of piece set
  restyle() { this.pc.forEach(e => this.drop(e)); this.pc = new Map(); }
  drop(e) { e.el.remove(); e.grip?.remove(); }

  coords(on, light, dark) {
    this.el.querySelectorAll('.co').forEach(x => x.remove());
    this.el.style.setProperty('--on-l', light); this.el.style.setProperty('--on-d', dark);
    if (!on) return;
    let h = '';
    for (let i = 0; i < 8; i++) {
      const f = this.flip ? 7 - i : i, r = this.flip ? i : 7 - i;
      h += `<span class="co ${i % 2 ? 'l' : ''}" style="left:${i * 12.5 + 9.7}%;top:96.4%">${'abcdefgh'[f]}</span>`;
      h += `<span class="co ${i % 2 ? '' : 'l'}" style="left:.7%;top:${i * 12.5 + 0.9}%">${r + 1}</span>`;
    }
    this.arrows.insertAdjacentHTML('beforebegin', h);
  }

  // opts: { flip, move, cls, showBadge, marks, movable, animate }
  set(pos, o = {}) {
    const flipped = this.flip !== !!o.flip;
    this.flip = !!o.flip; this.movable = !!o.movable;
    this.endDrag(true);
    const old = this.pc, now = new Map(), free = [];
    for (const [s, e] of old) if (pos.b[s] === e.v) now.set(s, e); else free.push([s, e]);
    const order = o.move ? [o.move.to] : [];
    const need = [];
    for (let s = 0; s < 64; s++) if (pos.b[s] && !now.has(s)) need.push(s);
    need.sort((a, b) => (order.includes(b) ? 1 : 0) - (order.includes(a) ? 1 : 0));
    for (const s of need) {
      let k = -1, best = 99;
      free.forEach(([t, e], i) => { if (e.v !== pos.b[s]) return; const d = o.move && o.move.to === s && o.move.from === t ? -1 : Math.max(Math.abs((s & 7) - (t & 7)), Math.abs((s >> 3) - (t >> 3))); if (d < best) { best = d; k = i; } });
      if (k >= 0) { now.set(s, free[k][1]); free.splice(k, 1); }
      else {
        this.arrows.insertAdjacentHTML('beforebegin', piece(Math.abs(pos.b[s]), pos.b[s], 'pc'));
        now.set(s, { v: pos.b[s], el: this.arrows.previousElementSibling });
      }
    }
    free.forEach(([, e]) => this.drop(e));
    const still = flipped || o.animate === false;
    for (const [s, e] of now) {
      if (still) { e.el.style.transition = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { e.el.style.transition = ''; })); }
      e.el.style.transform = shift(s, this.flip);
      e.el.classList.toggle('can', this.movable && pos.b[s] * pos.turn > 0);
    }
    this.pc = now; this.pos = pos;
    this.select(-1); if (ticks) this.grips();
    this.el.querySelectorAll('.hl,.badge,.chk,.ring').forEach(x => x.remove());
    let h = '';
    const box = (s, c, st = '') => `<div class="${c}" style="transform:${shift(s, this.flip)};${st}"></div>`;
    if (o.move) for (const s of [o.move.from, o.move.to]) h += box(s, 'hl', `background:var(--${o.cls || 'great'})`);
    if (pos.inCheck()) h += box(pos.king(pos.turn), 'chk');
    this.arrows.insertAdjacentHTML('beforebegin', h);
    if (o.move && o.cls && o.showBadge) {
      const [x, y] = at(o.move.to, this.flip);
      this.arrows.insertAdjacentHTML('afterend', `<div class="badge" style="left:${Math.min(94.2, (x + 1) * 12.5 - 3.4)}%;top:${Math.max(0, y * 12.5 - 2.4)}%">${badge(o.cls)}</div>`);
    }
    this.mark(o.marks || []);
    this.el.setAttribute('aria-label', o.label || '');
  }

  mark(list) {
    this.arrows.innerHTML = list.filter(m => m.from !== m.to).map(m => arrow(m.from, m.to, this.flip, `var(--${m.color || (m.good ? 'best' : 'blunder')})`, m.open)).join('');
  }

  // Marks the piece that has to move, as a hint
  ring(s) { this.arrows.insertAdjacentHTML('beforebegin', `<div class="ring" style="transform:${shift(s, this.flip)}"></div>`); }

  select(s) {
    this.sel = s;
    this.el.querySelectorAll('.sel,.to').forEach(x => x.remove());
    if (s < 0) return;
    let h = `<div class="sel" style="transform:${shift(s, this.flip)}"></div>`;
    const seen = new Set();
    for (const m of this.pos.moves(s)) { if (seen.has(m.to)) continue; seen.add(m.to); h += `<div class="to ${m.cap ? 'x' : ''}" data-s="${m.to}" style="transform:${shift(m.to, this.flip)}">${tick()}</div>`; }
    this.arrows.insertAdjacentHTML('beforebegin', h);
  }

  // iPhone: a switch over every piece that can move. The one in the hand stays as it is.
  grips() {
    const html = grip();
    for (const [s, e] of this.pc) {
      const can = html && e.el.classList.contains('can');
      if (can && !e.grip) { this.arrows.insertAdjacentHTML('beforebegin', html); e.grip = this.arrows.previousElementSibling; }
      if (!e.grip || e.grip === this.held?.host) continue;
      e.grip.hidden = !can; e.grip.style.transform = shift(s, this.flip);
    }
  }

  touch(e) {
    if (e.type === 'touchstart') {
      const g = e.target.closest?.('.grip');
      if (g && !this.held && e.targetTouches.length === 1) { this.held = new Hold(g, e.targetTouches[0]); this.held.drag = this.drag; }
      return;
    }
    const h = this.held, d = h?.drag, t = h && [...e.changedTouches].find(x => x.identifier === h.id);
    if (!t) return;
    const s = d?.on && !d.off ? this.squareAt(t, d.r) : -1, spot = d && s !== d.s && d.goals.has(s) ? s : -1;
    if (e.type === 'touchmove') { h.move(t.clientX, spot); return; }
    this.held = null; h.end(e.type === 'touchend' && spot >= 0, () => this.grips());
  }

  squareAt(e, r = this.el.getBoundingClientRect()) {
    const x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return -1;
    return this.flip ? y * 8 + 7 - x : (7 - y) * 8 + x;
  }

  down(e) {
    if (!this.movable || !this.pos || this.drag || e.button || e.target.closest('.promo,.tick')) return;
    const s = this.squareAt(e);
    if (s < 0) return;
    if (this.sel >= 0 && this.pos.moves(this.sel).some(m => m.to === s)) { e.preventDefault(); this.tryMove(this.sel, s); return; }
    if (this.pos.b[s] * this.pos.turn > 0) {
      if (!e.target.closest('.grip')) e.preventDefault();
      const was = this.sel, r = this.el.getBoundingClientRect(), z = r.width / 8, [x, y] = at(s, this.flip), touch = e.pointerType === 'touch';
      this.select(s);
      // the board is measured once; while dragging nothing but the piece's transform changes
      this.drag = {
        s, r, z, id: e.pointerId, el: this.pc.get(s).el, on: false, again: was === s, goals: new Set(this.pos.moves(s).map(m => m.to)), over: -1, start: 0, frame: 0,
        x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, slack: touch ? 5 : 3,
        // from the finger to the middle of the piece at the start, and how far above the finger the piece floats
        gx: r.left + (x + 0.5) * z - e.clientX, gy: r.top + (y + 0.5) * z - e.clientY, lift: touch ? z * 0.7 : 0, size: touch ? 1.55 : 1.12,
      };
      this.el.setPointerCapture?.(e.pointerId);
    } else this.select(-1);
  }

  moveDrag(e) {
    const d = this.drag;
    if (e.pointerId !== d.id) return;
    d.x = e.clientX; d.y = e.clientY;
    if (d.on || Math.hypot(d.x - d.x0, d.y - d.y0) < d.slack) return;
    d.on = true; d.start = performance.now(); d.el.classList.add('drag');
    this.arrows.insertAdjacentHTML('beforebegin', '<div class="over" hidden></div>');
    d.mark = this.arrows.previousElementSibling;
    const step = now => { if (this.drag !== d) return; this.follow(d, now); d.frame = requestAnimationFrame(step); };
    this.follow(d, d.start); d.frame = requestAnimationFrame(step);
  }

  // Once per frame: the piece swings from its square to the finger, grows a little and then stays with the finger
  follow(d, now) {
    const t = Math.max(0, Math.min(1, (now - d.start) / 130)), k = 1 - (1 - t) ** 3, half = d.z / 2;
    const x = d.x - d.r.left + d.gx * (1 - k) - half, y = d.y - d.r.top + d.gy * (1 - k) - d.lift * k - half;
    d.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(1 + (d.size - 1) * k).toFixed(3)})`;
    const s = this.squareAt({ clientX: d.x, clientY: d.y }, d.r), to = d.goals.has(s) ? s : -1;
    if (to !== d.over) { d.over = to; d.mark.hidden = to < 0; if (to >= 0) d.mark.style.transform = shift(to, this.flip); }
  }

  up(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return;
    const s = this.squareAt(e, d.r);
    this.endDrag(false);
    if (d.on) {
      if (s !== d.s && d.goals.has(s)) this.tryMove(d.s, s);
      else d.el.style.transform = shift(d.s, this.flip);
    } else if (d.again) this.select(-1);
  }

  endDrag(back) {
    const d = this.drag; if (!d) return;
    this.drag = null; d.off = back; cancelAnimationFrame(d.frame); d.el.classList.remove('drag'); d.mark?.remove();
    if (back) d.el.style.transform = shift(d.s, this.flip);
  }

  tryMove(from, to) {
    const l = this.pos.moves(from).filter(m => m.to === to);
    this.select(-1);
    if (!l.length) return;
    feel(this.pos.play(l[0]), l[0]);
    if (l.length === 1) { this.onMove(this.pos.uci(l[0])); return; }
    const box = document.createElement('div'); box.className = 'promo';
    box.innerHTML = `<div>${l.map(m => `<button type="button" data-u="${this.pos.uci(m)}">${piece(m.promo, this.pos.turn)}</button>`).join('')}</div>`;
    // the tap that opened the choice ends in a click of its own; only a new press counts
    let pressed = false; box.onpointerdown = () => { pressed = true; };
    box.onclick = e => { if (!pressed && e.detail) return; const b = e.target.closest('button'); box.remove(); if (b) this.onMove(b.dataset.u); else this.set(this.pos, this.last || { flip: this.flip, movable: true }); };
    this.el.append(box);
  }
}
