// What the person can choose: board colours, board surface and piece colours.
// The whole page takes its colours from the board: the light square is White's field, the deep tone is Black's.

// light square, dark square, deep tone, accent
export const BOARDS = {
  lagoon: ['#f3e6c8', '#3f918c', '#0e4a50', '#ff7a4d'],
  ocean: ['#dfebf6', '#5488c4', '#163f78', '#ffc53d'],
  forest: ['#edf0d3', '#6c9a55', '#22502f', '#ffb057'],
  berry: ['#f8e0e8', '#b85c86', '#5c1a40', '#ffc04d'],
  lavender: ['#ebe5f8', '#8b78c4', '#3a2a72', '#ff9166'],
  sunset: ['#ffe4c4', '#e0794c', '#74283c', '#3cc4b2'],
  candy: ['#ffeef4', '#f78fb1', '#a3265c', '#56c4ff'],
  ice: ['#e6f4f5', '#7fb9c4', '#1e5566', '#ff8c7a'],
  wood: ['#f0dcb4', '#b47a48', '#55301a', '#f2a63b'],
  night: ['#bcc6e4', '#4c598f', '#1c2250', '#f7ce55'],
  print: ['#ebe8e1', '#a7a198', '#211e1b', '#ff8552'],
};
// White's pieces, Black's pieces
export const TONES = {
  ink: ['#ffffff', '#23201d'], ivory: ['#fff1d0', '#6a2b1c'], sky: ['#dff3ff', '#1b3a78'], gold: ['#ffd75e', '#4b2a8c'],
  mint: ['#cdf7df', '#14553f'], rose: ['#ffd6e1', '#7c1f47'], coral: ['#ff9a76', '#0f5960'],
};
export const SURFACES = ['plain', 'hatched', 'wood', 'marble', 'gloss'];
export const START = { board: 'lagoon', light: '#f3e6c8', dark: '#3f918c', surface: 'plain', set: 'classic', tone: 'ink', pw: '#ffffff', pb: '#23201d' };

/* colour sums */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v * (1 - t) + y[i] * t)); };
const light = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function hsl(h) {
  const [r, g, b] = rgb(h).map(v => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const hue = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, s, l];
}
function fromHsl(h, s, l) {
  const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return hex([f(0), f(8), f(4)]);
}

export const boardColours = L => L.board === 'own' ? [L.light, L.dark] : BOARDS[L.board].slice(0, 2);
export const pieceColours = L => L.tone === 'own' ? [L.pw, L.pb] : TONES[L.tone];

function scheme(L) {
  if (L.board !== 'own') return BOARDS[L.board];
  const [h, s, l] = hsl(L.dark), grey = s < 0.1;
  let deep = fromHsl(h, grey ? s : Math.max(0.35, Math.min(0.75, s)), Math.min(0.26, l));
  while (contrast(deep, '#ffffff') < 7) deep = mix(deep, '#000000', 0.12);
  return [L.light, L.dark, deep, grey ? '#ff7a4d' : fromHsl((h + 165) % 360, 0.95, 0.66)];
}

/* board surface, drawn as an SVG background */
function random(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const cache = new Map();
// -> { image, whole }: whole covers the full board, otherwise one 2 x 2 tile
export function skin([l, d], surface) {
  const key = l + d + surface;
  if (cache.has(key)) return cache.get(key);
  const whole = surface === 'wood' || surface === 'marble', n = whole ? 8 : 2, size = n * 40;
  let s = `<path fill="${l}" d="M0 0h${size}v${size}H0z"/>`, dark = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((x + y) % 2) dark += `M${x * 40} ${y * 40}h40v40h-40z`;
  s += `<path fill="${d}" d="${dark}"/>`;
  if (surface === 'hatched') {
    let p = '';
    for (const [x, y] of [[40, 0], [0, 40]]) for (let k = 0; k < 13; k++) { const c = 4 + k * 6, a = Math.max(0, c - 40), b = Math.min(40, c); p += `M${x + a} ${y + b}L${x + b} ${y + a}`; }
    s += `<path stroke="${mix(d, '#000000', 0.16)}" stroke-width=".8" d="${p}"/>`;
  }
  if (surface === 'gloss') {
    s += '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs>';
    for (const [x, y] of [[0, 0], [40, 0], [0, 40], [40, 40]]) s += `<path fill="url(#g)" d="M${x} ${y}h40v40h-40z"/><path fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".8" d="M${x + 0.4} ${y + 40}V${y + 0.4}H${x + 40}"/>`;
  }
  if (whole) {
    const r = random(surface === 'wood' ? 11 : 5), lines = { l1: '', l2: '', d1: '', d2: '' }, f = v => v.toFixed(1);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const k = (x + y) % 2 ? 'd' : 'l', X = x * 40, Y = y * 40;
      if (surface === 'wood') for (let i = 0; i < 5; i++) { const a = Y + 4 + i * 7.4 + r() * 4, b = (r() - 0.5) * 7; lines[k + (r() < 0.6 ? 1 : 2)] += `M${X} ${f(a)}c13 ${f(b)} 26 ${f(-b)} 40 ${f((r() - 0.5) * 3)}`; }
      else for (let i = 0; i < 2; i++) { const p = () => f(r() * 40), side = r() < 0.5; lines[k + (i ? 1 : 2)] += side ? `M${X + +p()} ${Y}C${X + +p()} ${Y + 13} ${X + +p()} ${Y + 27} ${X + +p()} ${Y + 40}` : `M${X} ${Y + +p()}C${X + 13} ${Y + +p()} ${X + 27} ${Y + +p()} ${X + 40} ${Y + +p()}`; }
    }
    const lc = surface === 'wood' ? mix(l, '#5a3210', 0.28) : mix(l, d, 0.4), dc = surface === 'wood' ? mix(d, '#1d0d02', 0.34) : mix(d, '#ffffff', 0.45);
    s += `<g fill="none" stroke-opacity="${surface === 'wood' ? 0.6 : 0.42}"><path stroke="${lc}" stroke-width=".55" d="${lines.l1}"/><path stroke="${lc}" stroke-width="1.2" d="${lines.l2}"/><path stroke="${dc}" stroke-width=".55" d="${lines.d1}"/><path stroke="${dc}" stroke-width="1.2" d="${lines.d2}"/></g>`;
  }
  const out = { whole, image: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" viewBox="0 0 ${size} ${size}" width="${size * 4}" height="${size * 4}">${s}</svg>`)}")` };
  if (cache.size > 60) cache.clear();
  cache.set(key, out);
  return out;
}
export const swatch = (colours, surface) => { const k = skin(colours, surface); return `background-image:${k.image.replace(/"/g, "'")};background-size:${k.whole ? '400% 400%' : '100% 100%'}`; };

// Sets every colour of the page. Returns the ink of the board's coordinates.
export function applyLook(L) {
  const [lsq, dsq, deep, accent] = scheme(L), [pw, pb] = pieceColours(L), k = skin([lsq, dsq], L.surface);
  const white = '#ffffff', night = '#08090a', ink = mix(deep, '#000000', 0.45), paper = mix(deep, night, 0.68), pale = mix(lsq, white, 0.6);
  let field = lsq, soft = mix(deep, white, 0.22); while (contrast(field, ink) < 7) field = mix(field, white, 0.25);
  while (contrast(soft, white) < 4.6) soft = mix(soft, '#000000', 0.08);
  const edge = contrast(pw, mix(pb, '#000000', 0.3)) < 3 ? '#161412' : mix(pb, '#000000', 0.3);
  const v = {
    'l-paper': white, 'l-panel': mix(lsq, white, 0.3), 'l-fill': mix(lsq, white, 0.6), 'l-ink': ink, 'l-soft': soft, 'l-line': mix(deep, white, 0.82), 'l-w': field, 'l-ws': mix(ink, field, 0.3), 'l-frame': deep, 'l-pick': deep, 'l-onpick': white,
    'd-paper': paper, 'd-panel': mix(deep, night, 0.42), 'd-fill': mix(deep, night, 0.5), 'd-ink': pale, 'd-soft': mix(pale, paper, 0.32), 'd-line': mix(pale, paper, 0.74), 'd-w': mix(field, '#000000', 0.05), 'd-ws': mix(ink, field, 0.26), 'd-frame': mix(pale, paper, 0.4), 'd-pick': pale, 'd-onpick': paper,
    deep, accent, onaccent: contrast(accent, white) >= 4.5 ? white : mix(deep, '#000000', 0.6), wi: ink, bs: mix(white, deep, 0.26), mid: dsq, lsq,
    skin: k.image, 'skin-size': k.whole ? '100% 100%' : '25% 25%', 'strip-size': k.whole ? '100% 400%' : '25% 100%',
    pw, pws: edge, pwl: edge, pw1: mix(pw, white, 0.75), pw2: mix(pw, '#000000', 0.26),
    pb, pbs: contrast(pb, dsq) < 1.8 ? mix(pw, pb, 0.12) : mix(pb, '#000000', 0.4), pbl: mix(pw, pb, 0.1), pb1: mix(pb, white, 0.42), pb2: mix(pb, '#000000', 0.5),
  };
  for (const [n, x] of Object.entries(v)) document.documentElement.style.setProperty('--' + n, x);
  return [mix(dsq, '#000000', 0.18), mix(lsq, white, 0.35)];
}
