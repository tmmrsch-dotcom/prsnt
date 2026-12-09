import { WORDMARK_PATH } from "./wordmark-path";
import { cn } from "@/lib/cn";

/** PRSNT wordmark with the tomato "chip". Inherits text colour. */
export function Logo({ className, chip = "#EE3F2A", title = "PRSNT" }: { className?: string; chip?: string; title?: string }) {
  return (
    <svg viewBox="40 -30 4560 810" className={cn("h-6 w-auto", className)} role="img" aria-label={title}>
      <path fill="currentColor" d={WORDMARK_PATH} />
      <circle cx="4400" cy="655" r="95" fill={chip} />
    </svg>
  );
}

/** Square app mark for avatars, favicons and small spaces. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-grid size-9 place-items-center rounded-[22%] bg-tomato text-cream", className)}>
      <svg viewBox="40 -30 4560 810" className="w-[78%]" aria-hidden>
        <path fill="currentColor" d={WORDMARK_PATH} />
      </svg>
    </span>
  );
}
