// Runs the engine over a whole game with several workers, each taking a stretch of the game from its end.
import { Engine, workerPort } from './engine.js';

const URL_ENGINE = 'engine/stockfish-19-lite-single.js';
export const NODES = [60000, 180000, 700000];

export async function startEngine() {
  const port = workerPort(URL_ENGINE);
  const e = new Engine(port);
  let timer;
  await Promise.race([
    e.start({ hash: 16 }),
    new Promise((_, no) => { port.fail = no; timer = setTimeout(() => no(new Error('timeout')), 45000); }),
  ]).finally(() => clearTimeout(timer));
  port.fail = () => {};
  return e;
}

export const poolSize = () => Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) >> 1));

// onProgress(index, result, doneCount). signal: AbortSignal
export async function analyse(positions, { nodes, onProgress, signal }) {
  const out = new Array(positions.length), open = [];
  positions.forEach((p, i) => { if (p.moves().length) open.push(i); else out[i] = { depth: 0, nodes: 0, lines: [] }; });
  const n = Math.min(poolSize(), Math.ceil(open.length / 6) || 1);
  const size = Math.ceil(open.length / n);
  const chunks = Array.from({ length: n }, (_, k) => open.slice(k * size, (k + 1) * size).reverse());
  const engines = [];
  let done = 0;
  const abort = () => { throw new DOMException('stopped', 'AbortError'); };
  try {
    engines.push(await startEngine());
    if (signal?.aborted) abort();
    const work = async (e, k) => {
      for (;;) {
        // a finished worker helps out with the longest stretch left
        if (!chunks[k].length) { const big = chunks.reduce((a, c, i) => c.length > chunks[a].length ? i : a, 0); if (!chunks[big].length) return; if (chunks[big].length > 1) chunks[k] = chunks[big].splice(chunks[big].length >> 1); else return; }
        const i = chunks[k].shift();
        const r = await e.go(positions[i].fen(), { nodes, movetime: Math.max(4000, nodes / 20), multipv: 2 });
        if (signal?.aborted) abort();
        out[i] = { depth: r.depth, nodes: r.nodes, lines: r.lines.map(l => ({ cp: l.cp, mate: l.mate, pv: l.pv.slice(0, 10) })) };
        onProgress?.(i, out[i], ++done, open.length);
      }
    };
    const rest = Array.from({ length: n - 1 }, (_, k) => startEngine().then(e => { engines.push(e); return work(e, k + 1); }, () => {}));
    await Promise.all([work(engines[0], 0), ...rest]);
    // anything a failed worker left behind
    for (const i of open) if (!out[i]) { const r = await engines[0].go(positions[i].fen(), { nodes, multipv: 2 }); out[i] = { depth: r.depth, nodes: r.nodes, lines: r.lines.map(l => ({ cp: l.cp, mate: l.mate, pv: l.pv.slice(0, 10) })) }; onProgress?.(i, out[i], ++done, open.length); }
    if (signal?.aborted) abort();
    return out;
  } finally {
    engines.forEach(e => e.close());
  }
}
