"use client";

import { useEffect, useRef } from "react";
import { useToast } from "@/components/ui/toast";

/** Shows a one-off toast (e.g. after a redirect) and cleans the URL. */
export function Flash({ message, tone = "default" }: { message: string; tone?: "default" | "success" | "error" }) {
  const toast = useToast();
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    toast(message, tone);
    const url = new URL(window.location.href);
    url.search = "";
    window.history.replaceState(null, "", url.toString());
  }, [message, tone, toast]);
  return null;
}
