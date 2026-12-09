import "server-only";
import type { ItemWithProduct, Wishlist } from "./data/types";
import { trackingUrlFor } from "./affiliates";
import { formatDate } from "./dates";

/**
 * PURCHASE & DELIVERY foundation.
 *
 * The ambition: once a wish is fully funded, PRSNT buys and ships it, so the
 * recipient never has to organise anything. Retailer checkout APIs aren't
 * connected yet, so the MVP uses the SimulatedPurchaseProvider: it shows the
 * steps a real order would take, clearly labelled as simulated.
 */
export type PurchaseStep = { key: "funded" | "payout" | "ordered" | "wrapped" | "shipped" | "delivered"; label: string; done: boolean };

/** The recipient's delivery wishes, set per wishlist. */
export type DeliveryPrefs = Pick<Wishlist, "delivery" | "giftWrap" | "eventDate" | "settledAt">;

export interface PurchaseProvider {
  id: "simulated" | "manual" | "retailer_api";
  isSimulated: boolean;
  plan(item: ItemWithProduct, prefs: DeliveryPrefs): Promise<{ steps: PurchaseStep[]; checkoutUrl: string }>;
}

export const simulatedPurchaseProvider: PurchaseProvider = {
  id: "simulated",
  isSimulated: true,
  async plan(item, prefs) {
    const funded = item.fundedCents >= item.targetCents;
    const shop = item.merchant?.name ?? "the shop";
    const day = prefs.eventDate ? formatDate(prefs.eventDate, { day: "numeric", month: "long" }) : null;
    const giftDay = !!prefs.settledAt;
    const steps: PurchaseStep[] =
      prefs.delivery === "on_date" && day
        ? [
            { key: "funded", label: "Fully funded", done: funded },
            { key: "ordered", label: `Ordered from ${shop}`, done: funded && giftDay },
            ...(prefs.giftWrap ? [{ key: "wrapped" as const, label: "Gift-wrapped, with everyone’s card", done: false }] : []),
            { key: "delivered", label: `Delivered on ${day}`, done: false },
          ]
        : [
            { key: "funded", label: "Fully funded", done: funded },
            { key: "payout", label: day ? `Money ready on ${day}` : "Money on its way", done: giftDay },
            { key: "ordered", label: `Ordered from ${shop} with one click`, done: false },
            ...(prefs.giftWrap ? [{ key: "wrapped" as const, label: "Gift-wrapped by our partner", done: false }] : []),
            { key: "delivered", label: "Delivered", done: false },
          ];
    return { checkoutUrl: await trackingUrlFor(item.product.url, item.id), steps };
  },
};

export function getPurchaseProvider(): PurchaseProvider {
  return simulatedPurchaseProvider;
}
