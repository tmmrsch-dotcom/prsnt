import type { Contribution, PaymentProviderId } from "../data/types";

export interface CheckoutRequest {
  contribution: Contribution;
  itemTitle: string;
  recipientName: string;
  /** Absolute URL to return to after payment, e.g. the public wishlist. */
  returnUrl: string;
}

export type CheckoutStart =
  /** No external page: the in-app demo checkout confirms the payment. */
  | { kind: "demo"; contributionId: string }
  /** Send the browser to the provider's hosted checkout. */
  | { kind: "redirect"; url: string };

/**
 * A payment provider. PRSNT never sees or stores card details: providers
 * host the payment page and report back through webhooks or a verify call.
 */
export interface PaymentProvider {
  id: PaymentProviderId;
  /** Human label shown in the payment summary. */
  label: string;
  isDemo: boolean;
  startCheckout(req: CheckoutRequest): Promise<CheckoutStart>;
}
