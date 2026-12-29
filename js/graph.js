// Evaluation graph (White's share of the expected points after each move) and the time chart.
const KEY = new Set(['brilliant', 'great', 'tricky', 'mistake', 'miss', 'blunder']);

// host: element. o: { white: [0..1], moves: review moves, ply, onPick(ply), tip(ply) }
export function graph(host, o) {
  host.classList.add('graph');
  host.innerHTML = `<svg aria-hidden="true"></svg><div class="tip" hidden></div>`;
  const svg = host.firstChild, tip = host.lastChild, n = o.white.length - 1;
  let W = 0, H = 0, ply = o.ply ?? 0;
  const x = i => n ? i / n * W : 0, y = v => H - Math.max(0.015, Math.min(0.985, v)) * H;
  const draw = () => {
    W = host.clientWidth; H = host.clientHeight;
    if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pts = o.white.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`);
    const r = W / n > 5 ? 5 : 4;
    svg.innerHTML = `<path class="dark" d="M0 0H${W}V${H}H0z"/><path class="area" d="M0 ${H}L${pts.join('L')}L${W} ${H}z"/><path class="mid" d="M0 ${H / 2}H${W}"/><path class="edge" d="M${pts.join('L')}"/>` +
      `<path class="now" d="M${x(ply)} 0V${H}"/>` +
      o.moves.filter(m => KEY.has(m.cls)).map(m => `<circle class="dot" cx="${x(m.ply + 1).toFixed(1)}" cy="${Math.max(r + 1, Math.min(H - r - 1, y(o.white[m.ply + 1]))).toFixed(1)}" r="${r}" fill="var(--${m.cls})"/>`).join('');
  };
  const ro = new ResizeObserver(draw); ro.observe(host);
  const at = e => { const b = host.getBoundingClientRect(); return Math.max(0, Math.min(n, Math.round((e.clientX - b.left) / b.width * n))); };
  const show = e => { const i = at(e); if (!i) { tip.hidden = true; return; } tip.hidden = false; tip.textContent = o.tip(i); const half = tip.offsetWidth / 2; tip.style.left = Math.max(half, Math.min(W - half, x(i))) + 'px'; };
  host.onpointermove = e => { show(e); if (e.pressure > 0 && o.scrub) o.onPick(at(e), true); };
  host.onpointerleave = () => { tip.hidden = true; };
  host.onclick = e => { tip.hidden = true; o.onPick(at(e)); };
  return { move(i) { ply = i; const l = svg.querySelector('.now'); if (l) l.setAttribute('d', `M${x(i)} 0V${H}`); }, stop() { ro.disconnect(); } };
}

// Seconds per move: White's bars go up, Black's go down. label: { name, of(i), color(i) }
export function times(host, moves, label, onPick) {
  const top = Math.max(1, ...moves.map(m => m.spent || 0));
  host.innerHTML = '<svg role="img"></svg>';
  const svg = host.firstChild; svg.setAttribute('aria-label', label.name);
  const draw = () => {
    const W = host.clientWidth, H = 120, c = H / 2; if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const left = 0, slot = (W - left) / Math.ceil(moves.length / 2), bw = Math.max(1.5, Math.min(12, slot * 0.36)), h = s => Math.max(s > 0 ? 1.5 : 0, Math.sqrt(s / top) * (c - 18));
    const longest = side => moves.reduce((b, m, i) => (i % 2 === (side > 0 ? 0 : 1)) && (m.spent || 0) > (moves[b]?.spent || 0) ? i : b, side > 0 ? 0 : 1);
    const cx = i => left + (i >> 1) * slot + slot / 2 + (i % 2 ? bw / 2 : -bw / 2);
    svg.innerHTML = moves.map((m, i) => { const v = h(m.spent || 0); return `<rect rx="1.5" fill="${label.color(i)}" x="${(cx(i) - bw / 2).toFixed(1)}" y="${(i % 2 ? c : c - v).toFixed(1)}" width="${bw.toFixed(1)}" height="${v.toFixed(1)}"/>`; }).join('') +
      `<path class="ax" d="M0 ${c}H${W}"/>` +
      [1, -1].map(side => { const i = longest(side), v = h(moves[i]?.spent || 0); if (!v) return ''; const px = cx(i), end = px > W - 70; return `<text x="${px.toFixed(1)}" y="${(side > 0 ? c - v - 6 : c + v + 15).toFixed(1)}" text-anchor="${end ? 'end' : px < 60 ? 'start' : 'middle'}">${label.of(i)}</text>`; }).join('');
    svg.onclick = e => { const b = svg.getBoundingClientRect(), k = Math.floor((e.clientX - b.left - left) / slot), i = k * 2 + (e.clientY - b.top > c ? 1 : 0); if (moves[i]) onPick(i + 1); };
  };
  const ro = new ResizeObserver(draw); ro.observe(host);
}

// Puzzle rating after each puzzle. o: { points, name, tip(i) }
export function climb(host, o) {
  const p = o.points, n = p.length - 1, low = Math.min(...p), high = Math.max(...p), step = high - low > 700 ? 400 : high - low > 280 ? 200 : 100;
  const lo = Math.floor((low - 15) / step) * step, hi = Math.ceil((high + 15) / step) * step, side = 46;
  host.className = 'climb';
  host.innerHTML = `<svg role="img" aria-label="${o.name}: ${p[0]}, ${p[n]}"></svg><div class="tip" hidden></div>`;
  const svg = host.firstChild, tip = host.lastChild;
  let W = 0, H = 0;
  const x = i => 7 + i / n * (W - side - 14), y = v => H - 9 - (v - lo) / (hi - lo) * (H - 18);
  const draw = () => {
    W = host.clientWidth; H = host.clientHeight; if (!W) return;
    let grid = ''; for (let v = lo; v <= hi; v += step) grid += `<path class="ln" d="M0 ${y(v).toFixed(1)}H${W - side}"/><text x="${W - side + 9}" y="${(y(v) + 4.5).toFixed(1)}">${v}</text>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `${grid}<path class="at" d=""/><path class="rise" d="M${p.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}"/><circle class="end" cx="${x(n).toFixed(1)}" cy="${y(p[n]).toFixed(1)}" r="5.5"/>`;
  };
  const ro = new ResizeObserver(draw); ro.observe(host);
  host.onpointermove = host.onpointerdown = e => {
    if (!W) return; const i = Math.max(0, Math.min(n, Math.round((e.clientX - host.getBoundingClientRect().left - 7) / (W - side - 14) * n)));
    svg.querySelector('.at').setAttribute('d', `M${x(i).toFixed(1)} 0V${H}`); tip.hidden = false; tip.textContent = o.tip(i);
    const half = tip.offsetWidth / 2; tip.style.left = Math.max(half, Math.min(W - half, x(i))) + 'px';
  };
  host.onpointerleave = () => { tip.hidden = true; svg.querySelector('.at')?.setAttribute('d', ''); };
  return { stop() { ro.disconnect(); } };
}
