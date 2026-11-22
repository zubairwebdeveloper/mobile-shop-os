"use client";

import { useCallback, useEffect, useState } from "react";

// Customer ke apne Firestore data ke liye loader: { status, data, reload }.
export function useOwnData(fetcher, deps = []) {
  const [state, setState] = useState({ status: "loading", data: null });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fetcher, deps);

  const reload = useCallback(async () => {
    try {
      setState({ status: "ready", data: await load() });
    } catch (e) {
      console.warn("[own-data]", e?.code ?? e?.message);
      setState({ status: "error", data: null });
    }
  }, [load]);

  useEffect(() => {
    let alive = true;
    load()
      .then((data) => alive && setState({ status: "ready", data }))
      .catch((e) => {
        console.warn("[own-data]", e?.code ?? e?.message);
        alive && setState({ status: "error", data: null });
      });
    return () => {
      alive = false;
    };
  }, [load]);

  return { ...state, reload };
}
