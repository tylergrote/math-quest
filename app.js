{
'use strict';
const { S: SK, TOPICS, PATH, make, strip, G: GUIDE = {}, W: WIDGET = {} } = window.M8;
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, today = () => iso(new Date());
const dt = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }, addDays = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const daysTo = s => Math.round((dt(s) - dt(today())) / 864e5), nice = s => dt(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const TEST = '2027-06-02', SIGN = ['2027-04-16', '2027-04-29'], PASS = 52, FULL = 65, EXAM = TOPICS.filter(t => t.w), topicOf = k => TOPICS.find(t => t.k.includes(k));

// ---------- saved data. P = her progress. G = parent settings. Kept apart so two devices never overwrite each other. ----------
const blankP = e => ({ v: 1, e: e || 0, sk: {}, days: {}, hist: {}, tests: [], miss: {}, chk: {}, les: {}, gl: {}, seen: {}, dr: {}, td: null, log: [] });
let P = blankP(), G = { v: 1, u: 0, e: 0, name: '', code: '' }, ses = null, sync = 'device';
const LS = { get(k) { try { return JSON.parse(localStorage.getItem('m8-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('m8-' + k, JSON.stringify(v)); } catch {} } };
function mergeP(a, b) {
  if (!b) return a; if (!a) return b; if ((a.e || 0) !== (b.e || 0)) return (a.e || 0) > (b.e || 0) ? a : b;
  const o = blankP(a.e);
  for (const k of new Set([...Object.keys(a.sk), ...Object.keys(b.sk)])) { const x = a.sk[k], y = b.sk[k]; o.sk[k] = !x ? y : !y ? x : y.n > x.n ? y : x; }
  for (const d of new Set([...Object.keys(a.days), ...Object.keys(b.days)])) o.days[d] = Math.max(a.days[d] || 0, b.days[d] || 0);
  for (const f of ['hist', 'chk', 'les', 'gl', 'seen']) o[f] = { ...(b[f] || {}), ...(a[f] || {}) };
  for (const d of new Set([...Object.keys(a.dr || {}), ...Object.keys(b.dr || {})])) { const x = a.dr?.[d] || [0, 0], y = b.dr?.[d] || [0, 0]; o.dr[d] = y[0] + y[1] > x[0] + x[1] ? y : x; }
  o.log = [...new Set([...(a.log || []), ...(b.log || [])])].sort().slice(-4000);
  const sz = t => t ? Object.values(t.sk).reduce((n, v) => n + v[0] + v[1], 0) : 0; o.td = !a.td ? b.td : !b.td ? a.td : a.td.d !== b.td.d ? (a.td.d > b.td.d ? a.td : b.td) : sz(b.td) > sz(a.td) ? b.td : a.td;
  o.daily = [a.daily, b.daily].filter(Boolean).sort().pop();
  o.tests = [...new Map([...b.tests, ...a.tests].map(t => [t.id, t])).values()].sort((x, y) => x.id - y.id);
  for (const k of new Set([...Object.keys(a.miss), ...Object.keys(b.miss)])) { const x = a.miss[k], y = b.miss[k]; o.miss[k] = x && y ? { d: x.d, f: x.f || y.f || 0 } : x || y; }
  return o;
}
let joinErr = false, db = null, ready = false, timer = 0, sentP = '', sentG = '';
function save(which) {
  if (which !== 'g') LS.set('p', P); LS.set('g', G); LS.set('ses', ses);
  if (ready) { clearTimeout(timer); timer = setTimeout(push, 700); }
}
async function push() {
  if (!db || !ready || !G.code) return; // nothing is stored until a parent has set it up
  try {
    const p = JSON.stringify(P), g = JSON.stringify(G);
    if (p !== sentP) { await db.doc('math/progress').set({ json: p }); sentP = p; }
    if (g !== sentG) { await db.doc('math/parent').set({ json: g }); sentG = g; }
    setSync('saved');
  } catch { setSync('offline'); }
}
function setSync(s) { sync = s; const e = $('#sync'); if (e) e.textContent = syncText(); }
const syncText = () => ({ device: 'Saved on this device.', saved: 'Saved, and synced with your other devices.', offline: 'Saved on this device. It will sync when the connection is back.' })[sync];
const parse = s => { try { return s.exists ? JSON.parse(s.data().json) : null; } catch { return null; } };
function takeG(g) { if (g && (g.u || 0) > (G.u || 0)) { G = g; if ((G.e || 0) > (P.e || 0)) { P = blankP(G.e); ses = null; } return true; } return false; }
async function connect() {
  if (!window.claude?.use) return; db = await window.claude.use('db'); if (!db) { if (window.__m8Join) { joinErr = true; draw(); } return; }
  try {
    const [p, g] = await Promise.all([db.doc('math/progress').get(), db.doc('math/parent').get()]);
    if (p.metadata?.fromCache && !p.exists) return;
    const first = !G.code; takeG(parse(g)); P = mergeP(P, parse(p)); if ((G.e || 0) > (P.e || 0)) P = blankP(G.e);
    window.__m8Join = false; backfill(); ready = true; save(); if (first && G.code) go('home'); else if (!ses || ses.done) draw();
    db.doc('math/progress').onSnapshot(s => { const r = parse(s); if (!r) return; const was = JSON.stringify(P); P = mergeP(P, r); sentP = JSON.stringify(r); if (JSON.stringify(P) !== was) { LS.set('p', P); if (idle()) draw(); } }, () => setSync('offline'));
    db.doc('math/parent').onSnapshot(s => { if (takeG(parse(s))) { LS.set('g', G); if (idle()) draw(); } }, () => {});
  } catch { setSync('offline'); if (window.__m8Join) { joinErr = true; draw(); } }
}
const idle = () => view !== 'ses' && view !== 'log' && view !== 'lesson' && !document.activeElement?.matches('input');

// ---------- learning rules ----------
const rec = k => P.sk[k] || { n: 0, c: 0, h: '', dd: 0, t: '', st: '', due: '', rk: '', rc: 0, f: 0 };
const right = h => [...h].filter(x => x === '1').length;
// 'active' = she has opened the lesson and is working on it. A miss on the check-up alone doesn't start a skill.
const isD = k => rec(k).st === 'D', active = k => !isD(k) && !!P.les[k], stuck = k => { const r = rec(k); return active(k) && (r.f >= 2 || (r.h.length === 10 && right(r.h) <= 5)); };
const state = k => { const r = rec(k); return r.st === 'D' ? 'D' : stuck(k) ? 'H' : active(k) ? 'L' : ''; };
const doneT = t => t.k.every(isD);
// Every question she answers, as 'time|skill|seed|choice|right|mode'. Skill + seed rebuild the exact question, so generators in questions.js must not change for existing skills.
let lastT = 0;
function answer(k, ok, mode, s, pick) {
  if (s != null) { lastT = Math.max(Date.now(), lastT + 1); (P.log ||= []).push([lastT, k, s, pick ?? '', ok ? 1 : 0, mode[0]].join('|')); if (P.log.length > 4000) P.log.shift(); }
  const r = { ...rec(k) }, d = today(); r.n++; if (ok) r.c++; r.h = (r.h + (ok ? 1 : 0)).slice(-10); if (r.t !== d) r.dd++; r.t = d; if (!r.st) r.st = 'L';
  if (mode === 'recheck') {
    r.rk += ok ? 1 : 0;
    if (r.rk.length >= 4) { if (right(r.rk) >= 3) { r.rc = 1; r.due = ''; r.st = 'D'; } else { r.st = 'L'; r.rc = 0; r.due = ''; r.kn = 0; r.h = r.rk; r.dd = 1; } r.rk = ''; }
  } else if (r.st === 'D') { if (mode === 'test' && !ok && r.rc) { r.rc = 0; r.due = d; } else if (mode === 'test' && !ok) r.due = d; }
  else if (r.h.length === 10 && right(r.h) >= 8 && r.dd >= 2) { r.st = 'D'; r.due = addDays(d, 21); r.rc = 0; r.f = 0; }
  P.sk[k] = r; P.days[d] = (P.days[d] || 0) + 1;
  const dr = (P.dr ||= {})[d] || [0, 0]; P.dr[d] = ok ? [dr[0] + 1, dr[1]] : [dr[0], dr[1] + 1]; // right and wrong per day
  if (P.td?.d !== d) P.td = { d, sk: {} }; const v = P.td.sk[k] || [0, 0]; P.td.sk[k] = ok ? [v[0] + 1, v[1]] : [v[0], v[1] + 1]; // the latest day, skill by skill
  if (s != null && mode !== 'check') { const id = k + ':' + s; if (!ok) P.miss[id] = { d, f: 0 }; else if (P.miss[id]) P.miss[id] = { ...P.miss[id], f: 1 }; const ks = Object.keys(P.miss); if (ks.length > 250) ks.filter(x => P.miss[x].f).slice(0, 60).forEach(x => delete P.miss[x]); }
  P.hist[d] = Math.round(estimate().score * 10) / 10;
}
function prob(k) { const r = rec(k); if (!r.n) return .25; const p = (right(r.h) + .5) / (r.h.length + 1.2); return r.st === 'D' ? Math.max(p, r.rc ? .92 : .87) : Math.max(.25, p); }
function estimate() {
  let m = 0, v = 0, W = EXAM.reduce((a, t) => a + t.w, 0), seen = 0;
  for (const t of EXAM) for (const k of t.k) { const p = prob(k), q = t.w / W * FULL / t.k.length; m += p * q; v += p * (1 - p) * q; if (rec(k).n) seen++; }
  const z = (m - PASS + .5) / Math.sqrt(v + 9), phi = 1 / (1 + Math.exp(-1.702 * z)); return { score: m, odds: phi, seen };
}
const estReady = () => estimate().seen >= 15;
const oddsText = o => o < .05 ? 'under 5%' : o > .95 ? 'over 95%' : 'about ' + Math.round(o * 20) * 5 + '%';
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
// picks a fresh question whose wording hasn't been used lately, so small sets don't repeat back to back
function fresh(k) { const hash = q => { const t = strip(q.q + (q.fig || '').replace(/<svg.*?<\/svg>/gs, m => m.length)) + strip(q.opts[q.a].h); let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }; const old = P.seen[k] || []; let s, h; for (let i = 0; i < 40; i++) { s = newSeed(); h = hash(make(k, s)); if (!old.includes(h)) break; } P.seen[k] = [...old, h].slice(-8); return s; }
const sizeNow = () => { const d = today(); return d < '2027-03-01' ? 10 : d < '2027-04-01' ? 14 : 20; }, minsNow = () => ({ 10: 15, 14: 20, 20: 30 })[sizeNow()];
const nextNew = () => PATH.find(k => !isD(k) && !P.les[k]);
const missed = () => Object.entries(P.miss).filter(([, m]) => !m.f).map(([id, m]) => ({ k: id.split(':')[0], s: +id.split(':')[1], d: m.d })).filter(m => SK[m.k]);
function dailySet() {
  const size = sizeNow(), d = today(), due = PATH.filter(k => isD(k) && rec(k).due && rec(k).due <= d).sort((a, b) => rec(a).due < rec(b).due ? -1 : 1).slice(0, size >= 14 ? 2 : 1);
  const it = due.flatMap(k => Array.from({ length: 4 - rec(k).rk.length }, () => ({ k, m: 'recheck' })));
  const acc = k => rec(k).h ? right(rec(k).h) / rec(k).h.length : 0, L = PATH.filter(active).sort((a, b) => acc(a) - acc(b));
  const todayDone = k => rec(k).t === d, pool = [...L.filter(k => !todayDone(k)), ...L.filter(todayDone)];
  const n = nextNew(), focus = n && L.length < 3 ? n : pool[0] || n; const F = focus ? Array.from({ length: Math.min(size >= 20 ? 7 : 5, size - it.length) }, () => ({ k: focus })) : [];
  const rest = pool.filter(k => k !== focus).slice(0, 4), old = PATH.filter(isD).sort((a, b) => rec(a).t < rec(b).t ? -1 : 1), mix = [], left = size - it.length - F.length;
  for (let i = 0; i < left; i++) { const src = rest.length && (i % 3 < 2 || !old.length) ? rest : old.length ? old : [focus || PATH[0]]; mix.push({ k: src[(src === old ? Math.floor(i / 3) : i) % src.length] }); }
  return [...F, ...mix, ...it].slice(0, size);
}

// ---------- sessions ----------
let view = 'home', arg = null, pq = null, picked = -1, unlocked = false, msg = '';
const go = (v, a) => { view = v; arg = a ?? null; msg = ''; draw(); scrollTo(0, 0); };
function start(type, items, extra) { ses = { type, items, i: 0, res: [], ...extra }; pq = null; picked = -1; save(); go('ses'); }
const cur = () => ses.items[ses.i];
function question() { const it = cur(); if (it.s == null) { it.s = fresh(it.k); save(); } if (!pq || pq.k !== it.k || pq.seed !== it.s) pq = make(it.k, it.s); return pq; }
function nextCheck() { return TOPICS.find(t => !P.chk[t.id]); }
function startCheck(t) { start('check', t.k.map(k => ({ k })), { topic: t.id }); }
function startTest(full) {
  const it = []; for (const t of EXAM) { let n = full ? t.w + (t.id === 'pro' ? 1 : 0) : { num: 2, pro: 6, exp: 5, shp: 3, dat: 2, mon: 2 }[t.id]; let bag = []; while (n--) { if (!bag.length) bag = t.k.slice().sort(() => Math.random() - .5); it.push({ k: bag.pop() }); } }
  it.forEach(x => { x.s = fresh(x.k); }); it.sort(() => Math.random() - .5);
  start('test', it, { full, ans: Array(it.length).fill(-1), flag: {}, left: full ? 10800 : 3300, last: Date.now() });
}
function pick(i) {
  if (ses.type === 'test') { ses.ans[ses.i] = ses.ans[ses.i] === i ? -1 : i; save(); draw(); return; }
  if (cur().r != null) return; const it = cur(), q = question(), ok = i === q.a; it.r = ok ? 1 : 0; it.p = i;
  answer(it.k, ok, ses.type === 'check' ? 'check' : it.m || 'practice', it.s, i); ses.res.push({ k: it.k, ok });
  if (ses.type === 'check') { if (ok && !it.two) ses.items.splice(ses.i + 1, 0, { k: it.k, two: 1 }); else if (ok && it.two) { const r = P.sk[it.k]; r.st = 'D'; r.kn = 1; r.due = addDays(today(), 21); } save(); next(); return; }
  save(); draw(); $('#fb')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function next() {
  ses.i++; pq = null; if (ses.i >= ses.items.length) return finish(); save(); draw(); scrollTo(0, 0);
}
function finish() {
  if (ses.type === 'check') P.chk[ses.topic] = today();
  if (ses.type === 'skill') { const k = ses.items[0].k, r = P.sk[k], n = ses.res.filter(x => x.ok).length; r.f = n >= 4 ? 0 : (r.f || 0) + 1; }
  if (ses.type === 'daily') P.daily = today();
  ses.done = 1; save(); draw(); scrollTo(0, 0);
}
function gradeTest() {
  const by = {}; let c = 0; ses.items.forEach((it, i) => { const q = make(it.k, it.s), ok = ses.ans[i] === q.a, t = topicOf(it.k).id; by[t] = by[t] || [0, 0]; by[t][1]++; if (ok) { by[t][0]++; c++; } answer(it.k, ok, 'test', it.s, ses.ans[i]); });
  const T = { id: Date.now(), d: today(), full: ses.full ? 1 : 0, c, n: ses.items.length, by, w: ses.items.map((it, i) => ({ k: it.k, s: it.s, a: ses.ans[i] })).filter(x => x.a !== make(x.k, x.s).a), min: Math.round(((ses.full ? 10800 : 3300) - ses.left) / 60) };
  P.tests.push(T); P.hist[today()] = Math.round(estimate().score * 10) / 10; ses = null; save(); go('result', T.id);
}
setInterval(() => {
  if (!ses || ses.type !== 'test' || ses.done || view !== 'ses' || document.hidden) { if (ses) ses.last = Date.now(); return; }
  const now = Date.now(); ses.left = Math.max(0, ses.left - Math.min(5, (now - ses.last) / 1000)); ses.last = now; const e = $('#clock'); if (e) e.textContent = clock(ses.left); if (Math.floor(ses.left) % 5 === 0) LS.set('ses', ses); if (!ses.left) gradeTest();
}, 1000);
const clock = s => { s = Math.ceil(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`; };

// ---------- first-visit welcome: once per device, and only until practice has started anywhere ----------
let wel = 0, replay = false;
const showWel = () => replay || (LS.get('wel') !== (P.e || 0) && !Object.keys(P.days).length && !Object.keys(P.chk).length && !ses);
const WEL = [
  () => [`Welcome, ${esc(G.name)}!`, `<p>You\u2019re going for something big: testing out of 8th grade math. This is your climb to get there.</p><p>The goal is <b>52 of 65</b> questions right on <b>June 2</b>. You have ${daysTo(TEST)} days, and you only need a little at a time.</p>`,
    `<svg viewBox="0 0 400 260" aria-hidden="true"><path d="M0 260L70 205L130 220L215 130L262 150L330 62L400 120V260Z" fill="#ff9ecb"/><path d="M330 62L400 120V260H300Z" fill="#e0408c" opacity=".55"/><path d="M0 260L95 228L180 238L290 190L400 215V260Z" fill="#1b34a8"/><path d="M20 246C90 220 120 232 168 190S246 150 268 132 306 88 326 72" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="1 13" stroke-linecap="round"/><path d="M330 62V14" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M330 14l46 14-46 15z" fill="#ffd43b"/><circle cx="20" cy="246" r="10" fill="#ffd43b" stroke="#fff" stroke-width="4"/></svg>`],
  () => ['First, show what you know', `<p>The check-up has 7 short rounds. You can spread them over a few days. Anything you already know, you get to skip.</p><p>Some questions will be brand new to you, and that\u2019s fine. This isn\u2019t graded. If you haven\u2019t learned something, tap <b>I don\u2019t know this yet</b>.</p>`,
    `<svg viewBox="0 0 400 230" aria-hidden="true"><rect x="40" y="14" width="320" height="58" rx="15" fill="#fff"/><circle cx="72" cy="43" r="17" fill="#2646d4"/><path d="M64 43l6 7 11-14" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><text x="104" y="49" style="fill:#151a3d">Know it? Skip ahead.</text><rect x="40" y="86" width="320" height="58" rx="15" fill="#fff"/><circle cx="72" cy="115" r="17" fill="#ffd43b"/><path d="M72 106v18M63 115h18" stroke="#151a3d" stroke-width="4.5" stroke-linecap="round"/><text x="104" y="121" style="fill:#151a3d">New to you? You\u2019ll learn it.</text><rect x="40" y="158" width="320" height="58" rx="15" fill="none" stroke="#fff" stroke-width="3"/><text x="200" y="193" text-anchor="middle">I don\u2019t know this yet</text></svg>`],
  () => ['Then climb a little each day', `<p><b>Today\u2019s set</b> takes about ${minsNow()} minutes. Aim for 5 days a week. New skills start with a hands-on lesson.</p><p>A skill is done when you get <b>8 of your last 10</b> right, on at least 2 different days. A quick recheck comes about 3 weeks later.</p>`,
    `<svg viewBox="0 0 400 200" aria-hidden="true">${[...'MTWTFSS'].map((d, i) => `<rect x="${22 + i * 52}" y="20" width="44" height="50" rx="11" fill="${i < 5 ? '#ff9ecb' : 'none'}" stroke="${i < 5 ? '#ff9ecb' : '#ffffff80'}" stroke-width="3"/><text x="${44 + i * 52}" y="51" text-anchor="middle" style="fill:${i < 5 ? '#151a3d' : '#fff'}">${d}</text>`).join('')}${[1, 1, 0, 1, 1, 1, 1, 0, 1, 1].map((v, i) => `<circle cx="${38 + i * 36}" cy="118" r="13" fill="${v ? '#ffd43b' : 'none'}" stroke="${v ? '#ffd43b' : '#ffffff90'}" stroke-width="3"/>`).join('')}<text x="200" y="170" text-anchor="middle">8 of 10 right. Skill done!</text></svg>`],
  () => ['You\u2019ve got everything you need', `<p>Keep a calculator and scratch paper nearby. <b>Formulas</b> is always at the top, just like on the real test.</p><p>Every miss shows you how it works, and you can try it again in <b>Fix my mistakes</b>. If something stays tricky, ask a parent to work one with you.</p>`,
    `<svg viewBox="0 0 400 230" aria-hidden="true"><g transform="rotate(-5 120 120)"><rect x="40" y="26" width="170" height="186" rx="8" fill="#fff"/>${[56, 86, 116, 146, 176].map(y => `<path d="M40 ${y}H210" stroke="#cfd5f5" stroke-width="2"/>`).join('')}<text x="60" y="80" style="fill:#151a3d">y = 2x + 1</text><path d="M66 186L180 104" stroke="#e0408c" stroke-width="5" stroke-linecap="round"/><path d="M66 100V190H190" fill="none" stroke="#151a3d" stroke-width="3" stroke-linecap="round"/></g><rect x="246" y="30" width="122" height="178" rx="16" fill="#ff9ecb"/><path d="M340 30h12a16 16 0 0 1 16 16v146a16 16 0 0 1-16 16h-12z" fill="#e0408c" opacity=".3"/><rect x="260" y="46" width="94" height="38" rx="7" fill="#151a3d"/><text x="344" y="72" text-anchor="end">52</text>${[0, 1, 2, 3].map(a => [0, 1, 2].map(b => `<rect x="${260 + b * 33}" y="${98 + a * 25}" width="28" height="19" rx="5" fill="${b === 2 ? '#ffd43b' : '#fff'}"/>`).join('')).join('')}<g transform="rotate(28 222 170)"><rect x="214" y="92" width="16" height="104" fill="#ffd43b"/><path d="M214 196h16l-8 22z" fill="#fff"/><path d="M219 210h6l-3 8z" fill="#151a3d"/><rect x="214" y="80" width="16" height="14" rx="4" fill="#e0408c"/></g></svg>`]
];
function welHTML() {
  const [h, body, art] = WEL[wel](), last = wel === WEL.length - 1, fresh1 = nextCheck() && !Object.keys(P.chk).length;
  return `<section class="wel"><div><div class="art">${art}</div><div class="txt"><h1 id="wh" tabindex="-1">${h}</h1>${body}<div class="row"><button class="b y" data-a="${last ? (fresh1 ? 'welgo' : 'welskip') : 'welnext'}">${last ? (fresh1 ? 'Start the check-up' : 'Back to practice') : 'Next'}</button>${wel ? '<button class="b g" data-a="welback">Back</button>' : ''}${!last ? '<button class="lk" data-a="welskip">Skip</button>' : fresh1 ? '<button class="lk" data-a="welskip">Look around first</button>' : ''}</div><div class="pg" role="img" aria-label="Page ${wel + 1} of ${WEL.length}">${WEL.map((_, i) => `<u class="${i === wel ? 'on' : ''}"></u>`).join('')}</div></div></div></section>`;
}
const endWel = () => { LS.set('wel', P.e || 0); replay = false; wel = 0; };

// ---------- guided lessons: explore and predict (guide.js), then a worked example, then one on her own with hints ----------
let gd = null; // { k, i: step, ok, hints, bad: [] , q }
const gSteps = k => [...(GUIDE[k] || [{ key: 1 }]), { ex: 1 }, { turn: 1 }, { key: 2 }];
const whyLines = q => q.why.split('</p>').map(x => x.replace('<p>', '').trim()).filter(Boolean);
const gEx = k => [1, 2, 3, 4, 5].map(i => make(k, i * 7331)).sort((a, b) => whyLines(b).length - whyLines(a).length)[0];
function gStart(k) { if (!gd || gd.k !== k) { gd = { k, i: 0 }; gReset(); } return gd; }
function gReset() { Object.assign(gd, { ok: 0, hints: 0, bad: [], q: null, w: null }); }
const gStep = () => gSteps(gd.k)[gd.i];
const mixUp = (a, seed) => { let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; return a.map((x, i) => [((h ^ (i * 2654435761)) >>> 0) % 997, x]).sort((p, q) => p[0] - q[0]).map(x => x[1]); };
const gOpt = (h, i, st) => `<button class="opt ${st === 1 ? 'good' : st === 2 ? 'bad' : ''}" data-a="gpick" data-v="${i}" ${st ? 'disabled' : ''}><b>${'ABCD'[i]}</b><span>${h}</span></button>`;
function gNote() { // the feedback box, filled in place so a widget she is moving is never redrawn
  const st = gStep(), e = $('#gfb'); if (!e) return; let h = '';
  if (st.ex || st.key) h = '';
  else if (gd.ok) h = `<div class="fb r"><h3>${['Yes!', 'You got it!', 'That\u2019s it!', 'Nice!'][gd.i % 4]}</h3>${st.y ? `<p>${st.y}</p>` : st.turn ? `<div class="why">${gd.q.why}</div>` : ''}</div>`;
  else if (st.turn && (gd.hints || gd.bad.length)) { const q = gd.q, n = q.opts[gd.bad.at(-1)]?.n, L = whyLines(q).slice(0, gd.hints); h = `<div class="fb">${gd.bad.length ? `<p style="margin:0"><b>Not quite.</b> ${n || 'Try a hint, then pick again.'}</p>` : ''}${L.map((x, i) => `<p><b>Hint ${i + 1}:</b> ${x}</p>`).join('')}</div>`; }
  else if (gd.bad.length || gd.hints) h = `<div class="fb">${gd.bad.length ? '<p style="margin:0"><b>Not quite. Try another one.</b></p>' : ''}<p><b>Hint:</b> ${st.h}</p></div>`;
  e.innerHTML = h; const n = $('#gn'); if (n) n.disabled = !gd.ok; const hb = $('#gh'); if (hb) { hb.hidden = !!gd.ok || (st.turn && gd.hints >= whyLines(gd.q).length); hb.textContent = st.w && gd.hints ? 'Show me' : st.turn && gd.hints ? 'Another hint' : 'Hint'; if (st.q && gd.hints) hb.hidden = true; }
}
const gHit = () => { if (gd && !gd.ok) { gd.ok = 1; gNote(); $('#gfb')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
function gHTML(k, inSet) {
  gStart(k); const S = gSteps(k), st = S[gd.i], n = S.length; let body = '';
  const bul = `<div class="les"><ul>${SK[k].l.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
  if (st.w) body = `<p class="stem">${st.t}</p><div id="gw" class="gw"></div>`;
  else if (st.q) { const O = mixUp(st.a.map((h, i) => [h, i]), st.q); body = `<p class="stem">${st.q}</p><div class="opts">${O.map(([h, i], j) => gOpt(h, j, gd.ok && i === 0 ? 1 : gd.bad.includes(j) ? 2 : gd.ok ? 3 : 0)).join('')}</div>`; }
  else if (st.ex) { const q = gd.q ||= gEx(k), L = whyLines(q), c = gd.hints; body = `<p class="soft">Watch one get solved. Think about each step before you show it.</p><div style="margin-top:12px">${stemHTML(q)}</div><div class="exo">${q.opts.map((o, i) => `<div class="${c > L.length && i === q.a ? 'on' : ''}"><b>${'ABCD'[i]}</b> ${o.h}</div>`).join('')}</div><ol class="stp">${L.slice(0, c).map(x => `<li>${x}</li>`).join('')}</ol>${c > L.length ? `<p class="ans" style="font-weight:600;margin-top:12px">Answer: ${q.opts[q.a].h}</p>` : `<button class="b" style="margin-top:16px" data-a="gshow">${c === L.length ? 'Show the answer' : c ? 'Show the next step' : 'Show the first step'}</button>`}`; if (c > L.length) gd.ok = 1; }
  else if (st.turn) { const q = gd.q ||= make(k, fresh(k)); body = `<p class="soft">Your turn. Take your time and use a hint if you want one. This one doesn\u2019t count.</p><div style="margin-top:12px">${stemHTML(q)}</div><div class="opts">${q.opts.map((o, i) => gOpt(o.h, i, gd.ok && i === q.a ? 1 : gd.bad.includes(i) ? 2 : gd.ok ? 3 : 0)).join('')}</div>`; }
  else { gd.ok = 1; body = `${st.key === 2 ? '<p class="soft">Lesson done. Here\u2019s what to remember.</p>' : ''}${bul}`; }
  const last = gd.i === n - 1;
  return `<div class="w"><div class="q"><div class="row sp"><span class="soft">${inSet ? 'Lesson' : topicOf(k).t}</span>${last ? '' : `<button class="lk2" data-a="gskip">Skip the lesson</button>`}</div><h2 style="margin-top:2px">${SK[k].t}</h2><div class="gdots" role="img" aria-label="Step ${gd.i + 1} of ${n}">${S.map((_, i) => `<u class="${i < gd.i ? 'dn' : i === gd.i ? 'on' : ''}"></u>`).join('')}</div>${body}<div id="gfb" aria-live="polite"></div>
  <div class="act">${last ? `<button class="b" data-a="${inSet ? 'lesdone' : 'skill'}" data-v="${k}">${inSet ? 'Start the questions' : 'Practice this'}</button><button class="b s" data-a="gagain">Do the lesson again</button>${inSet ? '' : `<button class="b s" data-a="topic" data-v="${topicOf(k).id}">Back to ${topicOf(k).t}</button>`}` : `<button class="b" id="gn" data-a="gnext" ${gd.ok ? '' : 'disabled'}>Next</button>${gd.i ? '<button class="b s" data-a="gback">Back</button>' : ''}${st.ex || st.key ? '' : '<button class="b s" id="gh" data-a="ghint">Hint</button>'}<button class="b s" data-a="${inSet ? 'tab' : 'topic'}" data-v="${inSet ? 'home' : topicOf(k).id}">${inSet ? 'Save and stop' : 'Close'}</button>`}</div></div></div>`;
}
function gMount() { const e = $('#gw'), st = gd && gStep(); if (e && st?.w) gd.w = WIDGET[st.w](e, st.o, gHit); if ($('#gfb')) gNote(); }

// ---------- drawing ----------
const seg = t => `<div class="seg" role="img" aria-label="${t.k.filter(isD).length} of ${t.k.length} skills done">${t.k.map(k => `<u class="${state(k)}"></u>`).join('')}</div>`;
const legend = `<div class="key"><span><u></u>Not started</span><span><u class="L"></u>Learning</span><span><u class="H"></u>Tricky, ask for help</span><span><u class="D"></u>Done</span></div>`;
const dots = h => `<div class="dots" role="img" aria-label="${right(h)} of the last ${h.length} right">${Array.from({ length: 10 }, (_, i) => `<u class="${h[i] === '1' ? 'y1' : h[i] === '0' ? 'n1' : ''}"></u>`).join('')}</div>`;
function week() { const d = new Date(), mon = addDays(today(), -((d.getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => addDays(mon, i)); }
const dayOn = d => (P.days[d] || 0) >= 8;
function streak() { let n = 0, m = week()[0]; const full = a => Array.from({ length: 7 }, (_, i) => addDays(a, i)).filter(dayOn).length >= 5; if (full(m)) n++; for (m = addDays(m, -7); full(m); m = addDays(m, -7)) n++; return n; }
// Right and wrong totals. Every answer counts: check-up, practice, tests and redone mistakes.
const tally = ks => ks.reduce((a, k) => [a[0] + rec(k).c, a[1] + rec(k).n - rec(k).c], [0, 0]);
const rw = ([a, b]) => `${a} right, ${b} wrong`, pct = ([a, b]) => a + b ? Math.round(a / (a + b) * 100) : 0;
// Answers given before the app kept daily counts: rebuild the latest day when every skill touched that day was new that day.
function backfill() {
  const d = Object.keys(P.days).sort().pop(); if (!d || (P.dr?.[d] && P.dr[d][0] + P.dr[d][1] === P.days[d] && P.td?.d === d)) return;
  const ks = Object.keys(P.sk).filter(k => rec(k).t === d && rec(k).dd === 1), t = tally(ks); if (t[0] + t[1] !== P.days[d]) return;
  (P.dr ||= {})[d] = t; P.td = { d, sk: Object.fromEntries(ks.map(k => [k, tally([k])])) };
}
function dayHTML() {
  const d = P.td?.d, t = d && P.dr?.[d]; if (!t) return ''; const whole = t[0] + t[1] === P.days[d], is = d === today(), ks = Object.keys(P.td.sk).filter(k => SK[k]).sort((a, b) => P.td.sk[b][1] - P.td.sk[a][1]);
  const by = TOPICS.map(T => [T.t, ks.filter(k => T.k.includes(k)).reduce((a, k) => [a[0] + P.td.sk[k][0], a[1] + P.td.sk[k][1]], [0, 0])]).filter(x => x[1][0] + x[1][1]);
  return `<section class="les" style="margin-top:18px"><h3>${is ? 'Today' : 'Last practice, ' + dt(d).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h3><p class="big" style="margin-top:10px;font-size:clamp(34px,6vw,50px)">${rw(t)}</p><p style="margin-top:8px">${pct(t)}% of ${t[0] + t[1]} answers${whole ? '' : '. Earlier answers from this day aren\u2019t split out'}</p><span class="rb" style="margin-top:12px" aria-hidden="true"><u style="flex:${t[0]}"></u><u class="x" style="flex:${t[1]}"></u></span>
  ${by.length > 1 ? `<div class="two" style="gap:0 40px;margin-top:10px">${by.map(x => `<div class="dl"><span>${x[0]}</span><b>${rw(x[1])}</b></div>`).join('')}</div>` : ''}<button class="b" style="margin-top:16px" data-a="log" data-v="${d}">See every question</button><details style="margin-top:8px"><summary style="cursor:pointer;font-weight:500;min-height:44px;padding-top:9px">See each skill</summary>${ks.map(k => `<div class="dl"><span>${SK[k].t}</span><b>${rw(P.td.sk[k])}</b></div>`).join('')}</details></section>`;
}
const logRows = () => (P.log || []).map(x => { const [t, k, s, p, ok, m] = x.split('|'); return { t: +t, d: iso(new Date(+t)), k, s: +s, p: p === '' ? null : +p, ok: ok === '1', m }; }).filter(x => SK[x.k]);
function logDays() { return [...new Set([...logRows().map(x => x.d), ...Object.values(P.miss).map(m => m.d), ...Object.keys(P.days)])].sort().reverse(); }
function logFor(d) {
  const L = logRows().filter(x => x.d === d), have = new Set(L.map(x => x.k + ':' + x.s));
  const old = Object.entries(P.miss).filter(([id, m]) => m.d === d && !have.has(id) && SK[id.split(':')[0]]).map(([id]) => ({ t: 0, d, k: id.split(':')[0], s: +id.split(':')[1], p: null, ok: false, m: 'p' }));
  return { rows: [...old, ...L], gap: Math.max(0, (P.days[d] || 0) - L.length - old.length) };
}
let logF = 'all', logBack = 'prog';
const logBody = x => { const q = make(x.k, x.s); return `${q.fig ? `<div class="figw">${q.fig}</div>` : ''}<div class="opts">${q.opts.map((o, i) => `<div class="opt ${i === q.a ? 'good' : i === x.p ? 'bad' : ''}"><b>${'ABCD'[i]}</b><span>${o.h}${i === x.p || (i === q.a && x.ok) ? ' <span class="sm" style="font-weight:600">(picked)</span>' : i === q.a ? ' <span class="sm" style="font-weight:600">(right answer)</span>' : ''}</span></div>`).join('')}</div>${x.p === -1 ? `<p style="margin-top:12px;font-weight:500">${x.m === 't' ? 'Left blank.' : 'Tapped \u201cI don\u2019t know this yet.\u201d'}</p>` : ''}${!x.ok && x.p >= 0 && x.p !== null && q.opts[x.p]?.n ? `<p style="margin-top:12px">${q.opts[x.p].n}</p>` : ''}<div class="why" style="margin-top:12px">${q.why}</div>`; };
function logHTML() {
  const days = logDays(), d = days.includes(arg) ? arg : days[0]; if (!d) return `<div class="w sec"><h2>Questions</h2><p style="margin-top:8px">No answers yet.</p></div>`;
  const { rows, gap } = logFor(d), i = days.indexOf(d), n = { all: rows.length, wrong: rows.filter(x => !x.ok).length, right: rows.filter(x => x.ok).length }, L = rows.map((x, j) => ({ ...x, j })).filter(x => logF === 'all' || x.ok === (logF === 'right'));
  return `<div class="w sec" style="max-width:860px"><button class="b s" data-a="logback">Back</button><h2 style="margin-top:20px">${d === today() ? 'Today\u2019s questions' : dt(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
  ${days.length > 1 ? `<div class="row" style="margin-top:12px"><button class="b s" data-a="log" data-v="${days[i + 1] || ''}" ${days[i + 1] ? '' : 'disabled'}>Earlier day</button><button class="b s" data-a="log" data-v="${days[i - 1] || ''}" ${days[i - 1] ? '' : 'disabled'}>Later day</button></div>` : ''}
  <div class="row" style="margin-top:16px;gap:8px" role="group" aria-label="Show">${[['all', 'All'], ['wrong', 'Wrong'], ['right', 'Right']].map(([v, t]) => `<button class="b ${logF === v ? '' : 's'}" data-a="logf" data-v="${v}" aria-pressed="${logF === v}">${t} (${n[v]})</button>`).join('')}</div>
  ${gap ? `<p class="soft sm" style="margin-top:14px">${gap} more ${gap === 1 ? 'answer' : 'answers'} from this day only ${gap === 1 ? 'has' : 'have'} a count. The app started saving every question on December 28.</p>` : ''}
  <div style="margin-top:8px">${L.map(x => `<details class="lq" data-i="${x.j}"><summary><span class="mk ${x.ok ? 'ok' : 'no'}">${x.ok ? 'Right' : 'Wrong'}</span><span><span class="sm soft">${SK[x.k].t}${x.m === 'c' ? ', check-up' : x.m === 't' ? ', test' : x.m === 'r' ? ', recheck' : ''}</span><span class="qs">${make(x.k, x.s).q}</span></span></summary><div class="lb"></div></details>`).join('') || `<p style="margin-top:16px">${logF === 'all' ? 'No saved questions for this day.' : `None ${logF} here.`}</p>`}</div></div>`;
}
document.addEventListener('toggle', e => { const x = e.target; if (!x.matches?.('.lq') || !x.open) return; const b = x.querySelector('.lb'); if (!b.innerHTML) { const days = logDays(), d = days.includes(arg) ? arg : days[0]; b.innerHTML = logBody(logFor(d).rows[+x.dataset.i]); } }, true);
function rwHTML() {
  const all = tally(Object.keys(SK)); if (!(all[0] + all[1])) return '';
  const days = Object.keys(P.dr || {}).filter(d => P.dr[d][0] + P.dr[d][1] === P.days[d]).sort().reverse().slice(0, 7);
  return `<h3 style="margin-top:34px">All answers so far</h3><p style="margin-top:8px"><b style="font-weight:600;font-size:22px">${rw(all)}</b> <span class="soft">${pct(all)}% of ${all[0] + all[1]} answers</span></p><div class="two" style="margin-top:4px">${[...EXAM, TOPICS[0]].map(t => { const c = tally(t.k), n = c[0] + c[1]; return `<button class="rw" data-a="topic" data-v="${t.id}"><span>${t.t}</span><b>${n ? rw(c) : 'No answers yet'}</b><span class="rb" aria-hidden="true">${n ? `<u style="flex:${c[0]}"></u><u class="x" style="flex:${c[1]}"></u>` : ''}</span></button>`; }).join('')}</div><p class="soft sm" style="margin-top:12px">Tap a topic to see each skill. \u201cI don\u2019t know this yet\u201d counts as wrong.</p>
  ${days.length ? `<h3 style="margin-top:26px">Recent days</h3>${days.map(d => `<div class="line"><span>${d === today() ? 'Today' : dt(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span><span class="row"><b style="font-weight:600">${rw(P.dr[d])}</b><button class="b s" data-a="log" data-v="${d}">See questions</button></span></div>`).join('')}` : ''}`;
}
const missedHTML = () => { const m = missed().sort((a, b) => a.d < b.d ? 1 : -1), list = m.slice(0, 20); return list.length ? `<h3 style="margin-top:32px">Questions she missed</h3><p class="soft sm">${m.length > 20 ? `The latest 20 of ${m.length}. ` : ''}Tap one to see it with the answer. They leave the list once she gets them right in Fix my mistakes. Check-up misses aren\u2019t listed.</p>${list.map(x => { const q = make(x.k, x.s); return `<details class="ex"><summary style="cursor:pointer;font-weight:500">${SK[x.k].t} <span class="soft sm">${nice(x.d)}</span></summary><div class="stem" style="margin-top:14px">${q.q}</div>${q.fig ? `<div class="figw">${q.fig}</div>` : ''}<p class="ans">Answer: ${q.opts[q.a].h}</p><div class="why">${q.why}</div></details>`; }).join('')}` : ''; };
function climb() {
  const el = $('#climb'); if (!el) return; const W = el.clientWidth, H = el.clientHeight, L = 30, R = 34, T = 34, B = 28;
  const h = Object.entries(P.hist).sort((a, b) => a[0] < b[0] ? -1 : 1), s0 = h[0]?.[0] && h[0][0] < today() ? h[0][0] : today(), span = Math.max(1, (dt(TEST) - dt(s0)) / 864e5);
  const x = d => L + (dt(d) - dt(s0)) / 864e5 / span * (W - L - R), y = v => H - B - v / FULL * (H - B - T); let s = '';
  for (const v of [0, 20, 40]) s += `<text x="${L - 8}" y="${y(v) + 5}" text-anchor="end">${v}</text>`;
  s += `<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="#fff" stroke-width="2"/><line x1="${L}" x2="${W - R}" y1="${y(PASS)}" y2="${y(PASS)}" stroke="#ffd43b" stroke-width="3" stroke-dasharray="8 6"/><text x="${L}" y="${y(PASS) - 10}" style="fill:#ffd43b;font-weight:600">Goal: 52 of 65</text>`;
  let m = dt(s0); m = new Date(m.getFullYear(), m.getMonth() + 1, 1); let lx = -99; while (iso(m) < TEST) { const q = x(iso(m)); if (q - lx > 44 && q < W - R - 30) { s += `<text x="${q}" y="${H - 6}" text-anchor="middle">${m.toLocaleDateString('en-US', { month: 'short' })}</text>`; lx = q; } m.setMonth(m.getMonth() + 1); }
  const gx = x(TEST), gy = y(PASS), show = estReady(), pts = show ? h : [], last = pts.length ? [x(pts.at(-1)[0]), y(pts.at(-1)[1])] : [L, y(0)];
  s += `<path d="M${last[0]} ${last[1]}Q${(last[0] + gx) / 2} ${(last[1] * .45 + gy * .55)} ${gx} ${gy - 8}" fill="none" stroke="#ffffff90" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>`;
  if (pts.length > 1) { const a = pts.map(p => `${x(p[0])} ${y(p[1])}`); s += `<path d="M${x(pts[0][0])} ${y(0)}L${a.join('L')}L${last[0]} ${y(0)}Z" fill="#ff9ecb55"/><path d="M${a.join('L')}" fill="none" stroke="#ff9ecb" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`; }
  s += `<circle cx="${last[0]}" cy="${last[1]}" r="9" fill="#ff9ecb" stroke="#fff" stroke-width="3"/>` + (show ? `<text x="${last[0] + 14}" y="${last[1] + 20}" style="font-weight:600">${Math.round(estimate().score)} now</text>` : `<text x="${last[0] + 16}" y="${last[1] - 14}" style="font-weight:600">You start here</text>`);
  s += `<line x1="${gx}" x2="${gx}" y1="${gy}" y2="${gy - 36}" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M${gx} ${gy - 36}l26 8-26 9z" fill="#ff9ecb"/><circle cx="${gx}" cy="${gy}" r="6" fill="#ffd43b"/><text x="${W}" y="${H - 6}" text-anchor="end" style="font-weight:600">June 2</text>`;
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.innerHTML = s;
}
const VIEWS = {
  log: () => logHTML(),
  setup: () => window.__m8Join ? `<div class="hero"><div class="w" style="grid-template-columns:minmax(0,1fr);max-width:640px"><div><h1>${joinErr ? 'Couldn\u2019t load the climb' : 'Loading your climb\u2026'}</h1><p>${joinErr ? 'Check the internet connection, then open the family link again.' : 'This takes a few seconds the first time.'}</p></div></div></div>` : `<div class="hero"><div class="w" style="grid-template-columns:minmax(0,1fr);max-width:640px"><div><h1>Set up the climb</h1><p>A parent does this once, on a parent\u2019s phone.</p></div></div></div><div class="w sec" style="max-width:640px"><form id="setup"><label for="nm">Student's first name</label><input type="text" id="nm" maxlength="20" autocomplete="off"><label for="cd">Parent code (4 digits)</label><input type="tel" inputmode="numeric" id="cd" maxlength="4" autocomplete="off"><p class="soft sm" style="margin-top:8px">The code opens the Parent page, where you can see progress and start over.</p><p class="err" id="er">${esc(msg)}</p><button class="b" style="margin-top:14px">Start</button></form></div>`,
  home: () => {
    if (showWel()) return welHTML();
    const c = nextCheck(), m = missed().length, dl = daysTo(TEST), wk = week(), on = wk.filter(dayOn).length, st = streak(), any = Object.keys(P.chk).length, e = estimate(), dd = P.daily === today(), resume = ses && !ses.done;
    const lead = resume ? 'Pick up right where you stopped.' : c ? (any ? `Next check-up round: ${c.t}. It finds what you already know so you can skip it.` : 'Start with the check-up. It finds what you already know, so you can skip it.') : dd ? 'Today\u2019s set is done. Anything more is extra climbing.' : `Today\u2019s set is ${sizeNow()} questions, about ${minsNow()} minutes.`;
    const main = resume ? `<button class="b y" data-a="resume">Keep going</button>` : c ? `<button class="b y" data-a="check">${any ? 'Next round' : 'Start the check-up'}</button><button class="b g" data-a="daily">Today's set</button>` : `<button class="b y" data-a="daily">${dd ? 'Do another set' : 'Start today\u2019s set'}</button>`;
    return `<section class="hero"><div class="w"><div><h1>${dl > 0 ? `${dl} days to go, ${esc(G.name)}` : dl === 0 ? `Test day, ${esc(G.name)}!` : `Nice climbing, ${esc(G.name)}`}</h1><p>${lead}</p><div class="row">${main}${m ? `<button class="b g" data-a="fix">Fix my mistakes${m <= 20 ? ` (${m})` : ''}</button>` : ''}</div><div class="week" role="img" aria-label="${on} practice days this week">${wk.map((d, i) => `<span class="${dayOn(d) ? 'on' : ''} ${d === today() ? 'now' : ''}">${'MTWTFSS'[i]}</span>`).join('')}</div><p class="sm">${on >= 5 ? 'You hit 5 days this week.' : `${on} of 5 days this week.`}${on >= 5 ? (st > 1 ? ` That\u2019s ${st} weeks in a row!` : '') : st ? ` Reach 5 to make it ${st + 1} weeks in a row.` : ''}</p></div><svg id="climb" role="img" aria-label="${estReady() ? `Estimated score ${Math.round(e.score)} of 65. The goal is 52.` : 'The goal is 52 of 65 by June 2.'}"></svg></div></section>
    <section class="w sec"><h2>Topics</h2>${legend}<div class="tops">${[...EXAM, TOPICS[0]].map(t => { const n = t.k.filter(isD).length, fin = doneT(t); return `<button class="top" data-a="topic" data-v="${t.id}"><div><h3>${t.t}</h3><p class="soft sm">${t.d}</p></div>${seg(t)}<div class="row sp sm"><span>${n} of ${t.k.length} skills done</span><span class="soft">${t.w ? `about ${t.w} of 65 questions` : 'not on the test'}</span></div>${fin ? '<p style="font-weight:600;color:var(--ok)">Topic finished!</p>' : ''}</button>`; }).join('')}</div></section>`;
  },
  topic: () => {
    const t = TOPICS.find(x => x.id === arg), fin = doneT(t);
    return `<div class="w sec"><button class="b s" data-a="tab" data-v="home">Back to topics</button><div class="row sp" style="margin-top:20px"><div><h2>${t.t}</h2><p class="soft">${t.w ? `About ${t.w} of the 65 test questions` : 'Not on the test, but the test builds on these'}</p></div><button class="b" data-a="mix" data-v="${t.id}">Mix of this topic</button></div>
    ${fin ? '<div class="note"><b>You finished every skill here!</b></div>' : ''}
    <div style="margin-top:20px">${t.k.map(k => { const r = rec(k), s = state(k); return `${t.sub?.[k] ? `<h3 style="padding:20px 0 12px">${t.sub[k]}</h3>` : ''}<div class="sk"><div><h3 style="font-size:18px;font-weight:500">${SK[k].t}</h3><p class="sm soft">${s === 'D' ? (r.rc ? 'Done for good' : r.kn && r.due ? `You already knew this. Quick recheck ${r.due <= today() ? 'is ready' : nice(r.due)}` : r.due ? `Done. Quick recheck ${r.due <= today() ? 'is ready' : nice(r.due)}` : 'Done') : s === 'H' ? 'This one\u2019s tricky. Ask a parent to work one with you.' : active(k) && r.n ? `${right(r.h)} of your last ${r.h.length} right${r.h.length >= 10 && right(r.h) >= 8 ? '. One more day to finish!' : ''}` : r.n ? 'New to you' : 'Not started'}</p>${r.n ? `<p class="sm">${rw([r.c, r.n - r.c])}</p>` : ''}${active(k) && r.n ? dots(r.h) : ''}</div><div class="row"><button class="b s" data-a="lesson" data-v="${k}">Lesson</button><button class="b" data-a="skill" data-v="${k}">Practice</button></div></div>`; }).join('')}</div></div>`;
  },
  lesson: () => gHTML(arg),
  tests: () => {
    const T = P.tests.slice().reverse(), e = estimate(), r = ses && !ses.done && ses.type === 'test';
    return `<div class="w sec"><h2>Practice tests</h2><p class="soft" style="margin-top:6px;max-width:62ch">Just like the real one: no hints until the end, a calculator and scratch paper are fine, and the formula sheet is one tap away.</p>${r ? `<div class="note row sp"><b>You have a test in progress.</b><button class="b" data-a="resume">Keep going</button></div>` : ''}
    <div class="two" style="margin-top:22px"><div class="les"><h3>Full test</h3><p style="margin:8px 0 16px">65 questions, up to 3 hours. Best saved for spring, once most topics are done.</p><button class="b" data-a="test" data-v="1">Start the full test</button></div><div class="les"><h3>Short test</h3><p style="margin:8px 0 16px">20 questions, up to 55 minutes. Same mix of topics, same pace.</p><button class="b" data-a="test" data-v="">Start a short test</button></div></div>
    <h3 style="margin-top:32px">Your scores</h3>${T.length ? T.map(t => `<div class="line"><span><b>${t.c} of ${t.n}</b> <span class="soft">${Math.round(t.c / t.n * 100)}%, ${nice(t.d)}${t.full ? '' : ', short test'}</span></span><button class="b s" data-a="result" data-v="${t.id}">Look it over</button></div>`).join('') : '<p class="soft" style="margin-top:8px">No tests yet. 80% passes, which is 52 of 65.</p>'}</div>`;
  },
  result: () => {
    const t = P.tests.find(x => x.id === +arg); if (!t) return VIEWS.tests(); const p = Math.round(t.c / t.n * 100), need = Math.ceil(t.n * .8);
    return `<div class="w sec"><button class="b s" data-a="tab" data-v="tests">All tests</button><div class="two" style="margin-top:22px"><div><p class="big">${t.c} of ${t.n}</p><h2 style="margin-top:12px">${t.c >= need ? 'That would pass!' : `${need - t.c} more to pass`}</h2><p class="soft" style="margin-top:6px">${p}% in ${t.min} minutes. Passing is 80%, or ${need} right.</p></div><div>${EXAM.filter(x => t.by[x.id]).map(x => { const [c, n] = t.by[x.id]; return `<div class="tr"><span>${x.t}</span><b>${c} of ${n}</b><div class="bar"><u style="width:${c / n * 100}%"></u></div></div>`; }).join('')}</div></div>
    ${t.w.length ? `<h3 style="margin-top:36px">Questions to look over</h3>${t.w.map(m => { const q = make(m.k, m.s); return `<details class="ex"><summary style="cursor:pointer;font-weight:500">${SK[m.k].t}</summary><div class="stem" style="margin-top:14px">${q.q}</div>${q.fig ? `<div class="figw">${q.fig}</div>` : ''}<p class="ans">Answer: ${q.opts[q.a].h}</p><p class="soft">${m.a < 0 ? 'You left this blank.' : `You picked: ${q.opts[m.a].h}`}</p>${m.a >= 0 && q.opts[m.a].n ? `<p>${q.opts[m.a].n}</p>` : ''}<div class="why">${q.why}</div></details>`; }).join('')}` : '<h3 style="margin-top:36px">A perfect score. Wow!</h3>'}</div>`;
  },
  prog: () => {
    const e = estimate(), ok = estReady(), all = EXAM.flatMap(t => t.k), D = all.filter(isD).length, h = all.filter(stuck), nx = PATH.filter(k => !isD(k)).slice(0, 3);
    return `<div class="w sec"><h2>Progress</h2>${dayHTML()}<div class="two" style="margin-top:20px"><div><p class="big">${ok ? Math.round(e.score) + ' of 65' : D + ' of ' + all.length}</p><p style="margin-top:12px">${ok ? `Estimated score if the test were today. ${e.score >= PASS ? 'That would pass.' : `${Math.ceil(PASS - e.score)} more to reach 52.`} ${e.score >= 38 ? `Chance of passing today: ${oddsText(e.odds)}.` : ''}` : 'Skills done. Your estimated score shows up once you\u2019ve tried 15 skills.'}</p><p class="soft sm" style="margin-top:8px">${ok ? `${D} of ${all.length} skills done. ` : ''}The estimate is a best guess from your recent answers.</p></div><div><h3>Up next</h3>${nx.map(k => `<div class="line"><span>${SK[k].t}</span><button class="b s" data-a="skill" data-v="${k}">Practice</button></div>`).join('') || '<p>Every skill is done. Time for practice tests!</p>'}</div></div>
    ${rwHTML()}
    <h3 style="margin-top:34px">Skills by topic</h3><div class="two">${EXAM.map(t => `<div class="tr"><span>${t.t}</span><b>${t.k.filter(isD).length} of ${t.k.length}</b><div style="grid-column:1/-1">${seg(t)}</div></div>`).join('')}</div>${legend}
    <h3 style="margin-top:34px">Practice days</h3><p class="soft sm">Last 26 weeks. ${(n => n === 1 ? '1 day' : n + ' days')(Object.keys(P.days).filter(dayOn).length)} so far.</p>${cal()}${h.length ? `<h3 style="margin-top:34px">Ask for help with</h3>${h.map(k => `<div class="line"><span>${SK[k].t}</span><button class="b s" data-a="lesson" data-v="${k}">Lesson</button></div>`).join('')}` : ''}<button class="b s" style="margin-top:32px" data-a="welshow">See the welcome again</button><p class="soft sm" id="sync" style="margin-top:20px">${syncText()}</p></div>`;
  },
  parent: () => {
    if (!unlocked) return `<div class="w sec" style="max-width:480px"><h2>Parent page</h2><form id="unlock"><label for="pc">Parent code</label><input type="password" inputmode="numeric" id="pc" maxlength="4" autocomplete="off"><p class="err">${esc(msg)}</p><button class="b" style="margin-top:14px">Open</button></form></div>`;
    const e = estimate(), all = EXAM.flatMap(t => t.k), D = all.filter(isD).length, h = PATH.filter(stuck), on14 = Array.from({ length: 14 }, (_, i) => addDays(today(), -i)).filter(dayOn).length, dS = daysTo(SIGN[0]), dE = daysTo(SIGN[1]);
    const tot = (dt('2027-05-01') - dt('2026-12-28')) / 864e5, gone = Math.max(0, tot - daysTo('2027-05-01')), pace = Math.min(all.length, Math.round(all.length * gone / tot));
    return `<div class="w sec"><div class="row sp"><h2>Parent page</h2><button class="b s" data-a="lock">Lock</button></div>
    ${Object.keys(P.days).length ? '' : '<div class="les"><h3>Get her started</h3><ol style="margin:10px 0 0;padding-left:22px;display:grid;gap:6px"><li>Scan the code under Add a device with her iPad.</li><li>She\u2019ll see a welcome that explains everything the first time she opens it.</li></ol></div>'}
    <div class="note">${dE < 0 ? 'The sign-up window for the June test has closed.' : dS > 0 ? `Sign-up for the June test runs April 16 to 29. It opens in ${dS} days.` : `Sign-up for the June test is open now. It closes April 29, in ${dE} days.`} Ask the school counselor to confirm.</div>
    ${dayHTML()}
    <div class="two" style="margin-top:24px"><div><p class="big">${D} of ${all.length}</p><p style="margin-top:10px">test skills done. To finish by May 1, she would be at about ${pace} today.</p></div><div><p class="big">${estReady() ? Math.round(e.score) : '\u2013'}</p><p style="margin-top:10px">${estReady() ? `estimated score out of 65. Passing is 52. Chance of passing if the test were today: ${oddsText(e.odds)}.` : 'estimated score. It shows up once she has tried 15 skills.'}</p></div><div><p class="big">${on14}</p><p style="margin-top:10px">practice days in the last two weeks. The plan is 10.</p></div></div>
    <h3 style="margin-top:32px">Needs your help</h3>${h.length ? h.map(k => `<div class="line"><span><b style="font-weight:600">${SK[k].t}</b><br><span class="soft sm">${topicOf(k).t}. ${right(rec(k).h)} of the last ${rec(k).h.length} right</span></span><button class="b s" data-a="lesson" data-v="${k}">See the lesson</button></div>`).join('') : '<p class="soft" style="margin-top:6px">Nothing right now. A skill shows up here after two practice sets in a row with fewer than 4 of 6 right, or when half or more of her last 10 are wrong.</p>'}
    ${missedHTML()}
    ${rwHTML()}
    <h3 style="margin-top:32px">Add a device</h3><p class="soft sm" style="max-width:62ch">Scan this with the camera on your phone or her iPad, or send the link. Then tap Share and Add to Home Screen. Anyone with the link can open her practice, so keep it in the family.</p><div class="row" style="margin-top:12px"><div id="fqr" style="width:190px;background:#fff;border-radius:12px;overflow:hidden"></div><div style="flex:1 1 240px"><input type="text" id="flink" readonly aria-label="Family link" value="${esc(window.__m8Link())}"><button type="button" class="b s" style="margin-top:10px" data-a="copy">Copy link</button></div></div>
    <h3 style="margin-top:32px">Settings</h3><form id="sets" style="max-width:420px"><label for="s-nm">First name</label><input type="text" id="s-nm" maxlength="20" value="${esc(G.name)}"><label for="s-cd">New parent code (leave blank to keep it)</label><input type="tel" inputmode="numeric" id="s-cd" maxlength="4" autocomplete="off"><button class="b s" style="margin-top:14px">Save settings</button></form>
    <div style="margin-top:28px"><button class="b s" data-a="reset">${arg === 'sure' ? 'Tap again to erase all practice' : 'Start her practice over'}</button><p class="soft sm" style="margin-top:8px">Erases her answers and scores. Her name and the code stay.</p></div><p class="soft sm" id="sync" style="margin-top:20px">${syncText()}</p></div>`;
  },
  ses: () => {
    if (!ses) return VIEWS.home(); if (ses.done) return doneHTML(); if (ses.type === 'test') return testHTML();
    // A lesson comes before the questions the first time she meets a skill, and once for skills she started before guided lessons existed.
    const it = cur(), own = ses.type === 'skill' || (ses.type === 'daily' && it.k === ses.items[0].k), les = own && it.m !== 'recheck' && it.r == null && !isD(it.k) && !P.gl?.[it.k];
    if (les) return gHTML(it.k, 1);
    const q = question(), dn = it.r != null, chk = ses.type === 'check';
    const name = { check: `Check-up: ${TOPICS.find(t => t.id === ses.topic)?.t}`, daily: 'Today\u2019s set', fix: 'Fix my mistakes', skill: SK[it.k].t, mix: 'Topic mix' }[ses.type];
    return `<div class="w"><div class="q"><div class="row sp"><b style="font-weight:600">${name}</b><button class="b s" data-a="tab" data-v="home">Save and stop</button></div><div class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${ses.items.length}" aria-valuenow="${ses.i}"><u style="width:${ses.i / ses.items.length * 100}%"></u></div>
    ${ses.type !== 'skill' && !chk ? `<p class="soft sm" style="margin-bottom:8px">${it.m ? 'Recheck: ' : ''}${SK[it.k].t}</p>` : ''}${stemHTML(q)}<div class="opts">${q.opts.map((o, i) => `<button class="opt ${dn ? (i === q.a ? 'good' : i === it.p ? 'bad' : '') : ''}" data-a="pick" data-v="${i}" ${dn ? 'disabled' : ''}><b>${'ABCD'[i]}</b><span>${o.h}</span></button>`).join('')}</div>
    ${dn ? `<div class="fb ${it.r ? 'r' : 'x'}" id="fb" role="status"><h3>${it.r ? ['That\u2019s right!', 'Yes!', 'You got it!', 'Correct!'][ses.i % 4] : it.p < 0 ? 'Here\u2019s how it works' : 'Not quite'}</h3>${!it.r && it.p >= 0 && q.opts[it.p].n ? `<p>${q.opts[it.p].n}</p>` : ''}${it.r ? '' : `<p><b style="font-weight:600">Answer: ${q.opts[q.a].h}</b></p>`}${q.why}</div><div class="act"><button class="b" data-a="next" id="nx">${ses.i + 1 < ses.items.length ? 'Next question' : 'Finish'}</button></div>` : `<div class="act"><button class="b s" data-a="pick" data-v="-1">I don\u2019t know this yet</button>${chk ? '' : `<button class="b s" data-a="peek">Show the lesson</button>`}</div>`}</div></div>`;
  }
};
const stemHTML = q => `<div class="stem">${q.q}</div>${q.fig ? `<div class="figw">${q.fig}</div>` : ''}`;
function cal() { const a = addDays(week()[0], -175); return `<div class="cal" role="img" aria-label="Practice day calendar">${Array.from({ length: 7 }, (_, r) => Array.from({ length: 26 }, (_, c) => { const d = addDays(a, c * 7 + r); return `<u class="${dayOn(d) ? 'on' : ''}" ${d > today() ? 'style="opacity:.35"' : ''}></u>`; }).join('')).join('')}</div>`; }
function testHTML() {
  const q = question(), a = ses.ans[ses.i], blank = ses.ans.filter(x => x < 0).length;
  return `<div class="w"><div class="q" style="max-width:820px"><div class="row sp"><b style="font-weight:600">Question ${ses.i + 1} of ${ses.items.length}</b><span id="clock" style="font-weight:600;font-variant-numeric:tabular-nums">${clock(ses.left)}</span><button class="b s" data-a="tab" data-v="home">Pause</button></div><div style="height:20px"></div>${stemHTML(q)}<div class="opts">${q.opts.map((o, i) => `<button class="opt ${a === i ? 'pick' : ''}" data-a="pick" data-v="${i}" aria-pressed="${a === i}"><b>${'ABCD'[i]}</b><span>${o.h}</span></button>`).join('')}</div>
  <div class="act"><button class="b s" data-a="goq" data-v="${ses.i - 1}" ${ses.i ? '' : 'disabled'}>Back</button><button class="b" data-a="goq" data-v="${ses.i + 1}" ${ses.i + 1 < ses.items.length ? '' : 'disabled'}>Next</button><button class="b s" data-a="flag" aria-pressed="${!!ses.flag[ses.i]}">${ses.flag[ses.i] ? 'Unmark' : 'Mark to come back'}</button></div>
  <div class="pal">${ses.items.map((_, i) => `<button class="${ses.ans[i] >= 0 ? 'a' : ''} ${ses.flag[i] ? 'f' : ''} ${i === ses.i ? 'c' : ''}" data-a="goq" data-v="${i}" aria-label="Question ${i + 1}${ses.ans[i] >= 0 ? ', answered' : ''}${ses.flag[i] ? ', marked' : ''}">${i + 1}</button>`).join('')}</div>
  <div class="act row"><button class="b ${blank && !ses.sure ? 's' : 'y'}" data-a="turnin">${ses.sure ? 'Yes, turn it in' : 'Turn it in'}</button><span>${ses.sure ? (blank ? `${blank} still blank. A guess is better than a blank.` : 'All done? You can\u2019t change answers after this.') : `${ses.ans.length - blank} answered`}</span></div></div></div>`;
}
function doneHTML() {
  const n = ses.res.length, c = ses.res.filter(x => x.ok).length, ks = [...new Set(ses.res.map(x => x.k))], T = TOPICS.find(t => t.id === ses.topic), nc = nextCheck(), won = TOPICS.filter(t => doneT(t) && ks.some(k => t.k.includes(k)));
  if (ses.type === 'check') { const kn = T.k.filter(isD); return `<div class="w"><div class="q"><p class="soft">Check-up: ${T.t}</p><p class="big" style="margin-top:8px">${kn.length} of ${T.k.length}</p><h2 style="margin-top:12px">${kn.length ? 'skills you already know' : 'All new. That\u2019s what practice is for!'}</h2><div style="margin-top:20px">${T.k.map(k => `<div class="line"><span>${SK[k].t}</span><b style="font-weight:600;color:var(--${isD(k) ? 'ok' : 'soft'})">${isD(k) ? 'Know it' : 'To learn'}</b></div>`).join('')}</div><div class="act">${nc ? `<button class="b" data-a="check">Next round: ${nc.t}</button>` : `<button class="b" data-a="daily">Start today\u2019s set</button>`}<button class="b s" data-a="tab" data-v="home">Stop for now</button></div></div></div>`; }
  return `<div class="w"><div class="q"><p class="big">${c} of ${n}</p><h2 style="margin-top:12px">${c === n ? 'Every single one!' : c / n >= .8 ? 'Strong climbing.' : c / n >= .5 ? 'You\u2019re getting there.' : 'Tough set. That\u2019s how you learn it.'}</h2>${won.length ? `<div class="note"><b>Finished: ${won.map(t => t.t).join(', ')}!</b></div>` : ''}<div style="margin-top:20px">${ks.map(k => { const r = rec(k), s = state(k); return `<div class="line"><span>${SK[k].t}<br><span class="soft sm">${s === 'D' ? 'Done' : s === 'H' ? 'Tricky. Ask a parent to work one with you.' : `${right(r.h)} of your last ${r.h.length} right. Get 8 of 10, on 2 days, to finish.`}</span></span>${s === 'D' ? '' : dots(r.h)}</div>`; }).join('')}</div><div class="act">${missed().length ? '<button class="b" data-a="fix">Fix my mistakes</button>' : ''}<button class="b s" data-a="tab" data-v="home">Back to topics</button></div></div></div>`;
}
function draw() {
  if (!G.code) view = 'setup'; else if (view === 'setup') view = 'home';
  $('#app').innerHTML = VIEWS[view](); $('#nav').hidden = $('#fbtn').hidden = view === 'setup';
  $('#nav').querySelectorAll('button').forEach(b => { const on = b.dataset.v === ({ topic: 'home', lesson: 'home', result: 'tests', log: logBack, ses: ses?.type === 'test' ? 'tests' : 'home' }[view] || view); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  if (view === 'home' && showWel()) $('#nav').hidden = $('#fbtn').hidden = true;
  climb(); gMount(); if ($('#fqr')) window.__m8QR?.($('#fqr'));
}
const F = (n, d) => `<span class="fr"><span>${n}</span><span class="sr">/</span><span>${d}</span></span>`;
const SHEET = [['Length', [['1 mile', '1,760 yards'], ['1 yard', '3 feet'], ['1 foot', '12 inches'], ['1 kilometer', '1,000 meters'], ['1 meter', '100 centimeters'], ['1 centimeter', '10 millimeters']]], ['Volume and weight', [['1 gallon', '4 quarts'], ['1 quart', '2 pints'], ['1 pint', '2 cups'], ['1 cup', '8 fluid ounces'], ['1 liter', '1,000 milliliters'], ['1 ton', '2,000 pounds'], ['1 pound', '16 ounces'], ['1 kilogram', '1,000 grams'], ['1 gram', '1,000 milligrams']]], ['Circumference and area', [['Circumference of a circle', 'C = 2πr or C = πd'], ['Triangle', `A = ${F(1, 2)}bh`], ['Rectangle or parallelogram', 'A = bh'], ['Trapezoid', `A = ${F(1, 2)}(b₁ + b₂)h`], ['Circle', 'A = πr²']]], ['Surface area', [['Prism, lateral', 'S = Ph'], ['Prism, total', 'S = Ph + 2B'], ['Pyramid, lateral', `S = ${F(1, 2)}Pl`], ['Pyramid, total', `S = ${F(1, 2)}Pl + B`], ['Cylinder, lateral', 'S = 2πrh'], ['Cylinder, total', 'S = 2πrh + 2πr²']]], ['Volume', [['Prism or cylinder', 'V = Bh'], ['Pyramid or cone', `V = ${F(1, 3)}Bh`], ['Sphere', `V = ${F(4, 3)}πr³`]]], ['Lines', [['Slope-intercept form', 'y = mx + b'], ['Slope', `m = ${F('y₂ − y₁', 'x₂ − x₁')}`], ['Direct variation', 'y = kx']]], ['More', [['Simple interest', 'I = Prt'], ['Compound interest', 'A = P(1 + r)ᵗ'], ['Pythagorean theorem', 'a² + b² = c²']]], ['Time', [['1 year', '12 months'], ['1 year', '52 weeks'], ['1 week', '7 days'], ['1 day', '24 hours']]]];
const dlg = $('#dlg'), show = h => { $('#dlgb').innerHTML = h; dlg.showModal(); dlg.scrollTop = 0; };
const ACT = {
  log: v => { if (view !== 'log') { logBack = view === 'parent' ? 'parent' : 'prog'; logF = 'all'; } go('log', v); }, logf: v => { logF = v; const y = scrollY; draw(); scrollTo(0, y); }, logback: () => go(logBack),
  welnext: () => { wel++; draw(); scrollTo(0, 0); $('#wh')?.focus({ preventScroll: true }); }, welback: () => { wel--; draw(); scrollTo(0, 0); }, welskip: () => { endWel(); go('home'); }, welgo: () => { endWel(); const t = nextCheck(); t && startCheck(t); }, welshow: () => { replay = true; wel = 0; go('home'); },
  tab: v => { if ((view === 'parent' || view === 'log') && v !== 'parent') unlocked = false; if (ses?.done) ses = null; go(v); },
  topic: v => { if (ses?.done) ses = null; go('topic', v); }, lesson: v => { gd = null; go('lesson', v); },
  gnext: () => { if (!gd.ok) return; gd.i++; gReset(); if (gd.i === gSteps(gd.k).length - 1) { (P.gl ||= {})[gd.k] = today(); save(); } draw(); scrollTo(0, 0); }, gback: () => { gd.i--; gReset(); draw(); scrollTo(0, 0); }, gagain: () => { gd.i = 0; gReset(); draw(); scrollTo(0, 0); },
  gskip: () => { gd.i = gSteps(gd.k).length - 1; gReset(); draw(); scrollTo(0, 0); }, gshow: () => { gd.hints++; const y = scrollY; draw(); scrollTo(0, y); },
  ghint: () => { const st = gStep(); if (st.w && gd.hints) { gd.w.set(st.s); return gHit(); } gd.hints++; gNote(); $('#gfb').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
  gpick: v => { v = +v; const st = gStep(), ok = st.turn ? v === gd.q.a : mixUp(st.a.map((h, i) => i), st.q)[v] === 0; if (ok) gd.ok = 1; else { gd.bad.push(v); if (!st.turn) gd.hints = 1; } const y = scrollY; draw(); scrollTo(0, y); $('#gfb')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
  lesdone: v => { P.les[v] = 1; (P.gl ||= {})[v] ||= today(); gd = null; save(); draw(); scrollTo(0, 0); },
  peek: () => { const k = cur().k, q = make(k, 99 * 7331); show(`<div class="row sp"><h2>${SK[k].t}</h2><button class="b s" data-a="close">Close</button></div><div class="les"><ul>${SK[k].l.map(x => `<li>${x}</li>`).join('')}</ul></div><div class="ex"><h3 style="margin-bottom:12px">Example</h3>${stemHTML(q)}<p class="ans">Answer: ${q.opts[q.a].h}</p><div class="why">${q.why}</div></div>`); },
  formulas: () => show(`<div class="row sp"><h2>Formula sheet</h2><button class="b s" data-a="close">Close</button></div><p class="soft sm" style="margin-top:6px">You get this same sheet on the real test.</p><div class="fs">${SHEET.map(s => `<section><h3>${s[0]}</h3>${s[1].map(r => `<p><span>${r[0]}</span><b>${/^\d/.test(r[0]) ? '= ' : ''}${r[1]}</b></p>`).join('')}</section>`).join('')}</div>`),
  copy: async () => { const i = $('#flink'), b = $('[data-a=copy]'); try { await navigator.clipboard.writeText(i.value); b.textContent = 'Copied'; } catch { i.select(); } },
  close: () => dlg.close(), resume: () => { ses.last = Date.now(); go('ses'); },
  check: () => { const t = nextCheck(); t && startCheck(t); }, daily: () => start('daily', dailySet()),
  skill: v => { if (view === 'lesson') { P.les[v] = 1; (P.gl ||= {})[v] ||= today(); gd = null; } start('skill', Array.from({ length: 6 }, () => ({ k: v }))); },
  mix: v => { const t = TOPICS.find(x => x.id === v), a = t.k.filter(k => P.les[k] || isD(k)), src = (a.length ? a : t.k.slice(0, 2)).slice().sort(() => Math.random() - .5); start('mix', Array.from({ length: 10 }, (_, i) => ({ k: src[i % src.length] })), {}); },
  fix: () => start('fix', missed().sort((a, b) => a.d < b.d ? -1 : 1).slice(0, 10).map(m => ({ k: m.k, s: m.s }))),
  pick: v => pick(+v), next, test: v => startTest(!!v), goq: v => { v = +v; if (v < 0 || v >= ses.items.length) return; ses.i = v; ses.sure = 0; pq = null; save(); draw(); scrollTo(0, 0); },
  flag: () => { ses.flag[ses.i] = !ses.flag[ses.i]; save(); draw(); }, turnin: () => { if (ses.sure) return gradeTest(); ses.sure = 1; draw(); }, result: v => go('result', v),
  lock: () => { unlocked = false; go('home'); },
  reset: () => { if (arg !== 'sure') { arg = 'sure'; const y = scrollY; draw(); scrollTo(0, y); return; } G.e = G.u = Date.now(); P = blankP(G.e); ses = null; save(); go('parent'); msg = 'Practice erased.'; draw(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b.dataset.v); else if (e.target === dlg) dlg.close(); });
document.addEventListener('submit', e => {
  e.preventDefault(); const id = e.target.id, code = v => /^\d{4}$/.test(v);
  if (id === 'setup') { const n = $('#nm').value.trim(), c = $('#cd').value; if (!n || !code(c)) { $('#er').textContent = n ? 'The code needs 4 digits.' : 'Type a first name.'; return; } G = { ...G, name: n, code: c, u: Date.now() }; save(); unlocked = true; go('parent'); }
  if (id === 'unlock') { if ($('#pc').value === G.code) { unlocked = true; go('parent'); } else { msg = 'That code doesn\u2019t match.'; draw(); $('#pc').focus(); } }
  if (id === 'sets') { const n = $('#s-nm').value.trim(), c = $('#s-cd').value; if (c && !code(c)) { msg = 'The code needs 4 digits.'; draw(); return; } if (n) G.name = n; if (c) G.code = c; G.u = Date.now(); save('g'); msg = 'Settings saved.'; draw(); }
});
document.addEventListener('keydown', e => { if (view !== 'ses' || dlg.open || !ses || ses.done || e.metaKey || e.ctrlKey || e.target.matches('input')) return; const i = 'abcd'.indexOf(e.key.toLowerCase()), j = i >= 0 ? i : '1234'.indexOf(e.key); if (j >= 0 && e.key) $(`.opt[data-v="${j}"]:not(:disabled)`)?.click(); else if (e.key === 'Enter' && !e.target.closest('button')) $('#nx')?.click(); });
addEventListener('pagehide', () => { LS.set('ses', ses); if (ready) push(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && ready) push(); });
const ro = new ResizeObserver(climb); ro.observe($('#app'));
P = mergeP(blankP(), LS.get('p')) || P; if (LS.get('p')) P = { ...blankP(), ...LS.get('p') }; G = { ...G, ...(LS.get('g') || {}) }; ses = LS.get('ses'); if (ses) { if (ses.done || !ses.items?.every(x => SK[x.k])) ses = null; else ses.last = Date.now(); }
backfill(); draw(); connect();
}
