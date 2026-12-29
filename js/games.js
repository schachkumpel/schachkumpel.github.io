// A player's games, straight from Chess.com's public interface (api.chess.com/pub), and files with several games.
import { timeControl } from './pgn.js';
import { W } from './words.js';
import { batch, digest, idOf, loadEvals } from './batch.js';
import { CLASSES } from './review.js';
import { decimal } from './i18n.js';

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
// openings, pack, busy: what the analysis of many games needs from the app. badge(cls): the sign of a move type
export function library({ $, esc, store, prefs, open, openings, pack: squeeze, busy: occupied, badge }) {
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
      const m = months.at(-1), more = ((await ask(`${encodeURIComponent(name.toLowerCase())}/games/${m}`)).games || []).map(pack).filter(Boolean);
      if (mine !== run) return null;
      months.pop(); into.push(...more); got += more.length;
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
    busy = false; draw();
  }
  async function more() {
    if (shown < rows.length) { shown += STEP; if (shown < rows.length || !months.length) return draw(); }
    const mine = ++run; busy = true; note = ''; draw();
    try { const got = await older(me, mine, [...rows], STEP); if (!got) return; rows = got; shown += STEP; } catch { if (mine !== run) return; note = w().fail; }
    busy = false; draw();
  }

  /* ---------- all games ---------- */
  const waiting = n => rows.slice(0, n).filter(g => sums[idOf(g)] === undefined);
  const say = () => { if (!job) return ''; const x = w(); if (job.load) return x.fetch; const past = job.i + job.s, m = past > 0.6 ? (performance.now() - job.t) / past * (job.n - past) / 60000 : null; return x.go(Math.min(job.i + 1, job.n), job.n, m === null ? '' : x.left(Math.round(m))); };
  const tell = () => { const p = $('jobSay'); if (!p) return; p.textContent = say(); $('jobBar').style.width = `${(job && !job.load ? (job.i + job.s) / job.n * 100 : 0).toFixed(1)}%`; };
  async function analyzeAll(count) {
    const j = job = { load: true, i: 0, s: 0, n: 0, t: 0 }; asked = false; note = ''; draw();
    try {
      if (rows.length < count && months.length) { const mine = ++run, got = await older(me, mine, [...rows], count - rows.length, Infinity); if (job !== j) return; if (!got) { job = null; return draw(); } rows = got; }
    } catch { if (job !== j) return; note = w().fail; if (!waiting(count).length) { job = null; return draw(); } }
    const list = waiting(count).map(g => ({ id: idOf(g), pgn: g.pgn, side: side(g), r: g.r * side(g), at: g.at })), at = new Map(list.map(g => [g.id, g.at]));
    if (!list.length) { job = null; return draw(); }
    Object.assign(j, { load: false, n: list.length, t: performance.now() }); draw();
    try { await work.start(list, { each(id, sum) { if (job !== j) return; if (sum) sum.at = at.get(id); sums[id] = sum; keepSums(); j.i++; j.s = 0; draw(); }, step(i, s) { if (job === j) { j.s = s; tell(); } } }); } catch (e) { console.error(e); if (job === j) note = w().broke; }
    if (job === j) { job = null; draw(); }
  }
  const mean = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null, num = v => v === null ? '–' : decimal(prefs.lang, v);
  function overview() {
    const l = Object.values(sums).filter(Boolean); if (!l.length) return '';
    const x = w(), of = f => mean(l.map(f).filter(v => v !== null && v !== undefined)), won = k => l.filter(s => s.r === k).length, rate = of(s => s.g), names = new Map();
    for (const s of l) if (s.n?.[0]) { const o = names.get(s.n[0]) || { name: s.n[prefs.lang === 'de' ? 1 : 0] || s.n[0], n: 0, p: 0, a: [] }; o.n++; o.p += (s.r + 1) / 2; if (s.a !== null) o.a.push(s.a); names.set(s.n[0], o); }
    const top = [...names.values()].sort((a, b) => b.n - a.n).slice(0, 5);
    return `<div class="all"><h3>${x.done(l.length)}</h3><p>${x.tally(won(1), won(0), won(-1))}</p>
      <div class="big3"><div><b>${num(of(s => s.a))}</b>${x.acc}</div><div><b>${num(of(s => s.o))}</b>${x.foe}</div><div><b>${rate === null ? '–' : Math.round(rate / 10) * 10}</b>${x.rate}</div></div>
      <details ${open3 ? 'open' : ''}><summary>${x.per}</summary><div class="per">${CLASSES.map((c, i) => `<div>${badge(c)}<span>${esc(words.classes?.[c] || c)}</span><b>${num(mean(l.map(s => s.c[i])))}</b></div>`).join('')}</div>
      <h4>${x.phases}</h4><div class="per">${(words.phases || []).map((n, i) => `<div><span>${esc(n)}</span><b>${num(of(s => s.p[i]))}</b></div>`).join('')}</div>
      ${top.length ? `<h4>${x.openings}</h4><div class="per">${top.map(o => `<div><span>${esc(o.name)}<small>${x.times(o.n)}, ${x.points} ${Math.round(o.p / o.n * 100)} %</small></span><b>${num(mean(o.a))}</b></div>`).join('')}</div>` : ''}</details></div>`;
  }
  let open3 = false;
  function jobBox() {
    const x = w();
    if (job) return `<div class="job"><p id="jobSay" role="status">${say()}</p><div class="track"><i id="jobBar" style="width:${(job.load ? 0 : (job.i + job.s) / job.n * 100).toFixed(1)}%"></i></div><small>${x.open}</small><button type="button" class="quiet" data-do="halt">${x.stop}</button></div>`;
    if (!rows.length || (!months.length && !waiting(Infinity).length)) return '';
    if (!asked) return `<button type="button" class="quiet wide" data-do="ask" ${busy ? 'disabled' : ''}>${x.all}</button>`;
    const sizes = [10, 25, 50, 100].filter(n => (months.length || n < rows.length) && (n > rows.length || waiting(n).length));
    return `<div class="job"><p>${x.many}</p><div class="pickn">${sizes.map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}<button type="button" data-n="0">${x.every}${months.length ? '' : ` (${rows.length})`}</button></div></div>`;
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
    list.hidden = edit; if (edit) { list.innerHTML = ''; return; }
    const left = shown < rows.length || months.length;
    list.innerHTML = `<div class="hd"><h2>${esc(x.of(me))}</h2><button type="button" class="link" data-do="edit">${x.change}</button></div>${note ? `<p>${esc(note)}</p>` : ''}${jobBox()}${overview()}<div class="list">${rows.slice(0, shown).map((g, i) => {
      const s = side(g), r = g.r * s, [foe, elo] = s > 0 ? [g.b, g.be] : [g.w, g.we];
      return `<div><button type="button" data-i="${i}"><i class="wdl ${'ldw'[r + 1]}" role="img" aria-label="${x.ends[1 - r]}">${x.wdl[1 - r]}</i><span>${esc(foe)}${elo ? ` (${elo})` : ''}<small>${[s > 0 ? words.white : words.black, kind(g), day.format(new Date(g.at * 1000))].filter(Boolean).join(', ')}</small></span>${sums[idOf(g)] ? `<em>${num(sums[idOf(g)].a)}</em>` : ''}</button></div>`;
    }).join('')}</div><div class="foot"><small>${busy ? x.busy : x.late}</small>${left ? `<button type="button" class="link" data-do="more" ${busy ? 'disabled' : ''}>${shown < rows.length ? x.more : x.older}</button>` : ''}</div>`;
  }
  let words = {};
  list.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.do === 'edit') { work.stop(); job = null; asked = false; typed = me; edit = true; note = ''; run++; busy = false; draw(); $('ccName').focus(); $('ccName').select(); return; }
    if (b.dataset.do === 'more') return more();
    if (b.dataset.do === 'ask') { asked = true; return draw(); }
    if (b.dataset.do === 'halt') { work.stop(); job = null; return draw(); }
    if (b.dataset.n) return analyzeAll(+b.dataset.n || Infinity);
    if (b.dataset.i === undefined) return;
    const g = rows[+b.dataset.i], id = idOf(g); (sums[id] ? loadEvals(id) : Promise.resolve(null)).then(ev => open(g.pgn, side(g), id, ev));
  };
  list.addEventListener('toggle', e => { if (e.target.closest('.all')) open3 = e.target.open; }, true);
  // a game from the list was analyzed on its own, more thoroughly
  const learn = (id, game, rev) => { const g = rows.find(g => idOf(g) === id); if (!g) return; sums[id] = { ...digest(game, rev, side(g), g.r * side(g)), at: g.at }; keepSums(); draw(); };
  if (me) load(me, true);
  return { learn, any: () => rows.length > 0, texts: draw };
}
