"use client";

import { useEffect } from "react";
import { markNotificationsReadAction } from "@/app/actions/notifications";

/** Marks activity as seen a moment after opening the page, so new dots are still visible. */
export function MarkRead() {
  useEffect(() => {
    const t = setTimeout(() => markNotificationsReadAction(), 2500);
    return () => clearTimeout(t);
  }, []);
  return null;
}
