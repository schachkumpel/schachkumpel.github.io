// Talks UCI to Stockfish. The transport is a Web Worker in the page and a child process in the tests.

// Reads one "info" line. Scores are from the side to move.
export function readInfo(line) {
  const t = line.split(' ');
  const out = { depth: 0, multipv: 1, cp: null, mate: null, bound: false, nodes: 0, pv: [] };
  for (let i = 1; i < t.length; i++) {
    switch (t[i]) {
      case 'depth': out.depth = +t[++i]; break;
      case 'multipv': out.multipv = +t[++i]; break;
      case 'nodes': out.nodes = +t[++i]; break;
      case 'cp': out.cp = +t[++i]; break;
      case 'mate': out.mate = +t[++i]; break;
      case 'lowerbound': case 'upperbound': out.bound = true; break;
      case 'pv': out.pv = t.slice(i + 1); i = t.length; break;
      case 'string': return null;
    }
  }
  return out.cp === null && out.mate === null ? null : out;
}

export class Engine {
  // port: { send(text), line: callback set here, close() }
  constructor(port) {
    this.port = port;
    this.wait = null;
    this.job = null;
    port.line = l => this.read(l.trim());
  }

  read(l) {
    if (this.wait && l === this.wait.token) { const w = this.wait; this.wait = null; w.done(); return; }
    const j = this.job;
    if (!j) return;
    if (l.startsWith('info ')) {
      const x = readInfo(l);
      if (!x) return;
      j.nodes = x.nodes || j.nodes;
      const old = j.lines[x.multipv - 1];
      // A bound is only kept while there is no exact score for that line yet.
      if (!old || old.bound || !x.bound) {
        if (!(x.bound && old && x.depth <= old.depth)) j.lines[x.multipv - 1] = { depth: x.depth, cp: x.cp, mate: x.mate, bound: x.bound, pv: x.pv.length ? x.pv : (old ? old.pv : []) };
      }
      if (j.onInfo && !x.bound && x.multipv === j.multipv) j.onInfo(this.result(j));
    } else if (l.startsWith('bestmove')) {
      this.job = null;
      const r = this.result(j);
      r.best = l.split(' ')[1];
      if (r.best === '(none)') r.best = null;
      j.done(r);
    }
  }

  result(j) {
    const lines = j.lines.filter(Boolean);
    return { depth: lines[0] ? lines[0].depth : 0, nodes: j.nodes, lines };
  }

  sync(cmd, token) {
    return new Promise(done => { this.wait = { token, done }; this.port.send(cmd); });
  }

  async start({ hash = 16 } = {}) {
    await this.sync('uci', 'uciok');
    this.port.send(`setoption name Hash value ${hash}`);
    await this.sync('isready', 'readyok');
    this.multipv = 1;
  }

  async fresh() { this.port.send('ucinewgame'); await this.sync('isready', 'readyok'); }

  // limits: { nodes, movetime, multipv, infinite, onInfo }
  async go(fen, { nodes, movetime, multipv = 2, infinite, onInfo } = {}) {
    if (this.job) await this.stop();
    if (multipv !== this.multipv) { this.port.send(`setoption name MultiPV value ${multipv}`); this.multipv = multipv; }
    this.port.send(`position fen ${fen}`);
    let cmd = 'go';
    if (infinite) cmd += ' infinite';
    if (nodes) cmd += ` nodes ${nodes}`;
    if (movetime) cmd += ` movetime ${movetime}`;
    let finish;
    const promise = new Promise(done => { finish = done; });
    this.job = { lines: [], nodes: 0, multipv, onInfo, done: finish, promise };
    this.port.send(cmd);
    return promise;
  }

  async stop() {
    if (!this.job) return;
    const p = this.job.promise;
    this.port.send('stop');
    await p;
  }

  close() { this.port.close(); }
}

export function workerPort(url) {
  const w = new Worker(url);
  const port = { line: () => {}, send: t => w.postMessage(t), close: () => w.terminate(), fail: () => {} };
  w.onmessage = e => { if (typeof e.data === 'string') for (const l of e.data.split('\n')) port.line(l); };
  w.onerror = e => { e.preventDefault?.(); port.fail(e.message || 'worker'); };
  return port;
}
