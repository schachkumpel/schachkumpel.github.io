import { readPgn } from './pgn.js';
import { split, owner, library } from './games.js';
import { installer } from './install.js';
import { pill } from './summary.js';
import { W as SITE } from './words.js';
import { Openings } from './openings.js';
import { review, price, given, CLASSES, points, scoreOf, finalScore } from './review.js';
import { explain } from './coach.js';
import { analyse, startEngine, NODES } from './analyse.js';
import { T, san, decimal, evalText, noteText, headText, bestWas, stateText, summaryText } from './i18n.js';
import { badge, icon, piece, useSet } from './icons.js';
import { sprite, SETS } from './pieces.js';
import { Board, miniBoard } from './board.js';
import { BOARDS, TONES, SURFACES, START, applyLook, boardColours, pieceColours, swatch, contrast } from './look.js';
import { graph, times } from './graph.js';
import { gameRating, SAMPLE } from './rating.js';
import { trainer } from './train.js';
import { arena } from './play.js';
import { buzz, feel, setBuzz, canBuzz, tick } from './haptics.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('chess-review.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('chess-review.' + k, JSON.stringify(v)); return true; } catch { return false; } },
};
const prefs = { lang: (navigator.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en', depth: 1, best: true, arrows: true, badges: true, coords: true, buzz: true, me: '', ...store.get('prefs', {}) };
// Boards chosen before there were themes keep their colour.
prefs.look = { ...START, ...(prefs.look || { board: ['lagoon', 'wood', 'ocean', 'forest'][prefs.style] || 'lagoon' }) };
delete prefs.style;
if (!BOARDS[prefs.look.board] && prefs.look.board !== 'own') prefs.look.board = START.board;
if (!TONES[prefs.look.tone] && prefs.look.tone !== 'own') prefs.look.tone = START.tone;
if (!SETS.includes(prefs.look.set)) prefs.look.set = START.set;
if (!SURFACES.includes(prefs.look.surface)) prefs.look.surface = START.surface;
let t = T[prefs.lang];
setBuzz(prefs.buzz);
const keep = () => store.set('prefs', prefs);

// game, rev, evals: what is shown. ply: half-moves played. line: a side line. task: practice.
const S = { game: null, rev: null, evals: null, pgn: '', example: false, ply: 0, flip: false, focus: 0, line: null, task: null, open: null, stop: null, timer: 0 };
const BAD = ['mistake', 'miss', 'blunder'], KEY = ['brilliant', 'great', 'tricky', ...BAD];
let board, trace, pz, bt, mine, tip, inks = [], book = null, bookWait = null, live = null, liveWait = null, liveRun = 0;

document.body.insertAdjacentHTML('afterbegin', `<svg id="sprite" width="0" height="0" style="position:absolute" aria-hidden="true">${sprite(prefs.lang)}</svg>`);

/* ---------- small helpers ---------- */
const wide = () => matchMedia('(min-width:960px)').matches;
const say = x => san(prefs.lang, x);
const no = i => { const p = S.game.positions[i]; return p.full + (p.turn > 0 ? '. ' : '… '); };
const sideName = side => side > 0 ? t.white : t.black;
const player = side => { const n = S.game.tags[side > 0 ? 'White' : 'Black']; return n && n !== '?' ? n : sideName(side); };
const elo = side => { const v = parseInt(S.game.tags[side > 0 ? 'WhiteElo' : 'BlackElo'], 10); return v > 0 ? v : null; };
const pct = v => v === null ? '–' : v >= 99.95 ? '100' : decimal(prefs.lang, v);
const chip = (score, white) => `<span class="chip ${white >= 0.5 ? 'w' : 'b'}">${evalText(prefs.lang, score)}</span>`;
const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.floor(s % 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const span = s => s < 60 ? `${decimal(prefs.lang, s, s < 10 ? 1 : 0)} ${t.seconds}` : `${clock(s)} ${t.minutes}`;

/* ---------- language and settings ---------- */
function texts() {
  t = T[prefs.lang];
  document.documentElement.lang = prefs.lang;
  document.title = t.title;
  $('sprite').innerHTML = sprite(prefs.lang);
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  document.querySelectorAll('[data-l]').forEach(e => { e.setAttribute('aria-label', t[e.dataset.l]); });
  $('pgn').placeholder = t.placeholder;
  seg($('depth'), t.depths, prefs.depth, i => { prefs.depth = i; keep(); texts(); });
  $('ctrl').innerHTML = ['flip', 'first', 'prev', 'play', 'next', 'last', 'key'].map(k => `<button type="button" id="c-${k}" class="${k === 'key' ? 'k' : ''}" aria-label="${t[k]}" title="${t[k]}">${icon(k)}${k === 'flip' || k === 'play' ? '' : tick()}</button>`).join('');
  recent(); mine.texts(t); tip();
  if (S.game) { showWarn(); report(); movesList(); play(); }
  pz.texts(); bt.texts();
  if ($('settings').firstChild) settings();
}
function seg(host, names, on, pick) {
  host.innerHTML = names.map((n, i) => `<button type="button" id="${host.id}-${i}" aria-pressed="${i === on}">${esc(n)}</button>`).join('');
  host.onclick = e => { const b = e.target.closest('button'); if (b) pick([...host.children].indexOf(b)); };
}
const setLang = l => { prefs.lang = l; keep(); texts(); };

/* ---------- colours and pieces ---------- */
function look() { inks = applyLook(prefs.look); $('theme').content = getComputedStyle(document.documentElement).getPropertyValue('--deep').trim(); useSet(prefs.look.set); }
const RAINBOW = 'background:conic-gradient(#ff5d5d,#ffb13d,#ffe14d,#52c96b,#3ec2d6,#5a7dff,#b45cf0,#ff5d9e,#ff5d5d)';

const CHECKS = ['best', 'arrows', 'badges', 'coords', ...(canBuzz ? ['buzz'] : [])];
// The settings tab: language, board and pieces, what is shown, analysis, and at the very end where the numbers come from
function settings() {
  const pick = (id, keys, names, cls, tile = () => '') => `<div class="pick ${cls}" id="${id}" role="group" aria-label="${names[0]}">${keys.map(k => `<button type="button" id="${id}-${k}" data-k="${k}"><i>${tile(k)}</i>${esc(names[1][k])}</button>`).join('')}</div>`;
  const own = (id, a, b) => `<div class="own" id="${id}" hidden><label><input type="color" id="${id}-1">${a}</label><label><input type="color" id="${id}-2">${b}</label><p hidden>${t.tooClose}</p></div>`;
  const about = $('about')?.open;
  $('settings').innerHTML = `<div class="pf">
    <div class="f"><h2>${t.language}</h2><div class="seg" id="s-lang"></div></div>
    <div class="f look"><h2>${t.design}</h2><div class="strip" id="strip" aria-hidden="true"></div>
      <h3>${t.boardStyle}</h3>${pick('d-board', [...Object.keys(BOARDS), 'own'], [t.boardStyle, t.boards], 'four')}${own('d-sq', t.lightSquares, t.darkSquares)}<small>${t.designHint}</small>
      <h3>${t.surface}</h3>${pick('d-surface', SURFACES, [t.surface, t.surfaces], 'five')}
      <h3>${t.pieceStyle}</h3>${pick('d-set', SETS, [t.pieceStyle, t.sets], 'three', k => piece(2, 1, '', k) + piece(6, -1, '', k))}
      <h3>${t.pieceColors}</h3>${pick('d-tone', [...Object.keys(TONES), 'own'], [t.pieceColors, t.tones], 'four')}${own('d-pc', t.lightPieces, t.darkPieces)}
      <div class="acts2"><button type="button" class="main" id="d-any">${t.shuffle}</button><button type="button" class="quiet" id="d-reset">${t.reset}</button></div></div>
    <div class="f"><h2>${t.shown}</h2>${CHECKS.map(k => `<label class="ck"><input type="checkbox" id="p-${k}" ${prefs[k] ? 'checked' : ''}>${t[k]}</label>`).join('')}</div>
    <div class="f"><h2>${t.depth}</h2><div class="seg" id="p-depth"></div><small>${t.depthHint[prefs.depth]}</small></div>
    <div id="tip2" hidden></div>
    <details id="privacy"><summary>${SITE[prefs.lang].privacy}</summary><div>${SITE[prefs.lang].about.map(x => `<p>${esc(x)}</p>`).join('')}</div></details>
    <details id="about" ${about ? 'open' : ''}><summary>${t.about2}</summary><div>${t.howText(SAMPLE).map(x => `<p>${esc(x)}</p>`).join('')}<p>${t.credit}, <a href="https://github.com/nmrugg/stockfish.js">${t.source}</a>. ${t.names}.</p></div></details></div>`;
  seg($('s-lang'), [T.en.lang, T.de.lang], prefs.lang === 'de' ? 1 : 0, i => setLang(i ? 'de' : 'en'));
  seg($('p-depth'), t.depths, prefs.depth, i => { prefs.depth = i; keep(); texts(); });
  for (const k of CHECKS) $('p-' + k).onchange = e => { prefs[k] = e.target.checked; keep(); if (k === 'buzz') { setBuzz(prefs.buzz); buzz('check'); texts(); } else { if (S.game) play(); pz.texts(); bt.texts(); } };
  const group = (id, key, before) => { $(id).onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; before?.(k); prefs.look[key] = k; restyle(); }; };
  // "Your own" starts from the colours that are on the board now
  group('d-board', 'board', k => { if (k === 'own' && prefs.look.board !== 'own') [prefs.look.light, prefs.look.dark] = boardColours(prefs.look); });
  group('d-tone', 'tone', k => { if (k === 'own' && prefs.look.tone !== 'own') [prefs.look.pw, prefs.look.pb] = pieceColours(prefs.look); });
  group('d-surface', 'surface'); group('d-set', 'set');
  let frame = 0;
  for (const [id, key] of [['d-sq-1', 'light'], ['d-sq-2', 'dark'], ['d-pc-1', 'pw'], ['d-pc-2', 'pb']]) {
    $(id).oninput = e => { prefs.look[key] = e.target.value; cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { look(); designState(); }); };
    $(id).onchange = () => restyle();
  }
  const any = list => list[Math.floor(Math.random() * list.length)];
  $('d-any').onclick = () => { const L = prefs.look; Object.assign(L, { board: any(Object.keys(BOARDS).filter(k => k !== L.board)), surface: any(SURFACES), set: any(SETS.filter(k => k !== L.set)), tone: any(Object.keys(TONES)) }); restyle(); };
  $('d-reset').onclick = () => { prefs.look = { ...START }; restyle(); };
  designState(); tip();
}
function restyle() {
  keep(); look(); designState();
  if (S.game) { board.restyle(); report(); play({ animate: false }); }
  pz.restyle(); bt.restyle();
}
// Marks what is chosen and repaints the samples
function designState() {
  if (!$('strip')) return;
  const L = prefs.look, sq = boardColours(L), pc = pieceColours(L);
  $('strip').innerHTML = [4, 2, 3, 5, 6, 3, 2, 4].map((k, x) => [-1, 1].map((side, y) => piece(k, side).replace('<svg', `<svg style="left:${x * 12.5}%;top:${y * 50}%"`)).join('')).join('');
  for (const [id, on] of [['d-board', L.board], ['d-surface', L.surface], ['d-set', L.set], ['d-tone', L.tone]]) for (const b of $(id).children) {
    const k = b.dataset.k, i = b.firstChild; b.setAttribute('aria-pressed', k === on);
    if (id === 'd-board') i.style.cssText = k === 'own' && on !== 'own' ? RAINBOW : swatch(k === 'own' ? sq : BOARDS[k], L.surface);
    if (id === 'd-surface') i.style.cssText = swatch(sq, k);
    if (id === 'd-tone') { const [a, z] = k === 'own' ? pc : TONES[k]; i.style.cssText = k === 'own' && on !== 'own' ? RAINBOW : `background:linear-gradient(90deg,${a} 50%,${z} 50%)`; }
  }
  for (const [id, on, [a, z], least] of [['d-sq', L.board === 'own', sq, 1.4], ['d-pc', L.tone === 'own', pc, 2.5]]) {
    $(id).hidden = !on; $(id + '-1').value = a; $(id + '-2').value = z; $(id).lastChild.hidden = contrast(a, z) >= least;
  }
}

/* ---------- reading a game ---------- */
function message(x) { $('say').hidden = !x; $('say').textContent = x || ''; }

function take(text) {
  message(''); $('choose').hidden = true;
  if (!text.trim()) { message(t.err.empty); $('pgn').focus(); return; }
  if (/^\s*(https?:\/\/|www\.)\S+\s*$/i.test(text)) { message(t.err.link); return; }
  const many = split(text);
  if (many.length > 1) return choose(many);
  let games; try { games = readPgn(text); } catch { games = []; }
  if (!games.length) { message(t.err.none); return; }
  if (games.length === 1) begin(games[0], text); else choose(games.map(g => ({ tags: { ...g.tags, Result: g.result || '' }, text: toPgn(g) })));
}
// Several games at once: the person picks one. If someone played in all of them, the games are shown from their side.
function choose(many) {
  field(''); store.set('draft', '');
  const me = owner(many), box = $('choose'); if (me) { prefs.me = me; keep(); }
  box.hidden = false;
  box.innerHTML = `<p>${t.choose(many.length)}</p><div class="list">${many.slice(0, 200).map(({ tags }, i) => `<div><button type="button" data-i="${i}">${esc(tags.White || t.white)} – ${esc(tags.Black || t.black)} ${esc(tags.Result === '*' ? '' : tags.Result)}<small>${esc([tags.Date || tags.UTCDate, tags.Event].filter(x => x && !/^\?/.test(x)).join(', '))}</small></button></div>`).join('')}</div>`;
  box.onclick = e => { const b = e.target.closest('button'); if (b) { box.hidden = true; openText(many[+b.dataset.i].text); } };
  box.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
// One game out of several. What was analyzed before opens at once.
async function openText(text, focus, id, quick) {
  const g = readPgn(text)[0], view = focus ? { focus, id } : {}; if (!g) return message(t.err.none);
  const old = store.get('games', []).find(x => x.id === gameId(g));
  if (old) try { await openings(); return show(g, unpack(old.ev), old.pgn, false, view); } catch { /* analyze it again */ }
  if (quick?.length === g.positions.length) try { await openings(); return show(g, unpack(quick), text, false, { ...view, quick: true }); } catch { /* analyze it again */ }
  begin(g, text, view);
}

// Plain PGN of a parsed game
function toPgn(g) {
  const head = Object.entries(g.tags).map(([k, v]) => `[${k} "${String(v).replace(/(["\\])/g, '\\$1')}"]`).join('\n');
  const body = g.moves.map((m, i) => { const p = g.positions[i]; return (p.turn > 0 ? p.full + '. ' : i ? '' : p.full + '... ') + m.san + (m.clock !== null ? ` {[%clk ${Math.floor(m.clock / 3600)}:${String(Math.floor(m.clock % 3600 / 60)).padStart(2, '0')}:${String(+(m.clock % 60).toFixed(1)).padStart(2, '0')}]}` : ''); }).join(' ');
  return `${head}\n\n${body} ${g.result || '*'}\n`;
}

async function begin(g, text, view = {}) {
  if (g.variant) return message(t.err.variant(g.variant));
  if (!g.positions.length) return message(t.err.fen);
  if (!g.moves.length) return message(g.bad ? t.err.illegalAll(g.bad) : t.err.over);
  halt();
  const c = S.stop = new AbortController();
  tab('report');
  document.body.dataset.view = 'busy';
  $('intake').hidden = $('game').hidden = true; $('busy').hidden = false; $('wait').hidden = true;
  $('busyText').textContent = t.loading;
  $('busyGraph').innerHTML = g.positions.map(() => '<i style="background:none"></i>').join('');
  scrollTo(0, 0);
  try {
    const [evals] = await Promise.all([analyse(g.positions, {
      nodes: NODES[prefs.depth], signal: c.signal,
      onProgress(i, r, a, b) {
        $('busyText').textContent = t.working(a, b);
        const e = $('busyGraph').children[i]; if (e) { e.style.background = ''; e.style.setProperty('--v', (points(scoreOf(r.lines[0], g.positions[i].turn)) * 100).toFixed(1) + '%'); }
      },
    }), openings()]);
    if (c.signal.aborted) return;
    remember(g, text, evals);
    show(g, evals, text, false, view);
  } catch (e) {
    if (e.name === 'AbortError' || c.signal.aborted) return;
    console.error(e); home(); message(e.message === 'openings' ? t.err.load : t.err.engine);
  }
}
const halt = () => { S.stop?.abort(); S.stop = null; pausePlay(); };

function openings() {
  if (book) return Promise.resolve(book);
  bookWait ||= fetch('data/openings.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(r => (book = new Openings(r))).catch(() => { bookWait = null; throw new Error('openings'); });
  return bookWait;
}

/* ---------- saved games ---------- */
const pack = evals => evals.map(e => e.lines.length ? [e.depth, ...e.lines.map(l => [l.cp, l.mate, l.pv.join(' ')])] : 0);
const unpack = x => x.map(e => e ? { depth: e[0], lines: e.slice(1).map(([cp, mate, pv]) => ({ cp, mate, pv: pv.split(' ') })) } : { depth: 0, lines: [] });
const gameId = g => g.moves.map(m => m.uci).join('') + (g.tags.White || '') + (g.tags.Black || '') + (g.tags.Date || '');
function remember(g, text, evals) {
  const id = gameId(g);
  const list = store.get('games', []).filter(x => x.id !== id);
  list.unshift({ id, w: g.tags.White || '', b: g.tags.Black || '', r: g.result, n: g.moves.length, d: g.tags.UTCDate || g.tags.Date || '', pgn: text.length < 60000 ? text : toPgn(g), ev: pack(evals) });
  while (list.length > 12) list.pop();
  while (list.length && !store.set('games', list)) list.pop();
  recent();
}
// Accuracy and game rating of both sides, for the list of the last games
const marks = rev => [1, -1].map(k => rev.players[k].accuracy).concat([1, -1].map(k => rev.players[k].rating ?? null));
function noteDown(id, rev) { const l = store.get('games', []), x = l.find(x => x.id === id), m = marks(rev); if (!x || String(x.s) === String(m)) return; x.s = m; store.set('games', l); recent(); }
// Games from before these numbers were kept: they come from the engine's lines that are still there
function fillIn() {
  const l = store.get('games', []); if (l.every(x => x.s)) return;
  for (const x of l) if (!x.s) try {
    const g = readPgn(x.pgn)[0], rev = review(g, unpack(x.ev), book), e = k => { const v = parseInt(g.tags[k > 0 ? 'WhiteElo' : 'BlackElo'], 10); return v > 0 ? v : null; };
    for (const k of [1, -1]) rev.players[k].rating = gameRating({ moves: rev.moves.filter(m => m.side === k), elo: e(k), opponent: e(-k), site: `${g.tags.Site || ''} ${g.tags.Link || ''}` });
    x.s = marks(rev);
  } catch { x.s = [null, null, null, null]; }
  store.set('games', l); recent();
}
// Both players below each other, each with accuracy and game rating
function lastGame(x, i) {
  const won = { '1-0': 1, '0-1': -1 }[x.r], s = x.s, row = (side, name, k) => `<i class="sk-co ${side > 0 ? 'w' : 'b'}"></i><span class="nm${won === side ? ' won' : ''}">${esc(name)}</span>${s ? `${pill(s[k], pct, t.accuracy)}<em class="sk-rt"><span class="sk-vh">${t.rating} </span>${s[k + 2] ?? '–'}</em>` : '<em></em><em></em>'}`;
  return `<button type="button" data-i="${i}" class="sk-last">${row(1, x.w || t.white, 0)}${row(-1, x.b || t.black, 1)}<small>${esc([x.r, t.nMoves(Math.ceil(x.n / 2)), /^\?/.test(x.d) ? '' : x.d].filter(Boolean).join(', '))}</small></button>`;
}
function recent() {
  const list = store.get('games', []), box = $('recent');
  box.hidden = !list.length;
  box.innerHTML = `<div class="sk-top"><h3>${t.recent}</h3><div class="sk-cols" aria-hidden="true"><span>${SITE[prefs.lang].colAcc}</span><span>${SITE[prefs.lang].colRate}</span></div></div><div class="list">${list.map((x, i) => `<div>${lastGame(x, i)}<button type="button" class="icon" data-x="${i}" aria-label="${t.remove}">${icon('close')}</button></div>`).join('')}</div>`;
  box.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x) { const l = store.get('games', []); l.splice(+b.dataset.x, 1); store.set('games', l); recent(); return; }
    const x = store.get('games', [])[+b.dataset.i], g = x && readPgn(x.pgn)[0]; if (!g) return;
    try { await openings(); } catch { message(t.err.load); return; }
    show(g, unpack(x.ev), x.pgn, false);
  };
}

/* ---------- views ---------- */
function home() {
  halt(); document.body.dataset.view = 'start';
  $('busy').hidden = true; $('intake').hidden = false; $('game').hidden = $('tab-board').disabled = !S.example;
  if (!aside()) tab('report');
}
// puzzles and bots have nothing to do with the analyzed game
const aside = () => ['puzzles', 'bots', 'settings'].includes(document.body.dataset.tab);
function tab(k, scroll) {
  const moved = document.body.dataset.tab !== k;
  document.body.dataset.tab = k; pausePlay();
  for (const x of ['report', 'board', 'puzzles', 'bots', 'settings']) $('tab-' + x).setAttribute('aria-pressed', x === k);
  if (!aside()) news(false);
  if (k === 'board' && S.game) play({ animate: false });
  if (k === 'puzzles') pz.open();
  if (k === 'bots') bt.open();
  if (k === 'settings' && !$('settings').firstChild) settings();
  // the open page again: back to its top, as in any app
  if (scroll && !wide()) { if (moved) scrollTo(0, k === 'report' || k === 'settings' ? 0 : tabsTop()); else scrollTo({ top: 0, behavior: 'smooth' }); }
}
// A dot on the report tab: the analysis finished while the person was solving puzzles
function news(on) { const b = $('tab-report'); b.classList.toggle('new', on); if (on) b.title = t.ready; else b.removeAttribute('title'); }
function showWarn() {
  const g = S.game, i = g.badPly;
  $('warn').hidden = !g.bad;
  if (g.bad) { const p = g.positions[i]; $('warn').textContent = t.err.illegal(p.full, g.bad); }
}

function show(g, evals, text, example, view = {}) {
  Object.assign(S, { game: g, evals, pgn: text, example, ply: 0, line: null, task: null, open: null, stop: null });
  S.rev = review(g, evals, example ? new Openings(example.book) : book);
  for (const side of [1, -1]) {
    const p = S.rev.players[side];
    p.rating = gameRating({ moves: S.rev.moves.filter(m => m.side === side), elo: elo(side), opponent: elo(-side), site: `${g.tags.Site || ''} ${g.tags.Link || ''}` });
  }
  noteDown(gameId(g), S.rev);
  const own = n => n && (n === prefs.me || n === T.en.bt.you || n === T.de.bt.you);
  S.again = view.quick ? () => begin(g, text, { focus: view.focus, id: view.id }) : null;
  if (view.id && !view.quick && !example) mine.learn(view.id, g, S.rev);
  S.focus = view.focus ?? (example ? 0 : own(g.tags.White) ? 1 : own(g.tags.Black) ? -1 : 0);
  S.flip = S.focus < 0;
  if (view.ply) S.ply = Math.min(view.ply, g.moves.length);
  document.body.dataset.view = example ? 'start' : 'game';
  const away = !view.tab && aside();
  $('busy').hidden = $('wait').hidden = true; $('game').hidden = $('tab-board').disabled = false; $('intake').hidden = !example;
  showWarn(); tab(away ? document.body.dataset.tab : view.tab || 'report'); report(); movesList(); play({ animate: false });
  if (away) news(!example); else if (!example) scrollTo(0, 0);
}

/* ---------- report ---------- */
function endText(g) {
  const R = t.result, r = g.result, term = (g.tags.Termination || '').toLowerCase();
  if (r === '1/2-1/2') return g.end === 'stalemate' || /stalemate/.test(term) ? R.stalemate : g.end === 'material' || /insufficient/.test(term) ? R.material : /repetition/.test(term) ? R.repetition : /agree/.test(term) ? R.agreed : g.end === 'fifty' || /50|fifty/.test(term) ? R.fifty : R.draw;
  if (r !== '1-0' && r !== '0-1') return R.open;
  const s = player(r === '1-0' ? 1 : -1);
  if (g.end === 'mate') return R.mate(s);
  return /resign/.test(term) ? R.resign(s) : /time/.test(term) ? R.time(s) : /abandon/.test(term) ? R.left(s) : R.win(s);
}

// The move after which the game tipped for good
function turning() {
  const { rev, game } = S, w = game.result === '1-0' ? 1 : game.result === '0-1' ? -1 : 0, m = rev.moves;
  let pick = null;
  if (w) {
    const val = i => w > 0 ? rev.white[i] : 1 - rev.white[i];
    let i = m.length; while (i > 0 && val(i) >= 0.62) i--;
    const worst = l => l.filter(x => x && x.side === -w).sort((a, b) => b.swing - a.swing)[0];
    pick = worst([m[i], m[i + 1], m[i - 1]]);
    if (!pick || pick.swing < 0.08) pick = worst(m);
    if (pick && pick.swing < 0.08) pick = null;
  } else pick = m.reduce((b, x) => x.swing >= 0.2 && x.swing > (b ? b.swing : 0) ? x : b, null);
  return pick || null;
}

const keyPlies = side => S.rev.moves.filter(m => (!side || m.side === side) && KEY.includes(m.cls)).map(m => m.ply + 1);
const mistakes = () => S.rev.moves.filter(m => (!S.focus || m.side === S.focus) && BAD.includes(m.cls) && m.best).map(m => m.ply + 1);

function report() {
  const { game: g, rev } = S, W = rev.players[1], B = rev.players[-1];
  const turn = turning(), end = endText(g);
  const [rw, rb] = g.result === '1-0' ? ['1', '0'] : g.result === '0-1' ? ['0', '1'] : g.result === '1/2-1/2' ? ['½', '½'] : ['', ''];
  const half = (side, p) => `<div class="p"><div class="n">${esc(player(side))}</div><div class="elo">${elo(side) || ''}</div><div class="v">${pct(p.accuracy)}</div><div class="m"><i style="width:${(p.accuracy ?? 0).toFixed(1)}%;background:var(--${p.accuracy === null ? 'good' : phaseClass(p)})"></i></div><div class="c">${t.accuracy}</div><div class="v2">${p.rating ?? '–'}</div><div class="c">${t.rating}</div></div>`;
  const king = `<svg class="king" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="kl"><path d="M0 0h50v100H0z"/></clipPath><clipPath id="kr"><path d="M50 0h50v100H50z"/></clipPath></defs><g clip-path="url(#kl)" style="--pf:var(--deep);--ps:var(--deep);--pl:var(--deep)"><use href="#classic-bK"/></g><g clip-path="url(#kr)" style="--pf:var(--w);--ps:var(--w);--pl:var(--w)"><use href="#classic-wK"/></g></svg>`;
  const pro = mistakes().length;
  const moments = pickMoments();
  $('report').innerHTML = `
    ${S.example ? `<p class="note">${t.exampleLine}</p>` : `<p class="note"><button type="button" class="link again">${t.newGame}</button></p>${S.again ? `<p class="note">${SITE[prefs.lang].quick} <button type="button" class="link" id="deeper">${SITE[prefs.lang].deeper}</button></p>` : ''}`}
    <div class="duo hero">${king}<div class="cols">${half(1, W)}${half(-1, B)}</div><div class="res"><b>${rw}</b><b>${rb}</b></div></div>
    <p class="sum"><b>${esc(end)}.</b> ${esc(summaryText(prefs.lang, { wAcc: W.accuracy ?? 0, bAcc: B.accuracy ?? 0, decided: g.result === '1-0' || g.result === '0-1', last: rev.white.at(-1), edge: Math.max(...rev.white.map(x => Math.abs(x - 0.5))), turn: turn && { no: no(turn.ply).trim() + ' ', san: g.moves[turn.ply].san, state: stateText(prefs.lang, turn.white) } }))}</p>
    <div class="as"><span id="asLabel">${t.focus}</span><div class="seg" id="as" role="group" aria-labelledby="asLabel"></div></div>
    <div class="acts"><button type="button" class="main" id="start">${t.start}</button><button type="button" class="quiet" id="practice" ${pro ? '' : 'disabled'}>${pro ? t.practice(pro) : t.practiceNone}</button></div>
    <div class="adv"><h2>${t.advantage}</h2><div id="big"></div></div>
    <h2>${t.moveTypes}<small>${t.tapRow}</small></h2><div class="duo" id="types">${CLASSES.map(c => typeRow(c, W, B)).join('')}</div>
    <h2>${rev.opening ? esc(rev.opening[prefs.lang]) : t.phases.join(', ')}</h2>
    <div class="duo">${t.phases.map((name, i) => `<div class="line">${phase(W.phases[i], 1)}<span class="seam">${name}</span>${phase(B.phases[i], -1)}</div>`).join('')}</div>
    ${moments.length ? `<h2>${t.keyMoments}</h2><div class="cards">${moments.map(card).join('')}</div>` : ''}
    ${g.clocks ? `<h2>${t.time}<small>${t.timeHint}</small></h2><div class="time" id="time"></div>` : ''}
    <div class="out"><button type="button" class="quiet" id="copy">${t.copy}</button><button type="button" class="quiet" id="save" hidden>${t.save}</button></div>`;
  seg($('as'), [t.white, t.both, t.black], 1 - S.focus, i => { S.focus = 1 - i; S.flip = S.focus < 0; if (!S.example) { prefs.me = S.focus ? (g.tags[S.focus > 0 ? 'White' : 'Black'] || '') : ''; keep(); } report(); play({ animate: false }); });
  graph($('big'), { white: rev.white, moves: rev.moves, ply: S.ply, tip: tipText, onPick: jump });
  if (g.clocks) times($('time'), g.moves, { name: t.time, of: i => `${no(i).trim()} ${say(g.moves[i].san)}: ${span(g.moves[i].spent)}`, color: i => KEY.includes(rev.moves[i].cls) ? `var(--${rev.moves[i].cls})` : 'var(--mid)' }, jump);
  $('start').onclick = () => { tab('board'); go(0); if (!wide()) scrollTo(0, tabsTop()); };
  $('practice').onclick = () => { tab('board'); startTasks(mistakes(), 0); if (!wide()) scrollTo(0, tabsTop()); };
  if (S.again) $('deeper').onclick = S.again;
  $('copy').onclick = copyPgn;
  if (downloads) { $('save').hidden = false; $('save').onclick = savePgn; }
}
const tabsTop = () => $('tabs').previousElementSibling.offsetHeight, toTop = () => { if (!wide()) scrollTo(0, tabsTop()); };
const tipText = i => `${no(i - 1).trim()} ${say(S.game.moves[i - 1].san)}  ${evalText(prefs.lang, S.rev.score[i])}`;
const jump = (i, quiet) => { tab('board'); go(i); if (!wide() && !quiet) scrollTo(0, tabsTop()); };

// One side of a row: a bar in the colour of the move type, growing from the outer edge
const bar = (side, share, cls, inner) => `<span class="tb ${side > 0 ? '' : 'r'}">${cls ? `<i style="--n:${share.toFixed(3)};background:var(--${cls})"></i>` : ''}<b class="${!cls ? 'nil' : cls === 'inaccuracy' ? 'dk' : 'on'}">${inner}</b></span>`;
function typeRow(c, W, B) {
  const a = W.counts[c], b = B.counts[c], open = S.open === c, most = Math.max(1, ...CLASSES.flatMap(x => [W.counts[x], B.counts[x]]));
  const list = side => S.rev.moves.filter(m => m.cls === c && m.side === side).map(m => `<button type="button" data-ply="${m.ply + 1}">${no(m.ply).trim()} ${esc(say(S.game.moves[m.ply].san))}</button>`).join('');
  return `<button type="button" class="line" data-c="${c}" aria-expanded="${open}">${bar(1, a / most, a && c, a)}<span class="seam">${badge(c)}${t.classes[c]}</span>${bar(-1, b / most, b && c, b)}</button>` +
    (open ? `<div class="open"><p class="seam">${t.about[c]}</p><div>${list(1)}</div><div>${list(-1)}</div>${a + b ? '' : `<p class="seam">${t.noneOf}</p>`}</div>` : '');
}
const phaseClass = p => p.book ? 'book' : p.accuracy >= 95 ? 'best' : p.accuracy >= 87 ? 'excellent' : p.accuracy >= 75 ? 'good' : p.accuracy >= 62 ? 'inaccuracy' : p.accuracy >= 48 ? 'mistake' : 'blunder';
const phase = (p, side) => p ? bar(side, 0.25 + p.accuracy / 100 * 0.75, phaseClass(p), pct(p.accuracy)) : bar(side, 0, '', '–');

// Solid ground in the colour of a move type, with ink that reads on it
const band = cls => `--cd:var(--${cls}-d);--ct:${cls === 'inaccuracy' ? '#2a1e00' : '#fff'}`;
function pickMoments() {
  const weight = m => ({ brilliant: 3, great: 1.2, tricky: 1, blunder: 1.4, miss: 1.3, mistake: 0.9 }[m.cls] + m.loss * 2 + (m === turning() ? 2 : 0));
  return S.rev.moves.filter(m => KEY.includes(m.cls) && (!S.focus || m.side === S.focus)).sort((a, b) => weight(b) - weight(a)).slice(0, 8).sort((a, b) => a.ply - b.ply);
}
function card(m) {
  const mv = S.game.moves[m.ply], e = explain(S.game, S.rev, m.ply);
  return `<button type="button" class="card" style="${band(m.cls)}" data-ply="${m.ply + 1}"><div class="mini">${miniBoard(S.game.positions[m.ply + 1], { flip: S.flip, move: mv, cls: m.cls })}</div><span>${badge(m.cls, t.classes[m.cls])}${no(m.ply).trim()} ${esc(say(mv.san))}</span><small>${esc(e.notes[0] ? noteText(prefs.lang, e.notes[0]) : '')}</small></button>`;
}

/* ---------- PGN out ---------- */
const NAG = { brilliant: 3, great: 1, tricky: 5, inaccuracy: 6, mistake: 2, miss: 2, blunder: 4 };
// On a phone the share sheet also offers to save the file; elsewhere the browser downloads it
const downloads = { async save({ filename, data }) {
  const f = new File([data], filename, { type: 'text/plain' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] });
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
} };
function annotated() {
  const { game: g, rev } = S;
  const tags = { Event: '?', Site: '?', Date: '????.??.??', Round: '?', White: '?', Black: '?', Result: g.result || '*', ...g.tags, WhiteAccuracy: rev.players[1].accuracy?.toFixed(1) ?? '-', BlackAccuracy: rev.players[-1].accuracy?.toFixed(1) ?? '-', Annotator: 'Stockfish 19' };
  const head = Object.entries(tags).map(([k, v]) => `[${k} "${String(v).replace(/(["\\])/g, '\\$1')}"]`).join('\n');
  const body = g.moves.map((m, i) => {
    const r = rev.moves[i], p = g.positions[i], s = r.score, ev = s.mate !== null ? (s.mate ? `[%eval #${s.mate}]` : '') : `[%eval ${(s.cp / 100).toFixed(2)}]`;
    const clk = m.clock !== null ? `[%clk ${Math.floor(m.clock / 3600)}:${String(Math.floor(m.clock % 3600 / 60)).padStart(2, '0')}:${String(Math.floor(m.clock % 60)).padStart(2, '0')}]` : '';
    const words = NAG[r.cls] || r.cls === 'inaccuracy' ? explain(g, rev, i).notes.map(x => noteText(prefs.lang, x)).join(' ').replace(/[{}]/g, '') : '';
    const note = [ev, clk, NAG[r.cls] ? `${t.classes[r.cls]}. ${words}` : ''].filter(Boolean).join(' ');
    return `${p.turn > 0 ? p.full + '. ' : p.full + '... '}${m.san}${NAG[r.cls] ? ' $' + NAG[r.cls] : ''}${note ? ` {${note}}` : ''}`;
  }).join(' ');
  return `${head}\n\n${body} ${g.result || '*'}\n`;
}
async function copyPgn(e) {
  const b = e.currentTarget, text = annotated();
  try { await navigator.clipboard.writeText(text); b.textContent = t.copied; setTimeout(() => { b.textContent = t.copy; }, 1800); }
  catch { if (!$('fallback')) { b.parentNode.insertAdjacentHTML('beforeend', `<p>${t.copyFail}</p><textarea id="fallback" readonly></textarea>`); $('fallback').value = text; } $('fallback').select(); }
}
// The viewer lets pages save .txt but not .pgn; chess programs read both.
async function savePgn() {
  const f = s => (s || '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40);
  try { await downloads.save({ filename: `${f(player(1)) || 'white'}-${f(player(-1)) || 'black'}.txt`, data: annotated() }); } catch { /* declined */ }
}

/* ---------- board view ---------- */
function movesList() {
  const { game: g, rev } = S;
  let h = '<div class="rows" style="display:contents">';
  g.moves.forEach((m, i) => {
    const p = g.positions[i], r = rev.moves[i], mark = KEY.includes(r.cls) || r.cls === 'inaccuracy' ? badge(r.cls, t.classes[r.cls]) : '';
    if (p.turn > 0 || !i) h += `<span>${p.full}.</span>`;
    h += `<button type="button" id="m-${i + 1}" class="${p.turn > 0 ? '' : 'bm'}" data-ply="${i + 1}">${mark}${esc(say(m.san))}${m.spent !== null ? `<em>${span(m.spent)}</em>` : ''}</button>`;
  });
  $('moves').innerHTML = h + '</div>';
  if (wide()) $('moves').firstChild.style.display = '';
  trace?.stop();
  trace = graph($('trace').firstElementChild || $('trace').appendChild(document.createElement('div')), { white: rev.white, moves: rev.moves, ply: S.ply, tip: tipText, onPick: jump, scrub: true });
}

function who(host, side, pos, ply) {
  const left = [0, 0, 0, 0, 0, 0], count = (p, d) => { for (const v of p.b) if (v * side < 0 && Math.abs(v) < 6) left[Math.abs(v)] += d; };
  count(S.game.positions[0], 1); count(pos, -1);
  const caps = [5, 4, 3, 2, 1].flatMap(k => Array(Math.max(0, left[k])).fill(k)), up = Math.round((pos.material(side) - pos.material(-side)) / 100);
  let time = null; for (let i = ply - 1; i >= 0; i--) if (S.game.positions[i].turn === side) { time = S.game.moves[i].clock; break; }
  if (time === null && S.game.tc?.base && S.game.clocks && ply < 2) time = S.game.tc.base;
  host.innerHTML = `${piece(6, side)}<b>${esc(player(side))}</b><small>${elo(side) || ''}</small><span class="cap">${caps.map(k => piece(k, -side)).join('')}${up > 0 ? `&nbsp;+${up}` : ''}</span>${time !== null ? `<time>${clock(time)}</time>` : ''}`;
}

const OFF = [...BAD, 'inaccuracy'];
// The best move in the position on the board, if the engine knows it already
function bestNow() {
  const { rev, ply, line } = S;
  if (!line) return rev.moves[ply]?.best ? S.game.positions[ply].fromUci(rev.moves[ply].best.uci) : null;
  if (line.kind !== 'free') return line.moves[line.k] || null;
  const u = line.evals[line.k]?.lines?.[0]?.pv[0]; return u ? line.positions[line.k].fromUci(u) : null;
}
// What should have been played, when the coach says so
const missedMove = (r, e) => r.best && r.best.uci !== S.game.moves[r.ply].uci && (OFF.includes(r.cls) || e.notes.some(x => x.k === 'better')) ? S.game.positions[r.ply].fromUci(r.best.uci) : null;
// Says what the arrows mean
function arrowKey(r, e) {
  if (!prefs.best || S.task) return '';
  const pos = current(), m = bestNow(), out = [];
  if (m) out.push(`<span><i></i>${t.bestNow(esc(say(pos.san(m))))}</span>`);
  if (r && missedMove(r, e)) out.push(`<span><i class="open"></i>${t.betterWas(esc(say(r.best.san)))}</span>`);
  return out.length ? `<div class="keys">${out.join('')}</div>` : '';
}

const current = () => S.task ? S.game.positions[S.task.list[S.task.i] - 1] : S.line ? S.line.positions[S.line.k] : S.game.positions[S.ply];

function play(o = {}) {
  if (!S.game) return;
  const { game: g, rev, ply, line, task } = S, pos = current();
  const r = !line && !task && ply ? rev.moves[ply - 1] : null, e = r && explain(g, rev, ply - 1);
  let marks = [], move = null, cls = null, white, score;
  if (task) { move = task.tried ? pos.fromUci(task.tried) : null; white = rev.white[task.list[task.i] - 1]; score = rev.score[task.list[task.i] - 1]; }
  else if (line) {
    move = line.k ? line.moves[line.k - 1] : null; cls = line.kind === 'best' ? 'best' : 'great';
    ({ white, score } = line.kind === 'free' ? (line.evals[line.k] || { white: line.white, score: null }) : line);
  } else if (r) {
    move = g.moves[ply - 1]; cls = r.cls; white = rev.white[ply]; score = rev.score[ply];
    if (prefs.arrows) for (const x of e.notes) for (const m of x.marks || []) if (!m.good) marks.push({ ...m, color: OFF.includes(cls) ? 'blunder' : 'great' });
  } else { white = rev.white[0]; score = rev.score[0]; }
  // the engine's move for this position, and after a bad move what should have been played instead
  if (prefs.best && !task) {
    const now = bestNow();
    if (now) marks = [...marks.filter(m => m.from !== now.from || m.to !== now.to), { from: now.from, to: now.to, color: 'best' }];
    const m = r && missedMove(r, e); if (m) marks.unshift({ from: m.from, to: m.to, color: 'best', open: true });
  }
  let shown = pos;
  if (task?.tried && move) { shown = pos.play(move); cls = { right: 'best', fine: 'excellent', wrong: 'mistake' }[task.state] || 'great'; }
  if (task?.state === 'shown') { const m = pos.fromUci(rev.moves[task.list[task.i] - 1].best.uci); move = m; shown = pos.play(m); cls = 'best'; }
  const opts = { flip: S.flip, move, cls, marks, showBadge: prefs.badges && (!line || (line.kind === 'best' && line.k === 1)) && (!task || ['right', 'fine', 'wrong', 'shown'].includes(task.state)), movable: !(task && ['check', 'shown', 'right', 'fine'].includes(task.state)), animate: o.animate };
  board.set(shown, opts); board.last = opts;
  board.coords(prefs.coords, ...inks);
  who($('whoTop'), S.flip ? 1 : -1, shown, ply); who($('whoBottom'), S.flip ? -1 : 1, shown, ply);
  $('bar').className = 'bar' + (S.flip ? ' flip' : '');
  if (white !== undefined && white !== null) $('bar').style.setProperty('--v', (Math.max(0.02, Math.min(0.98, white)) * 100).toFixed(1) + '%');
  coach(r, e, white, score);
  document.querySelectorAll('#moves [aria-current]').forEach(x => x.removeAttribute('aria-current'));
  const cur = $('m-' + ply), box = $('moves');
  if (cur) {
    cur.setAttribute('aria-current', 'true');
    if (wide()) { const y = cur.offsetTop; if (y < box.scrollTop + 40 || y > box.scrollTop + box.clientHeight - 80) box.scrollTop = y - box.clientHeight / 2; }
    else box.scrollLeft = cur.offsetLeft - box.offsetLeft - box.clientWidth / 2 + cur.offsetWidth / 2;
  } else { box.scrollLeft = 0; box.scrollTop = 0; }
  trace?.move(ply);
  const n = g.moves.length, off = !!(line || task);
  $('c-first').disabled = $('c-prev').disabled = !off && ply === 0;
  $('c-next').disabled = $('c-last').disabled = $('c-play').disabled = !off && ply === n;
  $('c-key').disabled = !off && !keyPlies(S.focus).some(x => x > ply);
  if (line && line.kind === 'free') think();
}

function pvText(line, from = 0) {
  return `<div class="pv">${line.moves.map((m, i) => { const p = line.positions[i], n = p.turn > 0 || i === from ? p.full + (p.turn > 0 ? '. ' : '… ') : ''; return `<button type="button" data-k="${i + 1}" class="${line.k === i + 1 ? 'on' : ''}">${n}${esc(say(p.san(m)))}</button>`; }).join('')}</div>`;
}
const button = (id, text, on) => `<button type="button" id="${id}" class="${on ? 'on' : ''}">${text}</button>`;

function coach(r, e, white, score) {
  const host = $('coach'), { game: g, rev, ply, line, task } = S;
  if (task) return coachTask(host);
  if (line) {
    if (line.kind === 'free') {
      const x = line.evals[line.k];
      host.innerHTML = `<div class="h">${icon('plus')}<b>${t.exploring}</b>${x?.score ? chip(x.score, x.white) : ''}</div>${pvText(line)}<div id="keys">${arrowKey()}</div><div class="eng" id="eng">${engineLines()}</div><div class="do">${button('l-undo', t.undo)}${button('l-back', t.cancel)}</div>`;
    } else {
      host.innerHTML = `<div class="h" style="${band(line.kind === 'best' ? 'best' : rev.moves[ply - 1].cls)}">${badge(line.kind === 'best' ? 'best' : rev.moves[ply - 1].cls)}<b>${line.kind === 'best' ? t.showBest : t.showReply}: ${esc(say(line.positions[0].san(line.moves[0])))}</b>${chip(line.score, line.white)}</div>${pvText(line)}<div class="do">${button('l-back', t.cancel)}</div>`;
    }
    return;
  }
  if (!r) {
    const o = rev.opening;
    host.innerHTML = `<div class="h"><b>${esc(player(1))} – ${esc(player(-1))}</b>${chip(score, white)}</div><p>${o ? `<span class="open-name">${esc(o[prefs.lang])}.</span> ` : ''}${t.startHint}</p>${arrowKey()}`;
    return;
  }
  const words = e.notes.map(x => noteText(prefs.lang, x)).join(' '), bad = BAD.includes(r.cls) || r.cls === 'inaccuracy', other = r.best && r.best.uci !== g.moves[ply - 1].uci && r.cls !== 'book';
  const name = r.cls === 'book' && r.name ? esc(r.name[prefs.lang]) + '.' : '';
  host.innerHTML = `<div class="h" style="${band(r.cls)}">${badge(r.cls, t.classes[r.cls])}<b>${esc(headText(prefs.lang, r.cls, g.moves[ply - 1].san))}</b>${chip(score, white)}</div><p>${name || esc(words)}</p>${arrowKey(r, e)}
    <div class="do">${other ? button('l-best', t.showBest) : ''}${(bad || r.cls === 'brilliant' || r.cls === 'tricky') && r.reply.length ? button('l-reply', t.showReply) : ''}${bad && r.best ? button('l-retry', t.retry) : ''}</div>`;
}

function engineLines() {
  const L = S.line, x = L.evals[L.k], p = L.positions[L.k];
  const end = p.ending();
  if (end) return `<div><span>${esc(end === 'mate' ? t.result.mate(sideName(-p.turn)) : { stalemate: t.result.stalemate, material: t.result.material, fifty: t.result.fifty }[end])}</span></div>`;
  if (!x?.lines) return `<div><span>${t.thinking} …</span></div>`;
  return x.lines.map(l => { let q = p; const w = []; for (const u of l.pv.slice(0, 7)) { const m = q.fromUci(u); if (!m) break; w.push((q.turn > 0 || !w.length ? q.full + (q.turn > 0 ? '. ' : '… ') : '') + say(q.san(m))); q = q.play(m); } return `<div><b>${evalText(prefs.lang, scoreOf(l, p.turn))}</b><span>${esc(w.join(' '))}</span></div>`; }).join('');
}

/* ---------- moving through the game ---------- */
function go(i, o) { S.line = S.task = null; stopThinking(); S.ply = Math.max(0, Math.min(S.game.moves.length, i)); play(o); }
function pausePlay() { clearInterval(S.timer); if (S.timer) { S.timer = 0; const b = $('c-play'); if (b) { b.innerHTML = icon('play'); b.setAttribute('aria-label', t.play); } } }
// Lets the finger feel the move that was just shown
function touch() {
  const { line: L, ply } = S, m = L ? L.moves[L.k - 1] : S.game.moves[ply - 1];
  if (m) feel(L ? L.positions[L.k] : S.game.positions[ply], m); else buzz();
}
function step(d) {
  if (S.line) { const k = S.line.k + d; if (k < 0 || k > S.line.moves.length) { if (k < 0) go(S.ply); return; } S.line.k = k; play(); return touch(); }
  if (S.task) return go(S.ply);
  const was = S.ply; go(S.ply + d); if (S.ply !== was) touch();
}
const control = {
  flip() { S.flip = !S.flip; play({ animate: false }); },
  first() { if (S.line) { S.line.k = 0; play(); } else go(0); },
  last() { if (S.line) { S.line.k = S.line.moves.length; play(); } else go(S.game.moves.length); },
  prev() { step(-1); }, next() { step(1); },
  play() {
    if (S.timer) return pausePlay();
    if (S.line || S.task) go(S.ply);
    if (S.ply >= S.game.moves.length) go(0);
    S.timer = setInterval(() => { if (S.ply >= S.game.moves.length) return pausePlay(); S.ply++; play(); touch(); }, 1300);
    $('c-play').innerHTML = icon('pause'); $('c-play').setAttribute('aria-label', t.pause);
  },
  key() { const from = S.line || S.task ? S.ply - 1 : S.ply, k = keyPlies(S.focus).find(x => x > from); if (k) { go(k); touch(); } },
};

/* ---------- side lines ---------- */
function openLine(kind) {
  const r = S.rev.moves[S.ply - 1], base = kind === 'best' ? S.game.positions[S.ply - 1] : S.game.positions[S.ply], ucis = kind === 'best' ? r.line : r.reply;
  const positions = [base], moves = [];
  for (const u of ucis.slice(0, 8)) { const p = positions.at(-1), m = p.fromUci(u); if (!m) break; moves.push(m); positions.push(p.play(m)); }
  if (!moves.length) return;
  const score = kind === 'best' ? r.prevScore : r.score;
  S.line = { kind, positions, moves, k: 1, score, white: points(score) };
  play();
}
function explore(uci) {
  const pos = current(), m = pos.fromUci(uci); if (!m) return;
  pausePlay();
  if (!S.line && S.game.moves[S.ply]?.uci === uci) return go(S.ply + 1);
  let L = S.line;
  if (!L) L = { kind: 'free', positions: [pos], moves: [], k: 0, evals: [{ white: S.rev.white[S.ply], score: S.rev.score[S.ply] }], white: S.rev.white[S.ply] };
  else if (L.kind !== 'free') L = { ...L, kind: 'free', evals: L.positions.map(() => ({ white: L.white, score: L.score })) };
  L.positions = [...L.positions.slice(0, L.k + 1), pos.play(m)]; L.moves = [...L.moves.slice(0, L.k), m]; L.evals = L.evals.slice(0, L.k + 1); L.k++;
  S.line = L; play();
}
async function engineLive() { if (live) return live; liveWait ||= startEngine().then(e => (live = e)).catch(e => { liveWait = null; throw e; }); return liveWait; }
function stopThinking() { liveRun++; live?.stop(); }
async function think() {
  const L = S.line, k = L.k, p = L.positions[k], run = ++liveRun;
  if (L.evals[k]?.done) return;
  if (p.ending()) { const s = finalScore(p); L.evals[k] = { score: s, white: points(s), done: true }; const c = $('coach').querySelector('.h'); if (c && !c.querySelector('.chip')) c.insertAdjacentHTML('beforeend', chip(s, points(s))); $('bar').style.setProperty('--v', (points(s) * 100) + '%'); return; }
  try {
    const e = await engineLive(); if (run !== liveRun) return;
    let last = 0;
    const put = (r, done) => {
      if (run !== liveRun || S.line !== L || !r.lines.length) return;
      const score = scoreOf(r.lines[0], p.turn), white = points(score);
      L.evals[k] = { score, white, lines: r.lines.slice(0, 3), depth: r.depth, done };
      if (L.k !== k || (!done && performance.now() - last < 160)) return; last = performance.now();
      const h = $('coach').querySelector('.h'), c = h?.querySelector('.chip'); if (c) c.outerHTML = chip(score, white); else h?.insertAdjacentHTML('beforeend', chip(score, white));
      if ($('eng')) $('eng').innerHTML = engineLines();
      const m = prefs.best && bestNow();
      if (m) { board.mark([{ from: m.from, to: m.to, color: 'best' }]); if ($('keys')) $('keys').innerHTML = arrowKey(); }
      $('bar').style.setProperty('--v', (Math.max(0.02, Math.min(0.98, white)) * 100).toFixed(1) + '%');
    };
    const r = await e.go(p.fen(), { nodes: 1500000, movetime: 5000, multipv: 3, onInfo: x => put(x, false) });
    put(r, true);
  } catch { if ($('eng')) $('eng').textContent = t.err.engine; }
}

/* ---------- practice ---------- */
function startTasks(list, i) { if (!list.length) return; pausePlay(); stopThinking(); S.line = null; S.task = { list, i, state: 'ask', tried: null, solved: new Set(), failed: new Set() }; S.ply = list[i]; aim(); play({ animate: false }); }
function aim() { S.flip = S.game.positions[S.task.list[S.task.i] - 1].turn < 0; }
function coachTask(host) {
  const k = S.task, ply = k.list[k.i], pos = S.game.positions[ply - 1], r = S.rev.moves[ply - 1], many = k.list.length > 1, tried = k.tried && pos.san(pos.fromUci(k.tried));
  const head = { ask: t.task(sideName(pos.turn)), check: `${t.checking} …`, right: tried && t.right(say(tried)), fine: tried && t.fine(say(tried)), wrong: tried && t.wrong(say(tried)), shown: t.solved(say(r.best.san)) }[k.state];
  const why = explain(S.game, S.rev, ply - 1).notes.find(x => x.k === 'better'), played = `${no(ply - 1).trim()} ${say(S.game.moves[ply - 1].san)}`;
  const over = ['right', 'fine', 'shown'].includes(k.state), last = k.i === k.list.length - 1;
  const body = !over ? `${many ? t.taskOf(k.i + 1, k.list.length) + '. ' : ''}${t.went(played)}` : k.state === 'fine' ? bestWas(prefs.lang, r.best.san, why?.idea) : why?.idea ? noteText(prefs.lang, { k: 'own', idea: why.idea }) : '';
  const mood = { right: 'best', fine: 'excellent', wrong: 'mistake', shown: 'best' }[k.state];
  host.innerHTML = `<div class="h" style="${mood ? band(mood) : ''}">${badge(mood || r.cls)}<b>${esc(head)}</b></div><p>${esc(body)}${over && last && many ? ` ${t.done(k.solved.size, k.list.length)}` : ''}</p>
    <div class="do">${over ? (last ? '' : button('k-next', t.nextTask, true)) : k.state === 'check' ? '' : button('k-show', t.solution)}${button('k-quit', t.cancel)}</div>`;
}
async function attempt(uci) {
  const k = S.task, ply = k.list[k.i], pos = S.game.positions[ply - 1], r = S.rev.moves[ply - 1], m = pos.fromUci(uci); if (!m) return;
  k.tried = uci;
  const next = pos.play(m), finish = state => { if (S.task !== k || k.tried !== uci) return; k.state = state; if (state === 'wrong') k.failed.add(ply); else if (!k.failed.has(ply)) k.solved.add(ply); play(); if (state === 'wrong') setTimeout(() => { if (S.task === k && k.state === 'wrong') { k.tried = null; board.set(pos, { flip: S.flip, movable: true }); board.last = { flip: S.flip, movable: true }; } }, 1100); };
  if (uci === r.best.uci || next.ending() === 'mate') return finish('right');
  if (uci === S.game.moves[ply - 1].uci) return finish('wrong');
  k.state = 'check'; play();
  try {
    const run = ++liveRun, e = await engineLive(); if (run !== liveRun) return;
    const x = next.ending() ? null : (await e.go(next.fen(), { nodes: 150000, multipv: 1 })).lines[0], has = x ? scoreOf(x, next.turn) : finalScore(next);
    const { loss } = price({ had: S.rev.score[ply - 1], has, side: pos.turn, elo: S.rev.elo[pos.turn], few: pos.material(pos.turn) < 1000, material: () => x ? given(pos, next, r.line, x.pv) : 0 });
    finish(loss < 0.035 && loss < r.loss * 0.5 ? 'fine' : 'wrong');
  } catch { finish('wrong'); }
}

/* ---------- wiring ---------- */
board = new Board($('board'), uci => { if (S.task) attempt(uci); else explore(uci); });
pz = trainer({ $, esc, store, prefs, band, t: () => t, inks: () => inks, engine: engineLive, toTop });
bt = arena({ $, esc, store, prefs, band, seg, keep, t: () => t, inks: () => inks, book: openings, toTop, analyze(text, side) { const g = readPgn(text)[0]; if (g) begin(g, text, { focus: side }); } });
mine = library({ $, esc, store, prefs, open: openText, openings, pack, unpack, badge, busy: () => document.body.dataset.view === 'busy' });
tip = installer({ $, store, prefs });
$('form').onsubmit = e => { e.preventDefault(); $('pgn').blur(); take($('pgn').value); };
$('pick').onclick = () => $('file').click();
// the button that empties the field shows only while there is something in it
const field = v => { if (v !== undefined) $('pgn').value = v; $('wipe').hidden = !$('pgn').value; };
$('wipe').onclick = () => { field(''); store.set('draft', ''); message(''); $('choose').hidden = true; $('pgn').focus(); buzz(); };
const readFile = async f => { if (!f) return; const x = await f.text(); if (split(x).length < 2) { field(x.slice(0, 200000)); store.set('draft', $('pgn').value.slice(0, 20000)); } take(x); };
$('file').onchange = e => { readFile(e.target.files[0]); e.target.value = ''; };
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); tab('report'); readFile(e.dataTransfer.files[0]); });
$('pgn').oninput = () => { field(); store.set('draft', $('pgn').value.slice(0, 20000)); message(''); };
// A whole game in the clipboard starts straight away.
$('pgn').onpaste = () => setTimeout(() => { if (split($('pgn').value).length > 1) return take($('pgn').value); let g = []; try { g = readPgn($('pgn').value); } catch { /* the button will explain */ } if (g.length && g.every(x => !x.bad) && (g.length > 1 || g[0].moves.length >= 10)) take($('pgn').value); }, 30);
$('stop').onclick = () => { halt(); if (S.game && !S.example) { document.body.dataset.view = 'game'; $('busy').hidden = true; $('game').hidden = $('tab-board').disabled = false; } else home(); };
document.addEventListener('click', e => { if (e.target.closest('.again')) another(); });
const another = () => { S.example = null; S.game = S.rev = null; field(''); store.set('draft', ''); home(); message(''); scrollTo(0, 0); };
$('tab-report').onclick = () => tab('report', true); $('tab-board').onclick = () => tab('board', true); $('tab-puzzles').onclick = () => tab('puzzles', true); $('tab-bots').onclick = () => tab('bots', true); $('tab-settings').onclick = () => tab('settings', true);
$('ctrl').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.id.slice(2); if (k !== 'play' && k !== 'flip') pausePlay(); control[k](); };
$('moves').onclick = e => { const b = e.target.closest('button'); if (b) { pausePlay(); go(+b.dataset.ply); touch(); } };
$('report').addEventListener('click', e => {
  const p = e.target.closest('[data-ply]'); if (p) return jump(+p.dataset.ply);
  const c = e.target.closest('[data-c]'); if (c) { S.open = S.open === c.dataset.c ? null : c.dataset.c; $('types').innerHTML = CLASSES.map(x => typeRow(x, S.rev.players[1], S.rev.players[-1])).join(''); $('types').querySelector(`[data-c=${c.dataset.c}]`).focus(); }
});
$('coach').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; pausePlay();
  if (b.dataset.k) { S.line.k = +b.dataset.k; play(); return touch(); }
  const k = S.task;
  switch (b.id) {
    case 'l-best': return openLine('best');
    case 'l-reply': return openLine('reply');
    case 'l-retry': return startTasks([S.ply], 0);
    case 'l-back': return go(S.ply);
    case 'l-undo': { const L = S.line; if (L.k <= 1) return go(S.ply); L.k--; L.moves.length = L.k; L.positions.length = L.k + 1; return play(); }
    case 'k-show': stopThinking(); k.state = 'shown'; k.tried = null; k.failed.add(k.list[k.i]); return play();
    case 'k-next': k.i++; k.state = 'ask'; k.tried = null; S.ply = k.list[k.i]; aim(); return play({ animate: false });
    case 'k-quit': return go(S.ply);
  }
};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return;
  if (aside()) { if (document.body.dataset.tab === 'puzzles') pz.key(e); return; }
  if (!S.game) return;
  const k = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'first', ArrowDown: 'last', f: 'flip' }[e.key];
  if (!k || document.body.dataset.view === 'busy' || (document.body.dataset.tab !== 'board' && !wide())) return;
  e.preventDefault(); if (k !== 'flip') pausePlay(); control[k]();
});
let wasWide = wide();
addEventListener('resize', () => { if (wide() !== wasWide) { wasWide = wide(); if (S.game) { movesList(); play({ animate: false }); } } });

/* ---------- start ---------- */
async function start(data) {
  look(); pz.restore(data?.pz);
  field(data?.draft ?? store.get('draft', ''));
  texts();
  if (['puzzles', 'bots', 'settings'].includes(data?.tab)) tab(data.tab);
  if (data?.pgn && data.ev) {
    const g = readPgn(data.pgn)[0];
    if (g) { try { await openings(); show(g, unpack(data.ev), data.pgn, false, data); return; } catch { /* fall through to the example */ } }
  }
  home(); openings().then(fillIn, () => {});
}
start({});
