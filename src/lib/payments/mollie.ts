import "server-only";
import { env } from "../config";
import type { PaymentProvider } from "./types";

/**
 * MOLLIE CONNECT (production, prepared). Active when MOLLIE_API_KEY is set.
 *
 * Why Mollie: PRSNT must never hold givers' money itself (PSD2, see DNB).
 * Mollie Connect for Marketplaces splits each payment and holds the
 * recipient's part until gift day:
 *
 *  - Recipient has a payout account (verified Mollie organization):
 *      upfront routing. The contribution goes to the recipient with
 *      `releaseDate` = gift day. The voluntary tip is what's left over and
 *      lands in PRSNT's own balance automatically.
 *  - Recipient hasn't verified yet (we only ask once money comes in):
 *      the payment is created without routing and routed later with
 *      routeContribution() (Mollie "delayed routing", must be enabled on the
 *      account, and must happen within 90 days).
 *
 * Card data and bank details never reach PRSNT. The webhook at
 * /api/webhooks/mollie is the only place a payment is marked as paid.
 * Have the money flow checked once by a fintech lawyer before going live.
 */

const API = "https://api.mollie.com/v2";
const value = (cents: number) => (cents / 100).toFixed(2);

async function mollie<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${env.mollieApiKey}`, "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mollie ${init?.method ?? "GET"} ${path} failed: ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

export interface MolliePayment {
  id: string;
  status: "open" | "pending" | "authorized" | "paid" | "canceled" | "expired" | "failed";
  metadata: { contribution_id?: string } | null;
  _links: { checkout?: { href: string } };
}

/** Mollie allows a release date at most two years ahead; past dates release right away. */
function releaseDateFor(date: string | null): string | undefined {
  if (!date) return undefined;
  const today = new Date().toISOString().slice(0, 10);
  return date > today ? date : undefined;
}

export const molliePaymentProvider: PaymentProvider = {
  id: "mollie",
  label: "iDEAL, card or Apple Pay via Mollie",
  isDemo: false,
  async startCheckout({ contribution, itemTitle, recipientName, returnUrl, origin, releaseDate, recipientAccountId }) {
    const total = contribution.amountCents + contribution.tipCents;
    const body: Record<string, unknown> = {
      amount: { currency: contribution.currency, value: value(total) },
      description: `PRSNT: ${itemTitle} for ${recipientName}`.slice(0, 255),
      redirectUrl: `${returnUrl}${returnUrl.includes("?") ? "&" : "?"}paid=${contribution.id}`,
      cancelUrl: returnUrl,
      webhookUrl: `${origin}/api/webhooks/mollie`,
      metadata: { contribution_id: contribution.id, tip_cents: contribution.tipCents },
    };
    if (recipientAccountId) {
      body.routing = [
        {
          amount: { currency: contribution.currency, value: value(contribution.amountCents) },
          destination: { type: "organization", organizationId: recipientAccountId },
          releaseDate: releaseDateFor(releaseDate),
        },
      ];
    }
    const payment = await mollie<MolliePayment>("/payments", { method: "POST", body });
    const url = payment._links.checkout?.href;
    if (!url) throw new Error("Mollie did not return a checkout URL");
    return { kind: "redirect", url };
  },
};

export function getMolliePayment(id: string) {
  return mollie<MolliePayment>(`/payments/${encodeURIComponent(id)}`);
}

/** Delayed routing: send a paid contribution to the recipient once they've verified. */
export function routeContribution(paymentId: string, amountCents: number, currency: string, recipientAccountId: string) {
  return mollie(`/payments/${encodeURIComponent(paymentId)}/routes`, {
    method: "POST",
    body: {
      amount: { currency, value: value(amountCents) },
      description: "PRSNT gift",
      destination: { type: "organization", organizationId: recipientAccountId },
    },
  });
}
