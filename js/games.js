// A player's games, straight from Chess.com's public interface (api.chess.com/pub), and files with several games.
import { timeControl } from './pgn.js';
import { W } from './words.js';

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
export function library({ $, esc, store, prefs, open }) {
  const form = $('cc'), list = $('mine'), w = () => W[prefs.lang];
  let kept = store.get('mine', null); if (!kept?.name || !Array.isArray(kept.games)) kept = null;
  // months: those not loaded yet, newest last
  let me = kept?.name || '', rows = kept?.games || [], months = [], shown = FIRST, busy = false, note = '', edit = !me, run = 0, typed = '';
  // a name, "@name" or the address of a profile
  const clean = v => (/chess\.com\/(?:\w+\/)*(?:member|archive|player)\/([\w-]+)/i.exec(v)?.[1] || v).trim().replace(/^@/, '');
  const save = () => { for (let n = Math.min(KEPT, rows.length); !store.set('mine', { name: me, games: rows.slice(0, n) }) && n; n >>= 1); };

  // Months are added until there are enough new games to look at
  async function older(name, mine, into, enough) {
    let got = 0;
    for (let i = 0; i < 4 && months.length && got < enough; i++) {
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
      const g = got[0]; me = g ? (low(g.w) === low(name) ? g.w : g.b) : name; rows = got; edit = false; if (!quiet) shown = FIRST;
      prefs.me = me; store.set('prefs', prefs); save(); if (!rows.length) note = w().none;
    } catch (e) { if (mine !== run) return; note = e.message === 'missing' ? w().missing(name) : quiet ? w().stale : w().fail; }
    busy = false; draw();
  }
  async function more() {
    if (shown < rows.length) { shown += STEP; if (shown < rows.length || !months.length) return draw(); }
    const mine = ++run; busy = true; note = ''; draw();
    try { const got = await older(me, mine, [...rows], STEP); if (!got) return; rows = got; shown += STEP; } catch { if (mine !== run) return; note = w().fail; }
    busy = false; draw();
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
    list.innerHTML = `<div class="hd"><h2>${esc(x.of(me))}</h2><button type="button" class="link" data-do="edit">${x.change}</button></div>${note ? `<p>${esc(note)}</p>` : ''}<div class="list">${rows.slice(0, shown).map((g, i) => {
      const s = side(g), r = g.r * s, [foe, elo] = s > 0 ? [g.b, g.be] : [g.w, g.we];
      return `<div><button type="button" data-i="${i}"><i class="wdl ${'ldw'[r + 1]}" role="img" aria-label="${x.ends[1 - r]}">${x.wdl[1 - r]}</i><span>${esc(foe)}${elo ? ` (${elo})` : ''}<small>${[s > 0 ? words.white : words.black, kind(g), day.format(new Date(g.at * 1000))].filter(Boolean).join(', ')}</small></span></button></div>`;
    }).join('')}</div><div class="foot"><small>${busy ? x.busy : x.late}</small>${left ? `<button type="button" class="link" data-do="more" ${busy ? 'disabled' : ''}>${shown < rows.length ? x.more : x.older}</button>` : ''}</div>`;
  }
  let words = {};
  list.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.do === 'edit') { typed = me; edit = true; note = ''; run++; busy = false; draw(); $('ccName').focus(); $('ccName').select(); return; }
    if (b.dataset.do === 'more') return more();
    const g = rows[+b.dataset.i]; open(g.pgn, side(g));
  };
  if (me) load(me, true);
  return { any: () => rows.length > 0, texts: draw };
}
