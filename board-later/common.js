// Shared board helpers: top account bar, URL query params, date formatting
import { auth } from "../auth.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { UI, dateText } from "../labels.js";

export const $ = (id) => document.getElementById(id);
export const params = new URLSearchParams(location.search);

// Top-right account links; passes user state to cb(user).
export function accountBar(cb) {
  const box = $("acct");
  onAuthStateChanged(auth, (user) => {
    box.textContent = "";
    if (user) {
      const who = document.createElement("span");
      who.textContent = (user.displayName || user.email) + UI.sir + " | ";
      const out = document.createElement("a");
      out.href = "#"; out.textContent = UI.logout;
      out.onclick = (ev) => { ev.preventDefault(); signOut(auth); };
      box.append(who, out);
    } else {
      const a1 = document.createElement("a"); a1.href = "../login.html"; a1.textContent = UI.login;
      const a2 = document.createElement("a"); a2.href = "../login.html#signup"; a2.textContent = UI.signup;
      box.append(a1, document.createTextNode(" | "), a2);
    }
    if (cb) cb(user);
  });
}

export function when(ts) {
  if (!ts || !ts.toDate) return "";
  return dateText(ts.toDate());
}

export function setMsg(el, text, ok) {
  el.textContent = text || "";
  el.className = "msg " + (ok ? "ok" : "err");
}
