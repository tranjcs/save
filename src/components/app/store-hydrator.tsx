"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";

/** Loads saved state from this browser (or seeds sample data) after mount. */
export function StoreHydrator() {
  useEffect(() => {
    let cancelled = false;
    const finish = () => {
      if (!cancelled) useAppStore.getState().init();
    };
    try {
      const result = useAppStore.persist.rehydrate();
      if (result && typeof (result as Promise<void>).then === "function") {
        (result as Promise<void>).then(finish, finish);
      } else {
        finish();
      }
    } catch {
      finish();
    }
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
