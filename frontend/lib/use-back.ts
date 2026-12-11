"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

/** Go back if the user came from inside the app, otherwise go to a sensible screen. */
export function useBack(fallback: string) {
  const router = useRouter();
  return useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1 && document.referrer.startsWith(window.location.origin)) {
      router.back();
    } else {
      router.push(fallback);
    }
  }, [router, fallback]);
}
