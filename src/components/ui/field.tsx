import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-2xl border-2 border-ink/10 bg-white px-4 text-[16px] text-ink placeholder:text-mute/60 " +
  "transition-colors outline-none focus:border-cobalt aria-[invalid=true]:border-tomato";

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
  optional,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  htmlFor: string;
  children: ReactNode;
  className?: string;
  optional?: boolean;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="flex items-baseline justify-between text-sm font-semibold text-ink">
        {label}
        {optional && <span className="text-xs font-normal text-mute">Optional</span>}
      </label>
      {children}
      {error ? (
        <p className="text-sm font-medium text-tomato-dark" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-mute">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, invalid, ...props }: ComponentProps<"input"> & { invalid?: boolean }) {
  return <input aria-invalid={invalid || undefined} className={cn(control, "h-12", className)} {...props} />;
}

export function Textarea({ className, invalid, ...props }: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return <textarea aria-invalid={invalid || undefined} className={cn(control, "min-h-24 resize-y py-3", className)} {...props} />;
}

export function Select({ className, invalid, children, ...props }: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <select aria-invalid={invalid || undefined} className={cn(control, "h-12 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 20 20%22 fill=%22%231C1210%22><path d=%22M5 7l5 5 5-5%22 stroke=%22%231C1210%22 stroke-width=%222%22 fill=%22none%22/></svg>')] bg-[length:18px] bg-[right_14px_center] bg-no-repeat pr-10", className)} {...props}>
      {children}
    </select>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <div role="alert" className="rounded-2xl bg-tomato/10 px-4 py-3 text-sm font-medium text-tomato-dark">
      {children}
    </div>
  );
}
