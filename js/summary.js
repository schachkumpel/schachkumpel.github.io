// What many analyzed games add up to: the player against the opponents, the results, a chart game by game,
// and below that move types, phases and openings. It speaks the language of the single game's report.
import { CLASSES } from './review.js';

// Which color of the move types an accuracy gets, as in the report
export const grade = a => a >= 95 ? 'best' : a >= 87 ? 'excellent' : a >= 75 ? 'good' : a >= 62 ? 'inaccuracy' : a >= 48 ? 'mistake' : 'blunder';
export const ground = cls => `--c:var(--${cls}-d);--k:${cls === 'inaccuracy' ? '#2a1e00' : '#fff'}`;
const mean = l => { const v = l.filter(x => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

// list: the digests of batch.js
export function totals(list) {
  const of = k => mean(list.map(s => s[k])), each = (k, n) => Array.from({ length: n }, (_, i) => mean(list.map(s => s[k]?.[i]))), names = new Map(), N = CLASSES.length;
  for (const s of list) if (s.n?.[0]) {
    const o = names.get(s.n[0]) || { n: s.n, w: 0, d: 0, l: 0, a: [] };
    o[s.r > 0 ? 'w' : s.r < 0 ? 'l' : 'd']++; o.a.push(s.a); names.set(s.n[0], o);
  }
  return {
    n: list.length, w: list.filter(s => s.r > 0).length, d: list.filter(s => s.r === 0).length, l: list.filter(s => s.r < 0).length,
    you: { a: of('a'), g: of('g'), c: each('c', N), p: each('p', 3) }, foe: { a: of('o'), g: of('h'), c: each('d', N), p: each('q', 3) },
    openings: [...names.values()].map(o => ({ ...o, games: o.w + o.d + o.l, a: mean(o.a) })).sort((x, y) => y.games - x.games || y.a - x.a).slice(0, 6),
  };
}

const bar = (side, share, cls, inner) => `<span class="tb ${side > 0 ? '' : 'r'}">${cls ? `<i style="--n:${share.toFixed(3)};background:var(--${cls})"></i>` : ''}<b class="${!cls ? 'nil' : cls === 'inaccuracy' ? 'dk' : 'on'}">${inner}</b></span>`;
const split = (T, share = 8) => ['w', 'd', 'l'].filter(k => T[k]).map(k => `<i class="${k}" style="flex:${Math.max(T[k], (T.w + T.d + T.l) / 100 * share)}"></i>`).join('');
export const mark = k => `<svg class="sk-mk ${k}" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="${k === 'l' ? 4.6 : 5.6}"/></svg>`;

// who: the player's name. x, t: words of the website and of the app. by: what the chart shows, 'a' accuracy or 'g' rating
export function summaryHtml(T, { who, x, t, num, badge, esc, lang, open, by }) {
  const rate = v => v === null ? '–' : Math.round(v / 10) * 10;
  const half = (name, p) => `<div class="p"><div class="n">${esc(name)}</div><div class="v">${num(p.a)}</div><div class="m"><i style="width:${(p.a ?? 0).toFixed(1)}%;background:var(--${grade(p.a ?? 80)})"></i></div><div class="c">${t.accuracy}</div><div class="v2">${rate(p.g)}</div><div class="c">${t.rating}</div></div>`;
  const king = '<svg class="king" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="sk-kl"><path d="M0 0h50v100H0z"/></clipPath><clipPath id="sk-kr"><path d="M50 0h50v100H50z"/></clipPath></defs><g clip-path="url(#sk-kl)" style="--pf:var(--deep);--ps:var(--deep);--pl:var(--deep)"><use href="#classic-bK"/></g><g clip-path="url(#sk-kr)" style="--pf:var(--w);--ps:var(--w);--pl:var(--w)"><use href="#classic-wK"/></g></svg>';
  const most = Math.max(0.1, ...T.you.c, ...T.foe.c.map(v => v ?? 0)), type = (side, v, c) => bar(side, (v ?? 0) / most, v >= 0.05 ? c : '', num(v));
  const phase = (side, v) => v === null ? bar(side, 0, '', '–') : bar(side, 0.25 + v / 100 * 0.75, grade(v), num(v));
  const line = (a, mid, b) => `<div class="line">${a}<span class="seam">${mid}</span>${b}</div>`;
  return `<div class="sk-all"><h3>${x.done(T.n)}</h3>
    <div class="duo hero">${king}<div class="cols">${half(who, T.you)}${half(x.foe, T.foe)}</div></div>
    <div class="sk-res"><div class="sk-wdl" aria-hidden="true">${split(T)}</div><p>${[['w', x.won], ['d', x.drawn], ['l', x.lost]].map(([k, f]) => `<span>${mark(k)}${f(T[k])}</span>`).join('')}</p></div>
    ${T.n > 1 ? `<div class="sk-tr"><div class="sk-hd"><h4 id="skTitle">${x.trend}</h4><div class="seg" role="group" aria-labelledby="skTitle"><button type="button" data-by="a" aria-pressed="${by === 'a'}">${x.colAcc}</button><button type="button" data-by="g" aria-pressed="${by === 'g'}">${x.colRate}</button></div></div><div class="sk-ch" id="skChart"></div><small id="skNote" hidden></small></div>` : ''}
    <details class="sk-more" ${open ? 'open' : ''}><summary>${x.more3}</summary>
      <h4>${x.typesPer}</h4><div class="duo">${CLASSES.map((c, i) => line(type(1, T.you.c[i], c), badge(c) + esc(t.classes[c]), type(-1, T.foe.c[i], c))).join('')}</div>
      <h4>${x.phases}</h4><div class="duo">${t.phases.map((n, i) => line(phase(1, T.you.p[i]), esc(n), phase(-1, T.foe.p[i]))).join('')}</div>
      ${T.openings.length ? `<h4>${x.openings}</h4><div class="sk-op">${T.openings.map(o => `<div><span><b>${esc(o.n[lang === 'de' ? 1 : 0] || o.n[0])}</b><small>${x.times(o.games)}</small></span><div class="sk-wdl" role="img" aria-label="${x.won(o.w)}, ${x.drawn(o.d)}, ${x.lost(o.l)}">${split(o)}</div>${pill(o.a, num)}</div>`).join('')}</div>` : ''}</details></div>`;
}
// An accuracy on the ground of its grade
export const pill = (a, num, name = '') => a === null || a === undefined ? '<em class="sk-ac nil">–</em>' : `<em class="sk-ac" style="${ground(grade(a))}">${name ? `<span class="sk-vh">${name} </span>` : ''}${num(a)}</em>`;

// One point per game, oldest on the left. o: { pts: [{ v, r, id, tip }], kind: 'a' or 'g', avg, show(value), name, hint, sel: the chosen game, onSel(id), onPick(id) }
// A filled dot is a win, a ring is a loss. Touching the chart shows the game under the finger; its label opens it.
export function trend(host, o) {
  const p = o.pts, n = p.length, axis = 42, many = n > 30, span = many ? Math.max(5, Math.round(n / 8)) : 0;
  const low = Math.min(...p.map(q => q.v)), high = Math.max(...p.map(q => q.v)), acc = o.kind === 'a';
  // the smallest steps that leave at most five lines
  const ends = s => acc ? [Math.max(0, Math.min(80, Math.floor((low - 2) / s) * s)), 100] : [Math.floor((low - 20) / s) * s, Math.ceil((high + 20) / s) * s];
  const step = (acc ? [10, 20, 25] : [100, 200, 500]).find(s => { const [a, b] = ends(s); return (b - a) / s <= 4; }) || (acc ? 25 : 1000), [lo, hi] = ends(step);
  host.innerHTML = `<svg role="img" aria-label="${o.name}"></svg><p class="sk-hint">${o.hint}</p><button type="button" class="sk-tip" hidden></button>`;
  const [svg, hint, tip] = host.children; let W = 0, H = 0, on = -1;
  const x = i => n > 1 ? 9 + i / (n - 1) * (W - axis - 18) : (W - axis) / 2, y = v => H - 9 - (v - lo) / (hi - lo) * (H - 18);
  const path = l => 'M' + l.map(([i, v]) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L');
  const dot = (q, i) => { const big = i === on, r = big ? 7.4 : n > 60 ? 3.9 : many ? 4.4 : 5.6, k = q.r > 0 ? 'w' : q.r < 0 ? 'l' : 'd', s = k !== 'l' ? 1 : big || !many ? 2.4 : 1.8; return `<circle class="${k}" cx="${x(i).toFixed(1)}" cy="${y(q.v).toFixed(1)}" r="${(k === 'l' ? r - 0.4 - s / 2 : r).toFixed(1)}" stroke-width="${s}"/>`; };
  const draw = () => {
    W = host.clientWidth; H = host.clientHeight; if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const at = y(o.avg); let grid = '';
    for (let v = lo; v <= hi; v += step) grid += `<path class="ln" d="M0 ${y(v).toFixed(1)}H${W - axis}"/>${Math.abs(y(v) - at) > 17 ? `<text x="${W}" y="${(y(v) + 4.5).toFixed(1)}" text-anchor="end">${v}</text>` : ''}`;
    // with many games the line is a moving average, or it would only be a scribble
    const line = many ? p.map((q, i) => { const l = p.slice(Math.max(0, i - span + 1), i + 1); return [i, l.reduce((s, z) => s + z.v, 0) / l.length]; }).slice(Math.min(span, n) - 1) : p.map((q, i) => [i, q.v]);
    svg.innerHTML = `${grid}<path class="avg" d="M0 ${at.toFixed(1)}H${W - axis}"/><text class="avg" x="${W}" y="${(at + 4.5).toFixed(1)}" text-anchor="end">${o.show(o.avg)}</text>${on >= 0 ? `<path class="at" d="M${x(on).toFixed(1)} 0V${H}"/>` : ''}${many ? '' : `<path class="go" d="${path(line)}"/>`}<g>${p.map(dot).join('')}</g>${many ? `<path class="go top" d="${path(line)}"/>` : ''}${on >= 0 ? dot(p[on], on) : ''}`;
  };
  const pick = i => {
    if (i === on) return; on = i; draw(); tip.hidden = i < 0; hint.hidden = !tip.hidden; o.onSel(i < 0 ? null : p[i].id); if (i < 0) return;
    tip.textContent = p[i].tip; const half = tip.offsetWidth / 2; tip.style.left = Math.max(half, Math.min(W - half, x(i))) + 'px';
  };
  const near = e => Math.max(0, Math.min(n - 1, n > 1 ? Math.round((e.clientX - host.getBoundingClientRect().left - 9) / (W - axis - 18) * (n - 1)) : 0));
  let mouse = false; // not every browser tells it with the click
  svg.onpointerdown = svg.onpointermove = e => { mouse = e.pointerType === 'mouse'; if (W) pick(near(e)); };
  svg.onclick = () => { if (mouse && on >= 0) o.onPick(p[on].id); };
  tip.onclick = () => { if (on >= 0) o.onPick(p[on].id); };
  host.onpointerleave = e => { if (e.pointerType === 'mouse') pick(-1); };
  let first = p.findIndex(q => q.id === o.sel);
  const ro = new ResizeObserver(() => { draw(); if (W && first >= 0) { const i = first; first = -1; pick(i); } }); ro.observe(host);
  return { span, stop() { ro.disconnect(); } };
}
