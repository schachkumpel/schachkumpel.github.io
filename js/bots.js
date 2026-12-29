// The bots and how each of them picks a move. Stockfish rates every legal move; a bot then chooses the way a player of its
// strength and taste would. careless: how often it only glances at the board. heat: how freely it strays from the best move.
import { VALUE, file, rank } from './chess.js';
import { points } from './review.js';

const near = (a, b) => Math.max(Math.abs(file(a) - file(b)), Math.abs(rank(a) - rank(b)));
const TASTE = {
  // takes whatever it can
  eater: (pos, m) => m.cap ? 0.05 + VALUE[m.cap] / 4500 : 0,
  // runs at the king
  storm: (pos, m, next) => (next.inCheck() ? 0.07 : 0) + (near(m.to, pos.king(-pos.turn)) < near(m.from, pos.king(-pos.turn)) && m.piece > 1 ? 0.025 : 0) + (m.piece === 1 && rank(m.to) * pos.turn > rank(m.from) * pos.turn && file(m.to) > 4 ? 0.012 : 0),
  // tidy: castles early, trades when ahead, leaves the king's pawns alone
  calm: (pos, m) => (m.castle ? 0.06 : 0) + (m.cap === m.piece && pos.material(pos.turn) > pos.material(-pos.turn) ? 0.03 : 0) - (m.piece === 1 && file(m.from) > 4 && pos.full < 20 ? 0.02 : 0),
};
export const BOTS = [
  { id: 'pip', careless: 0.62, heat: 0.12, nodes: 9000, book: 0 },
  { id: 'kalle', careless: 0.34, heat: 0.07, nodes: 15000, book: 2, taste: 'eater' },
  { id: 'wuzi', careless: 0, heat: 0.012, nodes: 70000, book: 6, worst: 5 },
  { id: 'bruno', careless: 0.11, heat: 0.036, nodes: 25000, book: 4, taste: 'storm' },
  { id: 'mira', careless: 0.05, heat: 0.026, nodes: 40000, book: 8, taste: 'calm' },
  { id: 'kauz', careless: 0.02, heat: 0.019, nodes: 70000, book: 14 },
  { id: 'fish', careless: 0, heat: 0, nodes: 1200000, book: 6 },
];
export const bot = id => BOTS.find(b => b.id === id) || BOTS[2];

// Larger is better for the side to move; mates count beyond every material score
const worth = l => l.mate !== null && l.mate !== undefined ? (l.mate > 0 ? 100000 - l.mate : -100000 - l.mate) : l.cp;

// All legal moves, best first. v: expected points for the side to move
export async function rateMoves(engine, pos, nodes, movetime = 2500) {
  const legal = pos.moves(), r = await engine.go(pos.fen(), { nodes, movetime, multipv: legal.length }), by = new Map();
  for (const l of r.lines) if (l.pv[0] && !by.has(l.pv[0])) by.set(l.pv[0], l);
  return legal.map(m => { const uci = pos.uci(m), l = by.get(uci); return l && { m, uci, w: worth(l), v: points({ cp: l.cp, mate: l.mate ?? null }) }; }).filter(Boolean).sort((a, b) => b.w - a.w);
}

// The worst of all legal moves. The candidates at the bottom get a second, closer look.
export async function worstMove(engine, pos) {
  const list = await rateMoves(engine, pos, 160000, 3000);
  if (list.length < 2) return list[0] && { ...list[0], best: list[0].v };
  const low = list.slice(-5);
  for (const x of low) {
    const next = pos.play(x.m), end = next.ending();
    if (end) { x.w = end === 'mate' ? 100000 : 0; continue; }
    const r = await engine.go(next.fen(), { nodes: 70000, movetime: 900, multipv: 1 });
    // one move further on, so a mate for the opponent in n is a mate against the bot in n
    if (r.lines[0]) x.w = -worth(r.lines[0]);
  }
  return { ...low.sort((a, b) => a.w - b.w)[0], best: list[0].v };
}

// What catches the eye at first glance, without checking what comes back
function glance(pos, m, next) {
  let v = m.cap ? 0.05 + VALUE[m.cap] / 3000 : 0;
  if (next.inCheck()) v += 0.07;
  if (m.castle) v += 0.1;
  if (m.promo) v += m.promo === 5 ? 0.3 : -0.2;
  if (pos.full < 14) {
    if ((m.piece === 2 || m.piece === 3) && rank(m.from) === (pos.turn > 0 ? 0 : 7)) v += 0.07;
    if (m.piece === 1 && (file(m.from) === 3 || file(m.from) === 4)) v += 0.05;
    if (m.piece === 6 && !m.castle) v -= 0.12;
    if (m.piece === 4) v -= 0.04;
  }
  return v;
}

// made: how many moves this bot has made already. Returns { uci, v, best, worst }: what the bot expects from its move and from the best one.
export async function botMove(b, pos, made, engine, book, dice = Math.random) {
  const legal = pos.moves();
  if (b.worst && (made + 1) % b.worst === 0) { const x = await worstMove(engine, pos); return { uci: x?.uci || pos.uci(legal[0]), v: x?.v ?? 0, best: x?.best ?? 0, worst: true }; }
  if (!b.heat && !(book && made < b.book)) {
    const r = await engine.go(pos.fen(), { nodes: b.nodes, movetime: 1500, multipv: 1 }), l = r.lines[0], m = l && pos.fromUci(l.pv[0]);
    return m ? { uci: pos.uci(m), v: points({ cp: l.cp, mate: l.mate ?? null }) } : { uci: pos.uci(legal[0]), v: 0.5 };
  }
  const list = await rateMoves(engine, pos, b.heat ? b.nodes : 60000);
  if (!list.length) return { uci: pos.uci(legal[Math.floor(dice() * legal.length)]), v: 0.5 };
  const best = list[0].v, any = l => l[Math.floor(dice() * l.length)];
  // known openings, so that no two games start the same way
  if (book && made < b.book) { const known = list.filter(x => best - x.v < 0.045 && book.has(pos.play(x.m))); if (known.length) { const x = any(known); return { uci: x.uci, v: x.v, best }; } }
  if (!b.heat) return { uci: list[0].uci, v: best, best };
  const blind = dice() < b.careless, taste = TASTE[b.taste], odds = list.map(x => {
    const next = pos.play(x.m), like = taste ? taste(pos, x.m, next) : 0;
    return Math.exp(((blind ? glance(pos, x.m, next) : x.v - best) + like) / (blind ? 0.045 : b.heat));
  });
  let k = dice() * odds.reduce((s, x) => s + x, 0), i = 0;
  while (i < odds.length - 1 && (k -= odds[i]) > 0) i++;
  return { uci: list[i].uci, v: list[i].v, best };
}
