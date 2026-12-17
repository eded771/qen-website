// QEN.US board database (Firestore, project qent-39136)
import { app, auth } from "../auth.js";
import {
  getFirestore, collection, addDoc, getDoc, getDocs, deleteDoc, doc,
  query, orderBy, limit, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

export { auth };
export const db = getFirestore(app);

const posts = collection(db, "posts");
const RECENT = 300; // Load latest 300 posts and filter client-side (no composite index needed)

export async function recentPosts() {
  const snap = await getDocs(query(posts, orderBy("createdAt", "desc"), limit(RECENT)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getPost(id) {
  const snap = await getDoc(doc(db, "posts", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function addPost(user, p) {
  const ref = await addDoc(posts, {
    cat: p.cat,
    region: p.region,
    title: p.title,
    body: p.body,
    contact: p.contact || "",
    uid: user.uid,
    name: user.displayName || (user.email || "").split("@")[0],
    createdAt: serverTimestamp()
  });
  return ref.id;
}

export async function removePost(id) {
  await deleteDoc(doc(db, "posts", id));
}
