import "server-only";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

// Service-account credentials sirf server par rehte hain. NEXT_PUBLIC_ prefix kabhi use nahi karna.
const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

export const storageBucketName = process.env.FIREBASE_ADMIN_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "";
export const isAdminConfigured = Boolean(projectId && clientEmail && privateKey);

function getAdminApp() {
  if (!isAdminConfigured) {
    throw new Error("Firebase Admin is not configured. Set FIREBASE_ADMIN_* variables in .env.local.");
  }
  return getApps().length ? getApp() : initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), ...(storageBucketName ? { storageBucket: storageBucketName } : {}) });
}

export const getAdminAuth = () => getAuth(getAdminApp());
export const getAdminDb = () => getFirestore(getAdminApp());
export const getAdminBucket = () => getStorage(getAdminApp()).bucket();
