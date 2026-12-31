import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { initializeFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// PLEASE UPDATE THIS WITH YOUR ACTUAL FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "#add your firebase details",
  authDomain: "#add your firebase details",
  databaseURL: "#add your firebase details",
  projectId: "#add your firebase details",
  storageBucket: "#add your firebase details",
  messagingSenderId: "#add your firebase details",
  appId: "#add your firebase details"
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
