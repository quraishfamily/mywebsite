// منطق التصويت المشترك بين صفحة الجوال وشاشة النتائج.
// الجولة الأساسية = تاريخ اليوم بتوقيت الرياض (أو ما بعد ?s= مثل ?s=test).
// زر «جولة جديدة» في شاشة النتائج يرفع رقم الجولة، فتتبعه الشاشة وكل الجوالات المفتوحة تلقائيًا.
import { firebaseConfig, poll } from "./poll-config.js?v=5";

export { poll };
export const KEYS = ["a", "b", "c", "d", "e", "f"].slice(0, Math.min(6, poll.options.length));

const params = new URLSearchParams(location.search);
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
export const base = (params.get("s") || today).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 50) || today;
export const demo = params.has("demo");
export const roundId = n => (n > 0 ? `${base}-${n}` : base);

const zeros = () => Object.fromEntries(KEYS.map(k => [k, 0]));

// ---------- وضع التجربة: بدون Firebase، يعمل بين تبويبات المتصفح نفسه ----------
function demoBackend() {
  const ls = {
    get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const listeners = new Set();
  let ch = null; try { ch = new BroadcastChannel("poll-demo"); } catch (e) {}
  const fire = () => listeners.forEach(f => f());
  addEventListener("storage", e => { if (e.key && e.key.startsWith("poll-demo:")) fire(); });
  if (ch) ch.onmessage = fire;
  const changed = () => { if (ch) ch.postMessage(1); fire(); };
  const ctlKey = "poll-demo:ctl:" + base;
  return {
    watchRound(cb) { const f = () => cb((ls.get(ctlKey) || { n: 0 }).n); listeners.add(f); f(); },
    subscribe(round, cb) {
      const k = "poll-demo:" + round, f = () => cb({ ...zeros(), ...(ls.get(k) || {}) });
      listeners.add(f); f(); return () => listeners.delete(f);
    },
    async vote(round, i) {
      const k = "poll-demo:" + round, d = { ...zeros(), ...(ls.get(k) || {}) };
      d[KEYS[i]]++; ls.set(k, d); changed();
    },
    async nextRound() { const c = ls.get(ctlKey) || { n: 0 }; ls.set(ctlKey, { n: c.n + 1 }); changed(); }
  };
}

// ---------- Firebase Firestore ----------
async function firebaseBackend() {
  if (!firebaseConfig.projectId) {
    const e = new Error("poll-config.js فارغ"); e.code = "config-missing"; throw e;
  }
  const V = "10.12.2";
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const fs = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
  const db = fs.getFirestore(initializeApp(firebaseConfig));
  const ctl = fs.doc(db, "control", base);
  return {
    watchRound(cb, onErr) {
      fs.onSnapshot(ctl, s => cb(s.exists() ? Number(s.data().n) || 0 : 0), onErr);
    },
    subscribe(round, cb, onErr) {
      return fs.onSnapshot(fs.doc(db, "polls", round), s => cb({ ...zeros(), ...(s.exists() ? s.data() : {}) }), onErr);
    },
    async vote(round, i) {
      const ref = fs.doc(db, "polls", round);
      // أول صوت في الجولة ينشئ سجلها بأصفار، ثم يضيف الصوت
      const snap = await fs.getDoc(ref);
      if (!snap.exists()) {
        try { await fs.setDoc(ref, zeros()); } catch (_) { /* أنشأها جوال آخر قبلنا */ }
      }
      await fs.updateDoc(ref, { [KEYS[i]]: fs.increment(1) });
    },
    async nextRound() {
      const s = await fs.getDoc(ctl);
      if (s.exists()) await fs.updateDoc(ctl, { n: fs.increment(1) });
      else await fs.setDoc(ctl, { n: 1 });
    }
  };
}

export const backend = demo ? Promise.resolve(demoBackend()) : firebaseBackend();

export const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
export function tally(data) {
  const counts = KEYS.map(k => Math.max(0, Number(data[k]) || 0));
  const total = counts.reduce((a, b) => a + b, 0);
  return { counts, total, max: Math.max(0, ...counts) };
}
