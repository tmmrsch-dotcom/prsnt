import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      <Link href="/" aria-label="PRSNT home"><Logo className="h-7" /></Link>
      <p className="mt-12 font-display text-8xl font-black text-tomato">404</p>
      <h1 className="mt-4 font-display text-3xl font-black">This wish got lost in the post.</h1>
      <p className="mt-3 max-w-sm text-mute">The page doesn’t exist, or the wishlist is private. Double-check the link you were sent.</p>
      <ButtonLink href="/" size="lg" className="mt-8">Back to PRSNT</ButtonLink>
    </div>
  );
}
