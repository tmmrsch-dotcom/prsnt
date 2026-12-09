import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { getPurchaseProvider } from "@/lib/purchasing";
import { Logo } from "@/components/brand/logo";
import { Celebration } from "@/components/public/celebration";
import { ownerView } from "@/lib/surprise";

export const metadata: Metadata = { title: "Wish come true!" };

export default async function FulfilledPage({ params, searchParams }: PageProps<"/w/[slug]/fulfilled/[itemId]">) {
  const { slug, itemId } = await params;
  const { you } = await searchParams;
  const store = await getStore();
  const wishlist = await store.getWishlistWithItems({ slug });
  if (!wishlist) notFound();
  const viewer = await getCurrentProfile();
  const isOwner = viewer?.id === wishlist.ownerId;
  if (wishlist.visibility === "private" && !isOwner) notFound();
  const item = wishlist.items.find((i) => i.id === itemId);
  if (!item) notFound();
  if (item.fundedCents < item.targetCents) redirect(`/w/${slug}`);
  // Surprise mode: the recipient only sees this page once gift day reveals it (or in half-open mode, without names).
  const view = isOwner ? ownerView(wishlist) : "full";
  if (view === "hidden") redirect(`/w/${slug}`);

  const supporters = view === "full" ? await store.listSupporters([item.id]) : [];
  const plan = await getPurchaseProvider().plan(item, wishlist);
  const firstName = wishlist.owner.displayName.split(/\s|&/)[0] || wishlist.owner.displayName;

  return (
    <div className="min-h-dvh bg-tomato text-cream">
      <header className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="PRSNT home"><Logo className="h-[22px] text-cream" chip="#FFD75E" /></Link>
        <Link href={`/w/${slug}`} className="text-sm font-semibold underline">Back to the wishlist</Link>
      </header>
      <Celebration
        item={item}
        ownerFirstName={firstName}
        ownerName={wishlist.owner.displayName}
        ownerAvatar={wishlist.owner.avatarUrl}
        isOwner={isOwner}
        completedByViewer={you === "1"}
        supporters={supporters.map((s) => ({ id: s.id, name: s.name, message: s.message }))}
        steps={plan.steps}
        simulated={getPurchaseProvider().isSimulated}
        wishlistSlug={slug}
      />
    </div>
  );
}
