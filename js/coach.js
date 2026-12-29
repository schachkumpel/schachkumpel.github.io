// Works out what to say about a move. Returns facts only; the wording for each language is in i18n.js.
import { VALUE, file, rank } from './chess.js';
import { captureGain, fork, line, discovered, threat, develops, takesCentre, openFile, passed, rescues, losses, pass } from './tactics.js';

const abs = Math.abs;
const heavy = p => p.b.reduce((n, v) => n + (abs(v) > 1 && abs(v) < 6 ? 1 : 0), 0);

// The main idea of move m in pos. strong: it wins something or threatens to.
export function idea(pos, m, mateIn = null, prev = null) {
  const next = pos.play(m), side = pos.turn, at = m.to;
  const end = next.ending();
  if (end === 'mate') return { k: 'mate', strong: true };
  if (end === 'stalemate') return { k: 'stalemate' };
  const arrow = (a, b) => ({ from: a, to: b });
  if (mateIn !== null && mateIn > 0 && mateIn <= 6) return { k: 'mateIn', n: mateIn, strong: true };
  if (m.promo) return { k: 'promote', piece: m.promo, strong: true };
  const gain = m.cap ? captureGain(pos, m) : 0;
  if (prev && prev.cap && prev.to === at && m.cap && gain >= 60) return { k: 'retakes', sq: at, strong: gain >= 180 };
  if (gain >= 180) {
    const free = !pos.attackers(at, -side).length;
    if (m.cap === 4 && gain < 250) return { k: 'exchange', sq: at, strong: true };
    return { k: 'wins', piece: m.cap, sq: at, free, strong: true };
  }
  if (m.cap && gain <= -60) return { k: 'gives', a: m.piece, b: m.cap };
  const f = fork(next, at);
  if (f) return { k: 'fork', a: abs(next.b[f[0]]), b: abs(next.b[f[1]]), strong: true, marks: f.map(t => arrow(at, t)) };
  const l = line(next, at);
  if (l && l.type === 'skewer') return { k: 'skewer', a: abs(next.b[l.front]), b: abs(next.b[l.back]), strong: true, marks: [arrow(at, l.back)] };
  const d = discovered(pos, next, m);
  if (d) return { k: abs(next.b[d.target]) === 6 ? 'discoveredCheck' : 'discovered', piece: abs(next.b[d.from]), target: abs(next.b[d.target]), strong: true, marks: [arrow(d.from, d.target)] };
  const t = threat(pos, next);
  if (t && t.type === 'mate') { const q = pass(next); return { k: 'threatMate', san: q.san(t.move), strong: true, marks: [arrow(t.move.from, t.move.to)] }; }
  if (l && l.absolute) return { k: 'pin', a: abs(next.b[l.front]), b: 6, strong: false, marks: [arrow(at, l.back)] };
  if (gain >= 90 && m.cap === 1) return { k: 'pawn', sq: at, strong: gain >= 90 };
  if (m.castle) return { k: 'castle' };
  if (m.cap && gain > -60) return m.cap === m.piece ? { k: 'trade', piece: m.piece } : abs(VALUE[m.cap] - VALUE[m.piece]) <= 50 ? { k: 'swap', a: m.piece, b: m.cap } : { k: 'takes', piece: m.cap, sq: at };
  if (t && t.type === 'capture') return { k: 'threat', piece: t.piece, sq: t.square, marks: [arrow(t.move.from, t.move.to)] };
  const r = rescues(pos, next, m);
  if (r) return r.moved ? { k: 'saves', piece: r.piece } : { k: 'protects', piece: r.piece, sq: r.square };
  if (l) return { k: 'pin', a: abs(next.b[l.front]), b: abs(next.b[l.back]), marks: [arrow(at, l.back)] };
  if (m.piece === 1 && passed(next, at) && (side > 0 ? rank(at) >= 4 : rank(at) <= 3)) return { k: 'passed' };
  if (m.piece === 4 && file(m.from) !== file(at)) { const o = openFile(next, at); if (o) return { k: o === 'open' ? 'openFile' : 'halfFile', file: 'abcdefgh'[file(at)] }; }
  if (develops(m, side) && heavy(next) >= 9 && pos.full <= 20) return { k: 'develops', piece: m.piece };
  if (takesCentre(m)) return { k: 'centre' };
  if (m.piece === 6 && heavy(next) <= 6) return { k: 'king' };
  if (next.inCheck()) return { k: 'check' };
  return null;
}

const mover = (score, side) => score.mate === null || score.mate === undefined ? null : score.mate * side;

// Facts about move i of a review
export function explain(game, rev, i) {
  const pos = game.positions[i], next = game.positions[i + 1], m = game.moves[i], r = rev.moves[i], side = pos.turn;
  const bad = ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(r.cls), soft = r.cls === 'good' || r.cls === 'tricky';
  const notes = [];
  const played = () => idea(pos, m, mover(r.score, side) > 0 && r.best && r.best.uci === m.uci ? mover(r.score, side) : null, game.moves[i - 1]);

  if (r.cls === 'book') {
    const o = rev.opening;
    return { cls: 'book', notes: [], opening: o };
  }
  if (r.forced) notes.push({ k: 'forced' });

  if (!bad && !soft) {
    const own = played();
    if (r.sac) {
      const reply = r.reply[0] ? next.fromUci(r.reply[0]) : null;
      notes.push({ k: 'sacrifice', piece: r.sac.piece, sq: r.sac.square, moved: r.sac.moved, taken: !!(reply && reply.to === r.sac.square), mate: mover(r.score, side) > 0 ? mover(r.score, side) : null, level: level(r.after) });
      if (own && own.k === 'mate') notes.unshift({ k: 'own', idea: own });
    } else if (own) notes.push({ k: 'own', idea: own });
    if (r.only && !(own && own.k === 'mate')) notes.push({ k: 'only', level: level(r.after) });
    else if (r.gift >= 0.1 && r.after - rev_before(rev, i) >= 0.08) notes.push({ k: 'punishes', san: game.moves[i - 1].san });
    if (!notes.length) notes.push({ k: 'state', white: r.white, score: r.score });
    return { cls: r.cls, notes };
  }

  // What the move allows
  const reply = r.reply[0] ? next.fromUci(r.reply[0]) : null;
  if (bad && reply) {
    const against = mover(r.score, -side), before = mover(r.prevScore, -side);
    const san = next.san(reply), arrow = { from: reply.from, to: reply.to };
    if (against > 0 && against <= 6 && !(before > 0 && before <= against + 1)) notes.push({ k: 'allowsMate', n: against, san, marks: [arrow] });
    else {
      const it = idea(next, reply, null, m), top = r.best ? pos.fromUci(r.best.uci) : null;
      const already = it && top ? sameTrouble(pos, top, it) : false;
      if (it && it.strong && !already && r.cls !== 'miss') {
        if (['wins', 'pawn', 'exchange', 'retakes'].includes(it.k)) notes.push({ k: 'hangs', piece: reply.cap, sq: reply.to, san, free: !!it.free, exchange: it.k === 'exchange', own: reply.to === m.to, marks: [arrow] });
        else notes.push({ k: 'allows', san, idea: it, marks: [arrow, ...(it.marks || [])] });
      } else {
        const lost = losses(next, r.reply, side), had = top ? losses(pos, r.line, side, 9).amount : 0;
        if (r.cls !== 'miss' && lost.amount >= 90 && lost.amount - Math.max(0, had) >= 90) notes.push({ k: 'loses', ...lost, san, marks: [arrow] });
      }
    }
  }
  if (soft) { const own = played(); if (own) notes.push({ k: 'own', idea: own }); if (r.cls === 'tricky') notes.push({ k: 'tricky', hard: r.hard }); }

  // What was better
  if (r.best && r.best.uci !== m.uci) {
    const b = pos.fromUci(r.best.uci), mateIn = mover(r.prevScore, side);
    const it = idea(pos, b, mateIn > 0 ? mateIn : null, game.moves[i - 1]);
    const useful = it && !['check', 'state'].includes(it.k) ? it : null;
    if (bad || !notes.length || r.loss >= 0.02) notes.push({ k: 'better', san: r.best.san, idea: useful, marks: [{ from: b.from, to: b.to, good: true }] });
  }
  if (bad && notes.length < 2 && level(r.before) !== level(r.after)) notes.unshift({ k: 'turns', side, from: level(r.before), to: level(r.after) });
  if (!notes.length) notes.push({ k: 'state', white: r.white, score: r.score });
  return { cls: r.cls, notes: notes.slice(0, 2) };
}

function rev_before(rev, i) { const s = rev.moves[i].side, w = i > 0 ? rev.white[i - 1] : 0.5; return s > 0 ? w : 1 - w; }

// Would the same loss have come after the best move too?
function sameTrouble(pos, top, it) {
  if (it.k !== 'wins' && it.k !== 'pawn') return false;
  const p = pos.play(top);
  return p.b[it.sq] !== 0 && p.moves().some(x => x.to === it.sq && x.cap && captureGain(p, x) >= VALUE[it.piece || 1] - 60);
}

// 4 winning … 0 equal … -4 losing, from the mover's expected points
export function level(p) {
  const d = p - 0.5, a = abs(d), n = a >= 0.38 ? 3 : a >= 0.17 ? 2 : a >= 0.055 ? 1 : 0;
  return Math.sign(d) * n || 0;
}
