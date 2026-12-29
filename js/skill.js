// How strong somebody is at puzzles, on the scale of the Lichess puzzle ratings.
export const TEST = 10, STEADY = 60;
const START = 1350, WIDE = 700, SLIP = 0.04, Q = Math.log(10) / 400;

// Chance that somebody with rating r solves a puzzle
export const chance = (r, puzzle) => 1 / (1 + 10 ** ((puzzle - r) / 400));

// The test: weighs every possible strength against all answers so far. results: [[difficulty, solved], …]
export function estimate(results) {
  let sum = 0, a = 0, b = 0;
  for (let x = 300; x <= 3000; x += 20) {
    let w = Math.exp(-((x - START) ** 2) / (2 * WIDE * WIDE));
    for (const [d, ok] of results) { const p = (1 - SLIP) * chance(x, d); w *= ok ? p : 1 - p; }
    sum += w; a += w * x; b += w * x * x;
  }
  const r = a / sum;
  return { r, s: Math.sqrt(b / sum - r * r) };
}

// After the test every puzzle moves the rating a little (the Glicko idea). s: how unsure the rating still is.
// It never becomes completely sure, so the rating keeps up with somebody who gets better.
export function update({ r, s }, d, solved) {
  const p = chance(r, d), v = 1 / (1 / (s * s + 100) + Q * Q * p * (1 - p)), step = Q * v * ((solved ? 1 : 0) - p);
  const to = r + (solved ? Math.max(1, step) : Math.min(-1, step));
  return { r: Math.max(300, Math.min(3000, to)), s: Math.max(STEADY, Math.sqrt(v)) };
}

// Difficulty of the next puzzle. The test aims at the best guess, starting on the easy side; later about six in ten should work out.
export const aim = (me, done, dice = Math.random) => done === 0 ? 1200 : done < TEST ? me.r - 20 : me.r - 70 + (dice() + dice() + dice() - 1.5) * 150;

export const LEVELS = [0, 800, 1200, 1600, 2000, 2400];
export const level = r => LEVELS.findLastIndex(x => r >= x);

// The unseen puzzle that fits best, with some luck and without two of a kind in a row
export function choose(list, target, seen, last = '', dice = Math.random) {
  const near = list.filter(p => !seen.has(p.id)).sort((a, b) => Math.abs(a.r - target) - Math.abs(b.r - target)).slice(0, 12);
  const fresh = near.filter(p => p.motif !== last), from = fresh.length ? fresh : near;
  return from[Math.floor(dice() * from.length)] || null;
}
