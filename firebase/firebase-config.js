import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// TODO: Replace this with your actual Firebase project config from the Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyAnq0B9BmVdtus_M7mNzElV6_jMXby4YOI",
  authDomain: "campustruth-17cdf.firebaseapp.com",
  projectId: "campustruth-17cdf",
  storageBucket: "campustruth-17cdf.firebasestorage.app",
  messagingSenderId: "678816269895",
  appId: "1:678816269895:web:f83083a8da6af3ecc51362",
  measurementId: "G-5KRXX4X167"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
const db = getFirestore(app);

// Initialize Firebase Authentication and get a reference to the service
const auth = getAuth(app);

export { app, db, auth };
