"use client";

import { OCCASIONS, OCCASION_STYLE } from "@/lib/occasions";
import { cn } from "@/lib/cn";

export function OccasionPicker({ value, onChange, name = "occasionId" }: { value: string; onChange: (v: string) => void; name?: string }) {
  return (
    <div role="radiogroup" aria-label="Occasion" className="flex flex-wrap gap-2">
      <input type="hidden" name={name} value={value} />
      {OCCASIONS.map((o) => {
        const s = OCCASION_STYLE[o.id];
        const active = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-chip border-2 px-4 text-sm font-semibold transition active:scale-95",
              active ? cn(s.bg, s.fg, "border-ink") : "border-ink/10 bg-white hover:border-ink/40",
            )}
          >
            <span aria-hidden>{s.emoji}</span> {o.label}
          </button>
        );
      })}
    </div>
  );
}
