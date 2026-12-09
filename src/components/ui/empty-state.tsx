import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({ icon, title, body, action, className }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center rounded-card border-2 border-dashed border-ink/10 px-6 py-14 text-center", className)}>
      {icon && <div className="mb-4 grid size-14 place-items-center rounded-full bg-butter text-2xl">{icon}</div>}
      <h3 className="font-display text-xl font-bold">{title}</h3>
      {body && <p className="mt-2 max-w-sm text-mute">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
