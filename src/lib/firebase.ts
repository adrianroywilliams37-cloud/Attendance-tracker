import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  sendEmailVerification,
  User as FirebaseUser,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc 
} from 'firebase/firestore';

// Configuration loaded from firebase-applet-config.json
const firebaseConfig = {
  projectId: "semiotic-goods-7gbcx",
  appId: "1:156711322312:web:7233145d820315ec571bfd",
  apiKey: "AIzaSyBVDdgdu1HemFA4B3D5DQpcdyIplxM3VmQ",
  authDomain: "semiotic-goods-7gbcx.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-5dcc6aa6-a621-43e3-a89b-2f361519b2e0",
  storageBucket: "semiotic-goods-7gbcx.firebasestorage.app",
  messagingSenderId: "156711322312"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Configure Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/drive.file');
googleProvider.addScope('https://www.googleapis.com/auth/userinfo.email');
googleProvider.addScope('https://www.googleapis.com/auth/userinfo.profile');

// In-memory access token caching
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const getCachedAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const googleSignIn = async (): Promise<{ user: FirebaseUser; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Google Auth');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Sign-In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const googleSignOut = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};

export interface CloudData {
  semesters: any[];
  subjects: any[];
  logs: any[];
  timetable: any[];
  settings: any;
  updatedAt?: number;
}

// Sync local data to cloud
export async function syncDataToCloud(userId: string, data: CloudData): Promise<boolean> {
  try {
    const userDocRef = doc(db, 'users', userId);
    await setDoc(userDocRef, {
      ...data,
      updatedAt: Date.now()
    }, { merge: true });
    return true;
  } catch (error) {
    console.error('Error syncing data to Firestore:', error);
    return false;
  }
}

// Fetch data from cloud
export async function fetchDataFromCloud(userId: string): Promise<CloudData | null> {
  try {
    const userDocRef = doc(db, 'users', userId);
    const docSnap = await getDoc(userDocRef);
    if (docSnap.exists()) {
      return docSnap.data() as CloudData;
    }
    return null;
  } catch (error) {
    console.error('Error fetching data from Firestore:', error);
    return null;
  }
}

