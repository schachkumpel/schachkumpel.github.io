// Game rating: how strong players usually are who give away this much in positions that are still open.
// Fitted on 249 rated Lichess games (players rated 780 to 2510), analysed with the engine this page uses.
export const SAMPLE = 249;
const C0 = -1.6101, C1 = -0.0008161;          // ln(points lost per move + 0.01) = C0 + C1 * rating
const noise = n => 3820000 / n + 90800;       // spread of that estimate for a game with n open positions

// Lichess rapid -> Chess.com rapid, from players who have both (chessiro.com); the ends are extended in a straight line
const SCALE = [[700, 100], [1000, 430], [1290, 815], [1425, 995], [1555, 1170], [1680, 1340], [1795, 1500], [1905, 1655], [2015, 1800], [2115, 1935], [2260, 2110], [2600, 2450], [3000, 2850], [3400, 3200]];
const map = (v, a, b) => {
  let i = 1; while (i < SCALE.length - 1 && v > SCALE[i][a]) i++;
  const p = SCALE[i - 1], q = SCALE[i];
  return p[b] + (v - p[a]) / (q[a] - p[a]) * (q[b] - p[b]);
};

const isLichess = tags => /lichess/i.test(`${tags.Site || ''} ${tags.Link || ''}`);
// A player's rating from the PGN on Chess.com's scale, or null
export function strength(tags = {}, side) {
  const v = parseInt(tags[side > 0 ? 'WhiteElo' : 'BlackElo'], 10);
  return v > 0 ? isLichess(tags) ? Math.max(100, map(v, 0, 1)) : v : null;
}

// moves: this player's moves from the review. elo, opponent: ratings from the PGN or null. site: where it was played
export function gameRating({ moves, elo, opponent, site }) {
  const open = moves.filter(m => m.cls !== 'book' && m.legal > 1 && m.before > 0.08 && m.before < 0.92), n = open.length;
  const lichess = /lichess/i.test(site || ''), known = elo || opponent;
  if (!n || (n < 4 && !known)) return null;
  const lost = open.reduce((s, m) => s + m.drop, 0) / n;
  const level = Math.max(500, Math.min(3300, (Math.log(lost + 0.01) - C0) / C1));
  // The better the player is known beforehand, the less one game moves the number.
  const start = known ? (lichess ? known : map(known, 1, 0)) : 1700, spread = known ? 420 ** 2 : 800 ** 2;
  const v = start + spread / (spread + noise(n)) * (level - start);
  return Math.max(100, Math.min(3200, Math.round((lichess ? v : map(v, 0, 1)) / 10) * 10));
}
