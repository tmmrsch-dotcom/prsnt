import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { requestOrigin } from "@/lib/url";
import { WishlistEditor } from "@/components/wishlists/wishlist-editor";

export const metadata: Metadata = { title: "Edit wishlist" };

export default async function WishlistEditorPage({ params, searchParams }: PageProps<"/dashboard/wishlists/[id]">) {
  const { id } = await params;
  const { created } = await searchParams;
  const profile = await requireProfile();
  const wishlist = await (await getStore()).getWishlistWithItems({ id });
  if (!wishlist || wishlist.ownerId !== profile.id) notFound();
  return <WishlistEditor wishlist={wishlist} shareUrl={`${await requestOrigin()}/w/${wishlist.slug}`} justCreated={created === "1" && wishlist.items.length === 0} />;
}
