"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";

const AuthContext = createContext({ user: null, loading: true, configured: false });

// Sirf session state dikhata hai. Koi redirect / gate nahi: public pages login ke bagair khulte hain.
export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: isFirebaseConfigured });

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return onAuthStateChanged(getFirebaseAuth(), (user) => setState({ user, loading: false }));
  }, []);

  const value = useMemo(
    () => ({ user: state.user, loading: state.loading, configured: isFirebaseConfigured }),
    [state],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
