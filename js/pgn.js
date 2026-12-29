// Reads PGN text: headers, moves, clocks and comments; variations are skipped.
import { Position, START } from './chess.js';

// Piece letters by language, mapped to English. Tried in this order until every move is legal.
const ALPHABETS = [
  {},                                             // English
  { D: 'Q', T: 'R', L: 'B', S: 'N' },             // German
  { R: 'K', D: 'Q', T: 'R', F: 'B', C: 'N' },     // French
  { R: 'K', D: 'Q', T: 'R', A: 'B', C: 'N' },     // Spanish, Italian
  { D: 'Q', T: 'R', L: 'B', P: 'N' },             // Dutch
];
const FIGURE = { '♔': 'K', '♕': 'Q', '♖': 'R', '♗': 'B', '♘': 'N', '♙': '', '♚': 'K', '♛': 'Q', '♜': 'R', '♝': 'B', '♞': 'N', '♟': '' };
const RESULT = /^(1-0|0-1|1\/2-1\/2|½-½|\*)$/;

const seconds = (h, m, s) => +h * 3600 + +m * 60 + +s;

function tokenize(text) {
  const games = [];
  let g = null;
  const open = () => { g = { tags: {}, moves: [], result: null }; games.push(g); };
  const t = text.replace(/\r\n?/g, '\n').replace(/[\u00a0\ufeff]/g, ' ').replace(/[“”„]/g, '"').replace(/[♔-♟]\ufe0e?/g, c => FIGURE[c[0]] ?? '').replace(/–/g, '-');
  let i = 0, depth = 0;
  while (i < t.length) {
    const c = t[i];
    if (c === '{') {
      let j = t.indexOf('}', i); if (j < 0) j = t.length;
      const body = t.slice(i + 1, j), m = g && g.moves.at(-1);
      if (m && !depth) {
        const k = /%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(body), e = /%emt\s+(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(body);
        if (k) m.clock = seconds(k[1], k[2], k[3]);
        if (e) m.spent = seconds(e[1], e[2], e[3]);
      }
      i = j + 1; continue;
    }
    if (c === ';') { const j = t.indexOf('\n', i); i = j < 0 ? t.length : j; continue; }
    if (c === '(') { depth++; i++; continue; }
    if (c === ')') { depth = Math.max(0, depth - 1); i++; continue; }
    if (c === '[' && !depth) {
      const m = /^\[\s*([A-Za-z0-9_]+)\s+"((?:[^"\\\n]|\\.)*)"?\s*\]?/.exec(t.slice(i, i + 2000));
      if (m) {
        if (!g || g.moves.length || g.result) open();
        g.tags[m[1]] = m[2].replace(/\\(["\\])/g, '$1');
        i += m[0].length; continue;
      }
    }
    if (/\s/.test(c)) { i++; continue; }
    let j = i; while (j < t.length && !/[\s{}();]/.test(t[j])) j++;
    if (j === i) { i++; continue; }
    let w = t.slice(i, j); i = j;
    if (depth) continue;
    if (RESULT.test(w)) { if (g) g.result = w === '½-½' ? '1/2-1/2' : w; continue; }
    w = w.replace(/^\d+\s*\.+/, '').replace(/^\.+/, '');            // "12.", "12...Nf6"
    if (!w || /^\$\d+$/.test(w) || /^\d+$/.test(w) || /^\d+(\.\d+)?s$/.test(w)) continue;
    const mark = /[!?]+$/.exec(w);
    const san = w.replace(/[!?]+$/, '');
    if (!/^(?:[A-Z]?[a-h]?[1-8]?[-x:]?[a-h][1-8](?:[=(\/]?[A-Za-z]\)?)?(?:e\.?p\.?)?|[O0o]-[O0o](?:-[O0o])?)[+#]*$/.test(san)) continue;
    if (!g || g.result) open();
    g.moves.push({ text: san, mark: mark ? mark[0] : '' });
  }
  return games.filter(x => x.moves.length || x.tags.FEN);
}

function translate(s, a) {
  return s.replace(/^[A-Z]/, c => /^O/.test(s) ? c : (a[c] ?? c)).replace(/([=(\/]?)([A-Z])\)?([+#]*)$/, (m, e, c, x) => /^[a-h]/.test(s) ? '=' + (a[c] ?? c) + x : m);
}

function play(raw, start, a) {
  const positions = [start], moves = [];
  for (const m of raw) {
    const p = positions.at(-1), mv = p.parse(translate(m.text, a));
    if (!mv) return { positions, moves, bad: m.text };
    moves.push({ ...mv, san: p.san(mv), uci: p.uci(mv), clock: m.clock ?? null, spent: m.spent ?? null });
    positions.push(p.play(mv));
  }
  return { positions, moves, bad: null };
}

export function timeControl(tc) {
  let m;
  if (!tc || tc === '-' || tc === '?') return null;
  if ((m = /^1\/(\d+)$/.exec(tc))) return { days: Math.round(m[1] / 86400) };
  if ((m = /^(?:\d+\/)?(\d+)(?:\+(\d+))?/.exec(tc))) return { base: +m[1], inc: +(m[2] || 0) };
  return null;
}

// -> [{ tags, positions, moves, result, bad, badPly, clocks }]
export function readPgn(text) {
  return tokenize(text).map(g => {
    let start;
    const { tags } = g;
    const variant = (tags.Variant || '').toLowerCase();
    if (variant && !/^(standard|chess|from position)$/.test(variant)) return { tags, variant: tags.Variant, positions: [], moves: [], bad: null };
    try { start = Position.from(tags.FEN || START); } catch { return { tags, positions: [], moves: [], bad: tags.FEN }; }
    let best = null;
    for (const a of ALPHABETS) {
      const r = play(g.moves, start, a);
      if (!best || r.moves.length > best.moves.length) best = r;
      if (!r.bad) break;
    }
    const tc = timeControl(tags.TimeControl);
    // time spent = clock two half-moves ago + increment - clock now
    if (tc && tc.base) best.moves.forEach((m, i) => {
      if (m.clock === null || m.spent !== null) return;
      const before = i < 2 ? tc.base : best.moves[i - 2].clock;
      if (before !== null) m.spent = Math.max(0, before + (i < 2 && m.clock <= tc.base ? 0 : tc.inc) - m.clock);
    });
    const last = best.positions.at(-1), end = last.ending();
    let result = [tags.Result, g.result].find(r => r && r !== '*' && RESULT.test(r)) || null;
    if (!result && end) result = end === 'mate' ? (last.turn > 0 ? '0-1' : '1-0') : '1/2-1/2';
    return { tags, ...best, badPly: best.moves.length, result, end, tc, clocks: best.moves.some(m => m.spent !== null) };
  });
}
