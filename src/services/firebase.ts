import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyBTdLl4WHKtOV9hwP3VT8v2iFmp8N90pe8",
  authDomain: "midas-75de0.firebaseapp.com",
  projectId: "midas-75de0",
  storageBucket: "midas-75de0.firebasestorage.app",
  messagingSenderId: "65302304541",
  appId: "1:65302304541:web:5cf8134821a228becbb3f4",
  measurementId: "G-Y6DGKR6C9J"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Inicializa o Analytics se estivermos no lado do cliente
let analytics;
if (typeof window !== "undefined") {
  analytics = getAnalytics(app);
}

export { analytics };
