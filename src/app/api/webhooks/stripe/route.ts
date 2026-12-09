import type Stripe from "stripe";
import { env, paymentMode } from "@/lib/config";
import { getStore } from "@/lib/data";

/**
 * Stripe webhook: the only place a real payment is marked as paid.
 * Configure STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET, and point Stripe at
 * https://<your-domain>/api/webhooks/stripe with checkout.session.* events.
 */
export async function POST(req: Request) {
  if (paymentMode() !== "stripe" || !env.stripeWebhookSecret) {
    return new Response("Stripe is not configured", { status: 501 });
  }
  const { stripe } = await import("@/lib/payments/stripe");
  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), signature, env.stripeWebhookSecret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  const store = await getStore();
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    const id = session.metadata?.contribution_id;
    if (id && session.payment_status === "paid") {
      await store.confirmContribution(id, String(session.payment_intent ?? session.id));
    }
  }
  if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const id = (event.data.object as Stripe.Checkout.Session).metadata?.contribution_id;
    if (id) await store.failContribution(id);
  }
  return Response.json({ received: true });
}
