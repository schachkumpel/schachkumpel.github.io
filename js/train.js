// The puzzle tab: a test of ten puzzles, then puzzles that follow the person's rating.
import { Position } from './chess.js';
import { Board } from './board.js';
import { badge, piece } from './icons.js';
import { MOTIFS, mateIn, mainMotif } from './motifs.js';
import { TEST, LEVELS, estimate, update, aim, level, choose } from './skill.js';
import { points, scoreOf } from './review.js';
import { san, stateText } from './i18n.js';
import { climb } from './graph.js';
import { keeper } from './keep.js';
import { buzz, feelReply } from './haptics.js';

const TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.6l4.6 4.7L19 7.4"/></svg>', CROSS = '<svg viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
// n counts every change worth keeping, all: puzzles that count, ok: solved at the first try, r and s: rating and how unsure it is,
// test: [difficulty, solved, id], log: [id, difficulty, result, rating after], old: ids that fell out of the log
const EMPTY = { v: 1, n: 0, all: 0, ok: 0, r: 0, s: 0, best: 0, streak: 0, top: 0, test: [], log: [], old: '', miss: [], tally: {}, cur: null, show: false };
const valid = x => x && x.v === 1 && Number.isFinite(x.n) && Number.isFinite(x.r) && [x.test, x.log, x.miss].every(Array.isArray) && x.tally && typeof x.old === 'string';
const LOG = 300, LO = 4, HI = 27;

// app: { $, esc, store, prefs, t(), inks(), band(cls), engine(), toTop() }
export function trainer(app) {
  const { $, esc, store, prefs, band } = app;
  let P = store.get('puzzles', null); if (!valid(P)) P = structuredClone(EMPTY);
  // C: the puzzle on the board. page: intro or result, when one of them is shown. redo: missed puzzles to solve again.
  let C = null, page = null, redo = null, ahead = null, opened = false, chart = null, run = 0, timers = [];
  const x = () => app.t().pz, say = s => san(prefs.lang, s), who = side => side > 0 ? app.t().white : app.t().black;
  const testing = () => P.test.length < TEST;
  const later = (ms, f) => { const c = C; timers.push(setTimeout(() => { if (C === c) f(); }, ms)); };
  const calm = () => { timers.forEach(clearTimeout); timers = []; return ++run; };
  const board = new Board($('pzBoard'), attempt);
  const cloud = keeper('puzzles', { read: () => P, adopt });
  const save = up => { store.set('puzzles', P); if (up) cloud.save(); };

  // Newer progress from another device
  function adopt(y) {
    if (!valid(y)) return;
    P = { ...structuredClone(EMPTY), ...y }; store.set('puzzles', P); ahead = null;
    if (!opened) return;
    if (C && (C.mode !== 'test' || testing())) { strip(); more(); } else { C = null; resume(); }
  }

  /* ---------- finding puzzles ---------- */
  const files = new Map();
  function load(name) {
    if (!files.has(name)) files.set(name, fetch(`data/puzzles/${name}.json`).then(r => { if (!r.ok) throw new Error('load'); return r.json(); })
      .then(l => l.map(([id, fen, moves, r, m]) => ({ id, fen, line: moves.split(' '), r, m, motif: mainMotif(m), src: name }))).catch(e => { files.delete(name); throw e; }));
    return files.get(name);
  }
  const find = async ([id, src]) => (await load(src)).find(p => p.id === id) || null;
  async function pick() {
    const test = testing(), target = aim(test ? estimate(P.test) : P, test ? P.test.length : TEST), last = C?.p.motif || '';
    let list;
    if (test) list = await load('test');
    else {
      const b = Math.max(LO, Math.min(HI, Math.floor(target / 100))), o = target % 100 < 50 ? b - 1 : b + 1;
      list = (await Promise.all([load(b), o >= LO && o <= HI ? load(o).catch(() => []) : []])).flat();
    }
    const recent = new Set(P.log.map(e => e[0])); if (C) recent.add(C.p.id);
    const known = new Set(recent); for (let i = 0; i < P.old.length; i += 5) known.add(P.old.slice(i, i + 5));
    return choose(list, target, known, last) || choose(list, target, recent, last) || list[0];
  }

  function begin(p, mode) {
    calm(); page = null; $('pzPage').hidden = true; $('pz').hidden = false;
    const pos = [Position.from(p.fen)], mv = [];
    for (const u of p.line) { const m = pos.at(-1).fromUci(u); mv.push(m); pos.push(pos.at(-1).play(m)); }
    // k: moves made so far. The line starts with the opponent's move, so the person is to move at odd k.
    C = { p, mode, pos, mv, k: 0, state: 'wait', side: pos[1].turn, failed: false, hinted: false, tip: 0, tried: null, wrong: null, why: null, delta: null, up: 0, no: P.test.length + 1 };
    draw({ animate: false }); strip(); panel(); more();
    later(650, () => { C.k = 1; C.state = 'ask'; draw(); feelReply(pos[1], mv[0]); });
  }

  function coachOnly(html) { $('pzPage').hidden = true; $('pz').hidden = false; $('pzCoach').innerHTML = html; }
  async function next() {
    if (P.show && !redo) return result();
    const me = calm(), wait = setTimeout(() => { if (!C && run === me) coachOnly(`<div class="h"><b>${esc(x().loading)}</b></div>`); }, 250);
    try {
      let p = null, mode = testing() ? 'test' : 'train';
      if (redo) {
        while (redo.i < redo.list.length && !(p = await find(redo.list[redo.i]))) redo.i++;
        if (p) mode = redo.look ? 'look' : 'redo';
        else { const { look } = redo; redo = null; C = null; if (look) return result(); }
      }
      if (!p && P.cur && !C) p = await find(P.cur);
      if (!p) { p = await (ahead || pick()); ahead = null; }
      if (run !== me) return;
      if (mode === 'test' || mode === 'train') { P.cur = [p.id, p.src]; save(false); }
      begin(p, mode); app.toTop();
    } catch {
      if (run !== me) return;
      ahead = null; coachOnly(`<div class="h" style="${band('wrong')}">${badge('wrong')}<b>${esc(app.t().err.load)}</b></div><div class="do"><button type="button" data-do="next">${esc(x().retry)}</button></div>`);
    } finally { clearTimeout(wait); }
  }

  /* ---------- solving ---------- */
  function attempt(uci) {
    if (!C || C.tried || (C.state !== 'ask' && C.state !== 'wrong')) return;
    const at = C.pos[C.k], m = at.fromUci(uci); if (!m) return;
    const then = at.play(m), right = uci === C.p.line[C.k];
    // more than one move can give mate; each of them solves the puzzle
    if (right || then.ending() === 'mate') {
      if (!right) { C.mv = [...C.mv.slice(0, C.k), m]; C.pos = [...C.pos.slice(0, C.k + 1), then]; }
      C.k++; C.wrong = C.why = null; C.tip = 0;
      if (C.k === C.mv.length) {
        C.state = 'done'; if (!C.failed) record(C.hinted ? 2 : 1);
        draw(); strip(); panel(); buzz('good'); return more();
      }
      C.state = 'wait'; draw(); panel();
      return later(560, () => { C.k++; C.state = 'ask'; draw(); feelReply(C.pos[C.k], C.mv[C.k - 1]); });
    }
    C.tried = C.wrong = { m, then, san: at.san(m) }; C.why = null; C.state = 'wrong';
    if (!C.failed) { C.failed = true; record(0); }
    draw(); strip(); panel(); more(); buzz('bad');
    later(1050, () => { C.tried = null; draw(); });
  }
  function reveal() {
    calm(); C.tried = C.wrong = C.why = null; C.state = 'shown';
    if (!C.failed) { C.failed = true; record(0); }
    draw(); strip(); panel(); more();
    const on = () => { if (C.k >= C.mv.length) return; C.k++; draw(); panel(); feelReply(C.pos[C.k], C.mv[C.k - 1]); later(C.k % 2 ? 650 : 950, on); };
    later(350, on);
  }
  function hint() {
    if (C?.state !== 'ask' || C.mode === 'test') return;
    C.hinted = true; C.tip = Math.min(2, C.tip + 1); draw({ animate: false }); panel();
  }
  // Lets the engine answer the wrong move
  async function why() {
    const w = C.wrong, me = calm(); if (!w) return;
    C.tried = w; C.why = { text: app.t().thinking + ' …' }; draw(); panel();
    if (w.then.ending()) { C.why = { text: x().whyDraw(say(w.san)) }; return panel(); }
    try {
      const e = await app.engine(), a = await e.go(w.then.fen(), { nodes: 300000, movetime: 4000, multipv: 1 });
      if (run !== me) return;
      const m = w.then.fromUci(a.lines[0].pv[0]), white = points(scoreOf(a.lines[0], w.then.turn));
      C.why = { text: `${x().whyIs(say(w.san), say(w.then.san(m)))} ${(C.side > 0 ? white : 1 - white) >= 0.6 ? x().whyWeak : stateText(prefs.lang, white)}`, marks: [{ from: m.from, to: m.to, color: 'wrong' }] };
    } catch { if (run !== me) return; C.why = { text: app.t().err.engine }; }
    draw({ animate: false }); panel();
  }

  // result: 1 solved, 2 solved with a hint, 0 missed. Only the first try counts.
  function record(result) {
    const { p, mode } = C;
    if (mode === 'look') return;
    if (mode === 'redo') { if (result === 1) { P.miss = P.miss.filter(e => e[0] !== p.id); P.n++; save(true); } return; }
    const was = Math.round(P.r), old = level(P.r);
    P.n++; P.all++; if (result === 1) P.ok++;
    for (const k of kinds(p.m)) { const c = P.tally[k] ||= [0, 0]; c[1]++; if (result === 1) c[0]++; }
    if (result !== 2) P.streak = result ? P.streak + 1 : 0;
    P.top = Math.max(P.top, P.streak);
    if (mode === 'test') {
      P.test.push([p.r, result, p.id]);
      if (!testing()) { const e = estimate(P.test); P.r = e.r; P.s = e.s; P.show = true; }
    } else {
      if (result !== 2) { const u = update(P, p.r, result); P.r = u.r; P.s = u.s; }
      C.delta = Math.round(P.r) - was;
      if (level(P.r) > old) C.up = level(P.r);
    }
    if (!testing()) P.best = Math.max(P.best, Math.round(P.r));
    if (!result && !P.miss.some(e => e[0] === p.id)) { P.miss.push([p.id, p.src]); if (P.miss.length > 60) P.miss.shift(); }
    P.log.push([p.id, p.r, result, testing() ? 0 : Math.round(P.r)]);
    while (P.log.length > LOG) P.old = (P.old + P.log.shift()[0]).slice(-15000);
    P.cur = null; save(true);
    if (!P.show) { const a = ahead = pick(); a.catch(() => { if (ahead === a) ahead = null; }); }
  }

  /* ---------- drawing ---------- */
  function draw(o = {}) {
    const { pos, mv, k, tried, state } = C, own = k > 0 && k % 2 === 0;
    const show = tried ? { at: tried.then, move: tried.m, cls: 'wrong', mark: true } : { at: pos[k], move: k ? mv[k - 1] : null, cls: own ? 'right' : 'last', mark: own && k === mv.length };
    const opts = { flip: C.side < 0, move: show.move, cls: show.cls, showBadge: show.mark, marks: tried && C.why?.marks || [], movable: !tried && (state === 'ask' || state === 'wrong'), animate: o.animate, label: x().find(who(C.side)) };
    board.set(show.at, opts); board.last = opts; board.coords(prefs.coords, ...app.inks());
    if (C.tip && state === 'ask') { const { from, to } = mv[k]; board.ring(from); if (C.tip > 1) board.mark([{ from, to, color: 'accent' }]); }
  }

  const phase = m => /[OME]/.exec(m)?.[0] || 'M';
  const kinds = m => { const n = mateIn(m), out = [mainMotif(m), n ? String(Math.min(n, 3)) : ''].filter(Boolean); return out.length ? out : [phase(m)]; };
  const kindName = k => k === '3' ? x().mate3 : k === '1' || k === '2' ? x().mate(k) : x().motifs[MOTIFS[k]][0];
  function lesson(m) {
    const n = mateIn(m), main = mainMotif(m), [name, text] = x().motifs[MOTIFS[main || phase(m)]];
    if (n) return main ? `<b>${x().mate(n)}, ${name}.</b> ${text}` : `<b>${x().mate(n)}.</b> ${n === 1 ? x().mateOne : x().mateMore}`;
    return `<b>${name}.</b> ${text || ''}`;
  }
  const line = () => `<div class="pv">${C.mv.slice(1).map((m, i) => { const at = C.pos[i + 1], no = ((i + (C.side < 0 ? 1 : 0)) >> 1) + 1; return `<button type="button" data-k="${i + 2}" class="${C.k === i + 2 ? 'on' : ''}">${at.turn > 0 ? no + '. ' : i ? '' : no + '… '}${esc(say(at.san(m)))}</button>`; }).join('')}</div>`;

  function panel() {
    const t = app.t(), q = x(), { state, p, mode } = C, over = state === 'done' || state === 'shown';
    const b = (id, text) => `<button type="button" data-do="${id}">${esc(text)}</button>`, turn = `<span class="turn">${piece(6, C.side)}</span>`;
    const change = C.delta !== null && (over || state === 'wrong') ? `<span class="chip w">${C.delta > 0 ? '+' : C.delta < 0 ? '−' : '±'}${Math.abs(C.delta)}</span>` : '';
    let look = '', sign = turn, head = q.find(who(C.side)), body = '', row = [];
    if (over) {
      if (state === 'done') { look = 'right'; sign = badge('right'); head = C.failed ? q.late : C.hinted ? q.hinted : q.solved; } else { look = 'great'; head = q.shown; }
      body = `${C.up ? `<p><b>${q.levelUp(q.levels[C.up])}</b></p>` : ''}<p>${lesson(p.m)} <span class="hard">${q.difficulty(p.r)}</span></p>${line()}`;
    } else if (state === 'wrong') {
      look = 'wrong'; sign = badge('wrong'); head = q.wrong(say(C.wrong.san));
      body = `<p>${esc(C.why ? C.why.text : mode === 'test' ? q.wrongTest : q.wrongText)}</p>`;
      row = [C.why ? b('back', q.retry) : b('why', q.why(say(C.wrong.san))), b('show', t.solution)];
    } else {
      if (C.k > 1) { look = 'right'; sign = badge('right'); head = q.more; }
      if (C.tip) body = `<p>${esc(C.tip > 1 ? q.tip2 : q.tip1)}${mode === 'train' ? ' ' + esc(q.tipRule) : ''}</p>`;
      else if (mode === 'test' && C.no === 1 && C.k < 2) body = `<p>${esc(q.introNote)}</p>`;
      row = [mode === 'test' || C.tip > 1 ? '' : b('hint', C.tip ? q.hint2 : q.hint), b('show', t.solution)];
    }
    const go = over || state === 'wrong' ? `<button type="button" class="main" data-do="next">${esc(mode === 'look' ? q.toResult : mode === 'test' && !testing() ? q.seeResult : q.next)}</button>` : '';
    $('pzCoach').innerHTML = `<div class="h"${look ? ` style="${band(look)}"` : ''}>${sign}<b>${esc(head)}</b>${change}</div>${body}${row.length ? `<div class="do">${row.join('')}</div>` : ''}${go}`;
  }

  const pip = r => `<i class="${r === 1 ? 'ok' : r === 2 ? 'ok hinted' : r === 0 ? 'no' : r}">${r === 1 || r === 2 ? TICK : r === 0 ? CROSS : ''}</i>`;
  function strip() {
    const q = x(), host = $('pzTop'), { mode } = C;
    if (mode === 'redo' || mode === 'look') { host.innerHTML = `<b>${mode === 'look' ? q.testHead : q.redoOf(redo.i + 1, redo.list.length)}</b><button type="button" class="link" data-do="stop">${mode === 'look' ? q.toResult : q.stop}</button>`; return; }
    if (mode === 'test') {
      const done = P.test.map(e => e[1]);
      host.innerHTML = `<b>${q.count(C.no, TEST)}</b><span class="pips" aria-hidden="true">${Array.from({ length: TEST }, (_, i) => pip(done[i] ?? (i === C.no - 1 ? 'now' : ''))).join('')}</span>`;
      return;
    }
    const last = P.log.slice(-10).map(e => e[2]), l = level(P.r);
    host.innerHTML = `<span class="turn">${piece(l + 1, 1)}</span><span class="num"><b>${Math.round(P.r)}</b><small>${q.levels[l]}</small></span><span class="pips" role="img" aria-label="${q.lastTen(last.filter(Boolean).length, last.length)}">${last.map(pip).join('')}</span>`;
  }

  // Six steps, one per level, with the pieces standing on them
  function ladder(r) {
    const on = r ? level(r) : LEVELS.length;
    return `<div class="ladder" aria-hidden="true">${LEVELS.map((from, i) => `<div class="${i === on ? 'on' : i < on ? 'up' : ''}" style="--i:${i}">${piece(i + 1, 1)}<i></i><span>${x().levels[i]}<small>${i ? from + '+' : '&lt;' + LEVELS[1]}</small></span></div>`).join('')}</div>`;
  }

  function showPage(f, html) { C = null; page = f; $('pz').hidden = true; $('pzPage').hidden = false; $('pzPage').innerHTML = html; }
  function intro() {
    calm(); const q = x();
    showPage(intro, `<div class="field"><h2>${q.introHead}</h2><p>${q.introText}</p>${ladder(0)}</div>
      <div class="acts"><button type="button" class="main" data-do="begin">${q.begin}</button>${P.r ? `<button type="button" class="quiet" data-do="train">${q.toTraining}</button>` : ''}</div><p class="fine">${q.introNote}</p>`);
  }
  function result() {
    calm(); redo = null; const q = x();
    showPage(result, `<div class="field"><h2>${q.rating}</h2><div class="big">${Math.round(P.r)}</div><p><b>${q.levelIs(q.levels[level(P.r)])}</b> ${q.give(Math.round(P.s / 10) * 10)}</p>${ladder(P.r)}</div>
      <div class="acts"><button type="button" class="main" data-do="train">${q.train}</button></div>
      <h2>${q.testHead}<small>${q.testSub(P.test.filter(e => e[1]).length, TEST)}</small></h2>
      <div class="tries">${P.test.map(([r, ok], i) => `<button type="button" class="${ok ? 'ok' : 'no'}" data-look="${i}" aria-label="${q.count(i + 1, TEST)}: ${ok ? q.factSolved : q.missed}, ${q.difficulty(r)}">${ok ? TICK : CROSS}${r}</button>`).join('')}</div>`);
  }

  function more() {
    chart?.stop(); chart = null; const host = $('pzMore'), q = x();
    if (C?.mode !== 'train') { host.innerHTML = ''; return; }
    const base = P.all - P.log.length + 1, pts = P.log.map((e, i) => [base + i, e[3]]).filter(e => e[1]);
    const rows = Object.entries(P.tally).filter(([k, c]) => c[1] >= 3 && !/[OME]/.test(k)).sort((a, b) => b[1][1] - a[1][1]).slice(0, 8).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]);
    const fact = (n, name) => `<div><b>${n}</b><span>${name}</span></div>`;
    host.innerHTML = `<h2>${q.progress}</h2>${ladder(P.r)}
      <div class="facts">${fact(q.of(P.ok, P.all), q.factSolved)}${fact(P.best, q.factBest)}${fact(P.top, q.factStreak)}</div>
      ${pts.length > 2 ? `<h3>${q.rating}</h3><div id="pzChart"></div>` : ''}
      ${rows.length > 1 ? `<h3>${q.motifHead}<small>${q.motifSub}</small></h3><div class="mots">${rows.map(([k, [a, n]]) => `<div><span>${kindName(k)}</span><i><u style="width:${Math.round(a / n * 100)}%"></u></i><b>${a}/${n}</b></div>`).join('')}</div>` : ''}
      <div class="acts">${P.miss.length ? `<button type="button" class="quiet" data-do="redo">${q.redo(P.miss.length)}</button>` : ''}<button type="button" class="quiet" data-do="again">${q.again}</button></div>
      <p class="fine">${cloud.account() ? q.savedAccount : q.savedHere}</p>`;
    if ($('pzChart')) chart = climb($('pzChart'), { points: pts.map(e => e[1]), name: q.rating, tip: i => `${q.puzzleNo(pts[i][0])}: ${pts[i][1]}` });
  }

  /* ---------- wiring ---------- */
  function resume() { if (P.show) return result(); if (!P.n) return intro(); return next(); }
  const act = {
    next() { if (redo) redo.i++; next(); }, hint, why, show: reveal,
    back() { calm(); C.tried = C.why = null; draw(); panel(); },
    begin() { if (!testing()) { P.test = []; P.cur = null; P.show = false; ahead = null; } redo = null; next(); },
    train() { P.show = false; redo = null; save(true); next(); },
    again() { intro(); app.toTop(); },
    redo() { redo = { list: [...P.miss].reverse(), i: 0, look: false }; next(); },
    stop() { const look = redo?.look; redo = C = null; if (look) result(); else next(); },
  };
  $('puzzles').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.look) { redo = { list: [[P.test[+b.dataset.look][2], 'test']], i: 0, look: true }; return next(); }
    if (b.dataset.k) { calm(); C.k = +b.dataset.k; draw(); return panel(); }
    if (b.dataset.do) act[b.dataset.do]();
  });

  return {
    open() { if (!opened) { opened = true; resume(); } else if (C) draw({ animate: false }); },
    texts() { if (!opened) return; if (page) page(); else if (C) { draw({ animate: false }); strip(); panel(); more(); } },
    restyle() { board.restyle(); this.texts(); },
    key(e) {
      const go = (page ? $('pzPage') : $('pzCoach')).querySelector('.main');
      if (e.key === 'Enter' && go && !/^(BUTTON|SUMMARY|A)$/.test(e.target.tagName)) { e.preventDefault(); go.click(); }
      else if (C && (C.state === 'done' || C.state === 'shown') && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); calm(); C.k = Math.max(1, Math.min(C.mv.length, C.k + (e.key === 'ArrowLeft' ? -1 : 1))); draw(); panel(); }
      else if (e.key === 'h') hint();
    },
    state: () => P,
    // carries the progress over an update of the page where the browser keeps nothing
    restore(y) { if (valid(y) && y.n > P.n) P = structuredClone(y); },
  };
}
