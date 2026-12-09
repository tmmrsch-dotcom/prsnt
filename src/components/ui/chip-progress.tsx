"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";

/**
 * The chip bar (brand device): never a flat fill. One segment per
 * contributor, sized by amount, pill ends, oat track for the remainder.
 * A pending chip (the current visitor's preview) is shown in ink.
 */
export const CHIP_COLORS = ["#FFD75E", "#2B3FD9", "#6C1230", "#CDBEF7", "#FF8A2A", "#EE3F2A"];

export function ChipProgress({
  fundedCents,
  targetCents,
  contributors,
  segments,
  pendingCents = 0,
  size = "md",
  className,
  tone = "light",
}: {
  fundedCents: number;
  targetCents: number;
  contributors: number;
  /** Individual contribution amounts, newest last. Falls back to equal chips. */
  segments?: number[];
  pendingCents?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
  tone?: "light" | "dark";
}) {
  const reduce = useReducedMotion();
  const target = Math.max(1, targetCents);

  let chips: number[] = segments && segments.length ? [...segments] : [];
  if (!chips.length && fundedCents > 0) {
    const n = Math.max(1, Math.min(contributors, 24));
    chips = Array.from({ length: n }, () => fundedCents / n);
  }
  // Too many tiny chips become noise: merge the oldest into one.
  if (chips.length > 28) {
    const extra = chips.length - 27;
    chips = [chips.slice(0, extra).reduce((a, b) => a + b, 0), ...chips.slice(extra)];
  }

  const height = size === "sm" ? "h-[7px]" : size === "lg" ? "h-4" : "h-3";
  const gap = size === "sm" ? "gap-[2px]" : "gap-[3px]";
  const funded = Math.min(fundedCents, target);
  const pct = Math.round((funded / target) * 100);

  return (
    <div
      className={cn("flex w-full overflow-hidden rounded-chip", gap, height, className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={`${pct}% funded`}
    >
      {chips.map((amount, i) => (
        <motion.span
          key={`${i}-${chips.length}`}
          className="h-full origin-left rounded-chip"
          style={{ background: CHIP_COLORS[i % CHIP_COLORS.length], flexGrow: amount, flexBasis: 0 }}
          initial={reduce ? false : { scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ delay: Math.min(i * 0.04, 0.6), type: "spring", stiffness: 380, damping: 22 }}
        />
      ))}
      {pendingCents > 0 && (
        <motion.span
          layout
          className="h-full rounded-chip bg-ink"
          style={{ flexGrow: Math.min(pendingCents, Math.max(0, target - funded)), flexBasis: 0 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 22 }}
        />
      )}
      {target - funded - pendingCents > 0 && (
        <span
          className={cn("h-full rounded-chip", tone === "dark" ? "bg-white/20" : "bg-oat")}
          style={{ flexGrow: target - funded - pendingCents, flexBasis: 0 }}
        />
      )}
    </div>
  );
}
