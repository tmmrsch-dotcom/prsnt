import type { Wishlist, WishlistItem } from "./types";

/** Fill in fields added after a db.json was first written, so old demo data keeps working. */
export function wishlistDefaults(w: Partial<Wishlist>) {
  return {
    surpriseMode: w.surpriseMode ?? "surprise",
    shortfallRule: w.shortfallRule ?? "cheaper_wish",
    leftoverRule: w.leftoverRule ?? "next_wish",
    theme: w.theme ?? "classic",
    giftWrap: w.giftWrap ?? false,
    delivery: w.delivery ?? "self",
    creditCents: w.creditCents ?? 0,
    settledAt: w.settledAt ?? null,
    settlement: w.settlement ?? null,
    thankYouMessage: w.thankYouMessage ?? null,
  } satisfies Partial<Wishlist>;
}


/** A wish bought on gift day with pooled money counts as complete everywhere. */
export function presentItem<T extends WishlistItem>(item: T): T {
  return item.status !== "open" && item.status !== "archived" ? { ...item, fundedCents: Math.max(item.fundedCents, item.targetCents) } : item;
}

