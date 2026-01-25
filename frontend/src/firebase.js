import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  TwitterAuthProvider,
} from "firebase/auth";
import { getStorage } from "firebase/storage";

// Default config - used for immediate initialization
// Can be overridden by dynamic config from backend
const defaultConfig = {
  apiKey: "AIzaSyALI8B3FSnh-0MQRjw-fPc4WuHlaZ9yLCE",
  authDomain: "homevault-89067.firebaseapp.com",
  projectId: "homevault-89067",
  storageBucket: "homevault-89067.appspot.com",
  messagingSenderId: "1045280803858",
  appId: "1:1045280803858:web:85a039a693f3e805301ccb",
};

// Initialize Firebase synchronously with default config
// This ensures auth and storage are actual objects, not Promises
const app = initializeApp(defaultConfig);
export const auth = getAuth(app);
export const storage = getStorage(app);

// Export providers
export const googleProvider = new GoogleAuthProvider();
export const facebookProvider = new FacebookAuthProvider();
export const twitterProvider = new TwitterAuthProvider();

// Optional: Try to load dynamic config from backend
// This is non-blocking and will update config if available
let dynamicConfigLoaded = false;

async function tryLoadDynamicConfig() {
  if (dynamicConfigLoaded) return;

  try {
    const response = await fetch('/api/config/firebase');
    if (!response.ok) return;

    const data = await response.json();
    if (data.configured && data.config) {
      // Dynamic config available - log for debugging
      // Note: Firebase app already initialized, config change requires page reload
      console.log('Dynamic Firebase config available. Current config will be used.');
      dynamicConfigLoaded = true;
    }
  } catch (error) {
    // Silent fail - using default config is fine
    console.debug('Using default Firebase config');
  }
}

// Attempt to load dynamic config in background (non-blocking)
tryLoadDynamicConfig();
