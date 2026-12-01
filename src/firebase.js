import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

export const firebaseConfig = {
  apiKey: "AIzaSyBU7gCj8rB0M4tS64wHRlvD46k446B4TFQ",
  authDomain: "hotel-26cfc.firebaseapp.com",
  projectId: "hotel-26cfc",
  storageBucket: "hotel-26cfc.firebasestorage.app",
  messagingSenderId: "917635775032",
  appId: "1:917635775032:web:af9e536bb083c5cacf84cd",
  measurementId: "G-1427H8WH62"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
