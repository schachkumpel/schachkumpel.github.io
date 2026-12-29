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
  const p = rev.players[side], round = v => v === null || v === undefined ? null : Math.round(v * 10) / 10;
  return { a: round(p.accuracy), o: round(rev.players[-side].accuracy), g: gameRating({ moves: rev.moves.filter(m => m.side === side), elo: elo(game, side), opponent: elo(game, -side), site: `${game.tags.Site || ''} ${game.tags.Link || ''}` }), r: result, c: CLASSES.map(k => p.counts[k]), p: p.phases.map(x => x && !x.book ? round(x.accuracy) : null), n: family(rev.opening), at: 0 };
}

const LIMIT = 45000;
export function batch({ openings, pack, busy }) {
  let run = 0, lock = null, on = false;
  // Phones switch the screen off and stop the page with it; this keeps it on while there is work
  const awake = async () => { try { if (on && !document.hidden && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch { lock = null; } };
  addEventListener('visibilitychange', () => { if (!document.hidden) awake(); });
  const free = async mine => { while (mine === run && busy()) await new Promise(done => setTimeout(done, 400)); };
  const stop = () => { run++; on = false; lock?.release?.().catch(() => {}); lock = null; };

  async function lines(engines, positions, mine, step) {
    const out = positions.map(() => null), open = positions.map((p, i) => i).filter(i => { if (positions[i].moves().length) return true; out[i] = { depth: 0, lines: [] }; return false; }), all = open.length;
    await Promise.all(engines.map(async e => {
      while (open.length) {
        await free(mine); if (mine !== run) return;
        const i = open.pop(); if (i === undefined) return;
        let timer; const r = await Promise.race([e.go(positions[i].fen(), { nodes: NODES[0], movetime: 4000, multipv: 2 }), new Promise((_, no) => { timer = setTimeout(() => no(new Error('stuck')), LIMIT); })]).finally(() => clearTimeout(timer));
        out[i] = { depth: r.depth, lines: r.lines.map(l => ({ cp: l.cp, mate: l.mate, pv: l.pv.slice(0, 10) })) };
        step(1 - open.length / all);
      }
    }));
    return out;
  }

  // games: [{ id, pgn, side, r }]. each(id, sum or 0 if it can't be analyzed), step(done games, share of the current one)
  async function start(games, { each, step }) {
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
          const evals = await lines(engines, g.positions, mine, s => mine === run && step(k, s)); if (mine !== run) return false;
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
