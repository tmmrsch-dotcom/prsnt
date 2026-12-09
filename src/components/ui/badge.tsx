import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "butter" | "tomato" | "cobalt" | "lavender" | "ink" | "oat" | "white" | "green";
const tones: Record<Tone, string> = {
  butter: "bg-butter text-ink",
  tomato: "bg-tomato text-white",
  cobalt: "bg-cobalt text-white",
  lavender: "bg-lavender text-burgundy",
  ink: "bg-ink text-cream",
  oat: "bg-oat text-ink",
  white: "bg-white text-ink",
  green: "bg-[#1f9d55] text-white",
};

export function Badge({ tone = "oat", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-chip px-2.5 py-1 text-xs font-bold tracking-wide", tones[tone], className)}>
      {children}
    </span>
  );
}
