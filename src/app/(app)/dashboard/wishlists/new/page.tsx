import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { WishlistForm } from "@/components/wishlists/wishlist-form";
import { createWishlistAction } from "@/app/actions/wishlists";

export const metadata: Metadata = { title: "New wishlist" };

export default function NewWishlistPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-mute hover:text-ink">
        <ArrowLeft className="size-4" /> Back
      </Link>
      <h1 className="mt-4 font-display text-4xl font-black tracking-tight">New wishlist</h1>
      <p className="mt-2 text-mute">Give it a name and an occasion. You’ll add wishes next.</p>
      <div className="mt-8 rounded-card bg-white/60 p-5 sm:p-8">
        <WishlistForm action={createWishlistAction} submitLabel="Create wishlist" />
      </div>
    </div>
  );
}
