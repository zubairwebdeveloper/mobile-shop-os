"use client";

import { useEffect, useRef } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { useAuth } from "@/features/auth/auth-provider";
import { mergeWishlists } from "@/features/wishlist/merge-wishlists";
import { loadWishlist, saveWishlist } from "@/services/firebase/wishlists";
import { replaceWishlist } from "@/store/slices/wishlist-slice";

// Signed-in user ki wishlist Firestore se sync (CartSync jaisa pattern). Guest ke liye kuch nahi.
export function WishlistSync() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const store = useStore();
  const { ids, hydrated } = useSelector((s) => s.wishlist);
  const syncedUid = useRef(null);
  const lastSaved = useRef("");

  useEffect(() => {
    if (!user || !hydrated || syncedUid.current === user.uid) return;
    let cancelled = false;
    (async () => {
      try {
        const remote = await loadWishlist(user.uid);
        if (cancelled) return;
        const merged = mergeWishlists(store.getState().wishlist.ids, remote);
        dispatch(replaceWishlist(merged));
        lastSaved.current = JSON.stringify(merged);
        syncedUid.current = user.uid;
        await saveWishlist(user.uid, merged);
      } catch (e) {
        console.warn("[wishlist-sync] load failed:", e?.code ?? e?.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, hydrated, dispatch, store]);

  useEffect(() => {
    if (!user) syncedUid.current = null;
  }, [user]);

  useEffect(() => {
    if (!user || syncedUid.current !== user.uid) return;
    const snapshot = JSON.stringify(ids);
    if (snapshot === lastSaved.current) return;
    const t = setTimeout(() => {
      saveWishlist(user.uid, ids)
        .then(() => {
          lastSaved.current = snapshot;
        })
        .catch((e) => console.warn("[wishlist-sync] save failed:", e?.code ?? e?.message));
    }, 800);
    return () => clearTimeout(t);
  }, [user, ids]);

  return null;
}
