import "server-only";
import Stripe from "stripe";
import { env } from "../config";
import type { PaymentProvider } from "./types";

/**
 * STRIPE PAYMENTS (production). Uses hosted Checkout, so card data never
 * reaches PRSNT. The webhook at /api/webhooks/stripe confirms the payment.
 */
let client: Stripe | null = null;
export function stripe() {
  client ??= new Stripe(env.stripeSecretKey);
  return client;
}

export const stripePaymentProvider: PaymentProvider = {
  id: "stripe",
  label: "Card, iDEAL or Apple Pay via Stripe",
  isDemo: false,
  async startCheckout({ contribution, itemTitle, recipientName, returnUrl }) {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: contribution.currency.toLowerCase(),
            unit_amount: contribution.amountCents,
            product_data: { name: `Contribution: ${itemTitle}`, description: `A gift for ${recipientName} via PRSNT` },
          },
        },
        ...(contribution.tipCents > 0
          ? [{ quantity: 1, price_data: { currency: contribution.currency.toLowerCase(), unit_amount: contribution.tipCents, product_data: { name: "Tip for PRSNT", description: "Voluntary. Thank you!" } } }]
          : []),
      ],
      metadata: { contribution_id: contribution.id },
      payment_intent_data: { metadata: { contribution_id: contribution.id } },
      success_url: `${returnUrl}${returnUrl.includes("?") ? "&" : "?"}paid=${contribution.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: returnUrl,
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { kind: "redirect", url: session.url };
  },
};
