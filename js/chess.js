// Chess rules: positions, legal moves, FEN, SAN, attack maps and exchange evaluation.
// Squares: a1 = 0, b1 = 1 … h8 = 63. Pieces: 1 P, 2 N, 3 B, 4 R, 5 Q, 6 K; black pieces are negative.
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const VALUE = [0, 100, 300, 320, 500, 900, 20000];
export const LETTER = ['', 'P', 'N', 'B', 'R', 'Q', 'K'];
const FROM_LETTER = { P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6 };

const N_STEP = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const K_STEP = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const B_DIR = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const R_DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];

const steps = list => Array.from({ length: 64 }, (_, s) =>
  list.map(([x, y]) => [(s & 7) + x, (s >> 3) + y]).filter(([x, y]) => x >= 0 && x < 8 && y >= 0 && y < 8).map(([x, y]) => y * 8 + x));
const rays = dirs => Array.from({ length: 64 }, (_, s) => dirs.map(([x, y]) => {
  const out = [];
  for (let f = (s & 7) + x, r = (s >> 3) + y; f >= 0 && f < 8 && r >= 0 && r < 8; f += x, r += y) out.push(r * 8 + f);
  return out;
}));
export const KNIGHT = steps(N_STEP), KING = steps(K_STEP), DIAG = rays(B_DIR), LINE = rays(R_DIR);

export const file = s => s & 7;
export const rank = s => s >> 3;
export const name = s => 'abcdefgh'[s & 7] + ((s >> 3) + 1);
export const square = n => (n.charCodeAt(0) - 97) + (n.charCodeAt(1) - 49) * 8;

export class Position {
  constructor() {
    this.b = new Int8Array(64);
    this.turn = 1;      // 1 white, -1 black
    this.castle = 0;    // 1 K, 2 Q, 4 k, 8 q
    this.ep = -1;
    this.half = 0;
    this.full = 1;
  }

  static from(fen) {
    const p = new Position(), t = fen.trim().split(/\s+/);
    let r = 7, f = 0;
    for (const c of t[0]) {
      if (c === '/') { r--; f = 0; }
      else if (c >= '1' && c <= '8') f += +c;
      else {
        const v = FROM_LETTER[c.toUpperCase()];
        if (!v || f > 7 || r < 0) throw new Error('fen');
        p.b[r * 8 + f++] = c === c.toUpperCase() ? v : -v;
      }
    }
    p.turn = t[1] === 'b' ? -1 : 1;
    const c = t[2] || '-';
    if (c.includes('K') && p.b[4] === 6 && p.b[7] === 4) p.castle |= 1;
    if (c.includes('Q') && p.b[4] === 6 && p.b[0] === 4) p.castle |= 2;
    if (c.includes('k') && p.b[60] === -6 && p.b[63] === -4) p.castle |= 4;
    if (c.includes('q') && p.b[60] === -6 && p.b[56] === -4) p.castle |= 8;
    p.ep = t[3] && t[3] !== '-' ? square(t[3]) : -1;
    p.half = +t[4] || 0;
    p.full = +t[5] || 1;
    if (p.king(1) < 0 || p.king(-1) < 0) throw new Error('fen');
    return p;
  }

  clone() {
    const p = new Position();
    p.b.set(this.b);
    p.turn = this.turn; p.castle = this.castle; p.ep = this.ep; p.half = this.half; p.full = this.full;
    return p;
  }

  placement() {
    let s = '';
    for (let r = 7; r >= 0; r--) {
      let e = 0;
      for (let f = 0; f < 8; f++) {
        const v = this.b[r * 8 + f];
        if (!v) { e++; continue; }
        if (e) { s += e; e = 0; }
        const l = LETTER[Math.abs(v)];
        s += v > 0 ? l : l.toLowerCase();
      }
      if (e) s += e;
      if (r) s += '/';
    }
    return s;
  }

  // Position identity: en passant counts only if a capture is really possible.
  epd() {
    let c = '';
    if (this.castle & 1) c += 'K';
    if (this.castle & 2) c += 'Q';
    if (this.castle & 4) c += 'k';
    if (this.castle & 8) c += 'q';
    let ep = '-';
    if (this.ep >= 0 && this.moves().some(m => m.ep)) ep = name(this.ep);
    return `${this.placement()} ${this.turn > 0 ? 'w' : 'b'} ${c || '-'} ${ep}`;
  }

  fen() { return `${this.epd()} ${this.half} ${this.full}`; }

  king(side) { return this.b.indexOf(6 * side); }

  // Squares of all pieces of `side` that attack square s on board b.
  attackers(s, side, b = this.b) {
    const out = [];
    const f = s & 7, pr = s - 8 * side;
    if (pr >= 0 && pr < 64) {
      if (f > 0 && b[pr - 1] === side) out.push(pr - 1);
      if (f < 7 && b[pr + 1] === side) out.push(pr + 1);
    }
    for (const t of KNIGHT[s]) if (b[t] === 2 * side) out.push(t);
    for (const t of KING[s]) if (b[t] === 6 * side) out.push(t);
    for (const ray of DIAG[s]) for (const t of ray) if (b[t]) { if (b[t] === 3 * side || b[t] === 5 * side) out.push(t); break; }
    for (const ray of LINE[s]) for (const t of ray) if (b[t]) { if (b[t] === 4 * side || b[t] === 5 * side) out.push(t); break; }
    return out;
  }

  attacked(s, side, b = this.b) {
    const f = s & 7, pr = s - 8 * side;
    if (pr >= 0 && pr < 64 && ((f > 0 && b[pr - 1] === side) || (f < 7 && b[pr + 1] === side))) return true;
    for (const t of KNIGHT[s]) if (b[t] === 2 * side) return true;
    for (const t of KING[s]) if (b[t] === 6 * side) return true;
    for (const ray of DIAG[s]) for (const t of ray) if (b[t]) { if (b[t] === 3 * side || b[t] === 5 * side) return true; break; }
    for (const ray of LINE[s]) for (const t of ray) if (b[t]) { if (b[t] === 4 * side || b[t] === 5 * side) return true; break; }
    return false;
  }

  // Squares that the piece on s attacks.
  reach(s, b = this.b) {
    const v = b[s], k = Math.abs(v), out = [];
    if (k === 1) {
      const r = s + (v > 0 ? 8 : -8);
      if (r >= 0 && r < 64) { if ((s & 7) > 0) out.push(r - 1); if ((s & 7) < 7) out.push(r + 1); }
    } else if (k === 2) out.push(...KNIGHT[s]);
    else if (k === 6) out.push(...KING[s]);
    else {
      if (k !== 4) for (const ray of DIAG[s]) for (const t of ray) { out.push(t); if (b[t]) break; }
      if (k !== 3) for (const ray of LINE[s]) for (const t of ray) { out.push(t); if (b[t]) break; }
    }
    return out;
  }

  inCheck(side = this.turn) { return this.attacked(this.king(side), -side); }

  moves(from = -1) {
    const { b, turn } = this, list = [];
    const add = (f, t, x = {}) => {
      const m = { from: f, to: t, piece: Math.abs(b[f]), cap: Math.abs(b[t]), promo: 0, ep: false, castle: 0, ...x };
      if (this.safe(m)) list.push(m);
    };
    for (let s = 0; s < 64; s++) {
      if (b[s] * turn <= 0 || (from >= 0 && s !== from)) continue;
      const k = Math.abs(b[s]);
      if (k === 1) {
        const up = 8 * turn, last = turn > 0 ? 7 : 0, home = turn > 0 ? 1 : 6;
        const push = (t, x) => {
          if (rank(t) === last) for (const promo of [5, 4, 3, 2]) add(s, t, { promo, ...x });
          else add(s, t, x);
        };
        if (!b[s + up]) {
          push(s + up);
          if (rank(s) === home && !b[s + 2 * up]) add(s, s + 2 * up);
        }
        for (const d of [-1, 1]) {
          const f = (s & 7) + d;
          if (f < 0 || f > 7) continue;
          const t = s + up + d;
          if (b[t] * turn < 0) push(t);
          else if (t === this.ep && !b[t] && b[t - up] === -turn) add(s, t, { ep: true, cap: 1 });
        }
      } else {
        for (const t of this.reach(s)) if (b[t] * turn <= 0) add(s, t);
        if (k === 6) {
          const home = turn > 0 ? 4 : 60, foe = -turn;
          const [ks, qs] = turn > 0 ? [1, 2] : [4, 8];
          if (s === home && !this.attacked(home, foe)) {
            if (this.castle & ks && !b[home + 1] && !b[home + 2] && !this.attacked(home + 1, foe)) add(s, home + 2, { castle: 1 });
            if (this.castle & qs && !b[home - 1] && !b[home - 2] && !b[home - 3] && !this.attacked(home - 1, foe)) add(s, home - 2, { castle: 2 });
          }
        }
      }
    }
    return list;
  }

  safe(m) {
    const b = this.b.slice();
    b[m.to] = b[m.from]; b[m.from] = 0;
    if (m.ep) b[m.to - 8 * this.turn] = 0;
    return !this.attacked(m.piece === 6 ? m.to : b.indexOf(6 * this.turn), -this.turn, b);
  }

  play(m) {
    const p = this.clone(), { b } = p, us = this.turn;
    b[m.to] = m.promo ? m.promo * us : b[m.from];
    b[m.from] = 0;
    if (m.ep) b[m.to - 8 * us] = 0;
    if (m.castle === 1) { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = 0; }
    if (m.castle === 2) { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = 0; }
    for (const s of [m.from, m.to]) {
      if (s === 4) p.castle &= ~3;
      if (s === 60) p.castle &= ~12;
      if (s === 7) p.castle &= ~1;
      if (s === 0) p.castle &= ~2;
      if (s === 63) p.castle &= ~4;
      if (s === 56) p.castle &= ~8;
    }
    p.ep = m.piece === 1 && Math.abs(m.to - m.from) === 16 ? (m.to + m.from) / 2 : -1;
    p.half = m.piece === 1 || m.cap ? 0 : this.half + 1;
    if (us < 0) p.full++;
    p.turn = -us;
    return p;
  }

  uci(m) { return name(m.from) + name(m.to) + (m.promo ? LETTER[m.promo].toLowerCase() : ''); }

  fromUci(u) {
    if (!u || u.length < 4) return null;
    const f = square(u), t = square(u.slice(2)), promo = u[4] ? FROM_LETTER[u[4].toUpperCase()] : 0;
    return this.moves(f).find(m => m.to === t && m.promo === promo) || null;
  }

  san(m) {
    let s;
    if (m.castle) s = m.castle === 1 ? 'O-O' : 'O-O-O';
    else if (m.piece === 1) s = (m.cap ? 'abcdefgh'[m.from & 7] + 'x' : '') + name(m.to) + (m.promo ? '=' + LETTER[m.promo] : '');
    else {
      let d = '';
      const same = this.moves().filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
      if (same.length) {
        if (!same.some(o => file(o.from) === file(m.from))) d = 'abcdefgh'[file(m.from)];
        else if (!same.some(o => rank(o.from) === rank(m.from))) d = String(rank(m.from) + 1);
        else d = name(m.from);
      }
      s = LETTER[m.piece] + d + (m.cap ? 'x' : '') + name(m.to);
    }
    const p = this.play(m);
    if (p.inCheck()) s += p.moves().length ? '+' : '#';
    return s;
  }

  // Reads SAN, long algebraic ("Ng1-f3", "e2e4") and UCI promotion ("e7e8q"). Piece letters must be English.
  parse(text) {
    let s = text.replace(/[+#!?]+$/g, '').replace(/e\.?p\.?$/i, '').trim();
    if (/^[O0o]-?[O0o]-?[O0o]$/.test(s)) return this.moves().find(m => m.castle === 2) || null;
    if (/^[O0o]-?[O0o]$/.test(s)) return this.moves().find(m => m.castle === 1) || null;
    const g = /^([KQRBN])?([a-h])?([1-8])?[-x:]?([a-h])([1-8])(?:[=(\/]?([QRBNqrbn])\)?)?$/.exec(s);
    if (!g) return null;
    const to = square(g[4] + g[5]), promo = g[6] ? FROM_LETTER[g[6].toUpperCase()] : 0;
    const full = g[2] && g[3];
    let c = this.moves().filter(m => m.to === to && !(m.castle && !full) &&
      (g[1] ? m.piece === FROM_LETTER[g[1]] : full || m.piece === 1) &&
      (!g[2] || 'abcdefgh'[file(m.from)] === g[2]) && (!g[3] || rank(m.from) + 1 === +g[3]));
    if (promo) c = c.filter(m => m.promo === promo);
    else if (c.length > 1 && c.every(m => m.promo)) c = c.filter(m => m.promo === 5);
    return c.length === 1 ? c[0] : null;
  }

  // Static exchange evaluation: material (centipawns) that `side` wins by starting captures on s. 0 if none pays.
  exchange(s, side, board = this.b) {
    const b = board.slice();
    const cheapest = who => {
      let best = -1;
      for (const a of this.attackers(s, who, b)) if (best < 0 || Math.abs(b[a]) < Math.abs(b[best])) best = a;
      return best;
    };
    const gain = [];
    let who = side, target = VALUE[Math.abs(b[s])];
    if (!target) return 0;
    for (let a = cheapest(who); a >= 0; a = cheapest(who)) {
      const k = Math.abs(b[a]);
      if (k === 6 && this.attackers(s, -who, b).length) break; // the king may not capture into an attack
      gain.push(target);
      target = VALUE[k];
      b[s] = b[a]; b[a] = 0;
      who = -who;
    }
    let v = 0;
    for (let i = gain.length - 1; i >= 0; i--) v = Math.max(0, gain[i] - v);
    return v;
  }

  material(side) {
    let v = 0;
    for (const x of this.b) if (x * side > 0 && Math.abs(x) < 6) v += VALUE[Math.abs(x)];
    return v;
  }

  // null, or how the game has ended on the board
  ending() {
    if (!this.moves().length) return this.inCheck() ? 'mate' : 'stalemate';
    const rest = [];
    for (let s = 0; s < 64; s++) { const k = Math.abs(this.b[s]); if (k && k < 6) rest.push([k, s, Math.sign(this.b[s])]); }
    if (!rest.length || (rest.length === 1 && (rest[0][0] === 2 || rest[0][0] === 3))) return 'material';
    if (rest.length && rest.every(([k]) => k === 3) && new Set(rest.map(([, s]) => (file(s) + rank(s)) & 1)).size === 1) return 'material';
    if (this.half >= 100) return 'fifty';
    return null;
  }
}
