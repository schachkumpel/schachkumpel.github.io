// A player's games, straight from Chess.com's public interface (api.chess.com/pub), and files with several games.
import { W } from './words.js';
import { batch, digest, idOf, loadEvals } from './batch.js';
import { points, scoreOf, review } from './review.js';
import { readPgn, timeControl } from './pgn.js';
import { miniBoard } from './board.js';
import { decimal } from './i18n.js';
import { totals, summaryHtml, trend, pill } from './summary.js';

// Splits a file into its games without playing the moves: [{ tags, text }]
export function split(text) {
  const out = []; let g = null, head = false;
  for (const l of text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').split('\n')) {
    const m = /^\s*\[([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/.exec(l);
    if (m) {
      if (!head) { g = { tags: {}, lines: [] }; out.push(g); head = true; }
      g.tags[m[1]] = m[2].replace(/\\(["\\])/g, '$1');
    } else if (l.trim()) head = false;
    g?.lines.push(l);
  }
  return out.map(x => ({ tags: x.tags, text: x.lines.join('\n').trim() }));
}

const low = s => (s || '').trim().toLowerCase();
// Whose games they are: the one name that sits at the board in all of them
export function owner(list) {
  let both = null;
  for (const { tags } of list) { const here = [low(tags.White), low(tags.Black)]; both = both ? both.filter(n => here.includes(n)) : here; }
  if (both?.length !== 1 || !both[0] || both[0] === '?') return null;
  const { White, Black } = list[0].tags; return low(White) === both[0] ? White : Black;
}

/* ---------- Chess.com ---------- */
const API = 'https://api.chess.com/pub/player/', FIRST = 6, STEP = 10, KEPT = 60;
const wait = ms => new Promise(done => setTimeout(done, ms));
async function ask(path) {
  for (let i = 0; ; i++) {
    let r = null; try { r = await fetch(API + path); } catch { /* offline, or an answer without permission for other sites */ }
    if (r?.ok) return r.json();
    if (r?.status === 404 || r?.status === 410) throw new Error('missing');
    if (i === 2) throw new Error('fail');
    await wait(500 + 1100 * i);
  }
}
// What is kept of a game; variants are left out, the analysis only knows normal chess
const pack = g => g?.rules === 'chess' && g.pgn && g.white?.username && g.black?.username && g.end_time > 0 ? {
  at: g.end_time, tc: String(g.time_control || ''), w: g.white.username, we: +g.white.rating || 0, b: g.black.username, be: +g.black.rating || 0,
  r: g.white.result === 'win' ? 1 : g.black.result === 'win' ? -1 : 0, pgn: g.pgn } : null;

// open(pgn, side): the person chose a game
// openings, pack, unpack, busy: what the analysis of many games needs from the app. badge(cls): the sign of a move type
export function library({ $, esc, store, prefs, open, openings, pack: squeeze, unpack, busy: occupied, badge }) {
  const form = $('cc'), list = $('mine'), w = () => W[prefs.lang];
  let kept = store.get('mine', null); if (!kept?.name || !Array.isArray(kept.games)) kept = null;
  // months: those not loaded yet, newest last
  let me = kept?.name || '', rows = kept?.games || [], months = [], shown = FIRST, busy = false, note = '', edit = !me, run = 0, typed = '';
  // sums: results by game, 0 if a game can't be analyzed. job: the analysis of many games that is running
  const work = batch({ openings, pack: squeeze, busy: occupied });
  let sums = {}, job = null, asked = false; const mineSums = () => { const x = store.get('sums', null); sums = x && low(x.name) === low(me) ? x.list : {}; }, keepSums = () => store.set('sums', { name: me, list: sums });
  mineSums();
  // a name, "@name" or the address of a profile
  const clean = v => (/chess\.com\/(?:\w+\/)*(?:member|archive|player)\/([\w-]+)/i.exec(v)?.[1] || v).trim().replace(/^@/, '');
  const save = () => { for (let n = Math.min(KEPT, rows.length); !store.set('mine', { name: me, games: rows.slice(0, n) }) && n; n >>= 1); };

  // Months are added until there are enough new games to look at
  async function older(name, mine, into, enough, most = 4) {
    let got = 0;
    for (let i = 0; i < most && months.length && got < enough; i++) {
      const m = months.at(-1), add = ((await ask(`${encodeURIComponent(name.toLowerCase())}/games/${m}`)).games || []).map(pack).filter(Boolean);
      if (mine !== run) return null;
      months.pop(); into.push(...add); got += add.length;
    }
    return into.sort((a, b) => b.at - a.at);
  }
  async function load(name, quiet) {
    const mine = ++run; busy = true; note = ''; if (!quiet) draw();
    try {
      const l = ((await ask(`${encodeURIComponent(name.toLowerCase())}/games/archives`)).archives || []).map(u => /\/games\/(\d{4}\/\d\d)$/.exec(u)?.[1]).filter(Boolean).sort();
      if (mine !== run) return;
      months = l;
      const got = await older(name, mine, [], 12); if (!got) return;
      const g = got[0], was = me; me = g ? (low(g.w) === low(name) ? g.w : g.b) : name; rows = got; edit = false; if (!quiet) shown = FIRST;
      prefs.me = me; store.set('prefs', prefs); save(); if (low(was) !== low(me)) { work.stop(); job = null; asked = false; mineSums(); } if (!rows.length) note = w().none;
    } catch (e) { if (mine !== run) return; note = e.message === 'missing' ? w().missing(name) : quiet ? w().stale : w().fail; }
    busy = false; draw(); complete();
  }
  async function more() {
    if (shown < rows.length) { shown += STEP; if (shown < rows.length || !months.length) return draw(); }
    const mine = ++run; busy = true; note = ''; draw();
    try { const got = await older(me, mine, [...rows], STEP); if (!got) return; rows = got; shown += STEP; } catch { if (mine !== run) return; note = w().fail; }
    busy = false; draw(); complete();
  }

  /* ---------- all games ---------- */
  const waiting = n => rows.slice(0, n).filter(g => sums[idOf(g)] === undefined);
  const num = v => v === null || v === undefined ? '–' : v >= 99.95 ? '100' : decimal(prefs.lang, v), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // job: { load, n: games to do, i: done, s: share of the current one, t: start, id, game, side: the current one, k: the position on the board, seen: White's share by position }
  const say = () => job.load ? w().fetch : w().go(Math.min(job.i + 1, job.n), job.n);
  const time = () => { const past = job.i + job.s; return job.load ? '' : past < 0.6 ? w().count : w().left(Math.round((performance.now() - job.t) / past * (job.n - past) / 60000)); };
  // The live view: the current game runs over the board while its graph fills up
  function tell(i) {
    if (!job) return; if (!$('skLive')?.offsetParent) { job.away = true; return; }
    if (job.away) { job.away = false; $('mJob').now = ''; return draw(); }
    const put = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; }; put('skSay', say()); put('skLeft', time());
    const seg = $('skSeg').children, one = seg.length === 1; if (one) seg[0].style.setProperty('--n', ((job.i + job.s) / job.n || 0).toFixed(3)); else for (let k = job.i; k < Math.min(seg.length, job.i + 1); k++) seg[k].style.setProperty('--n', job.s.toFixed(3));
    const g = job.game; if (!g) return;
    if (i !== undefined) $('skFill').children[i]?.style.setProperty('--v', job.seen[i]);
    const last = g.positions.length - 1, k = calm ? last : Math.round(job.s * last); if (k === job.k) return;
    job.k = k; $('skBd').innerHTML = miniBoard(g.positions[k], { flip: job.side < 0, move: k ? g.moves[k - 1] : null, cls: 'last' });
  }
  async function analyzeAll(count) {
    const j = job = { load: true, i: 0, s: 0, n: 0, t: 0 }; asked = false; note = ''; draw();
    try {
      if (rows.length < count && months.length) { const mine = ++run, got = await older(me, mine, [...rows], count - rows.length, Infinity); if (job !== j) return; if (!got) { job = null; return draw(); } rows = got; }
    } catch { if (job !== j) return; note = w().fail; if (!waiting(count).length) { job = null; return draw(); } }
    const todo = waiting(count).map(g => ({ id: idOf(g), pgn: g.pgn, side: side(g), r: g.r * side(g), at: g.at })), at = new Map(todo.map(g => [g.id, g.at]));
    if (!todo.length) { job = null; return draw(); }
    Object.assign(j, { load: false, n: todo.length, t: performance.now() }); draw();
    try {
      await work.start(todo, {
        next(id, game, side) { if (job === j) { Object.assign(j, { id, game, side, k: -1, s: 0, seen: [] }); draw(); tell(); } },
        step(s, i, x) { if (job !== j) return; j.s = s; j.seen[i] = x.lines[0] ? (points(scoreOf(x.lines[0], j.game.positions[i].turn)) * 100).toFixed(1) + '%' : '50%'; tell(i); },
        each(id, sum) { if (job !== j) return; if (sum) sum.at = at.get(id); sums[id] = sum; keepSums(); j.i++; j.s = 0; j.id = j.game = null; draw(); },
      });
    } catch (e) { console.error(e); if (job === j) note = w().broke; }
    if (job === j) { job = null; draw(); }
  }
  // Results of an earlier version lack the opponents' side. The engine's lines are still there, so nothing has to be analyzed again.
  async function complete() {
    const mine = sums, old = rows.filter(g => mine[idOf(g)] && mine[idOf(g)].v !== 2); if (!old.length) return;
    let any = false, book; try { book = await openings(); } catch { return; }
    for (const g of old) {
      const id = idOf(g), ev = await loadEvals(id); if (sums !== mine) return; if (!ev) continue;
      try { const game = readPgn(g.pgn)[0]; mine[id] = { ...digest(game, review(game, unpack(ev), book), side(g), g.r * side(g)), at: g.at }; any = true; } catch { /* stays as it is */ }
      await wait(0);
    }
    if (any && sums === mine) { keepSums(); draw(); }
  }
  function live() {
    const x = w(), g = job.game, few = job.n && job.n <= 50, tags = g?.tags || {};
    return `<div class="sk-live" id="skLive"><div class="mini" id="skBd"></div><div class="sk-tx"><b id="skSay" role="status">${say()}</b><span>${g ? `${esc(tags.White)} – ${esc(tags.Black)}` : '&nbsp;'}</span><div class="sk-fill" id="skFill">${g ? g.positions.map((p, i) => `<i${job.seen[i] ? ` style="--v:${job.seen[i]}"` : ''}></i>`).join('') : ''}</div><span id="skLeft">${time()}</span></div>
      <div class="sk-seg" id="skSeg">${few ? Array.from({ length: job.n }, (_, i) => `<i style="--n:${i < job.i ? 1 : 0}"></i>`).join('') : `<i style="--n:${job.n ? (job.i / job.n).toFixed(3) : 0}"></i>`}</div>
      <p>${x.hold}</p><button type="button" data-do="halt">${x.stop}</button></div>`;
  }
  function jobBox() {
    const x = w();
    if (job) return live();
    if (!rows.length || (!months.length && !waiting(Infinity).length)) return '';
    if (!asked) return `<button type="button" class="quiet wide" data-do="ask" ${busy ? 'disabled' : ''}>${Object.values(sums).some(Boolean) ? x.allMore : x.all}</button>`;
    const sizes = [10, 25, 50, 100].filter(n => (months.length || n < rows.length) && (n > rows.length || waiting(n).length));
    return `<div class="job"><p>${x.many}</p><div class="pickn">${sizes.map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}<button type="button" data-n="0">${x.every}${months.length ? '' : ` (${rows.length})`}</button></div></div>`;
  }
  let by = 'a', open3 = false, line = null, picked = null;
  const analyzed = () => Object.entries(sums).filter(([, s]) => s).sort((a, b) => a[1].at - b[1].at);
  function overview() {
    const l = analyzed(); if (!l.length || !words.classes) return '';
    return summaryHtml(totals(l.map(([, s]) => s)), { who: me, x: w(), t: words, num, badge, esc, lang: prefs.lang, open: open3, by });
  }
  const LAST = 100;
  function chart() {
    line?.stop(); line = null; const host = $('skChart'); if (!host) return;
    const x = w(), day = new Intl.DateTimeFormat(prefs.lang, { day: 'numeric', month: 'short' }), all = analyzed().filter(([, s]) => s[by] !== null && s[by] !== undefined), l = all.slice(-LAST), show = v => by === 'a' ? num(v) : String(Math.round(v / 10) * 10);
    if (!l.length) { host.textContent = '–'; return; }
    line = trend(host, { kind: by, name: `${x.trend}: ${by === 'a' ? x.colAcc : x.colRate}`, show, avg: l.reduce((a, [, s]) => a + s[by], 0) / l.length, onPick: openId, hint: x.hint3, sel: picked, onSel: id => { picked = id; },
      pts: l.map(([id, s]) => { const [at, a, b] = id.split('|'); return { v: s[by], r: s.r, id, tip: `${day.format(new Date(at * 1000))}, ${low(a) === low(me) ? b : a}: ${show(s[by])} ›` }; }) });
    const text = [all.length > LAST ? x.newest(LAST) : '', line.span ? x.smooth(line.span) : ''].filter(Boolean).join(' '); $('skNote').textContent = text; $('skNote').hidden = !text;
  }
  // A game from the chart may be older than the list: then its month is asked for
  async function openId(id) {
    let g = rows.find(r => idOf(r) === id);
    if (!g) try { const d = new Date(+id.split('|')[0] * 1000); g = ((await ask(`${encodeURIComponent(me.toLowerCase())}/games/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`)).games || []).map(pack).find(r => r && idOf(r) === id); } catch { /* told below */ }
    if (!g) { note = w().gone; return draw(); }
    const ev = sums[id] ? await loadEvals(id) : null; open(g.pgn, side(g), id, ev);
  }

  function kind(g) {
    const c = timeControl(g.tc), k = w().kinds; if (!c) return '';
    if (c.days) return k.daily;
    const s = c.base + 40 * c.inc, n = c.base < 60 ? `${c.base} s` : String(+(c.base / 60).toFixed(1)).replace('.', prefs.lang === 'de' ? ',' : '.');
    return `${k[s < 180 ? 'bullet' : s < 600 ? 'blitz' : 'rapid']} ${c.inc ? `${n}+${c.inc}` : c.base < 60 ? n : `${n} min`}`;
  }
  const side = g => low(g.w) === low(me) ? 1 : -1;
  function draw(t) {
    if (t) words = t;
    const x = w(), day = new Intl.DateTimeFormat(prefs.lang, { day: 'numeric', month: 'short' });
    form.hidden = !edit;
    if (edit) {
      if ($('ccName')) typed = $('ccName').value;
      form.innerHTML = `<h2>${x.title}</h2><form class="in"><input id="ccName" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="90" placeholder="${x.name}" aria-label="${x.name}"><button class="main" ${busy ? 'disabled' : ''}>${x.get}</button></form><p id="ccSay" role="status" class="${note ? 'bad' : ''}">${busy ? x.busy : esc(note) || x.hint}</p>`;
      $('ccName').value = typed;
      form.querySelector('form').onsubmit = e => {
        e.preventDefault(); const n = clean($('ccName').value); typed = $('ccName').value;
        if (!/^[\w-]{2,40}$/.test(n)) { note = x.who; draw(); $('ccName').focus(); return; }
        $('ccName').blur(); load(n);
      };
    } else form.innerHTML = '';
    list.hidden = edit; if (edit) { list.innerHTML = ''; line?.stop(); line = null; return; }
    if (!$('mRows')) list.innerHTML = '<div id="mHead"></div><div id="mJob"></div><div id="mAll"></div><div id="mRows"></div>';
    // only what has changed is drawn again, so that nothing jumps under a finger while games are being analyzed
    const put = (id, h) => { const e = $(id); if (e.now === h) return false; e.now = h; e.innerHTML = h; return true; };
    const left = shown < rows.length || months.length, part = rows.slice(0, shown), some = part.some(g => sums[idOf(g)]);
    put('mHead', `<div class="hd"><h2>${esc(x.of(me))}</h2><button type="button" class="link" data-do="edit">${x.change}</button></div>${note ? `<p>${esc(note)}</p>` : ''}`);
    if (put('mJob', jobBox()) && job) { job.k = -1; tell(); }
    if (put('mAll', overview())) chart();
    put('mRows', `${some ? `<div class="sk-cols" aria-hidden="true"><span>${x.colAcc}</span><span>${x.colRate}</span></div>` : ''}<div class="list">${part.map((g, i) => {
      const s = side(g), r = g.r * s, [foe, elo] = s > 0 ? [g.b, g.be] : [g.w, g.we], sum = sums[idOf(g)];
      return `<div><button type="button" data-i="${i}" class="sk-row"><i class="wdl ${'ldw'[r + 1]}" role="img" aria-label="${x.ends[1 - r]}">${x.wdl[1 - r]}</i><span class="nm"><b>${esc(foe)}</b>${elo || ''}</span>${sum ? `${pill(sum.a, num, x.colAcc)}<em class="sk-rt"><span class="sk-vh">${x.colRate} </span>${sum.g ?? '–'}</em>` : job?.id === idOf(g) ? '<em class="sk-now" aria-hidden="true"><i></i><i></i><i></i></em>' : ''}<small>${[s > 0 ? words.white : words.black, kind(g), day.format(new Date(g.at * 1000))].filter(Boolean).join(', ')}</small></button></div>`;
    }).join('')}</div><div class="foot"><small>${busy ? x.busy : x.late}</small>${left ? `<button type="button" class="link" data-do="more" ${busy ? 'disabled' : ''}>${shown < rows.length ? x.more : x.older}</button>` : ''}</div>`);
  }
  let words = {};
  list.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.do === 'edit') { work.stop(); job = null; asked = false; typed = me; edit = true; note = ''; run++; busy = false; draw(); $('ccName').focus(); $('ccName').select(); return; }
    if (b.dataset.do === 'more') return more();
    if (b.dataset.do === 'ask') { asked = true; return draw(); }
    if (b.dataset.do === 'halt') { work.stop(); job = null; return draw(); }
    if (b.dataset.n) return analyzeAll(+b.dataset.n || Infinity);
    if (b.dataset.by) { by = b.dataset.by; list.querySelectorAll('[data-by]').forEach(q => q.setAttribute('aria-pressed', q === b)); $('mAll').now = overview(); return chart(); }
    if (b.dataset.i !== undefined) openId(idOf(rows[+b.dataset.i]));
  };
  list.addEventListener('toggle', e => { if (e.target.matches('.sk-more')) { open3 = e.target.open; $('mAll').now = overview(); } }, true);
  // a game from the list was analyzed on its own, more thoroughly
  const learn = (id, game, rev) => { const g = rows.find(r => idOf(r) === id); if (!g) return; sums[id] = { ...digest(game, rev, side(g), g.r * side(g)), at: g.at }; keepSums(); draw(); };
  if (me) load(me, true);
  return { learn, any: () => rows.length > 0, texts: draw };
}
