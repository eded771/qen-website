// QEN.US click counts for Top 10 lists (Firestore collection "clicks", project qent-39136).
// No sign-in, no personal data: one counter per list, item and month.
// The same browser counts at most once per item per day. tally_clicks.py re-ranks monthly.
import { app } from "./auth.js";
import { getFirestore, doc, setDoc, increment } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const db = getFirestore(app);
const hash = s => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

export async function countClick(list, item) {
  const month = new Date().toISOString().slice(0, 7);
  const day = new Date().toISOString().slice(0, 10);
  const key = `qc:${list}:${item}`;
  try { if (localStorage.getItem(key) === day) return; localStorage.setItem(key, day); } catch (e) {}
  const id = `${month}__${list}__${hash(item)}`.replace(/\//g, "_");
  try { await setDoc(doc(db, "clicks", id), { list, month, item, n: increment(1) }, { merge: true }); } catch (e) {}
}
