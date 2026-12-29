// The play tab: choosing a bot and playing against it.
import { Position, START } from './chess.js';
import { Board } from './board.js';
import { piece, icon } from './icons.js';
import { san } from './i18n.js';
import { startEngine } from './analyse.js';
import { BOTS, bot, botMove } from './bots.js';
import { lines, speaks } from './talk.js';
import { face } from './faces.js';
import { buzz, feelReply } from './haptics.js';

const ORDER = ['wuzi', 'pip', 'kalle', 'bruno', 'mira', 'kauz', 'fish'];
const COLORS = ['white', 'random', 'black'];

// app: { $, esc, store, prefs, t(), inks(), band(cls), book(), toTop(), analyze(pgn, side), seg() }
export function arena(app) {
  const { $, esc, store, prefs, band } = app, x = () => app.t().bt;
  // G: { bot, side, moves: [uci], v: what the bot expected last, slip: its last move was the worst one, said: {}, talk: [text, mood, big], over }
  let G = store.get('play', null), pos = [], mv = [], opened = false, thinking = false, run = 0, engine = null, sure = 0, flip = false, tip = null;
  if (!G || !Array.isArray(G.moves) || !BOTS.some(b => b.id === G.bot)) G = null;
  const save = () => store.set('play', G), name = id => x().names[id], at = () => pos.at(-1);
  const board = new Board($('btBoard'), mine);
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const brain = () => engine ||= startEngine().catch(e => { engine = null; throw e; });

  function replay() {
    pos = [Position.from(START)]; mv = [];
    for (const u of G.moves) { const m = at().fromUci(u); if (!m) { G.moves.length = mv.length; break; } mv.push(m); pos.push(at().play(m)); }
  }

  /* ---------- talking ---------- */
  // a line for the occasion that has not been heard in this game yet
  function line(when) {
    const all = lines(G.bot, prefs.lang, when), said = G.said[when] ||= [];
    let free = all.map((_, i) => i).filter(i => !said.includes(i));
    if (!free.length && all.length) { said.splice(0, said.length - (all.length > 2 ? 1 : 0)); free = all.map((_, i) => i).filter(i => !said.includes(i)); }
    if (!free.length) return '';
    const i = free[Math.floor(Math.random() * free.length)]; said.push(i); return all[i];
  }
  function speak(when, mood = 'calm') { const s = line(when); if (s) G.talk = [s, mood, when === 'oops']; else G.talk = [G.talk?.[0] || '', mood, false]; talk(); }
  function talk(mood) {
    const [text, own, big] = G.talk || ['', 'calm'], b = bot(G.bot);
    $('btTalk').innerHTML = `<div class="av${big && !mood ? ' shake' : ''}">${face(b.id, mood || own)}</div><div class="sp"><div class="nm"><b>${name(b.id)}</b><small>${mood === 'think' ? x().thinking : x().about(x().strength[b.id])}</small>${caps(-G.side)}</div><p class="bub${big ? ' big' : ''}" lang="${speaks(b.id, prefs.lang)}" aria-live="polite">${esc(text)}</p></div>`;
  }
  // pieces `side` has captured, and how far it is ahead
  function caps(side) {
    const left = [0, 0, 0, 0, 0, 0]; for (const [p, d] of [[pos[0], 1], [at(), -1]]) for (const v of p.b) if (v * side < 0 && Math.abs(v) < 6) left[Math.abs(v)] += d;
    const up = Math.round((at().material(side) - at().material(-side)) / 100);
    return `<span class="cap">${[5, 4, 3, 2, 1].flatMap(k => Array(Math.max(0, left[k])).fill(piece(k, -side))).join('')}${up > 0 ? `&nbsp;+${up}` : ''}</span>`;
  }

  /* ---------- the game ---------- */
  function start(id, color) {
    const side = color === 'white' ? 1 : color === 'black' ? -1 : Math.random() < 0.5 ? 1 : -1;
    run++; thinking = false; flip = false; tip = null;
    G = { bot: id, color, side, moves: [], v: 0.5, slip: false, said: {}, talk: null, over: null };
    replay(); brain().catch(() => {}); app.book().catch(() => {});
    speak('start'); save(); show(); app.toTop();
    if (at().turn !== side) answer(900);
  }
  function ending() {
    const end = at().ending(); if (end) return end;
    const key = at().epd(); return pos.filter(p => p.epd() === key).length >= 3 ? 'repetition' : null;
  }
  function make(m, uci) { G.moves.push(uci); mv.push(m); pos.push(at().play(m)); tip = null; }
  function finish(why, winner) {
    G.over = { why, winner }; thinking = false;
    speak(why === 'resign' ? 'quit' : winner === G.side ? 'lose' : winner ? 'win' : 'draw', winner === -G.side ? 'happy' : G.bot === 'wuzi' ? 'calm' : 'oops');
    save(); draw(); panel(); buzz(winner === G.side ? 'good' : 'end');
  }
  const closing = () => { const e = ending(); if (e) finish(e, e === 'mate' ? -at().turn : 0); return !!e; };

  function mine(uci) {
    if (!G || G.over || thinking || at().turn !== G.side) return;
    const m = at().fromUci(uci); if (!m) return;
    make(m, uci); save(); draw(); panel();
    if (!closing()) answer();
  }

  async function answer(least = 0) {
    const me = ++run, b = bot(G.bot), now = at(), last = mv.at(-1); thinking = true; panel();
    const slow = setTimeout(() => { if (run === me) talk('think'); }, 260);
    let r = null;
    try {
      // the bot thinks while the person waits; within a second, or older iPhones could not tick for its move
      const pause = wait(Math.max(least, 480 + Math.random() * 400)), [e, book] = await Promise.all([brain(), b.book ? app.book().catch(() => null) : null]);
      if (run !== me) return;
      r = await botMove(b, now, Math.floor((mv.length + (G.side > 0 ? 0 : 1)) / 2), e, book); await pause;
    } catch { r = null; }
    clearTimeout(slow); if (run !== me) return;
    const m = r && now.fromUci(r.uci);
    if (!m) { thinking = false; G.talk = [app.t().err.engine, 'oops', false]; talk(); panel(true); return; }
    make(m, r.uci); thinking = false;
    const after = at(), gain = G.v === null ? 0 : (r.best ?? r.v) - G.v, lost = last?.cap >= 2 && gain < -0.06, slipped = G.slip;
    G.v = r.v; G.slip = !!r.worst;
    if (r.worst) {
      // she looks at what she has done, then says it; the person can move after that
      thinking = true; draw(); feelReply(after, m); talk(); await wait(650); if (run !== me) return;
      speak('oops', 'oops'); buzz('bad'); if (ending()) await wait(1300); if (run !== me) return;
      thinking = false; draw({ animate: false }); if (closing()) return;
    } else {
      draw(); feelReply(after, m); if (closing()) return;
      const when = slipped ? 'after' : after.inCheck() ? 'check' : gain > 0.17 && mv.length > 4 ? 'gift' : m.cap >= 2 ? 'take' : lost ? 'hurt' : null;
      const mood = { check: 'happy', gift: 'happy', take: 'happy', hurt: b.id === 'wuzi' ? 'calm' : 'oops' }[when] || 'calm';
      if (when && lines(b.id, prefs.lang, when).length) speak(when, mood);
      else if (b.id === 'wuzi') speak(Math.random() < 0.4 ? (r.v > 0.72 ? 'ahead' : r.v < 0.3 ? 'behind' : 'move') : 'move');
      else if (Math.random() < 0.4) speak('move'); else { G.talk = [G.talk[0], 'calm', false]; talk(); }
    }
    save(); panel();
  }

  const act = {
    undo() {
      if (G.over || !G.moves.length) return;
      const n = thinking ? 1 : at().turn === G.side ? 2 : 1; if (G.moves.length < n) return;
      run++; thinking = false; G.moves.length -= n; G.slip = false; G.v = null; replay(); tip = null;
      speak('undo'); save(); draw(); panel(); buzz();
      if (at().turn !== G.side) answer(600);
    },
    async hint() {
      if (G.over || thinking) return; const me = ++run, p = at();
      try { const e = await brain(), r = await e.go(p.fen(), { nodes: 300000, movetime: 1500, multipv: 1 }); if (run !== me || at() !== p || !r.lines[0]) return; tip = p.fromUci(r.lines[0].pv[0]); draw(); buzz(); } catch { /* no hint then */ }
    },
    flip() { flip = !flip; draw({ animate: false }); },
    resign() {
      if (G.over) return;
      if (Date.now() - sure > 3500) { sure = Date.now(); panel(); setTimeout(() => { if (Date.now() - sure >= 3400 && G && !G.over) panel(); }, 3500); return; }
      sure = 0; run++; finish('resign', -G.side);
    },
    again() { start(G.bot, G.side > 0 ? 'black' : 'white'); },
    other() { run++; thinking = false; choose(); app.toTop(); },
    go() { show(); app.toTop(); if (!G.over && at().turn !== G.side) answer(400); },
    analyze() { app.analyze(pgn(), G.side); },
  };

  function pgn() {
    const w = G.side > 0 ? x().you : name(G.bot), b = G.side > 0 ? name(G.bot) : x().you, d = new Date(), { why, winner } = G.over || {};
    const res = !G.over ? '*' : winner ? (winner > 0 ? '1-0' : '0-1') : '1/2-1/2', term = { resign: 'resignation', repetition: 'repetition', mate: 'checkmate', stalemate: 'stalemate', material: 'insufficient material', fifty: '50-move rule' }[why];
    const tags = { Event: x().event(name(G.bot)), Site: '?', Date: `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, Round: '?', White: w, Black: b, Result: res, ...(term ? { Termination: term } : {}) };
    return Object.entries(tags).map(([k, v]) => `[${k} "${v}"]`).join('\n') + '\n\n' + mv.map((m, i) => (i % 2 ? '' : `${i / 2 + 1}. `) + pos[i].san(m)).join(' ') + ` ${res}\n`;
  }

  /* ---------- drawing ---------- */
  function draw(o = {}) {
    const m = mv.at(-1) || null, own = m && pos.at(-2).turn === G.side, bad = m && !own && G.slip;
    const opts = { flip: (G.side < 0) !== flip, move: m, cls: bad ? 'blunder' : 'last', showBadge: bad, marks: tip ? [{ from: tip.from, to: tip.to, color: 'best' }] : [], movable: !G.over && !thinking && at().turn === G.side, animate: o.animate, label: x().boardLabel(name(G.bot)) };
    board.set(at(), opts); board.last = opts; board.coords(prefs.coords, ...app.inks());
    $('btYou').innerHTML = `${piece(6, G.side)}<b>${x().you}</b>${caps(G.side)}`;
  }
  function panel(broken) {
    if (G.over) {
      const { why, winner: w } = G.over, head = w === G.side ? x().won : w ? x().lost(name(G.bot)) : app.t().result.draw;
      $('btCtrl').hidden = true; $('btEnd').hidden = false;
      $('btEnd').innerHTML = `<div class="h" style="${band(w === G.side ? 'right' : w ? 'wrong' : 'great')}"><b>${esc(head)}</b></div><p>${esc(x().why[why])}</p>${mv.length > 1 ? `<button type="button" class="main" data-do="analyze">${x().analyze}</button>` : ''}<div class="do"><button type="button" data-do="again">${x().again}</button><button type="button" data-do="other">${x().other}</button></div>`;
    } else {
      const ask = Date.now() - sure < 3400, first = !G.moves.length || (G.side < 0 && G.moves.length < 2);
      $('btEnd').hidden = true; $('btCtrl').hidden = false;
      $('btCtrl').innerHTML = [['undo', x().undo, first], ['hint', x().hint, thinking || broken || at().turn !== G.side], ['flip', x().flip, false], ['resign', ask ? x().sure : x().resign, false], ['other', x().bots, false]].map(([k, text, off]) => `<button type="button" data-do="${k}" ${off ? 'disabled' : ''} class="${k === 'resign' && ask ? 'ask' : ''}">${icon({ other: 'people' }[k] || k)}<span>${text}</span></button>`).join('');
    }
    $('btMoves').innerHTML = mv.map((m, i) => `${i % 2 ? '' : `<span>${i / 2 + 1}.</span>`}<b>${esc(san(prefs.lang, pos[i].san(m)))}</b>`).join('');
    $('btMoves').scrollLeft = 1e6;
  }
  function show() { $('btPage').hidden = true; $('btPage').innerHTML = ''; $('bt').hidden = false; draw({ animate: false }); talk(); panel(); }
  function choose() {
    const q = x(), run2 = G && !G.over && G.moves.length;
    $('bt').hidden = true; $('btPage').hidden = false;
    $('btPage').innerHTML = `<div class="field"><h2>${q.head}</h2><p>${q.sub}</p><div class="as"><span id="btAs">${q.youPlay}</span><div class="seg" id="btColor" role="group" aria-labelledby="btAs"></div></div></div>
      ${run2 ? `<div class="acts"><button type="button" class="main" data-do="go">${q.running(name(G.bot), Math.ceil(G.moves.length / 2))}</button></div>` : ''}
      <div class="bots">${ORDER.map(id => `<button type="button" data-bot="${id}">${face(id)}<span><b>${name(id)}</b><small>${q.about(q.strength[id])}</small><i>${q.lines[id]}</i></span></button>`).join('')}</div>`;
    app.seg($('btColor'), COLORS.map(k => q.colors[k]), Math.max(0, COLORS.indexOf(prefs.color || 'white')), i => { prefs.color = COLORS[i]; app.keep(); choose(); });
  }
  $('bots').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.bot) return start(b.dataset.bot, prefs.color || 'white');
    if (b.dataset.do) act[b.dataset.do]();
  });
  if (G) replay();

  const showing = () => !$('bt').hidden;
  return {
    open() { if (opened) { if (showing()) draw({ animate: false }); return; } opened = true; if (G && !G.over) act.go(); else choose(); },
    texts() { if (!opened) return; if (showing()) { draw({ animate: false }); talk(); panel(); } else choose(); },
    restyle() { board.restyle(); this.texts(); },
  };
}
