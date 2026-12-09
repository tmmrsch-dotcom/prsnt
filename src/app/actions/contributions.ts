"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth";
import { paymentMode } from "@/lib/config";
import { requestOrigin } from "@/lib/url";
import { getStore } from "@/lib/data";
import { formatMoney, remainingCents } from "@/lib/money";
import { getPaymentProvider } from "@/lib/payments";
import type { CheckoutStart } from "@/lib/payments/types";
import { contributionSchema } from "@/lib/validation";

export type StartContributionResult =
  | { ok: true; checkout: CheckoutStart; contributionId: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function startContributionAction(input: {
  itemId: string;
  amountCents: number;
  name: string;
  message: string;
  anonymous: boolean;
  tipCents?: number;
}): Promise<StartContributionResult> {
  const parsed = contributionSchema.safeParse(input);
  if (!parsed.success) {
    const fe: Record<string, string> = {};
    for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
    return { ok: false, error: Object.values(fe)[0] ?? "Please check the form.", fieldErrors: fe };
  }
  const data = parsed.data;
  const store = await getStore();
  const item = await store.getItem(data.itemId);
  if (!item) return { ok: false, error: "This wish doesn't exist anymore." };
  const wishlist = await store.getWishlistWithItems({ id: item.wishlistId });
  const viewer = await getCurrentProfile();
  if (!wishlist || (wishlist.visibility === "private" && wishlist.ownerId !== viewer?.id)) {
    return { ok: false, error: "This wishlist isn't available." };
  }
  if (wishlist.settledAt) return { ok: false, error: "Gift day has already happened for this list. Thank you for thinking of them!" };
  if (item.status !== "open") return { ok: false, error: "Good news: this wish is already fully funded!" };
  const remaining = remainingCents(item);
  if (data.amountCents > remaining) {
    return {
      ok: false,
      error: `Only ${formatMoney(remaining)} is left to fund this wish.`,
      fieldErrors: { amountCents: `Only ${formatMoney(remaining)} to go. Choose that or less.` },
    };
  }
  if (!data.anonymous && !data.name && !viewer) {
    return { ok: false, error: "Add your name, or give anonymously.", fieldErrors: { name: "Add your name so they know who to thank." } };
  }

  const provider = await getPaymentProvider();
  const contribution = await store.createPendingContribution({
    wishlistItemId: item.id,
    contributorUserId: viewer?.id ?? null,
    contributorName: data.name ?? viewer?.displayName ?? null,
    message: data.message,
    isAnonymous: data.anonymous,
    amountCents: data.amountCents,
    tipCents: data.tipCents,
    currency: item.currency,
    paymentProvider: provider.id,
  });
  try {
    const origin = await requestOrigin();
    const checkout = await provider.startCheckout({
      contribution,
      itemTitle: item.product.title,
      recipientName: wishlist.owner.displayName,
      returnUrl: `${origin}/w/${wishlist.slug}`,
      origin,
      releaseDate: wishlist.eventDate,
      recipientAccountId: wishlist.owner.payoutAccountId,
    });
    return { ok: true, checkout, contributionId: contribution.id };
  } catch (err) {
    console.error("[payments] checkout failed", err);
    await store.failContribution(contribution.id);
    return { ok: false, error: "We couldn't start the payment. Please try again." };
  }
}

export type ConfirmResult =
  | { ok: true; fundedCents: number; targetCents: number; contributorCount: number; justFulfilled: boolean; amountCents: number; tipCents: number }
  | { ok: false; error: string };

/**
 * DEMO ONLY. Confirms a demo payment. Refuses to run when a real payment
 * provider is configured or for contributions created through one.
 */
export async function confirmDemoPaymentAction(contributionId: string): Promise<ConfirmResult> {
  if (paymentMode() !== "demo") return { ok: false, error: "Demo payments are disabled." };
  const store = await getStore();
  const c = await store.getContribution(contributionId);
  if (!c || c.paymentProvider !== "demo") return { ok: false, error: "Payment not found." };
  if (c.status === "failed") return { ok: false, error: "This payment was cancelled." };
  const before = await store.getItem(c.wishlistItemId);
  if (!before) return { ok: false, error: "This wish doesn't exist anymore." };
  // Someone else may have completed the wish while this person was paying.
  if (c.status === "pending" && c.amountCents > remainingCents(before)) {
    await store.failContribution(c.id);
    return { ok: false, error: `Someone was just ahead of you: only ${formatMoney(remainingCents(before))} is left now. Nothing was charged.` };
  }
  await store.confirmContribution(c.id, `demo_${c.id.slice(0, 8)}`);
  const after = (await store.getItem(c.wishlistItemId))!;
  const w = await store.getWishlist(after.wishlistId);
  if (w) revalidatePath(`/w/${w.slug}`);
  revalidatePath("/dashboard", "layout");
  return {
    ok: true,
    fundedCents: after.fundedCents,
    targetCents: after.targetCents,
    contributorCount: after.contributorCount,
    justFulfilled: before.status === "open" && after.status === "funded",
    amountCents: c.amountCents,
    tipCents: c.tipCents,
  };
}

export async function cancelDemoPaymentAction(contributionId: string) {
  const store = await getStore();
  const c = await store.getContribution(contributionId);
  if (c && c.paymentProvider === "demo" && c.status === "pending") await store.failContribution(c.id);
}
