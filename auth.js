// QEN.US Firebase sign-in config (project qent-39136)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyB28Tpr-YlLs8wCCXhdBKPDzhlRILE1Lf4",
  authDomain: "qent-39136.firebaseapp.com",
  projectId: "qent-39136",
  appId: "1:801696950596:web:e393c257c13ad1f1448f11"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
