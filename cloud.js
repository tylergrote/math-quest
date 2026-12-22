// Keeps progress in sync between the family's devices through Firestore. The app only calls window.claude.use('db')
// (set up in index.html); this file answers that call. Same Firebase project and link style as Piano Quest and Guitar Quest.
import { firebaseConfig } from './firebase-config.js';
const APP = 'math', key = window.__m8Key;
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['127.0.0.1', 'localhost'].includes(location.hostname))) navigator.serviceWorker.register('sw.js').catch(() => {});
// A new version took over: reload into it, unless she's in the middle of questions or a parent is typing.
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!document.querySelector('.opt, form, dialog[open]')) location.reload(); });

async function connect() {
  const F = await import('./vendor/firebase.js'), app = F.initializeApp(firebaseConfig), auth = F.getAuth(app), fs = F.initializeFirestore(app, {});
  // Anonymous sign-in: no account for the player.
  await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('auth-timeout')), 15000), stop = F.onAuthStateChanged(auth, u => { if (u) { clearTimeout(t); stop(); ok(); } }); F.signInAnonymously(auth).catch(() => {}); });
  // Her progress is the family document; the parent's prizes, code and name are a second one, so two devices never overwrite each other.
  const ref = path => F.doc(fs, 'families', path === 'math/parent' ? key + '-parent' : key);
  const wrap = s => ({ exists: s.exists(), data: () => s.data(), metadata: { fromCache: s.metadata.fromCache } });
  const first = await F.getDoc(ref('math/progress'));
  if (first.exists() && (first.data().app || 'piano') !== APP) throw new Error('other-app'); // a link from one of the other games
  return { doc: path => ({
    get: async () => wrap(await F.getDoc(ref(path))),
    set: d => F.setDoc(ref(path), { ...d, app: APP, updatedAt: Date.now() }),
    onSnapshot: (cb, err) => F.onSnapshot(ref(path), s => cb(wrap(s)), err)
  }) };
}
(async () => { for (let i = 0; i < 40; i++) { try { return window.__m8Db(await connect()); } catch (e) { if (e.message === 'other-app') break; await new Promise(r => setTimeout(r, Math.min(60000, 4000 * (i + 1)))); if (i > 0) { /* the SDK can only start once per page */ break; } } } window.__m8Db(null); })();

// QR code and copy button for the family link (Parent page)
window.__m8QR = async el => {
  if (!window.qrcode) await new Promise(r => { const s = document.createElement('script'); s.src = 'vendor/qrcode.js'; s.onload = s.onerror = r; document.head.append(s); });
  if (!window.qrcode || !el) return; const q = window.qrcode(0, 'M'); q.addData(window.__m8Link()); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
};
if (document.querySelector('#fqr')) window.__m8QR(document.querySelector('#fqr'));
