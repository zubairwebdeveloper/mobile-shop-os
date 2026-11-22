"use client";

import { useEffect, useRef } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { useAuth } from "@/features/auth/auth-provider";
import { mergeCarts } from "@/features/cart/merge-carts";
import { loadCart, saveCart } from "@/services/firebase/carts";
import { replaceCart } from "@/store/slices/cart-slice";

const SAVE_DELAY_MS = 800;

// Signed-in user ka cart Firestore se sync karta hai. Guest ke liye kuch nahi karta
// (cart local rehta hai). Render kuch nahi karta, sirf effects.
export function CartSync() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const store = useStore();
  const { items, coupon, hydrated } = useSelector((s) => s.cart);
  const syncedUid = useRef(null); // kis uid ka merge ho chuka
  const lastSaved = useRef("");

  // 1) Login: remote cart load -> local se merge -> store replace.
  useEffect(() => {
    if (!user || !hydrated || syncedUid.current === user.uid) return;
    let cancelled = false;
    (async () => {
      try {
        const remote = await loadCart(user.uid);
        if (cancelled) return;
        const local = store.getState().cart;
        const merged = mergeCarts(local.items, remote?.items ?? []);
        const mergedCoupon = local.coupon ?? remote?.coupon ?? null;
        dispatch(replaceCart({ items: merged, coupon: mergedCoupon }));
        lastSaved.current = JSON.stringify({ items: merged, coupon: mergedCoupon });
        syncedUid.current = user.uid;
        await saveCart(user.uid, { items: merged, coupon: mergedCoupon });
      } catch (e) {
        console.warn("[cart-sync] load failed:", e?.code ?? e?.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, hydrated, dispatch, store]);

  // 2) Logout: marker reset (local cart device par rehti hai).
  useEffect(() => {
    if (!user) syncedUid.current = null;
  }, [user]);

  // 3) Debounced write-back jab cart badle (merge ho chuka ho tabhi).
  useEffect(() => {
    if (!user || syncedUid.current !== user.uid) return;
    const snapshot = JSON.stringify({ items, coupon });
    if (snapshot === lastSaved.current) return;
    const t = setTimeout(() => {
      saveCart(user.uid, { items, coupon })
        .then(() => {
          lastSaved.current = snapshot;
        })
        .catch((e) => console.warn("[cart-sync] save failed:", e?.code ?? e?.message));
    }, SAVE_DELAY_MS);
    return () => clearTimeout(t);
  }, [user, items, coupon]);

  return null;
}
