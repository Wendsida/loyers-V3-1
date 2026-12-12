// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyC3QwJPM1lsHHWF--rdNbc3czafgt9kX9k",
  authDomain: "lacation-v-3-1.firebaseapp.com",
  projectId: "lacation-v-3-1",
  storageBucket: "lacation-v-3-1.firebasestorage.app",
  messagingSenderId: "45436248386",
  appId: "1:45436248386:web:01a60dcd480ab0f1c2e8db",
  measurementId: "G-ESZEHB35SN"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
