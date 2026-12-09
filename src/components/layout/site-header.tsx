import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { getCurrentProfile } from "@/lib/auth";

export async function SiteHeader({ tone = "cream" }: { tone?: "cream" | "transparent" }) {
  const profile = await getCurrentProfile();
  return (
    <header className={tone === "cream" ? "sticky top-0 z-40 border-b border-ink/5 bg-cream/85 backdrop-blur-md" : "absolute inset-x-0 top-0 z-40"}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="text-ink transition-opacity hover:opacity-80" aria-label="PRSNT home">
          <Logo className="h-[22px]" />
        </Link>
        <nav className="hidden items-center gap-8 text-[15px] font-medium md:flex">
          <Link href="/#how" className="hover:text-tomato">How it works</Link>
          <Link href="/#examples" className="hover:text-tomato">Examples</Link>
          <Link href="/#stories" className="hover:text-tomato">Stories</Link>
        </nav>
        <div className="flex items-center gap-2">
          {profile ? (
            <Link href="/dashboard" className="flex items-center gap-2 rounded-chip bg-white py-1 pr-4 pl-1 text-sm font-semibold shadow-soft transition hover:shadow-lift">
              <Avatar name={profile.displayName || "You"} src={profile.avatarUrl} className="size-8 text-xs" />
              My PRSNT
            </Link>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">Log in</ButtonLink>
              <ButtonLink href="/signup" variant="dark" size="sm"><span className="sm:hidden">Get started</span><span className="hidden sm:inline">Create your wishlist</span></ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
