// Analyzes a list of games one after the other with engines that stay open, and keeps the results.
// Sums (accuracy, move types …) are small and sit in localStorage, the engine's lines in IndexedDB, so a game opens at once later.
import { startEngine, poolSize, NODES } from './analyse.js';
import { readPgn } from './pgn.js';
import { review, CLASSES } from './review.js';
import { gameRating } from './rating.js';

const db = () => new Promise((ok, no) => { const r = indexedDB.open('schachkumpel', 1); r.onupgradeneeded = () => r.result.createObjectStore('evals'); r.onsuccess = () => ok(r.result); r.onerror = no; });
let base = null;
async function table(mode, f) { base ||= db().catch(e => { base = null; throw e; }); const s = (await base).transaction('evals', mode).objectStore('evals'); return new Promise((ok, no) => { const r = f(s); r.onsuccess = () => ok(r.result); r.onerror = no; }); }
export const loadEvals = id => table('readonly', s => s.get(id)).catch(() => null);
const saveEvals = (id, v) => table('readwrite', s => s.put(v, id)).catch(() => {});

export const idOf = g => `${g.at}|${g.w}|${g.b}`;
const elo = (g, side) => { const v = parseInt(g.tags[side > 0 ? 'WhiteElo' : 'BlackElo'], 10); return v > 0 ? v : null; };
const family = o => o ? [o.en, o.de].map(n => (n || '').split(/[:,]/)[0]) : null;
// What the overview needs of one game, from this player's side
export function digest(game, rev, side, result) {
  const you = rev.players[side], foe = rev.players[-side], round = v => v === null || v === undefined ? null : Math.round(v * 10) / 10;
  const rate = k => gameRating({ moves: rev.moves.filter(m => m.side === k), elo: elo(game, k), opponent: elo(game, -k), site: `${game.tags.Site || ''} ${game.tags.Link || ''}` });
  const phases = q => q.phases.map(x => x && !x.book ? round(x.accuracy) : null), counts = q => CLASSES.map(k => q.counts[k]);
  // a, g: accuracy and game rating, o, h: the opponent's. r: 1 won, 0 drawn, -1 lost. c, d: move types. p, q: phases. n: opening
  return { v: 2, a: round(you.accuracy), g: rate(side), o: round(foe.accuracy), h: rate(-side), r: result, c: counts(you), d: counts(foe), p: phases(you), q: phases(foe), n: family(rev.opening), at: 0 };
}

const LIMIT = 45000;
export function batch({ openings, pack, busy }) {
  let run = 0, lock = null, on = false;
  // Phones switch the screen off and stop the page with it; this keeps it on while there is work
  const awake = async () => { try { if (on && !document.hidden && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch { lock = null; } };
  addEventListener('visibilitychange', () => { if (!document.hidden) awake(); });
  const free = async mine => { while (mine === run && busy()) await new Promise(done => setTimeout(done, 400)); };
  const stop = () => { run++; on = false; lock?.release?.().catch(() => {}); lock = null; };

  // As in analyse.js, every engine takes a stretch of the game from its end, so that it knows what comes later
  async function lines(engines, positions, mine, step) {
    const out = positions.map(() => null), open = []; let done = 0;
    positions.forEach((p, i) => { if (p.moves().length) open.push(i); else out[i] = { depth: 0, lines: [] }; });
    const n = Math.min(engines.length, Math.ceil(open.length / 6) || 1), size = Math.ceil(open.length / n), parts = Array.from({ length: n }, (_, k) => open.slice(k * size, (k + 1) * size).reverse());
    await Promise.all(parts.map(async (_, k) => {
      for (;;) {
        await free(mine); if (mine !== run) return;
        // an engine without work helps out with the longest stretch left
        if (!parts[k].length) { const big = parts.reduce((a, c, i) => c.length > parts[a].length ? i : a, 0); if (parts[big].length < 2) return; parts[k] = parts[big].splice(parts[big].length >> 1); }
        const i = parts[k].shift();
        let timer; const r = await Promise.race([engines[k].go(positions[i].fen(), { nodes: NODES[0], movetime: 4000, multipv: 2 }), new Promise((ok, no) => { timer = setTimeout(() => no(new Error('stuck')), LIMIT); })]).finally(() => clearTimeout(timer));
        if (mine !== run) return;
        out[i] = { depth: r.depth, lines: r.lines.map(l => ({ cp: l.cp, mate: l.mate, pv: l.pv.slice(0, 10) })) };
        step(++done / open.length, i, out[i]);
      }
    }));
    return out;
  }

  // games: [{ id, pgn, side, r }]. each(id, sum or 0 if it can't be analyzed), next(id, game, side): a game begins,
  // step(share of it, position, its lines)
  async function start(games, { each, next, step }) {
    stop(); const mine = ++run; on = true; awake();
    let engines = [], fails = 0;
    const close = () => { engines.forEach(e => e.close()); engines = []; };
    try {
      const book = await openings();
      for (let k = 0; k < games.length && mine === run; k++) {
        const { id, pgn, side, r } = games[k]; let g = null; try { g = readPgn(pgn)[0]; } catch { /* skipped below */ }
        if (!g || g.variant || g.bad || !g.positions.length || g.moves.length < 2) { each(id, 0); continue; }
        try {
          if (!engines.length) engines = (await Promise.allSettled(Array.from({ length: poolSize() }, () => startEngine()))).filter(x => x.status === 'fulfilled').map(x => x.value);
          if (!engines.length) throw new Error('engine');
          next(id, g, side);
          const evals = await lines(engines, g.positions, mine, step); if (mine !== run) return false;
          const sum = digest(g, review(g, evals, book), side, r);
          await saveEvals(id, pack(evals)); if (mine !== run) return false;
          fails = 0; each(id, sum);
        } catch (e) { close(); if (mine !== run) return false; if (++fails > 2) throw e; k--; }
      }
      return mine === run;
    } finally { close(); if (mine === run) stop(); }
  }
  return { start, stop, get on() { return on; } };
}
