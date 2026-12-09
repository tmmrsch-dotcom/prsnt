import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { backendMode, paymentMode } from "@/lib/config";

export function SiteFooter() {
  const demo = backendMode() === "demo" || paymentMode() === "demo";
  return (
    <footer className="bg-ink text-cream">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-sm">
            <Logo className="h-7 text-cream" />
            <p className="mt-5 font-display text-2xl font-bold">More than a present.</p>
            <p className="mt-3 text-cream/60">A little from everyone. A lot for someone. Made in Amsterdam, for everyone.</p>
          </div>
          <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
            <div className="space-y-3">
              <p className="font-bold text-butter">Product</p>
              <Link href="/#how" className="block text-cream/70 hover:text-cream">How it works</Link>
              <Link href="/#examples" className="block text-cream/70 hover:text-cream">Example wishlists</Link>
              <Link href="/signup" className="block text-cream/70 hover:text-cream">Create a wishlist</Link>
            </div>
            <div className="space-y-3">
              <p className="font-bold text-butter">Account</p>
              <Link href="/login" className="block text-cream/70 hover:text-cream">Log in</Link>
              <Link href="/dashboard" className="block text-cream/70 hover:text-cream">Dashboard</Link>
              <Link href="/settings" className="block text-cream/70 hover:text-cream">Settings</Link>
            </div>
            <div className="space-y-3">
              <p className="font-bold text-butter">Occasions</p>
              <p className="text-cream/70">Birthdays · Weddings</p>
              <p className="text-cream/70">New homes · Babies</p>
              <p className="text-cream/70">Just because</p>
            </div>
          </div>
        </div>
        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-cream/10 pt-6 text-xs text-cream/50 sm:flex-row">
          <p>© {new Date().getFullYear()} PRSNT</p>
          {demo && (
            <p>
              Demo mode: {backendMode() === "demo" ? "local data" : "live data"}, {paymentMode() === "demo" ? "no real payments are taken" : "real payments"}.
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
