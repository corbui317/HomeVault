import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  TwitterAuthProvider,
} from "firebase/auth";
import { getStorage } from "firebase/storage";

// Placeholder config - will be replaced by backend config
// Using minimal valid config to prevent initialization errors
const placeholderConfig = {
  apiKey: "placeholder-api-key",
  authDomain: "placeholder.firebaseapp.com",
  projectId: "placeholder-project",
  storageBucket: "placeholder.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:placeholder",
};

let app = null;
let auth = null;
let storage = null;
let firebaseInitialized = false;

// Export providers (can be created before app initialization)
export const googleProvider = new GoogleAuthProvider();
export const facebookProvider = new FacebookAuthProvider();
export const twitterProvider = new TwitterAuthProvider();

/**
 * Initialize Firebase with dynamic config from backend
 * @returns {Promise<Object>} Firebase app instance
 */
export async function initializeFirebaseApp() {
  if (firebaseInitialized && app) {
    return { app, auth, storage };
  }

  try {
    // Fetch Firebase config from backend
    const response = await fetch('/api/config/firebase');
    
    if (!response.ok) {
      console.warn('Firebase not configured. Please complete setup wizard.');
      throw new Error('Firebase configuration not available');
    }

    const data = await response.json();
    
    if (!data.configured || !data.config) {
      console.warn('Firebase not configured. Please complete setup wizard.');
      throw new Error('Firebase configuration not available');
    }

    // Initialize Firebase with dynamic config
    app = initializeApp(data.config);
    auth = getAuth(app);
    storage = getStorage(app);
    firebaseInitialized = true;

    console.log('Firebase initialized successfully');
    return { app, auth, storage };
  } catch (error) {
    console.error('Failed to initialize Firebase:', error.message);
    // Initialize with placeholder to prevent errors
    if (!app) {
      app = initializeApp(placeholderConfig);
      auth = getAuth(app);
      storage = getStorage(app);
    }
    throw error;
  }
}

/**
 * Get auth instance (lazy initialization)
 * @returns {Object} Firebase Auth instance
 */
export function getAuthInstance() {
  if (!auth) {
    throw new Error('Firebase not initialized. Please complete setup first.');
  }
  return auth;
}

/**
 * Get storage instance (lazy initialization)
 * @returns {Object} Firebase Storage instance
 */
export function getStorageInstance() {
  if (!storage) {
    throw new Error('Firebase not initialized. Please complete setup first.');
  }
  return storage;
}

// Export auth and storage with getters for backward compatibility
// But components should use getAuthInstance() and getStorageInstance() for safety
export { auth, storage };

// Auto-initialize on module load (non-blocking)
initializeFirebaseApp().catch(err => {
  console.debug('Firebase auto-initialization failed:', err.message);
});
