"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const COLORS = ["bg-tomato text-white", "bg-cobalt text-white", "bg-butter text-ink", "bg-orange text-ink", "bg-lavender text-burgundy", "bg-burgundy text-cream"];

export function colorFor(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function initials(name: string) {
  const parts = name.replace(/[^\p{L}\p{N}\s&]/gu, "").split(/\s+|&/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    setFailed(false);
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [src]);
  const showImg = src && !failed;
  return (
    <span className={cn("relative inline-grid size-10 shrink-0 place-items-center overflow-hidden rounded-full text-sm font-bold", !showImg && colorFor(name), className)}>
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={ref} src={src} alt="" onError={() => setFailed(true)} className="absolute inset-0 size-full object-cover" />
      ) : (
        <span aria-hidden>{initials(name)}</span>
      )}
      <span className="sr-only">{name}</span>
    </span>
  );
}
