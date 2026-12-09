import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/data";
import { paymentMode } from "@/lib/config";
import { todayISO } from "@/lib/dates";
import { requestOrigin } from "@/lib/url";
import { maskWishlistForOwner } from "@/lib/surprise";
import { canSettle, planSettlement } from "@/lib/settlement";
import { WishlistEditor } from "@/components/wishlists/wishlist-editor";
import { GiftDayPanel } from "@/components/wishlists/gift-day-panel";

export const metadata: Metadata = { title: "Edit wishlist" };

export default async function WishlistEditorPage({ params, searchParams }: PageProps<"/dashboard/wishlists/[id]">) {
  const { id } = await params;
  const { created } = await searchParams;
  const profile = await requireProfile();
  const real = await (await getStore()).getWishlistWithItems({ id });
  if (!real || real.ownerId !== profile.id) notFound();
  const wishlist = maskWishlistForOwner(real);
  const demo = paymentMode() === "demo";
  const today = todayISO();
  // The preview uses the real numbers, but only reaches the page when nothing is hidden.
  const preview =
    wishlist.masked === "full" && !real.settledAt
      ? planSettlement(real.items.map((i) => ({ id: i.id, title: i.product.title, targetCents: i.targetCents, fundedCents: i.fundedCents, contributorCount: i.contributorCount, status: i.status })), real)
      : null;
  const moneyIn = real.items.some((i) => i.fundedCents > 0);

  return (
    <WishlistEditor
      wishlist={wishlist}
      shareUrl={`${await requestOrigin()}/w/${wishlist.slug}`}
      justCreated={created === "1" && wishlist.items.length === 0}
      hidden={wishlist.masked === "hidden"}
      giftDay={
        <GiftDayPanel
          wishlist={{
            id: real.id,
            eventDate: real.eventDate,
            settledAt: real.settledAt,
            settlement: real.settlement,
            creditCents: real.creditCents,
            shortfallRule: real.shortfallRule,
            leftoverRule: real.leftoverRule,
            delivery: real.delivery,
            giftWrap: real.giftWrap,
            thankYouMessage: real.thankYouMessage,
            surpriseMode: real.surpriseMode,
          }}
          preview={preview}
          canSettleNow={canSettle(real, today, demo)}
          demo={demo}
          payoutNeeded={moneyIn && !profile.payoutVerifiedAt}
        />
      }
    />
  );
}
