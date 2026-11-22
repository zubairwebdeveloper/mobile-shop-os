// Firebase error code -> user-friendly message. Raw Firebase text kabhi user ko nahi dikhate.
const MESSAGES = {
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/user-not-found": "Email or password is incorrect.",
  "auth/wrong-password": "Email or password is incorrect.",
  "auth/email-already-in-use": "An account with this email already exists. Try signing in.",
  "auth/weak-password": "Choose a stronger password (8+ characters, with a number).",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed": "Network problem. Check your connection and try again.",
  "auth/popup-closed-by-user": "Sign-in was cancelled.",
  "auth/cancelled-popup-request": "Sign-in was cancelled.",
  "auth/popup-blocked": "Your browser blocked the sign-in window. Allow popups and try again.",
  "auth/account-exists-with-different-credential": "This email is registered with another sign-in method.",
  "auth/user-disabled": "This account has been disabled. Contact support.",
  "auth/requires-recent-login": "Please sign in again to continue.",
};

export function authErrorMessage(error) {
  const code = error?.code;
  if (code === "firebase/not-configured") return "Sign-in is not available yet (Firebase is not configured).";
  return MESSAGES[code] ?? "Something went wrong. Please try again.";
}
