// Round verdict badges and the control icons.
const bang = x => `<path d="M${x} 6.3v6.7" stroke-width="2.7"/><circle cx="${x}" cy="17.2" r="1.55" fill="#fff" stroke="none"/>`;
const quest = x => `<path d="M${x - 2.6} 8.9a2.7 2.7 0 1 1 4.3 2.15c-1 .75-1.7 1.25-1.7 2.45" stroke-width="2.25"/><circle cx="${x}" cy="17.3" r="1.45" fill="#fff" stroke="none"/>`;
const GLYPH = {
  brilliant: bang(8.7) + bang(15.3),
  great: bang(12),
  tricky: bang(8) + quest(14.8),
  best: '<path d="M12 5.2l2.05 4.35 4.750.6-3.5 3.250.9 4.7L12 15.8 7.8 18.1l.9-4.7-3.5-3.25 4.75-.6z" fill="#fff" stroke="none"/>',
  excellent: '<path d="M4.8 12.6l3.1 3.2 5.6-6.7M11.2 15.2l.6.600 6.8-7.7" stroke-width="2.2"/>',
  good: '<path d="M7 12.4l3.5 3.7 6.8-7.9" stroke-width="2.5"/>',
  book: '<path d="M12 8.2c-1.6-1.2-3.8-1.6-6-1.3v9.3c2.2-.3 4.400.1 6 1.3 1.6-1.2 3.8-1.6 6-1.3V6.9c-2.2-.3-4.400.1-6 1.3zM12 8.2v9.3" stroke-width="1.7"/>',
  inaccuracy: quest(8.8) + bang(16),
  mistake: quest(12.1),
  miss: '<path d="M8.3 8.3l7.4 7.4M15.7 8.3l-7.4 7.4" stroke-width="2.6"/>',
  blunder: quest(8.4) + quest(15.8),
  right: '<path d="M6.6 12.5l3.7 3.9 7.1-8.3" stroke-width="2.7"/>',
  wrong: '<path d="M8 8l8 8M16 8l-8 8" stroke-width="2.7"/>',
};
export const badge = (cls, label = '') => {
  const ink = cls === 'inaccuracy' ? '#2a1e00' : '#fff';
  return `<svg class="bg" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="11.2" fill="var(--${cls})" stroke="#fff" stroke-width="1.6"/>${GLYPH[cls].replaceAll('fill="#fff"', `fill="${ink}"`)}</svg>`;
};

const ICON = {
  first: '<path d="M18 6l-8 6 8 6z" class="solid"/><path d="M6 6v12"/>',
  prev: '<path d="M16 5l-9 7 9 7z" class="solid"/>',
  next: '<path d="M8 5l9 7-9 7z" class="solid"/>',
  last: '<path d="M6 6l8 6-8 6z" class="solid"/><path d="M18 6v12"/>',
  play: '<circle cx="12" cy="12" r="9.5"/><path d="M10 8.3l5.8 3.7-5.8 3.7z" class="solid" stroke-width="1"/>',
  pause: '<circle cx="12" cy="12" r="9.5"/><path d="M9.8 8.8v6.4M14.2 8.8v6.4"/>',
  key: '<path d="M4 6l6 6-6 6"/><path d="M16.5 7.2l1.4 3 3.300.4-2.4 2.250.6 3.25-2.9-1.6-2.9 1.600.6-3.25L11.8 10.6l3.3-.4z" class="solid" stroke-width="1"/>',
  flip: '<path d="M8 20V5M4.5 8.5L8 5l3.5 3.5M16 4v15M12.5 15.5L16 19l3.5-3.5"/>',
  plus: '<circle cx="12" cy="12" r="9.5"/><path d="M7.8 12h8.4M12 7.8v8.4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  hint: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6.5 6.5 0 0 0-4 11.6c.8.7 1 1.4 1 2.4h6c0-1 .2-1.7 1-2.4A6.5 6.5 0 0 0 12 3z"/>',
  resign: '<path d="M6 21V4"/><path d="M6 4.5c4-2 7 2 12 0v9c-5 2-8-2-12 0" class="solid"/>',
  people: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.5-4.5 3-6.5 6.5-6.5s6 2 6.5 6.5M16 5.3a3.5 3.5 0 0 1 0 6.4M18 14c2.2.9 3.3 2.9 3.5 6"/>',
};
export const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
let set = 'classic';
export const useSet = x => { set = x; };
export const piece = (kind, side, cls = '', from = set) => `<svg class="${cls} ${side > 0 ? 'wp' : 'bp'}" viewBox="0 0 100 100" aria-hidden="true"><use href="#${from}-${side > 0 ? 'w' : 'b'}${' PNBRQK'[kind]}"/></svg>`;
