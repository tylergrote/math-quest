/* Question engine. Every question is built from a skill id + a seed, so the same pair always gives the same question. */
(function (root) {
'use strict';
// ---------- random + formatting ----------
function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = {
    f, i: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)), p: a => a[Math.floor(f() * a.length)],
    sh: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    nz: (lo, hi) => { let v; do v = r.i(lo, hi); while (!v); return v; }
  };
  return r;
}
const M = '\u2212';
const rd = (x, d = 0) => { const p = 10 ** d; return Math.round((x + Number.EPSILON * Math.sign(x)) * p) / p; };
const N = x => { const v = rd(x, 6); return (v < 0 ? M : '') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 6 }); };
const $ = x => '$' + (Number.isInteger(rd(x, 2)) ? rd(x, 2).toLocaleString('en-US') : rd(x, 2).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const red = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g]; };
const F = (n, d = 1) => { [n, d] = red(n, d); return d === 1 ? N(n) : (n < 0 ? M : '') + `<span class="fr"><span>${Math.abs(n)}</span><span class="sr">/</span><span>${d}</span></span>`; };
const X = '<i>x</i>', Y = '<i>y</i>';
const pt = (x, y) => `(${N(x)}, ${N(y)})`;
const term = (n, d = 1, v = X) => { [n, d] = red(n, d); return n === d ? v : n === -d ? M + v : F(n, d) + v; };
const plus = b => b === 0 ? '' : b > 0 ? ` + ${N(b)}` : ` ${M} ${N(-b)}`;
const line = (n, d, b) => n === 0 ? `${Y} = ${N(b)}` : `${Y} = ${term(n, d)}${plus(b)}`;
const side = (a, b, v = X) => term(a, 1, v) + plus(b);
const sq = n => `\u221A<span class="rt">${n}</span>`;
const sup = n => `<sup>${n < 0 ? M + -n : n}</sup>`;
const cf = m => m === 1 ? '' : m === -1 ? M : N(m);
const deg = '\u00B0', ang = '\u2220', pi = '\u03C0', tm = ' \u00D7 ';
const br = (...a) => a.map(s => `<p>${s}</p>`).join('');
const tbl = (rows, cls = '') => `<div class="scroll"><table class="qt ${cls}">${rows.map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const grid2 = (head, rows) => `<div class="scroll"><table class="qt"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;

// ---------- figures ----------
const svg = (w, h, b, label) => `<svg class="fig" viewBox="0 0 ${w} ${h}" style="max-width:${w}px" role="img" aria-label="${label}">${b}</svg>`;
const T = (x, y, s, c = '', a = 'middle') => `<text x="${rd(x, 1)}" y="${rd(y, 1)}" text-anchor="${a}" class="${c}">${s}</text>`;
function plane(o) {
  const { x0 = -6, x1 = 6, y0 = -6, y1 = 6, sx = 1, sy = 1, W = 320, H = 320, lines = [], pts = [], polys = [], xl = 'x', yl = 'y', lab = 2, label = 'Coordinate graph' } = o;
  const pl = o.pl || 30, pb = o.pb || 26, pr = 18, ptop = 26;
  const px = x => pl + (x - x0) / (x1 - x0) * (W - pl - pr), py = y => H - pb - (y - y0) / (y1 - y0) * (H - pb - ptop);
  let s = '';
  for (let x = x0, i = 0; x <= x1 + 1e-9; x += sx, i++) { s += `<line class="g" x1="${px(x)}" x2="${px(x)}" y1="${py(y0)}" y2="${py(y1)}"/>`; }
  for (let y = y0; y <= y1 + 1e-9; y += sy) s += `<line class="g" x1="${px(x0)}" x2="${px(x1)}" y1="${py(y)}" y2="${py(y)}"/>`;
  const ax = Math.max(y0, Math.min(0, y1)), ay = Math.max(x0, Math.min(0, x1));
  s += `<line class="ax" x1="${px(x0)}" x2="${px(x1) + 6}" y1="${py(ax)}" y2="${py(ax)}"/><line class="ax" x1="${px(ay)}" x2="${px(ay)}" y1="${py(y0)}" y2="${py(y1) - 6}"/>`;
  for (let k = Math.ceil(x0 / (sx * lab)); k * sx * lab <= x1 + 1e-9; k++) { const x = k * sx * lab; if (x || x0 === 0) s += T(px(x), py(ax) + 15, N(x), 'tk'); }
  for (let k = Math.ceil(y0 / (sy * lab)); k * sy * lab <= y1 + 1e-9; k++) { const y = k * sy * lab; if (y) s += T(px(ay) - 6, py(y) + 4, N(y), 'tk', 'end'); }
  polys.forEach((p, i) => { s += `<polygon class="${p.c || (i ? 'p2' : 'p1')}" points="${p.v.map(v => rd(px(v[0]), 1) + ',' + rd(py(v[1]), 1)).join(' ')}"/>`; });
  lines.forEach((l, i) => {
    const c = [];
    const at = x => l.m * x + l.b;
    [x0, x1].forEach(x => { const y = at(x); if (y >= y0 - 1e-9 && y <= y1 + 1e-9) c.push([x, y]); });
    if (l.m) [y0, y1].forEach(y => { const x = (y - l.b) / l.m; if (x > x0 + 1e-9 && x < x1 - 1e-9) c.push([x, y]); });
    if (c.length > 1) s += `<line class="ln${i ? ' l2' : ''}${l.dash ? ' ds' : ''}" x1="${px(c[0][0])}" y1="${py(c[0][1])}" x2="${px(c[1][0])}" y2="${py(c[1][1])}"/>`;
  });
  pts.forEach(p => { s += `<circle class="pt" cx="${px(p[0])}" cy="${py(p[1])}" r="${p[3] || 5}"/>`; });
  const names = pts.filter(p => p[2]).map(p => [p[0], p[1], p[2]]);
  polys.forEach(p => { if (p.n) { const cx = p.v.reduce((a, v) => a + px(v[0]), 0) / p.v.length, cy = p.v.reduce((a, v) => a + py(v[1]), 0) / p.v.length; p.v.forEach((v, i) => { const dx = px(v[0]) - cx, dy = py(v[1]) - cy, L = Math.hypot(dx, dy) || 1; s += T(px(v[0]) + dx / L * 12, py(v[1]) + dy / L * 12 + 5, p.n[i], 'nm'); }); } });
  names.forEach(n => { s += o.under ? T(px(n[0]) + 9, py(n[1]) + 18, n[2], 'nm', 'start') : T(px(n[0]) + 10, py(n[1]) - 8, n[2], 'nm'); });
  if (xl === 'x') s += T(W - 7, py(ax) + 4, 'x', 'vr'); else s += T((px(x0) + px(x1)) / 2, H - 2, xl, 'al');
  if (yl === 'y') s += T(px(ay) + 13, 15, 'y', 'vr'); else s += T(px(x0) - 4, 14, yl, 'al', 'start');
  return svg(W, H, s, label);
}
const context = o => plane(Object.assign({ x0: 0, y0: 0, W: 340, H: 270, pl: 40, pb: 40 }, o));
function numline(a, b, pts) {
  const W = 360, px = x => 24 + (x - a) / (b - a) * (W - 48); let s = `<line class="ax" x1="10" x2="${W - 10}" y1="42" y2="42"/>`;
  for (let i = a; i <= b; i++) s += `<line class="ax" x1="${px(i)}" x2="${px(i)}" y1="35" y2="49"/>` + T(px(i), 66, i, 'tk');
  pts.forEach(p => s += `<circle class="pt" cx="${px(p[0])}" cy="42" r="5.5"/>` + T(px(p[0]), 24, p[1], 'nm'));
  return svg(W, 74, s, 'Number line');
}
function venn(outer, inner, o, n) {
  let s = `<ellipse class="v1" cx="170" cy="105" rx="160" ry="98"/><ellipse class="v2" cx="215" cy="120" rx="92" ry="64"/>` + T(130, 32, outer, 'nm') + T(215, 78, inner, 'nm');
  o.forEach((t, i) => s += T([65, 70][i], [95, 145][i], t, 'vn'));
  n.forEach((t, i) => s += T([172, 215, 258][i], [120, 155, 120][i], t, 'vn'));
  return svg(340, 210, s, outer + ' containing ' + inner);
}
function rtri(a, b, c, sq) { // horizontal leg a, vertical leg b, hypotenuse c labels
  const s = `<polygon class="p1" points="50,150 230,150 50,30"/><polyline class="ax nf" points="50,136 64,136 64,150"/>` + T(140, 170, a, 'nm') + T(42, 95, b, 'nm', 'end') + T(152, 82, c, 'nm', 'start');
  return svg(270, 180, s, 'Right triangle');
}
function squares(a, b, c) {
  const s = `<g transform="translate(0 3)"><rect class="p1" x="100" y="140" width="80" height="80"/><rect class="p1" x="40" y="80" width="60" height="60"/><polygon class="p2" points="100,80 180,140 240,60 160,0"/><polygon class="tri" points="100,140 180,140 100,80"/>` + T(140, 185, a, 'nm') + T(70, 115, b, 'nm') + T(170, 76, c, 'nm') + '</g>';
  return svg(280, 230, s, 'Squares drawn on the three sides of a right triangle');
}
function solid(kind, r, h) {
  let s = '';
  if (kind === 'cylinder') s = `<path class="p1" d="M60 40V150A70 20 0 0 0 200 150V40"/><ellipse class="p1" cx="130" cy="40" rx="70" ry="20"/><line class="ax" x1="130" y1="40" x2="200" y2="40"/>` + T(164, 34, r, 'nm') + T(210, 100, h, 'nm', 'start');
  if (kind === 'cone') s = `<path class="p1" d="M130 15L60 150A70 20 0 0 0 200 150Z"/><path class="ax nf ds" d="M60 150A70 20 0 0 1 200 150"/><line class="ax ds" x1="130" y1="15" x2="130" y2="150"/><line class="ax" x1="130" y1="150" x2="200" y2="150"/>` + T(165, 144, r, 'nm') + T(122, 100, h, 'nm', 'end');
  if (kind === 'sphere') s = `<circle class="p1" cx="130" cy="90" r="75"/><path class="ax nf" d="M55 90A75 20 0 0 0 205 90"/><path class="ax nf ds" d="M55 90A75 20 0 0 1 205 90"/><line class="ax" x1="130" y1="90" x2="205" y2="90"/>` + T(166, 84, r, 'nm');
  return svg(290, 180, s, kind);
}
function box(l, w, h) {
  return svg(310, 180, `<g transform="translate(28 0)"><polygon class="p1" points="40,70 180,70 180,155 40,155"/><polygon class="p1" points="40,70 90,30 230,30 180,70"/><polygon class="p2" points="180,70 230,30 230,115 180,155"/>` + T(110, 174, l, 'nm') + T(214, 152, w, 'nm', 'start') + T(32, 117, h, 'nm', 'end') + '</g>', 'Rectangular prism');
}
function rects(a, b, c, d) { // two similar rectangles, w a x h b and w c x h d as labels; big flag by numeric
  const k = 0.6, big = [130, 100];
  const second = c.k > 1, s1 = second ? k : 1, s2 = second ? 1 : k;
  const w1 = big[0] * s1, h1 = big[1] * s1, w2 = big[0] * s2, h2 = big[1] * s2;
  return svg(350, 150, `<rect class="p1" x="40" y="${120 - h1}" width="${w1}" height="${h1}"/><rect class="p2" x="215" y="${120 - h2}" width="${w2}" height="${h2}"/>` + T(40 + w1 / 2, 138, a, 'nm') + T(34, 124 - h1 / 2, b, 'nm', 'end') + T(215 + w2 / 2, 138, c.t, 'nm') + T(209, 124 - h2 / 2, d, 'nm', 'end'), 'Two similar rectangles');
}
function transversal(l1, l2) { // labels at positions 1..8, objects {pos:text}
  const P = { 1: [122, 42], 2: [196, 42], 3: [98, 74], 4: [176, 74], 5: [82, 122], 6: [156, 122], 7: [58, 154], 8: [136, 154] };
  let s = `<line class="ax" x1="20" x2="280" y1="54" y2="54"/><line class="ax" x1="20" x2="280" y1="134" y2="134"/><line class="ln" x1="181" y1="10" x2="82" y2="176"/>` + T(292, 58, 'm', 'vr') + T(292, 138, 'n', 'vr');
  const all = Object.assign({}, l1, l2); for (const k in all) s += T(P[k][0], P[k][1], all[k], 'nm');
  return svg(304, 186, s, 'Parallel lines m and n cut by a transversal');
}
function tri(a, b, c, ext) {
  let s = `<polygon class="p1" points="40,140 210,140 110,30"/>` + (ext ? `<line class="ax" x1="210" y1="140" x2="285" y2="140"/>` + T(232, 128, ext, 'nm', 'start') : '') + T(70, 132, a, 'nm') + T(112, 62, b, 'nm') + (c ? T(178, 132, c, 'nm') : '');
  return svg(300, 156, s, 'Triangle');
}
function mapping(pairs) {
  const xs = [...new Set(pairs.map(p => p[0]))], ys = [...new Set(pairs.map(p => p[1]))], yy = (i, n) => 105 - (n - 1) * 16 + i * 32 + 5;
  let s = `<ellipse class="v2" cx="70" cy="105" rx="42" ry="82"/><ellipse class="v2" cx="230" cy="105" rx="42" ry="82"/>` + T(70, 16, 'x', 'vr') + T(230, 16, 'y', 'vr');
  xs.forEach((x, i) => s += T(70, yy(i, xs.length), N(x), 'vn')); ys.forEach((y, i) => s += T(230, yy(i, ys.length), N(y), 'vn'));
  pairs.forEach(p => { const a = yy(xs.indexOf(p[0]), xs.length) - 5, b = yy(ys.indexOf(p[1]), ys.length) - 5, L = Math.hypot(118, b - a), ux = 118 / L, uy = (b - a) / L; s += `<line class="ax" x1="90" y1="${a}" x2="208" y2="${b}"/><path class="ah" d="M208 ${b}l${-9 * ux + 4 * uy} ${-9 * uy - 4 * ux}l${-8 * uy} ${8 * ux}z"/>`; });
  return svg(300, 200, s, 'Mapping diagram');
}
function scatter(pts, o = {}) { return context(Object.assign({ x1: 10, y1: 10, pts: pts.map(p => [p[0], p[1], '', 4]), label: 'Scatterplot' }, o)); }

const bank = list => r => { const b = r.p(list); return { q: b[0], c: b[1], w: b[2], why: br(b[3]) }; };
const S = {}; // skills

// ================= NUMBER (2) =================
S['2A'] = { t: 'Sets of numbers', l: ['Number sets nest inside each other: <b>natural</b> (1, 2, 3…) sit inside <b>whole</b> (add 0), inside <b>integers</b> (add negatives), inside <b>rational</b> (any fraction, so any decimal that ends or repeats).', '<b>Irrational</b> numbers sit outside all of those. Their decimals never end and never repeat, like π and √7.', 'Simplify first. √49 looks irrational, but it is just 7.'],
g(r) {
  const v = r.i(0, 2);
  if (v === 0) {
    const D = ['Natural, whole, integer, and rational', 'Whole, integer, and rational only', 'Integer and rational only', 'Rational only', 'Irrational only'];
    const s = r.i(2, 12), ns = r.p([2, 3, 5, 6, 7, 8, 10, 11, 13, 15, 17]);
    const c = r.p([[N(r.i(2, 60)), 0], [sq(s * s), 0, `${sq(s * s)} = ${s}, a counting number.`], ['0', 1], [N(-r.i(2, 40)), 2], [M + sq(s * s), 2, `${M}${sq(s * s)} = ${N(-s)}.`], [F(-r.p([1, 3, 5, 7]), r.p([2, 4, 8])), 3], [N(r.i(1, 9) + r.p([.5, .25, .7])), 3], ['0.' + r.p(['3', '6', '27', '45']) + '… (repeating)', 3, 'A repeating decimal can always be written as a fraction.'], [sq(ns), 4, `${ns} is not a perfect square, so the decimal never ends or repeats.`], [pi, 4]]);
    const R = ['It is a counting number, so it is in every one of the nested sets.', 'Zero is whole, but it is not a counting (natural) number.', 'Negative whole amounts are integers. They are not whole or natural numbers.', 'It can be written as a fraction, but it is not an integer.', 'It cannot be written as a fraction of integers.'];
    return { q: `Which list names <b>every</b> set that ${c[0]} belongs to?`, c: D[c[1]], w: r.sh(D.filter((_, i) => i !== c[1])).slice(0, 3), why: br(c[2] || '', R[c[1]]) };
  }
  if (v === 1) {
    const k = r.p(['Natural numbers', 'Whole numbers', 'Integers']);
    const bad = k === 'Integers' ? N(r.i(1, 9) + .5) : N(-r.i(2, 15));
    let g1 = r.i(1, 9), g2 = r.i(10, 30);
    const good = k === 'Integers' ? [N(-g1), N(g2)] : [N(g1), N(g2)];
    const out = [N(-(r.i(1, 9) + .25)), N(r.i(10, 19) + .75)];
    return { q: 'Which number is in the wrong place on the diagram?', fig: venn('Rational numbers', k, out, r.sh([bad, ...good])), c: bad, w: r.sh([...good, ...out]).slice(0, 3), why: br(`The inside circle holds ${k.toLowerCase()} only.`, `${bad} is rational, but it is not ${k === 'Integers' ? 'an integer' : 'a ' + k.toLowerCase().slice(0, -1)}. It belongs in the outer part.`) };
  }
  const t = ['Every integer is a rational number.', 'Every natural number is a whole number.', 'Every whole number is an integer.', 'Some rational numbers are not integers.', 'No irrational number is an integer.', 'Every natural number is a rational number.'];
  const f = ['Every rational number is an integer.', 'Every integer is a whole number.', 'Every whole number is a natural number.', 'Every square root is irrational.', 'Some numbers are both rational and irrational.', 'Every decimal is irrational.', 'Zero is a natural number and an integer.', 'Negative numbers cannot be rational.'];
  const c = r.p(t);
  return { q: 'Which statement is true?', c, w: r.sh(f).slice(0, 3), why: br('Picture the nested sets: natural is inside whole, whole is inside integers, integers are inside rational. Irrational is completely separate.', 'An inside set always belongs to the bigger set around it, but not the other way around.') };
} };
S['2B'] = { t: 'Estimating square roots and π', l: ['Find the perfect squares on each side. √52 is between √49 and √64, so it is between 7 and 8.', 'See which one it is closer to. 52 is much closer to 49, so √52 is a little more than 7 (about 7.2).', 'Know your squares up to 15² = 225.'],
g(r) {
  let n; do n = r.i(5, 224); while (Number.isInteger(Math.sqrt(n))); const v = Math.sqrt(n), k = Math.floor(v), why0 = `${k}${sup(2)} = ${k * k} and ${k + 1}${sup(2)} = ${(k + 1) ** 2}. Since ${n} is between them, ${sq(n)} is between ${k} and ${k + 1}.`;
  const m = r.i(0, 3);
  if (m === 0) return { q: `Between which two whole numbers is ${sq(n)}?`, c: `${k} and ${k + 1}`, w: [`${k - 1} and ${k}`, `${k + 1} and ${k + 2}`, [`${Math.floor(n / 2)} and ${Math.floor(n / 2) + 1}`, 'That is half of the number. A square root asks what number times itself makes it.']], why: br(why0) };
  if (m === 1) { const c = rd(v, 1); return { q: `Which is the best approximation of ${sq(n)}?`, c: N(c), w: r.sh([.4, -.4, .7, -.7, 1, -1].map(d => N(rd(c + d, 1)))).slice(0, 3), why: br(why0, `Check: ${N(c)}${sup(2)} = ${N(rd(c * c, 2))}, which is very close to ${n}.`) }; }
  if (m === 2) {
    const a = Math.max(0, k - 2), b = a + 5, L = ['P', 'Q', 'R', 'S']; let ps = [v], gd = 0;
    while (ps.length < 4 && gd++ < 200) { const x = a + .2 + r.f() * 4.6; if (ps.every(p => Math.abs(p - x) > .7)) ps.push(x); }
    if (ps.length < 4) return null; ps.sort((x, y) => x - y); const i = ps.indexOf(v);
    return { q: `Which point is closest to ${sq(n)}?`, fig: numline(a, b, ps.map((p, j) => [p, L[j]])), c: 'Point ' + L[i], w: L.filter((_, j) => j !== i).map(s => 'Point ' + s), sort: 1, why: br(why0, `${n} is ${n - k * k < (k + 1) ** 2 - n ? 'closer to ' + k * k + ', so the point is nearer to ' + k : 'closer to ' + (k + 1) ** 2 + ', so the point is nearer to ' + (k + 1)}. ${sq(n)} is about ${N(rd(v, 1))}.`) };
  }
  const a = r.i(2, 6), c = a * Math.PI;
  return { q: `Which is closest to ${a}${pi}?`, c: N(rd(c, 1)), w: [N(a * 3 - 1), N(rd(a + Math.PI, 1)), N(rd(c + 2.2, 1))], why: br(`${pi} is about 3.14, so ${a}${pi} is about ${a}${tm}3.14 = ${N(rd(a * 3.14, 2))}.`, `${a}${pi} means multiply. It does not mean add.`) };
} };
const stdForm = (dg, e) => { let s; if (e >= 0) { const z = dg.length - 1; if (e >= z) s = dg + '0'.repeat(e - z); else return (+dg.slice(0, e + 1)).toLocaleString('en-US') + '.' + dg.slice(e + 1); return s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); } return '0.' + '0'.repeat(-e - 1) + dg; };
const sci = (dg, e) => (dg.length > 1 ? dg[0] + '.' + dg.slice(1) : dg) + tm + '10' + sup(e);
S['2C'] = { t: 'Scientific notation', l: ['Scientific notation is a number from 1 up to (not including) 10, times a power of 10. 45,000 = 4.5 × 10⁴.', 'The exponent counts how many places the decimal point moved.', 'Big numbers get positive exponents. Tiny numbers (between 0 and 1) get negative exponents: 0.0032 = 3.2 × 10⁻³.'],
g(r) {
  let d; do d = String(r.i(11, 989)); while (d.endsWith('0')); const e = r.p([1, -1]) * r.i(3, 8), m = r.i(0, 2);
  const w1 = e > 0 ? `The number is big, so the exponent is positive. The point moves ${e} places.` : `The number is less than 1, so the exponent is negative. The point moves ${-e} places.`;
  if (m === 0) return { q: `Write ${stdForm(d, e)} in scientific notation.`, c: sci(d, e), w: [[sci(d, -e), 'Check the sign. Positive exponents make big numbers and negative exponents make tiny ones.'], sci(d, e + (e > 0 ? 1 : -1)), [(d.length > 2 ? d.slice(0, 2) + '.' + d.slice(2) : d) + tm + '10' + sup(e - 1), 'This has the same value, but the first number has to be less than 10.']], why: br(`Put the point after the first digit: ${d[0]}.${d.slice(1)}`, w1) };
  if (m === 1) return { q: `Write ${sci(d, e)} in standard form.`, c: stdForm(d, e), w: [[stdForm(d, -e), 'Check the sign of the exponent.'], stdForm(d, e + 1), stdForm(d, e - 1)], why: br(`Move the point ${Math.abs(e)} places to the ${e > 0 ? 'right' : 'left'} and fill with zeros.`, `${sci(d, e)} = ${stdForm(d, e)}`) };
  const g = r.i(3, 7), A = [[String(r.i(11, 39)), g + 1], [String(r.i(81, 99)), g], [String(r.i(51, 79)), g], [String(r.i(81, 98)), g - 1]].map(z => z[0].endsWith('0') ? [String(+z[0] + 1), z[1]] : z);
  return { q: 'Which number is the greatest?', c: sci(...A[0]), w: [[sci(...A[1]), 'Compare the exponents first. A bigger power of 10 wins over a bigger first number.'], sci(...A[2]), sci(...A[3])], why: br('Compare the exponents first. The largest power of 10 is the largest number.', `${sci(...A[0])} = ${stdForm(...A[0])}, but ${sci(...A[1])} = ${stdForm(...A[1])}.`) };
} };
S['2D'] = { t: 'Ordering real numbers', l: ['Turn every number into a decimal, then compare.', 'Fractions: divide the top by the bottom. Percents: move the point 2 places left. Roots: estimate, or use your calculator.', 'Negative numbers flip: −3.5 is <b>less</b> than −3.1.'],
g(r) {
  const k = r.i(1, 4), neg = r.f() < .35; let z, n; do n = r.i(k * k + 1, (k + 1) ** 2 - 1); while (Number.isInteger(Math.sqrt(n)));
  const d = r.p([3, 4, 5, 8]); let u; do u = r.i(1, d - 1); while (gcd(u, d) > 1);
  const pool = [[Math.sqrt(n), sq(n)], [k + u / d, F(k * d + u, d)], [k + r.i(1, 19) / 20, null], [k + r.i(1, 19) / 20, '%']];
  pool[2][1] = N(rd(pool[2][0], 2)); pool[3][1] = N(rd(pool[3][0] * 100, 0)) + '%'; if (k === 3 && r.f() < .5) pool[2] = [Math.PI, pi];
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) if (Math.abs(pool[i][0] - pool[j][0]) < .03) return null;
  z = pool.map(p => neg ? [-p[0], M + p[1]] : p).sort((a, b) => a[0] - b[0]); const S1 = a => a.map(p => p[1]).join(', &nbsp;');
  const sw = (i, j) => { const a = z.slice(); [a[i], a[j]] = [a[j], a[i]]; return S1(a); };
  return { q: 'Which list is in order from <b>least to greatest</b>?', c: S1(z), w: [[S1(z.slice().reverse()), 'That goes from greatest to least.'], ...r.sh([sw(0, 1), sw(1, 2), sw(2, 3), sw(0, 2)]).slice(0, 2)], why: br('Change each one to a decimal: ' + z.map(p => `${p[1]} \u2248 ${N(rd(p[0], 3))}`).join('; ') + '.', neg ? 'With negatives, the one farthest from zero is the least.' : 'Then line them up from smallest to largest.') };
} };

// ================= PROPORTIONALITY (3,4,5) =================
S['3A'] = { t: 'Similar shapes', l: ['Similar shapes have the same shape but not always the same size. Their matching sides all have the <b>same ratio</b>, called the scale factor.', 'Scale factor = new side ÷ matching old side. Multiply every old side by it.', 'Multiply, never add. Adding the same amount to each side changes the shape.'],
g(r) {
  if (r.f() < .7) {
    const k = r.p([1.5, 2, 2.5, 3, 4, .5]), a = 2 * r.i(4, 9), b = 2 * r.i(2, 7); if (a <= b) return null; const u = r.p(['cm', 'in.', 'ft']), x = b * k;
    return { q: `The two rectangles are similar. What is the value of ${X}?`, fig: rects(`${a} ${u}`, `${b} ${u}`, { t: `${N(a * k)} ${u}`, k }, 'x'), c: `${N(x)} ${u}`, w: [[`${N(b + a * k - a)} ${u}`, 'That adds the same amount. Similar shapes multiply by the same number.'], [`${N(rd(b / k, 1))} ${u}`, 'You divided by the scale factor. Which rectangle is bigger?'], `${N(x + r.p([2, 3]))} ${u}`].filter(q => !/^\u2212/.test(q[0] + q)), why: br(`Scale factor: ${N(a * k)} \u00F7 ${a} = ${N(k)}`, `Matching side: ${b}${tm}${N(k)} = ${N(x)}`) };
  }
  const [A, B, C, D, E, G] = r.p([['A', 'B', 'C', 'D', 'E', 'F'], ['J', 'K', 'L', 'P', 'Q', 'R'], ['R', 'S', 'T', 'X', 'Y', 'Z']]), f = (a, b, c, d) => `${F2(a, b)} = ${F2(c, d)}`, F2 = (a, b) => `<span class="fr"><span>${a}</span><span class="sr">/</span><span>${b}</span></span>`;
  return { q: `Triangle ${A}${B}${C} is similar to triangle ${D}${E}${G}. Which proportion must be true?`, c: f(A + B, D + E, B + C, E + G), w: [f(A + B, D + E, E + G, B + C), f(A + B, E + G, B + C, D + E), f(A + B, B + C, E + G, D + E)], why: br(`The letters are in matching order: ${A}${B} matches ${D}${E}, and ${B}${C} matches ${E}${G}.`, 'Put the same triangle on top on both sides.') };
} };
S['3B'] = { t: 'What a dilation changes', l: ['A dilation makes a shape bigger or smaller by a scale factor <i>k</i>.', 'If <i>k</i> is more than 1 it is an <b>enlargement</b>. If <i>k</i> is between 0 and 1 it is a <b>reduction</b>.', 'Angles stay the same. Side lengths and perimeter are multiplied by <i>k</i>. The new shape is similar, but not congruent (unless <i>k</i> = 1).'],
g(r) {
  const [n, d] = r.p([[2, 1], [3, 1], [5, 2], [3, 2], [1, 2], [1, 3], [3, 4], [1, 4], [4, 1]]), k = n / d, big = k > 1, m = r.i(0, 2);
  if (m === 0) return { q: `A polygon is dilated by a scale factor of ${F(n, d)} with the origin as the center. Which statement is true?`, c: `The angles stay the same and each side is ${F(n, d)} times as long.`, w: [`The angles and the sides are both multiplied by ${F(n, d)}.`, `The sides stay the same and each angle is multiplied by ${F(n, d)}.`, `The new polygon is congruent to the original.`], why: br('A dilation keeps the shape, so angles do not change.', `Every length is multiplied by the scale factor, ${F(n, d)}.`) };
  if (m === 1) { const x = d * r.i(1, 4) * 2, y = d * r.nz(-3, 3) * 2; return { q: `A dilation centered at the origin moves ${pt(x, y)} to ${pt(x * k, y * k)}. Which describes the dilation?`, c: `${big ? 'Enlargement' : 'Reduction'}, scale factor ${F(n, d)}`, w: [[`${big ? 'Reduction' : 'Enlargement'}, scale factor ${F(d, n)}`, 'You compared old to new. Use new \u00F7 old.'], `${big ? 'Reduction' : 'Enlargement'}, scale factor ${F(n, d)}`, `${big ? 'Enlargement' : 'Reduction'}, scale factor ${F(d, n)}`], why: br(`Scale factor = new \u00F7 old = ${N(x * k)} \u00F7 ${N(x)} = ${F(n, d)}`, big ? 'It is more than 1, so the shape got bigger.' : 'It is less than 1, so the shape got smaller.') }; }
  const A = r.i(35, 85), s = d * r.i(2, 6);
  return { q: `Triangle ABC has ${ang}A = ${A}${deg} and side AB = ${s} cm. It is dilated by a scale factor of ${F(n, d)}. What are ${ang}A\u2032 and A\u2032B\u2032?`, c: `${ang}A\u2032 = ${A}${deg}, A\u2032B\u2032 = ${N(s * k)} cm`, w: [[`${ang}A\u2032 = ${N(rd(A * k, 1))}${deg}, A\u2032B\u2032 = ${N(s * k)} cm`, 'Dilations never change angles.'], `${ang}A\u2032 = ${A}${deg}, A\u2032B\u2032 = ${N(rd(s / k, 1))} cm`, `${ang}A\u2032 = ${A}${deg}, A\u2032B\u2032 = ${s} cm`], why: br('Angles stay the same in a dilation.', `Lengths are multiplied: ${s}${tm}${F(n, d)} = ${N(s * k)} cm`) };
} };
S['3C'] = { t: 'Dilation rules on a graph', l: ['With the origin as the center, multiply <b>both</b> coordinates by the scale factor: (x, y) → (kx, ky).', 'Example: a scale factor of 2 moves (4, 1) to (8, 2).', 'To find the scale factor, divide a new coordinate by the old one.'],
g(r) {
  const [n, d] = r.p([[2, 1], [3, 1], [1, 2], [3, 2], [5, 2], [1, 3]]), k = n / d, R = (a, b) => `(${X}, ${Y}) \u2192 (${a}, ${b})`;
  if (r.f() < .6) {
    let v; if (d === 1) v = [[1, 1], [4, 1], [2, 3]]; else v = [[d, d], [2 * d, d], [d, 2 * d]]; const fx = r.p([1, -1]), fy = r.p([1, -1]); v = v.map(p => [p[0] * fx, p[1] * fy]); const i = r.i(1, 2), [x, y] = v[i], L = 'ABC'[i];
    return { q: `Triangle ABC is dilated by a scale factor of ${F(n, d)} centered at the origin. What are the coordinates of ${L}\u2032?`, fig: plane({ polys: [{ v, n: ['A', 'B', 'C'] }] }), c: pt(x * k, y * k), w: [[pt(rd(x + k * fx, 1), rd(y + k * fy, 1)), 'You added the scale factor. Multiply instead.'], [pt(rd(x / k, 1), rd(y / k, 1)), 'You divided. Multiply by the scale factor.'], [pt(x * k, y), 'Multiply both coordinates.']], why: br(`${L} is at ${pt(x, y)}.`, `Multiply both numbers by ${F(n, d)}: ${pt(x * k, y * k)}`) };
  }
  const x = d * r.i(2, 5), y = d * r.nz(-4, 4);
  return { q: `A figure is dilated with the origin as the center. Point ${pt(x, y)} moves to ${pt(x * k, y * k)}. Which rule describes the dilation?`, c: R(term(n, d), term(n, d, Y)), w: [R(term(d, n), term(d, n, Y)), R(X + plus(rd(x * k - x, 2)), Y + plus(rd(y * k - y, 2))), R(term(n, d), Y)], why: br(`${N(x * k)} \u00F7 ${N(x)} = ${F(n, d)}, and ${N(y * k)} \u00F7 ${N(y)} = ${F(n, d)}.`, 'A dilation multiplies both coordinates by the same number.') };
} };
S['4A'] = { t: 'Finding slope', l: ['Slope <i>m</i> = <b>rise ÷ run</b> = (change in y) ÷ (change in x).', 'On a straight line the slope is the same between <b>any</b> two points, because the slope triangles are similar.', 'Lines going up to the right are positive. Lines going down are negative.'],
g(r) {
  if (r.f() < .5) {
    const d = r.i(1, 5); let n = r.nz(-6, 6); const t = r.i(1, 3), x1 = r.i(-5, 4), y1 = r.i(-6, 6), x2 = x1 + d * t, y2 = y1 + n * t; if (Math.abs(n) === d) n = n;
    return { q: `What is the slope of the line through ${pt(x1, y1)} and ${pt(x2, y2)}?`, c: F(n, d), w: [[F(d, n), 'That is run \u00F7 rise. Put the change in y on top.'], [F(-n, d), 'Watch the signs when you subtract.'], F(n * t + 1, d * t), F(-d, n)], why: br(`Change in y: ${N(y2)} ${M} (${N(y1)}) = ${N(y2 - y1)}`, `Change in x: ${N(x2)} ${M} (${N(x1)}) = ${N(x2 - x1)}`, `Slope = ${N(y2 - y1)} \u00F7 ${N(x2 - x1)} = ${F(n, d)}`) };
  }
  const [n, d] = r.p([[1, 2], [2, 3], [3, 2], [3, 4], [2, 5], [4, 3], [5, 2]]), a = r.i(1, 2), b = a + r.i(1, 3) + 1;
  return { q: `Two slope triangles are drawn along the same straight line. The first has a rise of ${n * a} and a run of ${d * a}. The second has a run of ${d * b}. What is its rise?`, c: N(n * b), w: [[N(n * a + d * b - d * a), 'You added the same amount. The ratio has to stay the same.'], N(n * b + 1), N(d * b)].concat(N(n * b + 2)), why: br(`The slope is the same everywhere on a line: ${n * a} \u00F7 ${d * a} = ${F(n, d)}`, `Rise = ${F(n, d)}${tm}${d * b} = ${n * b}`) };
} };
const RATE = [['cost', 'dollars', 'pounds of apples', 'per pound', '$'], ['distance', 'miles', 'hours', 'per hour', 'mi'], ['water', 'gallons', 'minutes', 'per minute', 'gal'], ['pages read', 'pages', 'hours', 'per hour', 'pages'], ['pay', 'dollars', 'hours worked', 'per hour', '$']];
S['4B'] = { t: 'Unit rate is the slope', l: ['A proportional relationship makes a straight line through (0, 0).', 'Its slope is the <b>unit rate</b>: how much y goes up when x goes up by 1.', 'Fast way to read it: find y when x = 1, or divide any y by its x.'],
g(r) {
  const c = r.p(RATE), k = r.p([2, 3, 4, 5, 6, 8, 2.5, 1.5, 7.5]), U = v => c[4] === '$' ? $(v) : `${N(v)} ${c[1]}`;
  if (r.f() < .55) {
    const sy = k > 5 ? 10 : k > 2.5 ? 5 : 2, y1 = Math.ceil(k * 8 / sy) * sy, x = 4;
    return { q: `The graph shows a proportional relationship. What is the unit rate?`, fig: context({ under: 1, x1: 8, y1, sy, lab: 1, lines: [{ m: k, b: 0 }], pts: [[x, k * x, `(${x}, ${N(k * x)})`]], xl: c[2][0].toUpperCase() + c[2].slice(1), yl: c[1][0].toUpperCase() + c[1].slice(1) }), c: `${U(k)} ${c[3]}`, w: [[`${U(k * x)} ${c[3]}`, `That is the amount for ${x}, not for 1.`], [`${U(rd(1 / k, 2))} ${c[3]}`, 'That is x \u00F7 y. Use y \u00F7 x.'], `${U(k + 1)} ${c[3]}`, `${U(x)} ${c[3]}`], why: br(`Use the marked point: ${N(k * x)} \u00F7 ${x} = ${N(k)}`, 'That number is also the slope of the line.') };
  }
  const k2 = k + r.p([-1, 1, .5]), xs = [2, 4, 6];
  if (k2 <= 0) return null; const f = k > k2;
  return { q: `Store A sells trail mix for <i>y</i> = ${N(k)}<i>x</i>, where <i>x</i> is pounds and <i>y</i> is dollars. Store B's prices are in the table. Which store charges more per pound, and how much more?`, fig: tbl([['Pounds', ...xs], ['Cost at Store B', ...xs.map(x => $(x * k2))]]), c: `Store ${f ? 'A' : 'B'}, by ${$(Math.abs(k - k2))} per pound`, w: [`Store ${f ? 'B' : 'A'}, by ${$(Math.abs(k - k2))} per pound`, `Store B, by ${$(Math.abs(2 * k2 - k))} per pound`, `Store ${f ? 'A' : 'B'}, by ${$(Math.abs(k - k2) * 2)} per pound`], why: br(`Store A's unit rate is the slope: ${$(k)} per pound.`, `Store B: ${$(2 * k2)} \u00F7 2 = ${$(k2)} per pound.`, `The difference is ${$(Math.abs(k - k2))}.`) };
} };
S['4C'] = { t: 'Slope and y-intercept', l: ['The <b>y-intercept</b> is y when x = 0. It is the starting amount, where the line crosses the y-axis.', 'The <b>slope</b> is the rate of change: the change in y ÷ the change in x.', 'In a table, look for x = 0. If it is missing, use the slope to count back to it.'],
g(r) {
  const s = (m, b) => `Slope ${m}, y-intercept ${b}`;
  if (r.f() < .5) {
    const m = r.nz(-6, 8), b = r.nz(-9, 15), st = r.i(1, 3), x0 = r.p([0, st, st]), xs = [0, 1, 2, 3].map(i => x0 + i * st), y = xs.map(x => m * x + b);
    return { q: 'What are the slope and y-intercept of the line that goes with this table?', fig: tbl([[X, ...xs.map(N)], [Y, ...y.map(N)]]), c: s(N(m), N(b)), w: [[s(N(m * st), N(y[0])), 'Divide the change in y by the change in x, and find y when x is 0.'], s(N(b), N(m)), s(N(-m), N(b)), s(N(m), N(b + m))], why: br(`Slope: (${N(y[1])} ${M} ${y[0] < 0 ? `(${N(y[0])})` : N(y[0])}) \u00F7 (${xs[1]} ${M} ${xs[0]}) = ${N(m)}`, x0 ? `Go back from ${X} = ${x0}: ${N(y[0])} ${M} (${N(m)})(${x0}) = ${N(b)}` : `When ${X} = 0, ${Y} = ${N(b)}.`) };
  }
  if (r.f() < .5) {
    const [n, d] = r.p([[1, 2], [-1, 2], [2, 1], [-2, 1], [3, 2], [-3, 2], [2, 3], [-2, 3], [1, 3], [-1, 1], [3, 1]]), b = r.nz(-3, 3);
    return { q: 'What are the slope and y-intercept of this line?', fig: plane({ lines: [{ m: n / d, b }], pts: [[0, b], n * 1 + b > 6 || n + b < -6 ? [-d, b - n] : [d, b + n]] }), c: s(F(n, d), N(b)), w: [s(F(-n, d), N(b)), s(F(d, n), N(b)), s(F(n, d), N(-b))], why: br(`The line crosses the y-axis at ${N(b)}.`, `From one marked point to the other it ${n < 0 ? 'falls' : 'rises'} ${Math.abs(n)} and runs right ${d}, so the slope is ${F(n, d)}.`) };
  }
  const b = r.i(2, 12) * 5, m = r.i(2, 15), z = r.p([['A gym charges a fee to join plus the same amount each month.', 'months', 'joining fee', 'monthly charge'], ['A phone plan charges a setup fee plus the same amount for each gigabyte.', 'gigabytes', 'setup fee', 'charge per gigabyte'], ['A party place charges a room fee plus the same amount for each guest.', 'guests', 'room fee', 'charge per guest']]), xs = [2, 5, 8], a = r.f() < .5;
  return { q: `${z[0]} The table shows the total cost. What is the ${a ? z[2] : z[3]}?`, fig: tbl([[z[1][0].toUpperCase() + z[1].slice(1), ...xs], ['Total cost', ...xs.map(x => $(m * x + b))]]), c: $(a ? b : m), w: [$(a ? m : b), $(m * 3), $(m * 2 + b), $(a ? b + m : m + 1)], why: br(`From 2 to 5 is 3 more ${z[1]}, and the cost goes up ${$(3 * m)}. So each one costs ${$(m)}. That is the slope.`, `Go back to 0: ${$(2 * m + b)} ${M} 2(${$(m)}) = ${$(b)}. That is the y-intercept, the ${z[2]}.`) };
} };
S['5A'] = { t: 'Proportional: y = kx', l: ['Proportional relationships look like <b>y = kx</b>. There is no extra number added on.', '<i>k</i> is the unit rate. Find it with y ÷ x.', 'In the table, every y ÷ x gives the same answer. The graph goes through (0, 0).'],
g(r) {
  const k = r.p([3, 4, 5, 6, 7, 8, 9, 12, 2.5, 3.5, 4.5, 6.5]), h = r.i(2, 5) * (k % 1 ? 2 : 1), z = r.p([['Mia bikes', 'miles', 'hours'], ['A printer prints', 'posters', 'minutes'], ['A pump fills', 'gallons', 'minutes'], ['Leo earns', 'dollars', 'hours']]);
  const E = v => `${Y} = ${N(v)}${X}`;
  if (r.f() < .5) return { q: `${z[0]} ${N(k * h)} ${z[1]} in ${h} ${z[2]} at a constant rate. Which equation gives the number of ${z[1]}, ${Y}, in ${X} ${z[2]}?`, c: E(k), w: [[`${Y} = ${X} + ${N(k * h - h)}`, 'That adds. A constant rate multiplies.'], [E(k * h), `That is the amount for ${h} ${z[2]}, not for 1.`], [`${Y} = ${F(h * 2, k * h * 2)}${X}`, 'That is x \u00F7 y. Use y \u00F7 x.']], why: br(`Unit rate: ${N(k * h)} \u00F7 ${h} = ${N(k)} ${z[1]} for each ${z[2].slice(0, -1)}`, `So ${E(k)}.`) };
  const xs = [1, 2, 4, 5].map(v => v * (k % 1 ? 2 : 1));
  return { q: 'Which equation goes with the table?', fig: tbl([[X, ...xs], [Y, ...xs.map(x => N(x * k))]]), c: E(k), w: [`${Y} = ${X} + ${N(xs[0] * k - xs[0])}`, [E(xs[0] * k === k ? k * 2 : xs[0] * k), 'Divide y by its matching x.'], `${Y} = ${N(k)}${X} + ${xs[0]}`, E(k + 1)], why: br(`Divide y by x in every column: ${xs.map(x => `${N(x * k)} \u00F7 ${x}`).slice(0, 2).join(' and ')} both give ${N(k)}.`, `So ${E(k)}.`) };
} };
S['5B'] = { t: 'Not proportional: y = mx + b', l: ['These lines have a starting amount: <b>y = mx + b</b>. <i>m</i> is the slope and <i>b</i> is the y-intercept.', 'From a graph: read <i>b</i> where the line crosses the y-axis, then count rise over run for <i>m</i>.', 'In a story, the fee or starting amount is <i>b</i>. The "per" or "each" amount is <i>m</i>.'],
g(r) {
  if (r.f() < .6) {
    const [n, d] = r.p([[1, 2], [-1, 2], [2, 1], [-2, 1], [3, 2], [-3, 2], [2, 3], [-2, 3], [1, 3], [-1, 3], [3, 1], [-3, 1], [-1, 4], [3, 4]]), b = r.nz(-3, 3);
    return { q: 'Which equation represents the line?', fig: plane({ lines: [{ m: n / d, b }], pts: [[0, b], n + b > 6 || n + b < -6 ? [-d, b - n] : [d, b + n]] }), c: line(n, d, b), w: [[line(-n, d, b), 'Check the direction. Uphill to the right is positive.'], [line(d, n, b), 'Slope is rise \u00F7 run, not run \u00F7 rise.'], [line(n, d, -b), 'Check where the line crosses the y-axis.']], why: br(`It crosses the y-axis at ${N(b)}, so <i>b</i> = ${N(b)}.`, `It ${n < 0 ? 'falls' : 'rises'} ${Math.abs(n)} for every ${d} to the right, so <i>m</i> = ${F(n, d)}.`) };
  }
  const m = r.i(3, 15), b = r.i(4, 20) * 5, x = r.i(3, 9), z = r.p([[`A bike rental costs ${$(b)} plus ${$(m)} per hour.`, 'hours', 1], [`A skating party costs ${$(b)} plus ${$(m)} per guest.`, 'guests', 1], [`Sam has ${$(b + m * 12)} and spends ${$(m)} each week.`, 'weeks', -1]]), B = z[2] > 0 ? b : b + m * 12;
  return { q: `${z[0]} Which equation gives the ${z[2] > 0 ? 'total cost' : 'money left'}, ${Y}, after ${X} ${z[1]}?`, c: line(z[2] * m, 1, B), w: [[line(B, 1, z[2] * m), 'You swapped them. The repeating amount goes with x.'], line(-z[2] * m, 1, B), `${Y} = ${N(B + z[2] * m)}${X}`], why: br(`${$(B)} is the starting amount, so it is <i>b</i>.`, `${$(m)} ${z[2] > 0 ? 'is added' : 'is taken away'} each time, so <i>m</i> = ${N(z[2] * m)}.`) };
} };
const linPts = (r, up, noise) => { const m = (up ? 1 : -1) * (.6 + r.f() * .3), b = up ? 1 : 9; return Array.from({ length: 11 }, (_, i) => { const x = .5 + i * .85; return [x, Math.max(.3, Math.min(9.7, m * x + b + (r.f() - .5) * noise))]; }); };
const curvePts = r => { const up = r.f() < .5; return Array.from({ length: 11 }, (_, i) => { const x = .5 + i * .88, t = (x - 5) ** 2 * .36; return [x, Math.max(.3, Math.min(9.7, (up ? 1 + t : 9 - t) + (r.f() - .5) * .5))]; }); };
const cloudPts = r => { const sp = []; for (let i = 0; i < 16; i++) sp.push([.8 + (i % 4) * 2.6 + r.f() * 1.4, .8 + Math.floor(i / 4) * 2.4 + r.f() * 1.4]); return sp.map(p => [Math.min(9.6, p[0]), Math.min(9.6, p[1])]); };
S['5C'] = { t: 'Is the data linear?', l: ['Two-variable data is <b>linear</b> if the points fall close to a straight line. They do not have to be perfect.', 'In a table, check whether y changes by about the same amount for equal steps in x.', 'If the points curve, or the jumps keep growing, the data is not linear.'],
g(r) {
  if (r.f() < .5) {
    const t = r.i(0, 2), p = t === 0 ? linPts(r, r.f() < .5, 1.4) : t === 1 ? curvePts(r) : cloudPts(r), O = ['Yes, because the points fall close to a straight line.', 'No, because the points follow a curve.', 'No, because the points are scattered with no pattern.', 'Yes, because there are more than 10 points.'];
    return { q: 'Does this scatterplot suggest a linear relationship?', fig: scatter(p), c: O[t], w: O.filter((_, i) => i !== t), why: br(['Imagine laying a ruler on the points. They stay close to one straight line, even though they are not exactly on it.', 'The points make a clear pattern, but it bends. A straight line would not fit.', 'Knowing x does not help you guess y here, so there is no line to draw.'][t]) };
  }
  const P = a => a.map(p => `(${p[0]}, ${N(p[1])})`).join(', '), m = r.i(2, 6), b = r.i(1, 9), xs = [1, 2, 3, 4, 5], j = () => r.p([-.2, -.1, 0, .1, .2]);
  const c = xs.map(x => [x, rd(m * x + b + j(), 1)]), a = r.i(2, 3);
  return { q: 'Which set of data suggests a linear relationship?', c: P(c), w: [P(xs.map(x => [x, x * x + b])), P(xs.map(x => [x, a ** x])), P(xs.map((x, i) => [x, [b + 9, b + 2, b + 14, b + 1, b + 8][i]]))], why: br(`In the right answer, ${Y} goes up by about ${m} each time.`, 'In the others, the jumps keep growing or bounce around.') };
} };
S['5D'] = { t: 'Trend lines and predictions', l: ['A trend line is a straight line that runs through the middle of the data.', 'To predict, put the x-value into the trend line equation, or read it off the graph.', 'The slope tells how much y changes, on average, for each 1 of x.'],
g(r) {
  const z = r.p([['hours studied', 'test score', '', 'points'], ['age of a tree in years', 'height in feet', 'tree', 'feet'], ['number of practices', 'free throws made', '', 'free throws']]), k = r.i(0, 1);
  const m = r.i(2, 6), b = r.i(5, 40), x = r.i(6, 14);
  if (k === 0) return { q: `The trend line for some data is ${line(m, 1, b)}, where ${X} is ${z[0]} and ${Y} is ${z[1]}. What does it predict for ${Y} when ${X} = ${x}?`, c: N(m * x + b), w: [[N((m + b) * x), 'Multiply first, then add.'], [N(m + x + b), `${m}${X} means ${m} times x.`], N(m * x), N(m * x + b + m)], why: br(`${Y} = ${m}(${x}) + ${b}`, `${Y} = ${m * x} + ${b} = ${m * x + b}`) };
  const M1 = r.p([.5, 1, -.5, -1, .75]), B1 = M1 > 0 ? r.i(1, 2) : r.i(8, 9), xq = 8; const y = M1 * xq + B1; if (y < .4 || y > 9.7) return null;
  const pts = [.7, 1.4, 2.2, 3, 3.7, 4.4, 5.1, 5.8, 6.4].map(q => [q, Math.max(.3, Math.min(9.7, M1 * q + B1 + r.p([-.7, -.4, .4, .7])))]);
  return { q: `Use the trend line to predict ${Y} when ${X} = ${xq}.`, fig: scatter(pts, { lines: [{ m: M1, b: B1 }] }), c: N(y), w: r.sh([y + 2, y - 2, y + 3.5, y - 3.5, B1].filter(v => v >= 0).map(N)).slice(0, 3), why: br(`Find ${xq} on the x-axis and go straight up to the line.`, `Then read across to the y-axis: ${N(y)}.`) };
} };
S['5E'] = { t: 'Direct variation', l: ['"y varies directly with x" means <b>y = kx</b>.', 'Step 1: find <i>k</i> with y ÷ x. Step 2: multiply <i>k</i> by the new x.', 'If they give you y and want x, divide by <i>k</i>.'],
g(r) {
  const k = r.p([1.5, 2.5, 3, 4, 6, 7, 8, 9, .5, 12]), a = 2 * r.i(2, 6), b = 2 * r.i(7, 12), rev = r.f() < .4;
  const s = r.p([`${Y} varies directly with ${X}.`, `The weight of a rope varies directly with its length. ${Y} is pounds and ${X} is feet.`, `The amount earned varies directly with the hours worked. ${Y} is dollars and ${X} is hours.`]);
  if (rev) return { q: `${s} When ${X} = ${a}, ${Y} = ${N(k * a)}. What is ${X} when ${Y} = ${N(k * b)}?`, c: N(b), w: [[N(k * b * k), 'Divide by k to go from y back to x.'], [N(k * b - k * a + a), 'Direct variation multiplies. It does not add.'], N(b + 2), N(b - 2)], why: br(`<i>k</i> = ${N(k * a)} \u00F7 ${a} = ${N(k)}`, `${N(k * b)} = ${N(k)}${X}, so ${X} = ${N(k * b)} \u00F7 ${N(k)} = ${b}`) };
  return { q: `${s} When ${X} = ${a}, ${Y} = ${N(k * a)}. What is ${Y} when ${X} = ${b}?`, c: N(k * b), w: [[N(k * a + b - a), 'You added the difference. Direct variation multiplies.'], N(rd(a * b / (k * a), 1)), N(k * b + a), N(k * b - k)], why: br(`<i>k</i> = ${N(k * a)} \u00F7 ${a} = ${N(k)}`, `${Y} = ${N(k)}${tm}${b} = ${N(k * b)}`) };
} };
S['5F'] = { t: 'Proportional or not?', l: ['Proportional: the equation is y = kx, the line goes through (0, 0), and y ÷ x is always the same.', 'Not proportional: there is a "+ b" or "− b", or the line misses (0, 0).', 'Going up by equal amounts is <b>not</b> enough. Check y ÷ x.'],
g(r) {
  const v = r.i(0, 2), k = r.i(2, 9), b = r.i(1, 9);
  if (v === 0) { const w = [line(k, 1, b), line(k + 1, 1, -b), line(1, 1, k)], not = r.f() < .4; return not ? { q: 'Which equation is <b>not</b> proportional?', c: line(k, 1, b), w: [line(k, 1, 0), line(1, k, 0), line(-k, 1, 0)], why: br(`Proportional equations look like ${Y} = <i>k</i>${X}, with nothing added.`, `${line(k, 1, b)} has ${b} added, so at ${X} = 0, ${Y} is ${b} instead of 0.`) } : { q: 'Which equation shows a proportional relationship?', c: line(...r.p([[k, 1], [1, k], [3, 4]]), 0), w, why: br(`Proportional equations look like ${Y} = <i>k</i>${X}.`, 'The others have a number added or subtracted, so they miss (0, 0).') }; }
  if (v === 1) { const xs = [2, 4, 6], tb = f => tbl([[X, ...xs], [Y, ...xs.map(f)]], 'sm'); return { q: 'Which table shows a proportional relationship?', c: tb(x => N(k * x)), w: [tb(x => N(k * x + b)), tb(x => N(x + k + 1)), tb(x => N(x * x + 1))], why: br(`Divide ${Y} by ${X} in every column. In the right table you always get ${k}.`, 'In the others, the answers change from column to column.') }; }
  const p = r.f() < .5, m = r.p([.5, 1, 1.5]), B = p ? 0 : r.i(1, 3), O = ['Proportional, because it is a straight line through (0, 0).', 'Proportional, because every straight line is proportional.', 'Not proportional, because the line does not go through (0, 0).', 'Not proportional, because the line goes up.'];
  return { q: 'Is the relationship in the graph proportional?', fig: context({ x1: 8, y1: m > 1 ? 16 : 12, sy: 2, lab: 1, lines: [{ m, b: B }], xl: 'x', yl: 'y' }), c: p ? O[0] : O[2], w: O.filter(o => o !== (p ? O[0] : O[2])), why: br('Check two things: is it a straight line, and does it go through (0, 0)?', p ? 'This one does both.' : `This one is straight, but it crosses the y-axis at ${B}.`) };
} };
S['5G'] = { t: 'What is a function?', l: ['A <b>function</b> gives each input (x) exactly <b>one</b> output (y).', 'If the same x shows up with two different y-values, it is not a function.', 'Two different x-values may share a y. That is still a function.'],
g(r) {
  const P = a => a.map(p => pt(...p)).join(', '), nums = () => r.sh([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const fn = () => { const x = nums(), y = nums(); return r.sh([[x[0], y[0]], [x[1], y[1]], [x[2], y[0]], [x[3], y[2]]]); }, non = () => { const x = nums(), y = nums(); return r.sh([[x[0], y[0]], [x[0], y[1]], [x[1], y[2]], [x[2], y[3]]]); };
  const v = r.i(0, 3);
  if (v === 0) { const c = non(), d = c.find((p, i) => c.some((q, j) => j !== i && q[0] === p[0])); return { q: 'Which set of ordered pairs is <b>not</b> a function?', c: P(c), w: [P(fn()), P(fn()), P(fn())], why: br(`Look for a repeated x. Here ${X} = ${N(d[0])} has two different outputs.`, 'Repeated y-values are fine.') }; }
  if (v === 1) { return { q: 'Which set of ordered pairs <b>is</b> a function?', c: P(fn()), w: [P(non()), P(non()), P(non())], why: br('Every x-value appears only once, so each input has one output.', 'Each of the others uses the same x twice with different y-values.') }; }
  if (v === 2) { const c = r.f() < .5, p = c ? fn() : non(), O = ['Yes. Each x goes to exactly one y.', 'Yes. Each y comes from only one x.', 'No. One x goes to two different y-values.', 'No. Two x-values go to the same y.']; const a = c ? 0 : 2; if (c) return { q: 'Does this mapping show a function?', fig: mapping(p), c: O[0], w: [O[2], O[3], 'No. There are more x-values than y-values.'], why: br('Follow the arrows from each x. Each one has only one arrow leaving it.', 'Two arrows landing on the same y is allowed.') }; return { q: 'Does this mapping show a function?', fig: mapping(p), c: O[a], w: ['Yes. Every x has an arrow.', 'Yes. Every y has an arrow.', O[3]], why: br('Follow the arrows from each x. One x has two arrows leaving it, so that input has two outputs.') }; }
  const f = fn(), used = r.p(f), free = nums().find(x => !f.some(p => p[0] === x)), y2 = nums().find(y => y !== used[1]), w = f.filter(p => p !== used).slice(0, 0); let xs = nums().filter(x => !f.some(p => p[0] === x));
  return { q: `This set is a function: ${P(f)}. Which pair could you add so that it is <b>no longer</b> a function?`, c: pt(used[0], y2), w: [pt(xs[0], used[1]), pt(xs[1], nums()[0]), pt(xs[2], nums()[1])], why: br(`${X} = ${N(used[0])} is already used with ${Y} = ${N(used[1])}.`, `Adding ${pt(used[0], y2)} gives that x two different outputs.`) };
} };
S['5H'] = { t: 'Proportional functions in real life', l: ['Ask: "If I have zero of x, do I have zero of y?" If yes, and the rate never changes, it is proportional.', 'A fee, a head start or money already saved makes it <b>non-proportional</b>.', 'A price that changes after a certain amount is not proportional either.'],
g(r) {
  const a = r.i(2, 9), b = r.i(5, 30);
  const p = [`A store sells ribbon for ${$(a)} per yard.`, `A car travels at a steady ${b + 30} miles per hour.`, `A machine makes ${b} toys every minute.`, `Beads cost ${$(a * 2)} per bag, with no other charges.`, `A faucet drips ${a} cups of water every hour into an empty bucket.`, `Nora earns ${$(a + 7)} for each hour she works.`];
  const n = [`A taxi charges ${$(a)} plus ${$(2)} per mile.`, `A plant is ${b} inches tall and grows ${a} inches each month.`, `Eli has ${$(b)} saved and adds ${$(a)} every week.`, `A gym charges a ${$(b)} joining fee and ${$(a + 10)} each month.`, `A candle is ${b + 5} centimeters tall and burns down 1 centimeter each hour.`, `A plumber charges ${$(b + 40)} to visit plus ${$(a + 30)} per hour.`, `A pool already has ${b * 10} gallons in it and fills at ${a} gallons per minute.`];
  const f = r.f() < .6, c = r.p(f ? p : n);
  return { q: f ? 'Which situation is a <b>proportional</b> function?' : 'Which situation is a <b>non-proportional</b> function?', c, w: r.sh(f ? n : p).slice(0, 3), why: br(f ? 'It starts at zero and goes up at one steady rate, so it is y = kx.' : 'It has a starting amount before anything is added or taken away, so it is y = mx + b and misses (0, 0).') };
} };
S['5I'] = { t: 'Writing y = mx + b', l: ['Find the slope first: change in y ÷ change in x.', 'Then find <i>b</i>. Put one point into y = mx + b and solve.', 'Test your equation with a second point before you choose.'],
g(r) {
  const m = r.nz(-5, 7), b = r.nz(-9, 12), v = r.i(0, 2);
  const w = [[line(b, 1, m), 'You swapped the slope and the y-intercept.'], line(-m, 1, b), line(m, 1, -b), line(m, 1, b + m)];
  if (v === 0) { const xs = [1, 2, 3, 4].map(i => i * r.p([1]) + 0), y = xs.map(x => m * x + b); return { q: 'Which equation goes with the table?', fig: tbl([[X, ...xs], [Y, ...y.map(N)]]), c: line(m, 1, b), w: [[line(m, 1, y[0]), 'That is y when x is 1, not when x is 0.'], ...w], why: br(`${Y} changes by ${N(m)} each time ${X} goes up 1, so <i>m</i> = ${N(m)}.`, `Go back one step to ${X} = 0: ${N(y[0])} ${M} (${N(m)}) = ${N(b)}, so <i>b</i> = ${N(b)}.`) }; }
  if (v === 1) { const x1 = r.i(1, 3), x2 = x1 + r.i(2, 4); return { q: `A line passes through ${pt(x1, m * x1 + b)} and ${pt(x2, m * x2 + b)}. What is its equation?`, c: line(m, 1, b), w, why: br(`<i>m</i> = (${N(m * x2 + b)} ${M} (${N(m * x1 + b)})) \u00F7 (${x2} ${M} ${x1}) = ${N(m)}`, `<i>b</i> = ${N(m * x1 + b)} ${M} (${N(m)})(${x1}) = ${N(b)}`) }; }
  const h = r.i(2, 8), c0 = r.i(3, 15) * 2, t1 = 2, t2 = r.i(5, 8);
  return { q: `A candle burns at a steady rate. It is ${c0 + h * 8 - h * t1} millimeters tall after ${t1} hours and ${c0 + h * 8 - h * t2} millimeters tall after ${t2} hours. Which equation gives its height, ${Y}, after ${X} hours?`, c: line(-h, 1, c0 + h * 8), w: [[line(h, 1, c0 + h * 8), 'The candle is getting shorter, so the slope is negative.'], [line(-h, 1, c0 + h * 8 - h * t1), `That is the height after ${t1} hours, not at the start.`], line(-(h * (t2 - t1)), 1, c0 + h * 8)], why: br(`It loses ${h * (t2 - t1)} millimeters in ${t2 - t1} hours, which is ${h} each hour. So <i>m</i> = ${N(-h)}.`, `Go back ${t1} hours to the start: ${c0 + h * 8 - h * t1} + ${h * t1} = ${c0 + h * 8}.`) };
} };

// ================= EXPRESSIONS, EQUATIONS (6,7,8,9) =================
S['6A'] = { t: 'Why V = Bh works', l: ['<b>B</b> (capital) is the <b>area of the base</b>, not a side length. <i>h</i> is the height.', 'A cylinder is like a stack of circles. One layer has area B = πr², and the stack is <i>h</i> tall.', 'So V = Bh = πr²h.'],
g(r) {
  const v = r.i(0, 3), B = r.i(6, 40), h = r.i(3, 15), R = r.i(2, 9);
  if (v === 0) return { q: `The base of a cylinder has an area of ${B} square inches. The cylinder is ${h} inches tall. What is its volume?`, c: `${N(B * h)} in.${sup(3)}`, w: [[`${N(rd(Math.PI * B * h))} in.${sup(3)}`, `${pi} is already part of the base area.`], [`${N(B * B * h)} in.${sup(3)}`, 'B is already an area, so do not square it.'], `${N(rd(B * h / 3, 1))} in.${sup(3)}`, `${N(B + h)} in.${sup(3)}`], why: br(`V = Bh = ${B}${tm}${h} = ${N(B * h)} cubic inches`) };
  if (v === 1) return { q: `In the formula V = Bh, what does B equal for a cylinder with a radius of ${R} cm?`, c: `${R * R}${pi} cm${sup(2)}`, w: [[`${2 * R}${pi} cm`, 'That is the distance around the circle. B is its area.'], `${R} cm`, `${2 * R} cm`, `${R}${pi} cm${sup(2)}`], why: br(`B is the area of the circle on the bottom: ${pi}r${sup(2)}`, `${pi}(${R})${sup(2)} = ${R * R}${pi} square centimeters`) };
  if (v === 2) return { q: `A cylinder has a volume of ${N(B * h)} cubic feet and a base area of ${B} square feet. How tall is it?`, c: `${h} ft`, w: [`${N(B * h - B)} ft`, `${N(B * B * h)} ft`, `${h * 3} ft`, `${h + 2} ft`], why: br(`V = Bh, so ${N(B * h)} = ${B}h`, `h = ${N(B * h)} \u00F7 ${B} = ${h} feet`) };
  return { q: `A cylinder's height is ${r.p(['doubled', 'tripled'])} while its base stays the same. What happens to its volume?`.replace(/(doubled|tripled)/, m => (R % 2 ? 'doubled' : 'tripled')), c: R % 2 ? 'It doubles.' : 'It triples.', w: [R % 2 ? 'It is multiplied by 4.' : 'It is multiplied by 9.', 'It stays the same.', R % 2 ? 'It is multiplied by 8.' : 'It is multiplied by 27.'], why: br(`V = Bh. The base area B has not changed, so the volume grows exactly as much as the height does.`) };
} };
S['6B'] = { t: 'Cones and cylinders', l: ['A cone holds exactly <b>one third</b> of a cylinder with the same base and height.', 'Cylinder: V = Bh. Cone: V = ⅓Bh.', 'Cone to cylinder: times 3. Cylinder to cone: divide by 3.'],
g(r) {
  const c = r.i(8, 90), v = r.i(0, 2), u = r.p(['cm', 'in.', 'ft']) + sup(3);
  if (v === 0) return { q: `A cylinder has a volume of ${N(3 * c)} ${u}. A cone has the same base and height. What is the cone's volume?`, c: `${c} ${u}`, w: [[`${N(9 * c)} ${u}`, 'The cone is smaller, so divide.'], `${N(3 * c / 2)} ${u}`, `${N(3 * c - 3)} ${u}`, `${N(2 * c)} ${u}`], why: br(`The cone is one third of the cylinder: ${N(3 * c)} \u00F7 3 = ${c}`) };
  if (v === 1) return { q: `A cone has a volume of ${c} ${u}. A cylinder has the same base and height. What is the cylinder's volume?`, c: `${N(3 * c)} ${u}`, w: [[`${N(rd(c / 3, 1))} ${u}`, 'The cylinder is bigger, so multiply.'], `${N(2 * c)} ${u}`, `${N(c + 3)} ${u}`], why: br(`The cylinder is 3 times the cone: ${c}${tm}3 = ${N(3 * c)}`) };
  const n = r.i(2, 5);
  return { q: `A cone-shaped cup and a cylinder have the same base and height. How many full cones of water does it take to fill ${n} of the cylinders?`, c: `${3 * n}`, w: [`${n}`, `${n + 3}`, `${2 * n}`], why: br('It takes 3 cones to fill one cylinder.', `3${tm}${n} = ${3 * n}`) };
} };
S['6C'] = { t: 'Why the Pythagorean theorem works', l: ['Draw a square on each side of a right triangle. The two smaller squares together have the <b>same area</b> as the biggest one.', 'That is all a² + b² = c² means. The <i>c</i> side is the hypotenuse, across from the right angle.', 'If you know two of the areas, add or subtract to find the third.'],
g(r) {
  const [a, b, c] = r.p([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25]]), v = r.i(0, 2);
  if (v === 0) return { q: 'The picture shows a square on each side of a right triangle. What is the area of the largest square?', fig: squares(b * b, a * a, '?'), c: `${c * c} square units`, w: [[`${c} square units`, 'That is the side length. The question asks for the area.'], `${(a + b) ** 2} square units`, `${b * b - a * a} square units`], why: br(`Add the two smaller areas: ${a * a} + ${b * b} = ${c * c}`) };
  if (v === 1) return { q: 'The picture shows a square on each side of a right triangle. What is the area of the unlabeled square?', fig: squares(b * b, '?', c * c), c: `${a * a} square units`, w: [[`${b * b + c * c} square units`, 'The biggest square already has the total. Subtract.'], `${a} square units`, `${c - b} square units`], why: br(`The small squares add up to the big one, so subtract: ${c * c} ${M} ${b * b} = ${a * a}`) };
  return { q: `A right triangle has legs <i>a</i> and <i>b</i> and hypotenuse <i>c</i>. Squares drawn on the legs have areas of ${a * a} and ${b * b}. How long is the <b>hypotenuse</b>?`, c: `${c}`, w: [[`${c * c}`, 'That is the area of the big square. Take the square root to get the side.'], `${a + b}`, `${b - a}`], why: br(`Area of the big square: ${a * a} + ${b * b} = ${c * c}`, `Side length: ${sq(c * c)} = ${c}`) };
} };
S['7A'] = { t: 'Volume of cylinders, cones and spheres', l: ['Cylinder: V = πr²h. Cone: V = ⅓πr²h. Sphere: V = 4/3 πr³. All three are on the formula sheet.', '<b>Check radius or diameter.</b> If they give the diameter, cut it in half first.', 'Use the π key on your calculator and round only at the end.'],
g(r) {
  const k = r.p(['cylinder', 'cone', 'sphere']), R = r.i(2, 9), h = r.i(4, 15), dia = r.f() < .55, big = r.f() < .5, u = big ? 'ft' : r.p(['in.', 'cm']), f = (q, H) => k === 'cylinder' ? Math.PI * q * q * H : k === 'cone' ? Math.PI * q * q * H / 3 : 4 / 3 * Math.PI * q ** 3, V = x => `${N(rd(x))} ${u}${sup(3)}`;
  const nm = { cylinder: ['A can is shaped like a cylinder.', 'A round water tank is a cylinder.'], cone: ['A candle is shaped like a cone.', 'A pile of sand is shaped like a cone.'], sphere: ['A ball is shaped like a sphere.', 'A round balloon at a parade is a sphere.'] }[k];
  const w = [[V(f(2 * R, h)), 'That uses the diameter as the radius. Cut the diameter in half.']];
  if (k === 'cylinder') w.push([V(2 * Math.PI * R * h), 'That is the side area. Volume uses r\u00B2.'], V(f(R, h) / 3)); if (k === 'cone') w.push([V(f(R, h) * 3), 'Do not forget the \u2153 for a cone.'], V(f(R, h) * 2)); if (k === 'sphere') w.push([V(4 * Math.PI * R * R), 'That has r\u00B2. A sphere\u2019s volume uses r\u00B3.'], V(Math.PI * R ** 3));
  return { q: `${nm[big ? 1 : 0]} It has a ${dia ? `diameter of ${2 * R}` : `radius of ${R}`} ${u}${k === 'sphere' ? '' : ` and a height of ${h} ${u}`} What is its volume, to the nearest whole number?`.replace(/([a-z])( What is)/, '$1.$2'), fig: solid(k, dia ? 'r = ?' : `${R} ${u}`, `${h} ${u}`), c: V(f(R, h)), w, why: br(dia ? `The radius is half the diameter: ${2 * R} \u00F7 2 = ${R}` : `The radius is ${R}.`, k === 'cylinder' ? `V = ${pi}(${R})${sup(2)}(${h}) \u2248 ${N(rd(f(R, h)))}` : k === 'cone' ? `V = ${F(1, 3)}${pi}(${R})${sup(2)}(${h}) \u2248 ${N(rd(f(R, h)))}` : `V = ${F(4, 3)}${pi}(${R})${sup(3)} \u2248 ${N(rd(f(R)))}`) };
} };
S['7B'] = { t: 'Surface area', l: ['<b>Lateral</b> area is just the sides. <b>Total</b> area is the sides plus both bases.', 'Prism: lateral = Ph and total = Ph + 2B, where P is the distance around the base and B is the base area.', 'Cylinder: lateral = 2πrh and total = 2πrh + 2πr².'],
g(r) {
  const v = r.i(0, 2), tot = r.f() < .55, u = r.p(['in.', 'cm', 'ft']), A = x => `${N(rd(x))} ${u}${sup(2)}`, wd = tot ? 'total' : 'lateral', flip = 'That is the ' + (tot ? 'lateral' : 'total') + ' area. ' + (tot ? 'Add the two bases.' : 'Leave out the two bases.');
  if (v === 0) { const l = r.i(4, 12), w = r.i(2, 8), h = r.i(3, 12); if (l === w) return null; const P = 2 * (l + w), L = P * h, t = L + 2 * l * w; return { q: `What is the ${wd} surface area of this rectangular prism, using the bottom as the base?`, fig: box(`${l} ${u}`, `${w} ${u}`, `${h} ${u}`), c: A(tot ? t : L), w: [[A(tot ? L : t), flip], [A(l * w * h), 'That is the volume.'], A(L + l * w), A(L / 2)], why: br(`Distance around the base: P = 2(${l} + ${w}) = ${P}`, `Lateral: Ph = ${P}${tm}${h} = ${N(L)}`, tot ? `Two bases: 2${tm}${l}${tm}${w} = ${2 * l * w}. Total: ${N(L)} + ${2 * l * w} = ${N(t)}` : 'Lateral means sides only, so stop there.') }; }
  if (v === 1) { const R = r.i(2, 8), h = r.i(4, 14), L = 2 * Math.PI * R * h, t = L + 2 * Math.PI * R * R; return { q: `What is the ${wd} surface area of this cylinder, to the nearest whole number?`, fig: solid('cylinder', `${R} ${u}`, `${h} ${u}`), c: A(tot ? t : L), w: [[A(tot ? L : t), flip], [A(Math.PI * R * R * h), 'That is the volume.'], [A(L + Math.PI * R * R), 'There are two circles, top and bottom.'], A(L / 2)], why: br(`Lateral: 2${pi}(${R})(${h}) \u2248 ${N(rd(L, 1))}`, tot ? `Two circles: 2${pi}(${R})${sup(2)} \u2248 ${N(rd(2 * Math.PI * R * R, 1))}. Total \u2248 ${N(rd(t))}` : 'Lateral means the curved side only.') }; }
  const [a, b, c] = r.p([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]), h = r.i(5, 14), P = a + b + c, L = P * h, t = L + a * b;
  return { q: `A triangular prism is ${h} ${u} long. Its bases are right triangles with sides ${a}, ${b}, and ${c} ${u} What is its ${wd} surface area?`.replace(/(cm|ft) What/, '$1. What'), c: A(tot ? t : L), w: [[A(tot ? L : t), flip], [A(a * b * h / 2), 'That is the volume.'], [A(L + a * b / 2), 'There are two triangle bases.'], A(L + 2 * a * b)], why: br(`Distance around the triangle: ${a} + ${b} + ${c} = ${P}`, `Lateral: ${P}${tm}${h} = ${N(L)}`, tot ? `Each triangle is ${F(1, 2)}(${a})(${b}) = ${N(a * b / 2)}, so two are ${a * b}. Total: ${N(L + a * b)}` : 'Lateral means the three rectangles only.') };
} };
S['7C'] = { t: 'Using the Pythagorean theorem', l: ['Finding the <b>hypotenuse</b> (longest side): add the squares, then take the square root.', 'Finding a <b>leg</b>: subtract the squares, then take the square root.', 'To test for a right triangle, check that the two smaller squares add up to the biggest square.'],
g(r) {
  const v = r.i(0, 3), one = x => N(rd(x, 1));
  if (v === 0) { const a = r.i(3, 14), b = r.i(4, 15), c = Math.hypot(a, b); return { q: `What is the length of the hypotenuse, to the nearest tenth?`, fig: rtri(a, b, '?'), c: one(c), w: [[N(a + b), 'You added the sides. Square them first.'], [N(a * a + b * b), 'Take the square root at the end.'], one(Math.sqrt(Math.abs(b * b - a * a) || 3)), one(c + 1.5)], why: br(`${a}${sup(2)} + ${b}${sup(2)} = ${a * a} + ${b * b} = ${a * a + b * b}`, `${sq(a * a + b * b)} ${Number.isInteger(c) ? '=' : '\u2248'} ${one(c)}`) }; }
  if (v === 1) { const a = r.i(3, 12), c = a + r.i(2, 9), b = Math.sqrt(c * c - a * a), z = r.p([[`A ${c}-foot ladder leans on a wall. Its bottom is ${a} feet from the wall. How high up the wall does it reach, to the nearest tenth?`, ' ft'], [`A ramp is ${c} feet long and covers ${a} feet along the ground. How high does it rise, to the nearest tenth?`, ' ft'], [`One leg of a right triangle is ${a} cm and the hypotenuse is ${c} cm. How long is the other leg, to the nearest tenth?`, ' cm']]); return { q: z[0], c: one(b) + z[1], w: [[one(Math.hypot(a, c)) + z[1], `The ${c} side is the hypotenuse, so subtract instead of adding.`], N(c - a) + z[1], one(b + 1.4) + z[1], one(b / 2) + z[1]], why: br(`The hypotenuse is ${c}, so subtract: ${c * c} ${M} ${a * a} = ${c * c - a * a}`, `${sq(c * c - a * a)} ${Number.isInteger(b) ? '=' : '\u2248'} ${one(b)}`) }; }
  if (v === 2) { const t = r.p([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]]), k = t[0] < 6 ? r.i(1, 4) : 1, c = t.map(x => x * k), S3 = a => a.join(', '); const bad = []; let gd = 0; while (bad.length < 3 && gd++ < 99) { const a = r.i(4, 15), b = a + r.i(1, 8), d = b + r.i(1, 6); if (a + b > d && a * a + b * b !== d * d) bad.push(S3([a, b, d])); } return { q: 'Which side lengths make a right triangle?', c: S3(c), w: bad, why: br(`Test the biggest number: ${c[0]}${sup(2)} + ${c[1]}${sup(2)} = ${c[0] ** 2} + ${c[1] ** 2} = ${c[0] ** 2 + c[1] ** 2}`, `${c[2]}${sup(2)} = ${c[2] ** 2}. They match, so it is a right triangle.`) }; }
  const a = r.i(3, 12), b = r.i(5, 16), c = Math.hypot(a, b); return { q: `Ruth walks ${a} blocks north, then ${b} blocks east. What is the straight-line distance back to where she started, to the nearest tenth?`, c: one(c) + ' blocks', w: [[N(a + b) + ' blocks', 'That is the distance she walked, not the shortcut.'], one(Math.sqrt(a + b)) + ' blocks', one(c + 2) + ' blocks', N(Math.abs(b - a) || 1) + ' blocks'], why: br('North and east make a right angle, so the way straight back is the hypotenuse.', `${sq(a * a + b * b)} ${Number.isInteger(c) ? '=' : '\u2248'} ${one(c)}`) };
} };
S['7D'] = { t: 'Distance between two points', l: ['Draw a right triangle on the graph. One leg goes across and the other goes up or down.', 'Subtract the x-values for one leg and the y-values for the other.', 'Then use a² + b² = c². The distance is the hypotenuse.'],
g(r) {
  const T3 = r.f() < .5, [dx, dy] = T3 ? r.p([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]]) : [r.i(2, 9), r.i(2, 9)], sx = r.p([1, -1]), sy = r.p([1, -1]);
  let x1 = r.i(-5, 5), y1 = r.i(-5, 5); const x2 = x1 + sx * dx, y2 = y1 + sy * dy, fits = [x1, x2, y1, y2].every(q => Math.abs(q) <= 6), c = Math.hypot(dx, dy), one = x => N(rd(x, 1));
  return { q: `What is the distance between ${pt(x1, y1)} and ${pt(x2, y2)}${Number.isInteger(c) ? '' : ', to the nearest tenth'}?`, fig: fits ? plane({ pts: [[x1, y1, 'A'], [x2, y2, 'B']] }) : '', c: `${one(c)} units`, w: [[`${dx + dy} units`, 'That is across plus up. Use the Pythagorean theorem for the straight line.'], [`${dx * dx + dy * dy} units`, 'Take the square root at the end.'], `${one(Math.hypot(x1 + x2, y1 + y2))} units`, `${one(c + 1.6)} units`], why: br(`Across: ${dx}. Up or down: ${dy}.`, `${dx}${sup(2)} + ${dy}${sup(2)} = ${dx * dx + dy * dy}`, `${sq(dx * dx + dy * dy)} ${Number.isInteger(c) ? '=' : '\u2248'} ${one(c)}`) };
} };
const PLAN = [['Gym A', 'Gym B', 'joining fee', 'month', 'months'], ['Bowling Place A', 'Bowling Place B', 'shoe rental', 'game', 'games'], ['Print Shop A', 'Print Shop B', 'setup fee', 'shirt', 'shirts'], ['Bike Rental A', 'Bike Rental B', 'helmet fee', 'hour', 'hours']];
S['8A'] = { t: 'Writing equations and inequalities', l: ['Write one expression for each side of the story, then connect them.', '"The same" or "equal" is =. "Less than" is &lt;. "At most" is ≤. "At least" is ≥.', 'The amount that repeats ("per", "each", "every") goes with <i>x</i>. A one-time amount stands alone.'],
g(r) {
  const p = r.p(PLAN), m1 = r.i(3, 12), m2 = m1 + r.i(1, 6), b1 = r.i(8, 30), b2 = r.i(1, 7), v = r.i(0, 2);
  const L = side(m1, b1), Rr = side(m2, b2), s = `${p[0]} charges a ${$(b1)} ${p[2]} plus ${$(m1)} per ${p[3]}. ${p[1]} charges a ${$(b2)} ${p[2]} plus ${$(m2)} per ${p[3]}.`;
  if (v < 2) { const o = v ? '&lt;' : '='; return { q: `${s} Which ${v ? 'inequality shows when ' + p[0] + ' costs <b>less</b> than ' + p[1] : 'equation can be used to find the number of ' + p[4] + ', ' + X + ', when the costs are the same'}?`, c: `${L} ${o} ${Rr}`, w: [[`${side(b1, m1)} ${o} ${side(b2, m2)}`, 'You swapped them. The "per" amount goes with x.'], v ? [`${L} &gt; ${Rr}`, 'That says it costs more.'] : `${side(m1, -b1)} = ${side(m2, -b2)}`, `${side(m1, b2)} ${o} ${side(m2, b1)}`], why: br(`${p[0]}: ${L}`, `${p[1]}: ${Rr}`, v ? 'Costs less means the first one is smaller: use &lt;.' : 'The same cost means they are equal.') }; }
  const a = r.i(2, 6) * 10, k = r.i(2, 9), a2 = a + r.i(2, 9) * 10, k2 = r.i(2, 9);
  return { q: `Tank A has ${a} gallons and gains ${k} gallons each minute. Tank B has ${a2} gallons and loses ${k2} gallons each minute. Which equation finds the number of minutes, ${X}, until they hold the same amount?`, c: `${a} + ${k}${X} = ${a2} ${M} ${k2}${X}`, w: [`${a} + ${k}${X} = ${a2} + ${k2}${X}`, `${a} ${M} ${k}${X} = ${a2} + ${k2}${X}`, `${a + k}${X} = ${a2 - k2}${X}`], why: br(`Tank A starts at ${a} and goes up: ${a} + ${k}${X}`, `Tank B starts at ${a2} and goes down: ${a2} ${M} ${k2}${X}`) };
} };
S['8B'] = { t: 'Matching a story to an equation', l: ['Read each side of the equation on its own.', 'The number alone is a starting amount or a one-time fee. The number with <i>x</i> repeats.', 'A plus sign means it grows. A minus sign means it shrinks or gets spent.'],
g(r) {
  const m1 = r.i(2, 6), m2 = m1 + r.i(1, 5), b1 = r.i(20, 40), b2 = r.i(3, 15), v = r.f() < .3, [A, B] = r.p([['Ava', 'Ben'], ['Kira', 'Max'], ['Lily', 'Omar']]);
  const st = (a, x, b, y, s1 = 'saves', s2 = 'saves') => `${A} has ${$(a)} and ${s1} ${$(x)} each week. ${B} has ${$(b)} and ${s2} ${$(y)} each week.`;
  const q = v ? `${b1} + ${m1}${X} &gt; ${b2} + ${m2}${X}` : `${b1} + ${m1}${X} = ${b2} + ${m2}${X}`, e = v ? ` When does ${A} have more than ${B}?` : ' When do they have the same amount?';
  return { q: `Which problem can be solved with ${q}?`, c: st(b1, m1, b2, m2) + e, w: [[st(m1, b1, m2, b2) + e, 'The starting amounts and weekly amounts are switched.'], [st(b1, m1, b2, m2, 'spends') + e, 'Spending would be a minus sign.'], v ? [st(b1, m1, b2, m2) + ` When does ${A} have less than ${B}?`, 'Check which way the sign points.'] : [st(b1, m2, b2, m1) + e, 'Each weekly amount is with the wrong person.']], why: br(`Left side: start with ${$(b1)} and add ${$(m1)} each week.`, `Right side: start with ${$(b2)} and add ${$(m2)} each week.`, v ? `The sign says ${A}'s side is greater.` : 'The equal sign asks when the two amounts match.') };
} };
S['8C'] = { t: 'Solving equations with x on both sides', l: ['Goal: get all the <i>x</i> terms on one side and all the plain numbers on the other.', 'Subtract the smaller <i>x</i> term from both sides. Then undo the adding, then undo the multiplying.', 'Put your answer back into both sides. They should match.'],
g(r) {
  const v = r.i(0, 3), x = r.nz(-8, 12);
  if (v <= 1) { let a = r.i(2, 9), c = r.i(-4, 8); if (a === c || !c) return null; const b = r.nz(-15, 15), d = a * x + b - c * x; if (!d || Math.abs(d) > 70) return null; const k = a - c, fl = k < 0; return { q: `Solve: &nbsp;${side(a, b)} = ${side(c, d)}`, c: `${X} = ${N(x)}`, w: [[`${X} = ${N(-x)}`, 'Check your signs.'], [`${X} = ${F(d - b, a + c || 1)}`, 'Subtract the x terms when you move one across.'], [`${X} = ${F(d + b, k)}`, 'Do the opposite when you move the plain number.'], `${X} = ${N(x + 2)}`], why: br(fl ? `Subtract ${term(a)} from both sides: ${N(b)} = ${side(-k, d)}` : `${c < 0 ? 'Add ' + term(-c) + ' to' : 'Subtract ' + term(c) + ' from'} both sides: ${side(k, b)} = ${N(d)}`, fl ? `Move the ${N(d)}: ${N(b - d)} = ${term(-k)}` : `Move the ${N(b)}: ${term(k)} = ${N(d - b)}`, `${X} = ${N(x)}`) }; }
  if (v === 2) { const a = r.i(2, 6), p = r.nz(-6, 6), c = r.i(1, 8); if (a === c) return null; const d = a * (x + p) - c * x; if (!d || Math.abs(d) > 70) return null; return { q: `Solve: &nbsp;${a}(${side(1, p)}) = ${side(c, d)}`, c: `${X} = ${N(x)}`, w: [[`${X} = ${F(d - p, a - c)}`, `Multiply ${a} by both terms in the parentheses.`], `${X} = ${N(-x)}`, `${X} = ${N(x + 1)}`, `${X} = ${N(x - 3)}`], why: br(`Distribute: ${side(a, a * p)} = ${side(c, d)}`, `Get ${X} on one side: ${a > c ? `${term(a - c)} = ${N(d - a * p)}` : `${N(a * p - d)} = ${term(c - a)}`}`, `${X} = ${N(x)}`) }; }
  const a = r.p([1.5, 2.5, 3.5, .5, .75, 1.25]), c = r.p([.25, .5, 1, 2]), X4 = 4 * r.i(1, 5); if (a <= c) return null; const b = r.i(1, 12), d = (a - c) * X4 + b, sd = (q, b) => (q === 1 ? '' : N(q)) + X + plus(b);
  return { q: `Solve: &nbsp;${sd(a, b)} = ${sd(c, d)}`, c: `${X} = ${X4}`, w: [`${X} = ${N(rd((d - b) / (a + c), 2))}`, `${X} = ${N(rd((d + b) / (a - c), 2))}`, `${X} = ${N(rd((d - b) * (a - c), 2))}`, `${X} = ${X4 + 2}`], why: br(`Subtract ${sd(c, 0)} from both sides: ${sd(a - c, b)} = ${N(d)}`, `Subtract ${b}: ${sd(a - c, 0)} = ${N(d - b)}`, `Divide by ${N(a - c)}: ${X} = ${X4}`) };
} };
S['8D'] = { t: 'Angles in triangles and parallel lines', l: ['The three angles in a triangle add to 180°. An <b>exterior</b> angle equals the two inside angles farthest from it, added together.', 'When a line crosses two parallel lines, only two sizes of angle appear. Any two are either <b>equal</b> or add to <b>180°</b>.', 'If two angles of one triangle match two angles of another, the triangles are similar (AA).'],
g(r) {
  const v = r.i(0, 4);
  if (v === 0) { const ob = r.i(100, 140), O = [1, 4, 5, 8], A = [2, 3, 6, 7], g = r.i(1, 8), gv = O.includes(g) ? ob : 180 - ob; let t; do t = r.i(1, 8); while (t === g); const tv = O.includes(t) ? ob : 180 - ob, same = tv === gv, nm = {}; for (let i = 1; i <= 8; i++) nm[i] = i; return { q: `Lines <i>m</i> and <i>n</i> are parallel. If ${ang}${g} = ${gv}${deg}, what is ${ang}${t}?`, fig: transversal(nm), c: `${tv}${deg}`, w: [[`${180 - tv}${deg}`, same ? 'These two angles are equal. They do not add to 180\u00B0.' : 'These two angles add to 180\u00B0. They are not equal.'], `${Math.abs(90 - tv)}${deg}`, `${tv + 10}${deg}`], why: br(`${ang}${g} and ${ang}${t} are ${same ? 'the same size (both ' + (gv > 90 ? 'wide' : 'narrow') + ')' : 'different sizes, so they add to 180' + deg}.`, same ? `${ang}${t} = ${gv}${deg}` : `180${deg} ${M} ${gv}${deg} = ${tv}${deg}`) }; }
  if (v === 1) { const a = r.i(35, 80), b = r.i(35, 75), e = a + b; return { q: `What is the value of ${X}?`, fig: tri(`${a}${deg}`, `${b}${deg}`, '', `x${deg}`), c: N(e), w: [[N(180 - e), 'That is the inside angle. The question asks for the one outside.'], N(180 - a), N(180 - b), N(360 - e)], why: br('An exterior angle equals the two far inside angles added together.', `${a} + ${b} = ${e}`) }; }
  if (v === 2) { const a = r.i(35, 85), b = r.i(35, 80), c = 180 - a - b; if (c < 25) return null; const wg = []; for (const [p, q] of [[a, c + 10], [b, c - 10], [a + 5, b + 8]]) if (![a, b, c].includes(q)) wg.push(`${p}${deg} and ${q}${deg}`); return { q: `A triangle has angles of ${a}${deg} and ${b}${deg}. A triangle with which two angles is similar to it?`, c: `${b}${deg} and ${c}${deg}`, w: wg, why: br(`The third angle is 180 ${M} ${a} ${M} ${b} = ${c}${deg}.`, `The triangle has angles ${a}${deg}, ${b}${deg} and ${c}${deg}. Matching any two of them is enough.`) }; }
  if (v === 3) { const x = r.i(8, 20), a = r.i(2, 4), c = a + r.i(1, 3), b = r.i(10, 40), d = a * x + b - c * x; if (a * x + b >= 90 || a * x + b < 25 || !d) return null; return { q: `Lines <i>m</i> and <i>n</i> are parallel. What is the value of ${X}?`, fig: transversal({ 3: `(${a}x + ${b})${deg}`, 6: `(${c}x ${d < 0 ? M : '+'} ${Math.abs(d)})${deg}` }).replace('viewBox="0 0', 'viewBox="0 0').replace(/x="98"/, 'x="72"').replace(/x="156"/, 'x="182"'), c: N(x), w: [[N(a * x + b), 'That is the angle measure. The question asks for x.'], N(x + 3), N(x - 4), N(rd((180 - b - d) / (a + c), 1))], why: br('These are alternate interior angles. They are equal when the lines are parallel.', `${side(a, b)} = ${side(c, d)}`, `${N(b - d)} = ${term(c - a)}, so ${X} = ${x}`) }; }
  const a = r.i(30, 85), b = r.i(30, 80); return { q: `What is the value of ${X}?`, fig: tri(`${a}${deg}`, `${b}${deg}`, `x${deg}`), c: N(180 - a - b), w: [N(a + b), N(Math.abs(a - b) + 1), N(190 - a - b), N(180 - a)], why: br('The three angles add to 180.', `180 ${M} ${a} ${M} ${b} = ${180 - a - b}`) };
} };
S['9A'] = { t: 'Where two lines meet', l: ['The solution to two equations is the point where their lines <b>cross</b>.', 'That point (x, y) works in both equations at once.', 'To check, put x into each equation. Both have to give the same y.'],
g(r) {
  const x = r.nz(-4, 4), y = r.nz(-4, 4), m1 = r.p([1, 2, -1, -2, 3]), m2 = r.p([1, -1, -2, 2, -3]); if (m1 === m2) return null; const b1 = y - m1 * x, b2 = y - m2 * x; if (Math.abs(b1) > 14 || Math.abs(b2) > 14) return null;
  if (r.f() < .55) return { q: 'The graph shows two lines. What is the solution to the system?', fig: plane({ lines: [{ m: m1, b: b1 }, { m: m2, b: b2 }] }), c: pt(x, y), w: [[pt(y, x), 'x comes first: across, then up.'], pt(-x, y), pt(x, -y), Math.abs(b1) < 7 ? [pt(0, b1), 'That is where one line crosses the y-axis.'] : pt(x + 1, y)], why: br('Find the spot where the lines cross.', `Go across to ${N(x)}, then ${y < 0 ? 'down' : 'up'} to ${N(y)}: ${pt(x, y)}`) };
  return { q: `Which point is the solution to both ${line(m1, 1, b1)} and ${line(m2, 1, b2)}?`, c: pt(x, y), w: [[pt(x + 1, m1 * (x + 1) + b1), 'That works in the first equation only.'], [pt(x - 1, m2 * (x - 1) + b2), 'That works in the second equation only.'], pt(y, x), pt(-x, y)], why: br(`Try ${X} = ${N(x)} in the first: ${cf(m1)}(${N(x)})${plus(b1)} = ${N(y)}`, `Try it in the second: ${cf(m2)}(${N(x)})${plus(b2)} = ${N(y)}`, `Both give ${N(y)}, so ${pt(x, y)} works in both.`) };
} };

// ================= 2-D SHAPES (10) =================
S['10A'] = { t: 'What transformations do to a shape', l: ['<b>Translation</b> slides, <b>rotation</b> turns, <b>reflection</b> flips. All three keep size and shape. <b>Dilation</b> changes the size.', '<b>Orientation</b> is the order of the letters going around the shape. Only a reflection reverses it.', 'Angles never change in any of the four.'],
g: bank([
  ['Which transformation reverses the orientation of a figure?', 'Reflection', ['Rotation', 'Translation', 'Dilation'], 'A reflection makes a mirror image. If A, B, C went clockwise, they now go counterclockwise.'],
  ['Triangle ABC is reflected over the x-axis. Which is true about its image?', 'It is congruent, but its orientation is reversed.', ['It is congruent and has the same orientation.', 'It is similar but not congruent.', 'It has different angle measures.'], 'A flip keeps every length and angle, but reverses the order of the letters around the shape.'],
  ['A square is rotated 90° about the origin. What stays the same?', 'Side lengths, angles and orientation', ['Side lengths only', 'Angles only', 'The coordinates of every corner'], 'A rotation just turns the shape. The size, shape and order of the letters all stay the same.'],
  ['Which is true about every translation?', 'Each point moves the same distance in the same direction.', ['Each point moves toward the origin.', 'The figure turns around a point.', 'The figure is flipped over a line.'], 'A translation is a slide, so every point makes the exact same move.'],
  ['The corners P, Q, R, S go clockwise around a figure. After one transformation, P′, Q′, R′, S′ go counterclockwise. Which transformation was used?', 'A reflection', ['A translation', 'A 180° rotation', 'A dilation'], 'Only a reflection switches clockwise and counterclockwise.'],
  ['Which transformation changes side lengths but keeps angle measures the same?', 'Dilation by a scale factor of 3', ['Reflection over the y-axis', 'Rotation of 270°', 'Translation 3 units up'], 'Dilations multiply lengths. The other three keep every length the same.'],
  ['A pentagon is translated 5 units left and then rotated 180°. Compared with the original, the final pentagon has…', 'the same size, shape and orientation.', ['the same shape but a different size.', 'the same size but reversed orientation.', 'different angle measures.'], 'Slides and turns never change size, shape or orientation, no matter how many you do.'],
  ['After a dilation by a scale factor of 1/2 centered at the origin, which property of a triangle has changed?', 'Its perimeter', ['Its angle measures', 'Its orientation', 'Its number of sides'], 'Lengths are cut in half, so the perimeter is too. The angles and orientation stay the same.'],
  ['A figure is reflected over the y-axis and then reflected over the y-axis again. What is the result?', 'The original figure in its original place', ['A figure twice as large', 'The figure rotated 90°', 'The figure reflected over the x-axis'], 'The second flip undoes the first one.'],
  ['Which pair of transformations both keep the orientation of a figure?', 'Translation and rotation', ['Reflection and translation', 'Rotation and reflection', 'Reflection and dilation'], 'Any pair with a reflection in it will reverse the orientation.']
]) };
S['10B'] = { t: 'Congruent or not?', l: ['<b>Congruent</b> means the exact same size and shape.', 'Translations, reflections and rotations always keep a figure congruent.', 'A dilation does not, unless the scale factor is 1.'],
g(r) {
  const a = r.i(2, 7), b = r.i(2, 7), R = (p, q) => `(${X}, ${Y}) \u2192 (${p}, ${q})`, v = r.i(0, 2);
  const cg = [`Translation ${a} units left and ${b} units up`, 'Reflection over the x-axis', 'Reflection over the y-axis', `Rotation of ${r.p([90, 180, 270])}${deg} about the origin`], k = r.p([[2, 1], [3, 1], [1, 2], [3, 2], [3, 4]]);
  if (v === 0) return { q: 'Which transformation does <b>not</b> make a congruent figure?', c: `Dilation by a scale factor of ${F(...k)}`, w: r.sh(cg).slice(0, 3), why: br('Slides, flips and turns keep the size the same.', `A dilation by ${F(...k)} changes every length, so the new figure is a different size.`) };
  const rc = [R(X + plus(a), Y + plus(-b)), R(M + X, Y), R(X, M + Y), R(M + Y, X), R(M + X, M + Y)], rn = [R(term(...k), term(...k, Y)), R(term(a, 1), term(a, 1, Y)), R(term(1, a + 1), term(1, a + 1, Y)), R(term(5, 2), term(5, 2, Y))];
  if (v === 1) return { q: 'Which rule makes an image that is congruent to the original figure?', c: r.p(rc), w: r.sh([...new Set(rn)]).slice(0, 3), why: br('Adding or subtracting slides a figure. Changing signs or switching x and y flips or turns it. Those all keep the size.', 'Multiplying both coordinates by a number other than 1 changes the size.') };
  return { q: 'Which rule makes an image that is <b>not</b> congruent to the original figure?', c: r.p(rn), w: r.sh(rc).slice(0, 3), why: br('Multiplying both coordinates by a number other than 1 is a dilation. It changes the size.', 'The other rules are slides, flips or turns.') };
} };
const TR = { rx: ['reflection over the x-axis', (x, y) => [x, -y], `(${X}, ${M}${Y})`, 'Flipping over the x-axis changes the sign of y.'], ry: ['reflection over the y-axis', (x, y) => [-x, y], `(${M}${X}, ${Y})`, 'Flipping over the y-axis changes the sign of x.'], r90: [`rotation of 90${deg} counterclockwise about the origin`, (x, y) => [-y, x], `(${M}${Y}, ${X})`, 'For 90\u00B0 counterclockwise, switch the numbers, then change the sign of the first one.'], r180: [`rotation of 180${deg} about the origin`, (x, y) => [-x, -y], `(${M}${X}, ${M}${Y})`, 'A half turn changes both signs.'], r270: [`rotation of 270${deg} counterclockwise about the origin`, (x, y) => [y, -x], `(${Y}, ${M}${X})`, 'For 270\u00B0 counterclockwise (the same as 90\u00B0 clockwise), switch the numbers, then change the sign of the second one.'] };
S['10C'] = { t: 'Transformation rules', l: ['Reflect over the x-axis: (x, −y). Reflect over the y-axis: (−x, y).', 'Rotate counterclockwise about the origin. 90°: (−y, x). 180°: (−x, −y). 270°: (y, −x).', 'Translate: add for right or up, subtract for left or down.'],
g(r) {
  const ks = Object.keys(TR), k = r.p(ks), t = TR[k], v = r.i(0, 3), cap = s => s[0].toUpperCase() + s.slice(1);
  if (v === 0) { let x = r.nz(-8, 8), y = r.nz(-8, 8); if (Math.abs(x) === Math.abs(y)) return null; return { q: `What is the image of ${pt(x, y)} after a ${t[0]}?`, c: pt(...t[1](x, y)), w: r.sh(ks.filter(q => q !== k)).slice(0, 3).map(q => [pt(...TR[q][1](x, y)), `That is a ${TR[q][0]}.`]), why: br(t[3], `Rule: (${X}, ${Y}) \u2192 ${t[2]}, so ${pt(x, y)} \u2192 ${pt(...t[1](x, y))}`) }; }
  if (v === 1) return { q: `Which rule describes a ${t[0]}?`, c: `(${X}, ${Y}) \u2192 ${t[2]}`, w: r.sh(ks.filter(q => q !== k)).slice(0, 3).map(q => [`(${X}, ${Y}) \u2192 ${TR[q][2]}`, `That is a ${TR[q][0]}.`]), why: br(t[3]) };
  if (v === 2) { const V = [[1, 1], [4, 2], [2, 5]], w = r.sh(ks.filter(q => q !== k)).slice(0, 3); return { q: 'Triangle ABC was transformed to triangle A\u2032B\u2032C\u2032. Which transformation was used?', fig: plane({ polys: [{ v: V, n: ['A', 'B', 'C'] }, { v: V.map(p => t[1](...p)), n: ['A\u2032', 'B\u2032', 'C\u2032'] }] }), c: cap(t[0]), w: w.map(q => cap(TR[q][0])), why: br(`Follow one point: B${pt(4, 2)} moved to B\u2032${pt(...t[1](4, 2))}.`, t[3]) }; }
  const a = r.nz(-7, 7), b = r.nz(-7, 7), x = r.i(-6, 6), y = r.i(-6, 6), rl = (p, q) => `(${X}${plus(p)}, ${Y}${plus(q)})`, dir = `${Math.abs(a)} units ${a < 0 ? 'left' : 'right'} and ${Math.abs(b)} units ${b < 0 ? 'down' : 'up'}`;
  if (a === b || a === -b) return null;
  return { q: `A figure is translated ${dir}. Which rule describes the translation, and where does ${pt(x, y)} go?`, c: `${rl(a, b)}; ${pt(x + a, y + b)}`, w: [[`${rl(-a, -b)}; ${pt(x - a, y - b)}`, 'Right and up are plus. Left and down are minus.'], [`${rl(b, a)}; ${pt(x + b, y + a)}`, 'Left and right go with x. Up and down go with y.'], `${rl(a, -b)}; ${pt(x + a, y - b)}`], why: br(`Left or right changes ${X}. Up or down changes ${Y}.`, `${N(x)}${plus(a)} = ${N(x + a)} and ${N(y)}${plus(b)} = ${N(y + b)}`) };
} };
S['10D'] = { t: 'How dilation changes perimeter and area', l: ['Lengths and perimeter are multiplied by the scale factor, <i>k</i>.', 'Area is multiplied by <b>k²</b>, because it grows in two directions.', 'Example: double the sides and the perimeter doubles, but the area is 4 times as big.'],
g(r) {
  const [n, d] = r.p([[2, 1], [3, 1], [4, 1], [5, 1], [1, 2], [3, 2], [1, 3], [5, 2]]), k = n / d, u = r.p(['cm', 'in.', 'ft']), v = r.i(0, 3);
  if (v === 0) { const A = d * d * r.i(3, 12); return { q: `A figure has an area of ${A} ${u}${sup(2)}. It is dilated by a scale factor of ${F(n, d)}. What is the new area?`, c: `${N(A * k * k)} ${u}${sup(2)}`, w: [[`${N(A * k)} ${u}${sup(2)}`, 'Area uses the scale factor twice (k\u00B2).'], `${N(A * k * 2)} ${u}${sup(2)}`, `${N(rd(A + k * k, 2))} ${u}${sup(2)}`, `${N(A * k * k * k)} ${u}${sup(2)}`], why: br(`Area is multiplied by the scale factor twice: ${F(n, d)}${tm}${F(n, d)} = ${F(n * n, d * d)}`, `${A}${tm}${F(n * n, d * d)} = ${N(A * k * k)}`) }; }
  if (v === 1) { const P = d * r.i(6, 20); return { q: `A figure has a perimeter of ${P} ${u} It is dilated by a scale factor of ${F(n, d)}. What is the new perimeter?`.replace(/(cm|ft) It/, '$1. It'), c: `${N(P * k)} ${u}`, w: [[`${N(P * k * k)} ${u}`, 'That is how area changes. Perimeter is a length, so multiply once.'], `${N(P + k)} ${u}`, `${N(rd(P / k, 1))} ${u}`], why: br('Perimeter is a length, so multiply by the scale factor once.', `${P}${tm}${F(n, d)} = ${N(P * k)}`) }; }
  if (v === 2) return { q: `The side lengths of a rectangle are multiplied by ${F(n, d)}. How do its perimeter and area change?`, c: `Perimeter \u00D7 ${F(n, d)}, area \u00D7 ${F(n * n, d * d)}`, w: [`Perimeter \u00D7 ${F(n, d)}, area \u00D7 ${F(n, d)}`, `Perimeter \u00D7 ${F(n * n, d * d)}, area \u00D7 ${F(n * n, d * d)}`, `Perimeter \u00D7 ${F(n * n, d * d)}, area \u00D7 ${F(n, d)}`], why: br(`Perimeter is a length: use ${F(n, d)} once.`, `Area covers two directions: ${F(n, d)}${tm}${F(n, d)} = ${F(n * n, d * d)}`) };
  const A = d * d * r.i(2, 9); return { q: `A dilation changes a figure's area from ${A} ${u}${sup(2)} to ${N(A * k * k)} ${u}${sup(2)}. What is the scale factor?`, c: F(n, d), w: [[F(n * n, d * d), 'That is how much the area changed. Take the square root to get the scale factor.'], F(d, n), F(n * n, 2 * d * d), F(n + d, d)], why: br(`The area was multiplied by ${N(A * k * k)} \u00F7 ${A} = ${F(n * n, d * d)}`, `What number times itself makes ${F(n * n, d * d)}? ${F(n, d)}${tm}${F(n, d)}, so the scale factor is ${F(n, d)}.`) };
} };

// ================= DATA (11) =================
S['11A'] = { t: 'Scatterplots', l: ['<b>Linear</b>: the points follow a straight path. <b>Nonlinear</b>: they follow a curve. <b>No association</b>: no pattern at all.', '<b>Positive</b>: y goes up as x goes up. <b>Negative</b>: y goes down as x goes up.'],
g(r) {
  const O = ['Positive linear association', 'Negative linear association', 'Nonlinear association', 'No association'];
  if (r.f() < .65) { const t = r.i(0, 3), p = [() => linPts(r, true, 1.6), () => linPts(r, false, 1.6), () => curvePts(r), () => cloudPts(r)][t](); return { q: 'Which best describes the association in the scatterplot?', fig: scatter(p), c: O[t], w: O.filter((_, i) => i !== t), why: br(['The points climb from left to right in a nearly straight path.', 'The points drop from left to right in a nearly straight path.', 'There is a clear pattern, but it bends.', 'The points are spread everywhere, so x tells you nothing about y.'][t]) }; }
  const L = [['the outside temperature and the number of hot chocolates sold', 1, 'As it gets warmer, fewer people buy hot chocolate.'], ['the number of hours worked and the money earned at an hourly job', 0, 'More hours means more pay, at a steady rate.'], ['a person\u2019s shoe size and their favorite number', 3, 'These have nothing to do with each other.'], ['the miles driven and the gallons of gas left in the tank', 1, 'Each mile uses about the same amount of gas, so the gas goes down.'], ['the height of a ball thrown in the air and the time since it was thrown', 2, 'The ball goes up and then comes down, which makes a curve.'], ['the number of letters in a student\u2019s name and their math grade', 3, 'Knowing one does not help you guess the other.'], ['the number of tickets sold and the money collected at a show', 0, 'Each ticket adds the same amount of money.'], ['the side length of a square and its area', 2, 'Area grows faster and faster (1, 4, 9, 16…), which makes a curve.']];
  const c = r.p(L); return { q: `What kind of association would you expect between ${c[0]}?`, c: O[c[1]], w: O.filter((_, i) => i !== c[1]), why: br(c[2]) };
} };
S['11B'] = { t: 'Mean absolute deviation', l: ['MAD tells you how far the data is from the mean, <b>on average</b>. Small MAD: bunched up. Big MAD: spread out.', 'Step 1: find the mean. Step 2: find how far each number is from it (never negative). Step 3: average those distances.'],
g(r) {
  if (r.f() < .75) { const n = r.p([5, 5, 6, 8]), mn = r.i(8, 25), a = []; for (let i = 0; i < n - 1; i++) a.push(mn + r.i(-7, 7)); const l = mn * n - a.reduce((x, y) => x + y, 0); if (l < 1 || Math.abs(l - mn) > 9) return null; a.push(l); const D = a.map(x => Math.abs(x - mn)), sm = D.reduce((x, y) => x + y, 0), md = sm / n; if (!sm) return null; const s = r.sh(a), f = x => N(rd(x, 1)), rg = Math.max(...a) - Math.min(...a);
    return { q: `What is the mean absolute deviation of this data${Number.isInteger(md * 10) ? '' : ', to the nearest tenth'}?`, fig: `<p class="data">${s.join(', &nbsp;')}</p>`, c: f(md), w: [[f(mn), 'That is the mean. Keep going: how far is each number from it?'], [f(sm), `That is the total distance. Divide by ${n}.`], [f(rg), 'That is the range.'], f(md + 1.2)], why: br(`Mean: ${N(mn * n)} \u00F7 ${n} = ${mn}`, `Distances from ${mn}: ${s.map(x => Math.abs(x - mn)).join(', ')}`, `Average distance: ${sm} \u00F7 ${n} ${Number.isInteger(rd(md * 10, 6)) ? '=' : '\u2248'} ${f(md)}`) }; }
  const a = r.i(12, 30), m1 = rd(1 + r.f() * 1.5, 1), m2 = rd(4 + r.f() * 3, 1), [A, B] = r.p([['Team Red', 'Team Blue'], ['Class 1', 'Class 2'], ['Bus A', 'Bus B']]);
  return { q: `${A} and ${B} both have a mean of ${a}. ${A} has a mean absolute deviation of ${m1}, and ${B} has a mean absolute deviation of ${m2}. What does this tell you?`, c: `${A}'s values are closer together than ${B}'s.`, w: [`${B}'s values are closer together than ${A}'s.`, `${B} has a higher average than ${A}.`, `${A} has fewer values than ${B}.`], why: br('MAD is the average distance from the mean.', `A smaller MAD (${m1}) means the values stay closer to the mean.`) };
} };
S['11C'] = { t: 'Random samples', l: ['A <b>random sample</b> gives everyone in the group the same chance of being picked.', 'A good random sample looks like the whole group, so you can use it to make predictions.', 'Bigger samples are usually closer to the truth. Two random samples can still come out a little different.'],
g(r) {
  if (r.f() < .55) { const n = r.p([20, 25, 40, 50]), p = r.p([.2, .3, .4, .6]), s = Math.round(n * p), P = r.p([200, 300, 400, 600, 800, 1000]), c = P * s / n; if (!Number.isInteger(c)) return null; const z = r.p([['students', 'chose art as their favorite class'], ['marbles', 'are green'], ['fans', 'bought popcorn'], ['library books', 'are mysteries']]); return { q: `In a random sample of ${n} ${z[0]}, ${s} ${z[1]}. There are ${N(P)} ${z[0]} in all. About how many of them would you expect ${z[1].replace(/^(chose|are|bought)/, m => ({ chose: 'to choose', are: 'to be', bought: 'to buy' })[m])}?`, c: N(c), w: [[N(P * (n - s) / n), 'That is the number who did not.'], N(P - n + s), N(s * 10), N(c / 2), N(P / 2)], why: br(`Sample fraction: ${s} \u00F7 ${n} = ${N(s / n)}`, `${N(s / n)}${tm}${N(P)} = ${N(c)}`) }; }
  return bank([
    ['A principal wants to know which lunch students like best. Which sample is most likely to represent the whole school?', '50 students picked at random from a list of everyone', ['50 students in the pizza line', 'The 50 students on the track team', 'The first 50 students to answer an email'], 'Everyone on the list has the same chance of being picked, so the sample should look like the whole school.'],
    ['A bag has 60% red and 40% blue tiles. Several random samples of 20 tiles are taken. Which result is most likely for one sample?', '12 red and 8 blue', ['2 red and 18 blue', '8 red and 12 blue', '20 red and 0 blue'], '60% of 20 is 12, so most samples should land near 12 red.'],
    ['Three random samples of 30 students gave 41%, 44% and 42% who walk to school. What is the best estimate for the whole school?', 'About 42%', ['About 30%', 'Exactly 44%', 'About 58%'], 'The samples are all close to 42%, so the whole school is probably close to that too.'],
    ['Why might two random samples of the same size from the same group give different results?', 'Different people are picked by chance each time.', ['One of the samples must be wrong.', 'Random samples never represent the group.', 'The group changed size between samples.'], 'Random samples vary a little just by chance. That is normal.'],
    ['Which change would most likely make a random sample a better match for the whole population?', 'Pick more people at random.', ['Pick fewer people at random.', 'Only ask people you know.', 'Only ask volunteers.'], 'Bigger random samples usually land closer to the true value.'],
    ['A town wants to know if people support a new skate park. They ask 100 teenagers at an old skate park. What is the problem?', 'The sample leaves out most of the town.', ['The sample is too large.', 'Teenagers cannot be in a sample.', 'There is no problem.'], 'People already at a skate park are more likely to want one, so they do not represent the whole town.'],
    ['A jar holds 500 beads and 25% are gold. In a random sample of 40 beads, about how many gold beads should you expect?', '10', ['25', '40', '4'], '25% of 40 is 10. The size of the whole jar does not change that.'],
    ['Which method gives a random sample of 30 students from a school?', 'Give every student a number and let a computer pick 30.', ['Ask 30 students sitting together at lunch.', 'Pick the 30 tallest students.', 'Ask one whole class of 30.'], 'Every student has the same chance only when numbers are picked at random.']
  ])(r);
} };

// ================= MONEY (12) =================
const pay = (P, y, t) => { const i = y / 1200, n = t * 12; return rd(P * i / (1 - (1 + i) ** -n), 2); };
S['12A'] = { t: 'How rate and time change a loan', l: ['Total paid = monthly payment × number of payments.', 'A <b>longer</b> loan has smaller payments but costs <b>more</b> in all.', 'A <b>higher</b> interest rate also costs more.'],
g(r) {
  const P = r.p([4000, 6000, 8000, 10000, 12000, 15000]), v = r.i(0, 2);
  if (v === 0) { const y = r.p([4, 5, 6, 7, 8]), t1 = r.p([2, 3]), t2 = t1 + r.p([2, 3]), a = pay(P, y, t1), b = pay(P, y, t2), A = a * t1 * 12, B = b * t2 * 12; return { q: `Two loans of ${$(P)} have the same ${y}% interest rate. Which loan costs less in all, and by how much?`, fig: grid2(['', 'Time', 'Monthly payment'], [['Loan A', t1 + ' years', $(a)], ['Loan B', t2 + ' years', $(b)]]), c: `Loan A, by ${$(B - A)}`, w: [[`Loan B, by ${$(a - b)}`, 'A smaller monthly payment does not mean a smaller total. Multiply by the number of payments.'], `Loan B, by ${$(B - A)}`, `Loan A, by ${$(a - b)}`], why: br(`Loan A: ${$(a)}${tm}${t1 * 12} payments = ${$(A)}`, `Loan B: ${$(b)}${tm}${t2 * 12} payments = ${$(B)}`, `Difference: ${$(B - A)}`) }; }
  if (v === 1) { const t = r.p([3, 4, 5]), y1 = r.p([4, 5, 6]), y2 = y1 + r.p([3, 4, 6]), a = pay(P, y1, t), b = pay(P, y2, t), D = b * t * 12 - a * t * 12; return { q: `A ${$(P)} loan is paid back over ${t} years. At ${y1}% interest the monthly payment is ${$(a)}. At ${y2}% it is ${$(b)}. How much more does the ${y2}% loan cost in all?`, c: $(D), w: [[$(b - a), 'That is the difference for one month.'], [$((b - a) * 12), 'That is the difference for one year.'], $(b * t * 12 - P)], why: br(`Difference each month: ${$(b)} ${M} ${$(a)} = ${$(b - a)}`, `Payments: ${t}${tm}12 = ${t * 12}`, `${$(b - a)}${tm}${t * 12} = ${$(D)}`) }; }
  const L = [[5, 3], [5, 6], [9, 3], [9, 6]].map(z => [z[0] + r.i(0, 1), z[1]]), f = z => `${z[0]}% for ${z[1]} years`, least = r.f() < .5; L[1][0] = L[0][0]; L[3][0] = L[2][0];
  return { q: `Four banks offer the same ${$(P)} loan with equal monthly payments. Which one costs the <b>${least ? 'least' : 'most'}</b> in all?`, c: f(least ? L[0] : L[3]), w: L.filter((_, i) => i !== (least ? 0 : 3)).map(f), why: br('A higher rate costs more. A longer time also costs more, because interest is charged for longer.', least ? 'So the lowest rate with the shortest time costs the least.' : 'So the highest rate with the longest time costs the most.') };
} };
S['12B'] = { t: 'Total cost of paying back a loan', l: ['Total paid = payment × number of payments.', 'Interest paid = total paid − the amount borrowed.', 'Paying only the minimum on a credit card takes years and adds a lot of interest.'],
g(r) {
  const P = r.p([600, 900, 1200, 2400, 3500, 5000]), t = r.p([1, 2, 3, 4]), y = r.p([6, 9, 12, 18, 24]), p = pay(P, y, t), n = t * 12, tot = p * n, it = r.f() < .6, z = r.p(['a used piano', 'a laptop', 'furniture', 'a scooter', 'car repairs']);
  if (r.f() < .7) return { q: `Jo borrows ${$(P)} for ${z}. She pays ${$(p)} a month for ${t === 1 ? '12 months' : t + ' years'}. ${it ? 'How much interest does she pay?' : 'How much does she pay in all?'}`, c: $(it ? tot - P : tot), w: [it ? [$(tot), 'That is the total she pays. Subtract what she borrowed.'] : [$(tot - P), 'That is only the interest.'], t > 1 ? [$(it ? Math.abs(p * t - P) : p * t), 'Payments are monthly, so multiply the years by 12.'] : $(it ? tot - P + 50 : tot + 50), $(it ? P * y / 100 * t + 7 : P + p), $(tot + P)], why: br(`Number of payments: ${n}`, `Total paid: ${$(p)}${tm}${n} = ${$(tot)}`, it ? `Interest: ${$(tot)} ${M} ${$(P)} = ${$(tot - P)}` : `That is ${$(tot - P)} more than she borrowed.`) };
  const a = pay(P, 20, 1), b = pay(P, 20, 4), D = b * 48 - a * 12;
  return { q: `Sam owes ${$(P)} on a credit card. Paying ${$(a)} a month clears it in 12 months. Paying ${$(b)} a month takes 48 months. How much does he save by paying the larger amount?`, c: $(D), w: [[$(a - b), 'Compare the totals, not one payment.'], $(b * 48), $(a * 12 - P), $(b * 48 - P)], why: br(`Fast: ${$(a)}${tm}12 = ${$(a * 12)}`, `Slow: ${$(b)}${tm}48 = ${$(b * 48)}`, `He saves ${$(b * 48)} ${M} ${$(a * 12)} = ${$(D)}`) };
} };
S['12C'] = { t: 'Saving a little at a time', l: ['Money you save earns interest. Then the interest earns interest too. That is why savings speed up over time.', 'Starting <b>early</b> matters even more than saving a lot later.', 'To work it out year by year: add the interest, then add the new deposit.'],
g(r) {
  const v = r.i(0, 2);
  if (v === 0) { const D = r.p([100, 200, 300, 500, 1000]), y = r.p([3, 4, 5, 6, 8, 10]) / 100, b1 = D, b2 = b1 * (1 + y) + D, b3 = b2 * (1 + y) + D; return { q: `Ella puts ${$(D)} into an account at the end of every year. The account earns ${N(y * 100)}% interest each year. How much does she have right after her third deposit?`, c: $(b3), w: [[$(3 * D), 'That leaves out the interest.'], [$(3 * D * (1 + y)), 'The first deposit earns interest twice, and the last one has not earned any yet.'], $(D * (1 + y) ** 3), $(b2)], why: br(`After deposit 1: ${$(b1)}`, `After deposit 2: ${$(b1)}${tm}${N(1 + y)} + ${$(D)} = ${$(b2)}`, `After deposit 3: ${$(b2)}${tm}${N(1 + y)} + ${$(D)} = ${$(b3)}`) }; }
  if (v === 1) { const D = r.p([25, 40, 50, 75, 100]), t = r.p([20, 25, 30, 40]), i = .05 / 12, n = t * 12, W = rd(D * ((1 + i) ** n - 1) / i / 100) * 100, own = D * n; return { q: `Marcus saves ${$(D)} every month for ${t} years. His account grows to about ${$(W)}. How much of that is growth, not money he put in?`, c: 'About ' + $(W - own), w: [['About ' + $(own), 'That is what he put in himself.'], ['About ' + $(W - D * t), `He saves every month, so multiply by 12 as well.`], 'About ' + $(rd((W - own) / 2))], why: br(`He put in ${$(D)}${tm}12${tm}${t} = ${$(own)}`, `Growth: ${$(W)} ${M} ${$(own)} = ${$(W - own)}`) }; }
  return bank([
    ['Ana saves $50 a month from age 20 to 60. Ben saves $50 a month from age 40 to 60. Both earn the same interest rate. Who ends up with more than <b>twice</b> as much as the other?', 'Ana, because her money has extra time to earn interest on interest', ['Ben, because his money is newer', 'Neither. Ana ends up with exactly twice as much.', 'Neither. They end up with the same amount.'], 'Ana puts in twice as much money, and her early savings also grow for many more years. So she ends up with more than twice as much.'],
    ['Why do regular savings grow faster in later years, even if the deposits stay the same?', 'Interest is earned on a bigger and bigger balance.', ['The bank raises the rate every year.', 'The deposits count twice.', 'Fewer deposits are needed.'], 'Each year you earn interest on everything so far, including past interest.'],
    ['Which plan will most likely grow to the largest amount by age 65, at the same interest rate?', '$100 a month starting at age 20', ['$100 a month starting at age 30', '$100 a month starting at age 45', '$50 a month starting at age 20'], 'It has the largest deposit and the most time to grow.'],
    ['A family saves $30 a week for college for 10 years in an account that earns interest. Which is true about the total?', 'It is more than $15,600, because of interest.', ['It is exactly $15,600.', 'It is less than $15,600, because of interest.', 'It is exactly $3,600.'], '$30 × 52 weeks × 10 years = $15,600 in deposits. Interest is added on top of that.'],
    ['Which change does the most to help small regular savings grow for retirement?', 'Starting many years earlier', ['Waiting for a bigger paycheck', 'Taking the interest out every year', 'Skipping months and catching up later'], 'Extra years let the interest earn more interest again and again.']
  ])(r);
} };
S['12D'] = { t: 'Simple and compound interest', l: ['<b>Simple</b> interest: I = Prt. It is the same amount every year. Add it to P to get the total.', '<b>Compound</b> interest: A = P(1 + r)ᵗ. This already gives the total.', 'Change the percent to a decimal first: 4% = 0.04.'],
g(r) {
  const P = r.p([500, 800, 1000, 1500, 2000, 2500, 4000, 5000]), y = r.i(2, 9), t = r.i(2, 8), R = y / 100, I = P * R * t, A = P * (1 + R) ** t, v = r.i(0, 3);
  if (v === 0) { const all = r.f() < .5; return { q: `${$(P)} earns ${y}% simple interest per year for ${t} years. ${all ? 'What is the total in the account?' : 'How much interest is earned?'}`, c: $(all ? P + I : I), w: [all ? [$(I), 'That is only the interest. Add the money you started with.'] : [$(P + I), 'That is the total. The question asks for the interest only.'], [$(all ? P + P * y * t : P * y * t), 'Change the percent to a decimal first.'], $(all ? P + P * R : P * R), $(all ? A : A - P)], why: br(`I = Prt = ${N(P)}${tm}${N(R)}${tm}${t} = ${$(I)}`, all ? `Total: ${$(P)} + ${$(I)} = ${$(P + I)}` : 'That is the interest only.') }; }
  if (v === 1) return { q: `${$(P)} is invested at ${y}% interest, compounded once a year, for ${t} years. How much is in the account?`, c: $(A), w: [[$(P + I), 'That is simple interest.'], [$(A - P), 'That is only the interest.'], $(P * (1 + R) * t), $(P * (1 + R) ** (t - 1))], why: br(`A = P(1 + r)<sup><i>t</i></sup> = ${N(P)}(${N(1 + R)})${sup(t)}`, `A \u2248 ${$(A)}`) };
  if (v === 2) return { q: `${$(P)} is invested for ${t} years at ${y}% per year. How much <b>more</b> does it earn with compound interest than with simple interest?`, c: $(A - P - I), w: [$(A - P), $(I), $(A - I), $(0)], why: br(`Simple interest: ${N(P)}${tm}${N(R)}${tm}${t} = ${$(I)}`, `Compound: ${N(P)}(${N(1 + R)})${sup(t)} = ${$(A)}, so the interest is ${$(A - P)}`, `Difference: ${$(A - P)} ${M} ${$(I)} = ${$(A - P - I)}`) };
  const y2 = r.i(2, 8), t2 = r.i(3, 10), A2 = P * (1 + y2 / 100) ** t2, S1 = P + I; if (Math.abs(A2 - S1) < 15) return null; const w = A2 > S1;
  return { q: `Dana has ${$(P)} to invest. Which choice makes more money?`, fig: grid2(['', 'Rate', 'Years'], [['Simple interest', y + '%', t], ['Compound interest', y2 + '%', t2]]), c: `${w ? 'Compound' : 'Simple'} interest, by ${$(Math.abs(A2 - S1))}`, w: [`${w ? 'Simple' : 'Compound'} interest, by ${$(Math.abs(A2 - S1))}`, 'They make the same amount.', `${w ? 'Compound' : 'Simple'} interest, by ${$(Math.abs(A2 - S1) + P / 10)}`], why: br(`Simple: ${$(P)} + ${N(P)}(${N(R)})(${t}) = ${$(S1)}`, `Compound: ${N(P)}(${N(1 + y2 / 100)})${sup(t2)} = ${$(A2)}`) };
} };
S['12E'] = { t: 'Ways to pay', l: ['<b>Debit card</b>: the money leaves your bank account right away. <b>Credit card</b>: you borrow now and pay later, with interest if you do not pay it all.', '<b>Cash</b> has no fees and is easy to track, but if you lose it, it is gone. <b>Checks</b> are slower and can bounce.', '<b>Stored-value (prepaid) cards</b> only spend what you load, but may charge fees.'],
g: bank([
  ['Which payment method takes money straight from your bank account when you buy something?', 'Debit card', ['Credit card', 'Gift card', 'Payday loan'], 'A debit card is linked to your own account, so the money leaves right away.'],
  ['What is a disadvantage of using a credit card?', 'You pay interest if you do not pay the full bill.', ['You must have the cash when you buy.', 'It can never be used online.', 'It takes money straight from your bank account.'], 'A credit card is borrowed money. Any amount you carry over is charged interest.'],
  ['What is an advantage of paying with cash?', 'You cannot spend more than you have with you.', ['It is easy to replace if it is lost.', 'It builds your credit history.', 'It is the safest way to pay online.'], 'Cash limits you to what you are carrying, and there is no interest or fee.'],
  ['What is a disadvantage of paying with cash?', 'If it is lost or stolen, it is very hard to get back.', ['You are charged interest every month.', 'You can overdraw your account.', 'You have to wait for a bill.'], 'Cards can be canceled. Lost cash is usually gone.'],
  ['What is an advantage of a prepaid (stored-value) card?', 'You can only spend the amount loaded on it.', ['It earns interest like a savings account.', 'It never has any fees.', 'It lets you borrow money for free.'], 'The balance is a built-in limit. Watch for activation or monthly fees, though.'],
  ['Kai pays with a debit card but does not have enough money in his account. What might happen?', 'His bank may charge an overdraft fee.', ['He earns extra interest.', 'The store lends him the money for free.', 'His credit card bill goes down.'], 'Spending more than you have can lead to an overdraft fee from the bank.'],
  ['Which is an advantage of a credit card used responsibly?', 'It can help build a good credit history.', ['The purchases are free.', 'You never get a bill.', 'It stops you from spending too much.'], 'Paying the full bill on time shows lenders you can be trusted.'],
  ['Zoe wants to buy something online, avoid interest, and use money she already has. Which method fits best?', 'Debit card', ['Cash', 'Credit card with a balance from last month', 'Payday loan'], 'Debit works online and uses her own money, so there is no interest.'],
  ['What is a disadvantage of writing a check?', 'It takes time to clear, so it is easy to lose track of your balance.', ['It charges interest each month.', 'It can only be used for small amounts.', 'It cannot be mailed.'], 'The money may not leave the account for days. If you forget about it, the check could bounce.'],
  ['Which payment method means you are borrowing money?', 'Credit card', ['Debit card', 'Cash', 'Check'], 'With credit, the card company pays the store and you pay them back later.']
]) };
S['12F'] = { t: 'Smart money choices', l: ['Responsible choices: spend less than you earn, save for emergencies, pay bills on time, and compare before you buy.', 'Costly choices: paying only the minimum, missing payments, and borrowing for things you do not need.', 'Good habits lead to lower interest rates and less stress. Bad habits lead to fees, debt and a low credit score.'],
g(r) {
  const good = ['Paying the full credit card bill every month', 'Saving part of every paycheck for emergencies', 'Comparing prices before buying a car', 'Making a budget and sticking to it', 'Paying bills before the due date', 'Saving up for a bike instead of borrowing for it', 'Putting birthday money in a savings account', 'Checking a loan\u2019s interest rate before signing'];
  const bad = ['Paying only the minimum on a credit card every month', 'Borrowing money for a vacation you cannot afford', 'Skipping a loan payment to buy concert tickets', 'Spending more than you earn each month', 'Taking the first loan offered without checking the rate', 'Using a payday loan to buy new shoes', 'Paying bills late to have more to spend now', 'Opening five credit cards to buy more things'];
  const v = r.i(0, 2);
  if (v === 0) return { q: 'Which is a financially <b>responsible</b> decision?', c: r.p(good), w: r.sh(bad).slice(0, 3), why: br('It keeps debt and interest low and leaves money for later.', 'The others add debt, fees or interest.') };
  if (v === 1) return { q: 'Which is a financially <b>irresponsible</b> decision?', c: r.p(bad), w: r.sh(good).slice(0, 3), why: br('It leads to extra debt, fees or interest.', 'The others save money or avoid extra costs.') };
  return bank([
    ['What is a likely benefit of paying every bill on time?', 'A better credit score and lower interest rates', ['Higher interest rates', 'More late fees', 'A smaller paycheck'], 'Lenders trust people who pay on time, so they offer better rates.'],
    ['What is a likely cost of missing loan payments?', 'Late fees and a lower credit score', ['A lower interest rate', 'A smaller total cost', 'Extra savings'], 'Missed payments add fees and make it harder and more expensive to borrow later.'],
    ['Rosa has $500 in savings. Her car breaks down and the repair is $450. What is the benefit of having saved?', 'She can pay without borrowing or paying interest.', ['Her car will not break again.', 'The repair costs less.', 'She earns interest on the repair.'], 'An emergency fund lets you handle surprises without going into debt.'],
    ['Tim earns $2,000 a month and spends $2,150. What will happen if he keeps doing this?', 'He will go $150 deeper into debt each month.', ['He will save $150 each month.', 'His savings will stay the same.', 'He will pay less interest.'], '$2,150 − $2,000 = $150 more than he earns, every month.'],
    ['Lena wants a $300 guitar. Which plan costs her the least?', 'Save $50 a month for 6 months, then buy it', ['Use a credit card and pay the minimum', 'Take a payday loan', 'Rent the guitar for $40 a month for a year'], 'Saving first means no interest or fees, so she pays exactly $300.']
  ])(r);
} };
S['12G'] = { t: 'Paying for college', l: ['Start with the cost of college. Subtract family help and scholarships. What is left is what you need to save.', 'Months to save = years × 12.', 'Monthly savings = amount needed ÷ number of months.'],
g(r) {
  const v = r.i(0, 2), y = r.i(3, 7);
  if (v === 0) { const m = r.p([75, 100, 125, 150, 200, 225, 250, 300]), f = r.p([2000, 3000, 4000, 5000, 6000]), C = f + m * 12 * y; return { q: `The first year of college will cost ${$(C)}. Nadia's family will pay ${$(f)}. She has ${y} years to save the rest. How much does she need to save each month?`, c: $(m), w: [[$(rd(C / (12 * y), 2)), 'Subtract the family help first.'], [$(m * 12), 'That is how much she needs each year. Divide by 12.'], $(m + 50), $(m - 25)], why: br(`Left to save: ${$(C)} ${M} ${$(f)} = ${$(C - f)}`, `Months: ${y}${tm}12 = ${y * 12}`, `${$(C - f)} \u00F7 ${y * 12} = ${$(m)}`) }; }
  if (v === 1) { const m = r.p([150, 200, 250, 300]), f = r.p([3000, 4000, 5000]), h = m * 12 * y + f, n = r.i(0, 3), base = h - n * 4000 + 1500, L = [0, 1, 2, 3].map(i => base + i * 4000 - (4000 - 1500) + 500), ok = L.filter(c => c <= h).length; if (L[0] < 4000) return null; const W = ['None of them', 'Only the cheapest one', 'The two cheapest ones', 'The three cheapest ones', 'All four of them']; return { q: `Owen saves ${$(m)} a month for ${y} years. His parents add ${$(f)}. One year at the four colleges he likes costs ${L.map($).join(', ')}. For which can he pay the whole first year?`, c: W[ok], w: r.sh(W.filter((_, i) => i !== ok)).slice(0, 3), why: br(`Savings: ${$(m)}${tm}12${tm}${y} = ${$(m * 12 * y)}`, `With his parents' help: ${$(h)}`, ok === 4 ? `All four cost less than ${$(h)}.` : ok ? `He can pay for any college that costs ${$(h)} or less.` : `Even the cheapest one costs more than ${$(h)}.`) }; }
  const a = r.i(3, 6) * 1000, b = r.i(9, 16) * 1000 + 500, D = 4 * b - (2 * a + 2 * b);
  return { q: `One year at a two-year college costs ${$(a)}. One year at a four-year university costs ${$(b)}. How much would a student save by doing two years at the college and then two at the university, instead of four years at the university?`, c: $(D), w: [[$(b - a), 'That is the savings for just one year.'], $(2 * a + 2 * b), $(4 * (b - a)), $(4 * b)], why: br(`Four years at the university: 4${tm}${$(b)} = ${$(4 * b)}`, `Two and two: 2${tm}${$(a)} + 2${tm}${$(b)} = ${$(2 * a + 2 * b)}`, `Savings: ${$(D)}`) };
} };


// ================= WARM-UPS (7th grade ideas the test builds on) =================
S['W1'] = { t: 'Positive and negative numbers', l: ['Subtracting a negative is the same as adding: 5 − (−3) = 5 + 3.', 'Multiplying or dividing: same signs give a positive, different signs give a negative.', 'Do multiplying before adding or subtracting.'],
g(r) {
  const a = r.nz(-12, 12), b = r.i(-12, -2), c = r.i(2, 9), v = r.i(0, 2), pr = x => x < 0 ? `(${N(x)})` : N(x);
  if (v === 0) return { q: `What is ${N(a)} ${M} ${pr(b)}?`, c: N(a - b), w: [[N(a + b), 'Subtracting a negative means adding.'], N(b - a), N(a - b + 2), N(-a - b + 1)], why: br(`Change it to adding: ${N(a)} + ${-b}`, `= ${N(a - b)}`) };
  if (v === 1) { const n = r.p([1, -1]) * c; return { q: `What is ${N(n)}${tm}${pr(b)}?`, c: N(n * b), w: [[N(-n * b), n < 0 ? 'Two negatives multiply to a positive.' : 'Different signs multiply to a negative.'], N(n + b), N(n - b)], why: br(n < 0 ? 'Same signs, so the answer is positive.' : 'Different signs, so the answer is negative.', `${N(n)}${tm}${pr(b)} = ${N(n * b)}`) }; }
  return { q: `What is ${N(a)} + ${c}(${N(b)})?`, c: N(a + c * b), w: [[N((a + c) * b), 'Multiply before you add.'], N(a - c * b), N(a + c + b)], why: br(`Multiply first: ${c}(${N(b)}) = ${N(c * b)}`, `${N(a)} + (${N(c * b)}) = ${N(a + c * b)}`) };
} };
S['W2'] = { t: 'Working with fractions', l: ['Add or subtract: use the same bottom number first.', 'Multiply: top times top, bottom times bottom.', 'Divide: flip the second fraction, then multiply.'],
g(r) {
  const b = r.p([2, 3, 4, 5, 6, 8]), d = r.p([2, 3, 4, 5, 6, 8]), a = r.i(1, b - 1), c = r.i(1, d - 1); if (b === d || gcd(a, b) > 1 || gcd(c, d) > 1) return null; const v = r.i(0, 2);
  if (v === 0) return { q: `What is ${F(a, b)} + ${F(c, d)}?`, c: F(a * d + c * b, b * d), w: [[F(a + c, b + d), 'Do not add the bottoms. Make them the same first.'], F(a * c, b * d), F(a * d + c * b + 1, b * d), F(a + c, b * d)], why: br(`Use ${b * d} as the bottom: ${a * d}/${b * d} + ${c * b}/${b * d}`, `= ${F(a * d + c * b, b * d)}`) };
  if (v === 1) return { q: `What is ${F(a, b)}${tm}${F(c, d)}?`, c: F(a * c, b * d), w: [[F(a * d, b * c), 'That is dividing. For multiplying, do not flip.'], F(a + c, b + d), F(a * c, b + d), F(a * c + 1, b * d)], why: br(`Tops: ${a}${tm}${c} = ${a * c}. Bottoms: ${b}${tm}${d} = ${b * d}.`, `= ${F(a * c, b * d)}`) };
  return { q: `What is ${F(a, b)} \u00F7 ${F(c, d)}?`, c: F(a * d, b * c), w: [[F(a * c, b * d), 'Flip the second fraction before you multiply.'], [F(b * c, a * d), 'Flip the second fraction, not the first.'], F(a * d + 1, b * c), F(a + c, b + d)], why: br(`Flip and multiply: ${F(a, b)}${tm}${F(d, c)}`, `= ${F(a * d, b * c)}`) };
} };
S['W3'] = { t: 'Percents', l: ['Percent means out of 100. 35% = 0.35.', 'To find a percent of a number, multiply by the decimal.', 'Percent change = change ÷ <b>original</b> amount.'],
g(r) {
  const p = r.p([5, 10, 15, 20, 25, 30, 40, 60]), n = 20 * r.i(2, 15), v = r.i(0, 2);
  if (v === 0) return { q: `What is ${p}% of ${n}?`, c: N(n * p / 100), w: [[N(n * p / 1000 === n * p / 100 ? 1 : n * p / 10), 'Check the decimal point.'], N(n - p), N(n - n * p / 100), N(n / p + 1)], why: br(`${p}% = ${N(p / 100)}`, `${N(p / 100)}${tm}${n} = ${N(n * p / 100)}`) };
  if (v === 1) return { q: `A ${$(n)} coat is ${p}% off. What is the sale price?`, c: $(n * (100 - p) / 100), w: [[$(n * p / 100), 'That is how much you save. Subtract it from the price.'], $(n - p), $(n * (100 + p) / 100)], why: br(`Savings: ${N(p / 100)}${tm}${$(n)} = ${$(n * p / 100)}`, `Sale price: ${$(n)} ${M} ${$(n * p / 100)} = ${$(n * (100 - p) / 100)}`) };
  const m = n * (100 + p) / 100; return { q: `A club grew from ${n} members to ${N(m)}. What is the percent increase?`, c: `${p}%`, w: [[`${N(rd((m - n) / m * 100, 1))}%`, 'Divide by the original amount, not the new one.'], `${N(m - n)}%`, `${100 + p}%`, `${p + 8}%`], why: br(`Change: ${N(m)} ${M} ${n} = ${N(m - n)}`, `${N(m - n)} \u00F7 ${n} = ${N(p / 100)} = ${p}%`) };
} };
S['W4'] = { t: 'Two-step equations', l: ['Undo the adding or subtracting first.', 'Then undo the multiplying or dividing.', 'Whatever you do to one side, do to the other.'],
g(r) {
  const x = r.nz(-9, 12), a = r.p([-1, 1, 1, 1]) * r.i(2, 9), b = r.nz(-15, 15), v = r.f() < .7;
  if (v) return { q: `Solve: &nbsp;${side(a, b)} = ${N(a * x + b)}`, c: `${X} = ${N(x)}`, w: [[`${X} = ${F(a * x + 2 * b, a)}`, 'Do the opposite to undo the plain number.'], `${X} = ${N(-x)}`, `${X} = ${N(x + 2)}`, `${X} = ${N(x - 3)}`], why: br(`${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)}: ${term(a)} = ${N(a * x)}`, `Divide by ${N(a)}: ${X} = ${N(x)}`) };
  const d = r.i(2, 6); return { q: `Solve: &nbsp;${X} \u00F7 ${d}${plus(b)} = ${N(x + b)}`, c: `${X} = ${N(x * d)}`, w: [[`${X} = ${F(x, d)}`, 'To undo dividing, multiply.'], `${X} = ${N((x + b) * d)}`, `${X} = ${N(x)}`], why: br(`${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)}: ${X} \u00F7 ${d} = ${N(x)}`, `Multiply by ${d}: ${X} = ${N(x * d)}`) };
} };
S['W5'] = { t: 'Unit rates and proportions', l: ['A unit rate is the amount for <b>one</b>. Divide to find it.', 'To solve a proportion, find the unit rate, then multiply.', 'Keep the same kind of thing on top: miles over hours on both sides.'],
g(r) {
  const k = r.p([2.5, 3, 4, 6, 8, 12, 1.5]), a = 2 * r.i(1, 4), b = 2 * r.i(5, 9), [A, B] = r.p([['cookies', 'cups of flour'], ['miles', 'hours'], ['pages', 'minutes'], ['dollars', 'pounds']]);
  return { q: `If ${N(k * a)} ${A} go with ${a} ${B}, how many ${A} go with ${b} ${B} at the same rate?`, c: N(k * b), w: [[N(k * a + b - a), 'You added. Rates multiply.'], N(k * a * b), N(k * b + a), N(rd(b / k, 1))], why: br(`For one: ${N(k * a)} \u00F7 ${a} = ${N(k)}`, `For ${b}: ${N(k)}${tm}${b} = ${N(k * b)}`) };
} };
S['W6'] = { t: 'Circles', l: ['The <b>radius</b> goes from the center to the edge. The <b>diameter</b> goes all the way across: d = 2r.', 'Circumference (distance around) = 2πr. Area (space inside) = πr².', 'If they give the diameter, cut it in half first.'],
g(r) {
  const R = r.i(2, 12), dia = r.f() < .5, ar = r.f() < .5, s = dia ? `diameter of ${2 * R} cm` : `radius of ${R} cm`, u = ar ? ` cm${sup(2)}` : ' cm', o = x => N(rd(x, 1)) + u, A = Math.PI * R * R, C = 2 * Math.PI * R;
  return { q: `A circle has a ${s}. What is its ${ar ? 'area' : 'circumference'}, to the nearest tenth?`, c: o(ar ? A : C), w: [[o(ar ? C : A), ar ? 'That is the distance around. Area uses r\u00B2.' : 'That is the area. Distance around uses 2\u03C0r.'], [o(ar ? A * 4 : C * 2), 'That treats the diameter as the radius.'], o(ar ? A / 2 : C / 2), o((ar ? A : C) + 3)], why: br(`The radius is ${R}.`, ar ? `${pi}(${R})${sup(2)} \u2248 ${N(rd(A, 1))}` : `2${pi}(${R}) \u2248 ${N(rd(C, 1))}`) };
} };

// ---------- topics (exam objectives 2-7; w = about how many of the 65 questions) ----------
const TOPICS = [
  { id: 'pre', t: 'Warm-ups', d: 'Ideas from 7th grade that the test builds on', w: 0, k: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'] },
  { id: 'num', t: 'Numbers', d: 'Number sets, square roots, scientific notation', w: 6, k: ['2A', '2B', '2C', '2D'] },
  { id: 'pro', t: 'Proportionality', d: 'Dilations, slope, lines and functions', w: 20, k: ['3A', '3B', '3C', '4A', '4B', '4C', '5A', '5B', '5C', '5D', '5E', '5F', '5G', '5H', '5I'], sub: { '3A': 'Similar shapes and dilations', '4A': 'Slope', '5A': 'Lines and functions' } },
  { id: 'exp', t: 'Equations and geometry', d: 'Volume, Pythagorean theorem, equations, angles', w: 17, k: ['6A', '6B', '7A', '7B', '6C', '7C', '7D', '8A', '8B', '8C', '9A', '8D'], sub: { '6A': 'Volume and surface area', '6C': 'Pythagorean theorem', '8A': 'Equations', '8D': 'Angles' } },
  { id: 'shp', t: 'Shapes on a graph', d: 'Slides, flips, turns and size changes', w: 8, k: ['10A', '10B', '10C', '10D'] },
  { id: 'dat', t: 'Data', d: 'Scatterplots, spread and samples', w: 6, k: ['11A', '11B', '11C'] },
  { id: 'mon', t: 'Money', d: 'Loans, interest, saving and college', w: 7, k: ['12A', '12B', '12C', '12D', '12E', '12F', '12G'] }
];
const PATH = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', '2A', '2B', '2C', '2D', '8C', '8A', '8B', '4A', '4B', '5A', '5E', '4C', '5B', '5I', '5F', '5H', '5G', '9A', '3A', '3B', '3C', '10A', '10B', '10C', '10D', '6C', '7C', '7D', '8D', '6A', '6B', '7A', '7B', '5C', '5D', '11A', '11B', '11C', '12D', '12A', '12B', '12C', '12G', '12E', '12F'];

const strip = s => String(s).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
function make(k, seed) {
  for (let t = 0; t < 400; t++) {
    const r = rng((seed + t * 7919) >>> 0); r.f(); const o = S[k].g(r); if (!o) continue;
    const seen = new Set([strip(o.c)]), W = [];
    for (const w of o.w) { const [h, n] = Array.isArray(w) ? w : [w, '']; const s = strip(h); if (!s || seen.has(s) || /NaN|undefined|Infinity/.test(h)) continue; seen.add(s); W.push({ h, n }); if (W.length === 3) break; }
    if (W.length < 3) continue;
    let opts = r.sh([{ h: o.c, n: '', ok: 1 }, ...W]); if (o.sort) opts = opts.sort((a, b) => strip(a.h) < strip(b.h) ? -1 : 1);
    return { k, seed, q: o.q, fig: o.fig || '', opts, a: opts.findIndex(x => x.ok), why: o.why.replace(/<p><\/p>/g, '') };
  }
  throw new Error('no question for ' + k + ' ' + seed);
}
root.M8 = { S, TOPICS, PATH, make, strip, rng, fig: { plane, F, N, $, line, term, sq, sup, pt } };
if (typeof module !== 'undefined') module.exports = root.M8;
})(typeof window !== 'undefined' ? window : globalThis);
