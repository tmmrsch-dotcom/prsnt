import type { AppNotification, Contribution, SurpriseMode, Wishlist, WishlistSummary, WishlistWithItems } from "./data/types";
import { todayISO } from "./dates";

/**
 * SURPRISE MODE — what the recipient sees before gift day.
 *
 *  surprise (default)  "people are working on your wishes": no amounts, no names, no finished wishes
 *  peek                sees which wishes are complete, never who gave or how much
 *  open                sees everything (handy for weddings)
 *
 * On gift day (the event date, or when the list is settled) everything is revealed.
 * Givers always see the full picture. Masking happens here, in one place, before
 * anything reaches an owner-facing page.
 */

export const SURPRISE_MODES: { id: SurpriseMode; label: string; body: string }[] = [
  { id: "surprise", label: "Full surprise", body: "You only see that people are working on it. Amounts, names and finished wishes stay hidden until the big day." },
  { id: "peek", label: "Half open", body: "You see which wishes are complete, but not who chipped in or how much." },
  { id: "open", label: "Open", body: "You see everything as it happens. Nice for weddings and big group gifts." },
];

export type OwnerView = "full" | "funded_only" | "hidden";

export function isRevealed(w: Pick<Wishlist, "eventDate" | "settledAt">, today = todayISO()): boolean {
  return !!w.settledAt || (!!w.eventDate && w.eventDate <= today);
}

export function ownerView(w: Pick<Wishlist, "surpriseMode" | "eventDate" | "settledAt">, today = todayISO()): OwnerView {
  if (w.surpriseMode === "open" || isRevealed(w, today)) return "full";
  return w.surpriseMode === "peek" ? "funded_only" : "hidden";
}

export function maskSummaryForOwner<T extends WishlistSummary>(w: T): T & { masked: OwnerView } {
  const view = ownerView(w);
  if (view === "full") return { ...w, masked: view };
  return {
    ...w,
    masked: view,
    raisedCents: 0,
    contributorCount: 0,
    fundedCount: view === "funded_only" ? w.fundedCount : 0,
  };
}

export function maskWishlistForOwner(w: WishlistWithItems): WishlistWithItems & { masked: OwnerView } {
  const view = ownerView(w);
  if (view === "full") return { ...w, masked: view };
  return {
    ...w,
    masked: view,
    items: w.items.map((i) => {
      const done = i.fundedCents >= i.targetCents;
      if (view === "funded_only" && done) return { ...i, contributorCount: 0 };
      return { ...i, fundedCents: 0, contributorCount: 0, status: i.status === "funded" ? "open" : i.status, fundedAt: null };
    }),
  };
}

/** Drop contributions on lists that are still a surprise. */
export function visibleContributions<C extends Pick<Contribution, "wishlistItemId"> & { wishlistSlug: string }>(contributions: C[], wishlists: Pick<Wishlist, "slug" | "surpriseMode" | "eventDate" | "settledAt">[]): C[] {
  const bySlug = new Map(wishlists.map((w) => [w.slug, w]));
  return contributions.filter((c) => {
    const w = bySlug.get(c.wishlistSlug);
    return !w || ownerView(w) === "full";
  });
}

/** Rewrite notifications so they never spoil a surprise. */
export function maskNotification(n: AppNotification, wishlists: Pick<Wishlist, "slug" | "title" | "surpriseMode" | "eventDate" | "settledAt">[]): AppNotification {
  if (n.type !== "contribution_received" && n.type !== "wish_fulfilled") return n;
  const w = wishlists.find((x) => x.slug === n.data.wishlistSlug);
  if (!w) return n;
  const view = ownerView(w);
  if (view === "full") return n;
  if (view === "funded_only" && n.type === "wish_fulfilled") return { ...n, body: null };
  return {
    ...n,
    type: "contribution_received",
    title: `Something lovely is happening on “${w.title}”`,
    body: null,
    data: { wishlistSlug: w.slug, surprise: true },
  };
}
