// Six piece sets, drawn for this page on a 100 x 100 field.
export const SETS = ['classic', 'flat', 'shaded', 'symbols', 'letters', 'pixel'];
const KINDS = 'PNBRQK';

const BASE = 'M27 79h46c2 0 4 2 4 4v7H23v-7c0-2 2-4 4-4z';
const SHAPES = {
  P: ['M50 21a13 13 0 0 1 8.6 22.8H63v6h-5.6c.6 13 4.6 21.6 12.6 29.2H30c8-7.6 12-16.2 12.6-29.2H37v-6h4.4A13 13 0 0 1 50 21z' + BASE, ''],
  R: ['M27 17h12v8h6v-8h10v8h6v-8h12v18l-7 7 3 37H31l3-37-7-7z' + BASE, 'M34 42h32'],
  N: ['M46 14l5.5 9.5C67 26 75 41 75 59c0 7-1.2 13-3 20H32c0-14 8-20 14-29-5 3-9 3.5-12.5 6.5-3 2.6-5 5.5-9 5-5-.7-8-5.5-6.5-10.5 1-3.5 4-6 5.5-10C26.5 32 32 27 39 24.5z' + BASE, 'M55.5 33c7.5 5.5 10.5 15 10 27'],
  B: ['M50 9a6 6 0 0 1 4.6 9.9C65 27 71 37 71 47c0 8-4.5 13.5-10 16.5l4 15.5H35l4-15.5C33.5 60.5 29 55 29 47c0-10 6-20 16.4-28.1A6 6 0 0 1 50 9z' + BASE, 'M39 63.5h22M50 32v17M42.5 40.5h15'],
  Q: ['M20 25a6 6 0 0 1 3.5 10.9L34 50l1.5-24.2a6 6 0 1 1 6-.3L50 45l8.5-19.5a6 6 0 1 1 6 .3L66 50l10.5-14.1A6 6 0 1 1 82 36l-9 27-4 16H31l-4-16-9-27a6 6 0 0 1 2-11z' + BASE, 'M28.5 63h43'],
  K: ['M46 7h8v7h7v8h-7v7.5c1.5 1.2 2.8 2.6 3.9 4.2C61 31 65 29.5 69 29.5c8.5 0 14 6.5 14 14.5 0 11-9 17-13 35H30c-4-18-13-24-13-35 0-8 5.5-14.5 14-14.5 4 0 8 1.5 11.1 4.2 1.1-1.6 2.4-3 3.9-4.2V22h-7v-8h7z' + BASE, 'M31 64h38M50 41v23'],
};
const EYE = '<circle class="pe" cx="37.5" cy="36.5" r="3.2"/>';

// Symbols show how a piece moves: straight, diagonal, both, one step, or the knight's corner.
const PLUS = 'M39 14h22v25h25v22H61v25H39V61H14V39h25z', SLIM = 'M42 10h16v32h32v16H58v32H42V58H10V42h32z';
const turn = d => `<path d="${d}" transform="rotate(45 50 50)"/>`, path = d => `<path d="${d}"/>`;
const SYMBOL = {
  P: [path('M50 34a18 18 0 0 1 0 36a18 18 0 0 1 0-36z'), ''],
  N: [path('M28 14h24v44h24v24H28z'), ''],
  B: [turn(PLUS), ''],
  R: [path(PLUS), ''],
  Q: [path(SLIM) + turn(SLIM), ''],
  K: [path('M22 22h56v56H22z'), 'M50 34v32M34 50h32'],
};

// 14 x 14 pixels: # body, o inner line
const PIXEL = {
  P: ['', '', '', '......##', '.....####', '.....####', '......##', '.....####', '......##', '......##', '.....####', '....######', '...########', '...########'],
  R: ['', '', '...##.##.##', '...##.##.##', '...########', '...########', '....######', '....oooooo', '....######', '....######', '....######', '...########', '..##########', '..##########'],
  N: ['', '......##', '.....#####', '....#######', '...##o#####', '..#########', '..#########', '..###.#####', '.......####', '......#####', '.....#####', '....######', '...########', '...########'],
  B: ['......##', '......##', '.....####', '....###o##', '....##o###', '....#o####', '....######', '.....####', '......##', '.....####', '......##', '.....####', '...########', '...########'],
  Q: ['', '.#....##....#', '.#....##....#', '.##..####..##', '.##..####..##', '.###.####.###', '..##########', '..##########', '...########', '...oooooooo', '....######', '...########', '..##########', '..##########'],
  K: ['......##', '....######', '......##', '..###.##.###', '.############', '.############', '.############', '..##########', '..##########', '...########', '...oooooooo', '...########', '..##########', '..##########'],
};
function pixels(rows) {
  const U = 6.25, at = (x, y) => (rows[y] || '')[x] || '.', on = (x, y) => at(x, y) !== '.';
  const run = test => { let d = ''; for (let y = -1; y < 15; y++) for (let x = -1; x < 15; x++) if (test(x, y)) { let n = 1; while (test(x + n, y)) n++; d += `M${(x + 1) * U} ${(y + 1) * U}h${n * U}v${U}h${-n * U}z`; x += n; } return d; };
  const near = (x, y) => on(x, y) || on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1);
  return `<g shape-rendering="crispEdges"><path class="xs" d="${run(near)}"/><path class="xf" d="${run(on)}"/><path class="xl" d="${run((x, y) => at(x, y) === 'o')}"/></g>`;
}

function draw(set, c, k, lang) {
  const [body, lines] = SHAPES[k];
  if (set === 'classic') return `<path class="pb" d="${body}"/><path class="pl" d="${lines}"/>${k === 'N' ? EYE : ''}`;
  if (set === 'flat') return `<path class="ft" d="${body}"/><path class="sh" d="${body}" clip-path="url(#half)"/>`;
  if (set === 'shaded') return `<ellipse cx="50" cy="91" rx="33" ry="5" fill="#000" opacity=".28"/><path class="pg" style="fill:url(#shade-${c})" d="${body}"/><path class="pl thin" d="${lines}"/>${k === 'N' ? EYE : ''}`;
  if (set === 'symbols') { const [s, l] = SYMBOL[k]; return `<g class="so">${s}</g><g class="xf">${s}</g><path class="pl wide" d="${l}"/>`; }
  if (set === 'pixel') return pixels(PIXEL[k]);
  const letter = lang === 'de' ? { N: 'S', B: 'L', R: 'T', Q: 'D', K: 'K' }[k] : k;
  return k === 'P' ? '<circle class="pb" cx="50" cy="52" r="22"/>' : `<circle class="pb" cx="50" cy="50" r="37"/><text class="tx" x="50" y="68" text-anchor="middle">${letter}</text>`;
}

export function sprite(lang) {
  const shade = c => `<linearGradient id="shade-${c}" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" style="stop-color:var(--p${c}1)"/><stop offset=".5" style="stop-color:var(--p${c})"/><stop offset="1" style="stop-color:var(--p${c}2)"/></linearGradient>`;
  let s = `<defs>${shade('w')}${shade('b')}<clipPath id="half"><path d="M50 0h50v100H50z"/></clipPath></defs>`;
  for (const set of SETS) for (const k of KINDS) for (const c of ['w', 'b']) s += `<symbol id="${set}-${c}${k}" viewBox="0 0 100 100">${draw(set, c, k, lang)}</symbol>`;
  return s;
}
