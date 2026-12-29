// Finds the ideas behind a move: captures that pay, sacrifices, forks, pins, skewers, discovered attacks.
import { VALUE, DIAG, LINE, KNIGHT, KING, file, rank } from './chess.js';

const abs = Math.abs;

// Material the mover wins with capture m once the other side has answered on that square.
export function captureGain(pos, m) {
  const after = pos.play(m);
  let v = VALUE[m.cap] + (m.promo ? VALUE[m.promo] - 100 : 0);
  return v - after.exchange(m.to, after.turn);
}

// Best capture for the side to move: { gain, move } or null
export function bestCapture(pos) {
  let best = null;
  for (const m of pos.moves()) {
    if (!m.cap && !m.promo) continue;
    const gain = captureGain(pos, m);
    if (!best || gain > best.gain || (gain === best.gain && m.piece < best.move.piece)) best = { gain, move: m };
  }
  return best;
}

// How much material move m puts at risk (0 = nothing), after counting what it takes.
export function risk(pos, m) {
  const c = bestCapture(pos.play(m));
  return c ? { net: c.gain - VALUE[m.cap] - (m.promo ? VALUE[m.promo] - 100 : 0), move: c.move } : { net: -VALUE[m.cap], move: null };
}

// What the other side can take after move m, a knight or more: { square, piece, net, keep, mate, promo, moved, old }
// net: the material they win by taking, less what m itself took. keep: what is left of it after our next move at the latest.
// mate: whoever takes is mated next move. promo: we win it back by promoting. old: it could be taken before their last move too.
function offers(pos, m, was) {
  const next = pos.play(m), got = VALUE[m.cap] + (m.promo ? VALUE[m.promo] - 100 : 0), out = new Map();
  for (const x of next.moves()) {
    if (x.cap < 2) continue;
    const gain = captureGain(next, x) - got; if (gain < 90) continue;
    const then = next.play(x), o = out.get(x.to) || { square: x.to, piece: x.cap, net: 0, keep: -Infinity, mate: true, promo: false };
    o.net = Math.max(o.net, gain);
    if (!mateInOne(then)) {
      const c = bestCapture(then), left = VALUE[x.cap] + (x.promo ? VALUE[x.promo] - 100 : 0) - got - Math.max(0, c ? c.gain : 0);
      o.mate = false; if (left > o.keep) { o.keep = left; o.promo = !!c?.move.promo; }
    }
    out.set(x.to, o);
  }
  for (const o of out.values()) { o.moved = o.square === m.to; o.old = !o.moved && !!was && was.moves().some(x => x.to === o.square && x.cap && captureGain(was, x) >= o.net - 60); }
  return [...out.values()].sort((a, b) => b.net - a.net);
}

// A piece sacrifice: the other side can win a knight or more, the mover could have avoided that, and it is not simply won back.
// Measured on 95 moves that Chess.com calls brilliant. free: the looser measure Chess.com takes for players below 1000.
export function sacrifice(pos, m, was = null, free = false) {
  const list = offers(pos, m, was);
  if (!list.length) return null;
  const real = o => o.moved ? o.mate || (free ? o.net >= 100 : o.keep >= 100 || o.promo || (o.piece === 5 && o.net >= 180))
    : !pos.inCheck() && (free || !o.old) && (o.mate || o.keep >= 100);
  const o = list.find(real); if (!o) return null;
  for (const x of pos.moves()) if ((x.from !== m.from || x.to !== m.to || x.promo !== m.promo) && risk(pos, x).net <= list[0].net - 90) return { piece: o.piece, square: o.square, net: o.net, moved: o.moved };
  return null;
}

// Enemy pieces that the piece on s attacks and that are worth attacking.
function targets(pos, s) {
  const { b } = pos, v = b[s], us = Math.sign(v), out = [];
  for (const t of pos.reach(s)) {
    if (b[t] * us >= 0) continue;
    const k = abs(b[t]);
    if (k === 6) out.push(t);
    else if (VALUE[k] > VALUE[abs(v)] + 50) out.push(t);
    else if (k > 1 || abs(v) === 1) { if (!pos.attackers(t, -us).length) out.push(t); }
    else if (k === 1 && !pos.attackers(t, -us).length) out.push(t);
  }
  return out;
}

// pos: position after the move, s: square of the moved piece
export function fork(pos, s) {
  const us = Math.sign(pos.b[s]);
  if (pos.exchange(s, -us) > 0) return null;                       // the forking piece can simply be taken
  const t = targets(pos, s).sort((x, y) => VALUE[abs(pos.b[y])] - VALUE[abs(pos.b[x])]);
  const big = t.filter(x => abs(pos.b[x]) > 1);
  if (big.length >= 2) return big.slice(0, 2);
  return null;
}

// Pins and skewers made by the slider on s
export function line(pos, s) {
  const { b } = pos, v = b[s], us = Math.sign(v), k = abs(v);
  if (k < 3 || k > 5 || pos.exchange(s, -us) > 0) return null;
  const rays = [...(k !== 4 ? DIAG[s] : []), ...(k !== 3 ? LINE[s] : [])];
  let found = null;
  for (const ray of rays) {
    const hit = ray.filter(t => b[t]).slice(0, 2);
    if (hit.length < 2 || b[hit[0]] * us > 0 || b[hit[1]] * us > 0) continue;
    const [x, y] = hit, kx = abs(b[x]), ky = abs(b[y]);
    const worthX = VALUE[kx], worthY = VALUE[ky];
    if (kx === 6 || (worthX > worthY && worthX > VALUE[k] && ky > 1)) {
      if (ky > 1 && (worthY > VALUE[k] || !pos.attackers(y, -us).length)) found = found || { type: 'skewer', front: x, back: y };
    } else if (kx > 1 && (ky === 6 || (worthY > worthX && worthY > VALUE[k] + 50))) {
      found = { type: 'pin', front: x, back: y, absolute: ky === 6 };
    }
  }
  return found;
}

// A slider behind the moved piece now attacks something new.
export function discovered(before, after, m) {
  const us = before.turn, out = [];
  for (let s = 0; s < 64; s++) {
    const v = after.b[s] * us;
    if (v < 3 || v > 5 || s === m.to) continue;
    const old = before.reach(s);
    if (!old.includes(m.from)) continue;
    for (const t of after.reach(s)) {
      if (after.b[t] * us >= 0 || old.includes(t)) continue;
      const k = abs(after.b[t]);
      if (k === 6 || VALUE[k] > VALUE[v] + 50 || (k > 1 && !after.attackers(t, -us).length)) out.push({ from: s, target: t });
    }
  }
  return out.sort((x, y) => VALUE[abs(after.b[y.target])] - VALUE[abs(after.b[x.target])])[0] || null;
}

// The same position with the other side to move (null if that is impossible)
export function pass(pos) {
  if (pos.inCheck()) return null;
  const p = pos.clone(); p.turn = -p.turn; p.ep = -1;
  return p;
}

export function mateInOne(pos) {
  for (const m of pos.moves()) { const p = pos.play(m); if (p.inCheck() && !p.moves().length) return m; }
  return null;
}

// What the side that just moved threatens next: mate in one, or a capture that pays and did not before.
export function threat(before, after) {
  const p = pass(after);
  if (!p) return null;
  const mate = mateInOne(p);
  if (mate) { const q = pass(before) ? before : null; if (!q || !mateInOne(q)) return { type: 'mate', move: mate }; }
  const c = bestCapture(p);
  if (c && c.gain >= 200 && c.move.cap > 1) {
    const was = bestCapture(before);
    if (!was || was.gain < c.gain - 50) return { type: 'capture', move: c.move, piece: c.move.cap, square: c.move.to };
  }
  return null;
}

// What `side` loses along a line of UCI moves, measured where the captures have settled.
// -> { amount, own: [piece kinds lost], theirs: [piece kinds won] }
export function losses(pos, ucis, side, plies = 8) {
  const count = p => { const c = new Int8Array(14); for (const v of p.b) if (v) c[v * side > 0 ? abs(v) : 7 + abs(v)]++; return c; };
  const start = count(pos);
  let p = pos, out = { amount: 0, own: [], theirs: [] };
  for (const u of ucis.slice(0, plies)) {
    const m = p.fromUci(u); if (!m) break;
    p = p.play(m);
    const c = bestCapture(p);
    if (c && c.gain > 0) continue;
    const now = count(p), own = [], theirs = [];
    for (let k = 5; k > 0; k--) {
      for (let n = start[k] - now[k]; n > 0; n--) own.push(k);
      for (let n = start[7 + k] - now[7 + k]; n > 0; n--) theirs.push(k);
    }
    for (const k of [...own]) { const i = theirs.indexOf(k); if (i >= 0) { theirs.splice(i, 1); own.splice(own.indexOf(k), 1); } }  // equal trades cancel out
    out = { amount: own.reduce((x, k) => x + VALUE[k], 0) - theirs.reduce((x, k) => x + VALUE[k], 0), own, theirs };
  }
  return out;
}

const centre = [27, 28, 35, 36];
const home = { 1: [1, 6, 2, 5], [-1]: [57, 62, 58, 61] };
export const develops = (m, side) => (m.piece === 2 || m.piece === 3) && home[side].includes(m.from);
export const takesCentre = m => m.piece === 1 && centre.includes(m.to);

export function openFile(pos, s) {
  const us = Math.sign(pos.b[s]);
  let own = 0, foe = 0;
  for (let r = 0; r < 8; r++) { const v = pos.b[r * 8 + file(s)] * us; if (v === 1) own++; if (v === -1) foe++; }
  return own ? null : foe ? 'half' : 'open';
}

export function passed(pos, s) {
  const v = pos.b[s]; if (abs(v) !== 1) return false;
  for (let r = rank(s) + v; r >= 0 && r < 8; r += v) for (let f = Math.max(0, file(s) - 1); f <= Math.min(7, file(s) + 1); f++) if (pos.b[r * 8 + f] === -v) return false;
  return true;
}

// An own piece that was attacked for a gain and is now safe
export function rescues(before, after, m) {
  const us = before.turn, was = pass(before);
  if (!was) return null;
  const c = bestCapture(was);
  if (!c || !c.move.cap || c.gain < 100) return null;
  const now = after.exchange(c.move.to === m.from ? m.to : c.move.to, -us);
  return now <= 0 ? { piece: c.move.cap, square: c.move.to, moved: c.move.to === m.from } : null;
}
export { KNIGHT, KING };
