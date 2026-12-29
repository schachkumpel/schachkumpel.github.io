// One letter per motif, as written in data/puzzles. The order is the order of telling: the first motif that fits names the puzzle.
export const MOTIFS = {
  a: 'smotheredMate', b: 'backRankMate', c: 'doubleCheck', d: 'interference', e: 'xRayAttack', f: 'intermezzo', g: 'zugzwang', h: 'skewer', i: 'fork', j: 'pin',
  k: 'discoveredAttack', l: 'trappedPiece', m: 'capturingDefender', n: 'attraction', o: 'deflection', p: 'clearance', q: 'quietMove', r: 'hangingPiece', s: 'promotion',
  t: 'sacrifice', u: 'defensiveMove', v: 'advancedPawn', w: 'exposedKing', x: 'kingsideAttack', y: 'pawnEndgame', z: 'rookEndgame', A: 'bishopEndgame', B: 'knightEndgame', C: 'queenEndgame',
  1: 'mateIn1', 2: 'mateIn2', 3: 'mateIn3', 4: 'mateIn4', 5: 'mateIn5', O: 'opening', M: 'middlegame', E: 'endgame',
};
const ORDER = 'abcdefghijklmnopqrstuvwxyzABC';
export const mateIn = m => +(/[1-5]/.exec(m)?.[0] || 0);
export const mainMotif = m => [...ORDER].find(c => m.includes(c)) || '';
