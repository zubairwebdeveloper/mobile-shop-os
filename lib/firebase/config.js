// NEXT_PUBLIC_* values Next.js build time par inline karta hai, isliye har key ko seedha
// process.env.NEXT_PUBLIC_X likhna zaroori hai (dynamic lookup kaam nahi karta).
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Agar Firebase keys set nahi hain to app mock-data mode mein chalti hai (storefront browse hota rehta hai).
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

// Single-shop abhi: ek configured tenant. Har business document par tenantId hota hai (multi-tenant ready).
