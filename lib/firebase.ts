import { initializeApp, getApps } from "firebase/app"
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  type User
} from "firebase/auth"
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  setDoc
} from "firebase/firestore"

const firebaseConfig = {
  apiKey: "AIzaSyCxyVCpuputw9h0SVsXiWXTCY331c_O4SI",
  authDomain: "digital-trust-score.firebaseapp.com",
  projectId: "digital-trust-score",
  storageBucket: "digital-trust-score.firebasestorage.app",
  messagingSenderId: "1090427578025",
  appId: "1:1090427578025:web:e2567f30895d852da66bb8"
}

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)

export const googleProvider = new GoogleAuthProvider()

export async function signInWithGoogle(): Promise<User | null> {
  const result = await signInWithPopup(auth, googleProvider)
  return result.user ?? null
}

export { collection, doc, getDocs, setDoc, onAuthStateChanged }

