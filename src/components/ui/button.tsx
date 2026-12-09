import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./spinner";

type Variant = "primary" | "dark" | "cobalt" | "outline" | "outlineLight" | "ghost" | "butter" | "light";
type Size = "sm" | "md" | "lg";

const base =
  "relative inline-flex select-none items-center justify-center gap-2 rounded-chip font-semibold whitespace-nowrap " +
  "transition-[transform,background-color,box-shadow,color] duration-200 ease-[var(--ease-spring)] " +
  "active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-tomato text-white hover:bg-[#D6301C] focus-visible:outline-butter focus-visible:outline-3 shadow-[0_6px_20px_-8px_rgb(238_63_42/0.7)]",
  dark: "bg-ink text-cream hover:bg-black",
  cobalt: "bg-cobalt text-white hover:bg-cobalt-dark",
  butter: "bg-butter text-ink hover:brightness-95",
  outline: "border-2 border-ink/90 text-ink hover:bg-ink hover:text-cream",
  outlineLight: "border-2 border-cream text-cream hover:bg-cream hover:text-tomato",
  ghost: "text-ink hover:bg-ink/5",
  light: "bg-white text-ink shadow-soft hover:shadow-lift",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-[15px]",
  lg: "h-[52px] px-7 font-display text-[15px] font-bold tracking-[-0.01em]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type Common = { variant?: Variant; size?: Size; className?: string; children: ReactNode };

export function Button({
  variant,
  size,
  className,
  children,
  loading,
  ...props
}: Common & ComponentProps<"button"> & { loading?: boolean }) {
  return (
    <button className={buttonClass(variant, size, className)} disabled={loading || props.disabled} {...props}>
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, className, children, ...props }: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
