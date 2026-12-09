"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Home, Plus, UserRound } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";

export function AppNav({ name, avatarUrl, unread }: { name: string; avatarUrl: string | null; unread: number }) {
  const path = usePathname();
  const is = (p: string) => (p === "/dashboard" ? path === p : path.startsWith(p));
  const link = (href: string, label: string) => (
    <Link href={href} className={cn("rounded-chip px-4 py-2 text-[15px] font-semibold transition", is(href) ? "bg-ink text-cream" : "hover:bg-ink/5")}>
      {label}
    </Link>
  );
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-ink/5 bg-cream/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" aria-label="Dashboard"><Logo className="h-[22px]" /></Link>
            <nav className="hidden items-center gap-1 md:flex">
              {link("/dashboard", "Home")}
              {link("/notifications", "Activity")}
              {link("/settings", "Profile")}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/dashboard/wishlists/new" className="hidden h-10 items-center gap-1.5 rounded-chip bg-tomato px-4 text-sm font-bold text-white transition hover:bg-tomato-dark active:scale-95 sm:inline-flex">
              <Plus className="size-4" strokeWidth={3} /> New wishlist
            </Link>
            <Link href="/notifications" className="relative grid size-10 place-items-center rounded-full transition hover:bg-ink/5" aria-label={`Activity${unread ? `, ${unread} new` : ""}`}>
              <Bell className="size-5" />
              {unread > 0 && <span className="absolute top-1 right-1 grid min-w-5 place-items-center rounded-full bg-tomato px-1 text-[11px] font-bold text-white ring-2 ring-cream">{unread > 9 ? "9+" : unread}</span>}
            </Link>
            <Link href="/settings" aria-label="Profile and settings" className="hidden sm:block">
              <Avatar name={name} src={avatarUrl} className="size-9 text-xs" />
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile tab bar: feels like a native app */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/5 bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden" aria-label="App">
        <div className="mx-auto grid h-16 max-w-md grid-cols-4 items-center">
          {[
            { href: "/dashboard", label: "Home", icon: Home },
            { href: "/dashboard/wishlists/new", label: "New", icon: Plus, accent: true },
            { href: "/notifications", label: "Activity", icon: Bell, badge: unread },
            { href: "/settings", label: "Profile", icon: UserRound },
          ].map((t) => (
            <Link key={t.href} href={t.href} className={cn("relative flex flex-col items-center gap-0.5 text-[11px] font-semibold", is(t.href) ? "text-ink" : "text-mute")}>
              {t.accent ? (
                <span className="grid size-10 place-items-center rounded-full bg-tomato text-white shadow-soft"><t.icon className="size-5" strokeWidth={3} /></span>
              ) : (
                <>
                  <t.icon className="size-6" strokeWidth={is(t.href) ? 2.5 : 2} />
                  {t.label}
                </>
              )}
              {!!t.badge && <span className="absolute top-0 left-1/2 ml-1 size-2.5 rounded-full bg-tomato" />}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
