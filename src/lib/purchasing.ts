import "server-only";
import type { ItemWithProduct } from "./data/types";
import { trackingUrlFor } from "./affiliates";

/**
 * PURCHASE & DELIVERY foundation.
 *
 * The ambition: once a wish is fully funded, PRSNT buys and ships it, so the
 * recipient never has to organise anything. Retailer checkout APIs aren't
 * connected yet, so the MVP uses the SimulatedPurchaseProvider: it shows the
 * steps a real order would take, clearly labelled as simulated.
 */
export type PurchaseStep = { key: "funded" | "ordered" | "shipped" | "delivered"; label: string; done: boolean };

export interface PurchaseProvider {
  id: "simulated" | "manual" | "retailer_api";
  isSimulated: boolean;
  plan(item: ItemWithProduct): Promise<{ steps: PurchaseStep[]; checkoutUrl: string }>;
}

export const simulatedPurchaseProvider: PurchaseProvider = {
  id: "simulated",
  isSimulated: true,
  async plan(item) {
    const funded = item.fundedCents >= item.targetCents;
    return {
      checkoutUrl: await trackingUrlFor(item.product.url, item.id),
      steps: [
        { key: "funded", label: "Fully funded", done: funded },
        { key: "ordered", label: `Ordered from ${item.merchant?.name ?? "the shop"}`, done: funded },
        { key: "shipped", label: "On its way", done: false },
        { key: "delivered", label: "Delivered", done: false },
      ],
    };
  },
};

export function getPurchaseProvider(): PurchaseProvider {
  return simulatedPurchaseProvider;
}
