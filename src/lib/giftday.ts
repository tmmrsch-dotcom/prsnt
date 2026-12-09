import "server-only";
import { getStore } from "./data";
import { planSettlement } from "./settlement";

/**
 * Run gift day for one wishlist: build the plan from the real (unmasked)
 * numbers and apply it. Safe to call twice: a settled list is left alone.
 * Called by the recipient (actions/giftday.ts) and by /api/cron/gift-day.
 *
 * Money: with Mollie Connect, each contribution was routed to the recipient
 * with gift day as its release date, so the payout happens at Mollie. Refunds
 * and gift cards are executed by the payment/gift-card partner (TODO when
 * those accounts exist); the demo records the outcome only.
 */
export async function runGiftDay(wishlistId: string) {
  const store = await getStore();
  const w = await store.getWishlistForGiftDay(wishlistId);
  if (!w) throw new Error("Wishlist not found");
  if (w.settledAt) return w;
  const plan = planSettlement(
    w.items.map((i) => ({ id: i.id, title: i.product.title, targetCents: i.targetCents, fundedCents: i.fundedCents, contributorCount: i.contributorCount, status: i.status })),
    w,
  );
  return store.settleWishlist(w.id, plan);
}
