import { paymentMode } from "@/lib/config";
import { getStore } from "@/lib/data";

/**
 * Mollie webhook. Mollie only sends the payment id, so we always fetch the
 * payment from Mollie ourselves: a forged request can't mark anything as paid.
 */
export async function POST(req: Request) {
  if (paymentMode() !== "mollie") return new Response("Mollie is not configured", { status: 501 });
  const form = await req.formData().catch(() => null);
  const id = form?.get("id");
  if (typeof id !== "string" || !/^tr_\w+$/.test(id)) return new Response("Missing id", { status: 400 });

  const { getMolliePayment } = await import("@/lib/payments/mollie");
  const payment = await getMolliePayment(id);
  const contributionId = payment.metadata?.contribution_id;
  if (!contributionId) return new Response("OK");
  const store = await getStore();
  if (payment.status === "paid") await store.confirmContribution(contributionId, payment.id);
  if (payment.status === "failed" || payment.status === "canceled" || payment.status === "expired") await store.failContribution(contributionId);
  return new Response("OK");
}
