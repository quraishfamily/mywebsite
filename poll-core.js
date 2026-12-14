// منطق التصويت المشترك بين صفحة الجوال وشاشة النتائج.
// كل يوم جولة جديدة تلقائيًا (حسب توقيت الرياض)، ويمكن تحديد جولة يدويًا بـ ?s=test
import { firebaseConfig, poll } from "./poll-config.js";

export { poll };
export const KEYS = ["a", "b", "c", "d", "e", "f"].slice(0, Math.min(6, poll.options.length));

const params = new URLSearchParams(location.search);
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
export const session = (params.get("s") || today).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60) || today;
export const demo = params.has("demo") || !firebaseConfig.projectId;

const zeros = () => Object.fromEntries(KEYS.map(k => [k, 0]));

// ---------- وضع التجربة: بدون Firebase، يعمل بين تبويبات المتصفح نفسه ----------
function demoBackend() {
  const key = "poll-demo:" + session;
  const read = () => { try { return { ...zeros(), ...JSON.parse(localStorage.getItem(key) || "{}") }; } catch (e) { return zeros(); } };
  let ch = null; try { ch = new BroadcastChannel(key); } catch (e) {}
  let mine = () => {};
  return {
    subscribe(cb) {
      mine = cb;
      cb(read());
      addEventListener("storage", e => { if (e.key === key) cb(read()); });
      if (ch) ch.onmessage = () => cb(read());
    },
    async vote(i) {
      const d = read(); d[KEYS[i]]++;
      try { localStorage.setItem(key, JSON.stringify(d)); } catch (e) {}
      if (ch) ch.postMessage(1);
      mine(read());
    }
  };
}

// ---------- Firebase Firestore ----------
async function firebaseBackend() {
  const V = "10.12.2";
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const fs = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
  const db = fs.getFirestore(initializeApp(firebaseConfig));
  const ref = fs.doc(db, "polls", session);
  return {
    subscribe(cb, onErr) {
      fs.onSnapshot(ref, snap => cb({ ...zeros(), ...(snap.exists() ? snap.data() : {}) }), onErr);
    },
    async vote(i) {
      const k = KEYS[i];
      try {
        await fs.updateDoc(ref, { [k]: fs.increment(1) });
      } catch (e) {
        if (e.code !== "not-found") throw e;
        try { await fs.setDoc(ref, zeros()); } catch (_) { /* أنشأها جوال آخر قبلنا */ }
        await fs.updateDoc(ref, { [k]: fs.increment(1) });
      }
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
