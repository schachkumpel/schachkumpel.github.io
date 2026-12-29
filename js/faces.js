// The bots' faces, drawn for this page on a 100 x 100 field. Every face knows four moods: calm, happy, oops, think.
const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const l = (d, color, w = 2, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const c = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const INK = '#2a1a16';

// Both eyes. look: where the pupils go
function eyes(mood, iris, { lash = false, half = false, y = 48, gap = 9.5, size = 1 } = {}) {
  if (mood === 'happy') return [50 - gap, 50 + gap].map(x => l(`M${x - 4.6} ${y + 1.4}c2.4-4.4 6.8-4.4 9.2 0`, INK, 2.5)).join('');
  const [dx, dy] = mood === 'oops' ? [-2.1, 0.4] : mood === 'think' ? [1.7, -1.9] : [0, 0], r = 5.4 * size;
  return [50 - gap, 50 + gap].map((x, i) => `<g>${`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.06}" fill="#fff"/>`}${c(x + dx, y + dy, 3.5 * size, iris)}${c(x + dx, y + dy, 1.9 * size, '#15100e')}${c(x + dx + 1.2, y + dy - 1.3, 0.95 * size, '#fff')}${half && mood === 'calm' ? '' : ''}${l(`M${x - r} ${y - (half ? 0.8 : 1.6)}c${r * 0.4}-${half ? 2.6 : 5} ${r * 1.6}-${half ? 2.6 : 5} ${r * 2} 0`, INK, 2)}${lash ? l(i ? `M${x + r - 0.4} ${y - 2.6}l2.8-2.2` : `M${x - r + 0.4} ${y - 2.6}l-2.8-2.2`, INK, 1.8) : ''}</g>`).join('');
}
const MOUTH = {
  smirk: l('M41.5 62.3c4.5 3.8 11.5 3.4 17-2.6', INK, 2.4) + l('M58.2 57.6c1.8.4 2.4 1.7 2 3.4', INK, 1.8),
  smile: l('M42 61c4.5 4.3 11.5 4.3 16 0', INK, 2.4),
  flat: l('M43.5 62.5h13', INK, 2.4),
  small: l('M46 62.5c2.6 1.7 5.4 1.7 8 0', INK, 2.3),
  big: p('M39.5 58.5h21c.4 7.5-4 12-10.5 12s-10.9-4.5-10.5-12z', '#5e1420') + p('M41 58.5h18v3H41z', '#fff') + p('M44.5 68.6c1.5-2.9 9.5-2.9 11 0a9.5 9.5 0 0 1-11 0z', '#e8606a'),
  teeth: `<rect x="41" y="58.8" width="18" height="7" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/>` + l('M47 59.5v5.6M53 59.5v5.6', INK, 1),
  o: `<ellipse cx="50" cy="63" rx="3.4" ry="4" fill="#5e1420" stroke="${INK}" stroke-width="1.6"/>`,
  grin: p('M41 59.5c6 1.8 12 1.8 18 0-.6 6-4 8.5-9 8.5s-8.4-2.5-9-8.5z', '#fff', `stroke="${INK}" stroke-width="2" stroke-linejoin="round"`),
};
const brows = (color, a, b, w = 3) => l(a, color, w) + l(b, color, w);
const BODY = (shirt, more = '') => p('M8 101c1-18 13-25.5 29-27h26c16 1.5 28 9 29 27z', shirt) + more;
const NECK = shade => p('M41.5 64h17v10.5c0 6.5-17 6.5-17 0z', shade);
const HEAD = (skin, d = 'M29 45c0-15.5 8-25 21-25s21 9.5 21 25c0 17-9 28.5-21 28.5S29 62 29 45z') => p(d, skin);
const EARS = (skin, shade) => [28.6, 71.4].map(x => c(x, 49, 4.8, skin) + c(x, 49, 2.3, shade)).join('');
const NOSE = shade => l('M50.5 50.5c-1 2.5-2.6 4.3-2.3 5.3.4.8 2 .8 3.4.6', shade, 1.8);
const CHEEKS = (color = '#f0705c', o = 0.35) => `<g opacity="${o}">${c(36.5, 57.5, 4.6, color)}${c(63.5, 57.5, 4.6, color)}</g>`;

// A pair of scissors, points up
const scissors = (x, y, s, turn, grip) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${p('M-1.8 3L6.5-21c2 .8 2.8 3 2.2 5.2L2.4 5z', '#dfe6ea', 'stroke="#5d6a72" stroke-width="1.1" stroke-linejoin="round"')}${p('M1.8 3L-6.5-21c-2 .8-2.8 3-2.2 5.2L-2.4 5z', '#f7fafb', 'stroke="#5d6a72" stroke-width="1.1" stroke-linejoin="round"')}<g fill="none" stroke="${grip}" stroke-width="3.4"><circle cx="-6" cy="11.5" r="5"/><circle cx="6" cy="11.5" r="5"/></g>${c(0, 2, 1.5, '#5d6a72')}</g>`;

const FACES = {
  wuzi(m) {
    const red = '#d9401c', deep = '#a92a10', glow = '#f4753a', skin = '#fbd9c0', shade = '#e9ae8c';
    const back = p('M50 7C27 7 16.5 23 17 44c.4 17-3 27-10 37 7 7.5 19 8 27 2h32c8 6 20 5.5 27-2-7-10-10.4-20-10-37C83.5 23 73 7 50 7z', deep) + l('M15.5 78c5-9 7-17 7-27M84.5 78c-5-9-7-17-7-27', red, 3.4) + l('M22.5 84c4-7 5.5-13 5.5-20M77.5 84c-4-7-5.5-13-5.5-20', red, 3);
    const fringe = p('M26.5 50C22 27 33 11.5 51 11.5S79 26 73.5 50c-2.4-4.3-3.9-9-4.6-14.5-3-.6-6.2-3-8.3-6.5-6.6 6.2-17.2 9.4-27 8.2-3.6 2.8-5.9 7.3-7.1 12.8z', red) + l('M35 32.5c9-.3 17.5-4 23-10.5M31 27c5-6.5 11-9.7 18-10.2M64 20.5c4.5 3.5 6.8 8 7.5 13.5', glow, 2.3);
    const freckles = [[34.5, 55.5], [38, 57.6], [34.8, 59.6], [65.5, 55.5], [62, 57.6], [65.2, 59.6]].map(([x, y]) => c(x, y, 0.95, '#c4693a')).join('');
    const brow = { calm: brows(deep, 'M34.5 41.5c3.5-1.6 7-1.5 10.5.6', 'M55 38c3.5-3.3 7.5-3.5 11-1'), happy: brows(deep, 'M35 39.5c3-2.3 6.5-2.3 9.5-.4', 'M55.5 39.1c3-1.9 6.5-1.9 9.5.4'), oops: brows(deep, 'M34.5 39.5c3-2.5 6.5-4.2 10-4', 'M55.5 35.5c3.5-.2 7 1.5 10 4'), think: brows(deep, 'M34.5 41c3.5-1.8 7-1.8 10.5 0', 'M55 37.5c3.5-3 7.5-3.2 11-.8') }[m];
    const arm = m !== 'oops' ? '' : p('M70 101c0-10 3-18 8-24l11 5c-1 8-1.5 13-1.5 19z', '#246b5e') + p('M76.5 79c-2.5-5-1-10.5 3-11.5 5-1.3 10 1.2 10.8 6 .7 4-1 8.5-3.8 10z', skin) + scissors(83.5, 60, 1.12, 8, '#ffb02e') + l('M78.5 70.5c3.5-1.5 7.5-1.3 10.5.8M78.3 74.5c3.5-1.3 7.5-1 10.3 1', shade, 1.5);
    return `<rect width="100" height="100" fill="#ffd98a"/>${back}${BODY('#2f8272', p('M37 74c3 9 23 9 26 0l5 1.5c-3 14-33 14-36 0z', '#246b5e') + l('M43.5 84v9M56.5 84v9', '#eaf6f2', 1.8))}${NECK(shade)}${EARS(skin, shade)}${HEAD(skin)}${CHEEKS('#f2694a', 0.38)}${freckles}${eyes(m, '#2c9a63', { lash: true })}${brow}${NOSE(shade)}${{ calm: MOUTH.smirk, happy: MOUTH.big, oops: MOUTH.teeth, think: MOUTH.smirk }[m]}${fringe}${m === 'oops' ? '' : scissors(71.5, 31, 0.42, 62, '#ffb02e')}${arm}`;
  },
  pip(m) {
    const skin = '#f3cfa6', shade = '#dda676', hair = '#e0a93b', cap = '#3f7be8';
    return `<rect width="100" height="100" fill="#cfe6ff"/>${BODY('#f2b705', l('M36 80c8 5 20 5 28 0', '#d49c00', 3))}${NECK(shade)}${EARS(skin, shade)}${HEAD(skin)}${CHEEKS()}${eyes(m, '#5a7fb0', { size: 1.08 })}${brows('#b98322', 'M35.5 39.5c3-2 6-2.2 9-1', 'M55.5 38.5c3-1.2 6-1 9 1', 2.6)}${NOSE(shade)}${{ calm: MOUTH.smile + p('M48.5 63.7h3v2.6h-3z', '#fff'), happy: MOUTH.big, oops: MOUTH.o, think: MOUTH.small }[m]}${p('M28 43c-2-8 0-14 4-18l36-1c5 5 6 11 4 19-3-3-4-6-4.5-10-10 2-24 2-35 0-.5 4-1.5 7-4.5 10z', hair)}${p('M26 33c0-15 10-23 24-23s24 8 24 23c-15-3.5-33-3.5-48 0z', cap)}${p('M26 33c-7-1-14 .5-18 4 7 2 15 1.5 21-.5z', '#2a5fc6')}${l('M50 10v19', '#2a5fc6', 1.8)}${c(50, 10, 2.4, '#2a5fc6')}`;
  },
  kalle(m) {
    const skin = '#eeb48f', shade = '#cf8a62', hair = '#6b3d22';
    return `<rect width="100" height="100" fill="#ffe0b8"/>${BODY('#b6452c')}${NECK(shade)}${[26, 74].map(x => c(x, 49, 5, skin) + c(x, 49, 2.4, shade)).join('')}${HEAD(skin, 'M25.5 46c0-16 10-26 24.5-26s24.5 10 24.5 26c0 18-10 29-24.5 29S25.5 64 25.5 46z')}${CHEEKS('#e0584a', 0.4)}${p('M25.8 50c2.2 5 6 6 9.2 5.5 3-3 8-4.5 15-4.5s12 1.5 15 4.5c3.2.5 7-.5 9.2-5.5C75 68 65 79.5 50 79.5S25 68 25.8 50z', hair)}${eyes(m, '#6b4a2a', { y: 45 })}${brows(hair, 'M34 37.5c3.5-2.2 7.5-2 10.5 0', 'M55.5 37.5c3-2 7-2.2 10.5 0', 3.6)}${p('M45.5 50c0-3 9-3 9 0 1.5 5-10.5 5-9 0z', shade)}${{ calm: l('M43 62c4 3.4 10 3.4 14 0', '#f6d9c4', 2.6), happy: MOUTH.big, oops: `<g>${p('M45 61h10v4H45z', '#f6d9c4')}</g>`, think: l('M44 63h12', '#f6d9c4', 2.6) }[m]}${p('M31 28c5-9 33-9 38 0-10-3.5-28-3.5-38 0z', hair)}${p('M38 80h24l5 21H33z', '#fff')}${l('M46 86v10M44 86v3.5a2 2 0 0 0 4 0V86M55 86c-2 2-2 5 0 6v4', '#b6452c', 1.6)}`;
  },
  bruno(m) {
    const skin = '#8f5a3a', shade = '#6f4128', hair = '#1c1412';
    return `<rect width="100" height="100" fill="#ffb9a0"/>${BODY('#2a2f3a', p('M41 74l9 11 9-11z', shade) + l('M41 74l9 11 9-11', '#d8362b', 3))}${NECK(shade)}${EARS(skin, shade)}${HEAD(skin, 'M29 44c0-15 8-24 21-24s21 9 21 24c0 9-1 16-4 21-4 6-10 9.5-17 9.5S37 71 33 65c-3-5-4-12-4-21z')}${p('M28.5 44c-2-19 7-29 21.5-29s23.5 10 21.5 29c-2-3-2.8-7-3-12-10-3.5-27-3.5-37 0-.2 5-1 9-3 12z', hair)}${p('M28.6 33c13-4.5 30-4.5 42.8 0l.2 6.5c-13-4-30-4-43.2 0z', '#d8362b')}${eyes(m, '#3a2216', { y: 49 })}${brows(hair, m === 'oops' ? 'M34 42c3-2.5 7-3 10-2' : 'M34 40.5c4 0 7.5 1.3 11 3.5', m === 'oops' ? 'M56 40c3-1 7-.5 10 2' : 'M55 44c3.5-2.2 7-3.5 11-3.5', 3.8)}${NOSE(shade)}${{ calm: MOUTH.grin, happy: MOUTH.big, oops: MOUTH.flat, think: MOUTH.smirk }[m]}${l('M43 71.5c4 1.5 10 1.5 14 0', hair, 2.6)}`;
  },
  mira(m) {
    const skin = '#dba27c', shade = '#b97a55', hair = '#2f2430';
    return `<rect width="100" height="100" fill="#d9e8d2"/>${p('M50 12C30 12 21 25 21.5 44c.3 12-1 20-3.5 28 9 4 20 3 24-2h16c4 5 15 6 24 2-2.5-8-3.8-16-3.5-28C79 25 70 12 50 12z', hair)}${BODY('#5b7f4e', p('M40 74c2 7 18 7 20 0l4 1c-2 11-26 11-28 0z', '#47663d'))}${NECK(shade)}${HEAD(skin)}${CHEEKS('#d8614a', 0.28)}${eyes(m, '#4a3423', { half: true, lash: true })}${brows(hair, 'M35 40c3-1.8 6.5-1.8 9.5-.3', 'M55.5 39.7c3-1.5 6.5-1.5 9.5.3', 2.4)}${NOSE(shade)}${{ calm: MOUTH.small, happy: MOUTH.smile, oops: MOUTH.o, think: MOUTH.flat }[m]}${p('M27.5 47C24 27 34 15.5 50 15.5S76 27 72.5 47c-3-6-4-10-4.3-15C61 32 53 28 48.5 23 45 30 38 34 31.5 35c-1.5 4-2.7 7.5-4 12z', hair)}${l('M51 18.5c7 1.5 13 6 16 12.5', '#8d8594', 2.6)}${[27.8, 72.2].map(x => c(x, 60, 2.7, '#ffc53d')).join('')}`;
  },
  kauz(m) {
    const skin = '#f0cdb0', shade = '#cf9f7c', hair = '#e9e6ea', grey = '#b9b4bf';
    return `<rect width="100" height="100" fill="#d8d2ef"/>${BODY('#4a3a6a', p('M38 74l12 14 12-14-5 27H43z', '#f7f4ff') + p('M50 80l-9-4.5v9zM50 80l9-4.5v9z', '#d8362b') + c(50, 80, 2.2, '#a82019'))}${NECK(shade)}${EARS(skin, shade)}${HEAD(skin)}${p('M31 24C21 20 15 26 17 33c-6 3-5 11 1 13 1 6 7 8 11 5 0-9 0-15 5-23zM69 24c10-4 16 2 14 9 6 3 5 11-1 13-1 6-7 8-11 5 0-9 0-15-5-23z', hair)}${l('M21 32c3-1.5 6-1 8 1M20 41c3-1 5.5-.5 7.5 1M79 32c-3-1.5-6-1-8 1M80 41c-3-1-5.5-.5-7.5 1', grey, 1.8)}${eyes(m, '#6b5a2e', { gap: 10.5, size: 1.05 })}<g fill="#ffffff30" stroke="#3a2d55" stroke-width="2.6">${c(39.5, 48, 9.2, 'none')}${c(60.5, 48, 9.2, 'none')}</g>${l('M48.7 47c1-.8 1.6-.8 2.6 0M30.5 46l-2-1M69.5 46l2-1', '#3a2d55', 2.4)}${brows(grey, m === 'oops' ? 'M32 34c3.5-3.5 8-4 12-2' : 'M32 36.5c4-3.2 8-3.2 12.5-1', m === 'oops' ? 'M56 32c4-2 8.5-1.5 12 2' : 'M55.5 35.5c4.5-2.2 8.5-2.2 12.5 1', 3.6)}${NOSE(shade)}${p('M50 58.5c-4-2-9-.5-11.5 4 4 1 8 .8 11.5-1.3 3.5 2.1 7.5 2.3 11.5 1.3-2.5-4.5-7.5-6-11.5-4z', hair)}${{ calm: l('M46 66c2.6 1.3 5.4 1.3 8 0', INK, 2), happy: p('M43 64.5h14c-.5 5-3 7-7 7s-6.5-2-7-7z', '#5e1420'), oops: `<ellipse cx="50" cy="67" rx="2.8" ry="3" fill="#5e1420"/>`, think: l('M46.5 66.5h7', INK, 2) }[m]}`;
  },
  fish(m) {
    const a = '#2f9fb5', b = '#1f7488', belly = '#bfe9ee';
    const eye = x => m === 'happy' ? l(`M${x - 8} 45c4-7 12-7 16 0`, INK, 3.4) : c(x, 42, 11, '#fff', `stroke="${b}" stroke-width="2"`) + c(x + (m === 'think' ? 2.5 : 0), m === 'think' ? 38.5 : 43, 5.6, '#15242a') + c(x + 2, m === 'think' ? 36.5 : 41, 1.9, '#fff');
    return `<rect width="100" height="100" fill="#0e4a66"/>${[[16, 24, 4], [84, 16, 5.5], [90, 36, 3], [10, 48, 2.6]].map(([x, y, r]) => c(x, y, r, 'none', 'stroke="#8fd6e6" stroke-width="1.6"')).join('')}${p('M50 9l9 13H41z', b)}${p('M18 52C6 46 4 62 8 72c4-4 8-6 13-6zM82 52c12-6 14 10 10 20-4-4-8-6-13-6z', b)}${p('M50 17c22 0 34 16 34 36 0 21-13 36-34 36S16 74 16 53c0-20 12-36 34-36z', a)}${p('M50 57c15 0 25 6 27 13-5 12-14 19-27 19s-22-7-27-19c2-7 12-13 27-13z', belly)}${eye(34)}${eye(66)}${l('M24 28c4-4 10-5 15-3M61 25c5-2 11-1 15 3', b, 3.4)}${{ calm: p('M38 64c8-4 16-4 24 0 2 2 2 4 0 6-8 4-16 4-24 0-2-2-2-4 0-6z', '#f47f6b') + l('M38.5 67h23', '#b3402f', 2), happy: p('M34 62h32c0 11-7 17-16 17s-16-6-16-17z', '#7a1f1a') + l('M34 62h32', '#f47f6b', 4), oops: c(50, 68, 7, '#7a1f1a', 'stroke="#f47f6b" stroke-width="4"'), think: p('M41 65c6-3 12-3 18 0 2 1.5 2 3 0 4.5-6 3-12 3-18 0-2-1.5-2-3 0-4.5z', '#f47f6b') + l('M42 67.3h16', '#b3402f', 2) }[m]}${l('M27 80c3 3 6 5 9 6M73 80c-3 3-6 5-9 6', '#8fcbd4', 2)}`;
  },
};
export const face = (id, mood = 'calm', label = '') => `<svg class="face" viewBox="0 0 100 100" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${FACES[id](mood)}</svg>`;
