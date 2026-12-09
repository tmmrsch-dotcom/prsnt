import "server-only";
import type { PaymentProvider } from "./types";

/**
 * DEMO PAYMENTS. No money moves. The contribution form shows a clearly
 * labelled demo checkout and confirms through confirmDemoPayment().
 * Active whenever STRIPE_SECRET_KEY is not configured.
 */
export const demoPaymentProvider: PaymentProvider = {
  id: "demo",
  label: "Demo payment (no real money)",
  isDemo: true,
  async startCheckout(req) {
    return { kind: "demo", contributionId: req.contribution.id };
  },
};
