// Opening book: position key -> name. Data: lichess-org/chess-openings (public domain, CC0), German names added.
export function key(epd) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < epd.length; i++) {
    const c = epd.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

export class Openings {
  constructor(rows) { this.map = new Map(rows.map(r => [r[0], r.length > 1 ? { eco: r[1], en: r[2], de: r[3] } : null])); }
  has(pos) { return this.map.has(key(pos.epd())); }
  name(pos) { return this.map.get(key(pos.epd())) || null; }
}
