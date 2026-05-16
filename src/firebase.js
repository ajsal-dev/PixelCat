import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { initializeFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// PLEASE UPDATE THIS WITH YOUR ACTUAL FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyCNJbK2Tk-F9rb0_SnmxjbF1bHGQEVadKY",
  authDomain: "pixelcat-ba8e8.firebaseapp.com",
  databaseURL: "https://pixelcat-ba8e8-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "pixelcat-ba8e8",
  storageBucket: "pixelcat-ba8e8.firebasestorage.app",
  messagingSenderId: "1044755622161",
  appId: "1:1044755622161:web:5142e156e70f72b6ce44b0"
};

let app;
let db = null;
let firestore = null;

try {
  app = initializeApp(firebaseConfig);
  db = getDatabase(app);
  // Force Long Polling to prevent Discord Activity from blocking WebChannels
  firestore = initializeFirestore(app, {
    experimentalForceLongPolling: true
  });
} catch (error) {
  console.error("Firebase initialization error:", error);
}

export { app, db, firestore };
