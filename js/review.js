// Turns engine evaluations into the review: expected points, move categories, accuracy, game rating, phases, key moments.
import { VALUE } from './chess.js';
import { strength } from './rating.js';
import { captureGain, losses, sacrifice, fork, threat } from './tactics.js';

export const CLASSES = ['brilliant', 'great', 'tricky', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];

// Win chance (0 to 1) for White, for the graph, the bar and the coach's words. Slope from Lichess's published curve.
const K = 0.00368208;
export const points = (s, k = K) => s.mate !== null && s.mate !== undefined ? (s.mate > 0 || (s.mate === 0 && s.won > 0) ? 1 : 0) : 1 / (1 + Math.exp(-k * Math.max(-2000, Math.min(2000, s.cp))));

// Moves are judged by expected points, and those depend on the player's rating, as on Chess.com: the stronger the player, the more
// a pawn decides. For titled players the slope gives the limits that Chess.com's own scores show (from a level game 12, 29 and 59
// hundredths of a pawn), for weak ones it is a little stricter than theirs.
const slope = elo => 0.0045 * (1 + 0.00035 * (Math.max(300, Math.min(2700, elo || 1500)) - 1200));

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mated = s => s.mate !== null && s.mate !== undefined;

// What a move costs, in expected points. had, has: scores before and after it, side: the mover. material(): what the move loses on the
// board beyond what the best move would have, few: the mover has less than ten points of pieces left.
// The curve alone is too kind in three places, as 1,024 games show that carry Chess.com's label on every move (19 of them by players
// rated 390 to 830, the others by titled players):
// - Decided games. There the curve is flat, so nothing would cost anything any more. Chess.com goes on counting: a move is bad once it
//   gives away 1.3 pawns, for strong players 3, and a mistake if a piece goes for nothing in a lost game.
// - A mate that is let go. In one or two moves it is a miss, however good the game still is.
// - A mate that is allowed. In three moves or fewer it is a mistake, however bad the game was.
export function price({ had, has, side, elo, few = false, material = () => 0 }) {
  const e = clamp(elo || 1500, 300, 2700), k = slope(elo), club = e < 2000, value = s => side > 0 ? points(s, k) : 1 - points(s, k), loss = Math.max(0, value(had) - value(has));
  const before = mated(had) ? had.mate * side : 0, after = mated(has) ? has.mate * side || (has.won === side ? 1 : -1) : 0, a = mated(has) ? 0 : has.cp * side;
  if (before > 0) {
    if (after < 0) return { loss };
    if (!after) return before <= 2 ? { loss: Math.max(loss, 0.12), miss: true } : a >= 700 ? { loss: 0.03 } : { loss: Math.max(loss, 0.10), miss: true };
    const late = after - before + 1; // moves lost on the way to mate
    if (late <= 0) return { loss: 0, same: true };
    if (club ? before === 1 || (before === 2 && late > 2) : before === 1 && late > 3) return { loss: 0.12, miss: true };
    return { loss: before < 5 && late > (club ? 1 : 2) ? 0.03 : 0.01 };
  }
  if (before < 0) return !after || after <= before ? { loss: 0, same: true } : { loss: after >= -2 && after - before > 1 ? 0.06 : 0.01 };
  const h = had.cp * side;
  if (after < 0) return { loss: Math.max(loss, after >= -3 ? 0.10 : club && h > -1200 ? 0.05 : 0.03) };
  if (after > 0) return { loss: 0 };
  const strong = clamp((e - 1000) / 1300, 0, 1), away = h - a;
  const pawns = Math.max(0, Math.min(1000 - 200 * strong, h) - Math.max(-1500, a)) / 100, tail = Math.min(0.19, 0.037 * (1 - 0.6 * strong) * pawns * (few ? 0.4 : 1));
  const piece = Math.abs(h) > 400 && away >= (h > 0 ? 100 : 40 + 60 * strong) && material() >= 300;
  return { loss: Math.max(loss, tail, piece ? 0.10 : 0) };
}

// Material the mover of pos loses in the engine's line after the move, beyond what it loses after the best one
export const given = (pos, next, plan, reply) => losses(next, reply, pos.turn).amount - Math.max(0, losses(pos, plan, pos.turn, 9).amount);

// Accuracy of one move, from the expected points it lost, and of a whole game: a mean in which bad moves count more, without forced
// moves. Shape after Lichess's published formula; both numbers fitted to the accuracy Chess.com gave 130 players in 65 games
// (average distance 5 points, on games left out of the fit as well).
export const moveAccuracy = loss => Math.max(0, Math.min(100, 103.1668 * Math.exp(-8.5 * Math.max(0, loss)) - 3.1669));

// Engine result (side to move) -> score from White's view
export function scoreOf(line, turn) {
  return line.mate !== null && line.mate !== undefined ? { cp: null, mate: line.mate * turn } : { cp: line.cp * turn, mate: null };
}

export function finalScore(pos) {
  if (pos.moves().length === 0 && pos.inCheck()) return { cp: null, mate: 0, won: -pos.turn };
  return { cp: 0, mate: null };
}

function phasesOf(positions) {
  const heavy = p => p.b.reduce((n, v) => n + (Math.abs(v) > 1 && Math.abs(v) < 6 ? 1 : 0), 0);
  const back = (p, side) => { let n = 0; for (let f = 0; f < 8; f++) if (p.b[(side > 0 ? 0 : 56) + f] * side > 0) n++; return n; };
  let mid = positions.length, end = positions.length;
  for (let i = 0; i < positions.length; i++) {
    const n = heavy(positions[i]);
    if (mid === positions.length && (n <= 10 || back(positions[i], 1) < 4 || back(positions[i], -1) < 4 || i >= 30)) mid = i;
    if (n <= 6) { end = i; break; }
  }
  return { mid: Math.min(mid, end), end };
}

const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

export function gameAccuracy(list) {
  const l = list.some(m => m.legal > 1) ? list.filter(m => m.legal > 1) : list; if (!l.length) return null;
  return mean(l.map(m => Math.max(m.acc, 1) ** 0.4)) ** 2.5;
}

// Hundredths of a pawn for the mover, mates beyond everything else
const pawns = (s, side) => s.mate !== null ? (s.mate * side > 0 || (s.mate === 0 && s.won === side) ? 3000 : -3000) : s.cp * side;

// game: from readPgn. evals[i]: engine result for positions[i]. book: Openings. elo: ratings on Chess.com's scale, by side
export function review(game, evals, book, elo = { 1: strength(game.tags, 1), [-1]: strength(game.tags, -1) }) {
  const { positions, moves } = game, n = moves.length;
  const score = positions.map((p, i) => evals[i] && evals[i].lines.length ? scoreOf(evals[i].lines[0], p.turn) : finalScore(p));
  const white = score.map(s => points(s));
  // expected points of every position as each player's rating sees them, from that player's side
  const seen = {}; for (const side of [1, -1]) { const k = slope(elo[side]); seen[side] = score.map(s => side > 0 ? points(s, k) : 1 - points(s, k)); }
  const phase = phasesOf(positions);
  const out = [];
  let inBook = true, opening = null;

  for (let i = 0; i < n; i++) {
    const pos = positions[i], next = positions[i + 1], m = moves[i], side = pos.turn;
    const lines = evals[i].lines, top = lines[0], second = lines[1], reply = evals[i + 1].lines;
    const mine = x => side > 0 ? x : 1 - x, k = slope(elo[side]), worth = (l, turn) => mine(points(scoreOf(l, turn), k));
    const isTop = top.pv[0] === m.uci || next.ending() === 'mate', legal = pos.moves().length, best = pos.fromUci(top.pv[0]);
    const before = mine(white[i]), after = isTop ? Math.max(mine(white[i + 1]), before) : mine(white[i + 1]);

    // Chess.com's limits: nothing lost is best, up to 0.02 excellent, 0.05 good, 0.10 inaccuracy, 0.20 mistake, more is a blunder
    const had = seen[side][i], has = isTop ? Math.max(seen[side][i + 1], had) : seen[side][i + 1];
    const cost = isTop ? { loss: 0 } : price({ had: score[i], has: score[i + 1], side, elo: elo[side], few: pos.material(side) < 1000, material: () => reply.length ? given(pos, next, top.pv, reply[0].pv) : 0 }), loss = cost.loss;
    let cls = isTop || cost.same ? 'best' : loss < 0.02 ? 'excellent' : loss < 0.05 ? 'good' : loss < 0.10 ? 'inaccuracy' : loss < 0.20 ? 'mistake' : 'blunder';

    const prev = out[i - 1];
    const recapture = !!(prev && m.cap && moves[i - 1].cap && moves[i - 1].to === m.to);
    const gift = prev ? prev.loss : 0;                             // what the opponent's last move gave away
    const flags = { forced: legal === 1, only: false, sac: null, recapture };

    if (inBook && book && book.has(next)) {
      const o = book.name(next); if (o) opening = { ...o, ply: i + 1 };
      if (before - after < 0.10) cls = 'book'; else inBook = false;
    } else inBook = false;

    if (cls !== 'book' && legal > 1) {
      const alt = second ? worth(second, side) : null, cp = x => pawns(x, side);
      const sac = gem(pos, m, i ? positions[i - 1] : null, { top: isTop, loss, elo: elo[side], had: cp(score[i]), has: cp(score[i + 1]), other: isTop ? (second ? cp(scoreOf(second, side)) : null) : cp(score[i]) });
      if (sac) {
        cls = 'brilliant'; flags.sac = sac;
      } else if (isTop && next.ending() !== 'mate' && alt !== null && had - alt >= 0.10 && had >= 0.42 && alt < 0.70 && !recapture && !easy(pos, m, prev)) {
        // great: the only good move. Every other one would be a mistake
        cls = 'great'; flags.only = true;
      } else if (cost.miss) {
        cls = 'miss';
      } else if (gift >= 0.10 && loss >= 0.10 && had >= 0.45 && (has >= 0.25 || has >= seen[side][i - 1] - 0.10)) {
        // miss: the opponent's mistake was the chance, and it went by. Whoever ends up lost instead has blundered
        cls = 'miss';
      } else if ((cls === 'good' || cls === 'inaccuracy') && !recapture && has >= 0.35 && !retreat(pos, m) && reply.length > 1) {
        // tricky: a sacrifice, a fork or a mate threat that the best move did not have, and the other side has to find its answer
        const gap = Math.abs(worth(reply[0], -side) - worth(reply[1], -side)), idea = gap >= 0.06 && trick(pos, next, m);
        if (idea && idea !== trick(pos, pos.play(best), best)) { cls = 'tricky'; flags.idea = idea; flags.hard = gap >= 0.10; if (idea === 'sac') flags.sac = sacrifice(pos, m); }
      }
    }
    out.push({
      ply: i, side, cls, loss, swing: Math.max(0, had - has), drop: isTop ? 0 : Math.max(0, before - after), before, after, legal, ...flags,
      score: score[i + 1], prevScore: score[i], white: white[i + 1],
      best: best ? { uci: top.pv[0], san: pos.san(best) } : null, line: top.pv, reply: reply[0] ? reply[0].pv : [],
      depth: evals[i].depth, phase: i < phase.mid ? 0 : i < phase.end ? 1 : 2, gift,
      acc: cls === 'book' || isTop ? 100 : moveAccuracy(loss), name: opening,
    });
  }

  const player = side => {
    const own = out.filter(m => m.side === side), counts = Object.fromEntries(CLASSES.map(c => [c, 0]));
    own.forEach(m => counts[m.cls]++);
    return {
      moves: own.length, counts, accuracy: gameAccuracy(own),
      loss: mean(own.map(m => m.loss)) || 0,
      phases: [0, 1, 2].map(p => { const l = own.filter(m => m.phase === p); return l.length ? { accuracy: gameAccuracy(l), book: l.every(m => m.cls === 'book'), moves: l.length } : null; }),
    };
  };
  return { moves: out, score, white, phase, opening, elo, players: { 1: player(1), [-1]: player(-1) } };
}

// Brilliant: a good piece sacrifice, best or nearly best, that does not leave the player worse off, and the game was not won
// already without it. Below a rating of 1000 Chess.com is more generous, with the loss and with what counts as a sacrifice.
// had, has: the score before and after, other: with the best other move, all in hundredths of a pawn for the mover.
function gem(pos, m, was, { top, loss, elo, had, has, other }) {
  const free = elo !== null && elo < 1000;
  if (loss >= (free ? 0.075 : 0.045) || other === null || has < -50 || (top && had < -50)) return null;
  if (other > (had === 3000 && other < 3000 ? 1100 : 600) || (Math.abs(had) < 10 && Math.abs(other) < 10)) return null;
  return sacrifice(pos, m, was, free);
}

// Nothing to find: a piece that hangs or a cheap one that takes a dearer one
const easy = (pos, m, prev) => m.cap > 0 && (captureGain(pos, m) >= 200 || (VALUE[m.cap] >= VALUE[m.piece] && !(prev && prev.legal === 1)));

// What makes a move hard to answer: a piece offered, a fork or a mate threat
function trick(pos, next, m) {
  if (sacrifice(pos, m)) return 'sac';
  if (fork(next, m.to)) return 'fork';
  const t = threat(pos, next);
  return t && t.type === 'mate' ? 'mate' : null;
}
// The piece was in danger and just steps back
const retreat = (pos, m) => m.piece > 1 && !m.cap && pos.exchange(m.from, -pos.turn) > 0;
